# Tahap 3 — halaman Masuk dengan gambar yang dikirim

## Hasil pemeriksaan 2B3
- CRM, laporan keuangan, pusat kontrol, dan daftar layanan terbuka dengan akun pengguna di HP/desktop setelah pemberitahuan notifikasi ditutup.
- SPK Service dan Ban tersimpan terbuka tanpa login di HP/desktop; kedua PDF berhasil diunduh di desktop.
- Halaman offline tampil di HP/desktop.
- Ada masalah keterbacaan yang terlihat pada dashboard: beberapa judul/label terang berada di atas latar terang. Ini tidak diperbaiki karena di luar perubahan warna yang disetujui.
- Pemeriksaan perangkat Android/iOS fisik dan setiap data/diagram/dashboard tidak dilakukan.

## Perubahan Tahap 3
Gunakan gambar `hero-masuk.webp` yang sudah dikirim, tanpa menghasilkan atau mengonversi gambar baru. Ganti halaman Masuk mobile mengikuti kode Pesan 3: gambar di atas, kolom WhatsApp, persetujuan, tombol merah, serta ikon Google/email. Pertahankan langkah OTP dan akun sudah ada.

## File yang disentuh
- `src/assets/hero-masuk.webp` — gambar asli sesuai tujuan eksplisit pada prompt.
- `src/components/auth/NativeLoginScreen.tsx` — isi sesuai kode Pesan 3.
Tidak mengubah file aplikasi lainnya.

## Estimasi
Sekitar **1 kredit**, karena satu layar dan satu gambar dengan pemeriksaan tampilan serta tombol; bukan jaminan biaya aktual.

## Tidak diubah
Database/tabel, fungsi phone-otp-login, kebijakan akses, login desktop, halaman setelah login, font/warna global, dan masalah kontras dashboard. Tidak memperbaiki masalah lain.

## Pemeriksaan
Periksa kompilasi otomatis, gambar dan keterbacaan di ukuran HP serta tablet, tombol Google/email, input/consent, dan langkah OTP melalui respons simulasi tanpa mengirim WhatsApp atau membuat sesi nyata. Login nyata Google/OTP dan perangkat fisik tetap belum diuji. Jika ada error, berhenti sebelum perbaikan tambahan.

## Batas prasyarat
Pemeriksaan 2B3 telah dilakukan, tetapi tidak berarti seluruh dashboard bebas masalah: isu kontras di atas tetap ada. Persetujuan rencana ini mengizinkan Tahap 3 saja, bukan perbaikan dashboard.
