# Tahap 1 — Font Montserrat di seluruh app

## Ringkasan (5 baris)
- Ganti font dasar app dari Poppins / Lora / SF Pro menjadi Montserrat (400–800).
- Yang berubah hanya nama font dan tautan Google Fonts; ukuran teks, ketebalan, warna, jarak, dan tata letak tetap.
- Lembar cetak SPK Service dan SPK Ban ikut memakai Montserrat.
- Tidak ada database, tabel, RLS, trigger, atau edge function yang disentuh.
- Warna merah Stroban belum disentuh — itu Tahap 2.

## File yang disentuh (6 file)
1. `index.html` — tautan Google Fonts `Poppins + Lora` → `Montserrat:wght@400;500;600;700;800`.
2. `src/index.css` — `--font-sans` dan `--font-serif` di blok `:root` dan `.dark`; `font-family` pada rule `body`; `font-family` pada rule `h1–h6`; nilai `--lg-font`.
3. `tailwind.config.ts` — `theme.extend.fontFamily`: `sans` dan `serif` pakai `Montserrat`, `mono` jadi `['Montserrat', 'system-ui', 'sans-serif']`.
4. `src/pages/spk/SPKPrint.tsx` — `fontFamily` inline `"Inter, system-ui, sans-serif"` → Montserrat, dan konstanta `MONO` (`JetBrains Mono`) → Montserrat.
5. `src/components/spk/ban/BanPrintSheet.tsx` — dua `fontFamily` inline (`Inter` dan `JetBrains Mono`) → Montserrat.
6. `public/offline.html` — `"Montserrat"` ditambahkan paling depan di `font-family` body.

## Perkiraan kredit: ±1 kredit
Alasan: 6 file, seluruhnya penggantian teks nama font — tanpa query data, tanpa migration, tanpa deploy function. Verifikasi cukup build + cek tampilan.

## Yang TIDAK diubah
- Warna apa pun, termasuk merah `#ff2b2b` (Tahap 2).
- Halaman Masuk dan gambar `hero-masuk.webp` (Tahap 3).
- Database, tabel, policy, RLS, trigger, edge function.
- `src/integrations/**` dan `src/tailwind.config.lov.json` (snapshot konfigurasi bawaan Lovable).
- Ukuran teks, `font-weight`, `letter-spacing`, padding, struktur komponen.

## Risiko kecil
Montserrat sedikit lebih lebar dari Poppins, jadi teks panjang di kartu sempit bisa terlihat lebih penuh. Tidak ada perubahan struktur, jadi mudah dikembalikan.
