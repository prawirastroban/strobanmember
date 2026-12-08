# Tahap 2 — merah Stroban

## Ringkasan
Samakan warna sesuai prompt: merah utama `#D60000`, merah gelap `#B80000`, tanpa mengubah logo Google, tata letak, font, atau fungsi.
Pekerjaan dibagi menjadi langkah kecil; setiap langkah memerlukan persetujuan terpisah.

## Langkah 2A — pengaturan warna utama (persetujuan berikutnya)
- Ubah hanya `src/index.css` dan `tailwind.config.ts`.
- Sesuaikan delapan variabel warna di `:root` dan `.dark` persis sesuai prompt.
- Tambahkan pengaturan red/rose 400–800 sesuai prompt; tingkat warna lainnya tetap.
- Estimasi sekitar **1 kredit**, karena hanya dua file pengaturan warna dan pemeriksaan tampilan HP/desktop. Ini estimasi, bukan jaminan biaya aktual.
- Tidak mengubah database/tabel, login, gambar, Montserrat, tata letak, atau file lainnya. Tahap 3 belum dikerjakan.

## Langkah 2B — sisa warna langsung (belum disetujui)
Lakukan penggantian nilai hex dan RGB sesuai daftar prompt, dengan alpha tetap dan merah logo Google dikecualikan. Daftar kandidat saat pemeriksaan:
- `src/index.css`
- `src/components/BottomNav.tsx`
- `src/components/InstallAppBanner.tsx`
- `src/components/Navbar.tsx`
- `src/components/WhatsAppRequiredGate.tsx`
- `src/lib/feedbackPriority.ts`
- `src/pages/Auth.tsx`
- `src/pages/Profile.tsx`
- `src/pages/spk/SPKPrint.tsx`
- `src/lib/spk/spkDisplayMap.ts`
- `src/components/admin/CRMAnalytics.tsx`
- `src/components/admin/CRMDashboard.tsx`
- `src/components/admin/FinancialReport.tsx`
- `src/components/admin/ServiceManager.tsx`
- `src/components/auth/NativeLoginScreen.tsx`
- `src/components/onboarding/NativeCompleteProfile.tsx`
- `src/components/onboarding/OnboardingWizard.tsx`
- `src/components/onboarding/StepWhatsApp.tsx`
- `src/components/ui/button.tsx`
- `src/components/spk/ban/BanPrintSheet.tsx`
- `src/components/mobile/home/ServiceCategoryGrid.tsx`
- `src/components/admin/feedback/FeedbackControlCenter.tsx`
- `index.html`
- `public/offline.html`
- `public/manifest.webmanifest`

Daftar ini merupakan kandidat, bukan jumlah perubahan akhir. Sebelum langkah 2B, siapkan kelompok kecil beserta file dan estimasi kredit untuk persetujuan terpisah; tidak otomatis dikerjakan setelah 2A.

## Pemeriksaan
Periksa hasil kompilasi otomatis serta tampilan HP dan desktop; laporkan file yang benar-benar berubah. Jika muncul error, berhenti dan jelaskan sebelum meminta persetujuan perbaikan.

## Detail teknis
Gunakan HSL yang diberikan prompt: `0 100% 42%` untuk warna utama dan `0 100% 36%` untuk secondary. Penggantian langsung dibatasi pada ekstensi dan lokasi yang ditentukan prompt; `src/integrations` dikecualikan.
