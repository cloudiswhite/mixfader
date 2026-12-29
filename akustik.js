'use strict';
/* ========== akustik: jenis speaker, sumber bunyi, peta coverage, mic ukur ==========
   Satuan: meter, dB SPL. Koordinat sama dengan MixBeam: x kanan, y atas, z ke arah penonton. */

/* t: bentuk, H/V: sudut -6 dB, f1-f2: rentang kerja, spl: SPL kontinu maksimum di 1 m (per boks). Angka umum per kelas, bisa diganti dari datasheet. */
const SPK={
 p8:{n:'Speaker 8"',cat:'Titik',t:'box',w:.28,h:.45,d:.27,H:90,V:60,f1:70,f2:18000,spl:112},
 p12:{n:'Speaker 12"',cat:'Titik',t:'box',w:.38,h:.62,d:.36,H:90,V:60,f1:55,f2:18000,spl:122},
 p15:{n:'Speaker 15"',cat:'Titik',t:'box',w:.45,h:.72,d:.42,H:90,V:50,f1:47,f2:18000,spl:124},
 p215:{n:'Speaker 2 × 15"',cat:'Titik',t:'box',w:.52,h:1.25,d:.5,H:90,V:50,f1:42,f2:18000,spl:128},
 horn:{n:'Horn jarak jauh',cat:'Titik',t:'box',w:.65,h:.95,d:.7,H:60,V:40,f1:60,f2:16000,spl:131},
 col:{n:'Kolom',cat:'Titik',t:'box',w:.16,h:2,d:.2,H:120,V:20,f1:60,f2:17000,spl:117},
 las:{n:'Line array kecil (2 × 6,5")',cat:'Line array',t:'la',w:.62,h:.21,d:.42,H:100,V:10,f1:65,f2:18000,spl:122,el:6},
 lam:{n:'Line array sedang (2 × 8")',cat:'Line array',t:'la',w:.8,h:.25,d:.48,H:100,V:10,f1:58,f2:18000,spl:126,el:8},
 lal:{n:'Line array besar (2 × 12")',cat:'Line array',t:'la',w:1.2,h:.36,d:.56,H:90,V:8,f1:48,f2:18000,spl:131,el:10},
 s15:{n:'Subwoofer 15"',cat:'Subwoofer',t:'sub',w:.5,h:.6,d:.6,H:360,V:360,f1:42,f2:150,spl:124},
 s18:{n:'Subwoofer 18"',cat:'Subwoofer',t:'sub',w:.6,h:.7,d:.72,H:360,V:360,f1:35,f2:140,spl:128},
 s218:{n:'Subwoofer 2 × 18"',cat:'Subwoofer',t:'sub',w:1.1,h:.6,d:.8,H:360,V:360,f1:32,f2:130,spl:134},
 scar:{n:'Subwoofer kardioid 18"',cat:'Subwoofer',t:'sub',w:.6,h:.95,d:.8,H:360,V:360,f1:36,f2:130,spl:130,card:1},
 fill:{n:'Front fill',cat:'Pengisi',t:'box',w:.32,h:.19,d:.2,H:110,V:70,f1:110,f2:18000,spl:110},
 mon:{n:'Monitor lantai 12"',cat:'Pengisi',t:'box',w:.55,h:.36,d:.42,H:70,V:70,f1:65,f2:17000,spl:121,rx:-40},
 side:{n:'Side fill 15"',cat:'Pengisi',t:'box',w:.45,h:.72,d:.42,H:70,V:60,f1:50,f2:17000,spl:125},
 ceil:{n:'Speaker plafon 6"',cat:'Pengisi',t:'box',w:.24,h:.24,d:.16,H:110,V:110,f1:75,f2:17000,spl:103,rx:90}};
const SCAT=['Titik','Line array','Subwoofer','Pengisi'];

/* speaker dari MixBeam hanya berupa kotak: jenis ditebak dari ukuran dan letaknya, lalu bisa diganti */
function spGuess(o){const out=Math.abs(o.x)<.6?'MONO':o.x<0?'L':'R',sp=t=>({t,out,g:0,dl:0,pol:0,hp:0,lp:0,mute:0});
  if(o.h>=2.4){const s=sp('lal');s.n=Math.max(2,Math.round(o.h/.36));s.tl=2;s.sy=1;return s}
  if(o.h<=.75&&o.w>o.h)return{...sp('s18'),out:'SUB'};if(o.h>=1.7&&o.w<.35)return sp('col');return sp(o.h>1?'p215':o.h>.68?'p15':o.h>.5?'p12':'p8')}
const spOf=o=>o.sp||(o.sp=spGuess(o));
/* angka model setelah diganti pengguna */
const spM=s=>{const b=SPK[s.t]||SPK.p12;return s.x?{...b,...s.x}:b};
const isLA=o=>o.k==='speaker'&&spM(spOf(o)).t==='la';
const spLA=s=>{const n=clamp(s.n|0||4,1,24),a=[];let p=s.tl||0;for(let i=0;i<n;i++){a.push(p);p+=s.sp_?.[i]??s.sy??1}return a};
function spSize(o){const s=spOf(o),m=spM(s);o.w=m.w;o.d=m.d;o.h=r3(m.t==='la'?m.h*spLA(s).length:m.h)}
/* tiap boks line array: titik tengah dan arah */
function laBoxes(o){const s=spOf(o),m=spM(s),e=o.h/spLA(s).length,B=m3(o.ry||0,0),P=[o.x,o.y,o.z];let y=o.h,z=0;return spLA(s).map(a=>{const C=Math.cos(a*RAD),Z=Math.sin(a*RAD),M=m3(o.ry||0,a),c=at(P,B,[0,y-C*e/2,z-Z*e/2]);y-=C*e;z-=Z*e;return{m:M,c,e}})}

/* ---- sumber bunyi ---- */
const C0=343,BND=[63,125,250,500,1000,2000,4000,8000],NF=24,FQ=new Float32Array(NF),AIRB=[.0001,.0003,.0011,.0028,.005,.009,.0229,.0766],AWB=[-26.2,-16.1,-8.6,-3.2,0,1.2,1,-1.1];
for(let i=0;i<NF;i++)FQ[i]=BND[i/3|0]*Math.pow(2,(i%3-1)/3);
const airAt=f=>{const x=clamp(Math.log2(f/63),0,7),i=Math.min(6,x|0);return Math.exp(lerp(Math.log(AIRB[i]),Math.log(AIRB[i+1]),x-i))};
const AB=Float32Array.from(FQ,airAt);
const dB=x=>x>0?20*Math.log10(x):-200,lin=d=>Math.pow(10,d/20);
/* tepi rentang kerja boks dan crossover, 24 dB/oktaf */
const edge=(f,f1,f2)=>1/Math.sqrt((1+Math.pow(f1/f,8))*(1+Math.pow(f/f2,8)));
/* lebar pancaran melebar di bawah frekuensi kendali, yang ditentukan ukuran boks */
function beamW(nom,size,f){if(nom>=360)return 360;const fc=1e6/(nom*size*39.37);return Math.min(360,f>=fc?nom:nom*fc/f)}
function sources(){const R_=[];for(const o of S.obj){if(o.k!=='speaker'||o.hd)continue;const s=spOf(o),m=spM(s);if(s.mute)continue;const gain=m.spl+(s.g||0),op=outOf(s.out),mk=(p,M,h)=>({o,m,out:s.out,p,r:M.slice(0,3),u:M.slice(3,6),f:M.slice(6),dl:((s.dl||0)+op.dl)/1000,pol:(s.pol?-1:1)*(op.pol?-1:1),h,lv:gain,hp:s.hp||0,lp:s.lp||0});
    if(m.t==='la')for(const b of laBoxes(o))R_.push(mk(b.c.map((v,i)=>v+b.m[6+i]*o.d/2),b.m,b.e));else{const M=m3(o.ry||0,o.rx||0);R_.push(mk(at([o.x,o.y,o.z],M,[0,o.h/2,o.d/2]),M,o.h))}}return R_}
function srcF(q,f){const m=q.m,bh=beamW(m.H,m.w,f),bv=beamW(m.V,q.h,f),k=b=>b>=360?0:6/Math.pow(b/2*RAD,2)*Math.min(1,(360-b)/60);
  return{a:lin(q.lv)*edge(f,m.f1,m.f2)*(q.hp?edge(f,q.hp,1e9):1)*(q.lp?edge(f,1e-3,q.lp):1)*q.pol,h:k(bh),v:k(bv),Q:Math.max(1,180/((Math.asin(Math.sin(Math.min(bh,180)/2*RAD)*Math.sin(Math.min(bv,180)/2*RAD))||1e-3)/RAD))*(m.card?2:1)}}
const CAP=28;
/* redaman arah dalam dB untuk satu titik; H dan V dalam radian kuadrat */
function offAxis(q,x,y,z,r){const X=x*q.r[0]+y*q.r[1]+z*q.r[2],Y=x*q.u[0]+y*q.u[1]+z*q.u[2],Z=x*q.f[0]+y*q.f[1]+z*q.f[2],h=Math.atan2(X,Z),v=Math.atan2(Y,Math.hypot(X,Z));return[h*h,v*v,q.m.card?Math.min(18,-20*Math.log10(.5+.5*Z/r+1e-4)):0]}

/* ---- bidang ukur: area penonton, lantai panggung, potongan samping ---- */
const AK={on:1,met:'A',band:4,step:1,auto:1,lo:75,hi:105,op:.82,deck:0,cut:0,cutX:0,phase:'auto',rev:1,rt:1.2,live:0,crowd:1,cone:1,mics:[],mic:0,sf:[],N:0,H:{},outs:[],val:null,stat:null,ms:0};
const earH=o=>o.au==='seat'||o.au==='table'?1.2:1.6;
/* bangku atau meja di atas lantai panggung (gereja, jamuan): lantai mulai dari baris itu ke depan ikut dihitung sebagai area penonton */
function deckAud(){const s=S.stage,q=S.obj.filter(o=>(o.k==='pew'||o.k==='table')&&!o.hd&&(o.y||0)<.05&&onDeck(o.x,o.z));if(q.length<2)return null;const z0=Math.max(-s.d/2,Math.min(...q.map(o=>o.z-(o.k==='pew'?.45:(o.d||1.5)/2+.6))));return s.d/2-z0<.8?null:{z0,x0:-s.w/2,x1:s.w/2,z1:s.d/2,y:1.2}}
function planes(){const v=S.venue,s=S.stage,P=[],A=S.obj.filter(o=>isA(o)&&!o.hd),k=deckAud();if(k)P.push({o:[k.x0,k.y,k.z0],u:[k.x1-k.x0,0,0],v:[0,0,k.z1-k.z0],W:k.x1-k.x0,D:k.z1-k.z0,aud:1,dk:1});
  for(const o of A){const m=m3(o.ry||0,0),c=[o.x,o.y+earH(o),o.z],rk=o.au==='seat'?(o.rk||0)*(o.d/.9-1):0,a=at(c,m,[-o.w/2,0,-o.d/2]),b=at(c,m,[o.w/2,0,-o.d/2]),e=at(c,m,[-o.w/2,rk,o.d/2]);P.push({o:a,u:b.map((x,i)=>x-a[i]),v:e.map((x,i)=>x-a[i]),W:o.w,D:o.d,aud:1})}
  if(!A.length){const y=-(s.sh||0)+1.6,x0=v.on?v.x0:-s.w/2-4,x1=v.on?v.x1:s.w/2+4,z0=s.d/2+.5,z1=v.on?Math.max(z0+2,v.z1):z0+20;P.push({o:[x0,y,z0],u:[x1-x0,0,0],v:[0,0,z1-z0],W:x1-x0,D:z1-z0,aud:1})}
  if(AK.deck)P.push({o:[-s.w/2,1.6,-s.d/2],u:[s.w,0,0],v:[0,0,s.d],W:s.w,D:s.d,deck:1});
  if(AK.cut){const y=-(s.sh||0),z0=v.on?v.z0:-s.d/2-2,z1=v.on?v.z1:s.d/2+22,h=v.on?v.h:s.h+3;P.push({o:[AK.cutX,h,z0],u:[0,0,z1-z0],v:[0,y-h,0],W:z1-z0,D:h-y,cut:1})}
  return P}
function roomA(){const v=S.venue;if(!AK.rev||!v.on||v.out)return 0;return .161*(v.x1-v.x0)*(v.z1-v.z0)*(v.h+(S.stage.sh||0))/Math.max(.2,AK.rt)}
const TB=4096,CT=new Float32Array(TB+1),ST=new Float32Array(TB+1);for(let i=0;i<=TB;i++){CT[i]=Math.cos(i/TB*TAU);ST[i]=Math.sin(i/TB*TAU)}
/* respons tiap output mixer di tiap titik. Disimpan terpisah, jadi fader dan EQ langsung mengubah peta tanpa menghitung ulang. */
function solve_(pts,N,src){const H={};let i=0;const re=new Float32Array(NF),im=new Float32Array(NF),all=AK.phase==='all',none=AK.phase==='off';
  while(i<src.length){const o=src[i].o,out=src[i].out,G_=[];while(i<src.length&&src[i].o===o)G_.push(src[i++]);const K=H[out]||(H[out]={re:new Float32Array(N*NF),im:new Float32Array(N*NF),en:new Float32Array(N*NF),W:new Float32Array(8)});
    const T_=G_.map(q=>{const F=Array.from(FQ,f=>srcF(q,f));F.forEach((x,k)=>K.W[k/3|0]+=x.a*x.a/x.Q/3);return{q,a:Float32Array.from(F,x=>x.a),h:Float32Array.from(F,x=>x.h),v:Float32Array.from(F,x=>x.v)}});
    for(let p=0;p<N;p++){re.fill(0);im.fill(0);const px=pts[p*3],py=pts[p*3+1],pz=pts[p*3+2];
      for(const{q,a,h,v}of T_){const x=px-q.p[0],y=py-q.p[1],z=pz-q.p[2],r=Math.max(.3,Math.sqrt(x*x+y*y+z*z)),[h2,v2,cd]=offAxis(q,x,y,z,r),t=r/C0+q.dl;
        for(let f=0;f<NF;f++){let at_=h2*h[f]+v2*v[f];if(at_>CAP)at_=CAP;const g=a[f]/r*Math.exp(-.1151293*(at_+cd+AB[f]*r)),c=FQ[f]*t,j=((c-Math.floor(c))*TB)|0;re[f]+=g*CT[j];im[f]-=g*ST[j]}}
      const k=p*NF;for(let f=0;f<NF;f++){if(all||!none&&FQ[f]<200){K.re[k+f]+=re[f];K.im[k+f]+=im[f]}else K.en[k+f]+=re[f]*re[f]+im[f]*im[f]}}}
  return H}
function calc(coarse){const t0=performance.now(),src=sources(),P=planes(),ar=P.reduce((s,p)=>s+p.W*p.D,0)||1,q=Math.max(.2,Math.sqrt(ar/(coarse?700:3600))),v=S.venue;let N=0;
  for(const p of P){p.nu=clamp(Math.round(p.W/q)+1,2,160);p.nv=clamp(Math.round(p.D/q)+1,2,160);p.i=N;N+=p.nu*p.nv}
  const pts=new Float32Array(N*3),ok=new Uint8Array(N);for(const p of P)for(let j=0;j<p.nv;j++)for(let i=0;i<p.nu;i++){const k=p.i+j*p.nu+i,a=(i+.5)/p.nu,b=(j+.5)/p.nv;for(let c=0;c<3;c++)pts[k*3+c]=p.o[c]+p.u[c]*a+p.v[c]*b;const x=pts[k*3],z=pts[k*3+2];ok[k]=p.aud?(p.dk?onDeck(x,z):!onDeck(x,z))&&(!v.on||x>=v.x0&&x<=v.x1&&z>=v.z0&&z<=v.z1)?1:0:1}
  AK.sf=P;AK.pts=pts;AK.ok=ok;AK.N=N;AK.H=solve_(pts,N,src);AK.src=src;AK.mres=micSolve(src);AK.ms=performance.now()-t0;evalMap()}

/* ---- dari level mixer ke dB SPL ---- */
/* amplitudo tiap output per frekuensi: pink noise lewat fader dan EQ, atau sinyal yang benar-benar keluar dari mixer */
function levels(){const L={};for(const k in AK.H){const a=L[k]=new Float32Array(NF);if(AK.live&&AE.ctx){const b=AE.bands(k);for(let f=0;f<NF;f++)a[f]=b[f/3|0]*.5774}else{const lv=X.test.lv-10-4.771;for(let f=0;f<NF;f++)a[f]=lin(lv+outMag(k,FQ[f]))}}return L}
function evalAt(H,L,p,k0,A,E,D_){/* energi langsung per pita ke E, gema ke D_ */const ks=Object.keys(H);for(let b=0;b<8;b++){let e=0;for(let j=0;j<3;j++){const f=b*3+j,k=k0+f;let x=0,y=0;for(const o of ks){const h=H[o],a=L[o][f];x+=a*h.re[k];y+=a*h.im[k];e+=a*a*h.en[k]}e+=x*x+y*y}E[b]=e;D_[b]=0;if(A)for(const o of ks){const a=L[o];D_[b]+=(a[b*3]**2+a[b*3+1]**2+a[b*3+2]**2)*H[o].W[b]*16*Math.PI/A}}}
const AWL=AWB.map(d=>Math.pow(10,d/10));
function metric(E,D_){if(AK.met==='B')return 10*Math.log10(E[AK.band]+D_[AK.band]+1e-12);if(AK.met==='C'){let d=0,l=0;const k=Math.exp(-13.8155*.05/AK.rt);for(let b=3;b<7;b++){d+=E[b]+D_[b]*(1-k);l+=D_[b]*k}return clamp(10*Math.log10(d/(l+d*1e-3+1e-12)),-12,30)}let s=0;for(let b=0;b<8;b++)s+=(E[b]+D_[b])*(AK.met==='A'?AWL[b]:1);return 10*Math.log10(s+1e-12)}
function evalMap(){const N=AK.N;if(!N)return;const L=levels(),A=roomA(),E=new Float64Array(8),D_=new Float64Array(8),v=AK.val&&AK.val.length===N?AK.val:AK.val=new Float32Array(N),st=[];for(let p=0;p<N;p++){if(!AK.ok[p]){v[p]=-99;continue}evalAt(AK.H,L,p,p*NF,A,E,D_);v[p]=metric(E,D_)}
  for(const s of AK.sf)if(s.aud)for(let k=s.i;k<s.i+s.nu*s.nv;k++)if(AK.ok[k])st.push(v[k]);
  if(st.length){const m=st.reduce((a,b)=>a+b,0)/st.length,s=Float32Array.from(st).sort(),at_=q=>s[Math.min(s.length-1,s.length*q|0)];AK.stat={m,lo:at_(.05),hi:at_(.95),mx:s[s.length-1],ok:st.filter(x=>Math.abs(x-at_(.5))<=3).length/st.length,med:at_(.5)};
    if(AK.met==='C'){AK.lo_=-6;AK.hi_=12}else if(AK.auto){const h=Math.ceil((at_(.98)+1)/3)*3;if(!AK.live||AK.hi_===undefined||AK.hi_<40||h>AK.hi_||h<AK.hi_-15){AK.hi_=clamp(h,30,150);AK.lo_=AK.hi_-24}}else{AK.lo_=AK.lo;AK.hi_=Math.max(AK.lo+6,AK.hi)}}
  AK.L=L;AK.up=1;AK.mlv=AK.mres?micLevels(L,A):[]}

/* ---- mic ukur ---- */
const micP=m=>[m.x,m.y,m.z];
function micSolve(src){if(!AK.mics.length)return null;const p=new Float32Array(AK.mics.flatMap(micP));return solve_(p,AK.mics.length,src)}
function micLevels(L,A){return AK.mics.map((m,i)=>{const E=new Float64Array(8),D_=new Float64Array(8);evalAt(AK.mres,L,i,i*NF,A,E,D_);const b=Array.from(E,(e,k)=>10*Math.log10(e+D_[k]+1e-12));let a=0,z=0;E.forEach((e,k)=>{a+=(e+D_[k])*AWL[k];z+=e+D_[k]});return{b,A:10*Math.log10(a+1e-12),Z:10*Math.log10(z+1e-12),sti:sti(E,D_,A)}})}
/* perkiraan STI dari rasio bunyi langsung dan gema saja, tanpa bising ruangan */
function sti(E,D_,A){const F=[.63,1,1.6,2.5,4,6.3,10,12.5],w=[.13,.14,.11,.12,.19,.17,.14];let s=0;for(let b=1;b<8;b++){let t=0;for(const f of F){const g=D_[b]*1/Math.sqrt(1+(TAU*f*AK.rt/13.8155)**2),m=A?(E[b]+g)/(E[b]+D_[b]+1e-20):.99;t+=clamp((10*Math.log10(m/(1-Math.min(m,.9999)))+15)/30)}s+=w[b-1]*t/F.length}return clamp(s)}
/* respons halus di satu mic, fase dihitung penuh */
function micCurve(i){const m=AK.mics[i];if(!m)return null;const src=AK.src||sources(),n=140,R_=[];for(let k=0;k<n;k++){const f=32*Math.pow(16000/32,k/(n-1));let e=0;for(const j of[-.04,0,.04]){const g=f*(1+j);let x=0,y=0;for(const q of src){const dx=m.x-q.p[0],dy=m.y-q.p[1],dz=m.z-q.p[2],r=Math.max(.3,Math.hypot(dx,dy,dz)),F=srcF(q,g),[h2,v2,cd]=offAxis(q,dx,dy,dz,r),a=F.a/r*lin(outMag(q.out,g)-Math.min(CAP,h2*F.h+v2*F.v)-cd-airAt(g)*r),t=g*(r/C0+q.dl)*TAU;x+=a*Math.cos(t);y-=a*Math.sin(t)}e+=(x*x+y*y)/3}R_.push([f,10*Math.log10(e+1e-9)+X.test.lv-14.77])}return R_}
/* kapan bunyi tiap speaker tiba, dan seberapa keras (dB di 1 kHz, atau 80 Hz untuk subwoofer) */
function arrivals(i,obj){const m=obj||AK.mics[i],M=new Map();if(!m)return[];for(const q of sources()){const dx=m.x-q.p[0],dy=m.y-q.p[1],dz=m.z-q.p[2],r=Math.max(.3,Math.hypot(dx,dy,dz)),f=q.m.t==='sub'?80:1000,F=srcF(q,f),[h2,v2,cd]=offAxis(q,dx,dy,dz,r),l=dB(Math.abs(F.a)/r)-Math.min(CAP,h2*F.h+v2*F.v)-cd-airAt(f)*r+outMag(q.out,f)+X.test.lv-10,t=(r/C0+q.dl)*1000,e=M.get(q.o);const hf=srcF(q,8000),hi=q.m.t==='sub'?0:-Math.min(CAP,h2*hf.h+v2*hf.v)-airAt(8000)*r+Math.min(CAP,h2*F.h+v2*F.v);if(!e)M.set(q.o,{o:q.o,t,e:Math.pow(10,l/10),r,hi,out:q.out});else{e.t=Math.min(e.t,t);e.e+=Math.pow(10,l/10);e.hi=Math.max(e.hi,hi)}}return[...M.values()].map(e=>({...e,l:10*Math.log10(e.e)})).sort((a,b)=>a.t-b.t)}
/* geser delay speaker utama supaya semuanya tiba bersamaan di mic; monitor panggung dibiarkan */
function alignMic(){const m=AK.mics[AK.mic];if(!m)return toast('Taruh mic ukur dulu');const A=arrivals(AK.mic).filter(a=>a.out[0]!=='A');if(A.length<2)return toast('Perlu minimal dua speaker utama');mut(()=>{const base=A.map(a=>a.t-(a.o.sp.dl||0)),mx=Math.max(...base);A.forEach((a,i)=>a.o.sp.dl=Math.round((mx-base[i])*100)/100)});toast('Delay disamakan di mic '+(AK.mic+1))}

/* ---- pasang dan arahkan ---- */
/* tinggi telinga di satu titik lantai, atau null bila bukan area penonton */
function earAt(x,z){const A=S.obj.filter(o=>isA(o)&&!o.hd);{const k=deckAud();if(onDeck(x,z))return k&&z>=k.z0?k.y:null}if(!A.length){const v=S.venue;return!v.on||x>v.x0&&x<v.x1&&z>v.z0&&z<v.z1?-(S.stage.sh||0)+1.6:null}for(const o of A){const l=mt(m3(o.ry||0,0),[x-o.x,0,z-o.z]);if(Math.abs(l[0])<=o.w/2&&Math.abs(l[2])<=o.d/2)return o.y+earH(o)+(o.au==='seat'?(o.rk||0)*((l[2]+o.d/2)/.9-.5):0)}return null}
function throwOf(o){const m=m3(o.ry||0,0),R_=[];for(let d=1;d<130;d+=.5){const y=earAt(o.x+m[6]*d,o.z+m[8]*d);if(y!==null)R_.push([d,y])}return R_}
function aimSp(o){const s=spOf(o),m=spM(s),T_=throwOf(o);if(!T_.length||m.t==='sub')return false;const a=T_[0],b=T_[T_.length-1];
  if(m.t==='la'){const n=spLA(s).length,ang=[];for(let i=0;i<n;i++){const y=o.y+o.h*(1-(i+.5)/n),k=n>1?i/(n-1):0,d=b[0]*Math.pow(Math.max(a[0],b[0]*.08)/b[0],k),q=T_.reduce((x,t)=>Math.abs(t[0]-d)<Math.abs(x[0]-d)?t:x);ang.push(Math.atan2(y-q[1],q[0])/RAD)}
    s.tl=Math.round(ang[0]*2)/2;s.sp_=[];let c=s.tl;for(let i=1;i<n;i++){const d=clamp(Math.round((ang[i]-c)*2)/2,0,m.V*1.1);s.sp_.push(d);c+=d}s.sp_.push(0)}
  else{const y=o.y+o.h/2,d=lerp(a[0],b[0],.6),q=T_.reduce((x,t)=>Math.abs(t[0]-d)<Math.abs(x[0]-d)?t:x);o.rx=Math.round(clamp(Math.atan2(y-q[1],q[0])/RAD,-30,60))}return true}
const fl_=(x,z)=>gy(x,z);
function addSp(t,p,sp={}){const m=SPK[t],o=addObj('speaker',{...p});o.sp={t,out:'MONO',g:0,dl:0,pol:0,hp:0,lp:0,mute:0,...(m.t==='la'?{n:m.el,tl:2,sy:1}:{}),...sp};spSize(o);if(m.rx!==undefined&&p.rx===undefined)o.rx=m.rx;return o}
const PA={kecil:['Kecil','Speaker 12" di tiang, 2 subwoofer, 2 monitor'],sedang:['Sedang','Line array kecil, 4 subwoofer, front fill, monitor'],besar:['Besar','Line array besar, 8 subwoofer, front fill, delay, monitor']};
function autoPA(z){mut(()=>{S.obj=S.obj.filter(o=>o.k!=='speaker');const s=S.stage,v=S.venue,X_=s.w/2+(z==='besar'?1.7:1.2),Z=s.d/2-.1,D=S.obj.filter(o=>isA(o)&&!o.hd).reduce((m,o)=>Math.max(m,aabb([o])[1][2]),0)||(v.on?v.z1:Z+20),top=Math.min(s.h+.3,v.on?v.h-.4:99),mains=[];
    for(const q of[-1,1]){const x=q*X_,f=fl_(x,Z),out=q<0?'L':'R',lx=v.on?clamp(x,v.x0+.8,v.x1-.8):x;
      if(z==='kecil'){mains.push(addSp('p12',{x:lx,y:f+1.75,z:Z,ry:-q*5,n:'Utama '+out},{out,hp:90}));addSp('s18',{x:lx,y:f,z:Z+.6},{out:'SUB',lp:90})}
      else{const t=z==='besar'?'lal':'las',m=SPK[t],n=z==='besar'?clamp(Math.round((D-Z)/4),6,14):clamp(Math.round((D-Z)/4),4,10),h=m.h*n,y=Math.max(f+(z==='besar'?1.4:1.3),top-h);mains.push(addSp(t,{x:lx,y:r3(y),z:Z,ry:-q*4,n:'Array '+out},{out,hp:80,n}));
        const k=z==='besar'?4:2;for(let i=0;i<k;i++)addSp(z==='besar'?'s218':'s18',{x:r3(lx-q*.1+((i%2)-.5)*(z==='besar'?1.15:.65)),y:r3(f+(i>>1)*.6),z:Z+.9},{out:'SUB',lp:80})}}
    if(z!=='kecil'){const n=z==='besar'?4:2;for(let i=0;i<n;i++){const x=r3(((i+.5)/n-.5)*s.w*.8);addSp('fill',{x,y:s.sh>.3?0:.9,z:r3(s.d/2-.15),rx:s.sh>.3?8:0,n:'Front fill '+(i+1)},{out:'MONO',g:-9,hp:120})}
      if(z==='besar'&&D-Z>30)for(const q of[-1,1]){const x=q*Math.min(s.w*.7,v.on?(v.x1-v.x0)*.3:99),zz=r3(Z+(D-Z)*.58),o=addSp('las',{x:r3(x),y:r3(fl_(x,zz)+3.6),z:zz,n:'Delay '+(q<0?'L':'R')},{out:q<0?'L':'R',g:-6,hp:100,n:6})}}
    mains.forEach(aimSp);S.obj.filter(o=>/^Delay /.test(o.n||'')).forEach(aimSp);
    /* delay: samakan dengan speaker utama terdekat, tepat di depan pengisi */
    for(const o of S.obj)if(/^(Delay|Front fill) /.test(o.n||'')){const d=/^D/.test(o.n)?9:2.5,p=[o.x,earAt(o.x,o.z+d)??1.6,o.z+d],A=mains.map(m=>Math.hypot(m.x-p[0],m.y+m.h/2-p[1],m.z-p[2])),me=Math.hypot(o.x-p[0],o.y+o.h/2-p[1],o.z-p[2]);o.sp.dl=Math.max(0,Math.round((Math.min(...A)-me)/C0*1e5)/100)}
    const men=S.obj.filter(o=>o.k==='person'&&onDeck(o.x,o.z)).sort((a,b)=>b.z-a.z).slice(0,z==='besar'?4:3),P_=men.length?men:[{x:0,z:s.d*.1}];P_.forEach((o,i)=>addSp('mon',{x:r3(o.x),y:o.y||0,z:r3(Math.min(s.d/2-.3,o.z+1.25)),ry:180,n:'Monitor '+(i+1)},{out:'A'+(i+1),g:-8,hp:90}));sel.clear()});toast('PA '+PA[z][0].toLowerCase()+' terpasang dan sudah diarahkan ke penonton')}

/* ---- gambar peta di dalam simulasi 3D MixBeam ---- */
const turbo=x=>{x=clamp(x);const p=(a,b,c,d,e,f)=>clamp(a+x*(b+x*(c+x*(d+x*(e+x*f)))));return[p(.13572138,4.6153926,-42.66032258,132.13108234,-152.94239396,59.28637943),p(.09140261,2.19418839,4.84296658,-14.18503333,4.27729857,2.82956604),p(.1066733,12.64194608,-60.58204836,110.36276771,-89.90310912,27.34824973)]};
const VSM=`#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec2 t;uniform mat4 uVP;out vec2 q;void main(){q=t;gl_Position=uVP*vec4(p,1);}`,FSM=`#version 300 es
precision highp float;in vec2 q;out vec4 o;uniform sampler2D uM;uniform float uN,uO;
vec3 turbo(float x){vec4 v=vec4(1,x,x*x,x*x*x);vec2 w=v.zw*v.z;return clamp(vec3(dot(v,vec4(.13572138,4.6153926,-42.66032258,132.13108234))+dot(w,vec2(-152.94239396,59.28637943)),dot(v,vec4(.09140261,2.19418839,4.84296658,-14.18503333))+dot(w,vec2(4.27729857,2.82956604)),dot(v,vec4(.1066733,12.64194608,-60.58204836,110.36276771))+dot(w,vec2(-89.90310912,27.34824973))),0.,1.);}
void main(){vec4 m=texture(uM,q);if(m.a<.5)discard;float x=m.r/m.a;vec3 c;if(uN>.5){float s=x*uN,k=floor(min(s,uN-.01));c=turbo((k+.5)/uN);float d=abs(fract(s+.5)-.5)/max(fwidth(s),1e-4);if(s>.4&&s<uN-.4)c*=mix(.62,1.,smoothstep(.4,1.3,d));}else c=turbo(x);o=vec4(c*uO,uO);}`;
const MG={g:null};
function mapGL(){const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x},p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,VSM));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,FSM));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const v=gl.createVertexArray(),b=gl.createBuffer();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.FLOAT,false,20,12);const u={};for(const n of['uVP','uM','uN','uO'])u[n]=gl.getUniformLocation(p,n);return{ctx:G,p,v,b,u,tx:[]}}
window.simHook=C=>{if(!AK.on||!AK.val||!AK.sf.length)return;if(MG.g?.ctx!==G)MG.g=mapGL();const g=MG.g;gl.activeTexture(gl.TEXTURE2);
  if(AK.up){AK.up=0;const lo=AK.lo_,k=255/(AK.hi_-AK.lo_);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);AK.sf.forEach((s,i)=>{const n=s.nu*s.nv,d=new Uint8Array(n*4);for(let j=0;j<n;j++)if(AK.ok[s.i+j]){d[j*4]=clamp((AK.val[s.i+j]-lo)*k,0,255);d[j*4+3]=255}let t=g.tx[i];if(!t)t=g.tx[i]=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,s.nu,s.nv,0,gl.RGBA,gl.UNSIGNED_BYTE,d);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b)})}
  gl.useProgram(g.p);gl.uniformMatrix4fv(g.u.uVP,false,C.vp);gl.uniform1i(g.u.uM,2);gl.uniform1f(g.u.uN,AK.step?Math.round((AK.hi_-AK.lo_)/3):0);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.bindVertexArray(g.v);gl.bindBuffer(gl.ARRAY_BUFFER,g.b);
  AK.sf.forEach((s,i)=>{if(!g.tx[i])return;const P=(a,b)=>[...s.o.map((o,j)=>o+s.u[j]*a+s.v[j]*b),a,b];gl.uniform1f(g.u.uO,s.cut?AK.op*.8:AK.op);gl.bindTexture(gl.TEXTURE_2D,g.tx[i]);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([...P(0,0),...P(1,0),...P(1,1),...P(0,0),...P(1,1),...P(0,1)]),gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,6)});gl.activeTexture(gl.TEXTURE0)};

/* ---- speaker digambar sesuai jenisnya; benda lain tetap memakai gambar MixBeam ---- */
{const base=drawObj;drawObj=function(o,B,Y,scr){if(o.k!=='speaker'||o.hd)return base(o,B,Y,scr);const s=spOf(o),m=spM(s),c=o.c?hex2(o.c).map(v=>v*v*.8+.01):s.mute?[.16,.03,.04]:[.15,.145,.16],gr=[.3,.29,.31],on=!s.mute;
    if(m.t==='la'){const L=laBoxes(o),t=L[0],M0=m3(o.ry||0,0);for(const b of L){part(B,b.m,b.c,[o.w,b.e*.93,o.d],c);part(B,b.m,b.c.map((v,i)=>v+b.m[6+i]*(o.d/2+.006)),[o.w*.94,b.e*.8,.012],gr);part(B,b.m,b.c.map((v,i)=>v+b.m[6+i]*(o.d/2+.014)),[o.w*.2,b.e*.72,.01],on?[.5,.1,.2]:gr)}const p=t.c.map((v,i)=>v+t.m[3+i]*t.e*.62);part(B,t.m,p,[o.w*.7,.05,o.d*1.1],MET);const y1=Math.max(S.stage.h,p[1]+.4);if(p[1]>2.2)for(const x of[-1,1]){const q=at(p,M0,[x*o.w*.28,0,0]);part(Y,I3,[q[0],(q[1]+y1)/2,q[2]],[.02,y1-q[1],.02],MET)}return}
    const M=om(o),p=[o.x,o.y,o.z],bx=(v,z,q)=>part(B,M,at(p,M,v),z,q),face=[M[0],M[1],M[2],M[6],M[7],M[8],-M[3],-M[4],-M[5]],cone=(x,y,r)=>part(Y,face,at(p,M,[x,y,o.d/2+.004]),[r,.02,r],gr);
    bx([0,o.h/2,0],[o.w,o.h,o.d],c);if(m.t==='sub'){if(o.w>.95)for(const x of[-.24,.24])cone(x*o.w,o.h/2,Math.min(o.h*.85,o.w*.45));else cone(0,o.h*.5,Math.min(o.w,o.h)*.84)}else if(s.t==='col'){for(let i=0;i<10;i++)cone(0,o.h*(.35+i*.065),o.w*.62)}else{cone(0,o.h*.34,Math.min(o.w,o.h*.62)*.84);if(o.h>1)cone(0,o.h*.68,o.w*.8);bx([0,o.h*(o.h>1?.91:.8),o.d/2+.006],[o.w*.62,o.h*.2,.012],on?[.42,.08,.17]:gr)}
    const f=gy(o.x,o.z),k=o.y-f;if(m.t==='box'&&!isA(o)&&k>.5&&k<2.7&&!(o.rx>45)&&s.t!=='fill'){part(Y,I3,[o.x,f+k/2,o.z],[.045,k,.045],MET);for(let i=0;i<3;i++){const a=i/3*TAU;part(B,m3(a/RAD,0),[o.x+Math.sin(a)*.22,f+.03,o.z+Math.cos(a)*.22],[.03,.03,.46],MET)}}}}
{const b=om;om=function(o){return o&&o.k==='speaker'&&isLA(o)?m3(o.ry||0,0):b(o)}}
{const b=crowd;crowd=()=>AK.crowd?b():null}
