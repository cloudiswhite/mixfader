'use strict';
/* ========== mixer: jenis mixer, isi mixer, EQ, mesin audio Web Audio ========== */

/* ch: kanal input, aux: bus aux/mix, fx: slot efek, mt: matrix, dca, fd: fader kanal per halaman, eq: band EQ kanal, gate/comp/geq/scn: tersedia atau tidak */
const MODELS={
 x32:{n:'Behringer X32',k:'Digital',ch:32,aux:16,fx:8,mt:6,dca:8,fd:16,eq:4,gate:1,comp:1,geq:1,scn:1},
 m32:{n:'Midas M32',k:'Digital',ch:32,aux:16,fx:8,mt:6,dca:8,fd:16,eq:4,gate:1,comp:1,geq:1,scn:1},
 xr18:{n:'Behringer X Air XR18',k:'Digital rack',ch:18,aux:6,fx:4,mt:0,dca:4,fd:16,eq:4,gate:1,comp:1,geq:1,scn:1},
 sq5:{n:'Allen & Heath SQ-5',k:'Digital',ch:48,aux:12,fx:8,mt:3,dca:8,fd:16,eq:4,gate:1,comp:1,geq:1,scn:1},
 tf3:{n:'Yamaha TF3',k:'Digital',ch:40,aux:14,fx:8,mt:0,dca:8,fd:24,eq:4,gate:1,comp:1,geq:1,scn:1},
 ql5:{n:'Yamaha QL5',k:'Digital',ch:64,aux:16,fx:8,mt:8,dca:16,fd:32,eq:4,gate:1,comp:1,geq:1,scn:1},
 dm3:{n:'Yamaha DM3',k:'Digital ringkas',ch:16,aux:6,fx:2,mt:2,dca:0,fd:8,eq:4,gate:1,comp:1,geq:1,scn:1},
 ui24:{n:'Soundcraft Ui24R',k:'Digital rack',ch:24,aux:8,fx:4,mt:0,dca:6,fd:12,eq:4,gate:1,comp:1,geq:1,scn:1},
 s21:{n:'DiGiCo S21',k:'Digital',ch:48,aux:16,fx:4,mt:8,dca:10,fd:20,eq:4,gate:1,comp:1,geq:1,scn:1},
 mg16:{n:'Yamaha MG16XU',k:'Analog',ch:16,aux:3,fx:1,mt:0,dca:0,fd:16,eq:3,gate:0,comp:1,geq:0,scn:0},
 bebas:{n:'Mixer bebas',k:'Atur sendiri',ch:32,aux:8,fx:6,mt:4,dca:8,fd:16,eq:6,gate:1,comp:1,geq:1,scn:1}};
const MD=()=>X.model==='bebas'?{...MODELS.bebas,...X.free}:MODELS[X.model]||MODELS.x32;

/* fader: posisi 0..1 ke dB, 0 dB di 75% */
const f2d=v=>v<=.0005?-Infinity:v>=.5?40*v-30:v>=.25?80*v-50:v>=.0625?160*v-70:480*v-90;
const d2f=d=>d<=-90?0:d>=-10?(d+30)/40:d>=-30?(d+50)/80:d>=-60?(d+70)/160:(d+90)/480;
const f2l=v=>{const d=f2d(v);return d===-Infinity?0:lin(d)};
const PCH=['#ff2f6e','#ff7a5c','#ffc247','#8fd14f','#2fc9b8','#3fa2ff','#8f7bff','#d8d4de'];
const EQT={ls:'Low shelf',pk:'Bell',hs:'High shelf',hp:'Low cut',lp:'High cut'};
const EQ0=n=>({on:1,b:({3:[['ls',100],['pk',2500],['hs',10000]],4:[['ls',90],['pk',350],['pk',2500],['hs',9000]],6:[['ls',60],['pk',160],['pk',500],['pk',1600],['pk',4500],['hs',10000]]}[n]).map(([t,f])=>({t,f,g:0,q:t==='pk'?1.2:.7}))});
const CP0=()=>({on:0,th:-20,ra:3,at:15,rl:150,mk:0,kn:6});
const mkCh=i=>({n:'Ch '+(i+1),c:7,src:{t:'none'},g:0,pol:0,hp:{on:0,f:80},gate:{on:0,th:-45,rg:40,rl:150},eq:EQ0(4),cp:CP0(),pan:0,f:0,mute:0,solo:0,lr:1,snd:Array(16).fill(0),pre:0xffff,fx:Array(8).fill(0),dca:0,mg:0});
const mkBus=(n,c)=>({n,c,eq:EQ0(4),geq:{on:0,b:Array(31).fill(0)},cp:CP0(),f:.75,mute:0,solo:0});
const GF=[20,25,31.5,40,50,63,80,100,125,160,200,250,315,400,500,630,800,1000,1250,1600,2000,2500,3150,4000,5000,6300,8000,10000,12500,16000,20000];
const mkOut=()=>({g:0,dl:0,pol:0,mute:0,hp:20,lp:20000,eq:{on:1,b:[['pk',100],['pk',400],['pk',1600],['pk',6300]].map(([t,f])=>({t,f,g:0,q:1.4}))}});

const FXT={hall:{n:'Reverb hall',p:{de:['Decay',.3,8,2.4,'s'],pd:['Pre-delay',0,120,22,'ms'],hc:['High cut',1000,16000,6500,'Hz'],lc:['Low cut',20,600,140,'Hz']}},
 plate:{n:'Reverb plate',p:{de:['Decay',.3,5,1.5,'s'],pd:['Pre-delay',0,120,8,'ms'],hc:['High cut',1000,16000,9500,'Hz'],lc:['Low cut',20,600,180,'Hz']}},
 room:{n:'Reverb room',p:{de:['Decay',.15,1.6,.6,'s'],pd:['Pre-delay',0,60,3,'ms'],hc:['High cut',1000,16000,8000,'Hz'],lc:['Low cut',20,600,120,'Hz']}},
 delay:{n:'Delay stereo',p:{t:['Waktu',20,1500,450,'ms'],fb:['Ulangan',0,90,35,'%'],hc:['High cut',800,16000,5000,'Hz'],lc:['Low cut',20,1000,200,'Hz']},tap:1},
 ping:{n:'Delay ping-pong',p:{t:['Waktu',20,1500,300,'ms'],fb:['Ulangan',0,90,45,'%'],hc:['High cut',800,16000,6000,'Hz'],lc:['Low cut',20,1000,200,'Hz']},tap:1},
 chorus:{n:'Chorus',p:{r:['Kecepatan',.1,6,.8,'Hz'],d:['Kedalaman',0,100,45,'%'],t:['Delay',5,30,14,'ms'],hc:['High cut',1000,16000,12000,'Hz']}},
 flanger:{n:'Flanger',p:{r:['Kecepatan',.05,4,.25,'Hz'],d:['Kedalaman',0,100,70,'%'],t:['Delay',.5,8,2,'ms'],fb:['Feedback',0,90,55,'%']}},
 phaser:{n:'Phaser',p:{r:['Kecepatan',.05,6,.5,'Hz'],d:['Kedalaman',0,100,70,'%'],f:['Pusat',200,3000,800,'Hz'],fb:['Feedback',0,85,40,'%']}},
 dbl:{n:'Vocal doubler',p:{t:['Jarak',8,60,24,'ms'],d:['Detune',0,100,35,'%'],w:['Lebar',0,100,90,'%'],hc:['High cut',1000,16000,10000,'Hz']}},
 drive:{n:'Saturasi tabung',p:{a:['Drive',0,100,35,'%'],t:['Tone',800,14000,5000,'Hz'],lc:['Low cut',20,600,80,'Hz'],o:['Output',-24,12,-6,'dB']}}};
const mkFx=(t,c)=>({t,n:FXT[t].n,c,p:Object.fromEntries(Object.entries(FXT[t].p).map(([k,v])=>[k,v[3]])),eq:EQ0(4),cp:CP0(),f:.75,mute:0,solo:0});

/* preset kanal: [low cut, gate, eq[f,g,q...], comp[th,ra,at,rl,mk]] */
const PRE={'Vokal utama':{hp:110,eq:[['ls',160,-2,.7],['pk',320,-3,1.4],['pk',3200,3,1.1],['hs',10000,2.5,.7]],cp:[-24,3.5,8,120,4]},'Vokal latar':{hp:140,eq:[['ls',200,-3,.7],['pk',400,-3,1.2],['pk',2800,2,1],['hs',11000,3,.7]],cp:[-26,4,10,140,4]},
 'Pidato':{hp:120,gate:[-50,18,300],eq:[['ls',180,-3,.7],['pk',350,-2.5,1.3],['pk',3500,3,1.2],['hs',9000,1,.7]],cp:[-26,3,10,180,4]},
 Kick:{gate:[-34,30,140],eq:[['pk',62,5,1.3],['pk',360,-6,1.4],['pk',3600,4,1.4],['hs',9000,-2,.7]],cp:[-16,4,22,110,3]},Snare:{hp:90,gate:[-36,24,160],eq:[['pk',200,3,1.4],['pk',500,-3,1.6],['pk',4500,3.5,1],['hs',9000,2,.7]],cp:[-18,4,12,120,3]},Tom:{hp:55,gate:[-34,26,320],eq:[['pk',100,4,1.3],['pk',420,-6,1.2],['pk',4200,3,1.2],['hs',9000,0,.7]],cp:[-16,3,20,160,2]},
 'Hi-hat dan overhead':{hp:260,eq:[['ls',300,-3,.7],['pk',800,-2,1.2],['pk',4000,0,1],['hs',10000,2,.7]]},Bass:{hp:32,eq:[['ls',80,2,.7],['pk',250,-3,1.3],['pk',900,2,1.2],['hs',5000,-2,.7]],cp:[-22,4,25,160,4]},'Gitar elektrik':{hp:95,eq:[['ls',140,-2,.7],['pk',450,-2,1.2],['pk',2600,2.5,1.1],['hs',8000,-1,.7]],cp:[-20,2.5,20,150,2]},'Gitar akustik':{hp:100,eq:[['ls',160,-3,.7],['pk',280,-3,1.4],['pk',3000,1.5,1],['hs',10000,3,.7]],cp:[-22,3,18,160,3]},'Keyboard':{hp:45,eq:[['ls',120,-1,.7],['pk',350,-2,1.1],['pk',2500,1,1],['hs',9000,1,.7]]},Datar:{eq:[['ls',90,0,.7],['pk',350,0,1.2],['pk',2500,0,1.2],['hs',9000,0,.7]]}};
function preset(c,k){const p=PRE[k];if(!p)return;c.hp={on:p.hp?1:0,f:p.hp||80};c.gate=p.gate?{on:1,th:p.gate[0],rg:p.gate[1],rl:p.gate[2]}:{on:0,th:-45,rg:40,rl:150};c.eq={on:1,b:p.eq.map(([t,f,g,q])=>({t,f,g,q}))};c.cp=p.cp?{on:1,th:p.cp[0],ra:p.cp[1],at:p.cp[2],rl:p.cp[3],mk:p.cp[4],kn:6}:CP0()}

let X;
const mkX=()=>{const x={app:'mixfader',v:1,model:'x32',free:{ch:32,aux:8,fx:6,mt:4,dca:8,fd:16,eq:6},ch:Array.from({length:64},(_,i)=>mkCh(i)),bus:Array.from({length:16},(_,i)=>mkBus(i<4?'Monitor '+(i+1):'Aux '+(i+1),5)),fx:['hall','plate','delay','chorus','room','ping','dbl','phaser'].map((t,i)=>mkFx(t,i%2?1:2)),dca:Array.from({length:16},(_,i)=>({n:'DCA '+(i+1),c:6,f:.75,mute:0})),mg:Array(6).fill(0),main:{...mkBus('Main',0),eq:EQ0(6)},out:{},sub:{src:'LR'},mt:Array.from({length:8},()=>({src:'LR'})),scn:[],mon:{src:'main',v:.6},test:{lv:-18,snd:0},bpm:100,sel:'ch.9'};
  DEMO.forEach((d,i)=>{const c=x.ch[i];c.n=d.n;c.c=d.c;c.src={t:'demo',i};c.f=d2f(d.f-(d.g===3?0:3));c.pan=d.pan||0;preset(c,d.p);c.dca=1<<d.g;c.fx[d.fx?.[0]??0]=d2f(d.fx?.[1]??-90);if(d.dl)c.fx[2]=d2f(d.dl);c.snd[0]=d2f(d.m1??-90);c.snd[1]=d2f(d.m2??-90)});['Drum','Bass','Musik','Vokal'].forEach((n,i)=>x.dca[i].n=n);return x};
/* lagu demo: 12 track sintetis, 4 bar, 100 BPM */
const DEMO=[{n:'Kick',c:0,p:'Kick',f:-4,g:0,m2:-12},{n:'Snare',c:0,p:'Snare',f:-6,g:0,fx:[1,-16]},{n:'Hi-hat',c:0,p:'Hi-hat dan overhead',f:-13,pan:.25,g:0},{n:'Tom',c:0,p:'Tom',f:-7,pan:-.3,g:0,fx:[1,-18]},{n:'Perkusi',c:2,p:'Hi-hat dan overhead',f:-15,pan:-.45,g:0,fx:[1,-20]},{n:'Bass',c:3,p:'Bass',f:-7,g:1,m2:-14},{n:'Gitar',c:4,p:'Gitar elektrik',f:-10,pan:.4,g:2,fx:[0,-22]},{n:'Piano',c:5,p:'Keyboard',f:-9,pan:-.3,g:2,fx:[0,-18],m1:-16},{n:'Pad',c:5,p:'Keyboard',f:-15,g:2,fx:[0,-14]},{n:'Vokal',c:1,p:'Vokal utama',f:-3,g:3,fx:[0,-14],dl:-22,m1:-6,m2:-14},{n:'Vokal latar',c:1,p:'Vokal latar',f:-11,pan:.2,g:3,fx:[0,-11]},{n:'Lead',c:6,p:'Gitar akustik',f:-13,pan:-.15,g:2,dl:-14}];
function demoTrack(i,sr){const spb=60/100,L=Math.round(sr*spb*16),o=new Float32Array(L),add=(t,len,fn)=>{const a=Math.round(t*spb*sr),n=Math.round(len*sr);for(let k=0;k<n;k++)o[(a+k)%L]+=fn(k/sr,k)},mt_=n=>440*Math.pow(2,(n-69)/12),S2=x=>Math.sin(TAU*x),saw=x=>2*(x-Math.floor(x+.5)),CH=[[57,60,64],[53,57,60],[48,52,55],[55,59,62]],BS=[33,29,36,31];
  let ns=1234567+i*999;const rnd=()=>{ns=Math.imul(ns,1664525)+1013904223|0;return ns/2147483648};
  if(i===0)for(let b=0;b<16;b++){for(const t of b%4===2?[0,.5]:b%4===0||b%4===2?[0]:b%8===5?[.5]:[])add(b+t,.4,t=>.85*S2(48*t+7*(1-Math.exp(-t*32)))*Math.exp(-t*9)+.25*rnd()*Math.exp(-t*320))}
  else if(i===1)for(const b of[1,3,5,7,9,11,13,15,15.75])add(b,.32,t=>(b%1?.4:1)*(.45*S2(190*t+2*(1-Math.exp(-t*40)))*Math.exp(-t*22)+.42*rnd()*Math.exp(-t*17)));
  else if(i===2){let y=0,p=0;for(let b=0;b<32;b++)add(b/2,.18,t=>{const x=rnd();y=.55*(y+x-p);p=x;return y*(b%2?.55:.85)*Math.exp(-t*(b%8===7?14:46))})}
  else if(i===3)for(const[b,f]of[[14,150],[14.5,118],[15,92],[15.5,78]])add(b,.6,t=>.8*S2(f*t+1.6*(1-Math.exp(-t*20)))*Math.exp(-t*7)+.12*rnd()*Math.exp(-t*140));
  else if(i===4){let y=0;for(let b=0;b<64;b++)add(b/4,.09,t=>{const x=rnd();y=y*.3+x*.7;return(x-y)*(b%4===2?1:.5)*Math.min(1,t*200)*Math.exp(-t*52)})}
  else if(i===5)for(let bar=0;bar<4;bar++)for(const[b,n,l]of[[0,0,.9],[1.5,0,.4],[2,7,.4],[2.5,12,.4],[3.5,7,.4]]){const f=mt_(BS[bar]+n);let y=0;add(bar*4+b,l*spb*1.1,t=>{y+=.13*(saw(f*t)-y);return(.6*S2(f*t)+.5*y)*Math.min(1,t*300)*Math.exp(-t*2.6)*Math.min(1,(l*spb*1.1-t)*60)})}
  else if(i===6)for(let bar=0;bar<4;bar++)for(const b of[.5,1.5,2,3,3.5]){const F=CH[bar].map(n=>mt_(n));let y=0;add(bar*4+b,.32,t=>{let x=0;F.forEach((f,j)=>x+=saw(f*(t-j*.006))+saw(f*1.004*t)*.5);x=Math.tanh(x*1.4);y+=.3*(x-y);return y*.42*Math.min(1,t*400)*Math.exp(-t*8)})}
  else if(i===7)for(let bar=0;bar<4;bar++)for(let e=0;e<8;e++){const n=[0,1,2,1,0,2,1,2][e],f=mt_(CH[bar][n]+12);add(bar*4+e/2,1.1,t=>{let x=0;for(let h=1;h<7;h++)x+=S2(f*h*Math.sqrt(1+.0004*h*h)*t)*Math.exp(-t*(2+h*1.6))/h/h**.35;return x*.26*Math.min(1,t*700)*Math.min(1,(1.1-t)*30)})}
  else if(i===8)for(let bar=0;bar<4;bar++){let y=0;const F=CH[bar].flatMap(n=>[mt_(n),mt_(n)*1.006,mt_(n+12)*.997]);add(bar*4,4*spb+.3,t=>{let x=0;for(const f of F)x+=saw(f*t);y+=.07*(x-y);return y*.13*Math.min(1,t*3)*Math.min(1,(4*spb+.3-t)*3.3)})}
  else{const M=i===11?[[2,76,.4],[2.5,79,.4],[3,81,.9],[7,79,.4],[7.5,76,.4],[10,72,.4],[10.5,76,.4],[11,79,.9],[14.5,83,.4],[15,81,.8]]:[[0,69,.9],[1,72,.45],[1.5,71,.45],[2,69,1.3],[4,65,.9],[5,69,.45],[5.5,67,.45],[6,65,1.4],[8,67,.9],[9,72,.9],[10,71,.45],[10.5,69,.45],[11,67,.8],[12,71,1.4],[13.5,72,.45],[14,74,1.6]];
    if(i===11)for(const[b,n,l]of M){const f=mt_(n);let y=0;add(b,l*spb+.12,t=>{const x=saw(f*t+.02*S2(5.5*t))>0?.6:-.6;y+=.2*(x-y);return y*.5*Math.min(1,t*80)*Math.min(1,(l*spb+.12-t)*12)})}
    else for(const v of i===9?[0]:[-5,4])for(const[b,n,l]of M){const f0=mt_(n+v-(i===9?0:0)),FM=[[730,90,1],[1150,110,.55],[2700,160,.35],[3500,220,.18]],st=FM.map(()=>[0,0]),len=l*spb+.06;let ph=0;add(b,len,t=>{ph+=f0*(1+.007*S2(5.4*t)*Math.min(1,t*3))/sr;const e=saw(ph)*.5+rnd()*.02;let x=0;FM.forEach(([f,bw,a],k)=>{const r=Math.exp(-Math.PI*bw/sr),s=st[k],y=e*(1-r)*2+2*r*Math.cos(TAU*f/sr)*s[0]-r*r*s[1];s[1]=s[0];s[0]=y;x+=y*a});return x*(i===9?.62:.4)*Math.min(1,t*28)*Math.min(1,(len-t)*18)})}}
  let p=0;for(const x of o)p=Math.max(p,Math.abs(x));for(let k=0;k<L;k++)o[k]*=.7/(p||1);return o}

/* ---- EQ: rumus sama dengan BiquadFilterNode, jadi grafik dan peta coverage cocok dengan bunyinya ---- */
function bq(t,f0,q,g){const w=TAU*Math.min(f0,23500)/48000,c=Math.cos(w),s=Math.sin(w),A=Math.pow(10,g/40),a=s/(2*q);let b0,b1,b2,a0,a1,a2;
  if(t==='pk'){b0=1+a*A;b1=-2*c;b2=1-a*A;a0=1+a/A;a1=b1;a2=1-a/A}else if(t==='ls'||t==='hs'){const S_=s/2*Math.SQRT2,k=2*Math.sqrt(A)*S_,m=t==='ls'?1:-1;b0=A*((A+1)-m*(A-1)*c+k);b1=m*2*A*((A-1)-m*(A+1)*c);b2=A*((A+1)-m*(A-1)*c-k);a0=(A+1)+m*(A-1)*c+k;a1=-m*2*((A-1)+m*(A+1)*c);a2=(A+1)+m*(A-1)*c-k}
  else{const z=s/Math.SQRT2;if(t==='lp'){b0=(1-c)/2;b1=1-c;b2=b0}else{b0=(1+c)/2;b1=-(1+c);b2=b0}a0=1+z;a1=-2*c;a2=1-z}return[b0/a0,b1/a0,b2/a0,a1/a0,a2/a0]}
function bqDb(k,f){const w=TAU*f/48000,c=Math.cos(w),s=Math.sin(w),c2=Math.cos(2*w),s2=Math.sin(2*w),n=(k[0]+k[1]*c+k[2]*c2)**2+(k[1]*s+k[2]*s2)**2,d=(1+k[3]*c+k[4]*c2)**2+(k[3]*s+k[4]*s2)**2;return 10*Math.log10(n/d+1e-20)}
const cut=b=>b.t==='hp'||b.t==='lp',bqC=new Map(),bqM=(t,f0,q,g,f)=>{const k=t+f0+'|'+q+'|'+g;let c=bqC.get(k);if(!c){if(bqC.size>3000)bqC.clear();bqC.set(k,c=bq(t,f0,q,g))}return bqDb(c,f)};
const eqDb=(e,f)=>e.on?e.b.reduce((s,b)=>s+(cut(b)||b.g?bqM(b.t,b.f,b.q,b.g,f):0),0):0;
const geqDb=(g,f)=>g?.on?g.b.reduce((s,v,i)=>s+(v?bqM('pk',GF[i],4.3,v,f):0),0):0;

/* ---- output: L, R, Mono, Sub, matrix, aux ---- */
const outKeys=()=>['L','R','MONO','SUB',...Array.from({length:MD().mt},(_,i)=>'M'+(i+1)),...Array.from({length:MD().aux},(_,i)=>'A'+(i+1))];
const outName=k=>({L:'Main L',R:'Main R',MONO:'Main mono',SUB:'Subwoofer'})[k]||(k[0]==='M'?'Matrix '+k.slice(1):X.bus[k.slice(1)-1]?.n||k);
const outOf=k=>X.out[k]||(X.out[k]=mkOut());
const outSrc=k=>k[0]==='A'?'A'+k.slice(1):k==='SUB'?X.sub.src:k!=='MONO'&&k[0]==='M'?X.mt[k.slice(1)-1].src:'LR';
/* penguatan dari masukan bus sampai output, dipakai peta coverage saat mode uji */
function outMag(k,f){if(!outKeys().includes(k))return-200;const o=outOf(k),s=outSrc(k),b=s[0]==='A'?X.bus[s.slice(1)-1]:X.main;if(!b||b.mute||o.mute)return-200;const v=f2d(b.f);if(v===-Infinity)return-200;return v+eqDb(b.eq,f)+geqDb(b.geq,f)+o.g+eqDb(o.eq,f)+(o.hp>21?bqM('hp',o.hp,1,0,f):0)+(o.lp<19900?bqM('lp',o.lp,1,0,f):0)}

/* ---- mesin audio ---- */
const AE={ctx:null,on:0,ch:{},bus:{},fx:{},out:{},src:{},buf:[],gr:0};
const TC=.012,setP=(p,v,t=TC)=>{if(p.__v===v)return;p.__v=v;p.setTargetAtTime(v,AE.ctx.currentTime,t)};
const gn=(v=1)=>{const g=AE.ctx.createGain();g.gain.value=v;g.gain.__v=v;return g},bqn=(t='peaking',f=1000)=>{const b=AE.ctx.createBiquadFilter();b.type=t;b.frequency.value=f;b.Q.value=t[0]==='h'||t[0]==='l'?-3.0103:1;return b},chain=(...a)=>{a.reduce((x,y)=>(x.connect(y),y));return a[a.length-1]};
const curve=(fn,n=4097)=>Float32Array.from({length:n},(_,i)=>fn(i/(n-1)*2-1)),shp=c=>{const s=AE.ctx.createWaveShaper();s.curve=c;return s};
const BT_={ls:'lowshelf',hs:'highshelf',pk:'peaking',hp:'highpass',lp:'lowpass'};
function eqSync(N,e){e.b.forEach((b,i)=>{const n=N[i];if(!n)return;const c=e.on&&cut(b),ty=c?BT_[b.t]:cut(b)?'peaking':BT_[b.t];if(n.type!==ty)n.type=ty;setP(n.frequency,b.f);setP(n.Q,c?-3.0103:b.t==='pk'?b.q:1);setP(n.gain,e.on&&!cut(b)?b.g:0)});for(let i=e.b.length;i<N.length;i++)setP(N[i].gain,0)}
/* kompresor bawaan browser menambah makeup sendiri: dikurangi lagi di sini supaya Makeup di layar benar */
const cpAuto=c=>-.6*(-c.th*(1-1/c.ra));
function cpSync(n,g,c){setP(n.threshold,c.on?c.th:0);setP(n.ratio,c.on?c.ra:1);setP(n.attack,c.at/1000);setP(n.release,c.rl/1000);setP(n.knee,c.on?c.kn:0);setP(g.gain,c.on?lin(cpAuto(c)+c.mk):1)}
/* satu jalur: trim → low cut → gate → EQ → kompresor → fader. Gate memakai pengikut amplop dari node biasa, jadi responsnya setingkat sampel. */
function mkStrip(ch){const c=AE.ctx,s={in:gn(),eq:[],cp:c.createDynamicsCompressor(),mk:gn(),fd:gn(0),an:c.createAnalyser()};s.an.fftSize=2048;s.an.smoothingTimeConstant=.75;let x=s.in;if(ch){s.hp=bqn('highpass',10);x=chain(x,s.hp);s.det=x;s.gt=gn(1);x=chain(x,s.gt)}for(let i=0;i<6;i++){const b=bqn('peaking');x.connect(b);x=b;s.eq.push(b)}chain(x,s.cp,s.mk);s.mk.connect(s.an);s.mk.connect(s.fd);s.pfl=gn(0);s.mk.connect(s.pfl);s.pfl.connect(AE.pfl);return s}
function gateOn(s,g){if(!s.g1){const a=shp(curve(x=>Math.sqrt(Math.abs(x)))),f1=bqn('lowpass',70),f2=bqn('lowpass',5),mix=gn(1);s.g1=f2;s.gs=shp(null);s.gg=gn(0);s.det.connect(a);a.connect(f1);a.connect(f2);s.ga=shp(null);s.gb=shp(null);f1.connect(s.ga);f2.connect(s.gb);s.ga.connect(mix);s.gb.connect(mix);chain(mix,shp(curve(x=>clamp(x))),s.gg);s.gg.connect(s.gt.gain)}
  const lo=lin(-g.rg);if(s.gk!==g.th){s.gk=g.th;const t=Math.sqrt(lin(g.th)*.6),cv=k=>curve(x=>x<=0?0:clamp((x/(t*k)-.85)/.3));s.ga.curve=cv(1);s.gb.curve=cv(.72)}setP(s.g1.frequency,clamp(420/g.rl,.6,30));setP(s.gt.gain,lo);setP(s.gg.gain,1-lo)}
function gateOff(s){if(s.g1){setP(s.gg.gain,0);setP(s.gt.gain,1)}}
const dcaDb=c=>{let d=0,m=c.mute;for(let i=0;i<MD().dca;i++)if(c.dca>>i&1){d+=f2d(X.dca[i].f);m=m||X.dca[i].mute}for(let i=0;i<6;i++)if(c.mg>>i&1&&X.mg[i])m=1;return m?-Infinity:d};
function syncCh(i){const c=X.ch[i];let s=AE.ch[i];if(!AE.ctx)return;const live=c.src.t!=='none'&&AE.src[i]&&i<MD().ch;if(!s){if(!live)return;s=AE.ch[i]=mkStrip(1);s.pan=AE.ctx.createStereoPanner();s.snd=[];s.fx=[];chain(s.fd,s.pan);s.lr=gn(1);s.pan.connect(s.lr);s.lr.connect(AE.main.in)}
  if(AE.src[i]&&s.sn!==AE.src[i].o){s.sn?.disconnect();s.sn=AE.src[i].o;s.sn.connect(s.in)}
  const M=MD(),k=dcaDb(c),v=live?f2l(c.f)*(k===-Infinity?0:lin(k)):0,mt_=k===-Infinity?0:1;setP(s.in.gain,lin(c.g)*(c.pol?-1:1));setP(s.hp.frequency,c.hp.on?c.hp.f:10);c.gate.on&&M.gate?gateOn(s,c.gate):gateOff(s);eqSync(s.eq,c.eq);cpSync(s.cp,s.mk,M.comp?c.cp:{...c.cp,on:0});setP(s.fd.gain,v);setP(s.pan.pan,c.pan);setP(s.lr.gain,c.lr?1:0);setP(s.pfl.gain,c.solo?1:0);
  const send=(L,j,val,pre,to)=>{const n=L[j];if(!n&&val<=.0005)return;const g=n||(L[j]={a:gn(0),b:gn(0)});if(!n){s.mk.connect(g.a);s.fd.connect(g.b);g.a.connect(to);g.b.connect(to)}setP(g.a.gain,pre&&live?f2l(val)*mt_:0);setP(g.b.gain,pre?0:f2l(val))};
  for(let j=0;j<M.aux;j++)send(s.snd,j,c.snd[j],c.pre>>j&1,busN(j).in);for(let j=0;j<M.fx;j++)send(s.fx,j,c.fx[j],0,fxN(j).snd)}
function busN(j){let s=AE.bus[j];if(!s){s=AE.bus[j]=mkStrip();s.fd.connect(outN('A'+(j+1)).in);syncBus(j)}return s}
function strSync(s,b,mono){eqSync(s.eq,b.eq);cpSync(s.cp,s.mk,b.cp);setP(s.fd.gain,b.mute?0:f2l(b.f));setP(s.pfl.gain,b.solo?1:0);if(b.geq?.on&&!s.geq){s.geq=GF.map(f=>{const n=bqn('peaking',f);n.Q.value=4.3;return n});s.eq[5].disconnect();chain(s.eq[5],...s.geq,s.cp)}if(s.geq)s.geq.forEach((n,i)=>setP(n.gain,b.geq.on?b.geq.b[i]:0))}
const syncBus=j=>AE.ctx&&AE.bus[j]&&strSync(AE.bus[j],X.bus[j]);
const syncMain=()=>AE.ctx&&strSync(AE.main,X.main);
/* efek */
function ir(t,de,sr){const n=Math.round(sr*Math.min(9,de*1.15)),b=AE.ctx.createBuffer(2,n,sr),pl=t==='plate',rm=t==='room';for(let c=0;c<2;c++){const d=b.getChannelData(c);let y=0;for(let i=0;i<n;i++){const s=i/sr,e=Math.exp(-6.9078*s/de),k=lerp(pl?.9:.75,pl?.35:.12,Math.min(1,s/de));y+=k*((Math.random()*2-1)-y);d[i]=y*e*(pl?1:Math.min(1,s*(rm?400:45)))}for(let i=0;i<(rm?14:pl?0:9);i++){const p=(.004+Math.random()*(rm?.03:.07))*sr|0;d[p]+=(Math.random()<.5?-1:1)*.7*(1-i/16)}}return b}
function fxN(j){let u=AE.fx[j];if(!u){u=AE.fx[j]=mkStrip();u.snd=gn(1);u.lr=gn(1);u.fd.connect(u.lr);u.lr.connect(AE.main.in);syncFx(j)}return u}
function syncFx(j){const u=AE.fx[j],x=X.fx[j],c=AE.ctx;if(!c||!u)return;if(u.t!==x.t){u.t=x.t;u.kill?.();u.snd.disconnect();const N={},osc=[],lfo=(ty='sine')=>{const o=c.createOscillator();o.type=ty;o.start();osc.push(o);return o},T_=x.t,mg=c.createChannelMerger(2);N.lc=bqn('highpass',100);N.hc=bqn('lowpass',8000);const dl=m=>c.createDelay(m);
    if(['hall','plate','room'].includes(T_)){N.pd=dl(.2);N.cv=c.createConvolver();chain(u.snd,N.lc,N.hc,N.pd,N.cv,u.in)}
    else if(T_==='delay'||T_==='ping'){N.d1=dl(2);N.d2=dl(2);N.fb=gn(0);chain(u.snd,N.lc,N.hc,N.d1);if(T_==='ping'){N.d1.connect(N.d2);N.d2.connect(N.fb);N.fb.connect(N.lc)}else{N.hc.connect(N.d2);N.d1.connect(N.fb);N.fb.connect(N.lc)}N.d1.connect(mg,0,0);N.d2.connect(mg,0,1);mg.connect(u.in)}
    else if(T_==='chorus'||T_==='flanger'||T_==='dbl'){N.d1=dl(.2);N.d2=dl(.2);N.o1=lfo();N.o2=lfo('triangle');N.m1=gn(0);N.m2=gn(0);N.o1.connect(N.m1);N.o2.connect(N.m2);N.m1.connect(N.d1.delayTime);N.m2.connect(N.d2.delayTime);N.fb=gn(0);chain(u.snd,N.hc);N.hc.connect(N.d1);N.hc.connect(N.d2);if(T_==='flanger'){N.d1.connect(N.fb);N.fb.connect(N.d1);N.dry=gn(.7);N.hc.connect(N.dry);N.dry.connect(u.in)}N.p1=c.createStereoPanner();N.p2=c.createStereoPanner();chain(N.d1,N.p1,u.in);chain(N.d2,N.p2,u.in)}
    else if(T_==='phaser'){N.ap=Array.from({length:6},()=>{const b=c.createBiquadFilter();b.type='allpass';b.Q.value=.6;return b});N.o1=lfo();N.m1=gn(0);N.o1.connect(N.m1);N.ap.forEach(b=>N.m1.connect(b.detune));N.fb=gn(0);N.fd=dl(.01);N.fd.delayTime.value=.003;const e=chain(u.snd,...N.ap);e.connect(u.in);e.connect(N.fd);chain(N.fd,N.fb,N.ap[0]);N.dry=gn(1);u.snd.connect(N.dry);N.dry.connect(u.in)}
    else{N.pre=gn(1);N.ws=shp(curve(x=>Math.tanh(x*1.6+.12)-Math.tanh(.12)));N.ws.oversample='4x';N.po=gn(1);chain(u.snd,N.lc,N.pre,N.ws,N.hc,N.po,u.in)}
    u.N=N;u.kill=()=>{osc.forEach(o=>o.stop());for(const k in N)(Array.isArray(N[k])?N[k]:[N[k]]).forEach(n=>n.disconnect());mg.disconnect()}}
  const N=u.N,p=x.p;if(N.lc&&p.lc)setP(N.lc.frequency,p.lc);if(N.hc&&p.hc)setP(N.hc.frequency,p.hc);if(N.cv){setP(N.pd.delayTime,p.pd/1000);if(u.de!==p.de+x.t){u.de=p.de+x.t;clearTimeout(u.tm);const go=()=>{N.cv.buffer=ir(x.t,p.de,c.sampleRate)};N.cv.buffer?u.tm=setTimeout(go,180):go()}}
  else if(x.t==='delay'||x.t==='ping'){setP(N.d1.delayTime,p.t/1000,.08);setP(N.d2.delayTime,x.t==='ping'?p.t/1000:p.t/1000*1.02,.08);setP(N.fb.gain,p.fb/100)}
  else if(N.o1&&N.d1){const r=x.t==='dbl'?.35:p.r,b=(x.t==='flanger'?p.t:p.t)/1000,d=b*p.d/100*(x.t==='dbl'?.06:x.t==='chorus'?.3:.85),w=x.t==='dbl'?p.w/100:.85;setP(N.o1.frequency,r);setP(N.o2.frequency,r*1.13);setP(N.m1.gain,d);setP(N.m2.gain,-d);setP(N.d1.delayTime,b);setP(N.d2.delayTime,b*(x.t==='dbl'?1.4:1.1));setP(N.fb.gain,x.t==='flanger'?p.fb/100:0);setP(N.p1.pan,-w);setP(N.p2.pan,w)}
  else if(N.ap){N.ap.forEach((b,i)=>setP(b.frequency,p.f*Math.pow(1.5,i-2.5)));setP(N.o1.frequency,p.r);setP(N.m1.gain,p.d*18);setP(N.fb.gain,p.fb/100)}else{setP(N.pre.gain,lin(p.a*.36));setP(N.hc.frequency,p.t);setP(N.po.gain,lin(p.o-p.a*.12))}
  strSync(u,{...x,mute:x.mute||j>=MD().fx})}
/* output ke speaker */
function outN(k){let o=AE.out[k];if(o)return o;const c=AE.ctx;o=AE.out[k]={in:gn(1),dl:c.createDelay(1),hp:bqn('highpass',10),lp:bqn('lowpass',22000),eq:Array.from({length:4},()=>bqn()),g:gn(1),an:c.createAnalyser(),ab:c.createAnalyser(),pw:new Float32Array(8)};o.ab.fftSize=4096;o.ab.smoothingTimeConstant=0;o.g.connect(o.ab);o.in.channelCount=1;o.in.channelCountMode='explicit';o.an.fftSize=4096;o.an.smoothingTimeConstant=.8;chain(o.in,o.dl,o.hp,o.lp,...o.eq,o.g,o.an);syncOut(k);return o}
function syncOut(k){const o=AE.out[k],p=outOf(k);if(!AE.ctx||!o)return;setP(o.dl.delayTime,p.dl/1000);setP(o.hp.frequency,p.hp>21?p.hp:10);setP(o.lp.frequency,p.lp<19900?p.lp:22000);eqSync(o.eq,p.eq);setP(o.g.gain,p.mute?0:lin(p.g)*(p.pol?-1:1));
  if(k[0]!=='A'){const s=outSrc(k),w=k+'<'+s;if(o.w!==w){o.w=w;(o.fr||[]).forEach(([n,ix])=>{try{n.disconnect(o.in,ix||0)}catch(_){}});if(k==='L'||k==='R'){const ix=k==='L'?0:1;AE.sp.connect(o.in,ix);o.fr=[[AE.sp,ix]]}else{const n=s[0]==='A'?busN(s.slice(1)-1).fd:AE.main.fd;n.connect(o.in);o.fr=[[n,0]]}}}}
async function audioOn(){if(AE.ctx){await AE.ctx.resume();AE.on=1;return}const c=AE.ctx=new(window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});AE.pfl=gn(1);AE.main=mkStrip();AE.sp=c.createChannelSplitter(2);AE.main.fd.channelCount=2;AE.main.fd.channelCountMode='explicit';AE.main.fd.connect(AE.sp);
  /* monitor: main, mic di venue, atau solo */
  AE.mm=gn(0);AE.mv=gn(0);AE.ms=gn(0);AE.mo=gn(0);const lim=c.createDynamicsCompressor();lim.threshold.value=-1.5;lim.knee.value=0;lim.ratio.value=20;lim.attack.value=.001;lim.release.value=.08;AE.main.fd.connect(AE.mm);AE.pfl.connect(AE.ms);AE.va=gn(1);AE.va.connect(AE.mv);for(const n of[AE.mm,AE.mv,AE.ms])n.connect(AE.mo);chain(AE.mo,lim,c.destination);
  AE.tn=gn(0);AE.tn.connect(AE.main.in);AE.t0=c.currentTime+.15;for(const k of['L','R','MONO','SUB'])outN(k);
  toast('Menyiapkan lagu demo…');await new Promise(r=>setTimeout(r,30));for(let i=0;i<DEMO.length;i++){const d=demoTrack(i,c.sampleRate),b=c.createBuffer(1,d.length,c.sampleRate);b.copyToChannel(d,0);AE.buf[i]=b;if(i%3===2)await new Promise(r=>setTimeout(r))}
  AE.t0=c.currentTime+.1;X.ch.forEach((_,i)=>srcOn(i));syncAll();await c.resume();AE.on=1}
async function audioOff(){AE.on=0;await AE.ctx?.suspend()}
function pinkBuf(){if(AE.pk)return AE.pk;const c=AE.ctx,n=c.sampleRate*6,b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0),k=[0,0,0,0,0,Math.exp(-TAU*22/c.sampleRate)];let e=0;for(let i=0;i<n;i++){const w=Math.random()*2-1;k[0]=.99765*k[0]+w*.099046;k[1]=.963*k[1]+w*.2965164;k[2]=.57*k[2]+w*1.0526913;const v=k[0]+k[1]+k[2]+w*.1848;k[4]=k[4]*k[5]+v-k[3];k[3]=v;d[i]=k[4];e+=d[i]*d[i]}const g=1/Math.sqrt(e/n);for(let i=0;i<n;i++)d[i]*=g;return AE.pk=b}
function srcOff(i){const s=AE.src[i];if(!s)return;try{s.n.stop?.()}catch(_){}s.st?.getTracks().forEach(t=>t.stop());s.o.disconnect();delete AE.src[i]}
function srcOn(i,buf){const c=AE.ctx,q=X.ch[i].src;if(!c)return;const keep=q.t==='file'&&!buf?AE.src[i]?.b:buf;srcOff(i);if(q.t==='none'){syncCh(i);return}let n;if(q.t==='demo'||q.t==='file'||q.t==='pink'){const b=q.t==='demo'?AE.buf[q.i]:q.t==='pink'?pinkBuf():keep;if(!b){syncCh(i);return}n=c.createBufferSource();n.buffer=b;n.loop=true;const o=((c.currentTime-AE.t0)%b.duration+b.duration)%b.duration;n.start(0,o)}else if(q.t==='sine'){n=c.createOscillator();n.frequency.value=1000;n.start()}else return;const g=gn(q.t==='pink'?lin(-20):q.t==='sine'?lin(-17):1);n.connect(g);AE.src[i]={n,o:g,b:q.t==='file'?keep:null};syncCh(i)}
async function srcMic(i){await audioOn();const st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});srcOff(i);X.ch[i].src={t:'mic'};const n=AE.ctx.createMediaStreamSource(st),g=gn(1);n.connect(g);AE.src[i]={n,o:g,st};syncCh(i)}
async function srcFile(i,f){await audioOn();const b=await AE.ctx.decodeAudioData(await f.arrayBuffer());X.ch[i].src={t:'file',n:f.name.slice(0,60)};srcOn(i,b);return b}
function rewind(){if(!AE.ctx)return;AE.t0=AE.ctx.currentTime+.05;X.ch.forEach((c,i)=>{if(c.src.t==='demo'||c.src.t==='file')srcOn(i)})}
function syncAll(){if(!AE.ctx)return;syncMain();for(let i=0;i<64;i++)syncCh(i);for(const j in AE.bus)syncBus(j);for(const j in AE.fx)syncFx(j);for(const k in AE.out)syncOut(k);syncMon()}
function syncMon(){if(!AE.ctx)return;const solo=X.ch.some(c=>c.solo)||X.bus.some(c=>c.solo)||X.fx.some(c=>c.solo)||X.main.solo,m=X.mon.src==='mic'&&AK.mics.length;setP(AE.mo.gain,f2l(X.mon.v));setP(AE.ms.gain,solo?1:0);setP(AE.mm.gain,solo||m?0:1);setP(AE.mv.gain,!solo&&m?1:0);
  if(X.test.snd&&!AE.tp){AE.tp=AE.ctx.createBufferSource();AE.tp.buffer=pinkBuf();AE.tp.loop=true;AE.tp.connect(AE.tn);AE.tp.start()}setP(AE.tn.gain,X.test.snd?lin(X.test.lv):0);venueAudio(m)}
/* dengar dari posisi mic: tiap speaker punya delay, redaman jarak, warna arah, dan arahnya sendiri, ditambah gema ruangan */
function venueAudio(on){if(!on){if(AE.vs){AE.vs.forEach(v=>v.k.forEach(([a,b])=>a.disconnect(b)));AE.vs=null;AE.vk=''}return}const m=AK.mics[AK.mic]||AK.mics[0],A=arrivals(0,m).slice(0,40),c=AE.ctx,key=A.map(a=>a.o.id+a.out).join();if(AE.vk!==key){venueAudio(0);AE.vk=key;if(!AE.vr){AE.vr=c.createConvolver();AE.vg=gn(0);chain(AE.vr,AE.vg,AE.va)}AE.vs=A.map(a=>{const o=outN(a.out).g,d=c.createDelay(1.5),lo=bqn('highpass',20),lp=bqn('lowpass',20000),hs=bqn('highshelf',4500),g=gn(0),p=c.createStereoPanner();chain(o,d,lo,lp,hs,g,p,AE.va);g.connect(AE.vr);return{id:a.o.id,d,lo,lp,hs,g,p,k:[[o,d]]}})}
  if(AE.vt!==AK.rt){AE.vt=AK.rt;AE.vr.buffer=ir('hall',AK.rt,c.sampleRate)}const mx=Math.max(...A.map(a=>a.l-outMag(a.out,a.o.sp.t[0]==='s'&&spM(a.o.sp).t==='sub'?80:1000)),1),t0=Math.min(...A.map(a=>a.t-outOf(a.out).dl)),rA=roomA();let ref=-99;
  A.forEach(a=>{const v=AE.vs.find(q=>q.id===a.o.id),q=spM(a.o.sp),raw=a.l-outMag(a.out,q.t==='sub'?80:1000),ang=Math.atan2(a.o.x-m.x,m.z-a.o.z+1e-6);if(!v)return;ref=Math.max(ref,raw);setP(v.d.delayTime,Math.max(0,a.t-outOf(a.out).dl-t0)/1000,.05);setP(v.g.gain,lin(raw-mx)*.8*(a.o.sp.pol?-1:1),.05);setP(v.lo.frequency,Math.max(q.f1,a.o.sp.hp||0));setP(v.lp.frequency,q.t==='sub'?Math.min(q.f2,a.o.sp.lp||999):q.f2);setP(v.hs.gain,Math.max(-26,a.hi));setP(v.p.pan,clamp(Math.sin(ang)*.8,-1,1))});setP(AE.vg.gain,rA?clamp(.05*AK.rt,0,.2):0)}
/* level: puncak dBFS dan pita oktaf RMS */
const TBUF=new Float32Array(2048),FBUF=new Float32Array(2048);
function peak(an,n=1024){an.fftSize>n*2?0:0;an.getFloatTimeDomainData(TBUF);let p=0;for(let i=TBUF.length-n;i<TBUF.length;i++){const a=Math.abs(TBUF[i]);if(a>p)p=a}return p}
AE.bands=k=>{const o=AE.out[k]||(outKeys().includes(k)?outN(k):null),R_=new Float32Array(8);if(!o||!AE.on)return R_;o.ab.getFloatFrequencyData(FBUF);const tn=AE.ctx.currentTime,sm=Math.exp(-(tn-(o.tp??-9))/.35);o.tp=tn;const df=AE.ctx.sampleRate/4096;for(let b=0;b<8;b++){const a=Math.max(1,Math.round(BND[b]/1.4142/df)),z=Math.round(BND[b]*1.4142/df);let e=0;for(let i=a;i<=z;i++)e+=Math.pow(10,FBUF[i]/10);o.pw[b]=o.pw[b]*sm+e/.1523*(1-sm);R_[b]=Math.sqrt(o.pw[b])}return R_};
