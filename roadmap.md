# Dashboard: satu judul utama
# Beranda dan dashboard: Opsi A lalu B
- [x] Opsi A: pencarian diteruskan dan tetap ada setelah muat ulang, tab voucher langsung aktif, serta tombol servis desktop membuka booking; diuji pada 390/820/1280 tanpa error aplikasi.
- [x] Opsi B: rapikan tautan Perlu Perhatian, sinkronkan filter pelanggan dengan URL, dan terjemahkan ringkasan dashboard; build OK.
- [ ] Opsi B: tuntaskan verifikasi navigasi HP/tablet/desktop; pengujian berhenti karena halaman HP tidak menampilkan panel ringkasan yang ditunggu. Dashboard desktop berhasil dibuka dengan akun pengguna; saldo/jumlah belum verifikasi adalah 0, sehingga baris perhatian pelanggan tidak muncul. Tidak ada perbaikan tambahan tanpa persetujuan.

# Detail Customer: penyesuaian poin loyalitas
- [x] Tambahkan saldo, riwayat poin dan dialog tambah/kurang dengan alasan menggunakan fungsi yang sudah tersedia.
- [x] Tiga tes aturan lolos; tambah/kurang satu poin diuji melalui akun sendiri dan saldo dikembalikan ke 34 poin (riwayat audit pengujian tetap tersimpan). HP/tablet/desktop tidak melebar, satu h1, tanpa error aplikasi; cashback dan poin otomatis tidak diubah.

# Halaman produk katalog — tahap 1
- [x] Tambahkan halaman publik bertautan unik, metadata dan aksi katalog yang sudah ada; katalog utama dan database tidak diubah.
- [ ] Verifikasi produk aktif, tautan tidak valid, metadata, keranjang dan tampilan HP/tablet/desktop.
- [ ] Perbaiki judul SEO tertimpa dan canonical ganda; verifikasi buka langsung serta navigasi kembali ke katalog.

- [x] Perbaiki layar pembaruan Android: versi terpasang dibaca langsung, tombol Google Play tetap muncul saat di bawah minimum; empat tes lolos dan tujuan tombol terverifikasi melalui simulasi Android (perangkat fisik belum diuji).
- [x] Periksa judul utama berulang dan pemakaian ulang panel.
- [x] Rapikan kepemilikan judul dan panel yang mengulang judul utama.
- [x] Verifikasi 41 halaman, tab turunan, serta judul di layar besar/HP.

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

- [x] SPK Ban: pilihan jenis, label & filter jenis di daftar SPK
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
- [x] Verifikasi live: 108 policy tetap (98 authenticated, 4 PUBLIC, 6 anon/authenticated), ekspresi dan 16 retained identik; 12/12 tes lolos, build OK. Laporan TXT tersedia; biaya tercatat saat pemeriksaan 5,306 kredit (estimasi 1 meleset), saldo 26,24. Sesi operasional tidak diuji sesuai batasan tanpa DML.
