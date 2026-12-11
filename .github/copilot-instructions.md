# Aturan kunci Stroban Member (Lovable + Copilot) — v1.2, 9 Des 2026

Aplikasi bengkel Stroban: web + Android (satu kode React/Vite/Tailwind/shadcn + Supabase + Capacitor). Pemilik keputusan: Pram. Aturan ini WAJIB diikuti setiap perubahan. Kalau permintaan bertentangan dengan aturan ini, tanyakan dulu, jangan pilih sendiri. Gaya layar pelanggan WAJIB mengikuti `.github/instructions/gaya-ui.instructions.md` (referensi Pinterest A Beranda & B Detail); baca file itu sebelum mengubah UI.

## A. Jangan disentuh tanpa perintah eksplisit
- Login & akun: `supabase/functions/phone-otp-login`, `supabase/functions/admin-user-ops`, `src/components/auth/*` (NativeLoginScreen, LegalSheet, MergedAccountGuard), `src/lib/phoneOtp*`. Login hanya WhatsApp OTP + Google. Jangan tambah login email.
- Skema database, RLS, trigger, edge function. Perubahan DB hanya lewat migration baru (dengan GRANT eksplisit untuk tabel baru). Jangan hapus tabel/kolom; sembunyikan UI-nya saja.
- Route lama: jangan dihapus, alihkan dengan `<Navigate>`/`LegacyRedirect` (APK lama masih memanggilnya).
- Jangan tambah paket npm, font, atau warna baru.

## B. Gaya (dari shared/aturan-desain-ui.md)
- Font hanya Montserrat. Ketebalan 400/500/600/700 (800 hanya judul hero).
- Ukuran dasar fluid (`html` clamp 14.5–16px). Ukuran ≥14px pakai rem; <14px px. Teks isi min 12px, label min 10px.
- Merah hanya `#D60000` (hover/tekan `#B80000`). Teks `#1A1D23`, teks kedua `#4B515C`, garis `#E5E7EB`, latar putih, isi abu `#F1F2F4`.
- Warna permukaan harus seragam: kanvas `#F2F3F5`, kartu `#FFFFFF`, kontrol netral `#F1F2F4` (aktif `#E3E5E9`). Hindari variasi putih/abu semi-transparan atau gradien pada permukaan; efek kaca hanya pada komponen yang secara eksplisit ditentukan referensi UI.
- Spacing hanya 4·8·12·16·20·24·32. Dalam komponen 8, antar elemen 12, antar kelompok 16, antar section 20–24, padding layar 20 (16 di <360px), padding kartu 16.
- Tombol & input: tinggi `h-[3.125rem]`, `rounded-full`, padding kiri-kanan 16px. Input selebar tombol di bawahnya. Tombol ikon: squircle 3.125rem `rounded-2xl`.
- Badge tinggi 24, chip 32, jarak antar badge/chip 8.
- Teks tidak boleh mepet tepi kotak (min 16px di kartu).
- Fokus input tanpa garis/glow merah: pakai `input-plain` di input + `field-wrap` di bungkus.
- Kotak angka (OTP/PIN): tanpa garis tepi, latar `#F1F2F4`, aktif `#E3E5E9`.
- Area sentuh min 44×44.

## C. Prinsip UX (tanpa tutorial)
1. Satu layar = satu tugas utama, maksimal SATU tombol merah utama.
2. Tugas inti maksimal 3 ketukan dari Beranda: Booking servis, Lihat status servis, Lihat riwayat servis.
3. Label kata kerja bahasa Indonesia sehari-hari, maks 3 kata ("Booking servis", "Lihat riwayat"). Tidak ada teks Inggris atau istilah developer di UI pelanggan. Ke pelanggan sebut "Servis", bukan "SPK/Work Order".
4. Bagian tanpa data DISEMBUNYIKAN (promo 0, voucher 0, poin 0). Tidak ada "segera hadir", halaman kosong, atau tombol buntu.
5. Angka selalu dari data asli. Dilarang angka mati (rating, jumlah pelanggan, dsb).
6. Isi otomatis: kendaraan terakhir, cabang terakhir, jadwal terdekat. Jangan minta data yang sudah ada.
7. Setiap layar punya: skeleton saat memuat, empty state dengan 1 aksi, error dengan tombol "Coba lagi".
8. Tidak ada tutorial/onboarding slide/"cara booking". Kalau butuh penjelasan, ubah desainnya.
9. Konfirmasi hanya untuk aksi yang tidak bisa dibatalkan; lainnya langsung + toast "Urungkan".
10. Popup promo maksimal 1x per promo per pengguna. Notifikasi pelanggan hanya transaksi (booking dikonfirmasi, servis mulai/selesai/siap diambil, pengingat servis, poin masuk) + maks 1 promo/minggu.
11. Dalam satu halaman, jangan tampilkan aksi/fitur yang sama lebih dari sekali (misalnya tombol "Kembali" di header dan bar bawah). Pilih satu lokasi kontrol; pada alur bertahap, tampilkan aksi sesuai langkah agar kontrol yang sama tidak muncul bersamaan.
12. Hindari kesan "AI slop": pakai kata sesedikit mungkin, buang kalimat generik dan informasi berulang. Tombol, navigasi, chip, label langkah, dan judul kartu maksimal 3 kata serta satu baris pada lebar 360 px. Teks bantu hanya jika perlu, maksimal 6 kata; ringkas atau hapus jika tidak muat. Jangan mengecilkan font di bawah batas, memotong kata, atau membiarkan teks meluber. Pengecualian dua baris hanya untuk judul hero/detail yang memang ditentukan referensi UI; teks dinamis panjang boleh ellipsis satu baris bila nilai lengkap tetap bisa diakses.

## D. Struktur app pelanggan (target)
Bar navigasi bawah mengambang (pil gelap, item aktif = pil merah berlabel): Beranda · Katalog · Booking · Servis · Akun. Menu ☰ di header HANYA untuk peran selain customer, isinya Pricelist, Dashboard, Mode gelap, Keluar.
- Beranda (login) mengikuti referensi A: header sapaan + judul besar + lonceng + avatar → Kartu Booking cepat (cabang, tanggal & jam, kendaraan terisi otomatis + tombol merah bulat) → kategori (tile "Semua" gelap + kategori) → strip servis berjalan (kalau ada) → promo gelap (kalau ada) → kartu poin & tier (kalau ada) → "Pilihan untuk <mobil>" + chip urut + kartu produk ber-♥.
- Dibuang dari Beranda: HowToBook, TrustStrip, WhyChooseUs, StatsBanner, Testimonial, AccountChecklistCard, Footer penuh (pindah ke Akun › Bantuan).
- Servis (ganti nama "Pesanan"): tab Berjalan / Riwayat; kartu: tanggal, cabang, plat, ringkas item, total, status. Detail Servis = SATU halaman (timeline status, rincian item & harga, nota, tombol "Booking lagi"). Halaman detail lama (BookingStatus, service/completed, invoice, my-booking/:id, spk/:id/track untuk pelanggan) dialihkan ke sini.
- Booking: 3 langkah di satu halaman: 1) Kendaraan + layanan (prefill, termasuk isi keranjang), 2) Cabang + tanggal + jam (prefill terdekat/terakhir), 3) Ringkasan + harga + voucher terbaik otomatis → "Booking". Dari Katalog: "Booking layanan ini" membuka Booking dengan layanan terpilih.
- Katalog: cari + kategori + kartu produk → detail (referensi B). Kartu & detail punya ♥ Favorit, Keranjang, Bagikan (D2). Tombol merah detail: "Booking".
- Akun: profil + badge tier, Kendaraan saya, Favorit, Poin & Voucher (gabungan loyalty + cashback + voucher), Pengingat servis (toggle), Cabang & kontak, Bantuan (WA CS, FAQ, Kritik & saran, Syarat, Privasi), Keluar.
- DIHAPUS (keputusan Pram 9 Des, jarang dipakai): pilihan bahasa Inggris (UI hanya Indonesia), tukar reward, testimoni, halaman Promo saat 0 promo, approve SPK pelanggan, banner pasang app di Android. Prinsip: fitur jarang dipakai dihapus, fitur sering dipakai disederhanakan.
- Tamu: HP langsung ke halaman Masuk; web desktop: hero + alasan pilih Stroban (tanpa klaim palsu) + "Masuk/Daftar".

## D1. Loyalty tier: Silver · Gold · Diamond
- Tier ditentukan dari POIN YANG DIDAPAT (bukan saldo) dalam 12 bulan terakhir, jadi menukar poin tidak menurunkan tier. Semua member mulai di Silver.
- Batas poin, warna, benefit tiap tier disimpan di database, diubah owner di Pengaturan. Benefit kosong → disembunyikan.
- Tier dihitung di server, bukan di tampilan. Hapus tier tertulis mati di `Profile.tsx`.
- Turun tier hanya dievaluasi sebulan sekali; naik tier langsung.
- Badge tier di Akun & kartu Poin beranda + progress "X poin lagi ke Gold". Warna badge: Silver `#8A9099`, Gold `#B8892B`, Diamond `#2563EB` (hanya badge/progress).
- Poin TIDAK didapat dari SPK (keputusan Pram); sumber poin tetap transaksi lewat app.

## D2. Favorit, keranjang, bagikan (Katalog)
- Favorit (♥) di kartu & detail, tersimpan di database per akun (unik per produk). Tamu → popup login lalu tersimpan. Daftar di Akun › Favorit.
- Keranjang tetap ada, disimpan di database per akun (tamu: localStorage, digabung saat login). Keranjang → "Booking" langkah 1.
- Bagikan: pakai `navigator.share` di HP/Android; cadangan: salin link + tombol WhatsApp. Link = URL kanonis produk `https://www.bengkelstroban.com/katalog/<nama>-<uuid>` + `?utm_source=share&utm_medium=<whatsapp|copy|native>`. Untuk iklan Meta pakai `utm_source=meta&utm_medium=paid`.
- Pratinjau link (WA/FB/IG/Meta Ads) WAJIB dari HTML server; crawler Meta tidak menjalankan JavaScript (Helmet saja tidak cukup). Setiap produk: og:title, og:description, og:image (foto produk 1200×630, cadangan og-image.png), og:url kanonis, og:type product, product:price:amount + currency IDR.
- Produk aktif masuk sitemap.xml (dibuat otomatis dari database). Produk nonaktif: noindex.
- Meta Ads: siapkan feed katalog produk (CSV/XML dari database) untuk Commerce Manager dan event Meta Pixel ViewContent, AddToWishlist, AddToCart, Schedule (booking) — hanya setelah izin cookie diterima.

## E. Dashboard internal (target)
- Halaman awal sesuai peran: mekanik → antrean SPK saya; admin_cabang → SPK cabang hari ini; staff/CS → Booking masuk; admin/owner → Ringkasan hari ini.
- Sidebar maks 7 grup, semua bahasa Indonesia: Hari Ini · Servis (SPK, Booking masuk, Kapasitas slot) · Harga (Pricelist, Layanan, Ban) · Pelanggan (Pelanggan & kendaraan, CRM) · Promo & Loyalty (satu halaman bertab: Promo, Voucher, Poin & cashback, Reward, Banner, Popup) · Laporan · Pengaturan.
- Pricelist wajib ada di sidebar (halaman internal paling sering dipakai bersama SPK).
- Tabel admin: maks 6 kolom (kartu di HP), cari + filter chip di atas, aksi baris di menu ⋯, filter di URL.
- Laporan: 8 laporan inti, sumber utama SPK (transaksi nyata), bukan booking: Ringkasan harian/bulanan · Omzet per cabang & kategori · Layanan/produk terlaris · Kinerja cabang & mekanik · Pelanggan (baru/kembali, aktif di app, data belum lengkap) · Booking app (jumlah, sumber, jadi SPK, batal) · Promo & loyalty (biaya diskon, poin, cashback) · Pembayaran & piutang.
- Setiap laporan: filter standar sama (Periode: Hari ini/7 hari/Bulan ini/Pilih tanggal · Cabang · Kategori opsional) → 3–4 kartu angka → 1 grafik → tabel → Ekspor Excel/PDF di posisi yang sama.
- Pengaturan: satu halaman bersection: Bengkel (cabang, jam, slot, jemput) · Harga & layanan · Promo & loyalty (aturan poin/cashback) · Notifikasi (jenis on/off + penerima) · Tampilan (logo, banner) · Pengguna & peran · Legal · Sistem (owner: mode perbaikan, versi app, paksa refresh). Setiap setelan: label + 1 kalimat penjelasan + nilai bawaan; semua tersimpan di database, bukan di kode.
- Notifikasi internal "pendaftar baru": hanya ke peran yang dipilih di Pengaturan, sebagai ringkasan harian.
- Halaman/menu internal yang jarang dipakai dihapus dari menu (route dialihkan); SPK dan Pricelist disederhanakan, bukan ditambah fitur.

## F. Cara kerja perubahan
- Kerjakan per tahap kecil (satu layar/fitur per perubahan). Jangan merombak file yang tidak diminta.
- Hapus fitur = sembunyikan UI + alihkan route; tabel database tetap.
- Setelah selesai, cek di lebar 360, 390, 412 px dan desktop 1280 px: tidak ada teks terpotong, tidak ada scroll samping, satu tombol merah.
- Tulis ringkasan perubahan + file yang diubah dalam bahasa Indonesia.
