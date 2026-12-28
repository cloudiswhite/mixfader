/* DIBUAT OTOMATIS oleh alat/ambil-simulasi.js dari MixBeam. Jangan diubah di sini. */
'use strict';
/* ========== helpers ========== */
const $=id=>document.getElementById(id),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,frac=x=>x-Math.floor(x),TAU=Math.PI*2,RAD=Math.PI/180;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS={get(k,d){try{const v=localStorage.getItem('mixfader-'+k);return v?JSON.parse(v):d}catch(_){return d}},set(k,v){try{localStorage.setItem('mixfader-'+k,JSON.stringify(v));return true}catch(_){return false}}};
const clone=o=>JSON.parse(JSON.stringify(o));
let msgT;function toast(t){const m=$('msg');m.textContent=t;m.classList.add('on');clearTimeout(msgT);msgT=setTimeout(()=>m.classList.remove('on'),2800)}
const hex2=h=>{const n=parseInt(String(h).replace('#',''),16)||0;return[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]};
const toHex=c=>'#'+c.map(v=>Math.round(clamp(v)*255).toString(16).padStart(2,'0')).join('');
function hsv(h,s,v){h=frac(h)*6;const i=h|0,f=h-i,p=v*(1-s),q=v*(1-s*f),t=v*(1-s*(1-f));return[[v,t,p],[q,v,p],[p,v,t],[p,q,v],[t,p,v],[v,p,q]][i%6]}
function toHsv([r,g,b]){const v=Math.max(r,g,b),d=v-Math.min(r,g,b);let h=0;if(d)h=v===r?(g-b)/d/6:v===g?(2+(b-r)/d)/6:(4+(r-g)/d)/6;return[frac(h),v?d/v:0,v]}

/* ========== fixture library ==========
   A type: {id,name,cat,shape,role,ang:[min,max] beam degrees,pw relative power,pan,tilt degrees,modes:[{n,ch:[attr]}],cw,gobos,strMap}
   Attribute names: dim str r g b w ww wc a uv l c m y ct cw gobo grot prism prot zoom focus iris frost pan tilt speed fog fan macro none
   "x+" is the fine (16-bit) byte of x, "x.3" belongs to pixel 3. */
const ATTR={dim:'Dimmer',str:'Strobo',r:'Merah',g:'Hijau',b:'Biru',w:'Putih',ww:'Putih hangat',wc:'Putih dingin',a:'Amber',uv:'UV',l:'Lime',c:'Cyan',m:'Magenta',y:'Kuning',ct:'Suhu warna',cw:'Color wheel',gobo:'Gobo',grot:'Putar gobo',prism:'Prisma',prot:'Putar prisma',zoom:'Zoom',focus:'Fokus',iris:'Iris',frost:'Frost',pan:'Pan',tilt:'Tilt',speed:'Kecepatan P/T',fog:'Asap',fan:'Kipas',macro:'Macro',none:'Tidak dipakai'};
const DEF={dim:0,str:0,r:1,g:1,b:1,pan:.5,tilt:.5,zoom:.4,focus:.5,iris:1,frost:0,gobo:0,grot:0,prism:0,prot:0,fog:0,fan:.5,speed:0,macro:0,ct:.5};
const CW0=[['Putih','#ffffff'],['Merah','#ff1408'],['Oranye','#ff7a00'],['Kuning','#ffe000'],['Hijau','#12e02a'],['Cyan','#10d8ff'],['Biru','#1230ff'],['Magenta','#ff18c8'],['Ungu','#7a14ff'],['CTO','#ffc27a']].map(([n,h],i)=>({n,h,v:i*14/255}));
const GOB=['Terbuka','Titik','Garis','Bintang','Cincin','Kerucut','Dedaunan','Jendela','Spiral'];
const GB0=GOB.map((n,i)=>({n,k:i,v:i*12/255}));
const CATS=['Moving head','PAR dan wash','Bar dan pixel','Konvensional','Strobo dan blinder','Laser dan efek','Asap','Lainnya','Impor'];
const px=(n,c)=>Array.from({length:n},(_,i)=>c.split('').map(x=>x+'.'+i)).flat();
const TY={};
function ty(id,name,cat,shape,role,ang,pw,modes,x={}){TY[id]={id,name,cat:CATS[cat],shape,role,ang,pw,pan:540,tilt:shape==='scan'?90:270,modes:modes.map(([n,c])=>({n,ch:Array.isArray(c)?c:c.split(' ')})),...x}}
const MV='pan pan+ tilt tilt+ speed',W={cw:CW0,gobos:GB0};
ty('spot','Moving head spot',0,'mover','spot',[14,24],1.1,[['16 ch',MV+' cw gobo grot prism prot focus zoom str dim frost none'],['11 ch','pan tilt speed cw gobo grot prism focus str dim none']],W);
ty('beam','Moving head beam',0,'mover','beam',[2,4],2.2,[['16 ch','cw str dim gobo prism prot none frost focus pan pan+ tilt tilt+ speed none none'],['12 ch','cw str dim gobo prism frost focus pan tilt speed none none']],W);
ty('wash','Moving head wash zoom RGBW',0,'mover','wash',[8,52],1.1,[['16 ch',MV+' dim dim+ str r g b w ct zoom macro none'],['10 ch','pan tilt dim str r g b w zoom speed']]);
ty('hybrid','Moving head hybrid BSW CMY',0,'mover','spot',[3,42],1.7,[['24 ch','pan pan+ tilt tilt+ speed dim dim+ str c m y ct cw gobo grot macro prism prot focus zoom iris frost none none']],W);
ty('profile','Moving head profile LED CMY',0,'mover','spot',[6,48],1.6,[['22 ch','pan pan+ tilt tilt+ speed str dim dim+ c m y ct cw gobo grot prism prot iris zoom focus frost none']],W);
ty('mini','Mini moving head',0,'mini','spot',[11,16],.6,[['11 ch','pan pan+ tilt tilt+ cw gobo str dim speed macro none'],['9 ch','pan tilt cw gobo str dim speed macro none']],W);
ty('miniwash','Mini wash 7×12W RGBW',0,'mini','wash',[25,25],.7,[['14 ch','pan pan+ tilt tilt+ speed dim str r g b w macro none none'],['9 ch','pan tilt dim r g b w speed none']]);
ty('ring','Moving wash pixel 19 LED',0,'mover','wash',[5,50],1.2,[['27 ch',[...'pan pan+ tilt tilt+ speed dim str zoom ct'.split(' '),...px(6,'rgb')]]],{pixR:6});
ty('scan','Scanner',0,'scan','spot',[12,16],.8,[['8 ch','pan tilt cw gobo grot str dim speed']],{...W,pan:180});
ty('parrgb','LED PAR RGB',1,'par','wash',[25,25],.6,[['3 ch','r g b'],['4 ch','dim r g b'],['7 ch','dim r g b str macro none']]);
ty('parw','LED PAR RGBW',1,'par','wash',[25,25],.75,[['8 ch','dim r g b w str macro none'],['4 ch','r g b w'],['5 ch','dim r g b w']]);
ty('par6','LED PAR RGBWA+UV',1,'par','wash',[25,25],.8,[['10 ch','dim r g b w a uv str macro none'],['6 ch','r g b w a uv']]);
ty('up','Uplight baterai RGBWA+UV',1,'up','wash',[35,35],.6,[['6 ch','r g b w a uv'],['10 ch','dim r g b w a uv str macro none']]);
ty('cob','COB PAR putih hangat/dingin',1,'par','front',[45,45],.9,[['2 ch','ww wc'],['4 ch','dim ww wc str']]);
ty('zoomw','LED wash zoom RGBL',1,'par','wash',[10,60],1,[['9 ch','dim dim+ str r g b l zoom none']]);
ty('panel','LED panel soft light',1,'panel','front',[90,90],.8,[['2 ch','dim ct'],['8 ch','dim ct r g b w str none']]);
ty('bar8','LED bar pixel 8 segmen RGB',2,'bar','bar',[35,35],.8,[['24 ch',px(8,'rgb')],['26 ch',['dim','str',...px(8,'rgb')]],['4 ch','dim r g b']],{len:1});
ty('barw','LED wall washer RGBWA',2,'bar','bar',[40,40],.9,[['7 ch','dim r g b w a str'],['5 ch','r g b w a']],{len:1});
ty('tube','Pixel tube 16 px RGBW',2,'tube','bar',[120,120],.35,[['64 ch',px(16,'rgbw')],['48 ch',px(16,'rgb')],['4 ch','r g b w']],{len:1});
ty('sun','Sunstrip 10 lampu',2,'bar','blind',[40,40],1,[['10 ch',Array.from({length:10},(_,i)=>'dim.'+i)],['1 ch','dim']],{len:1,warm:1});
ty('mat','Matrix 5×5 RGB',2,'mat','bar',[40,40],1.1,[['75 ch',px(25,'rgb')],['79 ch',['dim','str','macro','none',...px(25,'rgb')]]]);
ty('mbar','Moving bar 8 beam RGBW',2,'mbar','beam',[4,4],1.3,[['38 ch',['tilt','tilt+','speed','dim','str','macro',...px(8,'rgbw')]],['12 ch','tilt tilt+ speed dim str r g b w macro none none']],{len:1,pan:0,tilt:220});
ty('par64','PAR 64',3,'par','wash',[24,24],.9,[['1 ch','dim']],{warm:1});
ty('fres','Fresnel',3,'fres','front',[12,55],1,[['1 ch','dim'],['2 ch','dim zoom']],{warm:1});
ty('ers','Profile ellipsoidal',3,'ers','front',[19,36],1.1,[['1 ch','dim'],['2 ch','dim zoom']],{warm:1,gobos:GB0});
ty('ledp','LED profile RGBL',3,'ers','front',[19,36],1.1,[['7 ch','dim dim+ r g b l str']],{gobos:GB0});
ty('cyc','Cyc / horizon light',3,'panel','wash',[100,100],.7,[['1 ch','dim'],['5 ch','dim r g b w']]);
ty('fol','Follow spot',3,'ers','front',[6,14],1.6,[['5 ch','dim iris cw str frost'],['1 ch','dim']],{cw:CW0});
ty('strobe','Strobo xenon 3000W',4,'panel','strobe',[110,110],2.2,[['4 ch','dim none str macro'],['2 ch','dim str']]);
ty('strrgb','Strobo LED RGB + putih',4,'panel','strobe',[110,110],2,[['8 ch','dim str w r g b macro none'],['14 ch',['dim','str',...px(4,'rgb')]]]);
ty('bl2','Blinder 2 lampu',4,'bl2','blind',[60,60],1.5,[['1 ch','dim'],['2 ch','dim.0 dim.1']],{warm:1});
ty('bl8','Blinder 8 lampu',4,'bl8','blind',[70,70],2.4,[['1 ch','dim'],['2 ch','dim none']],{warm:1});
ty('laser','Laser RGB',5,'laser','laser',[60,60],1,[['12 ch','macro dim gobo grot pan tilt zoom speed r g b none'],['7 ch','macro dim gobo grot pan tilt r']],{pan:60,tilt:40,gobos:[{n:'Kipas',k:0,v:0},{n:'Kerucut',k:1,v:.2},{n:'Titik',k:2,v:.4}]});
ty('derby','Derby / efek multi-beam',5,'par','laser',[70,70],.7,[['6 ch','dim r g b str grot']],{derby:1});
ty('uvb','UV cannon',5,'panel','wash',[70,70],.6,[['1 ch','dim'],['2 ch','dim str']],{tint:'#5a12ff'});
ty('mball','Motor mirror ball',5,'ball','other',[1,1],0,[['1 ch','grot']]);
ty('haze','Hazer',6,'fog','fog',[1,1],0,[['2 ch','fog fan'],['1 ch','fog']],{haze:1});
ty('fogm','Fog machine',6,'fog','fog',[1,1],0,[['1 ch','fog'],['3 ch','fog fan none']]);
ty('co2','CO₂ jet',6,'fog','co2',[1,1],0,[['1 ch','fog']],{jet:1});
ty('low','Low fog',6,'fog','fog',[1,1],0,[['2 ch','fog fan']],{lowf:1});
ty('dimr','Dimmer 1 kanal',7,'par','front',[40,40],.7,[['1 ch','dim']],{warm:1});
ty('dim4','Dimmer pack 4 kanal',7,'box','other',[1,1],0,[['4 ch','dim.0 dim.1 dim.2 dim.3']]);
ty('relay','Relay / switch',7,'box','other',[1,1],0,[['1 ch','macro']]);
ty('house','Lampu ruangan',7,'panel','house',[120,120],.5,[['1 ch','dim'],['2 ch','dim ct']],{warm:1});
const ROLE={spot:'Spot',beam:'Beam',wash:'Wash',front:'Front',bar:'Bar pixel',blind:'Blinder',strobe:'Strobo',laser:'Laser',fog:'Asap',co2:'CO₂',house:'Ruangan',other:'Lainnya'};

/* ========== show state ========== */
let S;const EXN=40;
const blank=()=>({v:1,app:'mixbeam',name:'Show baru',nid:1,stage:{w:12,d:8,h:6,haze:.55,amb:.22,sh:0,tw:3,tl:0},venue:{on:0,out:0,x0:-14,x1:14,z0:-7,z1:23,h:9},types:{},fx:[],obj:[],groups:[],pal:[],execs:Array(EXN).fill(null),link:{bpm:1,beat:1,xf:0,xfA:0,xfB:1,vj:1,mst:1,clips:{},track:1},auto:{bars:4,fx:.7,strobe:0,mm:0,vis:1,vc:1,vt:1,vm:1,vd:1,vp:0,mv:.8},midi:{}});
const T=f=>S.types[f.type]||TY[f.type]||TY.dimr;
const MODE=f=>T(f).modes[f.mode]||T(f).modes[0];
const has=(f,a)=>attrs(f).has(a);
const atC=new WeakMap();function attrs(f){const m=MODE(f);let s=atC.get(m);if(!s){s=new Set(m.ch.filter(a=>!a.endsWith('+')).map(a=>a.split('.')[0]));s.delete('none');s.px=m.ch.reduce((n,a)=>Math.max(n,a.includes('.')?parseInt(a.split('.')[1])+1:0),0);atC.set(m,s)}return s}
const nPx=f=>attrs(f).px;
const mover=f=>has(f,'pan')||has(f,'tilt');
const colorable=f=>{const a=attrs(f);return a.has('r')||a.has('c')||a.has('cw')};
const byId=id=>S.fx.find(f=>f.id===id)||S.obj.find(o=>o.id===id);
const isF=o=>o&&o.type!==undefined;
/* first free address for n channels, a fixture never crosses a universe */
function freeAddr(n,u0=1,skip){const used={};for(const f of S.fx){if(skip&&skip.has(f.id))continue;const b=used[f.u]||(used[f.u]=new Uint8Array(513));for(let i=0;i<MODE(f).ch.length;i++)if(f.a+i<=512)b[f.a+i]=1}
  for(let u=u0;u<=128;u++){const b=used[u];if(!b)return[u,1];let run=0;for(let a=1;a<=512;a++){run=b[a]?0:run+1;if(run===n)return[u,a-n+1]}}return[1,1]}
function conflicts(){const own={},bad=new Set();for(const f of S.fx)for(let i=0;i<MODE(f).ch.length;i++){const k=f.u+':'+(f.a+i);if(f.a+i>512)bad.add(f.id);if(own[k]!==undefined){bad.add(f.id);bad.add(own[k])}else own[k]=f.id}return bad}
const SHORT={spot:'Spot',beam:'Beam',wash:'Wash',hybrid:'Hybrid',profile:'Profile MH',mini:'Mini spot',miniwash:'Mini wash',ring:'Ring wash',scan:'Scan',parrgb:'PAR',parw:'PAR',par6:'PAR 6in1',up:'Uplight',cob:'COB',zoomw:'Zoom PAR',panel:'Panel',bar8:'Bar',barw:'Washer',tube:'Tube',sun:'Sunstrip',mat:'Matrix',mbar:'Beam bar',par64:'PAR64',fres:'Fresnel',ers:'Profile',ledp:'Profile',cyc:'Cyc',fol:'Follow',strobe:'Strobo',strrgb:'Strobo',bl2:'Blinder',bl8:'Blinder',laser:'Laser',derby:'Derby',uvb:'UV',mball:'Mirror ball',haze:'Hazer',fogm:'Fog',co2:'CO₂',low:'Low fog',dimr:'Dimmer',dim4:'Dimmer pack',relay:'Relay',house:'Ruang'};
function addFx(type,o={}){const t=S.types[type]||TY[type],mode=o.mode||0,n=t.modes[mode].ch.length,[u,a]=freeAddr(n),num=S.fx.filter(f=>f.type===type).length+1;
  const f={id:S.nid++,type,mode,u,a,name:(SHORT[type]||t.name)+' '+num,x:0,y:S.stage.h,z:0,ry:0,rx:0,hang:1,...o};if(!f.hang&&o.y===undefined)f.y=0;S.fx.push(f);return f}
function addObj(k,o={}){const d={truss:{w:6,h:.3,d:.3,y:S.stage.h},tower:{w:.3,h:S.stage.h,d:.3},riser:{w:3,h:.4,d:2},screen:{w:4,h:2.25,d:.12,y:1.5},booth:{w:2,h:1,d:.8},person:{w:.5,h:1.75,d:.3},speaker:{w:.6,h:1.6,d:.6},wall:{w:12,h:5,d:.1},table:{w:1.6,h:.75,d:1.6},pew:{w:4,h:.45,d:.5},ring:{w:5,h:.3,d:5,y:S.stage.h},stairs:{w:1.2,h:.6,d:.9},barrier:{w:4,h:1.1,d:.9},curtain:{w:6,h:4,d:.12},drum:{w:1.8,h:1.2,d:1.5},keys:{w:1.4,h:.95,d:.4},mic:{w:.3,h:1.5,d:.3},box:{w:1,h:1,d:1},pillar:{w:.4,h:4,d:.4},aud:{w:10,h:.1,d:6,au:'stand',y:-S.stage.sh,z:S.stage.d/2+S.stage.tl+5}}[k];
  const q={id:S.nid++,k,x:0,y:0,z:0,ry:0,...d,...o};S.obj.push(q);return q}

/* undo keeps whole snapshots: a show is small JSON */
let undoS=[],redoS=[],saveT;
function mark(){undoS.push(JSON.stringify(S));if(undoS.length>60)undoS.shift();redoS=[]}
function touch(){clearTimeout(saveT);saveT=setTimeout(()=>{if(!LS.set('show',S))toast('Penyimpanan browser penuh. Simpan show ke file.')},500)}
function mut(fn){mark();const r=fn();changed();return r}
function swap(a,b){if(!a.length)return;b.push(JSON.stringify(S));S=JSON.parse(a.pop());sel=new Set([...sel].filter(byId));changed()}

/* ========== engine: beat clock, cues, effects, DMX buffers ========== */
const now=()=>performance.now()/1000;
const BT={pos:0,bpm:120,t:now(),src:'clock',seen:-99,taps:[]};
function setBpm(b){if(b>=40&&b<=240)BT.bpm=b}
/* lock to a beat from outside: pull gently when close, jump when far */
function onBeat(n,src){BT.src=src;BT.seen=now();let k=Math.round(BT.pos);if(n>=0){k=Math.floor(BT.pos/4)*4+n%4;while(BT.pos-k>2)k+=4;while(k-BT.pos>2)k-=4}const d=k-BT.pos;BT.pos+=Math.abs(d)<.3?d*.5:d}
function tap(){const t=now(),A=BT.taps;if(A.length&&t-A[A.length-1]>2)A.length=0;A.push(t);if(A.length>8)A.shift();if(A.length>2)setBpm(60*(A.length-1)/(t-A[0]));onBeat(A.length===1?0:-1,'tap');BT.src='clock'}

const EF={dsine:['dim','Gelombang'],dchase:['dim','Chase'],dsaw:['dim','Ekor'],drand:['dim','Kerlip acak'],dbeat:['dim','Denyut beat'],dbuild:['dim','Isi bertahap'],dstr:['dim','Kedip cepat'],vdim:['dim','Terang dari visual LED'],
 crain:['rgb','Pelangi'],cwave:['rgb','Gelombang 2 warna'],cswap:['rgb','Tukar 2 warna'],cchase:['rgb','Chase warna'],vrgb:['rgb','Warna dari visual LED'],
 pcirc:['pt','Lingkaran'],peight:['pt','Angka 8'],ppan:['pt','Sapu pan'],ptilt:['pt','Ayun tilt'],pbally:['pt','Ballyhoo'],pfan:['pt','Buka tutup kipas'],vmove:['pt','Gerak dari visual LED']};
const hash=n=>frac(Math.sin(n*127.1+11.7)*43758.5453);
function wave(k,p,i,n,bp){switch(k){case'dsine':return .5-.5*Math.cos(p*TAU);case'dchase':return p<Math.max(.13,1/Math.max(2,n))*1.6?1:0;case'dsaw':return Math.pow(1-p,2);
  case'drand':return hash(Math.floor(bp*4)*7+i)>.62?1:0;case'dbeat':return Math.exp(-p*4);case'dbuild':return(i+.5)/n<p?1:0;case'dstr':return p<.5?1:0}return 1}
const P={v:{},fx:[]};let sel=new Set();
const R={ex:Array.from({length:EXN},()=>({on:0,idx:-1,cur:{},from:{},fx:[],fx0:[],t0:0,seq:0,off:0,lvl:1})),auto:null,hold:{},bo:0,gm:1,blind:0,out:new Map(),uni:new Map(),haze:0,seq:1};
const SNAP=new Set(['gobo','cw','macro','prism','str']);
function runVals(x,t){const c=x.cue,p=c?clamp((t-x.t0-(c.delay||0))/Math.max(.001,c.fade||0)):1;x.p=p;const o={};for(const id in x.to){const a=x.to[id],b=x.from[id]||{},r=o[id]={};for(const k in a){const fr=b[k]??(k==='dim'||k==='fog'?0:a[k]);r[k]=SNAP.has(k)||k[0]==='#'?(p>0?a[k]:fr):lerp(fr,a[k],p)}}
  if(p<1)for(const id in x.from){const b=x.from[id];if(b.dim>0&&!(x.to[id]&&'dim'in x.to[id]))(o[id]||(o[id]={...b})).dim=b.dim*(1-p)}return o}
function startCue(x,c){const t=now(),base={};
  const prev=x.on?x.vals||{}:{};for(const id in c.v){const q=R.out.get(+id);base[id]=q?{...q.v}:{};for(const k in base[id])if(!(k in c.v[id]))delete base[id][k];base[id].dim=prev[id]?.dim??0;if('fog'in c.v[id])base[id].fog=prev[id]?.fog??0;if(!('dim'in c.v[id]))delete base[id].dim}
  for(const id in prev)if(!base[id])base[id]=prev[id];else if(prev[id].dim>0&&base[id].dim===undefined)base[id].dim=prev[id].dim;
  x.fx0=x.on?x.fx:[];x.from=base;x.to=c.v;x.fx=c.fx||[];x.cue=c;x.t0=t;x.b0=BT.pos;x.p=0;if(!x.on||x.off)x.seq=R.seq++;x.on=1;x.off=0}
function goEx(i,dir=1,to){const e=S.execs[i],x=R.ex[i];if(!e||!e.cues.length)return;let k=to??(x.on&&!x.off?x.idx+dir:0);const n=e.cues.length;if(to===undefined&&(k>=n||k<0)){if(n===1)k=0;else if(e.loop===0){if(dir>0)return offEx(i);k=0}else k=(k+n)%n}
  x.idx=k;const c=e.cues[k];if(x.lvl===0){x.lvl=1}startCue(x,c);x.seq=R.seq++;if(c.mm)linkSend('vj',{action:'scene',index:c.mm-1});exUi()}
function offEx(i,t=.6){const x=R.ex[i];if(x.on&&!x.off){x.off=now();x.offT=t}exUi()}
function fxVals(f){return f.ids}
/* an effect only colours or moves lamps that no later look or the programmer has taken over (q.o: who set it last) */
function applyFx(list,amt,out,bp,own=1e9){const vl=visLive(),tm=now();for(const f of list){const D=EF[f.k];if(!D||amt<=0||f.k[0]==='v'&&!vl)continue;const kind=D[0],ids=f.ids.filter(id=>{const q=out.get(id);return q&&(kind==='dim'||(q.o[kind]??-1)<=own)});if(!ids.length)continue;const un=[];
  for(const id of ids){const q=out.get(id),n=kind==='pt'?0:q.np;if(n>1)for(let j=0;j<n;j++)un.push([q,f.dir===2&&n>1?n-1-j:j]);else un.push([q,-1])}
  const n=un.length,c1=hex2(f.c1||'#ff3000'),c2=hex2(f.c2||'#1030ff');
  un.forEach(([q,j],i)=>{let pos=f.mir?Math.abs(i-(n-1)/2)*2:i;const ph=frac(bp/(f.beats||4)*(f.dir===1?-1:1)-pos/n*(f.spread??1)+64),s=(f.size??1)*amt;if(f.k[0]==='v'){visFx(f,q,j,i,s,tm);return}
    if(kind==='dim'){const w=wave(f.k,ph,i,n,bp*4/(f.beats||4)),m=1-s+s*w;if(j<0)q.v.dim*=m;else q.px[j*4+3]*=m}
    else if(kind==='rgb'){let c;if(f.k==='crain')c=hsv(ph,1,1);else if(f.k==='cwave'){const w=.5-.5*Math.cos(ph*TAU);c=c1.map((v,z)=>lerp(v,c2[z],w))}else if(f.k==='cswap')c=(Math.floor(bp/(f.beats||4))+i)%2?c1:c2;else c=ph<Math.max(.15,1.5/n)?c1:c2;
      if(j<0){const v=q.v;v.r=lerp(v.r,c[0],s);v.g=lerp(v.g,c[1],s);v.b=lerp(v.b,c[2],s);delete v.w}else for(let z=0;z<3;z++)q.px[j*4+z]=lerp(q.px[j*4+z],c[z],s)}
    else{const a=ph*TAU,z=s*.22;let dx=0,dy=0;switch(f.k){case'pcirc':dx=Math.cos(a)*.6;dy=Math.sin(a);break;case'peight':dx=Math.sin(a)*.7;dy=Math.sin(a*2)*.6;break;case'ppan':dx=Math.sin(a);break;case'ptilt':dy=Math.sin(a);break;case'pbally':dx=Math.sin(a+i*1.7)*.8;dy=Math.sin(a*2+i*2.3)*.8;break;case'pfan':dx=(n>1?i/(n-1)*2-1:0)*Math.sin(a)}
      q.v.pan=clamp(q.v.pan+dx*z);q.v.tilt=clamp(q.v.tilt+dy*z)}})}}
let lastT=now();
function engine(){const t=now(),dt=Math.min(.25,t-lastT);lastT=t;BT.pos+=dt*BT.bpm/60;const bp=BT.pos,out=R.out;
  if(out.size!==S.fx.length)out.clear();
  for(const f of S.fx){let q=out.get(f.id);const n=nPx(f);if(!q||q.np!==n)out.set(f.id,q={np:n,px:n?new Float32Array(n*4):null});q.f=f;q.o={};q.v={...DEF};if(f.dz!==undefined)q.v.zoom=f.dz}
  visTick(dt);const pb=[];if(R.auto)pb.push([R.auto,1]);
  R.ex.forEach((x,i)=>{if(!x.on)return;let l=x.lvl;if(x.off){const k=1-(t-x.off)/x.offT;if(k<=0){x.on=0;x.idx=-1;x.vals=null;x.off=0;exUi();return}l*=k}pb.push([x,l,i])});
  pb.sort((a,b)=>a[0].seq-b[0].seq);
  const fl=[];
  let ow=0,next=0;for(const[x,l,i]of pb){ow++;const V=x.vals=runVals(x,t);for(const id in V){const q=out.get(+id);if(!q)continue;const a=V[id];for(const k in a){if(k==='dim')q.v.dim=Math.max(q.v.dim,a.dim*l);else if(k==='fog')q.v.fog=Math.max(q.v.fog,a.fog*l);else if(l>0)q.v[k]=a[k]}if('r'in a&&!('w'in a))delete q.v.w;if(l>0){if('r'in a||'cw'in a)q.o.rgb=ow;if('pan'in a||'tilt'in a)q.o.pt=ow}}
    fl.push([x.fx0,l*(1-x.p),ow],[x.fx,l*x.p,ow]);
    /* automatic next cue */
    if(i!==undefined&&!x.off&&x.cue&&x.p>=1){const e=S.execs[i],c=x.cue;if(e&&e.cues.length>1){if(c.trig==='time'&&t-x.t0>=(c.delay||0)+(c.fade||0)+(+c.tv||1))next=1;else if(c.trig==='beat'&&Math.floor(bp+.02)-Math.floor(x.b0+.02)>=(+c.tv||4))next=1;if(next){const s=x.seq;goEx(i);x.seq=s;next=0}}}}
  for(const id in P.v){const q=out.get(+id);if(q&&!R.blind){Object.assign(q.v,P.v[id]);if('r'in P.v[id]&&!('w'in P.v[id]))delete q.v.w;const a=P.v[id];if('r'in a||'cw'in a)q.o.rgb=1e6;if('pan'in a||'tilt'in a)q.o.pt=1e6}}
  for(const q of out.values())if(q.px)for(let j=0;j<q.np;j++){q.px[j*4]=q.v.r;q.px[j*4+1]=q.v.g;q.px[j*4+2]=q.v.b;q.px[j*4+3]=1}
  for(const[f,a,w]of fl)applyFx(f,a,out,bp,w);if(!R.blind)applyFx(P.fx,1,out,bp);
  if(R.auto)autoTick(bp);
  const h=R.hold,st=h.hSt||R.lkStrobe||(R.mmStrobe=S.link.mst&&ledStrobe()),so=st&&frac(t*8)<.4;let fog=0;
  for(const q of out.values()){const v=q.v,role=T(q.f).role;
    if(st){v.dim=so?1:0;v.r=v.g=v.b=1;delete v.w;if(q.px)q.px.fill(1)}
    if(h.hBl&&(role==='blind'||role==='front'||role==='strobe')){v.dim=1;if(q.px)for(let j=0;j<q.np;j++)q.px[j*4+3]=1}
    if(h.hFg&&(role==='fog'||role==='co2'))v.fog=1;
    v.dim*=R.gm;if(R.bo||R.lkBlack){v.dim=0}if(v.fog>0&&!T(q.f).jet)fog=Math.max(fog,v.fog)}
  R.haze+=((fog>0?1:0)-R.haze)*dt*(fog>0?.12:.03);
  dmx()}
const u8=v=>Math.round(clamp(v)*255);
function nearCW(t,c){let b=0,d=9;(t.cw||[]).forEach((s,i)=>{const h=hex2(s.h),m=Math.max(...c,.001),e=Math.hypot(h[0]-c[0]/m,h[1]-c[1]/m,h[2]-c[2]/m);if(e<d){d=e;b=i}});return b}
function dmx(){for(const f of S.fx){const t=T(f),q=R.out.get(f.id),v=q.v,A=attrs(f),M=MODE(f).ch;let U=R.uni.get(f.u);if(!U)R.uni.set(f.u,U=new Uint8Array(512));
    const master=M.includes('dim'),mix=A.has('r')||A.has('c'),str=t.strMap||{open:0,a:.04,b:1};
    for(let i=0;i<M.length;i++){const ad=f.a-1+i;if(ad>511)break;const raw=v['#'+i];if(raw!==undefined){U[ad]=u8(raw);continue}
      let ch=M[i],fine=0;if(ch.endsWith('+')){fine=1;ch=ch.slice(0,-1)}let j=-1;const d=ch.indexOf('.');if(d>0){j=+ch.slice(d+1);ch=ch.slice(0,d)}
      if(ch==='none'){U[ad]=0;continue}
      const pd=j>=0&&q.px?q.px[j*4+3]:1,C=j>=0&&q.px?[q.px[j*4],q.px[j*4+1],q.px[j*4+2]]:[v.r,v.g,v.b],k=pd*(master?1:v.dim);let x;
      switch(ch){case'dim':x=j>=0&&!master?v.dim*pd:j>=0?pd:v.dim*(q.px&&!mix?1:1);break;case'r':x=C[0]*k;break;case'g':x=C[1]*k;break;case'b':x=C[2]*k;break;
        case'w':x=(v.w??Math.min(...C))*k;break;case'l':x=(v.l??Math.min(C[0],C[1])*.6)*k;break;case'a':x=(v.a??0)*k;break;case'uv':x=(v.uv??0)*k;break;
        case'ww':x=(1-v.ct)*2*k;break;case'wc':x=v.ct*2*k;break;case'c':x=1-C[0];break;case'm':x=1-C[1];break;case'y':x=1-C[2];break;
        case'cw':x=v.cw??(mix?0:t.cw?.[nearCW(t,C)]?.v??0);break;case'str':x=v.str>0?str.a+v.str*(str.b-str.a):str.open;break;case'iris':x=1-v.iris;break;
        case'pan':x=f.ip?1-v.pan:v.pan;break;case'tilt':x=f.it?1-v.tilt:v.tilt;break;default:x=v[ch]??0}
      const has2=M[i+1]===ch+(j>=0?'.'+j:'')+'+'||fine;if(has2){const w=Math.round(clamp(x)*65535);U[ad]=fine?w&255:w>>8}else U[ad]=u8(x)}}}
/* what the eye sees: colour of the light including white, amber, uv, wheel and strobe */
function seen(q,j=-1){const f=q.f,t=T(f),v=q.v,A=attrs(f);let c;const p=q.px;if(t.tint)c=hex2(t.tint);else if(j>=0&&p&&(A.has('r')||A.has('c')))c=[p[j*4],p[j*4+1],p[j*4+2]];
  else if(A.has('r')||A.has('c')){c=[v.r,v.g,v.b];if(v.cw>0&&t.cw){const w=hex2(slot(t.cw,v.cw)?.h||'#fff');c=c.map((x,i)=>x*w[i])}}
  else if(A.has('cw')&&t.cw)c=hex2((v.cw!==undefined?slot(t.cw,v.cw):t.cw[nearCW(t,[v.r,v.g,v.b])])?.h||'#ffffff');
  else if(A.has('ww')||A.has('ct'))c=[1,lerp(.68,.97,v.ct),lerp(.36,1,v.ct)];else c=t.warm?[1,.72,.42]:[1,1,1];
  if(A.has('r')){const w=v.w||0,a=v.a||0,u=v.uv||0;if(w||a||u)c=[c[0]+w*.8+a+u*.35,c[1]+w*.8+a*.55+u*.05,c[2]+w*.8+u]}
  let d=v.dim*(j>=0&&p?p[j*4+3]:1);if(v.str>0&&A.has('str'))d*=frac(now()*(1+v.str*13)+f.id*.0)<.35?1.3:0;return[c[0]*d,c[1]*d,c[2]*d]}
const slot=(L,v)=>{let b=L[0];for(const s of L)if(v>=s.v-.003&&s.v>=b.v)b=s;return b};

/* ========== geometry: where a head points, and how to aim it ==========
   x right, y up, z towards the audience. Hung fixtures rest pointing down, floor fixtures up. */
function m3(ry,rx){const c=Math.cos(ry*RAD),s=Math.sin(ry*RAD),C=Math.cos(rx*RAD),Z=Math.sin(rx*RAD);return[c,0,-s,s*Z,C,c*Z,s*C,-Z,c*C]}
const mv=(m,v)=>[m[0]*v[0]+m[3]*v[1]+m[6]*v[2],m[1]*v[0]+m[4]*v[1]+m[7]*v[2],m[2]*v[0]+m[5]*v[1]+m[8]*v[2]];
const mt=(m,v)=>[m[0]*v[0]+m[1]*v[1]+m[2]*v[2],m[3]*v[0]+m[4]*v[1]+m[5]*v[2],m[6]*v[0]+m[7]*v[1]+m[8]*v[2]];
const norm=v=>{const l=Math.hypot(...v)||1;return[v[0]/l,v[1]/l,v[2]/l]};
function headDir(f,v){const t=T(f),Pn=mover(f)?(v.pan-.5)*t.pan*RAD:0,Tl=mover(f)?(v.tilt-.5)*t.tilt*RAD:0,s=f.hang?-1:1,sT=Math.sin(Tl);return mv(m3(f.ry,f.rx),[s*sT*Math.sin(Pn),s*Math.cos(Tl),s*sT*Math.cos(Pn)])}
function aim(f,p,cur){const t=T(f),s=f.hang?-1:1,l=mt(m3(f.ry,f.rx),norm([p[0]-f.x,p[1]-f.y,p[2]-f.z])).map(x=>x*s),Tl=Math.acos(clamp(l[1],-1,1))/RAD,Pn=Math.atan2(l[0],l[2])/RAD;let best=null,bd=1e9;const c=cur?(cur.pan-.5)*t.pan:0;
  if(!t.pan){const tl=Math.atan2(l[2],l[1])/RAD;return{pan:.5,tilt:clamp(tl/t.tilt+.5)}}
  for(const[a,b]of[[Pn,Tl],[Pn+180,-Tl],[Pn-180,-Tl],[Pn+360,Tl],[Pn-360,Tl]]){if(Math.abs(a)>t.pan/2||Math.abs(b)>t.tilt/2)continue;const d=Math.abs(a-c);if(d<bd){bd=d;best={pan:a/t.pan+.5,tilt:b/t.tilt+.5}}}
  return best||{pan:clamp(Pn/t.pan+.5),tilt:clamp(Tl/t.tilt+.5)}}

/* ========== autopilot: builds a new look from the rig every few bars ========== */
const PALS=[['#ff2a00','#ffb000'],['#1030ff','#00d8ff'],['#ff00a8','#2a20ff'],['#00e04a','#1060ff'],['#ff1408','#ffffff'],['#7a14ff','#ff18c8'],['#00d8ff','#ff5a00'],['#ffb000','#ff00a8']];
const roleIds=r=>S.fx.filter(f=>r.includes(T(f).role)).map(f=>f.id);
let autoN=0,autoB=-1e9,autoK=0,autoV='',autoT=-99,autoQ=0;const visKey=()=>visOn()?(S.auto.vt?VX.th:'x')+'|'+VX.cuts:'';
function look(o){const v={},fx=[],W=(ids,a)=>ids.forEach((id,i)=>{v[id]={...v[id],...(typeof a==='function'?a(id,i,ids.length):a)}}),c=h=>{const[r,g,b]=hex2(h);return{r,g,b}};o({W,fx:(k,ids,x={})=>ids.length&&fx.push({k,ids,beats:4,size:1,spread:1,...x}),c});return{v,fx}}
function fanPos(ids,tl,sp,z=0){return(id,i,n)=>{const f=byId(id),x=n>1?i/(n-1)*2-1:0;return aim(f,[f.x+x*sp,tl,z])}}
function autoLook(seed){const p=PALS[(autoK+Math.floor(seed/4))%PALS.length],r=k=>hash(seed*3.1+k+autoK),wash=roleIds(['wash']),spot=roleIds(['spot','beam']),bar=roleIds(['bar']),bl=roleIds(['blind']),en=S.auto.fx;
  return look(({W,fx,c})=>{const big=r(1)<.5+en*.4;W(wash,(id,i)=>({dim:.85,...c(p[i%2]),...(mover(byId(id))?fanPos(wash,0,1.5,1)(id,i,wash.length):{})}));if(r(2)<en)fx(['dsine','dchase','dsaw'][r(3)*3|0],wash,{beats:[2,4,8][r(4)*3|0],mir:r(5)>.5?1:0});if(r(6)<.5)fx('cswap',wash,{beats:2,c1:p[0],c2:p[1]});
    const mode=r(7)*4|0,z=[[0,-1],[5,3],[1.2,4],[0,2]][mode],sg=GOB.length;W(spot,(id,i,n)=>({dim:1,...c(p[(i+1)%2]),gobo:T(byId(id)).gobos?.[(r(8)*Math.min(sg,T(byId(id)).gobos.length))|0]?.v??0,zoom:.3+r(9)*.4,prism:r(10)>.7?1:0,...fanPos(spot,z[0],r(11)*8-2,z[1])(id,i,n)}));
    fx(['pcirc','peight','ptilt','pbally','pfan','ppan'][r(12)*6|0],spot,{beats:[8,16][r(13)*2|0],size:.35+en*.5,mir:r(14)>.6?1:0});if(r(15)<en)fx(big?'dchase':'dsine',spot,{beats:[2,4][r(16)*2|0]});
    W(bar,{dim:1,...c(p[0]),...(mode===1?{tilt:.5}:{})});fx(r(17)>.6?'crain':'cwave',bar,{beats:4,c1:p[0],c2:p[1]});fx(['dchase','dsaw','dsine'][r(18)*3|0],bar,{beats:[1,2,4][r(19)*3|0],mir:r(20)>.5?1:0});
    if(r(21)<en*.5){W(bl,{dim:.7});fx('dbeat',bl,{beats:4,spread:0})}
    const ls=roleIds(['laser']);if(r(22)<en*.6){W(ls,{dim:1,...c(p[1]),gobo:r(23)*.5,grot:.5})}const sb=roleIds(['strobe']);if(S.auto.strobe&&r(24)<en*.3){W(sb,{dim:.8,r:1,g:1,b:1});fx('dstr',sb,{beats:.25,spread:0})}})}
function autoSet(seed,quiet){const a=R.auto,l=visOn()?visAuto(seed):autoLook(seed);autoV=visKey();autoT=BT.pos;l.fade=(visOn()?2:1.2)*60/BT.bpm;startCue(a,l);if(S.auto.mm&&!quiet)linkSend('vj',{action:'auto'})}
function autoTick(bp){const n=(+S.auto.bars||4)*4,k=Math.floor((bp+.05)/n);if(k!==autoB){autoB=k;autoSet(++autoN);return}
  /* new theme or scene in the picture: change on the next beat; `quiet` so it never asks MixMotion for another change */
  const q=Math.floor(bp+.05),v=visKey();if(q!==autoQ){autoQ=q;if(v!==autoV&&(!v||!autoV||Math.abs(bp-autoT)>=4))autoSet(++autoN,1)}}
function auto(on){if(on===!!R.auto)return;if(on){R.auto={on:0,seq:R.seq++,to:{},from:{},fx:[],fx0:[],p:1,vals:{}};autoB=Math.floor((BT.pos+.05)/((+S.auto.bars||4)*4));autoSet(++autoN)}else R.auto=null;$('bAuto').classList.toggle('on',!!R.auto);ui()}
/* ========== viewport: own WebGL2 renderer, one light list drives beams, floor and bodies ========== */
const cv=$('gl'),ov=$('ov'),o2=ov.getContext('2d'),gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});
const V={mode:'3d',yaw:.5,pitch:.24,dist:17,tx:0,ty:2.4,tz:0,oz:16,ox:0,oy:0,lab:0,snap:1,aim:0,scale:1,w:1,h:1,ft:16,cam:null};
const MAXL=140;let G=null;
const GLIGHT=`uniform sampler2D uL;uniform int uN;
float hs(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
void bas(vec3 d,out vec3 u,out vec3 v){u=normalize(cross(d,abs(d.y)>.95?vec3(1,0,0):vec3(0,1,0)));v=cross(d,u);}
float gobo(vec2 p,float k,float rot){float c=cos(rot),s=sin(rot);p=mat2(c,s,-s,c)*p;float r=length(p),a=atan(p.y,p.x);
 if(k<.5)return 1.;if(k<1.5){vec2 q=fract(p*2.6+.5)-.5;return smoothstep(.34,.26,length(q));}if(k<2.5)return smoothstep(.1,.22,abs(fract(p.x*2.2)-.5));
 if(k<3.5){float w=.42+.36*cos(a*5.);return smoothstep(w+.08,w-.04,r);}if(k<4.5)return smoothstep(.16,.1,abs(r-.72))+smoothstep(.2,.14,r);
 if(k<5.5)return smoothstep(-.1,.25,cos(a*6.));if(k<6.5){vec2 q=p*3.;float n=sin(q.x*2.1+sin(q.y*2.7)*1.6)+sin(q.y*2.9+sin(q.x*1.7)*1.9);return smoothstep(-.1,.45,n);}
 if(k<7.5){vec2 q=abs(fract(p*1.6+.5)-.5);return smoothstep(.43,.38,max(q.x,q.y));}return smoothstep(-.2,.3,sin(a*3.+r*9.));}
#define T(i,k) texelFetch(uL,ivec2(k,i),0)
vec3 lit(vec3 wp,vec3 N){vec3 s=vec3(0);for(int i=0;i<uN;i++){vec4 P=T(i,0),C=T(i,2);vec3 v=wp-P.xyz;vec3 D=T(i,1).xyz;float ax=dot(v,D);if(ax<.05||C.a<-1.5)continue;vec3 rd=v-D*ax;float r=length(rd)/(ax*P.w+.05);if(r>1.)continue;
 vec4 E=T(i,3);float nl=max(dot(-normalize(v),N),0.)*.92+.05,g=smoothstep(1.,1.-E.y,r)*(1.-.25*r);if(C.a>.5){vec3 U,W;bas(D,U,W);g*=gobo(vec2(dot(rd,U),dot(rd,W))/(ax*P.w+.05),C.a,E.x);}
 s+=C.rgb*E.z*g*nl/(1.+ax*ax*.012);}return s;}
vec3 tone(vec3 c){return 1.-exp(-c*1.9);}`;
const VS1=`#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 c0;layout(location=3)in vec3 c1;layout(location=4)in vec3 c2;layout(location=5)in vec3 tr;layout(location=6)in vec4 col;
uniform mat4 uVP;out vec3 wp,N,lp;out vec4 C;void main(){wp=tr+c0*p.x+c1*p.y+c2*p.z;N=c0*n.x/dot(c0,c0)+c1*n.y/dot(c1,c1)+c2*n.z/dot(c2,c2);C=col;lp=p;gl_Position=uVP*vec4(wp,1);}`;
const FS1=`#version 300 es
precision highp float;precision highp sampler2D;in vec3 wp,N,lp;in vec4 C;out vec4 o;uniform float uA,uT;uniform vec3 uE,uS;uniform float uGrid,uMd,uBr,uFl;uniform vec4 uCr;uniform vec2 uPx;uniform sampler2D uV;${GLIGHT}
void main(){if(C.a>0.){o=vec4(C.rgb*C.a,1);return;}vec3 n=normalize(N);vec3 b=C.rgb;
 if(C.a<-2.5){vec2 q=vec2(lp.x+.5,.5-lp.y);if(uFl>.5)q.x=1.-q.x;vec2 c=uCr.xy+q*uCr.zw;vec3 v=vec3(0);
  if(lp.z<.49)v=vec3(.012);else if(uMd>2.5){vec2 g=abs(fract(c*vec2(16,9))-.5);v=mix(vec3(.05),vec3(1),step(.46,max(g.x,g.y)));v=mix(v,vec3(1,.55,.05),step(abs(length((c-.5)*vec2(16,9))-3.6),.09));v+=vec3(c.x*.35,c.y*.35,.12);}
  else if(uMd>1.5){vec2 s=step(vec2(0),c)*step(c,vec2(1));v=texture(uV,c).rgb*s.x*s.y;}
  else if(uMd>.5){vec2 z=c;float t=uT,w=sin(z.x*7.+t*2.)+sin(z.y*6.-t*1.3)+sin((z.x+z.y)*9.+t);v=mix(C.rgb*.12,C.rgb,smoothstep(-.6,1.9,w))+pow(max(0.,1.-abs(w)*4.),2.)*.35;}
  vec2 pq=q*uPx,fw=fwidth(pq),z=abs(fract(pq)-.5);float px=smoothstep(.5,.36,length(z)),fd=clamp(1.35-max(fw.x,fw.y)*2.2,0.,1.);v*=uBr*mix(1.,px*1.7,fd);o=vec4(v+.004,1);return;}
 vec3 L=lit(wp,n);float amb=uA*(.55+.45*n.y);
 if(C.a<-1.5){float g=0.;vec2 f=abs(fract(wp.xz-.5)-.5)/max(fwidth(wp.xz),vec2(1e-5));g=(1.-min(min(f.x,f.y),1.))*uGrid*step(.5,n.y);if(n.y<.5)g=0.;vec2 pl=wp.xz;float wd=.92+.08*hs(vec2(floor(pl.x*4.),7.));b*=wd;
  vec3 R=reflect(normalize(wp-uE),n);float fade=exp(-length(wp.xz)*.02);o=vec4(tone(b*(L*1.1+amb)*fade)+vec3(1,.62,.25)*g*.13,1);return;}
 o=vec4(tone(b*(L*1.25+amb)),1);}`;
const VS2=`#version 300 es
precision highp float;precision highp sampler2D;layout(location=0)in vec2 q;uniform mat4 uVP;uniform vec3 uE;uniform sampler2D uL;out vec3 N,wp;out float t,an;flat out vec4 C,E,PP;flat out vec3 DD;
void main(){vec4 P=texelFetch(uL,ivec2(0,gl_InstanceID),0),D=texelFetch(uL,ivec2(1,gl_InstanceID),0);C=texelFetch(uL,ivec2(2,gl_InstanceID),0);E=texelFetch(uL,ivec2(3,gl_InstanceID),0);
 vec3 u=normalize(cross(D.xyz,abs(D.y)>.95?vec3(1,0,0):vec3(0,1,0))),v=cross(D.xyz,u);float l=D.w*q.y,r=E.w+l*P.w;N=u*cos(q.x)+v*sin(q.x);an=q.x;t=l;wp=P.xyz+D.xyz*l+N*r;PP=P;DD=D.xyz;gl_Position=E.w<0.?vec4(2,2,2,1):uVP*vec4(wp,1);}`;
const FS2=`#version 300 es
precision highp float;in vec3 N,wp;in float t,an;flat in vec4 C,E,PP;flat in vec3 DD;out vec4 o;uniform vec3 uE;uniform float uH,uT;uniform sampler2D uL;uniform vec3 uO;
float n3(vec3 p){return .5+.5*sin(p.x*1.3+sin(p.y*1.1+uT*.35)*1.7+uT*.2)*sin(p.z*1.2+sin(p.x*.8-uT*.25)*1.4);}
void main(){vec3 V=uO==vec3(0)?normalize(uE-wp):uO;vec3 n=normalize(N-DD*PP.w);float f=abs(dot(n,V));float cap=1.-abs(dot(DD,V));f=pow(f,1.35)*(.35+.65*sqrt(max(cap,0.)));float r=E.w+t*PP.w;
 float d=.17/(.17+r*.55);float k=abs(C.a);float gb=1.;float a=an+E.x;if(k>.5){float m=k<1.5?8.:k<2.5?4.:k<3.5?5.:k<4.5?1.:k<5.5?6.:k<6.5?7.:k<7.5?4.:3.;gb=mix(1.,smoothstep(-.35,.7,cos(a*m)),.8);}
 float hz=mix(.78,1.18,n3(wp*.7));o=vec4(C.rgb*f*d*gb*hz*uH*exp(-t*.075)*smoothstep(0.,.02,t+.01),1);}`;
const VS3=`#version 300 es
layout(location=0)in vec2 q;layout(location=1)in vec4 ps;layout(location=2)in vec4 cl;uniform mat4 uVP;uniform vec3 uR,uU;out vec2 k;out vec4 c;void main(){k=q;c=cl;gl_Position=uVP*vec4(ps.xyz+(uR*q.x+uU*q.y)*ps.w,1);}`;
const FS3=`#version 300 es
precision mediump float;in vec2 k;in vec4 c;out vec4 o;void main(){float r=length(k);if(r>1.)discard;float g=c.a>.5?pow(1.-r,1.6)*.5:pow(1.-r,3.)+.9*smoothstep(.2,.1,r);o=vec4(c.rgb*g,1);}`;
function glInit(){if(!gl||!gl.getExtension('EXT_color_buffer_float')&&0)return null;const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x},pr=(a,b)=>{const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,a));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,b));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const n=gl.getActiveUniform(p,i).name;u[n]=gl.getUniformLocation(p,n)}return{p,u}};
  const g={body:pr(VS1,FS1),beam:pr(VS2,FS2),glow:pr(VS3,FS3)};const bf=(d)=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);return b};
  const cube=[];for(const[a,s]of[[0,1],[0,-1],[1,1],[1,-1],[2,1],[2,-1]]){const n=[0,0,0];n[a]=s;const u=(a+1)%3,w=(a+2)%3,q=[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]];for(const[x,y]of q){const p=[0,0,0];p[a]=s*.5;p[u]=x*.5;p[w]=y*.5;cube.push(...p,...n)}}
  const cyl=[],N=14;for(let i=0;i<N;i++){const a=i/N*TAU,b=(i+1)/N*TAU,A=[Math.cos(a)*.5,Math.sin(a)*.5],B=[Math.cos(b)*.5,Math.sin(b)*.5],p=(P,y,n)=>cyl.push(P[0],y,P[1],...n),na=[A[0]*2,0,A[1]*2],nb=[B[0]*2,0,B[1]*2];p(A,-.5,na);p(B,-.5,nb);p(B,.5,nb);p(A,-.5,na);p(B,.5,nb);p(A,.5,na);for(const y of[-.5,.5]){const n=[0,y*2,0];p([0,0],y,n);p(A,y,n);p(B,y,n)}}
  const mk=(d)=>{const v=gl.createVertexArray();gl.bindVertexArray(v);bf(new Float32Array(d));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);for(let i=0;i<5;i++){gl.enableVertexAttribArray(2+i);gl.vertexAttribPointer(2+i,i<4?3:4,gl.FLOAT,false,64,i*12);gl.vertexAttribDivisor(2+i,1)}return{v,b,n:d.length/6}};
  g.cube=mk(cube);g.cyl=mk(cyl);const cn=[],M=28;for(let i=0;i<M;i++){const a=i/M*TAU,b=(i+1)/M*TAU;for(let j=0;j<6;j++){const x=(j/6)**1.6,y=((j+1)/6)**1.6;cn.push(a,x,b,x,b,y,a,x,b,y,a,y)}}
  g.cone=gl.createVertexArray();gl.bindVertexArray(g.cone);bf(new Float32Array(cn));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);g.cn=cn.length/2;
  g.sp=gl.createVertexArray();gl.bindVertexArray(g.sp);bf(new Float32Array([-1,-1,1,-1,1,1,-1,-1,1,1,-1,1]));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);g.sb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,g.sb);for(let i=0;i<2;i++){gl.enableVertexAttribArray(1+i);gl.vertexAttribPointer(1+i,4,gl.FLOAT,false,32,i*16);gl.vertexAttribDivisor(1+i,1)}
  g.vt=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,g.vt);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);gl.generateMipmap(gl.TEXTURE_2D);gl.activeTexture(gl.TEXTURE0);
  g.tx=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,g.tx);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);g.ld=new Float32Array(MAXL*2*16);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,4,MAXL*2,0,gl.RGBA,gl.FLOAT,g.ld);return g}

/* camera: basis vectors first, matrix from them; the same basis projects labels and casts pick rays */
function camera(){const as=V.w/V.h;let f,r,u,e,vp;if(V.mode==='3d'){const cp=Math.cos(V.pitch),d=V.dist*Math.max(1,1.35/as);e=[V.tx+Math.sin(V.yaw)*cp*d,V.ty+Math.sin(V.pitch)*d,V.tz+Math.cos(V.yaw)*cp*d];f=norm([V.tx-e[0],V.ty-e[1],V.tz-e[2]]);r=norm([-f[2],0,f[0]]);u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]];
    const F=1/Math.tan(.42),n=.15,z=400;V.cam={e,f,r,u,F,as};const A=(z+n)/(n-z),B=2*z*n/(n-z),dt=(a)=>-(a[0]*e[0]+a[1]*e[1]+a[2]*e[2]);vp=[];for(let i=0;i<3;i++)vp.push(r[i]*F/as,u[i]*F,-f[i]*A,f[i]);vp.push(dt(r)*F/as,dt(u)*F,-dt(f)*A+B,dt(f))}
  else{const hz=V.oz/2;[f,r,u]=V.mode==='top'?[[0,-1,0],[1,0,0],[0,0,-1]]:V.mode==='front'?[[0,0,-1],[1,0,0],[0,1,0]]:[[-1,0,0],[0,0,-1],[0,1,0]];const c=V.mode==='top'?[V.ox,0,V.oy]:V.mode==='front'?[V.ox,V.oy,0]:[0,V.oy,V.ox];e=c.map((v,i)=>v-f[i]*160);V.cam={e,f,r,u,o:hz,as};const sx=1/(hz*as),sy=1/hz,sz=1/170;vp=[];const dt=a=>-(a[0]*e[0]+a[1]*e[1]+a[2]*e[2]);for(let i=0;i<3;i++)vp.push(r[i]*sx,u[i]*sy,f[i]*sz,0);vp.push(dt(r)*sx,dt(u)*sy,dt(f)*sz-1,1)}
  V.cam.vp=vp;return V.cam}
function proj(p){const c=V.cam,d=[p[0]-c.e[0],p[1]-c.e[1],p[2]-c.e[2]],x=d[0]*c.r[0]+d[1]*c.r[1]+d[2]*c.r[2],y=d[0]*c.u[0]+d[1]*c.u[1]+d[2]*c.u[2],z=d[0]*c.f[0]+d[1]*c.f[1]+d[2]*c.f[2];if(c.o)return[(x/(c.o*c.as)+1)/2*V.w,(1-y/c.o)/2*V.h,z,V.h/2/c.o];if(z<.1)return null;return[(x*c.F/c.as/z+1)/2*V.w,(1-y*c.F/z)/2*V.h,z,V.h/2*c.F/z]}
function ray(px,py){const c=V.cam,x=px/V.w*2-1,y=1-py/V.h*2;if(c.o)return{o:c.e.map((v,i)=>v+c.r[i]*x*c.o*c.as+c.u[i]*y*c.o),d:c.f};return{o:c.e,d:norm(c.f.map((v,i)=>v+c.r[i]*x*c.as/c.F+c.u[i]*y/c.F))}}
function hitY(q,y){const t=(y-q.o[1])/q.d[1];return t>0&&t<400?q.o.map((v,i)=>v+q.d[i]*t):null}

/* instance writers */

const I3=[1,0,0,0,1,0,0,0,1];
function part(A,m,p,s,c,e=0){A.push(m[0]*s[0],m[1]*s[0],m[2]*s[0],m[3]*s[1],m[4]*s[1],m[5]*s[1],m[6]*s[2],m[7]*s[2],m[8]*s[2],p[0],p[1],p[2],c[0],c[1],c[2],e)}
const at=(o,m,v)=>{const q=mv(m,v);return[o[0]+q[0],o[1]+q[1],o[2]+q[2]]};
function frame(d,upH){const r=norm(Math.abs(d[1])>.98?[1,0,0]:[-d[2],0,d[0]]),z=[r[1]*d[2]-r[2]*d[1],r[2]*d[0]-r[0]*d[2],r[0]*d[1]-r[1]*d[0]];return[...r,...d,...z]}
const DK=[.075,.075,.08],MET=[.42,.42,.44];
/* orientation of any item; objects can also roll (rz), so a truss can slope */
function om(o){const m=m3(o.ry||0,o.rx||0);if(isF(o)||!o.rz)return m;const c=Math.cos(o.rz*RAD),s=Math.sin(o.rz*RAD);return[m[0]*c+m[3]*s,m[1]*c+m[4]*s,m[2]*c+m[5]*s,m[3]*c-m[0]*s,m[4]*c-m[1]*s,m[5]*c-m[2]*s,m[6],m[7],m[8]]}
/* a screen is cut into flat strips, bent on an arc when it has a curve; SC is drawn one strip at a time because each has its own picture part */
const SC=[];
function ledStrips(o,m,p,w,h,z,y,scr){const cv_=clamp(o.cv||0,-180,180),n=Math.abs(cv_)<2?1:Math.min(24,Math.ceil(Math.abs(cv_)/7)),A=cv_*RAD,R_=n>1?w/A:0,C=ledCrop(o,w,h),md=ledMode(o),px=Math.max(8,w/((o.px||3.9)/1000)),py=Math.max(8,h/((o.px||3.9)/1000)),out=[];
  for(let i=0;i<n;i++){const a=n>1?((i+.5)/n-.5)*A:0,cx=n>1?Math.sin(a)*R_:0,cz=n>1?(1-Math.cos(a))*R_:0,c=Math.cos(a),s=Math.sin(a),M=n>1?[m[0]*c+m[6]*s,m[1]*c+m[7]*s,m[2]*c+m[8]*s,m[3],m[4],m[5],m[6]*c-m[0]*s,m[7]*c-m[1]*s,m[8]*c-m[2]*s]:m,W=n>1?2*Math.abs(R_)*Math.sin(Math.abs(A)/n/2)+.004:w,k=o.fh?n-1-i:i;
    SC.push({m:M,p:at(p,m,[cx,y,cz+z]),s:[W,h,.03],c:scr,md,br:o.br??1,fl:o.fh?1:0,cr:[C[0]+C[2]*k/n,C[1],C[2]/n,C[3]],px:[px/n,py]});out.push([M,at(p,m,[cx,y,cz]),W])}return out}
function drawObj(o,B,Y,scr){if(o.hd)return;const m=om(o),p=[o.x,o.y,o.z],hl=o.c?hex2(o.c).map(v=>v*v*.8+.01):null,bx=(v,s,c)=>part(B,m,at(p,m,v),s,c),cy=(v,s,c)=>part(Y,m,at(p,m,v),s,c);
  switch(o.k){case'truss':{const n=Math.max(1,Math.round(o.w/.5)),c=hl||MET;for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]])bx([0,o.h/2*a,o.d/2*b],[o.w,.045,.045],c);for(let i=0;i<=n;i++){const x=-o.w/2+i*o.w/n;bx([x,0,-o.d/2],[.025,o.h,.025],c);bx([x,0,o.d/2],[.025,o.h,.025],c);bx([x,o.h/2,0],[.025,.025,o.d],c);if(i<n){const L=o.w/n,A=Math.atan2(o.h,L)*(i%2?1:-1),ca=Math.cos(A),sa=Math.sin(A),q=[m[0]*ca+m[3]*sa,m[1]*ca+m[4]*sa,m[2]*ca+m[5]*sa,m[3]*ca-m[0]*sa,m[4]*ca-m[1]*sa,m[5]*ca-m[2]*sa,m[6],m[7],m[8]];part(B,q,at(p,m,[x+L/2,0,-o.d/2]),[Math.hypot(L,o.h),.022,.022],c);part(B,q,at(p,m,[x+L/2,0,o.d/2]),[Math.hypot(L,o.h),.022,.022],c)}}break}
    case'ring':{const n=Math.max(12,Math.round(o.w*4)),c=hl||MET,r=o.w/2-.15;for(let i=0;i<n;i++){const a=(i+.5)/n*TAU,s=Math.sin(a),k=Math.cos(a),q=mm3(m,[k,0,-s,0,1,0,s,0,k]);for(const[f,g]of[[-1,-1],[1,-1],[-1,1],[1,1]]){const R_=r+.14*f;part(B,q,at(p,m,[s*R_,o.h/2*g,k*R_]),[TAU*R_/n+.01,.04,.04],c)}part(B,q,at(p,m,[s*(r+.14),0,k*(r+.14)]),[.025,o.h,.025],c);part(B,q,at(p,m,[s*(r-.14),0,k*(r-.14)]),[.025,o.h,.025],c);part(B,q,at(p,m,[s*r,o.h/2,k*r]),[.025,.025,.28],c)}break}
    case'tower':{const c=hl||MET;for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]])bx([o.w/2*a,o.h/2,o.d/2*b],[.045,o.h,.045],c);const n=Math.max(1,Math.round(o.h/.5));for(let i=0;i<=n;i++){const y=i*o.h/n;for(const s of[-1,1]){bx([0,y,o.d/2*s],[o.w,.022,.022],c);bx([o.w/2*s,y,0],[.022,.022,o.d],c)}}bx([0,.03,0],[.9,.06,.9],[.12,.12,.13]);break}
    case'riser':bx([0,o.h/2,0],[o.w,o.h,o.d],hl||[.1,.095,.09]);bx([0,o.h-.03,0],[o.w+.02,.05,o.d+.02],hl?hl.map(v=>v*1.4):[.25,.24,.23]);break;
    case'stairs':{const n=Math.max(2,Math.round(o.h/.18));for(let i=0;i<n;i++){const h=o.h*(i+1)/n;bx([0,h/2,o.d/2-(i+.5)*o.d/n],[o.w,h,o.d/n],hl||[.2-.05*(i%2),.19-.05*(i%2),.18-.05*(i%2)])}break}
    case'screen':for(const[M,q,W]of ledStrips(o,m,p,o.w,o.h,o.d/2,o.h/2,scr))part(B,M,at(q,M,[0,0,-.02]),[W+(o.cv?0:.06),o.h+.06,o.d],hl||[.05,.05,.05]);break;
    case'booth':bx([0,o.h/2,0],[o.w,o.h,o.d],hl||[.07,.065,.06]);ledStrips({...o,cv:0},m,p,o.w*.94,o.h*.8,o.d/2+.01,o.h/2,scr);for(const x of[-.62,0,.62])bx([x*o.w/2.1,o.h+.05,0],[o.w*.24,.09,.36],[.16,.16,.17]);break;
    case'person':{const s=o.h/1.75,c=hl||[.34,.29,.26];cy([0,1.6*s,0],[.21*s,.26*s,.23*s],[.55,.4,.31]);bx([0,1.17*s,0],[.42*s,.6*s,.23*s],c);for(const x of[-1,1]){bx([x*.11*s,.43*s,0],[.16*s,.87*s,.18*s],[.13,.14,.19]);bx([x*.27*s,1.15*s,.04],[.1*s,.58*s,.12*s],c)}break}
    case'speaker':{bx([0,o.h/2,0],[o.w,o.h,o.d],hl||[.06,.06,.06]);const f=[m[0],m[1],m[2],m[6],m[7],m[8],-m[3],-m[4],-m[5]],n=Math.max(1,Math.round(o.h/.75));for(let i=0;i<n;i++)part(Y,f,at(p,m,[0,(i+.5)*o.h/n,o.d/2]),[o.w*.78,.03,o.w*.78],[.14,.14,.15]);break}
    case'wall':case'box':bx([0,o.h/2,0],[o.w,o.h,o.d],hl||(o.k==='box'?[.16,.15,.14]:[.2,.19,.185]));break;
    case'curtain':{const n=Math.max(6,Math.round(o.w*4));for(let i=0;i<n;i++)cy([(i+.5)/n*o.w-o.w/2,o.h/2,i%2?.05:-.05],[o.w/n*1.35,o.h,Math.max(.1,o.d)],hl||[.2,.025,.03]);break}
    case'pillar':case'table':cy([0,o.h/2,0],[o.w,o.h,o.d],hl||(o.k==='table'?[.5,.48,.45]:[.3,.29,.28]));break;
    case'barrier':{const n=Math.max(1,Math.round(o.w));bx([0,o.h/2,0],[o.w,o.h,.03],hl||[.3,.3,.31]);for(let i=0;i<=n;i++){const x=i/n*o.w-o.w/2;bx([x,o.h/2,-o.d/2],[.04,o.h,.04],MET)}bx([0,.02,-o.d/3],[o.w,.03,o.d*.6],hl||[.22,.22,.23]);bx([0,o.h,-.04],[o.w,.05,.12],MET);break}
    case'drum':{const s=o.w/1.8,c=hl||[.42,.05,.04],T_=[m[0],m[1],m[2],m[6],m[7],m[8],-m[3],-m[4],-m[5]];part(Y,T_,at(p,m,[0,.28*s,.2*s]),[.56*s,.42*s,.56*s],c);for(const[x,y,z,r,h]of[[-.24,.68,.12,.3,.2],[.24,.68,.12,.32,.22],[.62,.36,-.2,.42,.4],[-.5,.55,-.25,.36,.14]])cy([x*s,y*s,z*s],[r*s,h*s,r*s],c);for(const[x,y,z,r]of[[-.75,1.1,.1,.46],[.72,1.15,.05,.5],[-.78,.85,-.3,.36]]){cy([x*s,y*s,z*s],[r*s,.015,r*s],[.6,.45,.12]);cy([x*s,y*s/2,z*s],[.025,y*s,.025],MET)}cy([0,.25*s,-.55*s],[.34*s,.5*s,.34*s],[.05,.05,.05]);break}
    case'keys':bx([0,o.h-.05,0],[o.w,.1,o.d],hl||[.05,.05,.055]);bx([0,o.h+.005,o.d*.18],[o.w*.94,.02,o.d*.5],[.75,.74,.7]);for(const x of[-1,1])bx([x*o.w*.35,o.h/2-.05,0],[.04,o.h-.1,o.d*.8],MET);break;
    case'mic':cy([0,.015,0],[.28,.03,.28],[.08,.08,.08]);cy([0,o.h/2,0],[.022,o.h,.022],MET);cy([0,o.h+.05,0],[.05,.13,.05],[.12,.12,.12]);break;
    case'pew':bx([0,o.h/2,0],[o.w,.08,o.d],hl||[.3,.19,.1]);bx([0,o.h*.95,o.d/2],[o.w,o.h*.9,.05],hl||[.3,.19,.1]);break}}
const mm3=(a,b)=>[...mv(a,b.slice(0,3)),...mv(a,b.slice(3,6)),...mv(a,b.slice(6))];
function pxPos(f,n,i,t){const m=m3(f.ry,0);if(t.shape==='mat'){const k=Math.round(Math.sqrt(n)),x=i%k,y=i/k|0;return[(x/(k-1)-.5)*.62,(y/(k-1)-.5)*.62]}if(t.shape==='bl2')return[(i/(Math.max(1,n-1))-.5)*.34,0];return[((i+.5)/n-.5)*(t.len||.5),0]}
function push(L,p,th,d,len,c,g,rot,soft,pw,r0){L.push([p[0],p[1],p[2],th,d[0],d[1],d[2],len,c[0],c[1],c[2],g,rot,soft,pw,r0])}
let BM=24;
function drawFx(f,q,B,Y,L,GW,t){const ty_=T(f),v=q.v,s=f.hang?-1:1,m=m3(f.ry,f.rx),p=[f.x,f.y,f.z],on=sel.has(f.id),bc=on?[.62,.44,.12]:DK,d=headDir(f,v),A=attrs(f);let c=seen(q),lum=Math.max(...c);
  const F=frame(d),mk=(o,sz,cl,e)=>part(B,m,at(p,m,o),sz,cl||bc,e||0),em=(pos,w,h,cl,l)=>{part(Y,F,pos,[w,.02,h],l>.01?cl.map(x=>Math.min(1,x*1.1+.06*l)):[.1,.1,.1],l>.01?1:0)};
  const has2=x=>A.has(x),z=has2('zoom')?lerp(ty_.ang[0],ty_.ang[1],v.zoom):(ty_.ang[0]+ty_.ang[1])/2,iris=has2('iris')?lerp(.2,1,v.iris):1,frost=v.frost||0,th=Math.tan(Math.min(75,z*(1+frost*.6))*RAD/2)*iris,pw=ty_.pw,
    gs=ty_.gobos&&has2('gobo')?slot(ty_.gobos,v.gobo)?.k||0:0,rot=has2('grot')&&v.grot>0?t*(v.grot-.5)*5:0;
  const beam=(o,D,cl,g=gs,tt=th,P_=pw,r0=.06)=>{const lm=Math.max(...cl);if(lm<.008)return;let len=BM;if(D[1]<-.02)len=Math.min(BM,(o[1]+.05+(S.stage.sh||0))/-D[1]*1.12+.4);push(L,o,tt,D,len,cl,g,rot,clamp((1-Math.abs((v.focus??.5)-.5)*0)*.12+frost*.7+Math.abs((v.focus??.5)-.5)*.9,.06,.95),P_*Math.min(3.2,.55+.09/(tt*tt+.03)),r0)};
  const glow=(o,sz,cl,D=d)=>{const C=V.cam,lm=Math.max(...cl);if(lm<.01)return;const e=C.o?C.f.map(x=>-x):norm([C.e[0]-o[0],C.e[1]-o[1],C.e[2]-o[2]]),k=Math.max(0,e[0]*D[0]+e[1]*D[1]+e[2]*D[2]);GW.push(o[0],o[1],o[2],sz*(.6+2.2*k*k*k),cl[0]*(.25+k),cl[1]*(.25+k),cl[2]*(.25+k),0)};
  const sh=ty_.shape;
  if(sh==='mover'||sh==='mini'||sh==='scan'){const k=sh==='mini'?.62:1,Pn=(v.pan-.5)*ty_.pan,my=m3(f.ry,f.rx),y=[Math.cos(Pn*RAD),0,-Math.sin(Pn*RAD),0,1,0,Math.sin(Pn*RAD),0,Math.cos(Pn*RAD)],M=[...mv(my,y.slice(0,3)),...mv(my,y.slice(3,6)),...mv(my,y.slice(6))];
    mk([0,s*.07*k,0],[.38*k,.14*k,.34*k]);const hc=at(p,my,[0,s*.38*k,0]);for(const x of[-1,1])part(B,M,at(p,M,[x*.2*k,s*.28*k,0]),[.05*k,.34*k,.16*k],bc);const off=z=>hc.map((h,i)=>h+d[i]*z*k);part(Y,F,off(.0),[.32*k,.36*k,.32*k],bc);const ln=off(.19);em(ln,.27*k,.27*k,c,lum);
    if(has2('prism')&&v.prism>.3&&gs>=0){for(let i=0;i<3;i++){const a=i/3*TAU+t*((v.prot||0)*3),o=th*.9+.03,D=norm(d.map((x,j)=>x+F[j]*Math.cos(a)*o+F[6+j]*Math.sin(a)*o));beam(ln,D,c.map(x=>x*.55),gs,th*.8)}}else beam(ln,d,c,gs,th,pw,.11*k);glow(ln,.32*k,c);return}
  if(sh==='bar'||sh==='tube'||sh==='mat'||sh==='mbar'||sh==='bl2'||sh==='bl8'){const n=q.np||(sh==='bl8'?8:sh==='bl2'?2:sh==='mat'?25:sh==='mbar'?8:ty_.warm?10:8),len=ty_.len||.5;if(sh==='mat')part(B,F,at(p,F,[0,-.04,0]),[.74,.1,.74],bc);else if(sh==='bl8'||sh==='bl2')part(B,F,at(p,F,[0,-.06,0]),[.44,.1,sh==='bl8'?.86:.24],bc);else part(sh==='tube'?B:B,m,at(p,m,[0,s*.05,0]),[len,sh==='tube'?.05:.1,sh==='tube'?.05:.11],bc);
    let S3=[0,0,0];for(let i=0;i<n;i++){const cc=q.np>1?seen(q,i):c,l=Math.max(...cc);let o;if(sh==='mat'){const k=5;o=at(p,F,[((i%k)/(k-1)-.5)*.6,.03,((i/k|0)/(k-1)-.5)*.6])}else if(sh==='bl8')o=at(p,F,[(i%2-.5)*.22,.03,((i>>1)-1.5)*.21]);else if(sh==='bl2')o=at(p,F,[(i-.5)*.21,.03,0]);else{o=at(p,m,[((i+.5)/n-.5)*len,s*.05,0]);o=o.map((x,j)=>x+d[j]*.06)}
      const w=sh==='mat'?.12:sh==='bl8'||sh==='bl2'?.18:Math.min(.1,len/n*.82);part(Y,F,o,[w,.025,w],l>.01?cc.map(x=>Math.min(1,x*1.1)):[.09,.09,.09],l>.01?1:0);glow(o,sh==='tube'?.1:sh==='bl8'||sh==='bl2'?.3:.16,cc);S3=S3.map((x,j)=>x+cc[j]/n);if(sh==='mbar')beam(o,d,cc,0,th,pw,.035)}
    if(sh!=='mbar'){if(Math.max(...S3)>.008){if(sh==='bar'&&n>3&&q.np>1)for(let g=0;g<2;g++){let a=[0,0,0];const h=n/2;for(let i=g*h|0;i<(g+1)*h;i++)a=a.map((x,j)=>x+seen(q,i)[j]/h);beam(at(p,m,[(g-.5)*len*.5,s*.1,0]),d,a,0,th,pw*.7,.12)}else beam(p.map((x,j)=>x+d[j]*.08),d,S3,0,th,pw,.18)}}return}
  if(sh==='laser'){mk([0,s*.1,0],[.3,.18,.36]);const o=p.map((x,j)=>x+d[j]*.2+(j===1?s*.1:0));if(lum>.01){const pat=slot(ty_.gobos,v.gobo)?.k||0,n=pat===2?5:11,sp=.25+v.zoom*.7,r=t*(v.grot-.0)*2.2;for(let i=0;i<n;i++){const a=i/n*TAU+r,x=(i/(n-1)*2-1)*sp,D=pat===1?[Math.cos(a)*sp*.6,Math.sin(a)*sp*.6]:pat===2?[Math.sin(r*1.3+i*2.1)*sp,Math.cos(r+i*1.7)*sp*.5]:[x*Math.cos(r),x*Math.sin(r)];beam(o,norm(d.map((y,j)=>y+F[j]*D[0]+F[6+j]*D[1])),c.map(y=>y*2.6),-1.9,.0016,0,.009)}glow(o,.25,c)}return}
  if(sh==='fog'){mk([0,.13,0],[.34,.26,.5]);if(v.fog>.02){const D=ty_.jet?[0,1,0]:d,n=ty_.haze?5:12;for(let i=0;i<n;i++){const a=frac(i/n+t*(ty_.jet?1.1:.22)+f.id*.31),r=(ty_.jet?5.5:2.6)*a,w=(ty_.jet?.25:.35)+a*(ty_.jet?1:1.6),k=v.fog*(1-a)*(ty_.haze?.05:.13);GW.push(p[0]+D[0]*r+Math.sin(i*2.3+t*.4)*a*.7,Math.max(.15,p[1]+.3+(ty_.jet?r:ty_.lowf?0:D[1]*r*.4+a*.6)),p[2]+D[2]*r+Math.cos(i*1.7)*a*.6,w,k,k,k*1.05,1)}}return}
  if(sh==='ball'){part(Y,I3,[f.x,f.y-.45,f.z],[.5,.44,.5],[.7,.7,.74]);part(B,I3,[f.x,f.y-.1,f.z],[.03,.4,.03],DK);return}
  if(sh==='box'){mk([0,s*.06,0],[.3,.12,.25]);return}
  /* par, fresnel, profile, panel, uplight */
  const L_=sh==='ers'?.62:sh==='fres'?.34:sh==='panel'?.12:.24,W=sh==='panel'?.5:sh==='ers'?.2:.26,o=p.map((x,j)=>x+(j===1?s*.16:0));if(sh==='panel')part(B,F,o,[W,L_,W*.6],bc);else part(Y,F,o,[W,L_,W],bc);if(f.hang)mk([0,-.05,0],[.03,.16,.03]);const e=o.map((x,j)=>x+d[j]*(L_/2+.012));if(sh==='panel')part(B,F,e,[W*.92,.02,W*.52],lum>.01?c.map(x=>Math.min(1,x*1.1)):[.1,.1,.1],lum>.01?1:0);else em(e,W*.86,W*.86,c,lum);
  if(ty_.derby){for(let i=0;i<8;i++){const a=i/8*TAU+t*v.grot*2;beam(e,norm(d.map((x,j)=>x+F[j]*Math.cos(a)*.6+F[6+j]*Math.sin(a)*.6)),hsv(i/3,1,1).map((x,j)=>x*c[j]),0,.04,.8)}}else beam(e,d,c,gs,th,pw,W*.42);glow(e,sh==='panel'?.6:.26,c)}

function render(){const r=ov.getBoundingClientRect();if(r.width<4)return;V.w=r.width;V.h=r.height;const D=Math.min(2,devicePixelRatio||1),W=Math.round(V.w*D),H=Math.round(V.h*D);if(ov.width!==W||ov.height!==H){ov.width=W;ov.height=H}const gw=Math.round(W*V.scale),gh=Math.round(H*V.scale);if(cv.width!==gw||cv.height!==gh){cv.width=gw;cv.height=gh}
  const C=camera(),t=now();if(G){ledFrame();SC.length=0;BM=beamMax();const L=[],GW=[];let scr=[.25,.12,.04];
    let sc=[0,0,0],n=0;const B=[],Y=[];for(const f of S.fx){const q=R.out.get(f.id);if(q&&q.v&&!f.hd){drawFx(f,q,B,Y,L,GW,t);if(T(f).role==='wash'||T(f).role==='bar'){const c=seen(q);sc=sc.map((x,i)=>x+c[i]);n++}}}
    if(n)scr=scr.map((x,i)=>Math.min(.85,.05+x*.25*(1-R.bo)+sc[i]/n*.7));const sB=[],sY=[];
    drawVenue(sB);const cr=V.mode==='front'?null:crowd();for(const o of S.obj)drawObj(o,sB,sY,scr);
    /* the picture lights the stage: one soft wide light per strip, coloured by its average */
    if(ledLive()){let k=0;for(const s of SC)if(s.md===2&&k++<16){const d=[s.m[6],s.m[7],s.m[8]],a=s.s[0]*s.s[1];push(L,s.p.map((v,i)=>v+d[i]*.05-d[i]*.6),2.6,d,20,LD.avg.map(v=>v*s.br),0,0,1,Math.min(.55,.05+a*.022),-1)}}
    L.sort((a,b)=>(b[8]+b[9]+b[10])*b[14]-(a[8]+a[9]+a[10])*a[14]);const surf=L.filter(l=>l[14]>.001),ray_=L.filter(l=>l[14]<=.001);const A=[...surf.slice(0,MAXL),...ray_].slice(0,MAXL*2),nl=Math.min(MAXL,surf.length);A.forEach((l,i)=>G.ld.set(l,i*16));
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,gw,gh);const am=Math.min(1,S.stage.amb+(mode==='layout'?.22:0));gl.clearColor(.012+am*.02,.011+am*.018,.012+am*.017,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,G.tx);if(A.length)gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,4,A.length,gl.RGBA,gl.FLOAT,G.ld.subarray(0,A.length*16));
    const use=p=>{gl.useProgram(p.p);const u=p.u;if(u.uVP)gl.uniformMatrix4fv(u.uVP,false,C.vp);if(u.uE)gl.uniform3fv(u.uE,C.e);if(u.uL)gl.uniform1i(u.uL,0);if(u.uT)gl.uniform1f(u.uT,t);return u};
    let u=use(G.body);gl.uniform1i(u.uN,nl);gl.uniform1i(u.uV,1);gl.uniform1f(u.uA,.03+am*.75);gl.uniform1f(u.uGrid,mode==='layout'||V.mode!=='3d'?1:.22);const dr=(M,a)=>{if(!a.length)return;gl.bindVertexArray(M.v);gl.bindBuffer(gl.ARRAY_BUFFER,M.b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.DYNAMIC_DRAW);gl.drawArraysInstanced(gl.TRIANGLES,0,M.n,a.length/16)};dr(G.cube,sB.concat(B));dr(G.cyl,sY.concat(Y));if(cr){dr(G.cube,cr.B);dr(G.cyl,cr.Y)}
    if(SC.length){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,G.vt);gl.activeTexture(gl.TEXTURE0);gl.uniform1i(u.uV,1);for(const s of SC){gl.uniform4fv(u.uCr,s.cr);gl.uniform1f(u.uMd,s.md);gl.uniform1f(u.uBr,s.br);gl.uniform1f(u.uFl,s.fl);gl.uniform2fv(u.uPx,s.px);const a=[];part(a,s.m,s.p,s.s,s.c,-3);dr(G.cube,a)}}
    if(window.simHook)simHook(C);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);const hz=clamp(S.stage.haze+R.haze*.7,0,1.4);if(A.length&&hz>.005){u=use(G.beam);gl.uniform1f(u.uH,hz*(C.o?.45:1.15));gl.uniform3fv(u.uO,C.o?C.f.map(x=>-x):[0,0,0]);gl.bindVertexArray(G.cone);gl.drawArraysInstanced(gl.TRIANGLES,0,G.cn,A.length)}
    if(GW.length){u=use(G.glow);gl.uniform3fv(u.uR,C.r);gl.uniform3fv(u.uU,C.u);gl.bindVertexArray(G.sp);gl.bindBuffer(gl.ARRAY_BUFFER,G.sb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(GW),gl.DYNAMIC_DRAW);gl.drawArraysInstanced(gl.TRIANGLES,0,6,GW.length/8)}gl.depthMask(true)}
  overlay(D)}

function overlay(D){o2.setTransform(D,0,0,D,0,0);o2.clearRect(0,0,V.w,V.h);o2.font='600 12px "Barlow Semi Condensed",sans-serif';o2.textAlign='center';const lay=mode==='layout';
  venueDraw();
  if(V.mode!=='3d')rulers();const bad=lay?confl:null;for(const f of S.fx){if(f.hd)continue;const p=proj([f.x,f.y+(f.hang?-.3:.3),f.z]);if(!p)continue;const on=sel.has(f.id);if(V.mode!=='3d'){const c=seen(R.out.get(f.id)||{f,v:DEF}),l=Math.max(...c);o2.beginPath();o2.arc(p[0],p[1],6,0,TAU);o2.fillStyle=l>.02?toHex(c.map(x=>x/Math.max(1,l))):'#3a3733';o2.fill();o2.strokeStyle='#d8d0c4';o2.lineWidth=1;o2.stroke()}
    if(on){o2.strokeStyle='#ffd23d';o2.lineWidth=2;o2.beginPath();o2.arc(p[0],p[1],V.mode==='3d'?Math.max(11,p[3]*.3):11,0,TAU);o2.stroke();o2.lineWidth=1}
    if(bad&&bad.has(f.id)){o2.fillStyle='#ff3346';o2.fillText('alamat bentrok',p[0],p[1]-16)}
    if(V.lab||on&&sel.size<5){const s=f.name,w=o2.measureText(s).width+8;o2.fillStyle='#0b0a09cc';o2.fillRect(p[0]-w/2,p[1]+13,w,16);o2.fillStyle=on?'#ffd23d':'#ece8e2';o2.fillText(s,p[0],p[1]+25)}}
  if(lay)gizmoDraw();
  if(DR&&DR.box){o2.strokeStyle='#ffd23d';o2.fillStyle='#ffd23d22';const b=[DR.x0,DR.y0,DR.x-DR.x0,DR.y-DR.y0];o2.fillRect(...b);o2.strokeRect(...b)}
  if(V.tgt&&now()-V.tgtT<1.2){const p=proj(V.tgt);if(p){o2.strokeStyle='#ffa800';o2.lineWidth=2;o2.beginPath();o2.arc(p[0],p[1],9,0,TAU);o2.moveTo(p[0]-15,p[1]);o2.lineTo(p[0]+15,p[1]);o2.moveTo(p[0],p[1]-15);o2.lineTo(p[0],p[1]+15);o2.stroke()}}}
/* resolution follows the GPU: fewer pixels before fewer frames */
let lastF=0,slowN=0;function loop(t){requestAnimationFrame(loop);const d=t-lastF;lastF=t;if(d<250){V.ft=lerp(V.ft,d,.06);if(++slowN>50){if(V.ft>29&&V.scale>.4){V.scale=Math.max(.4,V.scale-.15);slowN=0}else if(V.ft<18.5&&V.scale<1){V.scale=Math.min(1,V.scale+.1);slowN=-150}}}try{render()}catch(e){if(!loop.e){loop.e=1;console.error(e)}}liveUi(t)}

function view(m){V.mode=m;$('vp').classList.toggle('flat',m!=='3d');fit();$$('[data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v===m))}
function fit(all=areaOn()){const s=S.stage,as=V.w/V.h||1.6,v=S.venue;if(all&&v.on){const W=v.x1-v.x0,D=v.z1-v.z0,cx=(v.x0+v.x1)/2,cz=(v.z0+v.z1)/2;V.ox=V.mode==='side'?cz:cx;V.oy=V.mode==='top'?cz:v.h/2;V.oz=(V.mode==='top'?Math.max(D,W/as):Math.max(v.h+2,(V.mode==='side'?D:W)/as))*1.32;V.tx=cx;V.ty=0;V.tz=cz;V.yaw=.6;V.pitch=.62;V.dist=Math.max(W,D)*1.3+4;return}V.ox=0;V.oy=V.mode==='top'?0:s.h/2;V.oz=V.mode==='top'?Math.max(s.d+6,(s.w+3)/as):Math.max(s.h+3,((V.mode==='side'?s.d:s.w)+4)/as);V.tx=0;V.ty=s.h*.42;V.tz=0;V.yaw=.42;V.pitch=.2;V.dist=Math.max(s.w*1.12,s.h*2)+4}
function cam(k){view('3d');if(k==='foh'){V.yaw=0;V.pitch=.05;V.dist=S.stage.w*1.05+5;V.ty=S.stage.h*.42}else if(k==='stage'){V.yaw=Math.PI-.35;V.pitch=.16;V.dist=S.stage.w*.75+3;V.ty=1.8}}
/* ========== stage editor: pick, drag, gizmo, guides, groups, clipboard ========== */
let DR=null,dbT=-9,dbX=0,dbY=0,CB=null,hov=null,ptr=null;const PT=new Map();
V.grid=LS.get('grid',.25);V.rig=LS.get('rig',1);
const r2=v=>Math.round(v*100)/100,fmtM=v=>r2(v).toLocaleString('id-ID',{maximumFractionDigits:2});
/* local box: half sizes and the height of its middle */
function box(o){if(o.k==='aud'){const h=audH(o);return{h:[o.w/2,h/2,o.d/2],c:h/2}}if(isF(o))return{h:[Math.max(.2,(T(o).len||.4)/2),.2,.2],c:o.hang?-.2:.2};const t=o.k==='truss'||o.k==='ring';return{h:[o.w/2,o.h/2,(o.k==='ring'?o.w:o.d)/2],c:t?0:o.h/2}}
function corners(o){const b=box(o),m=om(o),p=[o.x,o.y,o.z],r=[];for(const x of[-1,1])for(const y of[-1,1])for(const z of[-1,1])r.push(at(p,m,[x*b.h[0],b.c+y*b.h[1],z*b.h[2]]));return r}
function aabb(A){const a=[1e9,1e9,1e9],b=[-1e9,-1e9,-1e9];for(const o of A)for(const p of corners(o))for(let i=0;i<3;i++){a[i]=Math.min(a[i],p[i]);b[i]=Math.max(b[i],p[i])}return[a,b]}
const items=()=>[...S.obj,...S.fx],selI=()=>[...sel].map(byId).filter(Boolean),free=A=>A.filter(o=>!o.lk);
/* nearest point of a truss' lower side, measured in the given plane (0 x, 1 y, 2 z) */
function onTruss(o,x,y,z,ax){const m=om(o),p=[x,y,z];if(o.k==='ring'){const l=mt(m,[x-o.x,0,z-o.z]),d=Math.hypot(l[0],l[2]),r=o.w/2-.15;if(d<.01)return null;const q=at([o.x,o.y,o.z],m,[l[0]/d*r,-o.h/2,l[2]/d*r]);return{q,d:Math.hypot(...ax.map(i=>p[i]-q[i])),t:0}}
  const b=at([o.x,o.y,o.z],m,[0,-o.h/2,0]),D=[m[0],m[1],m[2]],n=ax.reduce((s,i)=>s+D[i]*D[i],0);if(n<.02)return null;const t=clamp(ax.reduce((s,i)=>s+(p[i]-b[i])*D[i],0)/n,-o.w/2,o.w/2),q=b.map((v,i)=>v+D[i]*t);return{q,d:Math.hypot(...ax.map(i=>p[i]-q[i])),t}}
const isT=o=>(o.k==='truss'||o.k==='ring')&&!o.hd;
/* moving a truss takes the lights hanging on it along */
function rigged(A){if(!V.rig)return[];const T_=A.filter(o=>!isF(o)&&isT(o)),set=new Set(A);if(!T_.length)return[];return S.fx.filter(f=>!set.has(f)&&!f.lk&&f.hang&&T_.some(o=>{const k=onTruss(o,f.x,f.y,f.z,[0,1,2]);return k&&k.d<.45}))}
const moveSet=()=>{const A=free(selI());return[...A,...rigged(A)]};
const grpOf=o=>o.g?items().filter(q=>q.g===o.g):[o];
function pick(x,y){let b=null,bd=16;for(const f of S.fx){if(f.hd||f.lk&&mode==='layout')continue;const p=proj([f.x,f.y+(f.hang?-.3:.3),f.z]);if(!p)continue;const d=Math.hypot(p[0]-x,p[1]-y)-Math.min(16,p[3]*.12);if(d<bd){bd=d;b=f}}if(b||mode!=='layout')return b;
  const q=ray(x,y);let bt=1e9;for(const o of S.obj){if(o.hd||o.lk||o.k==='aud'&&V.mode==='front')continue;const B=box(o),m=om(o),lo=mt(m,[q.o[0]-o.x,q.o[1]-o.y,q.o[2]-o.z]),ld=mt(m,q.d),s=B.h.map(v=>Math.max(v,.12));lo[1]-=B.c;let a=-1e9,c=1e9;for(let i=0;i<3;i++){if(Math.abs(ld[i])<1e-6){if(Math.abs(lo[i])>s[i]){a=1;c=0;break}continue}let u=(-s[i]-lo[i])/ld[i],w=(s[i]-lo[i])/ld[i];if(u>w)[u,w]=[w,u];a=Math.max(a,u);c=Math.min(c,w)}if(a<=c&&c>0&&a<bt){bt=a;b=o}}return b}
const loc=e=>{const r=ov.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
function planePt(x,y,ref){const q=ray(x,y);if(V.mode==='front')return[q.o[0],q.o[1],ref[2]];if(V.mode==='side')return[ref[0],q.o[1],q.o[2]];const p=hitY(q,ref[1]);return p&&Math.hypot(p[0]-ref[0],p[2]-ref[2])<250?p:null}
/* closest point on an axis line to the mouse ray */
function axisT(x,y,p,a){const q=ray(x,y),b=a[0]*q.d[0]+a[1]*q.d[1]+a[2]*q.d[2],w=[0,1,2].map(i=>p[i]-q.o[i]),d=a.reduce((s,v,i)=>s+v*w[i],0),e=q.d.reduce((s,v,i)=>s+v*w[i],0),k=1-b*b;return k<.004?null:clamp((b*e-d)/k,-200,200)}
function aimAt(p){const ids=[...sel].map(byId).filter(f=>isF(f)&&mover(f));if(!ids.length){toast('Pilih moving head dulu, lalu klik lantai');return}V.tgt=p;V.tgtT=now();for(const f of ids){const a=aim(f,p,R.out.get(f.id)?.v);Object.assign(P.v[f.id]||(P.v[f.id]={}),a)}progUi()}

/* ---- gizmo ---- */
const AX=[[1,0,0],[0,1,0],[0,0,1]],AC=['#ff4d4d','#53d769','#4d94ff'],PL={top:{a:[0,2],r:'ry'},front:{a:[0,1],r:'rz'},side:{a:[2,1],r:'rx'}};
function pivot(A){if(A.length===1)return[A[0].x,A[0].y,A[0].z];const b=aabb(A);return b[0].map((v,i)=>(v+b[1][i])/2)}
const canRot=(A,r)=>r==='ry'||r==='rx'||A.some(o=>!isF(o));
function gizmo(){if(mode!=='layout'||V.aim)return null;const A=free(selI()).filter(o=>!o.hd);if(!A.length)return null;const c=DR&&DR.piv||pivot(A),p=proj(c);if(!p)return null;const H=[];
  if(V.mode==='3d'){const L=78/p[3];for(let i=0;i<3;i++){const q=proj(c.map((v,j)=>v+AX[i][j]*L));if(q)H.push({k:'ax',i,q})}const ring=[];for(let i=0;i<=40;i++){const a=i/40*TAU,q=proj([c[0]+Math.cos(a)*L*.72,c[1],c[2]+Math.sin(a)*L*.72]);if(q)ring.push(q)}H.push({k:'rot',r:'ry',ring})}
  else{const v=PL[V.mode];if(canRot(A,v.r)){const b=aabb(A),q=proj([(b[0][0]+b[1][0])/2,b[1][1],V.mode==='top'?b[0][2]:(b[0][2]+b[1][2])/2]);H.push({k:'rot',r:v.r,q:[q[0],q[1]-28],from:q})}
    if(A.length===1&&!isF(A[0])){const o=A[0],B=box(o),m=om(o),ax=V.mode==='top'?[0,2]:V.mode==='front'?[0,1]:[2,1];if(o.k!=='person')for(const s of[-1,0,1])for(const t of[-1,0,1]){if(!s&&!t||ax[1]===1&&(t<0||t&&isA(o)))continue;const l=[0,B.c,0];l[ax[0]]=s*B.h[ax[0]];l[ax[1]]=ax[1]===1?B.c+t*B.h[1]:t*B.h[2];const q=proj(at([o.x,o.y,o.z],m,l));H.push({k:'sz',s,t,ax,q})}}}
  return{c,p,H,A}}
function hitG(x,y){const g=gizmo();if(!g)return null;let b=null,bd=10;for(const h of g.H){if(h.ring){for(const q of h.ring){const d=Math.hypot(q[0]-x,q[1]-y)+3;if(d<bd){bd=d;b=h}}}else{const d=Math.hypot(h.q[0]-x,h.q[1]-y)-(h.k==='sz'?0:3);if(d<bd){bd=d;b=h}}}return b&&{...b,g}}
function gizmoDraw(){for(const o of selI()){if(isF(o)||o.hd)continue;const c=corners(o).map(proj);if(c.some(p=>!p))continue;o2.strokeStyle=o.lk?'#ff7a86':'#ffd23d';o2.lineWidth=1.5;o2.beginPath();for(const[a,b]of[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]]){o2.moveTo(c[a][0],c[a][1]);o2.lineTo(c[b][0],c[b][1])}o2.stroke()}
  if(hov&&!sel.has(hov.id)&&!DR){const c=corners(hov).map(proj).filter(Boolean);if(c.length===8){const X=c.map(p=>p[0]),Y=c.map(p=>p[1]);o2.strokeStyle='#ffffff88';o2.lineWidth=1;o2.strokeRect(Math.min(...X)-2,Math.min(...Y)-2,Math.max(...X)-Math.min(...X)+4,Math.max(...Y)-Math.min(...Y)+4);const n=nameOf(hov),y=Math.min(...Y)-8;o2.fillStyle='#0b0a09dd';const w=o2.measureText(n).width+10,x=(Math.min(...X)+Math.max(...X))/2;o2.fillRect(x-w/2,y-13,w,17);o2.fillStyle='#ece8e2';o2.fillText(n,x,y)}}
  const g=gizmo();if(g&&!(DR&&DR.mv&&DR.go)){for(const h of g.H){const on=DR&&DR.h&&DR.h.k===h.k&&DR.h.i===h.i&&DR.h.s===h.s&&DR.h.t===h.t;o2.lineWidth=on?4:2.5;
    if(h.k==='ax'){o2.strokeStyle=o2.fillStyle=AC[h.i];o2.beginPath();o2.moveTo(g.p[0],g.p[1]);o2.lineTo(h.q[0],h.q[1]);o2.stroke();const a=Math.atan2(h.q[1]-g.p[1],h.q[0]-g.p[0]);o2.beginPath();o2.moveTo(h.q[0]+Math.cos(a)*9,h.q[1]+Math.sin(a)*9);o2.lineTo(h.q[0]+Math.cos(a+2.4)*8,h.q[1]+Math.sin(a+2.4)*8);o2.lineTo(h.q[0]+Math.cos(a-2.4)*8,h.q[1]+Math.sin(a-2.4)*8);o2.fill()}
    else if(h.ring){o2.strokeStyle=on?'#ffd23d':'#ffd23d99';o2.beginPath();h.ring.forEach((q,i)=>i?o2.lineTo(q[0],q[1]):o2.moveTo(q[0],q[1]));o2.stroke()}
    else if(h.k==='rot'){o2.strokeStyle='#ffd23d';o2.fillStyle='#1a1207';o2.lineWidth=2;o2.beginPath();o2.moveTo(h.from[0],h.from[1]);o2.lineTo(h.q[0],h.q[1]+7);o2.stroke();o2.beginPath();o2.arc(h.q[0],h.q[1],7,0,TAU);o2.fill();o2.stroke()}
    else{o2.fillStyle='#fff';o2.strokeStyle='#8a5a12';o2.lineWidth=1.5;o2.fillRect(h.q[0]-4.5,h.q[1]-4.5,9,9);o2.strokeRect(h.q[0]-4.5,h.q[1]-4.5,9,9)}}}
  if(DR&&DR.gd){o2.strokeStyle='#ff4dd2';o2.lineWidth=1;o2.beginPath();for(const[i,v]of DR.gd){const e=V.mode==='3d'?S.stage.w:60,a=[...DR.ref],b=[...DR.ref],k=V.mode==='3d'?(i===0?2:0):PL[V.mode].a.find(j=>j!==i);if(k===undefined)continue;a[i]=b[i]=v;a[k]-=e;b[k]+=e;const p=proj(a),q=proj(b);if(p&&q){o2.moveTo(p[0],p[1]);o2.lineTo(q[0],q[1])}}o2.stroke()}
  if(DR&&DR.tip&&ptr){o2.font='600 13px "Barlow Semi Condensed",sans-serif';const w=o2.measureText(DR.tip).width+14,x=clamp(ptr[0]+w/2+14,w/2,V.w-w/2),y=clamp(ptr[1]-24,14,V.h-8);o2.fillStyle='#f4efe8';o2.fillRect(x-w/2,y-13,w,20);o2.fillStyle='#1a1207';o2.fillText(DR.tip,x,y+2)}}
/* metre rulers along the left and lower edge of flat views */
function rulers(){const c=V.cam,k=V.h/2/c.o,st=k>70?.5:k>28?1:k>12?2:5,s=V.mode==='side'?-1:1,ox=c.e[V.mode==='side'?2:0],oy=V.mode==='top'?c.e[2]:c.e[1],sy=V.mode==='top'?-1:1,hw=V.w/2/k,hh=V.h/2/k;o2.fillStyle='#0b0a09b0';o2.fillRect(0,0,30,V.h);o2.fillRect(0,V.h-16,V.w,16);o2.fillStyle=o2.strokeStyle='#b0a594';o2.lineWidth=1;o2.font='500 11px "Barlow Semi Condensed",sans-serif';o2.beginPath();
  for(let v=Math.ceil((ox-hw)/st)*st;v<=ox+hw;v+=st){const x=V.w/2+(v-ox)*k*s;if(x<34)continue;o2.moveTo(x,V.h-16);o2.lineTo(x,V.h-12);o2.fillText(r2(v),x,V.h-3)}for(let v=Math.ceil((oy-hh)/st)*st;v<=oy+hh;v+=st){const y=V.h/2-(v-oy)*k*sy;if(y>V.h-20)continue;o2.moveTo(26,y);o2.lineTo(30,y);o2.fillText(r2(v),13,y+4)}o2.stroke();o2.font='600 12px "Barlow Semi Condensed",sans-serif'}

/* ---- drags ---- */
const keep=A=>A.map(o=>[o,o.x,o.y,o.z,o.ry||0,o.rx||0,o.rz||0]);
function lines(A){const s=new Set(A),t=[[0,-S.stage.w/2,S.stage.w/2],[0,S.stage.h],[0,-S.stage.d/2,S.stage.d/2]];if(S.venue.on){const v=S.venue;t[0].push(v.x0,v.x1,(v.x0+v.x1)/2);t[2].push(v.z0,v.z1)}for(const o of items()){if(s.has(o)||o.hd)continue;if(isF(o)){t[0].push(o.x);t[1].push(o.y);t[2].push(o.z);continue}const b=aabb([o]);for(let i=0;i<3;i++)t[i].push(b[0][i],(b[0][i]+b[1][i])/2,b[1][i])}return t}
function startMove(h,x,y,ax){const A=moveSet();if(!A.length)return null;const ref=ax===undefined?[h.x,h.y,h.z]:pivot(free(selI()));return{mv:1,ax,ref,p0:planePt(x,y,ref),t0:ax===undefined?0:axisT(x,y,ref,AX[ax]),h,x0:x,y0:y,o:keep(A),bb:aabb(free(selI())),tg:lines(A)}}
function doMove(e,x,y){const D=DR;let d;if(D.ax!==undefined){const t=axisT(x,y,D.ref,AX[D.ax]);if(t===null||D.t0===null)return;d=AX[D.ax].map(v=>v*(t-D.t0))}
  else if(e.altKey&&(V.mode==='3d'||V.mode==='top'))d=[0,(D.y0-y)/(proj(D.ref)?.[3]||50),0];else{const p=planePt(x,y,D.ref);if(!p||!D.p0)return;d=p.map((v,i)=>v-D.p0[i])}
  if(e.shiftKey&&D.ax===undefined){const m=d.map(Math.abs),k=m.indexOf(Math.max(...m));d=d.map((v,i)=>i===k?v:0)}
  D.gd=[];const th=V.cam.o?7/(V.h/2/V.cam.o):.1,b=D.o.find(q=>q[0]===D.h)||D.o[0];
  d=d.map((v,i)=>{if(Math.abs(v)<1e-4)return 0;if(!V.snap)return Math.round((b[i+1]+v)*100)/100-b[i+1];let g=null,bd=th;for(const s of[D.h&&isF(D.h)?b[i+1]:(D.bb[0][i]+D.bb[1][i])/2,...(isF(D.h)?[]:[D.bb[0][i],D.bb[1][i]])])for(const t of D.tg[i]){const k=Math.abs(s+v-t);if(k<bd-1e-6){bd=k;g=[t-s,t]}}if(g){D.gd.push([i,g[1]]);return g[0]}return Math.round((b[i+1]+v)/V.grid)*V.grid-b[i+1]});
  const lo=Math.min(...D.o.map(q=>q[2]));const sh=S.stage.sh||0;d[1]=Math.max(d[1],-lo-sh);for(const[o,a,c,z]of D.o){o.x=r3(a+d[0]);o.y=r3(c+d[1]);o.z=r3(z+d[2]);if(sh&&!d[1]&&!(isF(o)&&o.hang)){const k=c-gy(a,z);if(Math.abs(k)<.16)o.y=r3(gy(o.x,o.z)+k)}}
  const f=D.h;if(V.snap&&D.ax===undefined&&!e.altKey&&D.o.length===1&&isF(f)&&f.hang){const ax=V.mode==='front'?[0,1]:V.mode==='side'?[1,2]:[0,2];let k=null;for(const o of S.obj)if(isT(o)){const q=onTruss(o,f.x,f.y,f.z,ax);if(q&&q.d<.42&&(!k||q.d<k.d))k=q}if(k){[f.x,f.y,f.z]=k.q.map(r3);D.gd=[]}}
  D.tip=`X ${fmtM(D.h.x)}  T ${fmtM(D.h.y)}  Z ${fmtM(D.h.z)}`;if(D.ax!==undefined)D.piv=D.ref.map((v,i)=>v+d[i]);propLive()}
const r3=v=>Math.round(v*1000)/1000,norm180=a=>{a=((a+180)%360+360)%360-180;return r2(a===-180?180:a)};
/* turn everything around a pivot, in the plane of the axis */
function turn(K,ax,deg,c){const C=Math.cos(deg*RAD),Z=Math.sin(deg*RAD);for(const[o,x,y,z,ry,rx,rz]of K){const dx=x-c[0],dy=y-c[1],dz=z-c[2];if(ax==='ry'){o.x=r3(c[0]+C*dx+Z*dz);o.z=r3(c[2]-Z*dx+C*dz);o.ry=norm180(ry+deg)}else if(ax==='rz'){o.x=r3(c[0]+C*dx-Z*dy);o.y=Math.max(-(S.stage.sh||0),r3(c[1]+Z*dx+C*dy));if(!isF(o))o.rz=norm180(rz+deg)}else{o.z=r3(c[2]+C*dz+Z*dy);o.y=Math.max(-(S.stage.sh||0),r3(c[1]-Z*dz+C*dy));o.rx=norm180(rx+deg)}}}
function rotAng(x,y,h,c){if(h.ring){const p=hitY(ray(x,y),c[1]);return p?Math.atan2(-(p[2]-c[2]),p[0]-c[0])/RAD:null}const p=proj(c);return Math.atan2(p[1]-y,x-p[0])/RAD}
function doRot(e,x,y){const a=rotAng(x,y,DR.h,DR.c);if(a===null||DR.a0===null)return;let d=norm180(a-DR.a0);if(V.snap&&!e.shiftKey){const b=DR.o[0][{ry:4,rx:5,rz:6}[DR.h.r]];d=Math.round((b+d)/5)*5-b}turn(DR.o,DR.h.r,d,DR.c);DR.tip='Putar '+fmtM(norm180(d))+'°';propLive()}
function doSize(e,x,y){const{h,o,z}=DR,m=om(o),q=ray(x,y).o,ref=[z.x,z.y,z.z],pl=PL[V.mode].a;let c=[0,0,0];const ln=o.k==='truss'||o.k==='ring';h.ax.forEach((i,j)=>{const s=j?h.t:h.s;if(!s)return;const k=['w','h','d'][i],a=[m[i*3],m[i*3+1],m[i*3+2]],n=pl.reduce((t,u)=>t+a[u]*a[u],0);if(n<.05)return;let l=pl.reduce((t,u)=>t+(q[u]-ref[u])*a[u],0)/n;const base=i===1&&!ln;let v=base?l:s*l+z[k]/2;if(V.snap)v=Math.round(v/V.grid)*V.grid||V.grid;v=clamp(v,k==='h'?.05:.1,isA(o)?200:60);o[k]=r3(v);if(!base){const f=s*(v-z[k])/2;c=c.map((t,u)=>t+a[u]*f)}});if(o.k==='ring'){o.d=o.w;c=[0,0,0]}o.x=r3(z.x+c[0]);o.y=Math.max(-(S.stage.sh||0),r3(z.y+c[1]));o.z=r3(z.z+c[2]);DR.tip=`${fmtM(o.w)} × ${fmtM(o.h)} × ${fmtM(o.d)} m`;propLive()}
function abortDrag(){const d=DR;if(!d||!(d.go&&(d.o||d.z||d.ar)))return false;DR=null;S=JSON.parse(undoS.pop());sel=new Set([...sel].filter(byId));changed();return true}

ov.addEventListener('pointerdown',e=>{ctxClose();ov.focus({preventScroll:true});try{ov.setPointerCapture(e.pointerId)}catch(_){}const[x,y]=loc(e),dbl=e.button===0&&now()-dbT<.4&&Math.hypot(x-dbX,y-dbY)<6;if(e.button===0){dbT=dbl?-9:now();dbX=x;dbY=y}else dbT=-9;ptr=[x,y];PT.set(e.pointerId,[x,y]);if(PT.size===2){abortDrag();const[a,b]=[...PT.values()];DR={pin:Math.hypot(a[0]-b[0],a[1]-b[1]),mx:(a[0]+b[0])/2,my:(a[1]+b[1])/2};return}
  if(V.aim&&e.button===0){DR={aim:1};const p=hitY(ray(x,y),0);p&&aimAt([p[0],1.2,p[2]]);return}
  if(e.button===0){const k=areaHit(x,y);if(k){DR=areaStart(k,x,y);return}const g=hitG(x,y);if(g){const o=g.g.A[0];if(g.k==='ax'){DR=startMove(o,x,y,g.i);DR.h_=DR.h;DR.hd=g}else if(g.k==='rot')DR={rot:1,h:g,c:g.g.c,piv:g.g.c,a0:rotAng(x,y,g,g.g.c),o:keep(moveSet()),x0:x,y0:y};else DR={sz:1,h:g,o,z:{...o},x0:x,y0:y};return}}
  const h=e.button===0?pick(x,y):null;if(h){const add=e.shiftKey||e.ctrlKey||e.metaKey,G_=mode==='layout'&&!dbl?grpOf(h):[h];if(add&&!(e.ctrlKey||e.metaKey)){const on=sel.has(h.id);G_.forEach(o=>on?sel.delete(o.id):sel.add(o.id));ui()}else if(add){if(mode!=='layout'){sel.has(h.id)?sel.delete(h.id):sel.add(h.id);ui();return}const was=sel.has(h.id);if(!was){G_.forEach(o=>sel.add(o.id));ui()}DR=startMove(h,x,y);if(DR){DR.cp=1;DR.tog=was?G_:null}return}else if(!sel.has(h.id)||dbl&&h.g){sel=new Set(G_.map(o=>o.id));ui()}
    if(mode==='layout'&&sel.has(h.id))DR=startMove(h,x,y);return}
  DR={x0:x,y0:y,x,y,box:e.button===0&&(V.mode!=='3d'||e.shiftKey),pan:e.button!==0,add:e.shiftKey}});
ov.addEventListener('pointermove',e=>{const[x,y]=loc(e);ptr=[x,y];if(!PT.has(e.pointerId)){if(e.pointerType!=='touch'){const ah=areaHit(x,y),g=ah?null:mode==='layout'?hitG(x,y):null;ov.title=ah?ah.t:'';if(ah){hov=null;ov.style.cursor='move';return}hov=g||V.aim?null:pick(x,y);if(!V.aim)ov.style.cursor=g?(g.k==='sz'?'nwse-resize':g.k==='rot'?'grab':'move'):hov?(mode==='layout'?'move':'pointer'):''}return}PT.set(e.pointerId,[x,y]);if(!DR)return;
  if(DR.pin){if(PT.size<2)return;const[a,b]=[...PT.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1])||1,mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;zoomBy(DR.pin/d);panBy(mx-DR.mx,my-DR.my);DR.pin=d;DR.mx=mx;DR.my=my;return}
  if(DR.aim){const p=hitY(ray(x,y),0);p&&aimAt([p[0],1.2,p[2]]);return}
  if(DR.ar){if(!DR.go){if(Math.hypot(x-DR.x0,y-DR.y0)<4)return;DR.go=1;mark();DR.s0=JSON.stringify(S)}areaMove(e,x,y);return}if(DR.mv||DR.rot||DR.sz){if(!DR.go){if(Math.hypot(x-DR.x0,y-DR.y0)<4)return;DR.go=1;mark();if(DR.cp){const D=DR;copyOf(selI().filter(o=>!o.lk),[0,0,0]);const n=startMove(selI().find(o=>o.x===D.h.x&&o.y===D.h.y&&o.z===D.h.z)||selI()[0],D.x0,D.y0);if(!n)return;Object.assign(n,{go:1});DR=n}}DR.mv?doMove(e,x,y):DR.rot?doRot(e,x,y):doSize(e,x,y);return}
  if(DR.box){DR.x=x;DR.y=y;return}const dx=x-DR.x,dy=y-DR.y;DR.x=x;DR.y=y;if(Math.hypot(x-DR.x0,y-DR.y0)>3)DR.go=1;if(DR.pan||V.mode!=='3d')panBy(dx,dy);else{V.yaw-=dx*.006;V.pitch=clamp(V.pitch+dy*.005,-.1,1.5)}});
ov.addEventListener('pointerleave',()=>{hov=null});
function endP(e){PT.delete(e.pointerId);const d=DR;if(!d)return;if(d.pin){if(PT.size===0)DR=null;return}DR=null;if(d.ar){if(d.go)changed();return}if(d.box&&Math.hypot(d.x-d.x0,d.y-d.y0)>5){const[a,b]=[Math.min(d.x,d.x0),Math.max(d.x,d.x0)],[c,g]=[Math.min(d.y,d.y0),Math.max(d.y,d.y0)];if(!d.add)sel.clear();for(const f of mode==='layout'?items():S.fx){if(f.hd||f.lk&&mode==='layout')continue;const B=box(f),p=proj(at([f.x,f.y,f.z],om(f),[0,B.c,0]));if(p&&p[0]>=a&&p[0]<=b&&p[1]>=c&&p[1]<=g)(mode==='layout'?grpOf(f):[f]).forEach(o=>sel.add(o.id))}ui()}
  else if(d.mv||d.rot||d.sz){if(d.go)changed();else if(d.tog){d.tog.forEach(o=>sel.delete(o.id));ui()}}else if(!d.go&&e.type==='pointerup'){if(d.pan&&e.button===2)ctxOpen(e);else if(!d.aim&&!d.pan&&sel.size&&!d.add){sel.clear();ui()}}}
ov.addEventListener('pointerup',endP);ov.addEventListener('pointercancel',endP);ov.addEventListener('contextmenu',e=>e.preventDefault());
function zoomBy(k){if(V.mode==='3d')V.dist=clamp(V.dist*k,2,260);else V.oz=clamp(V.oz*k,2,320)}
function panBy(dx,dy){const c=V.cam;if(c.o){const k=c.o*2/V.h;V.ox-=dx*k*(V.mode==='side'?-1:1);V.oy+=dy*k*(V.mode==='top'?-1:1)}else{const k=V.dist/V.h*.9;V.tx-=c.r[0]*dx*k;V.tz-=c.r[2]*dx*k;V.ty=clamp(V.ty+dy*k,-1,20)}}
ov.addEventListener('wheel',e=>{e.preventDefault();const[x,y]=loc(e),k=Math.exp(clamp(e.deltaY*(e.deltaMode?30:1),-120,120)*.0012);if(V.mode==='3d')return zoomBy(k);const o=V.oz;zoomBy(k);const s=(o-V.oz)/V.h;V.ox+=(x-V.w/2)*s*(V.mode==='side'?-1:1);V.oy+=(y-V.h/2)*s*(V.mode==='top'?1:-1)},{passive:false});
function focusSel(){const A=selI();if(!A.length)return fit();const b=aabb(A),c=b[0].map((v,i)=>(v+b[1][i])/2),r=Math.max(2,...b[0].map((v,i)=>b[1][i]-v));if(V.mode==='3d'){[V.tx,V.ty,V.tz]=c;V.dist=r*1.6+3}else{V.ox=V.mode==='side'?c[2]:c[0];V.oy=V.mode==='top'?c[2]:c[1];V.oz=r*1.6+2}}

/* ---- actions ---- */
const nameOf=o=>isF(o)?o.name:o.n||OBJN[o.k];
function copyOf(A,d){const G_={},ids=[];for(const o of A){const c=clone(o);delete c.id;delete c.lk;if(c.g)c.g=G_[c.g]||(G_[c.g]=S.nid++);c.x=r3(c.x+d[0]);c.y=Math.max(-(S.stage.sh||0),r3(c.y+d[1]));c.z=r3(c.z+d[2]);if(o.type!==undefined){if(!(S.types[o.type]||TY[o.type]))continue;const{u,a,name,...r}=c;ids.push(addFx(o.type,r).id)}else ids.push(addObj(o.k,c).id)}sel=new Set(ids);return ids}
function dup(){const A=selI();if(A.length)mut(()=>copyOf(A,[0,0,.5]))}
function copy(cut){const A=selI();if(!A.length)return toast('Pilih benda atau lampu dulu');CB={A:clone(A),types:Object.fromEntries(A.filter(isF).filter(f=>S.types[f.type]).map(f=>[f.type,clone(S.types[f.type])])),n:0};if(cut)del();else toast(A.length+' disalin')}
function paste(){if(!CB)return toast('Belum ada yang disalin');mut(()=>{for(const k in CB.types)if(!S.types[k])S.types[k]=clone(CB.types[k]);let d=[0,0,.5*++CB.n];if(ptr&&V.mode==='top'&&hov===null){const p=hitY(ray(...ptr),0),b=CB.A.reduce((s,o)=>[s[0]+o.x/CB.A.length,s[1]+o.z/CB.A.length],[0,0]);if(p)d=[Math.round((p[0]-b[0])/V.grid)*V.grid,0,Math.round((p[2]-b[1])/V.grid)*V.grid]}copyOf(CB.A,d)})}
function group(on){const A=selI();if(on&&A.length<2)return toast('Pilih minimal dua benda');mut(()=>{const g=S.nid++;A.forEach(o=>{if(on)o.g=g;else delete o.g})});toast(on?A.length+' dikelompokkan. Klik dua kali untuk memilih satu saja.':'Kelompok dilepas')}
function flag(k,A=selI()){if(!A.length)return;const on=!A.every(o=>o[k]);mut(()=>{A.forEach(o=>{if(on)o[k]=1;else delete o[k]});if(k==='hd'&&on)A.forEach(o=>sel.delete(o.id))})}
function rot90(d=90){const A=moveSet();if(A.length)mut(()=>turn(keep(A),'ry',d,pivot(free(selI()))))}
function mirror(){const A=moveSet();mut(()=>A.forEach(o=>{o.x=-o.x;o.ry=norm180(-(o.ry||0));if(o.rz)o.rz=-o.rz}))}
function nudge(d){const A=moveSet();if(!A.length)return;const t=now();if(t-(nudge.t||-9)>.8)mark();nudge.t=t;const lo=Math.min(...A.map(o=>o.y));A.forEach(o=>{o.x=r3(o.x+d[0]);o.y=r3(o.y+Math.max(d[1],-lo-(S.stage.sh||0)));o.z=r3(o.z+d[2])});confl=conflicts();touch();propLive();$('bUndo').disabled=false}
/* n copies, each a step further, optionally turned */
function array(n,st,deg){const A=selI();if(!A.length)return;mut(()=>{const base=clone(A),all=A.map(o=>o.id),c=pivot(A);for(let i=1;i<n;i++){copyOf(base,st.map(v=>v*i));if(deg){const K=keep(selI());turn(K,'ry',deg*i,c.map((v,j)=>v+(j===1?0:0)))}all.push(...sel)}sel=new Set(all)});toast(n-1+' salinan dibuat')}
/* spread the chosen lights evenly over the closest truss */
function toTruss(){const F=free(selF());if(!F.length)return;let b=null;for(const o of S.obj)if(isT(o)&&!(o.k==='ring'&&0)){const s=F.reduce((a,f)=>a+(onTruss(o,f.x,f.y,f.z,[0,1,2])?.d??99),0);if(!b||s<b.s)b={s,o}}if(!b)return toast('Belum ada truss di panggung');const o=b.o,m=om(o),n=F.length;mut(()=>{F.sort((a,c)=>a.x-c.x).forEach((f,i)=>{const p=o.k==='ring'?(()=>{const a=i/n*TAU,r=o.w/2-.15;return[Math.sin(a)*r,-o.h/2,Math.cos(a)*r]})():[(n>1?(i/(n-1)-.5):0)*(o.w-.6),-o.h/2,0];[f.x,f.y,f.z]=at([o.x,o.y,o.z],m,p).map(r3);f.hang=1})});toast(n+' lampu dipasang di '+nameOf(o))}
/* a new light goes to the first free spot of the first truss, floor lights to the stage front */
function spot(t){const fl=['up','fog','tube'].includes(t.shape),ok=(x,y,z)=>!S.fx.some(f=>Math.hypot(f.x-x,f.y-y,f.z-z)<.45),st=[0];for(let i=1;i<60;i++)st.push(i*.5,-i*.5);if(!fl){for(const o of S.obj)if(o.k==='truss'&&!o.hd)for(const s of st){if(Math.abs(s)>o.w/2-.2)continue;const p=at([o.x,o.y,o.z],om(o),[s,-o.h/2,0]).map(r3);if(ok(...p))return{x:p[0],y:p[1],z:p[2],hang:1}}for(const s of st)if(ok(s,S.stage.h,0))return{x:s,y:S.stage.h,z:0,hang:1}}for(const z of[0,1,-1,2,-2])for(const s of st)if(Math.abs(s)<=S.stage.w/2&&ok(s,0,z))return{x:s,y:0,z,hang:0};return{x:0,y:fl?0:S.stage.h,z:0,hang:fl?0:1}}
function addItem(id,k,at_){mut(()=>{if(k){const o=addObj(k);if(at_)Object.assign(o,at_,o.k==='truss'||o.k==='ring'?{y:o.y}:{});else{const n=S.obj.filter(q=>q!==o&&q.k===k&&Math.hypot(q.x-o.x,q.z-o.z)<4).length;o.z=r3(o.z+n*.75)}sel=new Set([o.id])}else{const t=S.types[id]||TY[id];sel=new Set([addFx(id,at_||spot(t)).id])}})}
/* drag from the library straight onto the stage */
let LG=null;function libDown(e){const b=e.target.closest('[data-add],[data-obj]');if(!b||e.button||e.pointerType==='touch')return;LG={b,x:e.clientX,y:e.clientY,el:null}}
addEventListener('pointermove',e=>{if(!LG)return;if(!LG.el){if(Math.hypot(e.clientX-LG.x,e.clientY-LG.y)<7)return;LG.el=Object.assign(document.createElement('div'),{className:'ghost',textContent:LG.b.querySelector('b').textContent});document.body.append(LG.el)}LG.el.style.transform=`translate(${e.clientX+12}px,${e.clientY+8}px)`});
addEventListener('pointerup',e=>{const g=LG;LG=null;if(!g||!g.el)return;g.el.remove();libDown.no=now();const r=ov.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;if(x<0||y<0||x>r.width||y>r.height)return;const id=g.b.dataset.add,k=g.b.dataset.obj,t=id&&(S.types[id]||TY[id]),fl=k?!(k==='truss'||k==='ring'):['up','fog','tube'].includes(t.shape),sn=v=>V.snap?Math.round(v/V.grid)*V.grid:r2(v),p=planePt(x,y,[0,fl?0:S.stage.h,0]);if(!p)return toast('Lepaskan di atas panggung');
  const q={x:sn(p[0]),y:fl&&V.mode!=='front'&&V.mode!=='side'?gy(p[0],p[2]):Math.max(0,sn(p[1])),z:sn(p[2])};if(id){q.hang=fl?0:1;if(!fl){const ax=V.mode==='front'?[0,1]:V.mode==='side'?[1,2]:[0,2];let b=null;for(const o of S.obj)if(isT(o)){const c=onTruss(o,q.x,q.y,q.z,ax);if(c&&c.d<.7&&(!b||c.d<b.d))b=c}if(b)[q.x,q.y,q.z]=b.q.map(r3)}}addItem(id,k,q)});

/* ---- right-click menu ---- */
function ctxClose(){$('ctx')?.remove()}
function ctxOpen(e){if(mode!=='layout')return;const[x,y]=loc(e),h=pick(x,y);if(h&&!sel.has(h.id)){sel=new Set(grpOf(h).map(o=>o.id));ui()}const n=sel.size,A=[];if(n)A.push(['Duplikat','Ctrl+D',dup],['Salin','Ctrl+C',()=>copy()],['Potong','Ctrl+X',()=>copy(1)]);if(CB)A.push(['Tempel','Ctrl+V',paste]);if(n)A.push(0,['Putar 90°','R',()=>rot90()],['Cerminkan kiri/kanan','',mirror],['Fokus ke pilihan','F',focusSel],0,n>1?['Kelompokkan','Ctrl+G',()=>group(1)]:0,selI().some(o=>o.g)?['Lepas kelompok','Ctrl+Shift+G',()=>group(0)]:0,['Kunci posisi','',()=>flag('lk')],['Sembunyikan','',()=>flag('hd')],0,['Hapus','Del',del]);else A.push(['Pilih semua','Ctrl+A',selAll],['Tampilkan semua yang tersembunyi','',()=>mut(()=>items().forEach(o=>{delete o.hd}))],['Lepas semua kunci','',()=>mut(()=>items().forEach(o=>{delete o.lk}))]);
  const m=document.createElement('div');m.id='ctx';m.setAttribute('role','menu');let sep=1;for(const a of A){if(!a){if(!sep)m.append(document.createElement('hr'));sep=1;continue}sep=0;const b=document.createElement('button');b.setAttribute('role','menuitem');b.innerHTML=`<span>${a[0]}</span><small>${a[1]}</small>`;b.onclick=()=>{ctxClose();a[2]()};m.append(b)}document.body.append(m);const r=m.getBoundingClientRect();m.style.left=Math.max(4,Math.min(e.clientX,innerWidth-r.width-6))+'px';m.style.top=Math.max(4,Math.min(e.clientY,innerHeight-r.height-6))+'px'}
addEventListener('pointerdown',e=>{if(!e.target.closest?.('#ctx'))ctxClose()},true);
const selAll=()=>{sel=new Set((mode==='layout'?items().filter(o=>!o.lk&&!o.hd):S.fx).map(f=>f.id));ui()};

/* ---- ready-made assemblies ---- */
const KIT={goal:['Goalpost truss','Satu truss, dua tiang',()=>{const w=Math.min(12,S.stage.w),h=S.stage.h;return[['truss',{x:0,y:h,z:0,w}],['tower',{x:-w/2,y:0,z:0,h:h-.15}],['tower',{x:w/2,y:0,z:0,h:h-.15}]]}],
 box:['Rig kotak','Empat truss, empat tiang',()=>{const w=S.stage.w,d=S.stage.d*.85,h=S.stage.h,r=[['truss',{x:0,y:h,z:-d/2,w}],['truss',{x:0,y:h,z:d/2,w}],['truss',{x:-w/2,y:h,z:0,w:d,ry:90}],['truss',{x:w/2,y:h,z:0,w:d,ry:90}]];for(const a of[-1,1])for(const b of[-1,1])r.push(['tower',{x:a*w/2,y:0,z:b*d/2,h:h-.15}]);return r}],
 led3:['LED utama + dua sisi','Satu gambar MixMotion terbentang',()=>{const w=S.stage.w*.42,h=w*9/16,z=-S.stage.d*.42,s=w*.3;return[['screen',{x:0,y:1.2,z,w,h,n:'LED utama'}],['screen',{x:-w/2-s/2-.6,y:1.2,z:z+.3,w:s,h,ry:18,n:'LED kiri'}],['screen',{x:w/2+s/2+.6,y:1.2,z:z+.3,w:s,h,ry:-18,n:'LED kanan'}]]}],
 ledc:['LED lengkung','Layar lebar melengkung',()=>[['screen',{x:0,y:.6,z:-S.stage.d*.42,w:S.stage.w*.75,h:S.stage.w*.75*.3,cv:70,n:'LED lengkung'}]]],
 band:['Set band','Drum, keyboard, tiga mic',()=>[['riser',{x:0,z:-S.stage.d*.22,w:3,d:2.4,h:.4}],['drum',{x:0,y:.4,z:-S.stage.d*.22}],['keys',{x:-3,z:-.5,ry:20}],['mic',{x:0,z:S.stage.d*.25}],['mic',{x:-2,z:S.stage.d*.2}],['mic',{x:2,z:S.stage.d*.2}]]],
 pagar:['Barikade depan','Pagar selebar panggung',()=>[['barrier',{x:0,y:-S.stage.sh,z:S.stage.d/2+1.5,w:S.stage.w}]]]};
function addKit(k){mut(()=>{const g=S.nid++;sel=new Set(KIT[k][2]().map(([q,o])=>{const a=addObj(q,o);a.g=g;return a.id}))});if(k==='led3')ledSpanSel();toast(KIT[k][0]+' ditambahkan')}
function ledSpanSel(){const A=selI().filter(o=>o.k==='screen'),all=S.obj;S.obj=A;const u=undoS.length;ledSpan(1);S.obj=all;while(undoS.length>u)undoS.pop();changed()}

/* ---- printable stage plan ---- */
async function plan(){const s=S.stage,vn=S.venue,W=vn.on&&vn.x1-vn.x0>s.w*2?3400:1800,M=90,b=aabb([...S.obj.filter(o=>!o.hd),...S.fx.filter(o=>!o.hd),...(S.obj.length+S.fx.length?[]:[{k:'box',x:0,y:0,z:0,w:s.w,h:1,d:s.d}])]),x0=Math.min(b[0][0],-s.w/2,vn.on?vn.x0:0)-.5,x1=Math.max(b[1][0],s.w/2,vn.on?vn.x1:0)+.5,z0=Math.min(b[0][2],-s.d/2,vn.on?vn.z0:0)-.5,z1=Math.max(b[1][2],s.d/2+s.tl,vn.on?vn.z1:0)+.5,k=(W-2*M)/(x1-x0),cnt={};for(const f of S.fx){const n=T(f).name+' · '+MODE(f).n;cnt[n]=(cnt[n]||0)+1}const L=Object.entries(cnt),ph=(z1-z0)*k,rows=Math.ceil(L.length/3),H=Math.round(M+70+ph+70+rows*30+50),c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),X=v=>M+(v-x0)*k,Z=v=>M+60+(v-z0)*k;x.fillStyle='#fff';x.fillRect(0,0,W,H);x.fillStyle='#111';x.font='700 38px "Barlow Semi Condensed",sans-serif';x.fillText(S.name,M,62);x.font='500 20px Inter,sans-serif';x.fillText(`Tampak atas · panggung ${fmtM(s.w)} × ${fmtM(s.d)} m, tinggi ${fmtM(s.h)} m${vn.on?` · venue ${fmtM(vn.x1-vn.x0)} × ${fmtM(vn.z1-vn.z0)} m`:''} · ${S.fx.length} lampu${audAll()?` · ${nf(audAll())} penonton`:''}`,M,94);
  x.strokeStyle='#ddd';x.lineWidth=1;x.beginPath();for(let v=Math.ceil(x0);v<=x1;v++){x.moveTo(X(v),Z(z0));x.lineTo(X(v),Z(z1))}for(let v=Math.ceil(z0);v<=z1;v++){x.moveTo(X(x0),Z(v));x.lineTo(X(x1),Z(v))}x.stroke();x.strokeStyle='#111';x.lineWidth=3;if(vn.on){x.strokeStyle='#777';x.strokeRect(X(vn.x0),Z(vn.z0),(vn.x1-vn.x0)*k,(vn.z1-vn.z0)*k);x.strokeStyle='#111'}x.strokeRect(X(-s.w/2),Z(-s.d/2),s.w*k,s.d*k);if(s.tl)x.strokeRect(X(-s.tw/2),Z(s.d/2),s.tw*k,s.tl*k);x.textAlign='center';
  for(const o of[...S.obj].filter(o=>!o.hd).sort((a,b)=>a.y-b.y)){x.save();x.translate(X(o.x),Z(o.z));x.rotate(-(o.ry||0)*RAD);const t=isT(o);x.fillStyle=t?'#0000':o.c?o.c+'66':'#e9e6e0';x.strokeStyle='#555';x.lineWidth=t?2:1.5;x.beginPath();if(o.k==='ring'||o.k==='table'||o.k==='pillar')x.arc(0,0,o.w*k/2,0,TAU);else x.rect(-o.w*k/2,-o.d*k/2,o.w*k,o.d*k);x.fill();x.stroke();if(!t&&o.w*k>60){x.fillStyle='#444';x.font='500 15px Inter,sans-serif';x.fillText(nameOf(o)+(isA(o)&&o.au!=='empty'?' · '+nf(audN(o))+' orang':''),0,5)}x.restore()}
  for(const f of S.fx){if(f.hd)continue;x.beginPath();x.arc(X(f.x),Z(f.z),9,0,TAU);x.fillStyle=f.hang?'#fff':'#ffd9a0';x.fill();x.strokeStyle='#d25a00';x.lineWidth=2.5;x.stroke();x.fillStyle='#111';x.font='600 13px Inter,sans-serif';x.fillText(f.u+'.'+f.a,X(f.x),Z(f.z)+24)}
  x.fillStyle='#111';x.font='600 20px Inter,sans-serif';x.fillText('PENONTON',X(0),Z(z1)+34);x.textAlign='left';x.font='500 18px Inter,sans-serif';L.forEach(([n,v],i)=>x.fillText(v+' × '+n,M+(i%3)*(W-2*M)/3,Z(z1)+84+(i/3|0)*30));x.fillStyle='#777';x.font='500 15px Inter,sans-serif';x.fillText('Angka di bawah lampu = universe.alamat DMX. Dibuat dengan MixBeam.',M,H-20);
  const bl=await new Promise(r=>c.toBlob(r,'image/png'));download(fname()+'-denah.png',bl,'image/png')}
/* ========== LED screens show MixMotion ==========
   Same browser: MixBeam opens MixMotion itself and keeps the window handle. Both pages share one origin, so the program canvas
   (#out) is copied straight to a texture in the same task that drew it: no MixMotion change, no delay.
   Chrome pauses requestAnimationFrame in covered windows and background tabs, so this page lends MixMotion its own frames then.
   Other device: MixMotion already streams its program to a phone remote ({type:'preview'}); MixBeam joins as one of those. */
const LD={win:null,name:'mixmotion',vid:null,vt:-1,rc:null,call:null,t:-99,w:16,h:9,n:0,fps:0,avg:[0,0,0],at:0,via:'',err:'',live:0,sm:document.createElement('canvas')};
LD.sm.width=192;LD.sm.height=108;LD.sx=LD.sm.getContext('2d',{willReadFrequently:true});
function appUrl(a){const p=location.pathname.replace(/[^/]*$/,'');if(!/^https?:$/.test(location.protocol)||/(^|\.)(claude\.ai|claudeusercontent\.com)$/.test(location.hostname))return'https://cloudiswhite.github.io/'+a+'/';return location.origin+(/\/mixbeam\/$/.test(p)?p.replace(/mixbeam\/$/,a+'/'):p+a+'/')}
const ledLive=()=>now()-LD.t<2;
/* an already open window of ours is focused, not reloaded, so clips loaded in it stay */
function appOpen(a){let w=null;try{w=window.open('',a)}catch(_){}if(!w){toast('Jendela baru diblokir. Izinkan pop-up untuk halaman ini, atau buka MixBeam langsung di Chrome atau Edge.');return null}
  let blank_=true;try{blank_=w.location.href==='about:blank'}catch(_){blank_=false}if(blank_)w.location.href=appUrl(a);try{w.focus()}catch(_){}return w}
function ledOpen(){const w=appOpen('mixmotion');if(!w)return;LD.win=w;LD.since=now();LD.err='';try{sessionStorage.setItem('mixfader-led','1')}catch(_){}ledHook();linkUi()}
function ledHook(){const w=LD.win;if(!w)return;let cv_=null;try{if(w.closed){LD.win=null;LD.t=LK.mm=-99;linkUi();return}cv_=w.document.getElementById('out')}catch(_){LD.err='MixMotion terbuka di domain lain, jadi gambarnya tidak bisa dibaca. Buka MixBeam dari domain yang sama atau lewat MixBeam Bridge.';LD.win=null;linkUi();return}
  if(!cv_||!w.MixMotion||w.__mixbeam===cv_)return;const g=cv_.getContext('webgl2');if(!g)return;w.__mixbeam=cv_;LD.err='';
  /* originals and waiting callbacks live on the MixMotion window, so a reloaded MixBeam can take over cleanly */
  const O_=w.__mbo||(w.__mbo={raf:w.requestAnimationFrame.bind(w),caf:w.cancelAnimationFrame.bind(w),da:g.drawArrays,de:g.drawElements,q:new Map(),seq:1});let drew=0,own=0;
  g.drawArrays=function(){drew=1;return O_.da.apply(this,arguments)};g.drawElements=function(){drew=1;return O_.de.apply(this,arguments)};
  const run=(id,e,mine)=>{if(e.done||w.closed)return;e.done=1;O_.q.delete(id);if(!mine)own=performance.now();drew=0;try{e.cb(w.performance.now())}finally{if(drew&&!document.hidden)ledGrab(cv_,cv_.width,cv_.height,'tab')}};
  const wait=(id,e)=>{e.r=O_.raf(()=>run(id,e,0));const lend=()=>{if(e.done||w.closed)return;if(!w.document.hidden&&performance.now()-own<120)requestAnimationFrame(lend);else run(id,e,1)};requestAnimationFrame(lend)};
  w.requestAnimationFrame=cb=>{const id=O_.seq++,e={cb,done:0};O_.q.set(id,e);wait(id,e);return id};
  w.cancelAnimationFrame=id=>{const e=O_.q.get(id);if(e){e.done=1;O_.q.delete(id);O_.caf(e.r)}};
  for(const[id,e]of[...O_.q])wait(id,e);
  linkUi()}
/* MixMotion's strobe (button, S key, MIDI, drop): read from its button, or from the state it sends to a phone remote */
function ledStrobe(){if(LD.win)try{return!LD.win.closed&&LD.win.document.getElementById('strobe')?.getAttribute('aria-pressed')==='true'}catch(_){return false}return!!(LD.rc?.open&&LD.rs)}
function ledGrab(src,w,h,via){if(!w||!h||!G)return;const t=now();if(t-LD.t<.012)return;try{gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,G.vt);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);gl.generateMipmap(gl.TEXTURE_2D);if(!R.mmStrobe)visRead(w,h);else if(VX.ok)VX.t=t;gl.activeTexture(gl.TEXTURE0)}catch(e){LD.err='Gambar MixMotion tidak bisa dibaca: '+e.message;return}
  const was=ledLive();LD.t=LK.mm=t;LD.w=w;LD.h=h;LD.via=via;LD.n++;if(t-LD.at>.12){LD.at=t;const x=LD.sx;x.drawImage(src,0,0,192,108);const d=x.getImageData(0,0,192,108).data;let r=0,g=0,b=0,n=0;for(let i=0;i<d.length;i+=148){r+=d[i];g+=d[i+1];b+=d[i+2];n++}const k=[r/n/255,g/n/255,b/n/255];LD.avg=LD.avg.map((v,i)=>lerp(v,k[i],.5));if($('crop'))drawCrop()}if(!was)linkUi()}
function ledVideo(s){const v=LD.vid||(LD.vid=Object.assign(document.createElement('video'),{muted:true,playsInline:true,autoplay:true}));v.srcObject=s;LD.vt=-1;v.play().catch(()=>{})}
function ledDial(){if(!LK.mmCode||!LK.peer?.open||LD.rc?.open)return;const k=LD.rc=LK.peer.connect('mixmotion-'+LK.mmCode,{reliable:true,serialization:'json'});k.on('open',()=>k.send({type:'preview',on:1}));k.on('data',m=>{if(LD.rc===k&&m&&m.type==='state'&&'strobe'in m)LD.rs=!!m.strobe});k.on('close',()=>{if(LD.rc===k){LD.rc=null;LD.rs=false}});k.on('error',()=>{})}
function ledCall(c){if(!LK.mmCode||c.peer!=='mixmotion-'+LK.mmCode){c.close();return}LD.call=c;c.answer();c.on('stream',ledVideo);c.on('close',()=>{if(LD.call===c)LD.call=null});c.on('error',()=>{})}
function ledFrame(){const v=LD.vid;if(v&&v.readyState>=2&&v.currentTime!==LD.vt&&!(LD.via==='tab'&&ledLive())){LD.vt=v.currentTime;ledGrab(v,v.videoWidth,v.videoHeight,'kode')}}
let ledK=0;setInterval(()=>{ledHook();ledFps()},500);
function ledFps(){if(++ledK%4)return;LD.fps=LD.n/2;LD.n=0;const l=ledLive()?1:0;if(l){linkSend('hello')}if(l!==LD.live){LD.live=l;linkUi();if(mode==='layout')uiR()}else{const e=$('ledS');if(e)e.textContent=ledTxt()}}
const ledTxt=()=>ledLive()?`Tampil di LED: ${LD.w}×${LD.h}, ${Math.round(LD.fps)} fps`:LD.err||(LD.win?'Menunggu gambar dari MixMotion…':LK.out?.open?'Menunggu gambar. Jendela MixMotion di perangkat itu harus terlihat.':mmOn()?'Tersambung, tetapi gambarnya belum bisa diambil karena MixMotion dibuka sendiri. Buka lewat tombol di bawah, lalu tutup tab MixMotion yang lama.':'Buka MixMotion lewat tombol di bawah agar visualnya tampil di LED panggung.');
/* after a reload of MixBeam the MixMotion window it opened is still there: take it back without opening anything */
function ledResume(){let f=0;try{f=sessionStorage.getItem('mixfader-led')}catch(_){}if(!f)return;let w=null;try{w=window.open('','mixmotion')}catch(_){}if(!w)return;let b=true;try{b=w.location.href==='about:blank'}catch(_){}if(b){w.close();return}LD.win=w;try{delete w.__mixbeam}catch(_){}ledHook()}

/* each LED screen: which part of the picture, how it fits, how bright */
const SRC={auto:'MixMotion (warna lampu jika belum ada)',mix:'Hanya MixMotion',look:'Warna lampu',test:'Pola uji',off:'Mati'};
const FIT={fill:'Penuh, potong sisa',fit:'Utuh, beri bingkai hitam',stretch:'Tarik'};
const isLed=o=>o&&(o.k==='screen'||o.k==='booth');
function ledMode(o){const s=o.src||'auto';return s==='off'?0:s==='test'?3:s==='look'?1:ledLive()?2:s==='mix'?0:1}
function ledCrop(o,sw,sh){let[x,y,w,h]=o.crop||[0,0,1,1];const f=o.fit||'fill';if(f!=='stretch'){const k=(sw/sh)/((LD.w*w)/(LD.h*h));if((f==='fill')===(k>1)){const n=h/k;y+=(h-n)/2;h=n}else{const n=w*k;x+=(w-n)/2;w=n}}return[x,y,w,h]}
/* span: every screen shows the part of the picture that sits where the screen hangs, seen from the audience */
function ledSpan(on){const A=S.obj.filter(o=>o.k==='screen'&&!o.hd);if(!A.length)return toast('Belum ada LED screen di panggung');mut(()=>{if(!on){A.forEach(o=>{delete o.crop;delete o.fit});return}
  const B=A.map(o=>{const b=aabb([o]);return[b[0][0],b[0][1],b[1][0],b[1][1]]}),x0=Math.min(...B.map(b=>b[0])),x1=Math.max(...B.map(b=>b[2])),y0=Math.min(...B.map(b=>b[1])),y1=Math.max(...B.map(b=>b[3])),W=x1-x0||1,H=y1-y0||1,pa=(LD.w||16)/(LD.h||9),k=Math.max(W/pa,H),kw=k*pa,ox=(kw-W)/2,oy=(k-H)/2;
  A.forEach((o,i)=>{const b=B[i];o.fit='stretch';o.crop=[(b[0]-x0+ox)/kw,(y1-b[3]+oy)/k,(b[2]-b[0])/kw,(b[3]-b[1])/k].map(v=>+v.toFixed(4))})});toast(on?A.length+' LED menampilkan satu gambar bersama':'Semua LED menampilkan gambar penuh')}
/* crop editor in the properties panel */
function drawCrop(){const c=$('crop'),o=[...sel].map(byId).find(isLed);if(!c||!o)return;const x=c.getContext('2d'),W=c.width,H=c.height;x.fillStyle='#000';x.fillRect(0,0,W,H);if(ledLive())x.drawImage(LD.sm,0,0,W,H);else{const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,'#3a2208');g.addColorStop(1,'#0c1c34');x.fillStyle=g;x.fillRect(0,0,W,H)}
  for(const s of S.obj){if(!isLed(s)||s===o||!s.crop)continue;const r=s.crop;x.strokeStyle='#ffffff66';x.lineWidth=1;x.strokeRect(r[0]*W,r[1]*H,r[2]*W,r[3]*H)}
  const r=o.crop||[0,0,1,1];x.fillStyle='#000a';x.beginPath();x.rect(0,0,W,H);x.rect(r[0]*W,r[1]*H,r[2]*W,r[3]*H);x.fill('evenodd');x.strokeStyle='#ffd23d';x.lineWidth=3;x.strokeRect(r[0]*W+1,r[1]*H+1,r[2]*W-2,r[3]*H-2);x.fillStyle='#ffd23d';x.fillRect((r[0]+r[2])*W-16,(r[1]+r[3])*H-16,16,16)}
function cropDown(e){const c=e.target,o=[...sel].map(byId).find(isLed);if(!o)return;c.setPointerCapture(e.pointerId);mark();const P=v=>{const r=c.getBoundingClientRect();return[(v.clientX-r.left)/r.width,(v.clientY-r.top)/r.height]},p=P(e),r=[...(o.crop||[0,0,1,1])],sz=Math.abs(p[0]-r[0]-r[2])<.09&&Math.abs(p[1]-r[1]-r[3])<.12,q=v=>+v.toFixed(3);
  const go=v=>{const n=P(v),dx=n[0]-p[0],dy=n[1]-p[1];o.crop=sz?[r[0],r[1],q(clamp(r[2]+dx,.03,1-r[0])),q(clamp(r[3]+dy,.03,1-r[1]))]:[q(clamp(r[0]+dx,0,1-r[2])),q(clamp(r[1]+dy,0,1-r[3])),r[2],r[3]];drawCrop()};
  const up=()=>{c.removeEventListener('pointermove',go);c.removeEventListener('pointerup',up);c.removeEventListener('pointercancel',up);changed()};c.addEventListener('pointermove',go);c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up)}
/* ========== lights follow the picture on the LED ==========
   The MixMotion frame is already in texture G.vt with mipmaps, so one small mip level is read back a frame later (no stall).
   From it: colours per area, main palette, movement (pan, tilt, zoom, turn) and a theme. Effects vrgb, vmove and vdim use these. */
const GX=16,GY=5,VX={w:0,h:0,Y:null,ty:0,g:new Float32Array(GX*GY*3),gl:new Float32Array(GX*GY),hue:new Float32Array(36),hs:new Float32Array(36),pal:[[1,.6,.2],[.2,.5,1]],n:0,
  lum:0,sat:0,warm:0,act:0,spread:0,cx:0,cy:0,m:{x:0,y:0,z:0,r:0,c:0},ph:{x:0,y:0,z:0,r:0,c:0},th:'',cand:'',ct:0,cuts:0,cutT:0,t:0,ok:0,px:null};
const TH={gelap:'Gelap misterius',mono:'Hitam putih',energi:'Energik',neon:'Neon warna-warni',hangat:'Hangat',sejuk:'Sejuk',alam:'Segar'};
/* a short stall of the picture must not throw the lamps back to another look: the last reading holds for 5 s */
const visLive=()=>now()-VX.t<5&&VX.ok>4;
const visOn=()=>!!(S.auto.vis&&visLive());
function visRead(w,h){if(!G)return;const t=now(),A=G.va||(G.va={fb:gl.createFramebuffer(),b:gl.createBuffer(),f:null,t:-9});
  if(A.f){const s=gl.clientWaitSync(A.f,0,0);if(s===gl.TIMEOUT_EXPIRED&&t-A.t<1)return;gl.deleteSync(A.f);A.f=null;if(s===gl.ALREADY_SIGNALED||s===gl.CONDITION_SATISFIED){const d=new Uint8Array(A.w*A.h*4);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,A.b);gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,d);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);visLook1(d,A.w,A.h,A.t)}}
  if(t-A.t<.03)return;let l=0;while((w>>l)>64||(h>>l)>64)l++;A.w=Math.max(1,w>>l);A.h=Math.max(1,h>>l);A.t=t;if(A.w<8||A.h<5)return;
  gl.bindFramebuffer(gl.FRAMEBUFFER,A.fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,G.vt,l);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE){gl.bindBuffer(gl.PIXEL_PACK_BUFFER,A.b);gl.bufferData(gl.PIXEL_PACK_BUFFER,A.w*A.h*4,gl.STREAM_READ);gl.readPixels(0,0,A.w,A.h,gl.RGBA,gl.UNSIGNED_BYTE,0);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);A.f=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush()}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
const vivid=c=>{const M=Math.max(...c);if(M<.004)return[...VX.pal[0]];const m=Math.min(...c)/M,k=1-m<.14?0:.85*m;return c.map(v=>clamp((v/M-k)/(1-k)))};
/* one small frame, first row is the top of the picture */
function visLook1(d,w,h,t){const dt=t-VX.t,fresh=dt>1||VX.w!==w||VX.h!==h;VX.t=t;VX.w=w;VX.h=h;VX.px=d;const E=T_=>fresh?1:1-Math.exp(-dt/T_),N=w*h,Y=new Float32Array(N);
  const S3=new Float32Array(GX*GY*3),SW=new Float32Array(GX*GY),SL=new Float32Array(GX*GY),SN=new Float32Array(GX*GY),H=new Float32Array(36);let L=0,sv=0,vv=0,wm=0,cx=0,cy=0;
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){const r=d[i*4]/255,g=d[i*4+1]/255,b=d[i*4+2]/255,M=Math.max(r,g,b),c=M-Math.min(r,g,b),l=Y[i]=.3*r+.59*g+.11*b,k=(y*GY/h|0)*GX+(x*GX/w|0),q=.02+c+M*.25;
    S3[k*3]+=r*q;S3[k*3+1]+=g*q;S3[k*3+2]+=b*q;SW[k]+=q;SL[k]+=M;SN[k]++;L+=M;vv+=M;sv+=c;cx+=(x/(w-1)*2-1)*M;cy+=(y/(h-1)*2-1)*M;
    if(c>.05){let u=M===r?((g-b)/c+6)%6:M===g?(b-r)/c+2:(r-g)/c+4;H[Math.min(35,u*6|0)]+=c;if(u<1.15||u>5.7)wm+=c}}
  const a1=E(.22),a2=E(.07);for(let k=0;k<GX*GY;k++){for(let z=0;z<3;z++)VX.g[k*3+z]=lerp(VX.g[k*3+z],S3[k*3+z]/(SW[k]||1),a1);VX.gl[k]=lerp(VX.gl[k],SL[k]/(SN[k]||1),a2)}
  const a3=E(.9);VX.lum=lerp(VX.lum,L/N,a3);VX.sat=lerp(VX.sat,vv>.5?sv/vv:0,a3);VX.warm=lerp(VX.warm,sv>.5?wm/sv:0,a3);VX.cx=lerp(VX.cx,vv>1?cx/vv:0,a3);VX.cy=lerp(VX.cy,vv>1?cy/vv:0,a3);
  /* colours: a fast and a slow hue histogram; when they part, the picture has changed to another scene */
  const s=H.reduce((a,b)=>a+b,0),wt=clamp(s/N*12),af=E(.35)*(.2+.8*wt),as=E(4);let df=0,sf=0;for(let i=0;i<36;i++){const v=s>0?H[i]/s:VX.hue[i];VX.hue[i]=lerp(VX.hue[i],v,af);VX.hs[i]=lerp(VX.hs[i],VX.hue[i],as);sf+=VX.hue[i]}
  let c1=0;for(let i=0;i<36;i++){c1+=VX.hue[i]-VX.hs[i];df+=Math.abs(c1)/36}if(fresh)VX.cutT=0;else if(df>.13)VX.cutT+=dt;else VX.cutT=0;if(VX.cutT>.5){VX.cutT=0;VX.cuts++;VX.hs.set(VX.hue)}
  visPal(E(.5));
  /* movement: least squares fit of shift, zoom and turn between two frames */
  const Bl=blur(Y,w,h);if(!fresh&&dt>.005&&VX.Y){const P_=VX.Y,o=[0,0,0,0];let t0=0,t1=0,ab=0;
    /* three rounds: move the old frame by what is known so far, then measure what is left */
    for(let n=0;n<4;n++){const A=Array.from({length:4},()=>new Float64Array(5));let rr=0,cn=0;
      for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x,X=(x-w/2)/w,Z=(y-h/2)/w,sx=x-(o[0]+o[2]*X-o[3]*Z)*w,sy=y-(o[1]+o[2]*Z+o[3]*X)*w;if(sx<0||sy<0||sx>w-1.01||sy>h-1.01)continue;const u=sx|0,v=sy|0,a=sx-u,b=sy-v,k=v*w+u,pv=(P_[k]*(1-a)+P_[k+1]*a)*(1-b)+(P_[k+w]*(1-a)+P_[k+w+1]*a)*b,it=Bl[i]-pv;rr+=it*it;cn++;if(!n)ab+=Math.abs(it);if(n===3)continue;
        const ix=(Bl[i+1]-Bl[i-1])*.5*w,iy=(Bl[i+w]-Bl[i-w])*.5*w,q=[ix,iy,ix*X+iy*Z,iy*X-ix*Z];for(let a=0;a<4;a++){for(let b=a;b<4;b++)A[a][b]+=q[a]*q[b];A[a][4]-=q[a]*it}}
      if(!n)t0=rr/(cn||1);if(n===3){t1=rr/(cn||1);break}
      const B=A.map((r,a)=>[...r].map((v,b)=>b<a?A[b][a]:v));for(let a=0;a<4;a++)B[a][a]+=N*.02;solve(B).forEach((v,a)=>o[a]=clamp(o[a]+v,-.4,.4))}
    const cf=t0>2e-6?clamp((1-t1/t0)*1.3):0,k=E(.45),act=clamp(ab/N/dt/1.1);VX.act=lerp(VX.act,act,E(.8));
    const lim=(v,m)=>clamp(v/dt*cf,-m,m);VX.m.x=lerp(VX.m.x,lim(o[0],1.2),k);VX.m.y=lerp(VX.m.y,lim(o[1],1.2),k);VX.m.z=lerp(VX.m.z,lim(o[2],3),k);VX.m.r=lerp(VX.m.r,lim(o[3],3),k);VX.m.c=lerp(VX.m.c,act*(1-cf),k)}
  VX.Y=Bl;VX.ok++;
  /* theme, only after it has held for a while */
  const c=VX.lum<.03?'gelap':VX.sat<.17?'mono':VX.act>(VX.th==='energi'?.42:.55)?'energi':VX.spread>(VX.th==='neon'?.42:.5)?'neon':VX.warm>.5?'hangat':visHue()==='g'?'alam':'sejuk';
  if(fresh)VX.ct=0;if(c!==VX.cand){VX.cand=c;VX.ct=0}else VX.ct+=Math.min(dt,.5);if(c!==VX.th&&(VX.ct>1.2||!VX.th&&VX.ct>.5))VX.th=c}
function blur(Y,w,h){let A=Y;for(let n=0;n<2;n++){const B=new Float32Array(A.length);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,l=x?i-1:i,r=x<w-1?i+1:i,u=y?-w:0,d=y<h-1?w:0;B[i]=(A[l+u]+A[i+u]+A[r+u]+A[l]+A[i]+A[r]+A[l+d]+A[i+d]+A[r+d])/9}A=B}return A}
function solve(M){for(let a=0;a<4;a++){let p=a;for(let r=a+1;r<4;r++)if(Math.abs(M[r][a])>Math.abs(M[p][a]))p=r;[M[a],M[p]]=[M[p],M[a]];if(Math.abs(M[a][a])<1e-12)return[0,0,0,0];for(let r=0;r<4;r++)if(r!==a){const f=M[r][a]/M[a][a];for(let c=a;c<5;c++)M[r][c]-=f*M[a][c]}}return M.map((r,a)=>r[4]/r[a])}
const visHue=()=>{let g=0,a=0;VX.hue.forEach((v,i)=>{a+=v;if(i>=9&&i<17)g+=v});return g>a*.5?'g':''};
/* the two or three strongest hues, each kept in its own slot so lamps do not swap colours */
function visPal(k){const H=VX.hue,sm=H.map((v,i)=>v+.7*(H[(i+1)%36]+H[(i+35)%36])),top=[];let tot=0;for(const v of H)tot+=v;
  if(VX.lum<.012)return;if(VX.sat<.12||tot<.02){VX.spread=0;const w=[[1,1,1],[.72,.86,1]];VX.pal=w.map((c,i)=>c.map((v,z)=>lerp(VX.pal[i]?.[z]??v,v,k)));return}
  const a=[...sm.keys()].sort((x,y)=>sm[y]-sm[x]),dd=(x,y)=>Math.min(Math.abs(x-y),36-Math.abs(x-y));for(const i of a){if(top.length>2||sm[i]<sm[a[0]]*.22)break;if(top.every(j=>dd(i,j)>=4))top.push(i)}
  let m=0;for(let i=0;i<36;i++)m+=dd(i,a[0])*H[i]/tot;VX.spread=clamp(m/9);
  const at=i=>{let x=0,w=0;for(let j=-1;j<2;j++){const v=H[(i+j+36)%36];x+=j*v;w+=v}return hsv(((i+.5+(w?x/w:0))/36+1)%1,clamp(.55+VX.sat*.6),1)},hu=c=>{const M=Math.max(...c),d=M-Math.min(...c)||1;return((M===c[0]?((c[1]-c[2])/d+6)%6:M===c[1]?(c[2]-c[0])/d+2:(c[0]-c[1])/d+4)*6)},nw=top.map(at);if(nw.length<2)nw.push(nw[0].map(v=>lerp(v,1,.5)));
  const old=VX.pal.slice(0,2),out=[],le=[...nw];for(let s=0;s<2;s++){if(!old[s]||!le.length)break;let b=0,bd=99;le.forEach((c,i)=>{const e=dd(hu(c),hu(old[s]))+i*1.5;if(e<bd){bd=e;b=i}});if(s===0&&bd>8)b=0;out[s]=le.splice(b,1)[0]}
  VX.pal=[...out,...le].slice(0,3).map((c,i)=>{const o=VX.pal[i];return o&&dd(hu(c),hu(o))<8?c.map((v,z)=>lerp(o[z],v,k)):c})}
/* picture under a point of the stage, as the audience sees it */
function visAt(x,y,O_){const u=clamp(.5+x/(S.stage.w||12),0,1)*GX-.5,v=(1-clamp(y/(S.stage.h||6),.05,.95))*GY-.5,x0=clamp(Math.floor(u),0,GX-1),y0=clamp(Math.floor(v),0,GY-1),x1=Math.min(GX-1,x0+1),y1=Math.min(GY-1,y0+1),a=clamp(u-x0),b=clamp(v-y0),K=[[y0*GX+x0,(1-a)*(1-b)],[y0*GX+x1,a*(1-b)],[y1*GX+x0,(1-a)*b],[y1*GX+x1,a*b]];let r=0,g=0,c=0,l=0;for(const[k,w]of K){r+=VX.g[k*3]*w;g+=VX.g[k*3+1]*w;c+=VX.g[k*3+2]*w;l+=VX.gl[k]*w}O_[0]=r;O_[1]=g;O_[2]=c;O_[3]=l;return O_}
const VT=[0,0,0,0];
function visPos(q,j){const f=q.f,L=T(f).len||0;return f.x+(j>=0&&q.np>1&&L?(j/(q.np-1)-.5)*L*Math.cos(f.ry*RAD):0)}
/* called from applyFx for one lamp or pixel */
function visFx(f,q,j,i,s,t){const F=q.f;
  if(f.k==='vdim'){visAt(visPos(q,j),F.y,VT);const m=1-s+s*clamp(.12+VT[3]*1.7);if(j<0)q.v.dim*=m;else q.px[j*4+3]*=m;return}
  if(f.k==='vrgb'){let c;if(f.vm)c=VX.pal[i%Math.min(2,VX.pal.length)];else{visAt(visPos(q,j),F.y,VT);c=VT[3]<.035?VX.pal[0]:vivid([VT[0],VT[1],VT[2]])}
    if(j>=0){for(let z=0;z<3;z++)q.px[j*4+z]=lerp(q.px[j*4+z],c[z],s);return}
    const A=attrs(F);if(!A.has('r')&&!A.has('c')&&A.has('cw')){const ty=T(F),n=nearCW(ty,c);if(!q.vc||n!==q.vn&&t-q.vt>1.2){q.vc=[...c];q.vn=n;q.vt=t}c=q.vc}
    const v=q.v;v.r=lerp(v.r,c[0],s);v.g=lerp(v.g,c[1],s);v.b=lerp(v.b,c[2],s);delete v.w;return}
  /* vmove: the aim point travels the way the picture does, as a wave across the rig */
  const v=q.v,p=VX.ph,W=VX.wt||(VX.wt={x:0,y:0,z:0,r:0,c:0,a:.4}),X=clamp(F.x/(S.stage.w/2||6),-1,1),A=3*W.a,dx=A*(W.x*Math.sin(p.x-X*1.6)+W.r*Math.cos(p.r+X)+W.z*X*Math.sin(p.z)*1.4+W.c*Math.sin(p.c+i*1.7))+VX.cx*2,dy=A*.7*(W.y*Math.sin(p.y+X)+W.r*Math.sin(p.r+X)+W.z*.4*Math.sin(p.z)+W.c*Math.sin(p.c*1.3+i*2.3))-VX.cy*1.2,d=headDir(F,v);
  if(Math.abs(d[1])>.93){v.pan=clamp(v.pan+dx*.035*s);v.tilt=clamp(v.tilt+dy*.05*s);return}
  const a=aim(F,[F.x+d[0]*8+dx,F.y+d[1]*8+dy,F.z+d[2]*8],v);v.pan=clamp(lerp(v.pan,a.pan,s));v.tilt=clamp(lerp(v.tilt,a.tilt,s))}
/* every engine step: turn measured speed into smooth phases slow enough for real heads (0.45 turns a second at most) */
function visTick(dt){if(!visLive())return;const m=VX.m,b=BT.bpm/60,W=VX.wt||(VX.wt={x:0,y:0,z:0,r:0,c:0,a:.4}),P_=VX.ph,go=(k,v,g)=>{const s=v<0?-1:1;P_[k]+=dt*TAU*s*Math.min(.45,b/32+Math.abs(v)*g)};
  go('x',m.x,.6);go('y',-m.y,.6);go('z',m.z,.22);go('r',-m.r,.22);go('c',1,.1+VX.act*.25);
  const r={x:Math.abs(m.x)*2+.05,y:Math.abs(m.y)*2+.02,z:Math.abs(m.z)*.8,r:Math.abs(m.r)*.8,c:m.c*.5+.02},n=Object.values(r).reduce((x,y)=>x+y,0),k=1-Math.exp(-dt/.8);for(const q in r)W[q]+=(r[q]/n-W[q])*k;W.a+=(clamp(.35+n*.6)-W.a)*k}
const visMove=()=>{const W=VX.wt,m=VX.m;if(!W)return'–';if(VX.act>=.03&&Math.abs(m.x)+Math.abs(m.y)+Math.abs(m.z)*.4+Math.abs(m.r)*.4+m.c<.03)return'Pelan';const k=['x','y','z','r','c'].sort((a,b)=>W[b]-W[a])[0];if(VX.act<.03)return'Hampir diam';return k==='x'?(m.x>0?'Ke kanan':'Ke kiri'):k==='y'?(m.y>0?'Ke bawah':'Ke atas'):k==='z'?(m.z>0?'Mendekat':'Menjauh'):k==='r'?(m.r>0?'Berputar searah jarum jam':'Berputar berlawanan jarum jam'):'Acak'};
const visHex=c=>'#'+c.map(v=>Math.round(clamp(v)*255).toString(16).padStart(2,'0')).join('');
/* what each theme does with the rig */
const TK_={gelap:{wash:.25,wf:'dsine',wb:8,spot:.7,z:[0,-1],sp:.6,zoom:.15,gobo:.8,chase:.1,bar:.35,bf:'dsine',bb:8,mv:.5,mk:'peight'},
 mono:{wash:.6,wf:'dchase',wb:4,spot:1,z:[2,4],sp:1.5,zoom:.12,gobo:.2,chase:.6,bar:1,bf:'dchase',bb:2,mv:.8,mk:'ptilt'},
 energi:{wash:.9,wf:'dchase',wb:2,spot:1,z:[4.5,3],sp:3,zoom:.1,gobo:.25,chase:.8,bar:1,bf:'dchase',bb:1,mv:1,mk:'pbally',bl:1,ls:1},
 neon:{wash:.9,wf:'dsaw',wb:4,spot:1,z:[3,4],sp:2.4,zoom:.2,gobo:.4,chase:.4,bar:1,bf:'dsaw',bb:2,mv:.85,mk:'pcirc',ls:.6},
 hangat:{wash:.85,wf:'dsine',wb:8,spot:.8,z:[0,2],sp:1.2,zoom:.6,gobo:.5,chase:0,bar:.8,bf:'dsine',bb:8,mv:.55,mk:'pcirc'},
 sejuk:{wash:.8,wf:'dsine',wb:8,spot:.9,z:[1,4],sp:2,zoom:.35,gobo:.6,chase:.15,bar:.9,bf:'dsine',bb:4,mv:.65,mk:'ppan'},
 alam:{wash:.8,wf:'dsine',wb:4,spot:.9,z:[3.5,3],sp:1.8,zoom:.45,gobo:.8,chase:.15,bar:.9,bf:'dsine',bb:4,mv:.65,mk:'pfan'}};
function themeLook(seed){const t=TK_[VX.th]||TK_.neon,r=k=>hash(seed*3.1+k),en=S.auto.fx,p=VX.pal.map(visHex),wash=roleIds(['wash']),spot=roleIds(['spot','beam']),bar=roleIds(['bar']),bl=roleIds(['blind']),ls=roleIds(['laser']),sb=roleIds(['strobe']);
  return look(({W,fx,c})=>{W(wash,(id,i)=>({dim:t.wash,...c(p[i%2]),...(mover(byId(id))?fanPos(wash,0,1.5,1)(id,i,wash.length):{})}));if(r(2)<.35+en*.6)fx(t.wf,wash,{beats:t.wb,mir:r(5)>.5?1:0,size:t.wf==='dsine'?.5:.85});
    W(spot,(id,i,n)=>{const g=T(byId(id)).gobos;return{dim:t.spot,...c(p[(i+1)%2]),gobo:r(8)<t.gobo&&g?g[r(9)*g.length|0].v:0,zoom:t.zoom,prism:VX.th==='energi'&&r(10)>.6?1:0,...fanPos(spot,t.z[0],t.sp+(r(11)-.5)*.8,t.z[1])(id,i,n)}});fx(t.mk,spot,{beats:16,size:.3+en*.3,mir:r(14)>.6?1:0});if(r(15)<t.chase*(.4+en))fx('dchase',spot,{beats:[2,4][r(16)*2|0],mir:r(12)>.5?1:0});
    W(bar,{dim:t.bar,...c(p[0])});fx('cwave',bar,{beats:4,c1:p[0],c2:p[1]});fx(t.bf,bar,{beats:t.bb,mir:r(20)>.5?1:0,size:t.bf==='dsine'?.5:.9});
    if(t.bl&&r(21)<en){W(bl,{dim:.7});fx('dbeat',bl,{beats:4,spread:0})}if(r(22)<(t.ls||0)*en)W(ls,{dim:1,...c(p[1]),gobo:r(23)*.5,grot:.5});
    if(S.auto.strobe&&t.bl&&r(24)<en*.4){W(sb,{dim:.8,r:1,g:1,b:1});fx('dstr',sb,{beats:.25,spread:0})}})}
/* autopilot look, with the parts the user wants to follow taken from the picture */
function visAuto(seed){const a=S.auto,l=a.vt?themeLook(seed):autoLook(seed),ids=Object.keys(l.v).map(Number),kd=k=>f=>EF[f.k][0]!==k,no=new Set(roleIds(['strobe','blind'])),add=(k,I,x)=>I.length&&l.fx.push({k,ids:I,beats:4,size:1,spread:1,...x});
  if(a.vc){l.fx=l.fx.filter(kd('rgb'));const C=ids.filter(i=>!no.has(i)&&colorable(byId(i))),big=C.filter(i=>['spot','beam','laser'].includes(T(byId(i)).role)),pal=a.vp===2?C:a.vp===1?[]:big;add('vrgb',C.filter(i=>!pal.includes(i)));add('vrgb',pal,{vm:1})}
  if(a.vm){l.fx=l.fx.filter(kd('pt'));add('vmove',ids.filter(i=>mover(byId(i))),{size:clamp(a.mv*(a.vt?.35+.65*(TK_[VX.th]?.mv||.8):1))})}
  if(a.vd)add('vdim',ids.filter(i=>!no.has(i)));return l}
/* monitor in the Autopilot card */
const visTxt=()=>!S.auto.vis?'':visLive()?(S.auto.vis&&R.auto?'Lampu mengikuti visual. ':'Visual terbaca. Nyalakan Autopilot agar lampu mengikuti. ')+(TH[VX.th]?'Tema: '+TH[VX.th]+'. ':'')+'Gerak: '+visMove().toLowerCase()+'.':ledLive()?'Membaca visual…':'Belum ada gambar dari MixMotion. Buka lewat tombol Buka MixMotion di bawah. Sampai saat itu autopilot memakai palet sendiri.';
function visUi(){const e=$('vxS');if(!e)return;const s=visTxt();if(e.textContent!==s)e.textContent=s;const c=$('vxC');if(!c)return;const on=visLive();c.style.display=on?'block':'none';if(!on)return;const x=c.getContext('2d'),W=c.width,H=c.height;x.clearRect(0,0,W,H);
  const cw=W/GX,ch=(H-26)/GY;for(let i=0;i<GX*GY;i++){x.fillStyle=visHex([VX.g[i*3],VX.g[i*3+1],VX.g[i*3+2]]);x.fillRect((i%GX)*cw,(i/GX|0)*ch,cw+.6,ch+.6)}
  VX.pal.forEach((p,i,A)=>{x.fillStyle=visHex(p);x.fillRect(i*W/A.length+(i?2:0),H-20,W/A.length-(i?2:0),20)});
  const m=VX.m,cx=W/2,cy=(H-26)/2,ax=clamp(m.x*220,-W*.4,W*.4),ay=clamp(m.y*220,-cy*.8,cy*.8),l=Math.hypot(ax,ay);for(const[st,lw]of[['#000c',7],['#fff',3]]){x.strokeStyle=st;x.lineWidth=lw;x.lineCap='round';x.beginPath();if(l>6){const a=Math.atan2(ay,ax);x.moveTo(cx-ax/2,cy-ay/2);x.lineTo(cx+ax/2,cy+ay/2);for(const s of[-1,1]){x.moveTo(cx+ax/2,cy+ay/2);x.lineTo(cx+ax/2-Math.cos(a+s*.6)*9,cy+ay/2-Math.sin(a+s*.6)*9)}}else x.arc(cx,cy,4,0,TAU);x.stroke()}}
setInterval(visUi,120);
/* ========== venue: stage size and shape, the room around it, audience areas ==========
   The stage deck is y = 0 and its middle is the origin, so cues and positions never move when the venue changes.
   Outside the deck the floor lies stage.sh lower. */
const VK={klub:['Klub','14 × 20 m',14,20,4.5,0,1,'stand'],aula:['Ballroom','26 × 36 m',26,36,7,0,2,'table'],audi:['Auditorium','28 × 40 m',28,40,10,0,2,'seat'],arena:['Arena','60 × 84 m',60,84,20,0,10,'arena'],luar:['Lapangan','60 × 80 m',60,80,14,1,8,'stand']};
const AU={stand:'Berdiri',seat:'Kursi berbaris',table:'Meja bundar',empty:'Kosong, tandai saja'};
V.fitC=LS.get('fitc',0);
const onDeck=(x,z,m=0)=>{const s=S.stage;return Math.abs(x)<=s.w/2+m&&Math.abs(z)<=s.d/2+m||s.tl>0&&Math.abs(x)<=s.tw/2+m&&z>0&&z<=s.d/2+s.tl+m};
const gy=(x,z)=>onDeck(x,z)?0:-(S.stage.sh||0);
const isA=o=>o.k==='aud';
/* change the stage; whatever stands on a floor keeps standing on the floor below it */
function reStage(fn){const r=items().filter(o=>!(isF(o)&&o.hang)).map(o=>[o,o.y-gy(o.x,o.z)]).filter(q=>Math.abs(q[1])<.16);fn();for(const[o,d]of r)o.y=r3(gy(o.x,o.z)+d);const s=S.stage,v=S.venue;v.x0=Math.min(v.x0,-s.w/2);v.x1=Math.max(v.x1,s.w/2);v.z0=Math.min(v.z0,-s.d/2);v.z1=Math.max(v.z1,s.d/2+s.tl)}
const SL={w:[2,100],d:[2,100],h:[2,60],sh:[0,6],tw:[1,40],tl:[0,60]};
function setStage(k,v,A){const s=S.stage,old=s[k];v=clamp(+v||0,...SL[k]);if(v===old)return;reStage(()=>{s[k]=v;if(k==='tl'&&v&&!s.tw)s.tw=3;if(!V.fitC||!'wdh'.includes(k))return;const q=v/old,c={w:'x',d:'z',h:'y'}[k];
  for(const o of items()){if(o.lk||o.k==='aud'||Math.abs(o.x)>(k==='w'?old:s.w)/2+2.5||Math.abs(o.z)>(k==='d'?old:s.d)/2+2.5)continue;if(k!=='h')o[c]=r3(o[c]*q);else if(o.y>old*.35)o.y=r3(o.y*q);if(isF(o))continue;if(o.k==='tower'&&k==='h')o.h=r3(o.h*q);if(o.k==='truss'&&k!=='h'&&Math.abs((k==='w'?Math.cos:Math.sin)((o.ry||0)*RAD))>.7)o.w=r3(o.w*q)}})}
function setVenue(k,v){const n=S.venue,s=S.stage;v=+v||0;const mx=Math.max(s.w/2,1),bk=s.d/2;
  if(k==='w'){const c=(n.x0+n.x1)/2,h=clamp(v,4,200)/2;n.x0=Math.min(-mx,c-h);n.x1=Math.max(mx,c+h)}else if(k==='d')n.z1=Math.max(bk+s.tl,n.z0+clamp(v,4,200));else if(k==='h')n.h=clamp(v,2,60);
  else if(k==='bk'){const d=-bk-clamp(v,0,100)-n.z0;n.z0+=d;n.z1=Math.max(bk+s.tl,n.z1+d)}else if(k==='cx'){const w=n.x1-n.x0;v=clamp(v,mx-w/2,w/2-mx);n.x0=v-w/2;n.x1=v+w/2}else n[k]=v;for(const q of['x0','x1','z0','z1'])n[q]=r3(n[q])}
function venuePreset(k){const[,,w,d,h,out,bk,au]=VK[k];mut(()=>{const s=S.stage,W=Math.max(w,s.w+3),z0=-s.d/2-bk;Object.assign(S.venue,{on:1,out,h:Math.max(h,s.h+.5),x0:-W/2,x1:W/2,z0,z1:Math.max(z0+d,s.d/2+s.tl+8)});autoAud(au)});fit(1);toast('Venue '+VK[k][0]+' siap. Ukurannya bisa diubah di Area.')}
/* fill the room in front of the stage */
function autoAud(st){const v=S.venue,s=S.stage;v.on=1;const z=r3(s.d/2+2),D=v.z1-z,W=v.x1-v.x0,m=Math.min(1,W*.05);if(D<2){toast('Ruang di depan panggung kurang dari 2 m. Tambah panjang venue dulu.');return}
  S.obj=S.obj.filter(o=>!isA(o));const cx=(v.x0+v.x1)/2,add=o=>addObj('aud',o),sd=st==='arena'?Math.min(9,W*.18,D*.3):0;if(sd>=3){const L=D-sd-1;add({n:'Area festival',au:'stand',x:cx,z:z+(L-1)/2,w:W-2*sd-3,d:L-1});add({n:'Tribun belakang',au:'seat',rk:.35,x:cx,z:v.z1-sd/2-.3,w:W-2*sd,d:sd});for(const q of[-1,1])add({n:q<0?'Tribun kiri':'Tribun kanan',au:'seat',rk:.35,x:q<0?v.x0+sd/2+.3:v.x1-sd/2-.3,z:z+L/2-.5,w:L-1,d:sd,ry:q*90})}
  else add({au:st==='arena'?'stand':st,x:cx,z:z+(D-m)/2,w:W-2*m,d:D-m});for(const o of S.obj)if(isA(o)){for(const k of['x','z','w','d'])o[k]=r3(o[k]);o.y=-(s.sh||0)}}
/* places in one area, in its own coordinates; none on the deck, its runway or outside the room */
const audC=new WeakMap();
function places(o){const s=S.stage,v=S.venue,key=[o.x,o.z,o.ry,o.w,o.d,o.au,o.dn,o.rk,s.w,s.d,s.tl,s.tw,v.on&&[v.x0,v.x1,v.z0,v.z1]].join();let c=audC.get(o);if(c&&c.key===key)return c;const m=m3(o.ry||0,0),P_=[],au=o.au||'stand',ok=(x,z,r)=>{const X=o.x+m[0]*x+m[6]*z,Z=o.z+m[2]*x+m[8]*z;return!onDeck(X,Z,r)&&(!v.on||X>v.x0+.2&&X<v.x1-.2&&Z>v.z0+.2&&Z<v.z1-.2)};
  if(au==='stand'){const g=1/Math.sqrt(o.dn||1.5),nx=Math.max(1,Math.floor(o.w/g)),nz=Math.max(1,Math.floor(o.d/g));for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const k=j*nx+i,x=((i+.5)/nx-.5)*o.w+(hash(k)-.5)*g*.5,z=((j+.5)/nz-.5)*o.d+(hash(k+.37)-.5)*g*.5;if(ok(x,z,.35))P_.push([x,z,0,k])}}
  else if(au==='seat'){const rw=.9,cw=.55,ai=1.3,nb=Math.max(1,Math.round(o.w/(14*cw+ai))),bw=(o.w-(nb-1)*ai)/nb,nx=Math.max(1,Math.floor(bw/cw)),nz=Math.max(1,Math.floor(o.d/rw));for(let j=0;j<nz;j++)for(let b=0;b<nb;b++)for(let i=0;i<nx;i++){const x=-o.w/2+b*(bw+ai)+bw/2+(i-(nx-1)/2)*cw,z=-o.d/2+(j+.5)*rw;if(ok(x,z,.3))P_.push([x,z,j*(o.rk||0),j*997+b*131+i])}}
  else if(au==='table'){const g=3.3,nx=Math.max(1,Math.floor(o.w/g)),nz=Math.max(1,Math.floor(o.d/g));for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=((i+.5)/nx-.5)*o.w,z=((j+.5)/nz-.5)*o.d;if(ok(x,z,1.5))P_.push([x,z,0,j*nx+i])}}
  c={key,P:P_,n:P_.length*(au==='table'?10:1),au,rows:au==='seat'?Math.max(1,Math.floor(o.d/.9)):0};audC.set(o,c);return c}
const audN=o=>places(o).n,audAll=()=>S.obj.filter(o=>isA(o)&&!o.hd).reduce((s,o)=>s+audN(o),0),nf=n=>n.toLocaleString('id-ID');
const audH=o=>.1+(o.au==='seat'?(o.rk||0)*(Math.max(1,Math.floor(o.d/.9))-1):0);
const CL=[[.1,.1,.13],[.16,.05,.05],[.05,.08,.18],[.2,.19,.18],[.08,.13,.08],[.24,.16,.06],[.05,.05,.05],[.16,.08,.18]],SK=[[.5,.35,.26],[.36,.24,.17],[.62,.46,.36]];
/* crowd geometry, rebuilt only when something about it changes */
let CR={key:'',B:[],Y:[]};
function crowd(){const A=S.obj.filter(o=>isA(o)&&!o.hd);if(!A.length)return null;const key=A.map(o=>places(o).key+o.y+o.fl+o.c).join('|');if(CR.key===key)return CR;const B=[],Y=[],tot=A.reduce((s,o)=>s+places(o).P.length*(o.au==='table'?10:1),0),skip=Math.max(1,tot/3200);
  for(const o of A){const m=m3(o.ry||0,0),p=[o.x,o.y,o.z],c=places(o),hl=o.c?hex2(o.c).map(v=>v*v*.8+.01):null,bx=(v,s,q)=>part(B,m,at(p,m,v),s,q),cy=(v,s,q)=>part(Y,m,at(p,m,v),s,q),full=o.fl!==0;bx([0,.012,0],[o.w,.02,o.d],hl||[.1,.085,.07]);
    const man=(x,y,z,k,sit)=>{const h=sit?.62:.9+hash(k*1.7)*.2,q=CL[hash(k*3.1)*CL.length|0],b=sit?.42:0;bx([x,y+b+(sit?.3:h*.78),z],[.42,sit?.62:h*1.5,.25],q);cy([x,y+(sit?1.18:h*1.66),z],[.2,.25,.21],SK[hash(k*5.3)*3|0])};
    if(c.au==='seat'&&o.rk)for(let j=1;j<c.rows;j++)bx([0,j*o.rk/2,-o.d/2+(j+.5)*.9],[o.w,j*o.rk,.9],hl||[.13,.125,.12]);
    let a=0;for(const[x,z,y,k]of c.P){a+=1;if(a<skip&&c.au!=='table')continue;a-=skip;
      if(c.au==='stand'){if(full)man(x,0,z,k)}else if(c.au==='seat'){bx([x,y+.43,z],[.46,.05,.44],[.2,.03,.035]);bx([x,y+.68,z+.21],[.46,.5,.05],[.2,.03,.035]);if(full&&hash(k*2.3)<.92)man(x,y,z,k,1)}
      else{cy([x,.74,z],[1.8,.05,1.8],[.5,.48,.45]);cy([x,.36,z],[1.5,.72,1.5],[.36,.34,.32]);for(let i=0;i<10;i++){const t=i/10*TAU,X=x+Math.sin(t)*1.22,Z=z+Math.cos(t)*1.22;cy([X,.44,Z],[.4,.05,.4],[.3,.24,.12]);if(full&&hash(k*10+i)<.9)man(X,0,Z,k*10+i,1)}}}}
  return CR={key,B:new Float32Array(B),Y:new Float32Array(Y)}}
/* floor, deck, runway, walls; walls between the camera and the room stay open */
function drawVenue(B){const s=S.stage,v=S.venue,g=-(s.sh||0),t=Math.max(.08,s.sh||0),C=V.cam;if(v.on){const W=v.x1-v.x0,D=v.z1-v.z0,cx=(v.x0+v.x1)/2,cz=(v.z0+v.z1)/2;part(B,I3,[cx,g-.12,cz],[v.out?260:W+3,.1,v.out?260:D+3],v.out?[.05,.065,.04]:[.03,.03,.03],-2);part(B,I3,[cx,g-.06,cz],[W,.1,D],v.out?[.1,.11,.075]:[.17,.155,.145],-2);
    if(V.mode==='3d'&&!v.out){const e=C.e,c=[.13,.122,.115],H=v.h-g,y=g+H/2;if(e[0]>v.x0)part(B,I3,[v.x0-.1,y,cz],[.2,H,D],c);if(e[0]<v.x1)part(B,I3,[v.x1+.1,y,cz],[.2,H,D],c);if(e[2]>v.z0)part(B,I3,[cx,y,v.z0-.1],[W,H,.2],c);if(e[2]<v.z1)part(B,I3,[cx,y,v.z1+.1],[W,H,.2],c);if(e[1]<v.h&&e[0]>v.x0&&e[0]<v.x1&&e[2]>v.z0&&e[2]<v.z1)part(B,I3,[cx,v.h+.1,cz],[W,.2,D],[.05,.048,.046])}}
  else part(B,I3,[0,g-.06,0],[120,.1,120],[.17,.155,.145],-2);
  const dk=(x,z,w,d)=>{part(B,I3,[x,-t/2,z],[w,t,d],[.27,.25,.235],-2);if(s.sh>.1)part(B,I3,[x,-t/2-.03,z],[w+.03,t-.06,d+.03],[.045,.042,.04])};dk(0,0,s.w,s.d);if(s.tl>0)dk(0,s.d/2+s.tl/2,s.tw,s.tl)}
const beamMax=()=>S.venue.on?clamp(Math.hypot(S.venue.x1-S.venue.x0,S.venue.z1-S.venue.z0)*.8,24,90):24;

/* ---- outlines and mouse handles, shown on the Area tab ---- */
const areaOn=()=>mode==='layout'&&lTab==='area';
function areaH(){const s=S.stage,v=S.venue,g=-(s.sh||0),H=[],F=V.mode,D3=F==='3d',a=(i,p,set,o={})=>{if(D3||PL[F].a.includes(i))H.push({i,p,set,...o})},fy=F==='front'||F==='side';
  a(0,[s.w/2,0,0],x=>setStage('w',x*2),{t:'Lebar panggung'});a(0,[-s.w/2,0,0],x=>setStage('w',-x*2),{t:'Lebar panggung'});a(2,[0,0,-s.d/2],z=>setStage('d',-z*2),{t:'Dalam panggung'});a(2,[s.tl?Math.min(s.w/2-.3,s.tw/2+1):0,0,s.d/2],z=>setStage('d',z*2),{t:'Dalam panggung'});if(fy||D3)a(1,[D3?-s.w/2:0,s.h,0],y=>setStage('h',y),{t:'Tinggi rigging'});
  a(2,[0,0,s.d/2+s.tl+(s.tl?0:1)],z=>setStage('tl',Math.max(0,z-s.d/2-(DR&&DR.tl0?0:1))),{t:s.tl?'Panjang catwalk':'Tarik untuk membuat catwalk',tl:1});if(s.tl){a(0,[s.tw/2,0,s.d/2+s.tl/2],x=>setStage('tw',x*2),{t:'Lebar catwalk'});a(0,[-s.tw/2,0,s.d/2+s.tl/2],x=>setStage('tw',-x*2),{t:'Lebar catwalk'})}
  if(v.on){const cx=(v.x0+v.x1)/2,cz=(v.z0+v.z1)/2,E=(k,lo,hi)=>q=>{v[k]=r3(clamp(q,lo,hi))};a(0,[v.x0,g,cz],E('x0',-150,-s.w/2),{v:1,t:'Lebar venue'});a(0,[v.x1,g,cz],E('x1',s.w/2,150),{v:1,t:'Lebar venue'});a(2,[cx,g,v.z0],E('z0',-150,-s.d/2),{v:1,t:'Panjang venue'});a(2,[cx,g,v.z1],E('z1',s.d/2+s.tl,150),{v:1,t:'Panjang venue'});if(fy||D3)a(1,[D3?v.x0:cx,v.h,D3?v.z0:cz],y=>{v.h=clamp(y,2,60)},{v:1,t:'Tinggi venue'})}
  for(const h of H)h.q=proj(h.p);return H.filter(h=>h.q)}
function areaHit(x,y){if(!areaOn())return null;let b=null,bd=12;for(const h of areaH()){const d=Math.hypot(h.q[0]-x,h.q[1]-y);if(d<bd){bd=d;b=h}}return b}
const areaVal=(x,y,h)=>{if(V.mode==='3d'){const t=axisT(x,y,h.p,AX[h.i]);return t===null?null:h.p[h.i]+t}return planePt(x,y,h.p)[h.i]};
function areaStart(h,x,y){return{ar:h,ix:areaH().findIndex(q=>q.t===h.t&&q.i===h.i&&Math.sign(q.p[q.i])===Math.sign(h.p[h.i])),v0:areaVal(x,y,h),b:h.p[h.i],tl0:S.stage.tl>0,x0:x,y0:y}}
function areaMove(e,x,y){const D=DR,v=areaVal(x,y,D.ar);if(v===null||D.v0===null)return;let q=D.b+v-D.v0;if(V.snap&&!e.altKey)q=Math.round(q/V.grid)*V.grid;S=JSON.parse(D.s0);const h=areaH().find((_,i)=>i===D.ix);if(h)h.set(q);const s=S.stage,n=S.venue,m=h.t;D.tip=m+': '+(/Lebar p/.test(m)?fmtM(s.w):/Dalam/.test(m)?fmtM(s.d):/rigging/.test(m)?fmtM(s.h):/Lebar c/.test(m)?fmtM(s.tw):/atwalk/.test(m)?fmtM(s.tl):/Lebar v/.test(m)?fmtM(n.x1-n.x0):/Panjang v/.test(m)?fmtM(n.z1-n.z0):fmtM(n.h))+' m';areaLive()}
const areaF=()=>{const s=S.stage,v=S.venue;return{st:{w:s.w,d:s.d,h:s.h,sh:s.sh,tw:s.tw,tl:s.tl},vn:{w:v.x1-v.x0,d:v.z1-v.z0,h:v.h,bk:-s.d/2-v.z0,cx:(v.x0+v.x1)/2}}};
function areaLive(){const F=areaF();for(const g in F)for(const k in F[g]){const e=$('L').querySelector(`[data-${g}="${k}"]`);if(e&&e!==document.activeElement)e.value=r2(F[g][k])}const e=$('arS');if(e)e.textContent=areaTxt()}
const areaTxt=()=>{const s=S.stage,v=S.venue;return`Panggung ${nf(Math.round(s.w*s.d+s.tl*s.tw))} m²`+(v.on?`, venue ${nf(Math.round((v.x1-v.x0)*(v.z1-v.z0)))} m²`:'')+`. Kapasitas penonton ${nf(audAll())} orang.`};
function line3(P_,c,d,lw=1){o2.strokeStyle=c;o2.lineWidth=lw;o2.setLineDash(d);o2.beginPath();let on=0;for(const p of P_){const q=proj(p);if(!q){on=0;continue}on?o2.lineTo(q[0],q[1]):o2.moveTo(q[0],q[1]);on=1}o2.stroke();o2.setLineDash([])}
function venueDraw(){const s=S.stage,v=S.venue,g=-(s.sh||0),F=V.mode,A=areaOn(),T_='600 12px "Barlow Semi Condensed",sans-serif';
  if(F!=='3d'||A){const top=F==='top'||F==='3d',w=s.w/2,d=s.d/2,R_=(x0,x1,z0,z1,y,Y)=>top?[[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1],[x0,y,z0]]:F==='front'?[[x0,y,0],[x1,y,0],[x1,Y,0],[x0,Y,0],[x0,y,0]]:[[0,y,z0],[0,y,z1],[0,Y,z1],[0,Y,z0],[0,y,z0]];
    if(v.on)line3(R_(v.x0,v.x1,v.z0,v.z1,g,v.h),A?'#6fc3ff':'#6fc3ff70',[],A?2:1);if(top)line3(s.tl>0?[[-w,0,-d],[w,0,-d],[w,0,d],[s.tw/2,0,d],[s.tw/2,0,d+s.tl],[-s.tw/2,0,d+s.tl],[-s.tw/2,0,d],[-w,0,d],[-w,0,-d]]:R_(-w,w,-d,d,0,s.h),A?'#ffa800':'#ffa80066',A?[]:[5,5],A?2:1);else line3(R_(-w,w,-d,d+(F==='side'?0:0),0,s.h),A?'#ffa800':'#ffa80066',A?[]:[5,5],A?2:1);
    if(F!=='3d'){const b=proj(F==='top'?[0,0,d+s.tl]:[0,0,0]);o2.font=T_;o2.fillStyle='#d9a45a';o2.fillText('Panggung '+fmtM(F==='side'?s.d:s.w)+(F==='top'?' × '+fmtM(s.d):'')+' m',b[0],b[1]+(A&&!s.tl?32:16))}
    if(F==='top')for(const o of S.obj)if(isA(o)&&!o.hd){const m=om(o),P_=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([a,b])=>at([o.x,o.y,o.z],m,[a*o.w/2,0,b*o.d/2]));line3(P_,'#7ddc8a',[],1.5);const q=proj([o.x,o.y,o.z]),t=nameOf(o)+' · '+(o.au==='empty'?fmtM(o.w)+' × '+fmtM(o.d)+' m':nf(audN(o))+' orang');o2.font=T_;const W=o2.measureText(t).width+10;o2.fillStyle='#0b0a09cc';o2.fillRect(q[0]-W/2,q[1]-13,W,18);o2.fillStyle='#a5f0b0';o2.fillText(t,q[0],q[1])}}
  if(!A)return;for(const h of areaH()){const on=DR&&DR.ar&&DR.ar.t===h.t,q=h.q;o2.fillStyle=h.v?'#6fc3ff':'#ffa800';o2.strokeStyle='#120c04';o2.lineWidth=2;o2.beginPath();o2.arc(q[0],q[1],on?9:7,0,TAU);o2.fill();o2.stroke();if(h.tl&&!S.stage.tl){o2.fillStyle='#120c04';o2.fillText('+',q[0],q[1]+4)}}
  if(DR&&DR.ar&&DR.tip&&ptr){const w=o2.measureText(DR.tip).width+14,x=clamp(ptr[0]+w/2+14,w/2,V.w-w/2),y=clamp(ptr[1]-24,14,V.h-8);o2.fillStyle='#f4efe8';o2.fillRect(x-w/2,y-13,w,20);o2.fillStyle='#1a1207';o2.fillText(DR.tip,x,y+2)}}

/* ---- Area tab ---- */
function uiArea(L){const F=areaF(),v=S.venue,num=(g,k,l,st=.5,mn=0)=>`<label class="f"><span>${l}</span><input type="number" data-${g}="${k}" min="${mn}" max="200" step="${st}" value="${r2(F[g][k])}"></label>`,A=S.obj.filter(isA);
  keepScroll(L,`${lTabs()}<div class="bd"><p class="note" id="arS" style="margin-top:0">${areaTxt()}</p><p class="note">Semua angka dalam meter. Titik oranye dan biru di gambar bisa ditarik.</p>
   <h3>Panggung</h3><div class="g2">${num('st','w','Lebar',.5,2)}${num('st','d','Dalam',.5,2)}${num('st','h','Tinggi rigging',.5,2)}${num('st','sh','Tinggi lantai',.1)}${num('st','tl','Panjang catwalk',.5)}${num('st','tw','Lebar catwalk',.5,1)}</div><label class="row" style="margin-top:7px"><span>Truss dan lampu ikut menyesuaikan</span><input type="checkbox" class="fx" id="arF"${V.fitC?' checked':''}></label>
   <h3>Venue</h3><div class="wrap">${Object.entries(VK).map(([k,q])=>`<button data-vk="${k}" title="${q[1]}">${q[0]}</button>`).join('')}</div><label class="row" style="margin-top:7px"><span>Tampilkan venue</span><input type="checkbox" class="fx" data-vn="on"${v.on?' checked':''}></label>${v.on?`<label class="f"><span>Jenis</span><select data-vn="out"><option value="0">Dalam ruangan, berdinding</option><option value="1"${v.out?' selected':''}>Luar ruangan, terbuka</option></select></label><div class="g3" style="margin-top:5px">${num('vn','w','Lebar',.5,4)}${num('vn','d','Panjang',.5,4)}${num('vn','h','Tinggi',.5,2)}</div><div class="g2" style="margin-top:5px">${num('vn','bk','Ruang di belakang panggung')}${num('vn','cx','Geser kiri/kanan',.5,-100)}</div>`:''}
   <h3>Area penonton</h3><p class="note" style="margin-top:0">Isi otomatis mengganti area penonton yang ada.</p><div class="g2 al">${[['stand','Berdiri'],['seat','Kursi'],['table','Meja bundar'],['arena','Arena, tribun']].map(([k,n])=>`<button data-aa="${k}">${n}</button>`).join('')}</div><button id="arA" style="width:100%;margin:7px 0">+ Tambah area</button>
   ${A.map(o=>`<div class="ol${sel.has(o.id)?' on':''}${o.hd?' hd':''}" data-oi="${o.id}" tabindex="0" role="button"><b>${esc(nameOf(o))}</b><small>${o.au==='empty'?'–':nf(audN(o))+' orang'}</small></div>`).join('')}
   <button id="lPlan" style="width:100%;margin-top:10px">Unduh denah (PNG)</button></div>`)}
const uiAud=(A,o)=>`<h3>Penonton</h3><p class="note" style="margin-top:0">${nf(A.reduce((s,q)=>s+audN(q),0))} orang, ${nf(Math.round(A.reduce((s,q)=>s+q.w*q.d,0)))} m². Tempat di atas panggung atau di luar venue tidak dihitung.</p><label class="f"><span>Jenis</span><select data-aud="au">${Object.entries(AU).map(([k,n])=>`<option value="${k}"${(o.au||'stand')===k?' selected':''}>${n}</option>`).join('')}</select></label><div class="g2" style="margin-top:5px">${(o.au||'stand')==='stand'?`<label class="f"><span>Orang per m²</span><input type="number" data-aud="dn" min=".2" max="4" step=".1" value="${o.dn||1.5}"></label>`:''}${o.au==='seat'?`<label class="f"><span>Naik per baris (m)</span><input type="number" data-aud="rk" min="0" max="1" step=".05" value="${o.rk||0}"></label>`:''}</div>${o.au==='empty'?'':`<label class="row" style="margin-top:7px"><span>Tampilkan orang</span><input type="checkbox" class="fx" data-aud="fl"${o.fl===0?'':' checked'}></label>`}`;
/* ========== layout templates ========== */
const row=(n,w,fn)=>{for(let i=0;i<n;i++)fn(n>1?i/(n-1)*w-w/2:0,i,n>1?i/(n-1)*2-1:0)};
const TPL={
 konser:['Konser','Panggung 14 × 9 m, tiga truss, 56 lampu, LED screen',()=>{const s=S.stage;Object.assign(s,{w:14,d:9,h:7});const y=6.6,b=y-.15;for(const z of[-3.6,-.6,3.6])addObj('truss',{x:0,y,z,w:14});for(const x of[-7,7])for(const z of[-3.6,3.6])addObj('tower',{x,y:0,z,h:6.5});addObj('screen',{x:0,y:1.3,z:-4.2,w:7,h:3.9});addObj('riser',{x:0,z:-2.4,w:4,d:2,h:.6});addObj('person',{x:0,z:1.6});addObj('person',{x:-3,z:.6});addObj('person',{x:3,z:.6});addObj('person',{x:0,y:.6,z:-2.4});for(const x of[-8.4,8.4])addObj('speaker',{x,z:4,w:1,h:3,d:.9});
   row(8,12.6,(x)=>addFx('beam',{x,y:b,z:-3.6}));row(6,11.2,x=>addFx('spot',{x,y:b,z:-.6,dz:.6}));row(6,12.6,x=>addFx('wash',{x,y:b,z:-.95,dz:.7}));row(8,10.5,(x)=>addFx('parw',{x,y:b,z:3.6,rx:38}));row(4,8,x=>addFx('ledp',{x,y:b,z:3.9,rx:36}));row(6,11,x=>addFx('mbar',{x,y:.1,z:-3.9,hang:0}));row(4,12,x=>addFx('bl2',{x,y:b,z:-3.3,rx:-62}));row(4,9,x=>addFx('strrgb',{x,y:b,z:-3.9,rx:-50}));row(6,12,x=>addFx('bar8',{x,y:.05,z:4.2,hang:0,rx:-20}));for(const x of[-5.8,5.8])addFx('haze',{x,y:0,z:-3.4,hang:0});for(const x of[-6.2,6.2])addFx('co2',{x,y:0,z:4,hang:0});Object.assign(S.venue,{on:1,out:1,x0:-20,x1:20,z0:-9,z1:29,h:12});autoAud('stand')}],
 klub:['Klub / DJ','Ruang 10 × 10 m, booth DJ, beam, laser, pixel bar',()=>{Object.assign(S.stage,{w:10,d:10,h:4.6});const y=4.4,b=4.25;addObj('truss',{x:0,y,z:-3.4,w:8});for(const x of[-3,3])addObj('truss',{x,y,z:.6,w:7.4,ry:90});addObj('booth',{x:0,z:-3.3,w:3});addObj('person',{x:0,z:-4.1});addObj('screen',{x:0,y:1.5,z:-4.8,w:6,h:2.4});for(const x of[-4.4,4.4])addObj('speaker',{x,z:-3.6,h:2.2,w:.9,d:.8});for(const[x,z]of[[-1.5,1.5],[.4,2.4],[1.7,1],[-.6,3.4],[2.2,3]])addObj('person',{x,z});
   row(6,7,x=>addFx('mini',{x,y:b,z:-3.4}));for(const x of[-3,3])row(3,6,z=>addFx('beam',{x,y:b,z:z+.6}));for(const x of[-3,3])row(3,4,z=>addFx('parw',{x,y:b,z:z+.6,ry:x<0?90:-90,rx:28}));row(6,6.4,x=>addFx('tube',{x,y:2.9,z:-4.6,hang:0,ry:0}));row(4,7,x=>addFx('bar8',{x,y:.05,z:-2.5,hang:0,rx:16}));addFx('laser',{x:0,y:b,z:-3.7,rx:-52});row(2,5,x=>addFx('bl2',{x,y:b,z:-3.2,rx:-58}));addFx('strrgb',{x:0,y:b,z:.6});addFx('fogm',{x:-4.2,y:0,z:-2.2,hang:0});addFx('haze',{x:4.2,y:0,z:-2.2,hang:0})}],
 gereja:['Gereja / ibadah','Mimbar, musik, dan jemaat, cahaya depan yang hangat',()=>{Object.assign(S.stage,{w:12,d:12,h:5.5});const y=5.2,b=5.05;addObj('truss',{x:0,y,z:-3.8,w:11});addObj('truss',{x:0,y,z:2.4,w:11});addObj('riser',{x:0,z:-3.4,w:11,d:4.4,h:.5});addObj('screen',{x:-3.7,y:2,z:-5.6,w:3.2,h:1.8});addObj('screen',{x:3.7,y:2,z:-5.6,w:3.2,h:1.8});addObj('table',{x:0,y:.5,z:-1.9,w:.7,d:.5,h:1.1});addObj('person',{x:0,y:.5,z:-2.4});for(const x of[-3.4,-2,3])addObj('person',{x,y:.5,z:-3.4});for(let r=0;r<4;r++)for(const x of[-2.8,2.8])addObj('pew',{x,z:1.6+r*1.2,w:4.4});for(const x of[-5.4,5.4])addObj('speaker',{x,z:-1,h:2});
   row(8,10,x=>addFx('ledp',{x,y:b,z:2.4,rx:42}));row(4,7,x=>addFx('panel',{x,y:b,z:2,rx:38}));row(6,9.4,x=>addFx('parw',{x,y:b,z:-3.8,rx:-22}));row(4,8,x=>addFx('miniwash',{x,y:b,z:-3.5}));row(4,7,x=>addFx('mini',{x,y:b,z:-4}));row(8,10,x=>addFx('up',{x,y:.5,z:-5.4,hang:0,rx:-8}));row(3,8,x=>addFx('house',{x,y:5.3,z:4}));addFx('haze',{x:-5.2,y:.5,z:-4.8,hang:0})}],
 teater:['Teater','Proscenium 10 × 8 m, profile, fresnel, cyc',()=>{Object.assign(S.stage,{w:10,d:8,h:6});const y=5.8,b=5.65;for(const z of[-3,-.4,3.6])addObj('truss',{x:0,y,z,w:10,h:.05,d:.05});addObj('wall',{x:0,z:-4,w:10,h:5.4});addObj('riser',{x:-2.4,z:-2,w:2.4,d:1.6,h:.4});addObj('table',{x:1.8,z:-.4,w:1.1,d:1.1});addObj('person',{x:-.8,z:.4});addObj('person',{x:2.6,z:.6});
   row(6,8,x=>addFx('ers',{x,y:b+.12,z:3.6,rx:42}));row(4,6.4,x=>addFx('fres',{x,y:b+.12,z:-.4,rx:8,dz:.7}));row(6,8,x=>addFx('fres',{x,y:b+.12,z:-3,rx:-32,dz:.6}));row(5,8,x=>addFx('cyc',{x,y:b+.12,z:-2.6,rx:18,mode:1}));row(4,7,x=>addFx('zoomw',{x,y:b+.12,z:-.7,rx:-14}));row(2,5,x=>addFx('profile',{x,y:b+.12,z:-.4}));for(const s of[-1,1])for(const z of[-2,1.4])addFx('ledp',{x:s*5.2,y:1.9,z,ry:s<0?90:-90,rx:86})}],
 pesta:['Pernikahan / pesta','Pelaminan, meja tamu, uplight dan moving head',()=>{Object.assign(S.stage,{w:14,d:12,h:5});const y=4.6,b=4.45;addObj('truss',{x:0,y,z:-4.2,w:9});for(const x of[-4.5,4.5])addObj('tower',{x,z:-4.2,h:4.5});addObj('riser',{x:0,z:-4.6,w:7,d:2.4,h:.4});addObj('wall',{x:0,y:.4,z:-5.7,w:6.6,h:3.2});for(const x of[-.45,.45])addObj('person',{x,y:.4,z:-4.5});for(const x of[-5,-1.7,1.7,5])for(const z of[1,3.8])addObj('table',{x,z});for(const x of[-5.6,5.6])addObj('speaker',{x,z:-4,h:2});addObj('booth',{x:-5.4,z:-1.6,ry:50,w:1.7});
   row(4,6,x=>addFx('miniwash',{x,y:b,z:-4.2}));row(4,8,x=>addFx('mini',{x,y:b,z:-4.2}));row(4,7,x=>addFx('cob',{x,y:4.6,z:.4,rx:48}));row(6,6,x=>addFx('up',{x,y:.4,z:-5.45,hang:0,rx:-10}));for(const x of[-6.6,6.6])row(4,8,z=>addFx('up',{x,y:0,z,hang:0,ry:x<0?90:-90,rx:6}));addFx('low',{x:0,y:0,z:-2.9,hang:0});addFx('haze',{x:4.9,y:0,z:-3,hang:0})}],
 kosong:['Kosong','Mulai dari panggung kosong 12 × 8 m',()=>{}]};
/* a fresh template opens lit: base colours, front light at half, slow movers, bars */
function firstLook(){S.execs.forEach((e,i)=>{if(e&&['Warna panggung','Cahaya depan','Moving head','Bar pixel','Lampu ruangan'].includes(e.n)){goEx(i);if(e.n==='Cahaya depan'||e.n==='Lampu ruangan')R.ex[i].lvl=.45}});exLv()}
function useTpl(k){auto(false);S=blank();sel.clear();P.v={};P.fx=[];S.name=TPL[k][0];TPL[k][2]();const g=(n,r)=>{const ids=roleIds(r);if(ids.length)S.groups.push({n,ids})};g('Semua lampu',Object.keys(ROLE).filter(r=>!['fog','co2','house','other'].includes(r)));for(const r in ROLE)if(!['other'].includes(r))g(ROLE[r],[r]);
  if(S.fx.length){demoExecs();demoPal()}resetRun();changed();fit()}
function resetRun(){R.ex.forEach(x=>{x.on=0;x.idx=-1;x.lvl=1;x.vals=null;x.off=0;x.fx=[];x.fx0=[]});R.uni.clear();R.out.clear();R.bo=0;setGm(1)}
const PCOL=[['Putih','#ffffff'],['Hangat','#ffb56b'],['Merah','#ff1408'],['Oranye','#ff6a00'],['Amber','#ffa000'],['Kuning','#ffe000'],['Hijau','#10e030'],['Toska','#00e6a8'],['Cyan','#00d8ff'],['Biru muda','#4a9cff'],['Biru','#1030ff'],['Indigo','#4a10ff'],['Ungu','#8a14ff'],['Magenta','#ff14c8'],['Pink','#ff5aa0'],['Salem','#ff8a70']];
function demoPal(){const M=S.fx.filter(mover).map(f=>f.id);if(!M.length)return;const add=(n,fn)=>{const v={};M.forEach((id,i)=>{v[id]=fn(id,i,M.length)});S.pal.push({n,k:'pos',v})};add('Tengah panggung',id=>aim(byId(id),[0,1.2,0]));add('Menyebar',(id)=>{const f=byId(id);return aim(f,[f.x*1.9,0,2.5])});add('Penonton',id=>{const f=byId(id);return aim(f,[f.x*1.15,1.2,S.stage.d*.95])});add('Silang',id=>{const f=byId(id);return aim(f,[-f.x,0,1])});add('Ke atas',id=>{const f=byId(id);return aim(f,[f.x*1.3,S.stage.h+3,f.z+7])})}
function demoExecs(){const id=r=>roleIds(r),wash=id(['wash']),front=id(['front']),spot=id(['spot']),beam=id(['beam']),mov=[...spot,...beam],bar=id(['bar']),bl=id(['blind']),st=id(['strobe']),ls=id(['laser']),fg=id(['fog']),co=id(['co2']),hs=id(['house']);let k=0;
  const ex=(n,c,cues,o={})=>{cues=cues.filter(q=>Object.keys(q.v).length||q.fx.length);if(cues.length)S.execs[k++]={n,c,cues,...o}},cue=(n,o,x={})=>({n,fade:1,delay:0,trig:'go',tv:4,...look(o),...x});
  const wp=(ids,tz)=>(i,k,n)=>mover(byId(i))?fanPos(ids,0,S.stage.w*.32,tz)(i,k,n):{};
  const dual=(n,a,b)=>cue(n,({W,c})=>{W(wash,(i,j,m)=>({dim:.8,...c(j%2?a:b),...wp(wash,0)(i,j,m)}));W(bar,{dim:.8,...c(b)})},{fade:1.5});
  ex('Warna panggung','#ff7a1a',[dual('Biru cyan','#1030ff','#00c8ff'),dual('Magenta ungu','#ff14b0','#6a14ff'),dual('Amber merah','#ff8a00','#ff1a08'),dual('Hijau toska','#10e040','#00c8c8')]);
  ex('Cahaya depan','#ffd9a8',[cue('Hangat',({W})=>W(front,{dim:.7,r:1,g:.8,b:.58,ct:.15}),{fade:2}),cue('Netral',({W})=>W(front,{dim:.8,r:1,g:1,b:1,ct:.7}),{fade:2})]);
  ex('Moving head','#1ea0ff',[cue('Menyebar pelan',({W,fx,c})=>{W(mov,(i,j,n)=>({dim:1,...c(j%2?'#00c8ff':'#ffffff'),zoom:.4,...fanPos(mov,S.stage.h*.3,S.stage.w*.45,S.stage.d*.5)(i,j,n)}));fx('pcirc',mov,{beats:16,size:.45,mir:1})}),cue('Kipas ke atas',({W,fx,c})=>{W(mov,(i,j,n)=>({dim:1,...c('#ff14b0'),...fanPos(mov,S.stage.h+1.5,S.stage.w*.5,S.stage.d*.9)(i,j,n)}));fx('ptilt',mov,{beats:8,size:.5});fx('dsine',mov,{beats:4})}),cue('Ballyhoo gobo',({W,fx,c})=>{W(mov,(i,j,n)=>({dim:1,...c(j%2?'#ff5a00':'#ffc800'),gobo:T(byId(i)).gobos?.[3]?.v??0,prism:j%3===0?1:0,prot:.6,...fanPos(mov,0,4,2)(i,j,n)}));fx('pbally',mov,{beats:16,size:.9})})],{});
  ex('Chase wash','#ff3a5a',[cue('Chase dari tengah',({W,fx})=>{fx('dchase',[...wash],{beats:4,mir:1})}),cue('Gelombang',({fx})=>fx('dsine',wash,{beats:4}))]);
  ex('Chase beam','#ffb000',[cue('Beat',({fx})=>fx('dchase',mov,{beats:2})),cue('Kerlip',({fx})=>fx('drand',mov,{beats:4}))]);
  ex('Bar pixel','#b04aff',[cue('Pelangi',({W,fx})=>{W(bar,{dim:1});fx('crain',bar,{beats:8,spread:2})}),cue('Lari',({W,fx,c})=>{W(bar,{dim:1,...c('#00c8ff')});fx('dsaw',bar,{beats:4,spread:2})}),cue('Dua warna',({W,fx})=>{W(bar,{dim:1});fx('cwave',bar,{beats:4,spread:3,c1:'#ff5a00',c2:'#ff0090'})})]);
  ex('Blinder','#ffe0b0',[cue('Denyut',({W,fx})=>{W(bl,{dim:.9});fx('dbeat',bl,{beats:4,spread:0})},{fade:.1})]);
  ex('Strobo','#e8f0ff',[cue('Cepat',({W})=>W(st,{dim:1,r:1,g:1,b:1,str:.7}),{fade:0})]);
  ex('Laser','#18e050',[cue('Kipas hijau',({W,c})=>W(ls,{dim:1,...c('#10ff40'),grot:.25}),{fade:.2}),cue('Kerucut biru',({W,c})=>W(ls,{dim:1,...c('#2060ff'),gobo:.2,grot:.5,zoom:.6}),{fade:.2})]);
  ex('Asap','#8a94a0',[cue('Hazer',({W})=>W(fg,{fog:.5,fan:.5}),{fade:.5})]);ex('CO₂','#c8e4ff',[cue('Semprot',({W})=>W(co,{fog:1}),{fade:0})]);ex('Lampu ruangan','#d8c8a8',[cue('Setengah',({W})=>W(hs,{dim:.45,ct:.2}),{fade:3}),cue('Penuh',({W})=>W(hs,{dim:1,ct:.4}),{fade:3})]);
  ex('Rangkaian otomatis','#3ddc84',[0,1,2,3].map(i=>({n:'Look '+(i+1),fade:1,delay:0,trig:'beat',tv:16,...autoLook(i*5+2)})))}

const fname=()=>S.name.replace(/[^\w\- ]+/g,'').trim().replace(/ +/g,'-')||'show';
function clean(o){if(!o||o.app!=='mixbeam'||!Array.isArray(o.fx))throw Error('bukan file show MixBeam');const b=blank(),n=(v,d=0,a=-1e4,z=1e4)=>typeof v==='number'&&isFinite(v)?clamp(v,a,z):d,s=(v,l=60)=>String(v??'').slice(0,l),hx=(v,d='#ff9110')=>/^#[0-9a-f]{3,6}$/i.test(v)?v:d,ok=/^[a-z]+(\.\d{1,3})?\+?$/;
  b.name=s(o.name,50)||'Show';b.nid=n(o.nid,1,1,1e7)|0;for(const k in b.stage)b.stage[k]=n(o.stage?.[k],b.stage[k],...(SL[k]||[0,100]));if(o.venue){const v=b.venue,q=o.venue;v.on=q.on?1:0;v.out=q.out?1:0;v.h=n(q.h,9,2,60);v.x0=n(q.x0,-14,-150,-1);v.x1=n(q.x1,14,1,150);v.z0=n(q.z0,-7,-150,-1);v.z1=n(q.z1,23,1,150)}for(const k in o.types||{}){const t=o.types[k];if(!t||!Array.isArray(t.modes))continue;const q={id:s(k,160),name:s(t.name,80),cat:'Impor',shape:['mover','par','fog'].includes(t.shape)?t.shape:'par',role:t.role in ROLE?t.role:'wash',ang:[n(t.ang?.[0],15,0,180),n(t.ang?.[1],15,0,180)],pw:n(t.pw,1,0,4),pan:n(t.pan,540,0,1080),tilt:n(t.tilt,270,1,720),warm:t.warm?1:0,modes:t.modes.slice(0,60).filter(m=>Array.isArray(m.ch)).map(m=>({n:s(m.n),ch:m.ch.slice(0,512).map(c=>ok.test(c)&&c.replace('+','').split('.')[0]in ATTR?c:'none')}))};if(!q.modes.length)continue;if(!q.warm)delete q.warm;if(t.strMap)q.strMap={open:n(t.strMap.open,0,0,1),a:n(t.strMap.a,.04,0,1),b:n(t.strMap.b,1,0,1)};if(Array.isArray(t.cw)&&t.cw.length)q.cw=t.cw.slice(0,80).map(c=>({n:s(c.n,30),h:hx(c.h,'#ffffff'),v:n(c.v,0,0,1)}));if(Array.isArray(t.gobos)&&t.gobos.length)q.gobos=t.gobos.slice(0,80).map(c=>({n:s(c.n,30),k:n(c.k,0,0,8)|0,v:n(c.v,0,0,1)}));b.types[q.id]=q}
  const ids=new Set();let mx=0;const uid=v=>{let i=n(v,0,0,1e7)|0;if(!i||ids.has(i))return 0;ids.add(i);mx=Math.max(mx,i);return i};
  for(const f of o.fx.slice(0,2000)){const t=b.types[f.type]||TY[f.type];if(!t)continue;const i=uid(f.id);if(!i)continue;const q={id:i,type:t.id,mode:clamp(n(f.mode)|0,0,t.modes.length-1),u:clamp(n(f.u,1)|0,1,128),a:clamp(n(f.a,1)|0,1,512),name:s(f.name,40),x:n(f.x),y:n(f.y),z:n(f.z),ry:n(f.ry),rx:n(f.rx),hang:f.hang?1:0};if(f.ip)q.ip=1;if(f.it)q.it=1;if(f.dz!==undefined)q.dz=n(f.dz,.4,0,1);if(f.lk)q.lk=1;if(f.hd)q.hd=1;if(f.g)q.g=n(f.g,0,0,1e7)|0;mx=Math.max(mx,q.g||0);b.fx.push(q)}
  for(const q of(o.obj||[]).slice(0,1000)){if(!(q.k in OBJN))continue;const i=uid(q.id);if(!i)continue;const o={id:i,k:q.k,x:n(q.x),y:n(q.y),z:n(q.z),ry:n(q.ry),w:n(q.w,1,.02,200),h:n(q.h,1,.02,100),d:n(q.d,1,.02,200)};if(q.k==='aud'){o.au=q.au in AU?q.au:'stand';if(q.dn)o.dn=n(q.dn,1.5,.2,4);if(q.rk)o.rk=n(q.rk,0,0,1);if(q.fl===0)o.fl=0}if(q.rx)o.rx=n(q.rx,0,-360,360);if(q.rz)o.rz=n(q.rz,0,-360,360);if(q.lk)o.lk=1;if(q.hd)o.hd=1;if(q.g)o.g=n(q.g,0,0,1e7)|0;mx=Math.max(mx,o.g||0);if(q.n)o.n=s(q.n,40);if(/^#[0-9a-f]{6}$/i.test(q.c))o.c=q.c;if(isLed(o)){if(q.src in SRC)o.src=q.src;if(q.fit in FIT)o.fit=q.fit;if(q.br!==undefined)o.br=n(q.br,1,0,1.5);if(q.fh)o.fh=1;if(q.cv)o.cv=n(q.cv,0,-180,180);if(q.px)o.px=n(q.px,3.9,.9,50);if(Array.isArray(q.crop)&&q.crop.length===4)o.crop=q.crop.map((v,j)=>n(v,j>1?1:0,j>1?.01:-4,4))}b.obj.push(o)}b.nid=Math.max(b.nid,mx+1);
  const vals=v=>{const r={};for(const id in v||{}){if(!ids.has(+id))continue;const a=r[+id]={};for(const k in v[id])if(k in DEF||/^(w|a|uv|l|cw|#\d{1,3})$/.test(k))a[k]=n(v[id][k],0,0,1)}return r},gi=a=>(Array.isArray(a)?a:[]).filter(i=>ids.has(i)),fx=a=>(Array.isArray(a)?a:[]).slice(0,40).filter(f=>f&&f.k in EF).map(f=>({k:f.k,ids:gi(f.ids),beats:n(f.beats,4,.1,256),size:n(f.size,1,0,1),spread:n(f.spread,1,0,8),dir:n(f.dir,0,0,2)|0,mir:f.mir?1:0,...(f.vm?{vm:1}:{}),c1:hx(f.c1,'#ff3000'),c2:hx(f.c2,'#1030ff')}));
  b.groups=(o.groups||[]).slice(0,200).map(g=>({n:s(g.n,40),ids:gi(g.ids)}));b.pal=(o.pal||[]).slice(0,200).map(p=>({n:s(p.n,40),k:'pos',v:vals(p.v)}));
  b.execs=b.execs.map((_,i)=>{const e=o.execs?.[i];if(!e||!Array.isArray(e.cues)||!e.cues.length)return null;return{n:s(e.n,30),c:hx(e.c),loop:e.loop===0?0:1,cues:e.cues.slice(0,500).map(c=>({n:s(c.n,30),v:vals(c.v),fx:fx(c.fx),fade:n(c.fade,1,0,600),delay:n(c.delay,0,0,600),trig:['time','beat'].includes(c.trig)?c.trig:'go',tv:n(c.tv,4,.1,9999),mm:n(c.mm,0,0,8)|0}))}});
  for(const k of['bpm','beat','xf','vj','track','mst'])if(o.link&&k in o.link)b.link[k]=o.link[k]?1:0;for(const k of['xfA','xfB'])b.link[k]=n(o.link?.[k],b.link[k],-1,EXN-1)|0;for(const k of Object.keys(o.link?.clips||{}).slice(0,100))b.link.clips[s(k)]=n(o.link.clips[k],-1,-1,EXN-1)|0;b.auto={bars:n(o.auto?.bars,4,1,64),fx:n(o.auto?.fx,.7,0,1),strobe:o.auto?.strobe?1:0,mm:o.auto?.mm?1:0,mv:n(o.auto?.mv,.8,0,1),vp:n(o.auto?.vp,0,0,2)|0};for(const k of['vis','vc','vt','vm','vd'])b.auto[k]=o.auto?.[k]===0?0:1;for(const k in o.midi||{})if(/^[cn]\d+\.\d+$/.test(k)&&/^(e\d+[fgx]|gm|h(Bl|St|Fg)|tap|bo|auto|bpm[+-])$/.test(o.midi[k]))b.midi[k]=o.midi[k];return b}

