# Tombol akun Beranda: kapsul abu-abu
- [x] Empat tombol memakai kapsul abu-abu solid tanpa efek kaca; Ganti dan Lihat riwayat setinggi 24px, teks/ikon riwayat diperkecil. Tujuan klik dan ukuran Poin/Voucher tetap.
- [x] Pemeriksaan browser pada 390/820px di dua tema: empat tombol tanpa gradien/bayangan, sudut kapsul; Ganti/riwayat 24px dan teks 11px. Screenshot diperiksa, dua tes kesejajaran lolos dan build OK. Desktop tidak menampilkan kartu mobile; tujuan klik tidak diubah tetapi tidak diuji ulang.

# Searchbar bersama: lebih ramping
- [x] Tinggi searchbar dan tombol hapus 34px pada Beranda dan Katalog; warna, lebar, ikon, dan fungsi tetap.
- [ ] Pemeriksaan visual Beranda/Katalog di dua tema menunggu browser pengujian tersedia; Chromium bawaan gagal dibuka. Build OK dan diff bersih; fungsi/klik belum teruji dalam browser pada perubahan ini.

# Booking: lokasi dan pilihan jadwal mode gelap
- [x] Warna adaptif Lokasi Servis, pilihan cabang dan rincian jemput; tanggal/jam aktif merah dengan teks putih hanya di mode gelap.
- [ ] Verifikasi visual/klik menunggu Chromium pemeriksaan tersedia: browser gagal dibuka karena executable bawaan tidak ditemukan. Pemeriksaan kode lolos; jangan menyatakan hasil visual teruji.

# Booking: tampilan mode gelap
- [x] Tambahkan warna adaptif mode gelap pada layanan, halaman, ringkasan, kontrol netral, dan bilah bawah; kelas tema terang, tata letak, dan seluruh logika tetap.
- [ ] Verifikasi visual/navigasi pada ponsel, tablet, dan desktop di kedua tema terhambat: Chromium bawaan pemeriksaan tidak tersedia. Skrip pemeriksaan disiapkan, tetapi tidak berhasil membuka browser; jangan menyatakan hasil visual sudah lolos.

# Keranjang: jumlah tetap setelah refresh
- [x] Perbaiki penambahan/jumlah aktif dan antrekan penyimpanan keranjang.
- [x] Tunggu keranjang termuat sebelum sinkronisasi pilihan Booking.
- [x] Empat tes regresi lolos, build OK; akun uji menambah Bronze hingga 3, refresh katalog dan Booking tetap 3, lalu dikurangi menjadi 2 dan refresh tetap 2. Total pada jumlah 3 = Rp 2.025.000; tidak ada error runtime, screenshot diperiksa. Tampilan/pembayaran tidak diubah; belum dipublikasikan.

# Beranda: kartu rekomendasi ringkas dan klik langsung
- [x] Tombol panah dihapus dan seluruh kartu bisa diklik atau diaktifkan dengan keyboard; kartu ponsel memendek dari 96,25 menjadi 74,5px. Tujuh tes lolos, build OK; akun masuk diperiksa pada 393/390/820px di dua tema: lima produk/harga asli tetap, klik membuka detail Bronze, screenshot diperiksa tanpa halaman melebar. Desktop tetap tersembunyi; belum dipublish, pekerjaan lama di luar permintaan ini tidak diubah.

# Semua halaman pelanggan: header solid netral
- [x] Pembatasan rute header netral dihapus dan kelas logo mobile mengikuti tema; 56 pemeriksaan header pada 393/820/1280px dalam dua tema lolos, termasuk Kendaraan Saya, Promo, Loyalti, notifikasi, cashback, pengingat dan pricelist. Detail kendaraan asli, gulir dan kembali ke Beranda juga lolos dalam kedua tema; screenshot diperiksa, sepuluh tes navigasi lolos dan build OK. Konten, kontrol, database dan tampilan desktop tetap; detail pembayaran/booking/servis selesai mewarisi header bersama tetapi belum diuji dengan record tersendiri. Belum dipublish; pekerjaan lama di luar persetujuan ini tidak diubah.

# Semua header mobile: batas membulat dan bayangan Beranda
- [x] Navbar bersama dan header Booking memakai batas bawah 22px serta token bayangan Beranda; permukaan, isi, tombol, proses booking dan desktop tetap. Sepuluh tes navigasi lolos, build OK; 72 pemeriksaan akun masuk pada 390/393/820/1280px termasuk semua tujuh dokumen legal dan detail produk lolos dalam dua tema. Booking tetap fixed saat digulir dan panah kembali ke Beranda; panah produk kembali ke Katalog. Screenshot diperiksa. Header bersama diwarisi pula oleh detail kendaraan, pembayaran manual dan servis selesai; halaman tersebut belum diperiksa dengan record tersendiri. Halaman tanpa Navbar dan header dashboard khusus tidak diubah; pekerjaan lama di luar permintaan ini tetap terpisah, belum dipublish.

# Halaman legal: header kembali ke Akun
- [x] Header seluruh /legal/:slug sama dengan Feedback: satu panah ke /profile, tanpa tautan Kembali ganda; konten, pengaduan, tautan legal dan footer tetap. Delapan tes lolos, build OK; tujuh halaman diperiksa dengan akun masuk pada 393/390/820/1280px dalam dua tema: panah kembali ke Akun, satu h1, tanpa konten tertutup header/overflow/runtime error. Screenshot diperiksa; belum dipublish. Pekerjaan lama di luar persetujuan ini tetap terpisah.

# Feedback: header kembali ke Akun
- [x] Header memakai tampilan detail produk dengan satu panah langsung ke /profile; tautan Kembali ke beranda dihapus, formulir/footer tetap. Tes navigasi lolos, build OK; alur Akun → Kritik & Saran → Feedback → Akun terverifikasi dengan akun masuk pada 393/390/820/1280px di kedua tema, satu h1, tanpa konten tertutup header/overflow/runtime error. Screenshot diperiksa; belum dipublish. Pekerjaan lama di luar persetujuan ini tetap terpisah.

# Beranda: foto dan dasar tombol rekomendasi
- [x] Thumbnail/media foto katalog tampil pada kelima produk; harga tidak melipat dan dasar panah sejajar gambar (<1px). Lima tes lolos, build OK; akun masuk pada 393/390/820px di dua tema terverifikasi tanpa overflow/runtime error, panah membuka detail Bronze; desktop tetap tidak menampilkan bagian mobile. Screenshot diperiksa, kontras nama lama tidak diubah; belum dipublish.

# Beranda: samakan lima rekomendasi dengan kategori Semua
- [x] Services aktif menurut sort_order dengan batas lima dan harga asli: hasil identik dengan lima produk pertama kategori Semua. Empat tes lolos, build OK; 393/390/820px di dua tema menampilkan lima harga merah, panah membuka detail Bronze, tanpa overflow/runtime error; desktop tetap tersembunyi. Screenshot diperiksa; layout tidak diubah dan masalah kontras lama tetap menunggu persetujuan terpisah. Belum dipublish.

# Beranda: kartu rekomendasi auto-fit
- [x] Kartu mengikuti isi dan menampilkan lima produk; tepi kanan panah sejajar kolom nama, jarak media konsisten, tanpa overflow pada 393/390/820px di kedua tema; desktop tetap tersembunyi. Klik ban membuka detail yang sesuai, empat tes lolos, build OK.
- [ ] Screenshot menunjukkan nama produk kurang kontras di tema terang; koreksi warna yang ditimpa gaya global memerlukan persetujuan terpisah, belum diubah. Harga ban tidak tersedia dan tidak dikarang.

# Beranda: harga dan tombol panah rekomendasi
- [x] Harga tersedia tampil merah sejajar panah putih berlatar merah; Lihat semua katalog dihapus. Lima tes lolos, build OK; akun masuk diperiksa pada 393/390/820px di dua tema dan panah membuka detail ban yang sesuai. Harga layanan asli Rp 1.650.000 terukur merah dan sejajar dalam pemeriksaan yang menyembunyikan respons ban saja. Data ban belum memiliki harga, tidak dikarang; pemeriksaan desktop tidak selesai karena bagian ini tidak dirender. Belum dipublish.

# Beranda: pangkas ruang kosong tengah kartu akun
- [x] Spacer bawah baris pelat berkurang 12px dan kartu memendek tepat 12px pada 393/390/820px di dua tema; posisi salam, nama akun, mobil, pelat dan Ganti identik. Kelompok bawah kiri/kanan naik bersama, ukuran tombol, teks dan permukaan tetap; Ganti dan Lihat riwayat bekerja, tanpa overflow/runtime error. Screenshot diperiksa, tujuh tes lolos, build OK; desktop tetap tersembunyi, belum dipublish. Pekerjaan rekomendasi lama di luar persetujuan ini tetap terpisah.

# Beranda: hilangkan pemisah dan turunkan informasi akun
- [x] Dasar bar abu-abu terlihat setelah bar saldo akun dikecualikan dari dua aturan kaca global. Akun masuk diperiksa pada 393/390/820px di kedua tema: dasar abu-abu tanpa gradien, tinggi 5px, isian merah 1,4%, tanpa overflow/runtime error; screenshot diperiksa. Desktop tetap tidak menampilkan kartu mobile. Tujuh tes lolos, build OK; posisi, perhitungan dan bar lain tidak diubah, belum dipublish.
- [x] Empat garis pemisah dihilangkan, salam/nama/progres/tier dan nama mobil diturunkan 4 px melalui offset lokal tanpa perubahan fungsi. Akun masuk diperiksa pada 393/390/820px di dua tema: tidak bertumpuk atau melebar, screenshot diperiksa; desktop tetap. Poin membuka /loyalty, Voucher membuka /loyalty?tab=vouchers, Lihat riwayat membuka /pesanan?tab=riwayat, Ganti membuka pilihan kendaraan dan Tambah membuka /my-vehicles. Dua tes kartu lolos, build OK; belum dipublish. Pekerjaan rekomendasi lama menunggu persetujuan terpisah.

# Beranda: Stroban Box Buka dan nama produk naik
- [ ] Stroban Box Buka sudah diterapkan, tetapi pemeriksaan 393px menemukan nama naik 3,625 px (skala rem) dan tombol menyusut sekitar 2 px karena garis fisik sebelumnya. Tujuh tes fungsi lolos dan build OK. Berhenti tanpa perbaikan berulang; perlu persetujuan koreksi nilai posisi menjadi tepat 4 px dan pemulihan garis fisik agar ukuran tetap. File: TrustStrip.tsx dan src/index.css; tanpa perubahan tabel, data, gambar, harga atau tujuan produk. Pekerjaan lama di luar persetujuan ini tetap terpisah.

# Detail produk: ikon favorit merah saat aktif
- [x] Hanya ikon hati yang terisi merah saat favorit aktif dan outline netral saat tidak aktif; permukaan tombol tetap netral, ukuran/posisi dan fungsi simpan favorit tidak diubah. Akun uji masuk diperiksa pada 393/390/820/1280px di kedua tema: klik menyimpan favorit, muat ulang mempertahankan pilihan, klik ulang menghapusnya; ukuran dan permukaan tetap, tanpa halaman melebar/runtime error. Screenshot diperiksa, dua tes tautan lolos, build OK; belum dipublish. Pekerjaan lama di luar persetujuan ini tetap menunggu persetujuan terpisah.

# Beranda: turunkan kartu akun 4 px lagi
- [x] Hanya jarak atas kartu akun ditambah 4 px lagi. Perbandingan 393x852, 390x844 dan 820x1180 pada kedua tema: posisi turun tepat 4 px, ukuran/warna/bingkai/bayangan/isi tetap; tanpa halaman melebar atau kesalahan runtime. Ganti dan Lihat riwayat tetap bekerja, screenshot diperiksa, dua tes kartu lolos, build OK. Belum dipublish; pekerjaan lama di luar persetujuan ini tetap menunggu persetujuan terpisah.

# Beranda: turunkan kartu akun sedikit
- [x] Seluruh kartu akun diturunkan tepat 4 px melalui jarak atas. Perbandingan akun masuk pada 393x852, 390x844 dan 820x1180 di kedua tema: posisi turun 4 px, lebar/tinggi/warna/bingkai/bayangan/isi tetap, tanpa halaman melebar atau runtime error. Ganti membuka dialog kendaraan, Lihat riwayat membuka /pesanan?tab=riwayat; screenshot diperiksa, dua tes kartu lolos, build OK. Belum dipublish.

# Beranda: rekomendasi rapi dan Buka langsung ke produk
- [x] Glow tombol Buka dihapus, hierarki teks dan wadah gambar dirapikan; setiap rekomendasi Ban/Oli/Servis memakai tautan detail berdasarkan ID tanpa mengubah peringkat atau query. Tujuh tes lolos; akun masuk pada 390x844 dan 820x1180 diperiksa di kedua tema tanpa halaman melebar, tiga kartu asli membuka detail produk yang cocok, desktop tetap dan tanpa runtime error. Screenshot diperiksa, build OK; belum dipublish. Penyelarasan kartu gelap dan pencatatan klik seluruh kategori tetap menunggu persetujuan terpisah.

# Katalog: kontras filter cepat ban
- [x] Pencarian dan filter merek/ring memakai Stroban Box dengan permukaan satin, kilau atas dan bayangan bersama; teks tidak aktif mengikuti abu-abu tema, pilihan aktif tetap merah. Data asli diuji pada 394/390/820/1280px di kedua tema: pencarian dan saran bekerja, merek/ring dapat dipilih/dibatalkan, tanpa halaman melebar atau runtime error; screenshot diperiksa, dua tes tautan katalog lolos, build OK. Logika dan data tetap; belum dipublish.

# Beranda: Stroban Box tombol Lihat semua katalog
- [x] Dibatalkan oleh permintaan terbaru: tombol Lihat semua katalog dihapus beserta aturan tampilannya.

# Beranda: tombol Buka lebih kecil
- [x] Tombol Buka diperkecil dan jaraknya dirapatkan; placeholder mengikuti susunan kartu. Data asli diperiksa pada 394/390/820px di kedua tema: tombol sekitar 28px, gambar utuh, tanpa halaman melebar atau kesalahan runtime; Buka membuka katalog, desktop tetap. Dua tes peringkat lolos, build OK; belum dipublish.

# Beranda: rekomendasi ringkas tanpa filter
- [x] Tab dan filter merek dihapus; Buka berada langsung di bawah nama dalam kartu tanpa footer atau tinggi paksa. Urutan memakai jumlah klik bersama yang tersedia, bukan klik tab lokal atau kendaraan. Data asli dan tombol diperiksa pada 394/390/820px di dua tema, desktop tetap; empat tes lolos, build OK. Belum dipublish.
- [ ] Peringkat klik global seluruh kategori: menunggu persetujuan perubahan pencatatan; hanya Ban memiliki kolom jumlah klik, Oli/Servis belum memiliki data tersebut.

# Beranda: batas bawah header melengkung
- [x] Langkah 1: sudut bawah header 22px dan bayangan tipis, hanya Beranda mobile; 16 keadaan pada 394/390/820/1280px, kedua tema dan saat digulir diperiksa dengan akun masuk. Warna, ukuran, posisi dan kontrol identik; desktop dan Katalog tetap. Screenshot diperiksa, build OK; belum dipublish.
- [x] Langkah 2: rekomendasi menjadi kartu geser horizontal dengan merek merah, judul tebal, foto kanan, pemisah dan baris harga asli/tombol Buka; tanpa promo atau harga buatan. Data asli diperiksa pada 394/390/820px, tiga kategori dan kedua tema (18 keadaan): tanpa halaman melebar atau kesalahan runtime; filter Bridgestone, Buka Ban/Oli dan Lihat semua membuka katalog sesuai tujuan. Desktop tetap menyembunyikan bagian ini; gambar diperiksa, empat tes terkait lolos, build OK. Header, query data, ranking kendaraan dan tujuan tautan tidak diubah; belum dipublish.

# Katalog: garis merah di atas tab aktif
- [x] Garis merah terpusat di atas tab aktif; posisi dan ukuran tombol identik sebelum/sesudah pada 394x729. Semua, Promo, Servis, Oli dan Ban mengganti garis serta filter sesuai URL di dua tema; 390/820/1280px tanpa halaman melebar. Gambar diperiksa, dua tes tautan katalog lolos, build OK; belum dipublish.

# Gaya item pilihan: pencarian dan navigasi bawah
- [x] Garis, kilau atas dan bayangan identik dengan kartu melalui lapisan tanpa perubahan ukuran, posisi atau warna dasar. Perbandingan sebelum/sesudah 394x729, DPR 1.125, dua tema lolos; gambar diperiksa, Katalog dan Booking terbuka, dua tes kartu lolos, build OK; belum dipublish.
- [x] Bayangan bevel bersama diterapkan pada pencarian, dock bawah dan tombol Booking. Perbandingan sebelum/sesudah pada 394/390/820/1280px di kedua tema: warna, latar, bentuk, ukuran, posisi, teks dan ikon identik, tanpa halaman melebar. Pencarian oli membuka katalog dengan query yang sama; Cabang dan Booking membuka halaman yang benar, tanpa kesalahan runtime. Delapan tes terkait lolos, build OK; belum dipublish.

# Standar kartu dan tombol netral
- [x] Gaya kartu akun/Pesanan dan tombol Poin/Voucher menjadi default Card dan Button outline/box melalui token bersama serta utility stroban-box/stroban-btn-box. Akun masuk diperiksa pada 390x844, 820x1180, dan 1280x1800 di dua tema: tanpa halaman melebar atau kesalahan runtime; empat tombol akun tetap identik, Ganti membuka pilihan kendaraan dan Lihat riwayat membuka tab Riwayat. Dua tes kartu lolos, build OK; fungsi, data, CTA merah tidak diubah dan efek bersama dibatasi ke layar. Dokumen PDF tidak diperiksa langsung; belum dipublish.

# Beranda: samakan box Ganti dan Lihat riwayat dengan Poin/Voucher
- [x] Ganti dan Lihat riwayat memakai gaya box bersama Poin/Voucher dengan sudut 12px, tinggi 32px dan lebar pas isi; teks tetap merah. Pemeriksaan akun masuk pada 394/390/820px di dua tema: radius, latar dan bayangan keempat tombol identik, teks utuh, tanpa halaman melebar atau kesalahan runtime; desktop tetap menyembunyikan kartu mobile. Ganti membuka pilihan kendaraan dan Lihat riwayat membuka tab Riwayat; dua tes kartu lolos, build OK. Data dan garis pemisah tidak diubah; belum dipublish.

# Beranda: geser sekat Poin/Voucher & kotakkan Ganti/Lihat riwayat (15 Des)
- [x] Garis vertikal antara Poin dan Voucher digeser 6px ke kiri; tombol Ganti dan Lihat riwayat berubah dari kapsul menjadi kotak bersudut tumpul 8px. File: src/components/mobile/home/MobileHomeHeader.tsx, src/index.css. Akun masuk diperiksa pada 394x729 di tema terang dan gelap: sekat terukur 6px di kiri titik tengah baris (tinggi 49px, lebar 1px), radius Ganti dan Lihat riwayat 8px dengan teks merah rgb(214,0,0), radius Poin/Voucher tetap 12px, tanpa teks terpotong, tanpa overflow horizontal, tanpa kesalahan runtime; tes tata letak kartu lolos, build OK. Data, grafik SPK, sheet ganti kendaraan, dan navigasi tidak diubah; belum dipublish.

# Beranda: kembalikan empat garis pemisah kartu akun (15 Des)
- [x] Garis vertikal sekat antar kolom, garis horizontal di atas Poin/Voucher, garis vertikal antara Poin dan Voucher, serta garis horizontal di atas Riwayat servis SPK dikembalikan memakai token border. File: src/components/mobile/home/MobileHomeHeader.tsx. Akun masuk diperiksa pada 394x729 di tema terang dan gelap: keempat garis terukur 1px (rgb(220,223,228) terang, rgb(46,46,46) gelap), sekat Poin/Voucher setinggi baris, tanpa teks terpotong, tanpa overflow horizontal, tanpa kesalahan runtime; build OK. Hanya garis pemisah yang berubah; data, tombol, grafik SPK, dan navigasi tidak disentuh; belum dipublish.

# Beranda: turunkan pelat nomor, teks merah, kotak Poin/Voucher, hapus garis pemisah (15 Des)
- [x] Pelat nomor & Ganti diturunkan lagi (mt-2 + translate-y-1); teks dan ikon Ganti serta Lihat riwayat jadi merah Stroban (text-primary); Poin & Voucher jadi kotak membulat 12px (penanda home-account-stat) dengan angka abu-abu saat 0/tidak aktif; semua garis pemisah di dalam kartu (atas Poin/Voucher, sekat vertikal kolom, atas riwayat SPK) dihapus. File: src/components/mobile/home/MobileHomeHeader.tsx, src/index.css. Akun masuk diperiksa pada 394x729 di tema terang dan gelap: radius Poin/Voucher 12px, angka Voucher 0 abu-abu sementara Poin 14 tetap kontras, Ganti & Lihat riwayat merah rgb(214,0,0) tetap kapsul, tidak ada lagi garis pemisah di dalam kartu, tanpa overflow horizontal, tanpa kesalahan runtime; build OK. Data, grafik SPK, sheet ganti kendaraan, dan navigasi tidak diubah; belum dipublish.

# Beranda: tombol kartu akun dan posisi pelat nomor (15 Des)
- [x] Pelat nomor dan Ganti diturunkan 4px; empat tombol terpilih menjadi kapsul berbingkai netral selebar isinya. Akun masuk diperiksa pada 394/390/820px di kedua tema: teks utuh, tanpa halaman melebar atau kesalahan runtime; Ganti membuka pilihan kendaraan dan Lihat riwayat membuka tab Riwayat. Kartu mobile tetap tidak tampil di desktop; dua tes kartu lolos, build OK. Data dan navigasi tidak diubah; belum dipublish.

# Beranda: gaya box 3D mengikuti kartu Pesanan (15 Des)
- [x] Empat box kategori memakai permukaan kaca bersama seperti kartu Pesanan dan sudut 20px; pemeriksaan akun masuk pada 394x729 di kedua tema membuktikan ukuran, posisi, kemiringan, gambar, label, dan jarak identik sebelum/sesudah. Gambar tampil, tombol Oli membuka kategori katalog yang benar, tanpa halaman melebar atau kesalahan runtime; build OK. Hanya gaya berubah; belum dipublish.

# Beranda: kartu akun & kendaraan memakai gaya kartu Pesanan (15 Des)
- [x] Kartu info akun & kendaraan di Beranda melepas penanda putih solid dan memakai permukaan kaca yang sama dengan kartu di halaman Pesanan: sudut 20px, garis tepi dan bayangan disamakan lewat penanda .home-account-card di index.css; tombol "Ganti" kendaraan ikut jadi kotak membulat berbingkai. Tata letak, posisi, jarak, dan isi kartu tidak diubah. Akun masuk diperiksa pada 394x729 di tema terang dan gelap: gaya kartu terukur identik dengan kartu Pesanan (gradien latar, bayangan, radius, warna garis tepi sama persis), tanpa overflow horizontal, tanpa kesalahan runtime; build OK. Box 3D kategori belum disentuh (langkah terpisah); belum dipublish.

# Pesanan: kembalikan kartu kaca, hilangkan bayangan merah (15 Des)
- [x] Kartu pesanan dikembalikan ke gaya kaca sebelumnya (sudut 20px, latar kaca, bayangan netral, fokus ring asli); hanya lapisan gradien merah di dalam kartu yang dihapus, dan aturan kartu solid di index.css dicabut. Data, tab, filter, header, dan tautan tetap.

# Perapian Cabang dan Akun (15 Des)
- [x] Langkah 1: tombol Cabang memakai teks netral dan ikon merah, efek naik/zoom dan bayangan tambahan kartu dihapus, judul desktop diperkecil, kondisi kosong diberi bingkai. Diperiksa dengan delapan cabang asli pada 394x729 dan 1280x1800 di kedua tema: foto tampil, tautan Telepon/WhatsApp/Arah terjaga, tanpa overflow atau kesalahan runtime; build OK. Gaya kaca global, header, data, dan dock tidak diubah; belum dipublish.
- [x] Langkah 2: baris Premium tanpa gradien emas, badge tier netral, Logout berupa baris teks merah, dan menu dua kolom di desktop. Diperiksa dengan akun masuk pada 394x729 dan 1280x1800 di kedua tema: tanpa overflow/kesalahan runtime, Premium membuka Loyalty, dialog edit dan konfirmasi Logout berfungsi tanpa menyimpan data atau keluar akun; build OK. Data, foto, header, dock, dan fungsi akun tidak diubah; belum dipublish.

# Halaman Akun: header disamakan dengan Cabang & Pesanan (15 Des)
- [x] Rute /profile ikut deteksi header netral di Navbar; slot bilah pencarian mobile diisi judul "Akun"; banner merah melengkung "Akun Saya" dihapus; judul desktop "Akun" ditambahkan dan nama di kartu profil diturunkan dari h1 ke p agar tetap satu judul per halaman. File: src/components/Navbar.tsx, src/pages/Profile.tsx. Akun masuk diperiksa pada 394x729 dan 1280x1800, terang/gelap: tepat satu h1 "Akun" terlihat, nav netral 58px, tanpa home-red-bg, tanpa overflow horizontal, tanpa page error; build OK. Data profil, ganti foto, dialog edit, menu profil, dan dock bawah tidak diubah; belum dipublish.

# Beranda: garis searchbar, kartu, dan box 3D kembali abu default (14 Des)
- [x] Katalog: kartu layanan vertikal dua kolom di HP, foto persegi di atas nama/harga dan baris aksi terpisah; placeholder mengikuti susunan yang sama. Data asli (54 layanan) diperiksa pada 360/393px, terang/gelap, dan 1280px (lima kolom), tanpa halaman melebar; foto tampil dan tautan membuka detail Paket Servis Bronze. Tujuh tes tautan, berbagi, dan keranjang lolos; build OK. Header, filter dan pencarian/produk ban tidak diubah; belum dipublish.
- [x] Outline searchbar dikembalikan ke abu default 1px (var(--border)) di mode terang dan gelap; semua garis pemisah kartu akun (sekat tengah, atas Poin/Voucher, antara Poin dan Voucher, atas riwayat SPK) kembali ke border-border; garis tepi kotak miring 3D kembali ke hsl(var(--border)). Akun masuk diperiksa pada 393px di kedua tema: keenam garis terukur rgb(220,223,228) di terang dan rgb(46,46,46) di gelap, tebal 1px, tanpa overflow, teks utuh; build OK. Posisi header 9px/9px, jarak banner, dan katalog tidak diubah; belum dipublish.


# Beranda: latar kotak 3D ikon sama dengan kartu akun (14 Des)
- [x] Latar isi kotak miring 3D (.svc3d-tile) diganti dari hsl(var(--muted)) menjadi hsl(var(--card)) di mode terang dan gelap, sehingga sama persis dengan permukaan kartu informasi akun. Akun masuk diperiksa pada 393px di kedua tema: latar kotak terukur rgb(255,255,255) di terang dan rgb(15,15,15) di gelap, identik dengan latar kartu; garis tepi abu 1px, bayangan, kemiringan, posisi label, dan jarak ke banner tidak berubah; tanpa overflow horizontal; build OK. Belum dipublish.


# Navbar bawah: mode gelap jadi gelap, aktif putih, tidak aktif abu (14 Des)
- [x] Dock navigasi bawah tidak lagi memaksa permukaan terang di mode gelap: latar jadi kaca gelap, ikon yang tidak aktif abu, ikon + label tab aktif putih. File: src/index.css (blok aturan html.dark body nav[aria-label="Navigasi utama"]). Akun masuk diperiksa pada 393px di Beranda dan Katalog: latar dock rgb(20,20,20 / .86), ikon tidak aktif rgb(148,155,168), tab aktif rgb(255,255,255) dengan pil putih 12%; mode terang tidak berubah (dock putih, ikon gelap); build OK. Tombol plus merah, urutan menu, rute, dan tombol 3D ikon tidak disentuh; belum dipublish.


# Navbar mode terang abu-abu & bayangan halus pada kotak 3D ikon (14 Des)
- [x] Tombol navigasi bawah yang bukan halaman terbuka kini berwarna abu-abu netral di mode terang (hsl(var(--muted-foreground))), tab aktif tetap hitam kontras dengan pilnya; kotak miring 3D ikon mendapat bayangan halus tipis senada kartu akun (0 10px 26px -14px hsl(0 0% 0% / .3)). File: src/index.css. Akun masuk diperiksa pada 393px di kedua tema: terang — ikon tidak aktif rgb(92,99,112), tab aktif rgb(26,29,35) di atas pil rgba(26,29,35,.1); gelap — tidak aktif rgb(148,155,168), aktif putih di atas pil putih 12%; bayangan kotak terukur sama di kedua tema, latar kotak tetap putih/gelap, garis tepi abu 1px; tanpa overflow horizontal, teks utuh; build OK. Kemiringan & ukuran kotak, posisi label, tombol plus merah, dan rute tidak diubah; belum dipublish.


# Beranda: bayangan kotak 3D ikon dibuat lebih terlihat (14 Des)
- [x] Bayangan kotak miring 3D diperbesar dan disebar agar benar-benar terlihat di kotak kecil: dari 0 10px 26px -14px menjadi 0 14px 22px -10px plus 0 4px 8px -4px. File: src/index.css (.svc3d-tile). Akun masuk diperiksa pada 393px: mode terang — bayangan terlihat mengangkat kotak dari latar, latar kotak tetap putih, tanpa overflow; mode gelap — bayangan hitam tetap terpasang tetapi tidak terlihat karena latar halaman hitam. Kemiringan, ukuran, warna, ikon, posisi label, dan jarak ke banner tidak diubah; build OK. Belum dipublish.


# Katalog: tab kategori jadi teks polos & jarak header-konten dirapikan (14 Des)
- [x] Tab kategori katalog tidak lagi memakai kotak/pill: latar, border, radius, dan bayangan dihapus sehingga murni teks. Tab aktif hitam (mode terang) / putih (mode gelap) dengan bobot semi-bold, tab tidak aktif abu-abu; ikon petir "FLASH SALE !" ikut warna teksnya. Jarak header→kategori dan kategori→kartu produk disamakan jadi 12,7px. File: src/pages/Katalog.tsx. Diperiksa pada 393px di kedua tema: latar transparan, border 0px, radius 0px, shadow none; aktif rgb(26,29,35) terang / rgb(255,255,255) gelap, tidak aktif rgb(52,66,86) terang / rgb(188,197,210) gelap; kedua jarak 12,7px; tanpa overflow horizontal (scrollWidth 393); build OK. Logika filter, pencarian ban, kartu produk, keranjang, dan navbar bawah tidak diubah; belum dipublish.


# Katalog: kartu produk lebih padat & badge glass di pojok kanan bawah (15 Des)
- [x] Kartu produk katalog dibuat auto-fit: tinggi paksa judul (min-h-9) dihapus, padding body 2.5→2, jarak garansi/harga/tombol dirapatkan, dan grid memakai items-start + gap-2 sehingga tiap kartu hanya setinggi kontennya. Badge produk pindah dari kiri atas ke pojok kanan bawah foto dengan desain kapsul glass (latar hitam 55% + backdrop-blur 12px, border putih 25%, teks putih). File: src/pages/Katalog.tsx, src/index.css (pengecualian .catalog-badge-glass pada aturan glass global agar latar badge tidak ditimpa). Diperiksa pada 393px di kedua tema: badge rgb(0,0,0,.55) + blur(12px) di 5,4px dari tepi kanan-bawah foto, kartu 315px (judul 1 baris) vs 333px (judul 2 baris) — tidak ada ruang kosong paksa; tanpa overflow horizontal, tanpa page error; build OK. Header pencarian, tab kategori, logika filter/keranjang, pencarian ban, dan navbar bawah tidak diubah; belum dipublish.
- [x] Katalog: kartu produk tersusun waterfall dua kolom tanpa celah kosong (15 Des)

# Detail produk: gambar utuh sampai ujung atas (15 Des)
- [x] Gambar mengikuti rasio alami tanpa potongan dan mulai y=0 di mobile; tombol kembali/share kaca memakai batas aman layar, nama/kategori/kendaraan/durasi berada di bawah gambar. Alur katalog → detail → berbagi → kembali diperiksa di 390/393/820/1280px pada kedua tema, tanpa halaman melebar atau kesalahan runtime; tujuh tes tautan/berbagi/keranjang lolos. Area status bar HP native belum diuji pada perangkat fisik; belum dipublish.

# Detail produk: box informasi dan sudut bawah foto (15 Des)
- [x] Box judul, garansi, rincian, deskripsi, dan ulasan dipulihkan memakai token kartu di atas latar kontras; sudut bawah foto 28px tanpa border/bayangan, garis tepi foto satu piksel disembunyikan tanpa mengubah rasio. Diperiksa dengan data asli pada 394/390/820/1280px di kedua tema: tanpa overflow atau kesalahan runtime, satu h1, rasio alami tetap, dan tombol kembali membuka katalog. Tujuh tes katalog/berbagi/keranjang lolos; build OK. Booking dan data tidak diubah; belum dipublish.

# Pesanan: header netral bergaya beranda (15 Des)
- [x] Halaman /pesanan memakai header netral yang sama dengan Beranda & Katalog: slot bilah pencarian di mobile diganti tulisan "Pesanan", banner merah melengkung di atas daftar dihapus, dan judul tetap tampil di layar besar. File: src/components/Navbar.tsx, src/pages/Pesanan.tsx. Diperiksa dengan data asli pada 394px dan 1280px di kedua tema: satu judul terlihat, latar header putih terang / hitam gelap, tanpa banner merah, tanpa overflow horizontal, tanpa kesalahan runtime; build OK. Logika muat pesanan & SPK, realtime, tab Aktif/Riwayat, filter kendaraan, kartu pesanan, dan navbar bawah tidak diubah; belum dipublish.

# Detail produk: header solid dan perapihan (15 Des)
- [x] Header netral dua tombol kembali/bagikan, foto utuh di bawah header, token tampilan dan tombol bersama. Data asli diperiksa pada 394/390/820/1280px di kedua tema: dua tombol, foto mulai 58px di mobile dengan rasio alami, satu h1, tanpa overflow/kesalahan runtime; bagikan menyalin tautan dan kembali membuka katalog. Tujuh tes lolos, build OK; belum dipublish dan perangkat fisik belum diuji.
- [x] Kartu akun: bar tier di bawah info tier, baris kendaraan sejajar baris akun
- [x] Kartu akun: info tier + bar 8 px di atas tombol Poin/Voucher
- [x] Dashboard Poin & Tingkatan: isian "Target poin bar"
- [x] Bar kartu akun mengikuti saldo Poin ÷ target (server)
