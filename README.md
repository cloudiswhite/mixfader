# MixFader

Mixer audio profesional di browser dengan simulasi coverage speaker di panggung 3D MixBeam.

## Menjalankan
Buka `index.html` di Chrome atau Edge. Untuk input mic, MIDI, dan sambungan langsung ke MixBeam, buka lewat alamat web (misalnya GitHub Pages) dan taruh folder `mixfader` sejajar dengan `mixbeam`.

## Isi
- `sim.js`: mesin simulasi, diambil otomatis dari MixBeam. Jangan diubah langsung. Perbarui dengan `node alat/ambil-simulasi.js ../mixbeam/index.html`.
- `akustik.js`: jenis speaker, perhitungan coverage, mic ukur, pemasangan PA otomatis.
- `mixer.js`: jenis mixer (`MODELS`), EQ, dinamika, efek, dan mesin audio.
- `ui.js`, `app.css`, `index.html`: antarmuka.

## Batas perhitungan
Data speaker bawaan adalah nilai umum per kelas, bukan data merek tertentu. Pantulan dinding satu per satu, halangan benda, dan geseran fase dari filter tidak dihitung. Jangan dipakai sebagai satu-satunya dasar untuk rigging atau keselamatan pendengaran.

## Belum ada
Mengendalikan konsol sungguhan lewat jaringan. Pilihan jenis mixer mengatur susunan kanal dan bus di aplikasi ini saja.
