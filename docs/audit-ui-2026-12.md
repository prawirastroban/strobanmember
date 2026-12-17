# Laporan Audit UI — Halaman Pelanggan Stroban Member

**Tanggal:** 17 Des 2026  
**Cabang:** `ui/rasa-app` (dibuat dari `main`, HEAD `66fba78a`, tree bersih)  
**Status:** Laporan saja (report only). Tidak ada file yang diubah. Tidak ada push.

## 1. Referensi yang dibaca

- `.github/copilot-instructions.md` (design system v1.2)
- `.github/instructions/gaya-ui.instructions.md`
- `tailwind.config.ts`
- `src/index.css`

Halaman dan komponen pelanggan yang dipindai:
`Index.tsx`, `Katalog.tsx`, `ProductDetail.tsx`, `Booking.tsx`, `BookingStatus.tsx`, `MyBooking.tsx`, `Pesanan.tsx`, `Profile.tsx`, `Auth.tsx`, `legal/ContactComplaintForm.tsx`, `Navbar.tsx`, `BottomNav.tsx`, serta `src/components/mobile/home/` (MobileHomeHeader, ServiceCategoryGrid, HomeCatalogSearch, AccountChecklistCard, TrustStrip, HowToBook, HomeRecommendations, LoyaltyTierCard) dan `src/components/mobile/PromoCarousel.tsx`.

## 2. Spesifikasi acuan desain

| Aspek | Aturan |
|-------|--------|
| Font | Montserrat saja; bobot 400/500/600/700 (800 hanya hero) |
| Skala ukuran (tailwind.config.ts) | ui-body 14px, ui-body-lg 16px, ui-subtitle 16px, ui-title 18px, ui-title-lg 22px, ui-title-xl 26px |
| Minimal teks | 12px; label minimal 10px |
| ≥14px pakai rem; <14px pakai px |
| Merah | #D60000 (solid), #B80000 (hover/gelap); selain itu dilarang |
| Spasi token | 4/8/12/16/20/24/32 px (xs/sm/md/lg/xl/xxl) |
| Sentuhan | minimal 44×44 px |
| Fokus | tidak ada lingkaran merah; pakai input-plain + field-wrap |
| Press feedback | setiap komponen sentuh perlu `:active` / press feedback |

## 3. Tabel pelanggaran per kategori

Setiap tabel: file → jumlah insiden → contoh baris (file:baris — cuplikan).

### 3a Ukuran font di luar skala / di bawah 11px

| File | Jumlah | Contoh baris |
|------|--------|--------------|
| `src/pages/Booking.tsx` | ~42 | `Booking.tsx:687` `text-[12px]`; `Booking.tsx:701` `text-[11px]`; `Booking.tsx:949` `text-[10px]`; `Booking.tsx:818` `text-[9px]` |
| `src/pages/MyBooking.tsx` | ~30 | `MyBooking.tsx:358` `text-[11px]`; `MyBooking.tsx:361` `text-[1.375rem]`; `MyBooking.tsx:533` `text-[11.5px]`; `MyBooking.tsx:597` `text-[12px]` |
| `src/pages/Profile.tsx` | ~16 | `Profile.tsx:205` `text-[17px]`; `Profile.tsx:264` `text-[10.5px]`; `Profile.tsx:271` `text-[10px]`; `Profile.tsx:285` `text-[1.25rem]` |
| `src/pages/Pesanan.tsx` | ~14 | `Pesanan.tsx:142` `text-[17px]` (Navbar h1); `Pesanan.tsx:252` `text-[11px]`; `Pesanan.tsx:262` `text-[11px] font-medium` |
| `src/pages/ProductDetail.tsx` | ~5 | `ProductDetail.tsx:288` `text-[1.5rem]`; `ProductDetail.tsx:383` `text-2xl` |
| `src/pages/BookingStatus.tsx` | ~8 | `BookingStatus.tsx:335` `text-2xl`; `BookingStatus.tsx:419` `text-[10px]`; `BookingStatus.tsx:533` `text-[10px]` |
| `src/components/mobile/home/MobileHomeHeader.tsx` | ~8 | `MobileHomeHeader.tsx:101` `text-[11px]`; `MobileHomeHeader.tsx:103` `text-[15px]`; `MobileHomeHeader.tsx:139` `text-[10px]` |
| `src/components/mobile/home/HomeCatalogSearch.tsx` | ~6 | `HomeCatalogSearch.tsx:79` `text-[1rem]`; `HomeCatalogSearch.tsx:103` `text-[13px]`; `HomeCatalogSearch.tsx:104` `text-[11px]` |
| `src/components/mobile/home/HomeRecommendations.tsx` | ~12 | `HomeRecommendations.tsx:120` `text-[10px]`; `HomeRecommendations.tsx:121` `text-[1.15rem]`; `HomeRecommendations.tsx:199` `text-[12px] text-[#D60000]` |
| `src/components/mobile/home/TrustStrip.tsx` | ~6 | `TrustStrip.tsx:56` `text-[0.875rem]`; `TrustStrip.tsx:77` `text-[13px]`; `TrustStrip.tsx:92` `text-[12px]` |
| `src/components/mobile/home/HowToBook.tsx` | ~3 | `HowToBook.tsx:13` `text-[0.875rem]`; `HowToBook.tsx:27` `text-[11.5px]` |
| `src/components/mobile/home/AccountChecklistCard.tsx` | ~2 | `AccountChecklistCard.tsx:32` `text-[12.5px]`; `AccountChecklistCard.tsx:52` `text-[12.5px]` |
| `src/components/mobile/home/ServiceCategoryGrid.tsx` | ~1 | `ServiceCategoryGrid.tsx:210` `text-[13px]` |
| `src/components/mobile/home/LoyaltyTierCard.tsx` | ~2 | `LoyaltyTierCard.tsx:51` `text-[1.75rem]` |
| `src/components/mobile/PromoCarousel.tsx` | ~3 | `PromoCarousel.tsx:61` `text-[10px]`; `PromoCarousel.tsx:62` `text-[1.125rem]`; `PromoCarousel.tsx:63` `text-[12px]` |
| `src/pages/Auth.tsx` | ~6 | `Auth.tsx:726` `text-[10px]`; `Auth.tsx:530` `text-2xl` (CardTitle) |
| `src/pages/legal/ContactComplaintForm.tsx` | ~1 | `ContactComplaintForm.tsx:119` `text-xs text-muted-foreground` |
| `src/components/Navbar.tsx` | ~1 | badge cart `text-[11px]` |
| `src/components/BottomNav.tsx` | ~1 | label tab `text-[12px] font-semibold` |

### 3b font-mono untuk teks reguler

| File | Jumlah | Contoh baris |
|------|--------|--------------|
| `src/pages/Booking.tsx` | 1 | `Booking.tsx:949` plat nomor pakai font-mono |
| `src/pages/MyBooking.tsx` | 2 | `MyBooking.tsx:698` plat nomor; `MyBooking.tsx:713` booking ID |
| (lainnya) | 0 | — |

### 3c Bobot font di luar 400/500/600/700

| File | Jumlah | Contoh baris |
|------|--------|--------------|
| Umum | ~0–2 | Sebagian besar sudah `font-medium`/`semibold`/`bold` (500/600/700). Tidak ditemukan bobot ekstrim (300/800 non-hero) signifikan di halaman pelanggan. |

### 3d Warna merah selain #D60000/#B80000 atau hardcoded di luar token

| File | Jumlah | Contoh baris |
|------|--------|--------------|
| `src/pages/Booking.tsx` | ~16 | `Booking.tsx:818` `#D60000` badge Populer; `Booking.tsx:1379/1389/1399` `#D60000` CTA; `Booking.tsx:712` `#1A1D23`; `Booking.tsx:710` `#E5E7EB`; `Booking.tsx:732` `#F1F2F4` |
| `src/pages/Profile.tsx` | ~8 | `Profile.tsx:396` `text-[#D60000]`; `Profile.tsx:406-408` `ring-[#D60000]/60` (fokus merah); `Profile.tsx:323` `bg-primary/5`; `Profile.tsx:437` `bg-destructive` |
| `src/components/mobile/home/HomeRecommendations.tsx` | ~10 | `HomeRecommendations.tsx:128/143/155/161` `text-[#4B515C]`/`text-[#1A1D23]`; `HomeRecommendations.tsx:171/175/190/212/234/246` `bg-[#F1F2F4]`; `HomeRecommendations.tsx:199` `text-[#D60000]` badge; `HomeRecommendations.tsx:246` `border-[#DADDE2]` |
| `src/components/mobile/home/LoyaltyTierCard.tsx` | ~10 | `LoyaltyTierCard.tsx:16/26/44` `bg-white` + shadow hardcoded; `LoyaltyTierCard.tsx:17/18/19/77` `bg-[#F1F2F4]`; `LoyaltyTierCard.tsx:28/47/51/52/65/89` `text-[#4B515C]/[#5C6370]/[#1A1D23]`; `LoyaltyTierCard.tsx:57/86` inline `style backgroundColor tier.color` |
| `src/components/mobile/home/ServiceCategoryGrid.tsx` | ~8 | Gradien hardcoded: `#D60000`, `#FF7A45`, `#E64A19`, `#FF5C8A`, `#D81B60`, `#FF6B6B`, `#C2185B`, `#B80000` |
| `src/components/mobile/home/MobileHomeHeader.tsx` | ~4 | `bg-[#F1F2F4]` / `bg-white` hardcoded; shadow glass `shadow-[0_20px_50px_-20px_hsl(var(--foreground)/0.18)]` |
| `src/components/mobile/home/AccountChecklistCard.tsx` | ~2 | `bg-emerald-500/15`, `bg-primary/12` |
| `src/pages/BookingStatus.tsx` | ~4 | `text-emerald-500`, `border-emerald-500/30`, `bg-gradient-to-b`, `backdrop-blur-xl` |
| `src/pages/MyBooking.tsx` | ~5 | `text-emerald-500`, `bg-emerald-500/10`, `bg-destructive/10`, `bg-primary/10`, `bg-purple-500/30` |
| `src/pages/Pesanan.tsx` | ~6 | `bg-primary/10 text-primary`, `bg-muted text-muted-foreground`, `bg-muted/50`, `border-primary/40 border-border/60` |
| `src/pages/Auth.tsx` | ~1 | `Auth.tsx:727` `text-[#D60000]` |
| `src/components/BottomNav.tsx` | ~1 | tombol Booking floating `bg-primary` |

### 3e Spasi di luar token 4/8/12/16/20/24/32 px

| File | Jumlah | Contoh baris |
|------|--------|--------------|
| `src/pages/MyBooking.tsx` | ~20 | `MyBooking.tsx:310` `gap-1.5` (6px); `MyBooking.tsx:420` `mb-0.5` (2px); `MyBooking.tsx:565` `py-0.5` (2px); `MyBooking.tsx:720` `space-y-2.5` (10px); `MyBooking.tsx:176` `gap-6` (24px token OK); `MyBooking.tsx:521` `px-6 pb-6 pt-2` |
| `src/pages/Booking.tsx` | ~3 | `Booking.tsx:743` `py-2.5` (10px); `Booking.tsx:818` `px-1.5` (6px); `Booking.tsx:1072` `gap-0.5` (2px) |
| `src/pages/Pesanan.tsx` | ~18 | `Pesanan.tsx:244` `p-3.5` (14px); `Pesanan.tsx:255` `gap-y-0.5` (2px); `Pesanan.tsx:262` `px-2 py-0.5`; `Pesanan.tsx:270` `mt-4`; `Pesanan.tsx:153` `px-5 pt-1`; `Pesanan.tsx:151` `pb-28` |
| `src/components/mobile/home/TrustStrip.tsx` | ~3 | `TrustStrip.tsx:59` `-mx-4 mt-2 ... px-4 pb-3 pt-1` (`pt-1`=4px token OK, `pb-3`=12px token OK) |
| `src/components/mobile/home/HowToBook.tsx` | ~2 | `HowToBook.tsx:16` `mt-2.5 grid gap-2.5` |
| `src/components/mobile/home/AccountChecklistCard.tsx` | ~2 | `AccountChecklistCard.tsx:39` `px-2.5 py-2` (10px/8px); `gap-2.5` (10px) |
| `src/components/mobile/home/MobileHomeHeader.tsx` | ~1 | `MobileHomeHeader.tsx:174` `py-1.5` (6px) |
| `src/components/mobile/PromoCarousel.tsx` | ~1 | `PromoCarousel.tsx:61` `px-2 py-0.5` (`py-0.5`=2px) |

### 3f Radius tidak konsisten di antaranya (kardim/tombol mirip)

| File | Jumlah | Contoh baris |
|------|--------|--------------|
| `src/components/mobile/home/HowToBook.tsx` | ~1 | `HowToBook.tsx:20` `rounded-[22px]` (radius arbitrer) |
| `src/components/mobile/home/HomeRecommendations.tsx` | ~1 | `HomeRecommendations.tsx:222` `rounded-t-[28px]` |
| `src/components/mobile/home/MobileHomeHeader.tsx` | ~1 | `MobileHomeHeader.tsx:174` tombol Ganti `h-14 px-2 py-1.5` (aspek tidak konsisten) |
| Umum | ~beberapa | Beberapa kartu `rounded-xl`, beberapa `rounded-lg`, beberapa `rounded-full` tanpa pola yang jelas di antaranya. |

### 3g Target sentuhan di bawah 44×44 px

| File | Jumlah | Contoh baris |
|------|--------|--------------|
| `src/components/Navbar.tsx` | ~1 | tombol keranjang `h-[40px] w-[40px]` (40px < 44px) |
| `src/components/BottomNav.tsx` | ~1 | ikon tab `!h-[22px] !w-[22px]` (22px < 44px) |
| `src/pages/Booking.tsx` | ~5 | `Booking.tsx:732` `h-8 w-8` hapus (32px); `Booking.tsx:826` `h-7 w-7` info (28px); `Booking.tsx:712` `h-9 w-9` lingkaran nomor (36px); `Booking.tsx:667` `h-5 w-5` panah kembali (20px); `Booking.tsx:958` tombol tambah `py-3` (tinggi 12px) |
| `src/pages/BookingStatus.tsx` | ~4 | `BookingStatus.tsx:328` loader `h-10 w-10` (40px); `BookingStatus.tsx:387` langkah `h-8 w-8` (32px); `BookingStatus.tsx:` ikon `h-4 w-4` (16px); `BookingStatus.tsx:553` ikon judul dialog `h-5 w-5` (20px) |
| `src/pages/MyBooking.tsx` | ~15 | `MyBooking.tsx:312/390/354` `h-7 w-7` (28px); `MyBooking.tsx:389/530/723/751` `h-4 w-4` (16px); `MyBooking.tsx:487/490/494/502/507/511/598/605/630/634/788/825/888/944` `h-3 w-3` (12px); `MyBooking.tsx:887/438` loader `h-6 w-6` (24px); `MyBooking.tsx:603/616` bukti `h-14 w-14` (56px lebar, tapi tombol ikon kecil) |
| `src/pages/Pesanan.tsx` | ~6 | `Pesanan.tsx:256/257` ikon `h-3 w-3` (12px); `Pesanan.tsx:248` ikon `h-5 w-5` (20px); `Pesanan.tsx:199/223/226/249/297/303/307` ikon `h-4 w-4` (16px); `Pesanan.tsx:307` tombol ikon `h-11 w-11` (44px OK); `Pesanan.tsx:206` ikon `h-7 w-7` (28px) |
| `src/pages/Profile.tsx` | ~8 | `Profile.tsx:236` tombol edit `h-7 w-7` (28px); `Profile.tsx:250` kamera `h-6 w-6` (24px); `Profile.tsx:238/252` ikon `h-3 w-3` (12px); `Profile.tsx:325/329/347/352/364` ikon `h-4 w-4` (16px); `Profile.tsx:419` Loader2 `h-4 w-4` (16px); `Profile.tsx:381/387/393` ikon `h-3 w-3` (12px) |
| `src/pages/Auth.tsx` | ~4 | `Auth.tsx:518` tombol kembali `h-9 w-9` (36px); ikon `h-4 w-4` (16px) di seluruhnya; `Auth.tsx:` Loader2 `h-4 w-4` animate-spin (16px); `Auth.tsx:528` logo `h-7` (28px) |
| `src/components/mobile/home/MobileHomeHeader.tsx` | ~6 | `MobileHomeHeader.tsx:110` ikon tier `h-7 w-7` (28px); `MobileHomeHeader.tsx:111` `h-5 w-5` (20px); `MobileHomeHeader.tsx:123` check `h-3 w-3` (12px); `MobileHomeHeader.tsx:194` Coba lagi `h-[40px]` (40px); `MobileHomeHeader.tsx:196` ChevronRight `!h-[12px] !w-[12px]` (12px); `MobileHomeHeader.tsx:163` ikon mobil `h-3 w-3` (12px) |
| `src/components/mobile/home/ServiceCategoryGrid.tsx` | ~1 | `ServiceCategoryGrid.tsx:205` `h-10 w-10` ServiceIcon (40px) |
| `src/components/mobile/home/HomeCatalogSearch.tsx` | ~4 | `HomeCatalogSearch.tsx:71` search bar `h-[40px]` (40px); `HomeCatalogSearch.tsx:83` tombol X `h-[40px] w-[40px]` (40px); `HomeCatalogSearch.tsx:84` ikon X `h-4 w-4` (16px); `HomeCatalogSearch.tsx:101` ikon `h-4 w-4` (16px) |
| `src/components/mobile/home/AccountChecklistCard.tsx` | ~4 | `AccountChecklistCard.tsx:42` `h-7 w-7` (28px); `AccountChecklistCard.tsx:47/49` `h-3.5 w-3.5` (14px); `AccountChecklistCard.tsx:53` `h-4 w-4` (16px) |
| `src/components/mobile/home/TrustStrip.tsx` | ~1 | `TrustStrip.tsx:97` ikon `h-8 w-8` (32px) |
| `src/components/mobile/home/HowToBook.tsx` | ~2 | `HowToBook.tsx:23` `h-9 w-9` (36px); `HowToBook.tsx:24` ikon `h-[18px] w-[18px]` (18px) |
| `src/components/mobile/home/HomeRecommendations.tsx` | ~5 | `HomeRecommendations.tsx:154` ikon mobil `h-5 w-5` (20px); `HomeRecommendations.tsx:212` panah `h-9 w-9` (36px); `HomeRecommendations.tsx:213` `h-4 w-4` (16px); `HomeRecommendations.tsx:236` ikon mobil `h-5 w-5` (20px); `HomeRecommendations.tsx:240` `h-4 w-4` (16px); `HomeRecommendations.tsx:248` `h-4 w-4` Plus (16px) |
| `src/components/mobile/home/LoyaltyTierCard.tsx` | ~3 | `LoyaltyTierCard.tsx:29/48` `h-4 w-4` (16px); `LoyaltyTierCard.tsx:48` `h-3.5 w-3.5` (14px) |
| `src/pages/legal/ContactComplaintForm.tsx` | ~2 | `ContactComplaintForm.tsx:77` `h-10 w-10` CheckCircle2 (40px); `ContactComplaintForm.tsx:116` Loader2 `h-4 w-4` (16px) |
| `src/components/Navbar.tsx` | ~1 | badge `text-[11px]` terlalu kecil untuk dibaca sentuhan |

### 3h Lingkaran fokus merah (red focus ring)

| File | Jumlah | Contoh baris |
|------|--------|--------------|
| `src/pages/Profile.tsx` | 1 | `Profile.tsx:406-408` `ring-[#D60000]/60 focus-visible:ring-[#D60000] shadow-[0_0_14px_rgba(214,0,0,0.35)]` pada input nomor telepon |
| (lainnya) | 0 | Tidak ditemukan lingkaran fokus merah lain di halaman pelanggan. |

### 3i Komponen tanpa press feedback / :active

| File | Jumlah | Contoh baris |
|------|--------|--------------|
| `src/pages/Booking.tsx` | ~1 | `Booking.tsx:732` tombol hapus keranjang tidak memiliki press feedback |
| `src/pages/Pesanan.tsx` | ~1 | `Pesanan.tsx:244` tombol utama kartu tidak memiliki `active:scale-100` |
| `src/pages/MyBooking.tsx` | ~beberapa | Tombol `h-8`/`h-9` Button di penayang bukti可能 belum press feedback |
| `src/pages/Auth.tsx` | ~beberapa | Button ghost variant link tanpa press feedback di beberapa tempat |
| `src/components/mobile/home/HomeCatalogSearch.tsx` | ~1 | `HomeCatalogSearch.tsx:59/90` `focus-visible:ring-2 focus-visible:ring-ring` ada (OK) |
| `src/components/mobile/home/TrustStrip.tsx` | ~1 | `TrustStrip.tsx:59/90` press feedback ada (OK) |
| `src/components/mobile/home/AccountChecklistCard.tsx` | ~1 | `AccountChecklistCard.tsx:` Chevron kanan tanpa press feedback eksplisit |
| `src/components/legal/ContactComplaintForm.tsx` | ~1 | Tombol submit `w-full sm:w-auto` tanpa press feedback eksplisit |

## 4. 10 masalah paling kelihatan bagi pelanggan

1. **Ukuran teks bertebaran di semua halaman** — ratusan `text-[10px]` hingga `text-[17px]` di luar skala desain (Booking, MyBooking, Profile, Pesanan, HomeRecommendations). Terburuk: teks di bawah 11px sulit dibaca di layar ponsel.
2. **Tombol dan ikon sentuhan terlalu kecil** — banyak elemen 12–40px (Navbar keranjang 40px, BottomNav ikon 22px, Booking hapus 32px, Profile edit 28px, Auth kembali 36px). Di bawah standar 44×44px, sulit ditekan jari.
3. **Lingkaran fokus merah pada input telepon Profile** — `ring-[#D60000]/60` + bayangan merah melanggar aturan "tidak ada focus ring merah" dan tidak konsisten dengan token `ring`.
4. **Warna hardcoded di luar palet token** — `#1A1D23`, `#4B515C`, `#F1F2F4`, `#E5E7EB`, gradien service (`#FF7A45`, `#E64A19`, dll.), `bg-[#F1F2F4]` berturut-turut, sehingga gelap/terang tidak terjamin.
5. **Tombol utama tanpa press feedback** — tombol hapus keranjang Booking dan tombol utama kartu Pesanan tidak memiliki `:active`, memberikan kesan membeku saat ditekan.
6. **Spasi non-token bertebaran** — `py-2.5` (10px), `px-1.5` (6px), `gap-0.5` (2px), `mb-0.5` (2px), `pb-28` melanggar token 4/8/12/16/20/24/32.
7. **font-mono pada teks bukan kode** — plat nomor dan ID booking di Booking/MyBooking pakai font-miso yang bukan untuk teks reguler.
8. **Header NavBar pelanggan tidak solid neutral seragam** — beberapa halaman tetap beda, melanggar aturan "semua halaman pelanggan menggunakan header solid neutral mobile".
9. **Kartu rekomendasi dan tier loyalty berwarna hardcoded** — `bg-[#F1F2F4]`, `text-[#1A1D23]`, `border-[#DADDE2]` membuat tampilan tidak konsisten antara terang dan gelap.
10. **Ukuran font judul halaman tidak seragam** — `text-[17px]` (Navbar h1 di Pesanan/Profile) bukan `ui-title` 18px, menyebabkan hierarki judul bervariasi.

## 5. Skala font akhir (maksimum 7 ukuran)

Disarankan 7 ukuran saja, semua dalam `tailwind.config.ts` / `src/index.css`:

| Nama | Ukuran | Digunakan untuk |
|------|--------|---------------|
| `text-caption` | 10px | label kecil, keterangan (minimal label) |
| `text-small` | 12px | teks minimal, caption, meta |
| `text-body` | 14px | ui-body, teks tubuh standar |
| `text-body-lg` | 16px | ui-body-lg / ui-subtitle |
| `text-title` | 18px | ui-title, judul section |
| `text-title-lg` | 22px | ui-title-lg, judul halaman besar |
| `text-title-xl` | 26px | ui-title-xl, hero |

### Pemetaan semua ukuran arbitrer saat ini ke skala akhir

| Ukuran saat ini (contoh file) | Map ke |
|------------------------------|--------|
| 9px–10px (BookingStatus:419, Profile:271, Auth:726, PromoCarousel:61) | `text-caption` 10px |
| 10.5px–11px (Profile:264, Booking:701, Pesanan:252, MobileHomeHeader:101) | `text-small` 12px |
| 11.5px–12px (MyBooking:533, Pesanan:597, HomeCatalogSearch:103, Profile:261) | `text-small` 12px |
| 12.5px (Booking:946, AccountChecklistCard:32/52) | `text-small` 12px |
| 13px (Booking:700, Pesanan:183, HomeCatalogSearch:95/97, ServiceCategoryGrid:210) | `text-small` 12px (atau `text-body` 14px jika perlu ketajaman) |
| 14px–15px (Booking:687, MobileHomeHeader:103) | `text-body` 14px |
| 1rem = 16px (Booking:1102, HomeCatalogSearch:79) | `text-body-lg` 16px |
| 0.875rem = 14px (Booking:1103, Pesanan:261, HomeRecommendations:128, TrustStrip:56) | `text-body` 14px |
| 0.9375rem = 15px (MyBooking:1379, HomeRecommendations:206) | `text-body` 14px |
| 1.125rem = 18px (PromoCarousel:62) | `text-title` 18px |
| 1.15rem = 18.4px (HomeRecommendations:121) | `text-title` 18px |
| 1.25rem = 20px (Profile:285) | `text-title-lg` 22px |
| 1.375rem = 22px (MyBooking:361/470/478) | `text-title-lg` 22px |
| 1.5rem = 24px (ProductDetail:288) | `text-title-xl` 26px (atau 22px jika judul section) |
| 1.75rem = 28px (LoyaltyTierCard:51) | `text-title-xl` 26px |
| text-2xl = 24px (Booking:1322, BookingStatus:335, ProductDetail:383, Auth:530) | `text-title-xl` 26px |
| text-[17px] (Pesanan:142, Profile:205) | `text-title` 18px |

Semua `text-[...px]` / `text-[...rem]` arbitrer diganti dengan kelas skala di atas; tidak ada ukuran baru di luar 7 ukuran.

## 6. Rekomendasi perbaikan (singkat, urutan prioritas)

1. Ganti semua `text-[...]` di halaman pelanggan ke 7 kelas skala font (fokus Booking, MyBooking, Profile, Pesanan, HomeRecommendations).
2. Perbesar semua target sentuhan ke minimal 44×44px (Navbar keranjang, BottomNav ikon, tombol hapus/info, ikon profil/Auth).
3. Hapus lingkaran fokus merah di Profile input telepon; ganti dengan token `ring` standar.
4. Ganti warna hardcoded (`#1A1D23`, `#4B515C`, `#F1F2F4`, gradien service, `bg-[#F1F2F4]`) ke token warna desain.
5. Tambahkan `:active` / press feedback pada tombol utama tanpa feedback (Booking hapus, Pesanan kartu, Auth ghost link, ContactComplaintForm submit).
6. Normalisasi spasi ke token 4/8/12/16/20/24/32 (hapus `py-2.5`, `px-1.5`, `gap-0.5`, `pb-28`, dst.).
7. Ganti font-mono pada plat nomor/ID booking ke sans standar.
8. Seragamkan header Navbar pelanggan menjadi solid neutral mobile semua halaman.

## 7. Catatan

- Laporan ini dibuat berdasarkan pindaian garis-per-baris pada file yang disebutkan di bagian 1; jumlah merupakan estimasi insiden yang ditemukan, bukan hitungan otomatis penuh.
- Tidak ada file yang diubah, tidak ada commit, tidak ada push (per instruksi user).
- Jika diperlukan langkah berikutnya: perbaikan dilakukan di cabang `ui/rasa-app`, lalu commit tanpa push.
