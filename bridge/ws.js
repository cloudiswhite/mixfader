'use strict';
/* bingkai WebSocket seperlunya, dipakai untuk browser (server) dan Soundcraft Ui (klien) */
const crypto=require('crypto');
function frame(d,op=1,mask=0){const p=Buffer.isBuffer(d)?d:Buffer.from(d),n=p.length,m=mask?128:0;let h;if(n<126)h=Buffer.from([128|op,m|n]);else if(n<65536){h=Buffer.alloc(4);h[0]=128|op;h[1]=m|126;h.writeUInt16BE(n,2)}else{h=Buffer.alloc(10);h[0]=128|op;h[1]=m|127;h.writeUInt32BE(n,6)}
  if(!mask)return Buffer.concat([h,p]);const k=crypto.randomBytes(4),q=Buffer.from(p);for(let i=0;i<n;i++)q[i]^=k[i&3];return Buffer.concat([h,k,q])}
class Frames{constructor(cb,masked){this.b=Buffer.alloc(0);this.cb=cb;this.mk=masked;this.p=null}
  push(c){this.b=Buffer.concat([this.b,c]);for(;;){const b=this.b;if(b.length<2)return true;const fin=b[0]&128,op=b[0]&15,mk=b[1]&128;let n=b[1]&127,p=2;if(n===126){if(b.length<4)return true;n=b.readUInt16BE(2);p=4}else if(n===127){if(b.length<10)return true;if(b.readUInt32BE(2))return false;n=b.readUInt32BE(6);p=10}
      if(n>8e6||this.mk&&!mk)return false;const q=p+(mk?4:0);if(b.length<q+n)return true;const d=Buffer.from(b.subarray(q,q+n));if(mk)for(let i=0;i<n;i++)d[i]^=b[p+(i&3)];this.b=b.subarray(q+n);
      if(op>=8)this.cb(op,d);else{if(op)this.p={op,a:[]};if(!this.p)return false;this.p.a.push(d);if(this.p.a.reduce((s,x)=>s+x.length,0)>8e6)return false;if(fin){const w=this.p;this.p=null;this.cb(w.op,Buffer.concat(w.a))}}}}}
module.exports={frame,Frames};
