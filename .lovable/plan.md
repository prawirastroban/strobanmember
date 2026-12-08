# Tahap 2B — tuntaskan sisa warna merah

## Ringkasan
- Ganti hanya nilai warna dalam daftar prompt: merah utama `#D60000`, gelap `#B80000`.
- Pertahankan alpha, merah logo Google, latar muda, dan warna lain.
- Masih ada 25 file kandidat; penyelesaian dibagi menjadi tiga perubahan kecil.
- Estimasi total sekitar 3 kredit (sekitar 1 per langkah), bukan jaminan biaya aktual.
- Setiap persetujuan hanya berlaku untuk satu langkah; persetujuan rencana ini mengizinkan **2B1 saja**.

## 2B1 — warna global dan halaman Masuk
**Estimasi:** sekitar 1 kredit karena penggantian warna terbatas dan pemeriksaan HP/desktop.

**File yang disentuh:**
- `src/index.css`
- `src/components/ui/button.tsx`
- `src/components/auth/NativeLoginScreen.tsx`
- `src/pages/Auth.tsx`

Ganti hex/RGB sesuai daftar prompt, termasuk referensi warna dalam selector CSS agar tetap mengikuti kelas tombol yang diganti. Jangan mengubah struktur halaman Masuk atau menambahkan gambar baru.

## 2B2 — navigasi, profil, dan onboarding (persetujuan berikutnya)
**Estimasi:** sekitar 1 kredit untuk penggantian nilai warna tanpa perubahan fungsi.

**File kandidat:**
- `src/components/BottomNav.tsx`
- `src/components/InstallAppBanner.tsx`
- `src/components/Navbar.tsx`
- `src/components/WhatsAppRequiredGate.tsx`
- `src/pages/Profile.tsx`
- `src/components/onboarding/NativeCompleteProfile.tsx`
- `src/components/onboarding/OnboardingWizard.tsx`
- `src/components/onboarding/StepWhatsApp.tsx`
- `src/components/mobile/home/ServiceCategoryGrid.tsx`

## 2B3 — dashboard, cetak, dan tampilan offline (persetujuan berikutnya)
**Estimasi:** sekitar 1 kredit untuk penggantian warna tersisa dan pemeriksaan akhir.

**File kandidat:**
- `src/lib/feedbackPriority.ts`
- `src/pages/spk/SPKPrint.tsx`
- `src/lib/spk/spkDisplayMap.ts`
- `src/components/admin/CRMAnalytics.tsx`
- `src/components/admin/CRMDashboard.tsx`
- `src/components/admin/FinancialReport.tsx`
- `src/components/admin/ServiceManager.tsx`
- `src/components/spk/ban/BanPrintSheet.tsx`
- `src/components/admin/feedback/FeedbackControlCenter.tsx`
- `index.html`
- `public/offline.html`
- `public/manifest.webmanifest`

## Tidak diubah
Database/tabel, kebijakan akses, login/OTP, perhitungan, konten, Montserrat, tata letak, gambar, dan file di `src/integrations`. Tahap 3 tidak termasuk.

## Pemeriksaan setiap langkah
Periksa hasil kompilasi otomatis, tampilan terkait di HP/desktop, serta diff agar hanya nilai warna yang berubah. Tidak melakukan login nyata atau mengirim OTP untuk perubahan warna. Jika muncul error, berhenti dan jelaskan sebelum perbaikan. Laporkan file yang benar-benar berubah.

## Detail teknis
Cari-ganti tanpa membedakan kapital sesuai daftar hex dan kelompok RGB dalam prompt yang diunggah. Pertahankan nilai transparansi. Jangan mengubah `#EA4335`, `#F14336`, atau RGB `234,67,53`. Jangan merapikan kode atau memperbaiki masalah lain.
