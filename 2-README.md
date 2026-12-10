# vendor/ - Three.js lokal

Letakkan file **three.module.js** (Three.js r160) di folder ini:

    bash vendor/ambil-three.sh

atau unduh manual dari
https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js lalu simpan sebagai `vendor/three.module.js`.

Jika file ini belum ada, game otomatis memuat Three.js dari CDN jsDelivr (butuh internet).
Jika keduanya gagal, game tetap jalan memakai kanvas 2D biasa.
