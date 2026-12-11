---
applyTo: "src/**/*.tsx,src/**/*.ts,src/**/*.css"
---
# Gaya referensi Pinterest A (Beranda) & B (Detail) — wajib untuk layar pelanggan

Sumber: mockup "Gaya referensi Pinterest" (PBeranda, PDetail) di canvas desain Pram. Mockup memakai Inter + merah #E01B1B; di app WAJIB diganti **Montserrat + #D60000** dan ukuran mengikuti aturan compact (`.github/copilot-instructions.md` bagian B). Angka px di bawah = ukuran di HP 390px; tulis dalam rem bila ≥14px.

## Dasar
- Latar layar pelanggan: abu terang `#F2F3F5` (bukan putih). Kartu: putih.
- Samakan permukaan: kartu `#FFFFFF`, kontrol netral `#F1F2F4` (aktif `#E3E5E9`). Hindari putih/abu semi-transparan atau gradien; efek kaca hanya pada komponen yang secara eksplisit ditentukan referensi UI.
- Copy UI dibuat sesingkat mungkin. Tombol, navigasi, chip, label langkah, dan judul kartu maksimal 3 kata serta satu baris pada lebar 360 px. Teks bantu maksimal 6 kata dan hanya bila perlu; ringkas atau hapus jika tidak muat. Jangan kecilkan font melewati batas, potong kata, atau biarkan teks meluber. Dua baris hanya untuk judul hero/detail yang memang disetujui referensi; data dinamis panjang boleh ellipsis satu baris jika nilai lengkap tetap bisa diakses.
- Radius: kartu besar 24px · kartu kecil/strip 18px · kartu produk 22px · thumbnail 14px · tombol/chip bulat penuh.
- Bayangan lembut saja: kartu besar `0 10px 30px rgba(26,29,35,0.08)`, kartu kecil `0 2px 8px rgba(26,29,35,0.06)`. Tanpa garis tepi kecuali chip tidak aktif (`#DADDE2`).
- Gelap aksen: `#1A1D23` (chip aktif, avatar, tombol panah sekunder, tile "Semua", badge durasi).
- Teks kedua `#5C6370`. Merah `#D60000` hanya: tombol utama, item nav aktif, titik notif/status, badge tag produk (teks merah di atas putih).
- Ikon garis 2px (lucide), 20px; ikon di tombol bulat 16–18px.

## A. Beranda (pelanggan login), atas → bawah
1. **Header**: kiri sapaan kecil ("Selamat sore, Budi", 15px `#5C6370`) + judul besar 2 baris ("Mau servis / apa hari ini?", 28px/800, line-height 1.08, letter-spacing -0.02em). Kanan: tombol lonceng bulat putih 44px (titik merah 8px kalau ada notif baru) + avatar bulat gelap 44px berisi inisial. Pelanggan: TANPA menu ☰. Selain pelanggan: ☰ tetap ada (lihat bawah).
2. **Kartu Booking cepat** (putih, radius 24, padding 8/8/8/16): 3 baris bisa diketuk, tinggi min 60px, dipisah garis `#EEF0F3`: Cabang · Tanggal & jam · Kendaraan (label 12px abu + nilai 15px/600, ikon 20px abu di kiri). Nilai terisi otomatis (cabang terakhir, slot terdekat, kendaraan utama). Kanan: tombol merah bulat 60px berpanah → lanjut ke Booking dengan isian itu.
3. **Kategori** (scroll samping, jarak 8–12): tile pertama gelap "Semua" (tinggi 64, radius 18, ikon grid dalam kotak 40px bergaris putih 25%, teks "Semua" + "54 layanan"); tile lain putih 92×64, label 14px/700 + jumlah 12px abu. Jumlah dari data asli.
4. **Strip servis berjalan** (hanya kalau ada booking/SPK aktif): putih radius 18, titik merah 10px, judul "Avanza sedang dikerjakan" 14/700 + "Cabang · estimasi selesai 14.30" 12px abu, chevron kanan → Detail Servis.
5. **Promo** (hanya kalau ada promo aktif): kartu gelap `#1F2328` radius 24, tinggi ±196; foto di separuh kanan; eyebrow "PROMO SPESIAL" 11px/600 letter-spacing 0.1em; judul 26px/800; harga 13px abu terang; badge kaca "Waktu terbatas" kanan atas; tombol panah putih bulat 36px kiri bawah.
6. **Kartu Poin & tier** (hanya kalau member punya poin): badge tier + saldo + progress ke tier berikutnya, gaya kartu putih radius 18.
7. **"Pilihan untuk <mobil>"**: judul seksi 20–22px/800 + "Lihat semua ›" 14px abu (area sentuh 44). Chip urut (pill 40px): aktif gelap isi `#1A1D23` teks putih, tidak aktif putih bergaris `#DADDE2`. Kartu produk geser samping lebar 240: foto atas 136px, badge tag putih teks merah (kiri atas), tombol ♥ putih bulat 32 (kanan atas), bawah nama 15/700 + sub 13 abu + tombol panah gelap bulat 36.
8. **Bar navigasi bawah mengambang**: pil gelap `rgba(26,29,35,0.78)` + blur, kiri-kanan 24px dari tepi, bawah 24px + safe-area, tinggi 68, radius 34, bayangan `0 12px 30px rgba(26,29,35,0.25)`. Item aktif = pil merah 48px berikon + label; item lain ikon putih 48×48 tanpa label (aria-label wajib). Item: Beranda · Katalog · Booking · Servis · Akun. Konten halaman diberi padding bawah supaya tidak tertutup bar.

## B. Detail produk/layanan
1. **Hero** foto 400px (≈ 55% layar), sudut bawah radius 32. Di atas foto: tombol kembali (kiri) dan **Bagikan** + **♥ Favorit** (kanan), semuanya bulat 44px putih 85% + blur.
2. Teks di hero (kiri atas, di bawah tombol): eyebrow kategori 12px/700 letter-spacing 0.16em; judul 2 baris 36–40px/800 line-height 1 letter-spacing -0.03em; sub "untuk Toyota Avanza" 14px. Kanan bawah hero: badge gelap durasi "± 90 menit". Kiri bawah: rating ★ + jumlah ulasan HANYA kalau data ulasan asli ada.
3. **Galeri**: grid 4 thumbnail tinggi 64 radius 14, jarak 8; terpilih bergaris merah 2px; kotak terakhir gelap "+N" kalau foto lebih banyak.
4. **Kartu garansi** (kalau produk punya `warranty_info`): putih radius 18, ikon perisai hijau dalam lingkaran `#E6F4EA`, judul + syarat singkat, badge hijau "Bergaransi".
5. **"Yang dikerjakan"**: judul seksi 20px/800 + "Rincian ›"; grid 3 kolom kartu putih radius 16 padding 12: nomor dalam kotak 28px tint merah `#FDECEC` teks merah, label 12px abu, nilai 14px/700. Isi dari data produk; tanpa data → seksi disembunyikan.
6. **Bar bawah mengambang**: kartu putih radius 24 tinggi 84, kiri-kanan 16, bawah 20 + safe-area, bayangan `0 12px 30px rgba(26,29,35,0.12)`. Isi: "Harga" 12px abu + harga 24px/800 · garis pemisah 1px · tombol keranjang bulat 48 (putih, garis `#DADDE2`) · tombol merah pil "Booking →" tinggi 3.125rem.

## Menu ☰ (hanya untuk peran selain customer)
- Tetap ada di header untuk admin, admin_cabang, staff, mekanik, head_mekanik. Isi wajib: **Pricelist**, **Dashboard (panel)**, **Mode gelap** (switch), lalu Keluar. Pelanggan tidak melihat ☰ dan tidak punya mode gelap.
- Mode gelap hanya bisa dinyalakan oleh peran internal (dari ☰). Akun customer selalu tampilan terang.
