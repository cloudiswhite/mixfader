#!/usr/bin/env node
/* MixFader Bridge: menyajikan MixFader di http://localhost:9211/ dan menghubungkannya dua arah ke mixer konsol di jaringan.
   Tanpa dependensi, cukup Node.js 16+.   node mixfader-bridge.js [--port 9211] [--origin https://alamat-anda] [--buka] */
'use strict';
const http=require('http'),crypto=require('crypto'),fs=require('fs'),path=require('path'),os=require('os');
const{open,scan,KINDS}=require('./konsol.js');
const arg=(n,d)=>{const i=process.argv.indexOf('--'+n);return i>0?process.argv[i+1]:d};
const PORT=+arg('port',9211),ROOT=path.join(__dirname,'..');
/* hanya halaman ini yang boleh mengendalikan konsol: situs lain yang terbuka di browser ditolak */
const ALLOW=new Set(['http://localhost:'+PORT,'http://127.0.0.1:'+PORT]);for(let i=2;i<process.argv.length;i++)if(process.argv[i]==='--origin')ALLOW.add(process.argv[i+1]);
const MIME={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',png:'image/png',jpg:'image/jpeg',svg:'image/svg+xml',json:'application/json',webp:'image/webp',wasm:'application/wasm',md:'text/plain; charset=utf-8'};
/* MixBeam ikut disajikan di alamat yang sama supaya "Ikuti MixBeam secara langsung" jalan. Folder mixbeam di sebelah folder ini dipakai dulu, jika tidak ada diambil dari halaman resminya. */
const HOST=arg('apps','https://cloudiswhite.github.io'),mem=new Map();
function serve(q,r){if(q.method!=='GET'&&q.method!=='HEAD')return r.writeHead(405).end();let u;try{u=decodeURIComponent(q.url.split('?')[0])}catch(_){return r.writeHead(400).end()}
  const send=(b,t)=>r.writeHead(200,{'content-type':t,'cache-control':'no-cache'}).end(q.method==='HEAD'?undefined:b),app=/^\/(mixbeam|mixmotion|mixdeck)(\/|$)/.exec(u);
  if(app&&!app[2])return r.writeHead(302,{location:u+'/'}).end();if(u.endsWith('/'))u+='index.html';
  const root=app?path.join(ROOT,'..',app[1]):ROOT,f=path.normalize(path.join(root,app?u.slice(app[1].length+2):u));if(!f.startsWith(root+path.sep)||u.includes('/.')||u.includes('\0'))return r.writeHead(403).end();
  if(!app&&!/^\/(index\.html|[\w-]+\.(js|css)|assets\/[\w-]+\.\w+)$/.test(u))return r.writeHead(404).end();
  fs.readFile(f,(e,d)=>{if(!e)return send(d,MIME[path.extname(f).slice(1)]||'application/octet-stream');if(!app)return r.writeHead(404).end();
    const old=()=>{const c=mem.get(u);if(c)send(c[0],c[1]);else r.writeHead(502,{'content-type':'text/plain; charset=utf-8'}).end('Halaman tidak bisa diambil dari '+HOST+'. Cek koneksi internet, atau taruh folder '+app[1]+' di sebelah folder mixfader.')};
    const g=(HOST.startsWith('https:')?require('https'):http).get(HOST+encodeURI(u.replace(/index\.html$/,'')),{headers:{'user-agent':'mixfader-bridge'}},x=>{if(x.statusCode!==200){x.resume();return x.statusCode===404?r.writeHead(404).end():old()}const b=[];x.on('data',c=>b.push(c));x.on('end',()=>{const d=Buffer.concat(b),t=x.headers['content-type']||'application/octet-stream';if(d.length<4e6)mem.set(u,[d,t]);send(d,t)});x.on('error',old)});g.on('error',old);g.setTimeout(15000,()=>g.destroy(Error('timeout')))})}
const okHost=q=>['localhost:'+PORT,'127.0.0.1:'+PORT].includes(q.headers.host||'');
const srv=http.createServer((q,r)=>okHost(q)?serve(q,r):r.writeHead(403).end());
const{Frames,frame}=require('./ws.js');
let active=null;
srv.on('upgrade',(q,s)=>{const o=q.headers.origin||'';if(!okHost(q)||!ALLOW.has(o)||!q.headers['sec-websocket-key']){console.log('Ditolak:',o||'(tanpa origin)');return s.end('HTTP/1.1 403 Forbidden\r\n\r\n')}
  s.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+crypto.createHash('sha1').update(q.headers['sec-websocket-key']+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')+'\r\n\r\n');s.setNoDelay(true);
  let link=null;const tell=m=>{if(!s.destroyed)s.write(frame(JSON.stringify(m)))},stop=()=>{link?.close();link=null;if(active===me)active=null},me={kick(){tell({t:'st',s:'off',m:'Konsol sekarang dipegang jendela MixFader yang lain.'});stop()}};
  tell({t:'hello',v:1,kinds:KINDS});
  const fr=new Frames((op,d)=>{if(op===8){s.end();return}if(op===9){s.write(frame(d,10));return}if(op!==1)return;let j;try{j=JSON.parse(d.toString())}catch(_){return}
    if(j.t==='open'){stop();if(active)active.kick();active=me;console.log('Menghubungkan ke',String(j.kind),String(j.ip));try{link=open(j,tell)}catch(e){active=null;tell({t:'st',s:'error',m:e.message})}}
    else if(j.t==='set'&&link&&j.v&&typeof j.v==='object')link.sets(j.v);else if(j.t==='close'){stop();tell({t:'st',s:'off',m:''})}else if(j.t==='scan')scan(l=>tell({t:'found',l}))},true);
  s.on('data',c=>{if(!fr.push(c))s.destroy()});s.on('error',()=>{});s.on('close',stop)});
srv.on('error',e=>{console.error(e.code==='EADDRINUSE'?`Port ${PORT} sudah dipakai. Mungkin bridge sudah berjalan: buka http://localhost:${PORT}/`:e.message);process.exit(1)});
srv.listen(PORT,'127.0.0.1',()=>{const u=`http://localhost:${PORT}/`;console.log(`MixFader Bridge siap.\n  MixFader: ${u}\n  MixBeam : ${u}mixbeam/\nTekan tombol Konsol di MixFader untuk menghubungkan mixer. Biarkan jendela ini terbuka selama show.`);if(process.argv.includes('--buka')){const c={win32:['cmd',['/c','start','',u]],darwin:['open',[u]]}[process.platform]||['xdg-open',[u]];require('child_process').spawn(c[0],c[1],{detached:true,stdio:'ignore'}).on('error',()=>{}).unref()}});
