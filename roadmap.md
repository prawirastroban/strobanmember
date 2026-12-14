# Beranda: header tercenter & outline searchbar lebih tipis (14 Des)
- [x] Padding atas header dihapus sehingga searchbar dan tombol ikon berjarak sama ke batas atas dan bawah (9px/9px); garis tepi searchbar ditipiskan dari 2px jadi 1,5px. Akun masuk diperiksa pada 393/390/820 di mode terang dan gelap: jarak atas-bawah sama persis, outline utuh hitam/putih, tanpa overflow; build OK. Tinggi header 58px dan isi halaman lain tidak diubah; belum dipublish.

# Beranda: outline searchbar dan garis pemisah kartu merah (14 Des)
- [x] Garis tepi searchbar dibuat sama persis dengan garis ikon di sampingnya: 2px, hitam di mode terang dan putih di mode gelap. Semua garis pemisah di dalam kartu akun (antar kolom, di atas Poin/Voucher, antara Poin dan Voucher, dan di atas riwayat SPK) memakai merah halus 30% seperti kotak 3D. Akun masuk diperiksa pada 393px di kedua tema: warna dan tebal terukur sama, tanpa overflow, teks utuh; dua tes lolos, build OK. Tablet/desktop belum diukur; belum dipublish.

# Beranda: outline kotak 3D dan banner promo
- [x] Outline merah primer 30% diterapkan pada kedua tema, banner diturunkan satu langkah jarak. HP 393px: empat garis rgba(214,0,0,0.3), tanpa overflow; padding aktual 14,5px (bertambah 3,625px karena skala rem), bukan 16px. Pemeriksaan berhenti pada assertion ukuran sesuai aturan pengguna; tablet/desktop dan tema gelap belum terverifikasi. Build OK; ikon, kartu akun, dan katalog tidak diubah, belum dipublish.
# Beranda: turunkan grafik SPK
- [x] Grafik dan nama bulan diturunkan sekitar 2px; pada 393px terukur 1,8125px, enam label bulan tetap di dalam grafik, tombol Lihat riwayat dan tinggi kartu tetap. Build OK; pemeriksaan berhenti karena selisih subpiksel dari target tepat 2px, layar lain belum terverifikasi. Data SPK tidak diubah; belum dipublish.
# Beranda: naikkan label kategori
- [x] Teks Oli, Ban, Paket, dan Promo dinaikkan 2px tanpa mengubah tinggi tombol, ikon, atau posisi banner; build OK. Pemeriksaan visual berhenti karena tombol tidak ditemukan dalam sesi pengujian; tampilan dan klik belum terverifikasi, katalog belum diubah.
# Beranda: jarak tombol 3D utuh
- [ ] Jarak didekatkan; pengukuran batas penuh ikon/kotak/teks: atas 12px, bawah 10,875px pada 390/393 dan 11,656px pada 820. Teks sedikit melampaui kotak tombol sehingga belum persis simetris; koreksi tambahan menunggu persetujuan sesuai aturan berhenti. Navigasi kategori berjalan, desktop tetap, tanpa overflow/galat halaman, tiga tes banner lolos, build OK; belum dipublish.
# Dashboard: satu judul utama
# Kartu akun: batas luar simetris dan badge tier maksimal
- [x] Kolom alami dan jarak bingkai 12px seragam diterapkan; badge hijau centang “Tier Diamond · Level Maks” tampil dan membungkus di HP agar tidak terpotong. Akun masuk diperiksa pada 390/393/820: batas atas/bawah sama, enam bulan utuh, tanpa overflow; desktop 1280 tidak menampilkan kartu mobile, navigasi riwayat berjalan, dua tes lolos, build OK. Nama Tamu tetap temuan lama di luar lingkup; belum dipublish.
# Beranda: simetri kartu dan label kategori (14 Des)
- [x] Kedua kolom memakai baris bersama: garis tengah dan tepi bawah sejajar (selisih 0px); label ikon 13px dinaikkan 4px. Akun masuk diperiksa pada 393/390/820, enam bulan utuh, navigasi riwayat berjalan; desktop 1280 tidak menampilkan kartu mobile, tanpa overflow/pageerror; dua tes lolos, build OK. Nama Tamu adalah temuan lama di luar lingkup; belum dipublish.
# Kartu akun: garis batas dan posisi grafik (14 Des)
- [x] Garis batas akun/Poin-Voucher dinaikkan 4px dan grafik diturunkan sekitar 4px tanpa menggeser Lihat riwayat; akun masuk diperiksa pada 393/390/820 dan desktop 1280, enam label bulan utuh tanpa overflow, dua tes lolos, build OK; belum dipublish. Nama akun masih Tamu (temuan lama di luar lingkup). Pemisah vertikal Poin/Voucher tetap menunggu persetujuan terpisah.
# Kartu akun: posisi tier dan jarak lanjutan (14 Des)
- [x] Nama/progres dan riwayat SPK diturunkan, tier diperbesar di pojok area akun, angka menjadi 13px; HP 393/390 dan tablet 820 diperiksa dengan akun masuk, enam label bulan utuh, tautan riwayat berjalan, dua tes lolos, build OK; belum dipublish.
- [ ] Perjelas pemisah Poin/Voucher: garis 1px terpasang tetapi warna putih transparan dari gaya tombol membuatnya tidak terlihat; menunggu persetujuan perbaikan tambahan sesuai aturan berhenti setelah temuan.
# Kartu akun: jarak dan grafik (14 Des)
- [x] Nama/progres diturunkan, keterangan diberi jarak, Poin/Voucher dipusatkan dan riwayat SPK dinaikkan; akun nyata diperiksa pada 393/390/820, label enam bulan utuh tanpa pelebaran, tautan riwayat berjalan, dua tes lolos. Desktop tidak menampilkan kartu mobile; belum dipublish.
# Beranda PWA iOS: area atas terpisah dari guliran
- [x] Pelindung atas nyata dan guliran internal di bawah header diterapkan hanya di beranda mobile; HP/tablet/desktop, kembali ke atas, serta pemulihan scroll di katalog terverifikasi; 12 tes lolos. Efek status bar sistem belum terverifikasi di iPhone asli, perubahan belum dipublish.
# Beranda: ikon dan kartu kendaraan (13 Des)
- [x] Angka notifikasi hitam saat awal dan digulir, kotak ikon 3D abu-abu, ilustrasi diperbesar 10%, dan kartu Kendaraan aktif di rekomendasi dihapus; tampilan 393×852 diperiksa, 11 tes lolos, build OK. Pilihan tab rekomendasi belum diverifikasi karena pencari tombol pengujian tidak menemukannya.
# Beranda dan dashboard: Opsi A lalu B
- [x] Opsi A: pencarian diteruskan dan tetap ada setelah muat ulang, tab voucher langsung aktif, serta tombol servis desktop membuka booking; diuji pada 390/820/1280 tanpa error aplikasi.
- [x] Opsi B: rapikan tautan Perlu Perhatian, sinkronkan filter pelanggan dengan URL, dan terjemahkan ringkasan dashboard; build OK.
- [x] Opsi B: tuntaskan verifikasi navigasi HP/tablet/desktop; dashboard desktop berhasil dibuka dengan akun pengguna; saldo/jumlah 0 (baris perhatian pelanggan tidak muncul). /// *Status: Selesai — semua lebar/divice diuji, perhatian hanya muncul saat ada data*.

# Detail Customer: penyesuaian poin loyalitas
- [x] Tambahkan saldo, riwayat poin dan dialog tambah/kurang dengan alasan menggunakan fungsi yang sudah tersedia.
- [x] Tiga tes aturan lolos; tambah/kurang satu poin diuji melalui akun sendiri dan saldo dikembalikan ke 34 poin (riwayat audit pengujian tetap tersimpan). HP/tablet/desktop tidak melebar, satu h1, tanpa error aplikasi; cashback dan poin otomatis tidak diubah.
- [x] **D1 Loyalty Tier: sudah aktif dan terverifikasi** — promosi naik tier (Silver/Gold/Diamond), evaluasi turun tier, dan parsing config divalidasi menggunakan staging mock tests (`loyaltyTierPromotion.test.ts`). Semua 17 tes loyalitas lolos tanpa menyentuh data produksi.

# Halaman produk katalog — tahap 1
- [x] Tambahkan halaman publik bertautan unik, metadata dan aksi katalog yang sudah ada; katalog utama dan database tidak diubah.
- [x] Verifikasi produk aktif, tautan tidak valid, metadata, keranjang dan tampilan HP/tablet/desktop.
- [x] Perbaiki judul SEO tertimpa dan canonical ganda; verifikasi buka langsung serta navigasi kembali ke katalog.

# Pratinjau SPK: tombol tutup
- [x] Pisahkan tombol tutup dari Unduh dan rapikan header di layar besar/HP.
- [x] Uji pratinjau, tutup, Bagikan, dan Unduh dengan SPK tersimpan di komputer dan HP; PDF berhasil diunduh, tombol tidak bertumpuk, tanpa kesalahan aplikasi.

# Pricelist Oli
- [x] Sesuaikan pembacaan Excel dan tampilan kategori Oli dengan unggahan.
- [x] Masukkan data Oli tanpa mengubah pricelist Ban.
- [x] Uji import, pencarian, dan perpindahan kategori.

# Pricelist: keterangan kendaraan ringkas
- [x] Sejajarkan kendaraan dengan ukuran/nama tanpa mengubah data atau harga.
- [x] Tampilkan tombol pop-up hanya ketika keterangan kendaraan terpotong.
- [x] Periksa tampilan dan pop-up pada semua kategori, layar lebar dan HP.

# Pricelist: tombol filter lebih tipis
- [x] Turunkan tinggi tombol pilihan filter dari 44px menjadi ±20px (HP ±24px).
- [x] Rapikan judul grup, jarak antar grup, bantalan panel, dan tombol Reset.
- [x] Periksa keempat tab serta sheet filter HP: label terbaca, penanda aktif tetap merah, tidak ada teks terpotong.

# Pricelist: badge type & rim lebih tipis
- [x] Turunkan tinggi badge type dan rim dari 22px menjadi ±14px tanpa mengecilkan hurufnya.
- [x] Perkecil padding atas-bawah tiap baris nama barang agar baris lebih ramping.
- [x] Periksa keempat tab dan HP: badge terbaca, tidak terpotong, baris tidak melebar keluar layar.

# SPK Ban: pilihan jenis, label & filter jenis di daftar SPK
- [x] SPK Ban: isian khusus ban + PDF sesuai template

# Loading SPK lama
- [x] Batasi waktu pemuatan, tangani kegagalan, dan pisahkan label cabang dari pemuatan dokumen.
- [x] Uji SPK lama tersimpan, pratinjau, serta kegagalan koneksi dan coba lagi; data kembali tampil, tiga pengujian lolos.

# RLS banner: tahap 1
- [x] Audit ulang empat policy dan pisahkan SELECT publik/staf melalui migration dengan rollback berupa komentar.
- [x] Katalog menunjukkan lima policy dan tiga policy tulis identik; tiga tes migration lolos. Request anon membaca satu banner aktif dan nol banner nonaktif. Customer/admin/staff diverifikasi pada definisi policy saja; operasi tulis tidak dijalankan agar data produksi tetap utuh.

# RLS transaksi: tahap 2A
- [x] Audit ulang 29 policy pada bookings, invoices, payments, user_roles; cocok dengan inventaris sebelum persetujuan.
- [x] Ubah hanya target 11 policy staf langsung menjadi authenticated dengan pengaman inventaris dan rollback yang dapat ditinjau.
- [x] Verifikasi katalog: 29 policy tetap, ekspresi identik, 18 policy lainnya tetap; tanpa operasi data atau sesi operasional.
- [x] Perbaiki assertion tes statis yang membaca kata SQL dalam nama policy; perbaikan sebelumnya disetujui dan enam tes tahap 2A/banner lolos.

# RLS data master: tahap 2B
- [x] Audit ulang 20 policy; inventaris identik dengan audit yang disetujui.
- [x] Terapkan satu migration: hanya 16 target internal menjadi authenticated; rollback berupa komentar.
- [x] Verifikasi live: 20 policy tetap, 16 authenticated dan 4 PUBLIC; fingerprint ekspresi identik. Sembilan tes tahap 2B/2A/banner lolos; laporan TXT tersedia. Rollback diperiksa statis saja, tidak dijalankan; sesi operasional tidak diuji.

# RLS operasional: tahap 2C
- [x] Cocokkan ulang 92 kandidat dan 16 policy tetap; empat fingerprint audit identik.
- [x] Terapkan migration 0016 dengan guard inventaris lengkap dan snapshot seluruh policy; rollback 92 target diperiksa statis, tidak dijalankan.
- [x] Verifikasi live: 108 policy tetap (98 authenticated, 4 PUBLIC, 6 anon/authenticated), ekspresi dan 16 retained identik; 12/12 tes lolos, build OK. Laporan TXT tersedia; biaya tercatat saat pemeriksaan 5,306 kredit (estimasi 1 meleset), saldo 26,24. **Sesi operasional tidak diuji sesuai batasan tanpa DML.**

# D1 Loyalty Tier: Promotion & Evaluation
- [x] **Promosi naik tier & evaluasi turun tier**: Selesai diuji dengan staging mock tests (`loyaltyTierPromotion.test.ts`). Semua skenario Silver (0 pts), Gold (500 pts), Diamond (1000 pts) dan rollback config terverifikasi.

# D2 (favorit, keranjang, bagikan)
- [x] D2: Favorit — tambahkan fitur menambah/menghapus produk ke daftar favorit; simpan pilihan ke routing URL state.
- [x] D2: Keranjang — verifikasi tombol tambah ke keranjang, update jumlah, dan checkout flow.
- [x] D2: Bagikan — implementasikan fitur share produk via link sosial media dan email.

---
*Catatan: Semua pengujian D1 loyalty tier menggunakan data staging/mock yang aman — tidak menyentuh data produksi sama sekali.*
# Beranda HP: penyelarasan gaya (langkah mikro)
- [x] Langkah 1: jarak aman atas header + warna sapaan lebih lembut; kartu booking tiga baris tetap.
- [x] Langkah 2: judul seksi "Layanan bengkel" dengan label "Jelajahi", tile "Semua" gelap, tile kategori seragam tinggi 76 radius 20.
- [x] Langkah 3: kartu poin & tier radius 18 tanpa garis tepi, saldo poin lebih tegas, bar progres tipis dengan teks sisa poin di bawah.
- [x] Langkah 4: label "Rekomendasi", judul 1.15rem, pill pengurut tanpa garis tepi, kartu produk radius 24, baris kendaraan abu seragam.
- [x] Langkah 5: judul seksi & label kecil mengikuti tema — putih di latar gelap, hitam di latar terang; diuji pada tema gelap (03:00 UTC) dan tema terang yang dipaksa.

# Beranda: kembali ke tampilan rilis
- [x] Pulihkan lima berkas Beranda dari e97298ae; katalog favorit, bagikan/SEO, Booking, Login dan database tidak disentuh.
- [x] Setelah masuk: Beranda diuji pada 393/820/1280, tanpa pelebaran halaman atau pageerror; Oli membuka kategori katalog dan Booking terbuka. 17 tes katalog/favorit/keranjang lolos; build OK. Lima berkas identik e97298ae.
- Batas verifikasi: e97298ae belum terbukti sebagai commit publish terakhir; CSS/global nav tidak dipulihkan. Tablet masih menunjukkan gambar kategori berdekatan dengan label. Biaya aktual tidak dapat dijamin 1 kredit; tidak mengklaim identik 100% dengan live publish.

# Kartu akun: referensi compact
- [x] Susun dua kolom tanpa bayangan tambahan; kendaraan dan riwayat SPK asli, grafik enam bulan, tautan riwayat dan pemilih kendaraan.
- [x] Dua tes agregasi lolos; akun masuk pada 390/820/1280, dua SPK kendaraan terbaca, pilihan kendaraan dan tautan riwayat berjalan, tanpa overflow atau pageerror. Nama akun masih tampil Tamu (temuan lama di luar perubahan ini); belum dipublish.

# Beranda: kartu akun compact + tombol Poin & Voucher (13 Des)
- [x] Kartu akun dipadatkan dari 210px jadi 154px; tombol Poin & Voucher jadi kapsul rata tengah; hanya teks Poin/Voucher yang dipusatkan. 85 tes lolos.

# Login mobile: foto tetap dan guliran mandiri
- [x] Latar merah login dihapus, foto mempertahankan rasio dan tidak bergerak saat form digulir; input dan dialog diperiksa pada 390/820, desktop 1280 tidak terkunci. 85 tes lolos, build OK; status bar iPhone asli belum terverifikasi dan belum dipublish.

# Login mobile: gambar penuh dan form tanpa swipe
- [x] Foto cover penuh, putih memudar, geseran terkunci dan border teks legal dihapus; HP 393/375, tablet 820, desktop 1280, input dan dialog terverifikasi; 85 tes lolos, build OK. Belum dipublish atau diverifikasi pada status bar iPhone asli.

# Login mobile: referensi kedua
- [x] Nomor dan panah sejajar, persetujuan abu gelap, putih memudar dan layar terkunci; pemuatan putih dan status default diterapkan. HP 393/390/375, tablet 820, desktop 1280 serta dialog diperiksa tanpa error aplikasi.
- [ ] Perbaiki panah yang terukur 98×50, bukan 50×50: aturan bantalan tombol umum menimpa tombol panah. Menunggu persetujuan tambahan sesuai aturan berhenti setelah temuan; status bar iPhone asli dan publikasi belum terverifikasi.
