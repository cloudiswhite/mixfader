#!/usr/bin/env node
/* Mengambil mesin simulasi panggung langsung dari kode MixBeam, supaya tampilannya di MixFader selalu sama.
   Jalankan lagi setiap kali MixBeam diperbarui:  node alat/ambil-simulasi.js ../mixbeam/index.html */
'use strict';
const fs=require('fs'),path=require('path'),src=fs.readFileSync(process.argv[2]||path.join(__dirname,'../../mixbeam/index.html'),'utf8');
const js=src.slice(src.indexOf("<script>\n'use strict';")+8,src.lastIndexOf('</script>')),parts={};
for(const p of js.split(/(?=^\/\* ={10} )/m)){const m=/^\/\* ={10} (.+?) ={10}/.exec(p);if(m)parts[m[1].trim()]=p}
const take=s=>{const k=Object.keys(parts).find(k=>k.startsWith(s));if(!k)throw Error('Bagian "'+s+'" tidak ada lagi di MixBeam');return parts[k]};
let out=['helpers','fixture library','show state','engine','geometry','autopilot','viewport','stage editor','LED screens','lights follow','venue','layout templates'].map(take).join('');
const line=s=>{const l=take('dialogs').split('\n'),i=l.findIndex(x=>x.startsWith(s));if(i<0)throw Error(s+' tidak ada');return l.slice(i)};
const cl=line('function clean(o)');out+=line('const fname=')[0]+'\n'+cl.join('\n').split(/^\/\* ={10}/m)[0];
const rep=(a,b)=>{if(!out.includes(a))throw Error('Tidak ketemu: '+a);out=out.split(a).join(b)};
rep("'mixbeam-'+k","'mixfader-'+k");rep("'mixbeam-led'","'mixfader-led'");
/* satu titik sisip: peta coverage digambar setelah benda padat, sebelum sorot lampu */
rep('gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);const hz=','if(window.simHook)simHook(C);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);const hz=');
fs.writeFileSync(path.join(__dirname,'../sim.js'),"/* DIBUAT OTOMATIS oleh alat/ambil-simulasi.js dari MixBeam. Jangan diubah di sini. */\n'use strict';\n"+out);
console.log('sim.js',out.length,'bita');
