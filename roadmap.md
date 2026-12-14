# Beranda: garis searchbar, kartu, dan box 3D kembali abu default (14 Des)
- [x] Outline searchbar dikembalikan ke abu default 1px (var(--border)) di mode terang dan gelap; semua garis pemisah kartu akun (sekat tengah, atas Poin/Voucher, antara Poin dan Voucher, atas riwayat SPK) kembali ke border-border; garis tepi kotak miring 3D kembali ke hsl(var(--border)). Akun masuk diperiksa pada 393px di kedua tema: keenam garis terukur rgb(220,223,228) di terang dan rgb(46,46,46) di gelap, tebal 1px, tanpa overflow, teks utuh; build OK. Posisi header 9px/9px, jarak banner, dan katalog tidak diubah; belum dipublish.


# Beranda: latar kotak 3D ikon sama dengan kartu akun (14 Des)
- [x] Latar isi kotak miring 3D (.svc3d-tile) diganti dari hsl(var(--muted)) menjadi hsl(var(--card)) di mode terang dan gelap, sehingga sama persis dengan permukaan kartu informasi akun. Akun masuk diperiksa pada 393px di kedua tema: latar kotak terukur rgb(255,255,255) di terang dan rgb(15,15,15) di gelap, identik dengan latar kartu; garis tepi abu 1px, bayangan, kemiringan, posisi label, dan jarak ke banner tidak berubah; tanpa overflow horizontal; build OK. Belum dipublish.
