# Beranda: garis searchbar, kartu, dan box 3D kembali abu default (14 Des)
- [x] Outline searchbar dikembalikan ke abu default 1px (var(--border)) di mode terang dan gelap; semua garis pemisah kartu akun (sekat tengah, atas Poin/Voucher, antara Poin dan Voucher, atas riwayat SPK) kembali ke border-border; garis tepi kotak miring 3D kembali ke hsl(var(--border)). Akun masuk diperiksa pada 393px di kedua tema: keenam garis terukur rgb(220,223,228) di terang dan rgb(46,46,46) di gelap, tebal 1px, tanpa overflow, teks utuh; build OK. Posisi header 9px/9px, jarak banner, dan katalog tidak diubah; belum dipublish.


# Beranda: latar kotak 3D ikon sama dengan kartu akun (14 Des)
- [x] Latar isi kotak miring 3D (.svc3d-tile) diganti dari hsl(var(--muted)) menjadi hsl(var(--card)) di mode terang dan gelap, sehingga sama persis dengan permukaan kartu informasi akun. Akun masuk diperiksa pada 393px di kedua tema: latar kotak terukur rgb(255,255,255) di terang dan rgb(15,15,15) di gelap, identik dengan latar kartu; garis tepi abu 1px, bayangan, kemiringan, posisi label, dan jarak ke banner tidak berubah; tanpa overflow horizontal; build OK. Belum dipublish.


# Navbar bawah: mode gelap jadi gelap, aktif putih, tidak aktif abu (14 Des)
- [x] Dock navigasi bawah tidak lagi memaksa permukaan terang di mode gelap: latar jadi kaca gelap, ikon yang tidak aktif abu, ikon + label tab aktif putih. File: src/index.css (blok aturan html.dark body nav[aria-label="Navigasi utama"]). Akun masuk diperiksa pada 393px di Beranda dan Katalog: latar dock rgb(20,20,20 / .86), ikon tidak aktif rgb(148,155,168), tab aktif rgb(255,255,255) dengan pil putih 12%; mode terang tidak berubah (dock putih, ikon gelap); build OK. Tombol plus merah, urutan menu, rute, dan tombol 3D ikon tidak disentuh; belum dipublish.


# Navbar mode terang abu-abu & bayangan halus pada kotak 3D ikon (14 Des)
- [x] Tombol navigasi bawah yang bukan halaman terbuka kini berwarna abu-abu netral di mode terang (hsl(var(--muted-foreground))), tab aktif tetap hitam kontras dengan pilnya; kotak miring 3D ikon mendapat bayangan halus tipis senada kartu akun (0 10px 26px -14px hsl(0 0% 0% / .3)). File: src/index.css. Akun masuk diperiksa pada 393px di kedua tema: terang — ikon tidak aktif rgb(92,99,112), tab aktif rgb(26,29,35) di atas pil rgba(26,29,35,.1); gelap — tidak aktif rgb(148,155,168), aktif putih di atas pil putih 12%; bayangan kotak terukur sama di kedua tema, latar kotak tetap putih/gelap, garis tepi abu 1px; tanpa overflow horizontal, teks utuh; build OK. Kemiringan & ukuran kotak, posisi label, tombol plus merah, dan rute tidak diubah; belum dipublish.
