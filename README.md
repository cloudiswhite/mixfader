# MixFader

Mixer audio profesional di browser dengan simulasi coverage speaker di panggung 3D MixBeam.

## Menjalankan
Buka `index.html` di Chrome atau Edge. Untuk input mic, MIDI, dan sambungan langsung ke MixBeam, buka lewat alamat web (misalnya GitHub Pages) dan taruh folder `mixfader` sejajar dengan `mixbeam`.

## Isi
- `sim.js`: mesin simulasi, diambil otomatis dari MixBeam. Jangan diubah langsung. Perbarui dengan `node alat/ambil-simulasi.js ../mixbeam/index.html`.
- `akustik.js`: jenis speaker, perhitungan coverage, mic ukur, pemasangan PA otomatis.
- `mixer.js`: jenis mixer (`MODELS`), EQ, dinamika, efek, dan mesin audio.
- `ui.js`, `app.css`, `index.html`: antarmuka.
- `sambung.js`: halaman Konsol dan sinkronisasi di sisi browser.
- `bridge/`: program kecil yang menyajikan MixFader dan bicara ke konsol. `konsol.js` berisi protokol tiap merek.

## Batas perhitungan
Data speaker bawaan adalah nilai umum per kelas, bukan data merek tertentu. Pantulan dinding satu per satu, halangan benda, dan geseran fase dari filter tidak dihitung. Jangan dipakai sebagai satu-satunya dasar untuk rigging atau keselamatan pendengaran.

## Menghubungkan ke mixer konsol
1. Pasang Node.js (versi 16 ke atas). Di komputer yang satu jaringan dengan konsol, klik dua kali `bridge/mulai-bridge.bat`.
2. MixFader terbuka di http://localhost:9211/. Tekan **Konsol**, pilih jenisnya, isi IP, lalu **Hubungkan**.

Setelan konsol selalu dibaca dulu. Parameter yang tidak dilaporkan konsol tidak pernah dikirimi nilai, dan mengirim setelan MixFader ke konsol selalu meminta konfirmasi kalau ada yang berbeda. Biarkan jendela bridge terbuka selama show.

| Konsol | Protokol | Yang tersinkron |
|---|---|---|
| Behringer X32, Midas M32 | OSC UDP 10023 | Fader, mute, pan, nama, warna, trim, low cut, gate, EQ, kompresor, send, DCA, mute grup, main |
| Behringer X Air, Midas MR | OSC UDP 10024 | Sama, tanpa trim |
| Yamaha TF, QL/CL, DM3 | TCP 49280 | Fader, mute, pan, nama, send, main, dan DCA serta mute grup (TF, QL/CL) |
| Allen & Heath SQ | NRPN TCP 51325 | Fader, mute, pan, assign LR, send, DCA, mute grup, main |
| Soundcraft Ui | WebSocket 80 | Fader, mute, pan, nama, low cut, EQ, send, VCA, mute grup, main |
| DiGiCo SD/Quantum, S21/S31 | OSC, port diatur di konsol | SD/Quantum: fader, mute, pan, nama, trim, low cut, send, aux, CG. S21/S31: send, nama, pan |

Status on/off per send tidak tampil di MixFader. Meter di layar berasal dari suara di MixFader, bukan dari konsol. Mixer analog seperti MG16XU tidak punya kontrol jaringan.

MixBeam juga tersedia di http://localhost:9211/mixbeam/ supaya bisa diikuti langsung. Kalau lampunya memakai MixBeam Bridge, jalankan bridge itu dengan `--origin http://localhost:9211`.
