# Migration: kompatibilitas voucher promo aplikasi Android lama

## Ringkasan (maks 5 baris)
- Membuat migration baru berisi SQL PERSIS dari pesan Anda (tanpa diubah sedikit pun).
- Fungsi `apply_customer_booking_voucher()` diganti: jika `promo_claim_id` kosong, klaim dicari lewat `voucher_code` milik pelanggan sendiri.
- Booking promo dari aplikasi Android versi lama tidak lagi ditolak.
- Validasi, pemakaian voucher, dan cashback tetap lewat jalur yang sama.

## Yang disentuh
- Database: 1 fungsi `public.apply_customer_booking_voucher` (CREATE OR REPLACE). 0 tabel baru.
- File: migration baru di `drizzle/migrations/` + journal/snapshot (otomatis).

## Perkiraan kredit
- 1 kredit: satu migration, SQL sudah disediakan, plus cek fungsi aktif.

## Yang TIDAK diubah
- Isi SQL, file aplikasi/frontend, policy RLS, trigger lain (termasuk `a00`/`a01`), dan data booking/voucher.
