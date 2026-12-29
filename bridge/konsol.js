'use strict';
/* Penerjemah antara nilai MixFader (misalnya "ch.0.f" = posisi fader 0..1) dan protokol tiap konsol.
   Aturan umum: konsol selalu dibaca dulu. Parameter yang tidak dijawab konsol tidak pernah dikirimi nilai. */
const dgram=require('dgram'),net=require('net'),os=require('os'),crypto=require('crypto');
const{Frames,frame}=require('./ws.js');
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),num=v=>typeof v==='number'&&isFinite(v);
/* hukum fader MixFader, sama dengan X32: 0 dB di 0,75 */
const f2d=v=>v<=.0005?-Infinity:v>=.5?40*v-30:v>=.25?80*v-50:v>=.0625?160*v-70:480*v-90;
const d2f=d=>d<=-90?0:d>=-10?clamp((d+30)/40):d>=-30?(d+50)/80:d>=-60?(d+70)/160:(d+90)/480;
/* pasangan [ke konsol, dari konsol, jenis OSC] */
const id=[v=>clamp(v),v=>v,'f'],inv=[v=>v?0:1,v=>v?0:1,'i'],bin=[v=>v?1:0,v=>v?1:0,'i'],int=[v=>v|0,v=>v|0,'i'];
const lin=(a,b)=>[v=>clamp((v-a)/(b-a)),v=>a+(b-a)*v,'f'],log=(a,b)=>[v=>clamp(Math.log(Math.max(v,1e-9)/a)/Math.log(b/a)),v=>a*Math.pow(b/a,v),'f'],mul=(k,a,b)=>[v=>clamp(Math.round(v*k),a,b),v=>v/k,'i'];
const txt=n=>[v=>String(v).replace(/["\\\x00-\x1f]/g,'').slice(0,n),v=>String(v).replace(/[\x00-\x1f]/g,'').trim().slice(0,24),'s'];
const pan01=[v=>clamp((v+1)/2),v=>v*2-1,'f'];
const RAT=[1.1,1.3,1.5,2,2.5,3,4,5,7,10,20,100],near=(A,v)=>A.reduce((b,x,i)=>Math.abs(Math.log(x/v))<Math.abs(Math.log(A[b]/v))?i:b,0);
const p2=n=>String(n).padStart(2,'0');

class Link{
  constructor(tell,cfg){this.tell=tell;this.cfg=cfg;this.map=new Map();this.rev=new Map();this.wire=new Map();this.st={};this.out={};this.ready=0;this.dead=0;this.T=new Set();this.vr=new Map();this.define();this.fl=setInterval(()=>{for(const k in this.out){tell({t:'v',v:this.out});this.out={};break}},30)}
  later(f,ms){const t=setTimeout(()=>{this.T.delete(t);if(!this.dead)f()},ms);this.T.add(t);return t}
  every(f,ms){const t=setInterval(()=>this.dead||f(),ms);this.T.add(t);return t}
  /* daftarkan satu nilai: k = alamat MixFader, a = alamat konsol (boleh beberapa) */
  P(k,a,[enc,dec,ty]){const A=Array.isArray(a)?a:[a];this.map.set(k,{A,enc,dec,ty});for(const x of A)(this.rev.get(x)||this.rev.set(x,[]).get(x)).push(k)}
  emit(k,v){if(v===undefined||typeof v==='number'&&!isFinite(v))return;this.st[k]=v;this.out[k]=v}
  /* nilai datang dari konsol */
  got(a,w){const K=this.rev.get(a);if(!K||w===undefined)return;this.last=Date.now();this.wire.set(a,w);for(const k of K)this.emit(k,this.map.get(k).dec(w,this.st))}
  sets(v){if(!this.ready)return;for(const k in v){const p=this.map.get(k),x=v[k];if(!p||!(num(x)||typeof x==='string'&&x.length<200))continue;this.st[k]=x;for(const a of p.A){if(!this.wire.has(a))continue;const w=p.enc(x,this.wire.get(a),this.st);if(w===undefined||typeof w==='number'&&!isFinite(w)||w===this.wire.get(a))continue;this.wire.set(a,w);this.send(a,w,p.ty);for(const o of this.rev.get(a))if(o!==k)this.emit(o,this.map.get(o).dec(w,this.st));this.verify(a)}}}
  /* baca ulang setelah berhenti digeser, jadi layar menunjukkan nilai yang benar-benar dipakai konsol */
  verify(a){if(!this.query)return;const q=this.vr;q.set(a,Date.now());if(!this.vt)this.vt=this.every(()=>{const n=Date.now();let c=0;for(const[x,t]of q)if(n-t>350&&c++<20){q.delete(x);this.query(x)}},80)}
  state(s,m='',x={}){this.s=s;this.tell({t:'st',s,m,...x})}
  async sync(){const run=this.run=(this.run||0)+1,all=[...this.rev.keys()],ok=()=>!this.dead&&this.run===run,zz=ms=>new Promise(r=>setTimeout(r,ms));this.ready=0;this.wire.clear();const pr=()=>this.state('reading','',{done:this.wire.size,total:all.length});pr();
    if(this.dump){this.last=0;this.dump();const t0=Date.now();while(ok()&&Date.now()-t0<15000&&!(this.last&&Date.now()-this.last>1300)){await zz(150);pr();if(!this.last&&Date.now()-t0>6000)break}}
    else{let t=Date.now();for(let r=0;r<4&&ok();r++){const L=all.filter(a=>!this.wire.has(a));if(!L.length||r&&this.once)break;for(let i=0;i<L.length&&ok();i+=this.burst||8){for(const a of L.slice(i,i+(this.burst||8)))this.query(a);await zz(this.gap||6);if(this.room)while(ok()&&!this.room())await zz(3);if(Date.now()-t>200){t=Date.now();pr()}}for(let n=0,w=-1;ok()&&this.wire.size<all.length&&(n<4||w!==this.wire.size);n=w===this.wire.size?n+1:0){w=this.wire.size;await zz(90)}}}
    if(!ok())return;if(!this.wire.size)return this.state('error',this.none||'Konsol tersambung, tetapi tidak mengirim nilai apa pun.');const keys=[];for(const[k,p]of this.map)if(p.A.some(a=>this.wire.has(a)))keys.push(k);
    if(Object.keys(this.out).length){this.tell({t:'v',v:this.out});this.out={}}this.ready=1;this.tell({t:'keys',keys,miss:this.map.size-keys.length});this.state('ready',this.name||'')}
  lost(m){if(this.dead||this.s==='lost')return;this.ready=0;this.run=(this.run||0)+1;this.state('lost',m||'Sambungan ke konsol putus. Mencoba lagi.')}
  close(){this.dead=1;clearInterval(this.fl);for(const t of this.T){clearTimeout(t);clearInterval(t)}try{this.end?.()}catch(_){}}
}

/* ---------- OSC lewat UDP ---------- */
const pad=s=>{const b=Buffer.from(s,'utf8'),n=b.length+4-b.length%4,o=Buffer.alloc(n);b.copy(o);return o};
function osc(a,ty,v){if(!ty)return pad(a);const x=Buffer.alloc(4);if(ty==='s')return Buffer.concat([pad(a),pad(',s'),pad(v)]);ty==='f'?x.writeFloatBE(v):x.writeInt32BE(v);return Buffer.concat([pad(a),pad(','+ty),x])}
function unosc(b,f){const str=p=>{const e=b.indexOf(0,p);if(e<0)throw 0;return[b.toString('utf8',p,e),e+4-e%4]};try{if(b.toString('latin1',0,7)==='#bundle'){let p=16;while(p+4<=b.length){const n=b.readUInt32BE(p);if(!n||p+4+n>b.length)break;unosc(b.subarray(p+4,p+4+n),f);p+=4+n}return}
  let[a,p]=str(0);if(p>=b.length)return f(a,[]);let t;[t,p]=str(p);const A=[];for(const c of t.slice(1)){if(c==='f'){A.push(b.readFloatBE(p));p+=4}else if(c==='i'){A.push(b.readInt32BE(p));p+=4}else if(c==='d'){A.push(b.readDoubleBE(p));p+=8}else if(c==='s'){const[s,q]=str(p);A.push(s);p=q}else if(c==='T'||c==='F')A.push(c==='T'?1:0);else break}f(a,A)}catch(_){}}
class Osc extends Link{
  start(port,bind){const s=this.sk=dgram.createSocket('udp4');this.port=port;this.none='Konsol tidak menjawab di '+this.cfg.ip+'. Periksa IP dan pastikan komputer berada di jaringan yang sama.';s.on('error',e=>{if(!this.dead)this.state('error',e.code==='EADDRINUSE'?'Port '+bind+' di komputer ini sedang dipakai aplikasi lain.':'Jaringan: '+e.message)});s.on('message',(b,r)=>{if(r.address!==this.cfg.ip||this.dead)return;this.alive=Date.now();unosc(b,(a,v)=>this.msg(a,v))});s.bind(bind||0,()=>this.begin())}
  raw(b){if(!this.dead)this.sk.send(b,this.port,this.cfg.ip,()=>{})}
  send(a,w,ty){this.raw(osc(a,ty,w))}
  msg(a,v){if(v.length)this.got(a,v[0])}
  end(){this.sk.close()}
}
/* Behringer X32 dan Midas M32 (10023), X Air dan MR18 (10024) */
class XCon extends Osc{
  define(){const x=this.cfg.kind==='x32',C=x?32:16,B=x?16:6,f=x?p2:String,P=(k,a,t)=>this.P(k,a,t);
    const TY=['hp','ls','pk','pk','hs','lp'],et=[(v,cur)=>TY[cur]===v?cur:{hp:0,ls:1,pk:2,hs:4,lp:5}[v]??2,v=>TY[v]||'pk','i'],RT=[v=>near(RAT,v),v=>Math.min(20,RAT[v]||1.1),'i'],col=[(v,cur)=>[7,0,3,2,4,5,6,7][cur&7]===v?cur:[1,3,3,2,6,4,5,7][v]??7,v=>[7,0,3,2,4,5,6,7][v&7],'i'];
    const eq=(k,a,n)=>{P(k+'.eq.on',a+'/eq/on',bin);for(let b=0;b<n;b++){const q=`${k}.eq.b.${b}`,e=`${a}/eq/${b+1}`;P(q+'.t',e+'/type',et);P(q+'.f',e+'/f',log(20,20000));P(q+'.g',e+'/g',lin(-15,15));P(q+'.q',e+'/q',log(10,.3))}},
      dy=(k,a)=>{a+='/dyn';k+='.cp';P(k+'.on',a+'/on',bin);P(k+'.th',a+'/thr',lin(-60,0));P(k+'.ra',a+'/ratio',RT);P(k+'.kn',a+'/knee',[v=>clamp(Math.round(v/6)/5),v=>v*30,'f']);P(k+'.mk',a+'/mgain',lin(0,24));P(k+'.at',a+'/attack',[v=>clamp(v/120),v=>Math.max(.5,v*120),'f']);P(k+'.rl',a+'/release',[v=>log(5,4000)[0](v),v=>clamp(log(5,4000)[1](v),10,1000),'f'])},
      bas=(k,a)=>{P(k+'.f',a+'/mix/fader',id);P(k+'.mute',a+'/mix/on',inv)},nc=(k,a)=>{P(k+'.n',a+'/config/name',txt(12));P(k+'.c',a+'/config/color',col)};
    for(let i=0;i<C;i++){const k='ch.'+i,a='/ch/'+p2(i+1);bas(k,a);nc(k,a);P(k+'.pan',a+'/mix/pan',pan01);P(k+'.lr',a+(x?'/mix/st':'/mix/lr'),bin);if(x)P(k+'.g',a+'/preamp/trim',lin(-18,18));P(k+'.pol',a+'/preamp/invert',bin);P(k+'.hp.on',a+'/preamp/hpon',bin);P(k+'.hp.f',a+'/preamp/hpf',log(20,400));
      P(k+'.gate.on',a+'/gate/on',bin);P(k+'.gate.th',a+'/gate/thr',lin(-80,0));P(k+'.gate.rg',a+'/gate/range',lin(3,60));P(k+'.gate.rl',a+'/gate/release',log(5,4000));eq(k,a,4);dy(k,a);P(k+'.dca',a+'/grp/dca',int);P(k+'.mg',a+'/grp/mute',int);
      for(let j=0;j<B;j++){P(`${k}.snd.${j}`,`${a}/mix/${p2(j+1)}/level`,id);if(x)P(`${k}.pre.${j}`,`${a}/mix/${p2(j-j%2+1)}/type`,[(v,cur)=>v?(cur<=3?cur:3):(cur===4?4:4),v=>v<=3?1:0,'i'])}
      for(let j=0;j<4;j++)P(`${k}.fx.${j}`,`${a}/mix/${p2((x?13:7)+j)}/level`,id)}
    for(let j=0;j<B;j++){const k='bus.'+j,a='/bus/'+f(j+1);bas(k,a);nc(k,a);eq(k,a,6);dy(k,a)}
    for(let j=0;j<4;j++){const A=x?[`/fxrtn/${p2(j*2+1)}`,`/fxrtn/${p2(j*2+2)}`]:['/rtn/'+(j+1)];P(`fx.${j}.f`,A.map(a=>a+'/mix/fader'),id);P(`fx.${j}.mute`,A.map(a=>a+'/mix/on'),inv)}
    for(let j=0;j<(x?8:4);j++){P(`dca.${j}.f`,`/dca/${j+1}/fader`,id);P(`dca.${j}.mute`,`/dca/${j+1}/on`,inv);P(`dca.${j}.n`,`/dca/${j+1}/config/name`,txt(12))}
    for(let j=0;j<(x?6:4);j++)P('mg.'+j,'/config/mute/'+(j+1),bin);const m=x?'/main/st':'/lr';bas('main',m);eq('main',m,6);dy('main',m)}
  begin(){this.state('connecting');const ping=()=>this.raw(osc('/xinfo')),rem=()=>this.raw(osc('/xremote'));ping();rem();this.every(rem,7000);this.every(()=>{ping();const q=Date.now()-(this.alive||this.t0);if(!this.alive&&q>4000&&this.s==='connecting')this.state('error',this.none+' Bridge terus mencoba.');else if(this.alive&&q>7000)this.lost()},1500);this.t0=Date.now()}
  query(a){this.raw(osc(a))}
  msg(a,v){if(a==='/xinfo'){this.name=[v[2],v[1]].filter(Boolean).join(', ');if(this.s!=='ready'&&this.s!=='reading'){this.raw(osc('/xremote'));this.sync()}return}super.msg(a,v)}
}
/* DiGiCo: SD/Quantum memakai perangkat "DiGiCo Pad", S21/S31 memakai OSC bawaannya. Port diatur di konsol. */
class Digico extends Osc{
  define(){const s=this.cfg.kind==='s21',P=(k,a,t)=>this.P(k,a,t),mn=s?-60:-150,db=[v=>Math.max(mn,Math.min(10,Math.round(f2d(v)*100)/100)),v=>v<=mn+.01?0:d2f(v),'f'],bf=[v=>v?1:0,v=>v>=.5?1:0,s?'i':'f'],raw=(a,b)=>[v=>clamp(v,a,b),v=>v,'f'];
    for(let i=0;i<48;i++){const k='ch.'+i,a=(s?'/channel/':'/Input_Channels/')+(i+1);P(k+'.f',a+'/fader',db);P(k+'.mute',a+'/mute',bf);P(k+'.n',a+(s?'/name':'/Channel_Input/name'),txt(20));P(k+'.pan',a+(s?'/pan':'/Panner/pan'),s?pan01:raw(-1,1));
      if(!s){P(k+'.g',a+'/Channel_Input/trim',raw(-40,60));P(k+'.pol',a+'/Channel_Input/phase',bf);P(k+'.hp.on',a+'/Filters/hi_filter_in',bf);P(k+'.hp.f',a+'/Filters/hi_filter_freq',raw(20,20000))}
      for(let j=0;j<16;j++)P(`${k}.snd.${j}`,a+(s?`/send/${j+1}/level`:`/Aux_Send/${j+1}/send_level`),db)}
    if(!s){for(let j=0;j<16;j++){const a='/Aux_Outputs/'+(j+1);P(`bus.${j}.f`,a+'/fader',db);P(`bus.${j}.mute`,a+'/mute',bf);P(`bus.${j}.n`,a+'/Buss_Trim/name',txt(20))}for(let j=0;j<10;j++){const a='/Control_Groups/'+(j+1);P(`dca.${j}.f`,a+'/fader',db);P(`dca.${j}.mute`,a+'/mute',bf);P(`dca.${j}.n`,a+'/name',txt(20))}}
    if(s){this.dump=()=>this.raw(osc('/console/resend'))}else{this.query=a=>this.raw(osc(a+'/?'));this.burst=4}}
  begin(){this.none='DiGiCo tidak menjawab. Periksa External Control di konsol: IP komputer ini, port kirim '+(this.cfg.rx||8100)+', dan port terima '+this.port+'.';this.state('connecting');this.sync();this.every(()=>{if(this.s==='error')this.sync()},8000)}
}
/* ---------- TCP ---------- */
class Tcp extends Link{
  dial(port,tm=4000){this.state('connecting');const go=()=>{if(this.dead)return;const s=this.sk=net.connect({host:this.cfg.ip,port});let up=0;s.setNoDelay(true);s.setTimeout(tm,()=>{if(!up)s.destroy(Error('timeout'))});s.on('connect',()=>{up=1;s.setTimeout(0);s.setKeepAlive(true,5000);this.up(s)});s.on('data',c=>this.dead||this.data(c));s.on('error',e=>{this.err=e.code||e.message});s.on('close',()=>{if(this.dead)return;clearInterval(this.ka);if(up||this.was)this.lost();else this.state('error',`Tidak bisa tersambung ke ${this.cfg.ip} port ${port}${this.err==='ECONNREFUSED'?' karena ditolak. Pastikan jenis konsolnya benar':''}. Mencoba lagi.`);this.was=this.was||up;this.later(go,3000)})};go()}
  w(b){if(this.sk&&!this.sk.destroyed)this.sk.write(b)}
  end(){this.sk?.destroy()}
}
/* Yamaha TF, CL/QL, DM3: teks per baris lewat port 49280 */
class Yamaha extends Tcp{
  define(){const K=this.cfg.kind,[C,B,F,D,M]={tf3:[40,14,2,8,6],ql5:[64,16,0,16,8],dm3:[16,6,2,0,0]}[K],P=(k,a,t)=>this.P(k,(Array.isArray(a)?a:[a]).map(x=>'MIXER:Current/'+x),t),lv=[v=>{const d=f2d(v);return d===-Infinity?-32768:Math.min(1000,Math.round(d*100))},v=>v<=-9000?0:d2f(v/100)],pn=[v=>Math.round(clamp(v,-1,1)*63),v=>Math.round(v/63*100)/100],nm=txt(K==='ql5'?8:20);
    for(let i=0;i<C;i++){const k='ch.'+i;P(k+'.f',`InCh/Fader/Level ${i} 0`,lv);P(k+'.mute',`InCh/Fader/On ${i} 0`,inv);P(k+'.n',`InCh/Label/Name ${i} 0`,nm);P(k+'.pan',`InCh/ToSt/Pan ${i} 0`,pn);for(let j=0;j<B;j++)P(`${k}.snd.${j}`,`InCh/ToMix/Level ${i} ${j}`,lv);for(let j=0;j<F;j++)P(`${k}.fx.${j}`,`InCh/ToFx/Level ${i} ${j}`,lv)}
    for(let j=0;j<B;j++){P(`bus.${j}.f`,`Mix/Fader/Level ${j} 0`,lv);P(`bus.${j}.mute`,`Mix/Fader/On ${j} 0`,inv);P(`bus.${j}.n`,`Mix/Label/Name ${j} 0`,nm)}
    for(let j=0;j<F;j++){P(`fx.${j}.f`,[0,1].map(s=>`FxRtnCh/Fader/Level ${j*2+s} 0`),lv);P(`fx.${j}.mute`,[0,1].map(s=>`FxRtnCh/Fader/On ${j*2+s} 0`),inv)}
    const G=K==='tf3'?['DCA','DcaCh']:['DCA'];for(let j=0;j<D;j++){P(`dca.${j}.f`,G.map(g=>`${g}/Fader/Level ${j} 0`),lv);P(`dca.${j}.mute`,G.map(g=>`${g}/Fader/On ${j} 0`),inv);P(`dca.${j}.n`,G.map(g=>`${g}/Label/Name ${j} 0`),nm)}
    for(let j=0;j<Math.min(6,M);j++)P('mg.'+j,`MuteMaster/On ${j} 0`,bin);P('main.f',['St/Fader/Level 0 0','St/Fader/Level 1 0'],lv);P('main.mute',['St/Fader/On 0 0','St/Fader/On 1 0'],inv);this.once=1;this.burst=2;this.gap=1}
  up(){this.q=[];this.buf='';this.w('devinfo productname\n');this.ka=this.every(()=>this.w('devstatus runmode\n'),5000);this.w('scpmode keepalive 10000\n');this.sync()}
  room(){const n=Date.now();while(this.q.length&&n-this.q[0][1]>1500)this.q.shift();return this.q.length<8}
  query(a){this.q.push([a,Date.now()]);this.w('get '+a+'\n')}
  send(a,w){this.w(`set ${a} ${typeof w==='string'?'"'+w+'"':w}\n`)}
  data(c){this.buf+=c.toString('utf8');const L=this.buf.split('\n');this.buf=L.pop().slice(-4096);for(const l of L){const t=l.match(/"[^"]*"|\S+/g);if(!t)continue;const s=t[0].toUpperCase(),un=x=>x[0]==='"'?x.slice(1,-1):x;if(s==='ERROR'){if(t[1]==='get'||!t[1])this.q.shift();continue}if(t[1]==='devinfo'&&t[2]==='productname'&&t[3])this.name='Yamaha '+un(t[3]);if((t[1]!=='set'&&t[1]!=='get')||t.length<6)continue;const a=`${t[2]} ${t[3]} ${t[4]}`;if(t[1]==='get'){const i=this.q.findIndex(q=>q[0]===a);if(i>=0)this.q.splice(i,1)}if(s==='OK'&&t[1]==='set')continue;const v=t[5];this.got(a,v[0]==='"'?un(v):+v)}}
}
/* Allen & Heath SQ: NRPN di atas TCP 51325 */
class Sq extends Tcp{
  define(){const A=(m,l,n)=>(m<<7|l)+n,P=(k,a,t)=>this.P(k,a,t),aud=this.cfg.law==='audio';this.mc=clamp((this.cfg.ch|0)-1,0,15);
    const enc=d=>{if(d===-Infinity||d<=-89)return 0;d=Math.min(10,d);if(!aud)return Math.floor(15196+d*118.775);const c=d>5?127-(10-d)*3:d>0?115-(5-d)*4:d>-5?99+d*5:d>-10?79+(5+d)*4:d>-40?63+(10+d)*1.778:15+(40+d)*.2,v=Math.floor(c);return v<<7|Math.min(127,Math.floor((c-v)*100))},
      dec=w=>{if(!aud){const d=(w-15196)/118.775;return d<-89?-Infinity:Math.min(10,d)}const c=(w>>7)+(w&127)/100;return w<=0?-Infinity:c>115?10-(127-c)/3:c>99?5-(115-c)/4:c>79?-(99-c)/5:c>63?-5-(79-c)/4:c>15?-10-(63-c)/1.778:-40-(15-c)/.2},
      lv=[v=>enc(f2d(v)),w=>{const d=dec(w);return d===-Infinity?0:d2f(Math.round(d*10)/10)}],mu=[v=>v?1:0,w=>w&1],pn=[v=>Math.floor((clamp(v,-1,1)+1)/2*16383),w=>Math.round((w-8191)/8191*100)/100];
    for(let i=0;i<48;i++){const k='ch.'+i;P(k+'.f',A(0x40,0,i),lv);P(k+'.mute',A(0,0,i),mu);P(k+'.pan',A(0x50,0,i),pn);P(k+'.lr',A(0x60,0,i),mu);for(let j=0;j<12;j++)P(`${k}.snd.${j}`,A(0x40,0x44,i*12+j),lv);for(let j=0;j<4;j++)P(`${k}.fx.${j}`,A(0x4c,0x14,i*4+j),lv)}
    for(let j=0;j<12;j++){P(`bus.${j}.f`,A(0x4f,1,j),lv);P(`bus.${j}.mute`,A(0,0x45,j),mu)}for(let j=0;j<8;j++){P(`fx.${j}.f`,A(0x40,0x3c,j),lv);P(`fx.${j}.mute`,A(0,0x3c,j),mu);P(`dca.${j}.f`,A(0x4f,0x20,j),lv);P(`dca.${j}.mute`,A(2,0,j),mu)}for(let j=0;j<6;j++)P('mg.'+j,A(4,0,j),mu);P('main.f',A(0x4f,0,0),lv);P('main.mute',A(0,0x44,0),mu);this.burst=6;this.gap=8;this.name='Allen & Heath SQ'}
  up(){this.none='Konsol SQ tersambung, tetapi tidak menjawab. Samakan nomor MIDI Channel dengan Utility > General > MIDI di konsol.';this.r={s:0,d:[]};this.sync()}
  query(a){const b=0xb0|this.mc;this.w(Buffer.from([b,0x63,a>>7,b,0x62,a&127,b,0x60,0x7f]))}
  send(a,w){const b=0xb0|this.mc;this.w(Buffer.from([b,0x63,a>>7,b,0x62,a&127,b,0x06,w>>7,b,0x26,w&127]))}
  data(c){const r=this.r;for(const x of c){if(x>=0xf8)continue;if(x&128){r.s=x;r.d=[];continue}if(!r.s)continue;r.d.push(x);if(r.d.length<2)continue;const[n,v]=r.d;r.d=[];if(r.s!==(0xb0|this.mc))continue;if(n===0x63)r.m=v;else if(n===0x62)r.l=v;else if(n===6)r.v=v;else if(n===0x26&&r.m!==undefined)this.got(r.m<<7|r.l,r.v<<7|v)}}
}
/* Soundcraft Ui24R, Ui16, Ui12: WebSocket di port 80 */
class Ui extends Tcp{
  define(){const P=(k,a,t)=>this.P(k,a,t),amp=v=>(v<.055?Math.sin(28.559933214452666*v):1)*Math.exp((23.90844819639692+(-26.23877598214595+(12.195249692570245-.4878099877028098*v)*v)*v)*v)*2.676529517952372e-4;
    const lv=[p=>{const d=f2d(p);if(d<=-100)return 0;const t=Math.pow(10,d/20);if(amp(1)<=t)return 1;let a=0,b=1;for(let i=0;i<40;i++){const m=(a+b)/2;amp(m)<t?a=m:b=m}return+((a+b)/2).toFixed(10)},v=>{const x=amp(+v);return x<3.2e-5?0:d2f(20*Math.log10(x))}],on=[v=>v?1:0,v=>+v?1:0],off=[v=>v?0:1,v=>+v?0:1],pn=[v=>clamp((v+1)/2),v=>+v*2-1],F=log(20,22050),Q=log(.05,15),nm=txt(20);
    for(let i=0;i<24;i++){const k='ch.'+i,a='i.'+i;P(k+'.f',a+'.mix',lv);P(k+'.mute',a+'.mute',on);P(k+'.pan',a+'.pan',pn);P(k+'.n',a+'.name',nm);P(k+'.pol',a+'.invert',on);P(k+'.mg',a+'.mgmask',[(v,c)=>(c&~63)|(v&63),v=>v&63]);
      P(k+'.eq.on',a+'.eq.bypass',off);const h=a+'.eq.hpf.freq';P(k+'.hp.f',h,[(v,c,s)=>s[k+'.hp.on']?F[0](v):undefined,v=>+v>.001?F[1](+v):undefined]);P(k+'.hp.on',h,[(v,c,s)=>v?F[0](clamp(s[k+'.hp.f']||80,20.5,1000)):0,v=>+v>.001?1:0]);
      for(let b=0;b<4;b++){const q=`${k}.eq.b.${b}`,e=`${a}.eq.b${b+1}`;P(q+'.f',e+'.freq',[F[0],v=>Math.min(20000,F[1](+v))]);P(q+'.g',e+'.gain',lin(-20,20));P(q+'.q',e+'.q',[Q[0],v=>clamp(Q[1](+v),.3,10)]);P(q+'.t',e+'.freq',[()=>undefined,()=>'pk'])}
      for(let j=0;j<8;j++){P(`${k}.snd.${j}`,`${a}.aux.${j}.value`,lv);P(`${k}.pre.${j}`,`${a}.aux.${j}.post`,off)}for(let j=0;j<4;j++)P(`${k}.fx.${j}`,`${a}.fx.${j}.value`,lv)}
    for(const[K,a,n]of[['bus','a',8],['fx','f',4],['dca','v',6]])for(let j=0;j<n;j++){P(`${K}.${j}.f`,`${a}.${j}.mix`,lv);P(`${K}.${j}.mute`,`${a}.${j}.mute`,on);if(K!=='fx')P(`${K}.${j}.n`,`${a}.${j}.name`,nm)}
    for(let j=0;j<6;j++)P('mg.'+j,'mgmask',[(v,c)=>v?c|1<<j:c&~(1<<j),v=>v>>j&1]);P('main.f','m.mix',lv);this.dump=()=>{for(const[a,w]of this.pre||[])this.got(a,w)};this.name='Soundcraft Ui'}
  up(s){this.pre=new Map();this.hs=0;this.buf=Buffer.alloc(0);this.fr=new Frames((op,d)=>{if(op===9)return this.w(frame(d,10,1));if(op===8)return s.end();if(op!==1)return;const m=d.toString();if(!m.startsWith('3:::'))return;for(const l of m.slice(4).split('\n')){const x=/^SET([DS])\^([^^]+)\^([\s\S]*)$/.exec(l);if(!x)continue;const w=x[1]==='D'?+x[3]:x[3];this.last=Date.now();this.pre.set(x[2],w);if(this.s!=='connecting')this.got(x[2],w)}});
    s.write(`GET / HTTP/1.1\r\nHost: ${this.cfg.ip}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: ${crypto.randomBytes(16).toString('base64')}\r\n\r\n`)}
  data(c){if(!this.hs){this.buf=Buffer.concat([this.buf,c]);const e=this.buf.indexOf('\r\n\r\n');if(e<0)return;if(!/^HTTP\/1\.1 101/.test(this.buf.toString('latin1',0,20))){this.err='bukan mixer Ui';return this.sk.destroy()}this.hs=1;c=this.buf.subarray(e+4);this.ka=this.every(()=>this.w(frame('3:::ALIVE',1,1)),1000);this.later(()=>this.sync(),300)}if(c.length&&!this.fr.push(c))this.sk.destroy()}
  send(a,w){this.pre.set(a,w);this.w(frame(`3:::SET${typeof w==='string'?'S':'D'}^${a}^${w}`,1,1))}
}
const KINDS={x32:{n:'Behringer X32 / Midas M32',m:'x32',port:10023},xr18:{n:'Behringer X Air / Midas MR (XR12, XR16, XR18, MR18)',m:'xr18',port:10024},tf3:{n:'Yamaha TF',m:'tf3',port:49280},ql5:{n:'Yamaha QL / CL',m:'ql5',port:49280},dm3:{n:'Yamaha DM3',m:'dm3',port:49280},sq5:{n:'Allen & Heath SQ-5 / 6 / 7',m:'sq5',port:51325},ui24:{n:'Soundcraft Ui24R / Ui16 / Ui12',m:'ui24',port:80},sdq:{n:'DiGiCo SD / Quantum (DiGiCo Pad)',m:'s21',port:7001,rx:7000},s21:{n:'DiGiCo S21 / S31 (OSC)',m:'s21',port:9100,rx:8100}};
/* hanya alamat jaringan lokal */
const lan=s=>typeof s==='string'&&/^(\d{1,3}\.){3}\d{1,3}$/.test(s)&&s.split('.').every(n=>+n<256)&&/^(10\.|127\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(s);
function open(c,tell){const k=KINDS[c.kind];if(!k||!Object.hasOwn(KINDS,c.kind))throw Error('Jenis konsol tidak dikenal.');if(!lan(c.ip))throw Error('IP harus alamat jaringan lokal, misalnya 192.168.1.50.');const pt=(v,d)=>Number.isInteger(+v)&&+v>0&&+v<65536?+v:d,port=pt(c.port,k.port),cfg={kind:c.kind,ip:c.ip,rx:pt(c.rx,k.rx),ch:pt(c.ch,1),law:c.law==='audio'?'audio':'linear'};
  const L=new({x32:XCon,xr18:XCon,tf3:Yamaha,ql5:Yamaha,dm3:Yamaha,sq5:Sq,ui24:Ui,sdq:Digico,s21:Digico}[c.kind])(tell,cfg);if(L instanceof Osc)L.start(port,L instanceof Digico?cfg.rx:0);else L.dial(port);return L}
/* cari konsol X32 dan X Air di jaringan */
function scan(cb,extra=[]){const s=dgram.createSocket('udp4'),F=new Map(),done=()=>{try{s.close()}catch(_){}cb([...F.values()])};s.on('error',()=>{});s.on('message',(b,r)=>unosc(b,(a,v)=>{if(a!=='/xinfo'||!lan(r.address))return;F.set(r.address+r.port,{ip:r.address,kind:r.port===10024?'xr18':'x32',n:String(v[2]||''),d:String(v[1]||'')})}));
  s.bind(0,()=>{try{s.setBroadcast(true)}catch(_){}const T=new Set(['255.255.255.255','127.0.0.1',...extra]);for(const A of Object.values(os.networkInterfaces()))for(const a of A||[])if(a.family==='IPv4'||a.family===4){const i=a.address.split('.'),m=a.netmask.split('.');if(!a.internal)T.add(i.map((x,k)=>(x&m[k])|(~m[k]&255)).join('.'))}const go=()=>{for(const t of T)for(const p of[10023,10024])s.send(osc('/xinfo'),p,t,()=>{})};go();setTimeout(go,500);setTimeout(done,1600)})}
module.exports={open,scan,KINDS,osc,unosc,f2d,d2f};
