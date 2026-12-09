# Aturan kunci Stroban Member (Lovable + Copilot) — v1.1, 9 Des 2026

Aplikasi bengkel Stroban: web + Android (satu kode React/Vite/Tailwind/shadcn + Supabase + Capacitor). Pemilik keputusan: Pram. Aturan ini WAJIB diikuti setiap perubahan. Kalau permintaan bertentangan dengan aturan ini, tanyakan dulu, jangan pilih sendiri.

## A. Jangan disentuh tanpa perintah eksplisit
- Login & akun: `supabase/functions/phone-otp-login`, `supabase/functions/admin-user-ops`, `src/components/auth/*` (NativeLoginScreen, LegalSheet, MergedAccountGuard), `src/lib/phoneOtp*`. Login hanya WhatsApp OTP + Google. Jangan tambah login email.
- Skema database, RLS, trigger, edge function. Perubahan DB hanya lewat migration baru (dengan GRANT eksplisit untuk tabel baru). Jangan hapus tabel/kolom; sembunyikan UI-nya saja.
- Route lama: jangan dihapus, alihkan dengan `<Navigate>`/`LegacyRedirect` (APK lama masih memanggilnya).
- Jangan tambah paket npm, font, atau warna baru.

## B. Gaya (dari shared/aturan-desain-ui.md)
- Font hanya Montserrat. Ketebalan 400/500/600/700 (800 hanya judul hero).
- Ukuran dasar fluid: `html{font-size:clamp(14.5px,13.5px+0.25vw,16px)}`. Ukuran ≥14px pakai rem; <14px tetap px. Teks isi min 12px, label min 10px.
- Merah hanya `#D60000` (hover/tekan `#B80000`). Teks `#1A1D23`, teks kedua `#4B515C`, garis `#E5E7EB`, latar putih, isi abu `#F1F2F4`.
- Spacing hanya 4·8·12·16·20·24·32. Dalam komponen 8, antar elemen 12, antar kelompok 16, antar section 20–24, padding layar 20 (16 di <360px), padding kartu 16.
- Tombol & input: tinggi `h-[3.125rem]`, `rounded-full`, padding kiri-kanan 16px. Input selebar tombol di bawahnya. Tombol ikon: squircle 3.125rem `rounded-2xl`.
- Badge tinggi 24, chip 32, jarak antar badge/chip 8. Radius kartu 20, sheet bawah 28.
- Teks tidak boleh mepet tepi kotak (min 16px di kartu).
- Fokus input tanpa garis/glow merah: pakai `input-plain` di input + `field-wrap` di bungkus.
- Kotak angka (OTP/PIN): tanpa garis tepi, latar `#F1F2F4`, aktif `#E3E5E9`.
- Area sentuh min 44×44. Ikon lucide 20px (16 di badge).

## C. Prinsip UX (tanpa tutorial)
1. Satu layar = satu tugas utama, maksimal SATU tombol merah utama.
2. Tugas inti maksimal 3 ketukan dari Beranda: Booking servis, Lihat status servis, Lihat riwayat servis.
3. Label kata kerja bahasa Indonesia sehari-hari, maks 3 kata ("Booking servis", "Lihat riwayat"). Tidak ada teks Inggris atau istilah developer di UI pelanggan. Ke pelanggan sebut "Servis", bukan "SPK/Work Order".
4. Bagian tanpa data DISEMBUNYIKAN (promo 0, voucher 0, poin 0). Tidak ada "segera hadir", halaman kosong, atau tombol buntu.
5. Angka selalu dari data asli. Dilarang angka mati (rating, jumlah pelanggan, dsb).
6. Isi otomatis: kendaraan terakhir, cabang terakhir, jadwal terdekat. Jangan minta data yang sudah ada.
7. Setiap layar punya: skeleton saat memuat, empty state dengan 1 aksi, error dengan tombol "Coba lagi".
8. Tidak ada tutorial/onboarding slide/"cara booking". Kalau butuh penjelasan, ubah desainnya.
9. Konfirmasi hanya untuk aksi yang tidak bisa dibatalkan; selain itu langsung jalan + toast dengan "Urungkan".
10. Popup promo maksimal 1x per promo per pengguna. Notifikasi pelanggan hanya transaksi (booking dikonfirmasi, servis mulai/selesai/siap diambil, pengingat servis, poin masuk) + maks 1 promo/minggu.

## D. Struktur app pelanggan (target)
Bar bawah 5 item: Beranda · Katalog · Booking (tengah, merah) · Servis · Akun. Tidak ada menu ☰ di header (duplikat bar bawah).
- Beranda (login), urutan: header sapaan + lonceng + cari → Kartu Servis Berjalan (kalau ada booking/SPK aktif; ketuk = detail) ATAU Kartu Kendaraan (plat, servis terakhir, servis berikutnya dari next_service_date, tombol "Booking servis") → 4 aksi cepat (Booking, Riwayat, Cek harga, Chat bengkel/WA) → kategori layanan (4 + Semua) → promo (hanya kalau aktif) → Poin & voucher (hanya kalau >0).
- Dibuang dari Beranda login: HowToBook, TrustStrip, WhyChooseUs, StatsBanner, Testimonial statis, AccountChecklistCard (diganti wajib Lengkapi Profil saat login), Footer penuh (pindah ke Akun › Bantuan).
- Servis (ganti nama "Pesanan"): tab Berjalan / Riwayat; kartu: tanggal, cabang, plat, ringkas item, total, status. Detail Servis = SATU halaman (timeline status, rincian item & harga, nota, tombol "Booking lagi"). Halaman detail lama (BookingStatus, service/completed, invoice, my-booking/:id, spk/:id/track untuk pelanggan) dialihkan ke sini.
- Booking: 3 langkah di satu halaman: 1) Kendaraan + layanan (prefill, termasuk isi keranjang), 2) Cabang + tanggal + jam (prefill terdekat/terakhir), 3) Ringkasan + harga + voucher terbaik otomatis → "Booking". Dari Katalog: "Booking layanan ini" membuka Booking dengan layanan terpilih.
- Katalog: cari + filter kategori + kartu produk/layanan → detail. Setiap kartu & detail punya 3 aksi: ♥ Favorit, Simpan ke keranjang, Bagikan (lihat D2). Tombol merah di detail: "Booking layanan ini".
- Akun: profil + badge tier, Kendaraan saya, Favorit, Poin & Voucher (gabungan loyalty + cashback + voucher + tukar reward bila ada), Pengingat servis (toggle), Cabang & kontak, Bantuan (WA CS, FAQ, Kritik & saran, Syarat, Privasi), Keluar.
- Tamu (web desktop/link): hero + alasan pilih Stroban (tanpa klaim palsu) + ulasan asli + "Masuk/Daftar". HP tamu langsung ke halaman Masuk.

## D1. Loyalty tier: Silver · Gold · Diamond
- Tier ditentukan dari POIN YANG DIDAPAT (bukan saldo) dalam 12 bulan terakhir, jadi menukar poin tidak menurunkan tier. Semua member mulai di Silver.
- Batas poin, warna, dan daftar benefit tiap tier disimpan di database (tabel pengaturan tier, diubah owner di Pengaturan › Promo & loyalty). Benefit kosong → bagiannya disembunyikan.
- Tier dihitung di server (fungsi/view database), BUKAN di kode tampilan. Hapus perhitungan tier yang ditulis mati di `Profile.tsx` (Basic/Silver 500/Gold 2000).
- Turun tier hanya dievaluasi sebulan sekali; naik tier langsung.
- Tampilan: badge tier di header Akun dan di kartu Poin beranda; progress bar "X poin lagi ke Gold"; halaman tier berisi benefit tiap tier. Warna badge: Silver `#8A9099`, Gold `#B8892B`, Diamond `#2563EB` (hanya untuk badge/progress, bukan tombol).
- Poin juga didapat dari SPK yang selesai (transaksi nyata), bukan hanya booking app. Aturan konversi poin diatur di Pengaturan.

## D2. Favorit, keranjang, bagikan (Katalog)
- Favorit (♥): ikon hati di kartu dan detail produk; tersimpan di database per akun (tabel favorit: user, jenis produk, id produk, unik). Tamu yang menekan ♥ → popup login, lalu otomatis tersimpan. Daftar di Akun › Favorit.
- Keranjang: tetap ada. Isi keranjang disimpan di database per akun (bukan hanya localStorage) supaya sama di HP dan web; tamu boleh localStorage lalu digabung saat login. Dari keranjang → "Booking" (isi langsung masuk langkah 1).
- Bagikan: pakai `navigator.share` di HP/Android; cadangan: salin link + tombol WhatsApp. Link = URL kanonis produk `https://www.bengkelstroban.com/katalog/<nama>-<uuid>` + `?utm_source=share&utm_medium=<whatsapp|copy|native>`. Untuk iklan Meta pakai `utm_source=meta&utm_medium=paid`.
- Pratinjau link (WA/FB/IG/Meta Ads) WAJIB dari HTML server; crawler Meta tidak menjalankan JavaScript (Helmet saja tidak cukup). Setiap produk: og:title, og:description, og:image (foto produk 1200×630, cadangan og-image.png), og:url kanonis, og:type product, product:price:amount + currency IDR.
- Produk aktif masuk sitemap.xml (dibuat otomatis dari database). Produk nonaktif: noindex.
- Meta Ads: siapkan feed katalog produk (CSV/XML dari database) untuk Commerce Manager dan event Meta Pixel ViewContent, AddToWishlist, AddToCart, Schedule (booking) — hanya setelah izin cookie diterima.

## E. Dashboard internal (target)
- Halaman awal sesuai peran: mekanik → antrean SPK saya; admin_cabang → SPK cabang hari ini; staff/CS → Booking masuk; admin/owner → Ringkasan hari ini.
- Sidebar maks 7 grup, semua bahasa Indonesia: Hari Ini · Servis (SPK, Booking masuk, Kapasitas slot) · Harga (Pricelist, Layanan, Ban) · Pelanggan (Pelanggan & kendaraan, CRM) · Promo & Loyalty (satu halaman bertab: Promo, Voucher, Poin & cashback, Reward, Banner, Popup) · Laporan · Pengaturan.
- Pricelist wajib ada di sidebar (halaman internal paling sering dipakai bersama SPK).
- Tabel admin: kolom maks 6 di desktop, kartu di HP; pencarian + filter chip di atas; aksi baris lewat menu ⋯; filter tersimpan di URL.
- Laporan: 8 laporan inti, sumber utama SPK (transaksi nyata), bukan booking: Ringkasan harian/bulanan · Omzet per cabang & kategori · Layanan/produk terlaris · Kinerja cabang & mekanik · Pelanggan (baru/kembali, aktif di app, data belum lengkap) · Booking app (jumlah, sumber, jadi SPK, batal) · Promo & loyalty (biaya diskon, poin, cashback) · Pembayaran & piutang.
- Setiap laporan: filter standar sama (Periode: Hari ini/7 hari/Bulan ini/Pilih tanggal · Cabang · Kategori opsional) → 3–4 kartu angka → 1 grafik → tabel → Ekspor Excel/PDF di posisi yang sama.
- Pengaturan: satu halaman bersection: Bengkel (cabang, jam, slot, jemput) · Harga & layanan · Promo & loyalty (aturan poin/cashback) · Notifikasi (jenis on/off + penerima) · Tampilan (logo, banner) · Pengguna & peran · Legal · Sistem (owner: mode perbaikan, versi app, paksa refresh). Setiap setelan: label + 1 kalimat penjelasan + nilai bawaan; semua tersimpan di database, bukan di kode.
- Notifikasi internal "pendaftar baru": hanya ke peran yang dipilih di Pengaturan, sebagai ringkasan harian, bukan per orang ke semua staf.

## F. Cara kerja perubahan
- Kerjakan per tahap kecil (satu layar/fitur per perubahan). Jangan merombak file yang tidak diminta.
- Hapus fitur = sembunyikan UI + alihkan route; tabel database tetap.
- Setelah selesai, cek di lebar 360, 390, 412 px dan desktop 1280 px: tidak ada teks terpotong, tidak ada scroll samping, satu tombol merah.
- Tulis ringkasan perubahan + file yang diubah dalam bahasa Indonesia.
