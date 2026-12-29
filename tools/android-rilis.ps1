# Bantu rilis Android Stroban: cek password keystore lama, buat kunci upload baru, atau build AAB bertanda tangan.
# Jalankan dari folder strobanmember:  powershell -ExecutionPolicy Bypass -File tools\android-rilis.ps1
$ErrorActionPreference = "Stop"
$Jbr     = "C:\Program Files\Android\Android Studio\jbr"   # Gradle JDK bawaan Android Studio (JDK 21)
$Keytool = Join-Path $Jbr "bin\keytool.exe"
$KeyDir  = "D:\Project\Keystore"
$OldJks  = Join-Path $KeyDir "stroban-release.jks"
$NewJks  = Join-Path $KeyDir "stroban-upload-2026.jks"
$Props   = Join-Path $KeyDir "keystore.properties"
$Repo    = Split-Path $PSScriptRoot -Parent

if (-not (Test-Path $Keytool)) { throw "keytool tidak ada di $Keytool. Ubah `$Jbr ke lokasi Gradle JDK Android Studio." }

function Read-Secret([string]$prompt) {
  $s = Read-Host $prompt -AsSecureString
  [Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($s))
}

# Password dikirim ke keytool lewat environment variable, tidak lewat argumen (tidak terlihat di daftar proses).
function Invoke-Keytool([string]$pass, [string[]]$kargs) {
  $ErrorActionPreference = "Continue"  # keytool menulis error ke stderr; jangan jadikan exception
  $env:STROBAN_KS_PASS = $pass
  try { & $Keytool @kargs 2>&1 } finally { Remove-Item Env:STROBAN_KS_PASS -ErrorAction SilentlyContinue }
}

function Save-Props([string]$jks, [string]$pass, [string]$alias) {
  $esc = { param($v) $v.Replace('\', '\\') }
  @(
    "storeFile=$($jks.Replace('\', '/'))"
    "storePassword=$(& $esc $pass)"
    "keyAlias=$alias"
    "keyPassword=$(& $esc $pass)"
  ) | Set-Content -Path $Props -Encoding ASCII
  Write-Host "Tersimpan: $Props  (JANGAN di-commit / dibagikan; backup ke tempat aman)" -ForegroundColor Green
}

function Try-OldPassword {
  if (-not (Test-Path $OldJks)) { Write-Host "Tidak ada $OldJks" -ForegroundColor Red; return }
  while ($true) {
    $p = Read-Secret "Coba password keystore lama (kosongkan untuk berhenti)"
    if ([string]::IsNullOrEmpty($p)) { return }
    $out = Invoke-Keytool $p @("-list", "-keystore", $OldJks, "-storepass:env", "STROBAN_KS_PASS")
    if ($LASTEXITCODE -eq 0) {
      $aliases = $out | Select-String -Pattern "^([^,]+), .*(PrivateKeyEntry|privatekeyentry)" | ForEach-Object { $_.Matches[0].Groups[1].Value }
      Write-Host "COCOK! Alias di keystore: $($aliases -join ', ')" -ForegroundColor Green
      $alias = if ($aliases.Count -eq 1) { $aliases[0] } else { Read-Host "Ketik alias yang dipakai" }
      # Key password biasanya sama dengan store password; kalau beda, Gradle akan gagal dan kita tanyakan.
      Save-Props $OldJks $p $alias
      return
    }
    Write-Host "Salah. Coba lagi." -ForegroundColor Yellow
  }
}

function New-UploadKey {
  if (Test-Path $NewJks) { Write-Host "$NewJks sudah ada; tidak ditimpa." -ForegroundColor Red; return }
  $p1 = Read-Secret "Password baru (min. 8 karakter; SIMPAN di password manager)"
  $p2 = Read-Secret "Ulangi password"
  if ($p1 -ne $p2 -or $p1.Length -lt 8) { Write-Host "Password tidak sama / terlalu pendek." -ForegroundColor Red; return }
  $out = Invoke-Keytool $p1 @("-genkeypair", "-keystore", $NewJks, "-alias", "upload", "-keyalg", "RSA", "-keysize", "2048",
    "-validity", "10000", "-storepass:env", "STROBAN_KS_PASS", "-keypass:env", "STROBAN_KS_PASS",
    "-dname", "CN=Bengkel Stroban, O=Bengkel Stroban, C=ID")
  if ($LASTEXITCODE -ne 0) { $out; throw "Gagal membuat keystore." }
  $pem = Join-Path $KeyDir "upload_certificate.pem"
  $out = Invoke-Keytool $p1 @("-export", "-rfc", "-keystore", $NewJks, "-alias", "upload", "-file", $pem, "-storepass:env", "STROBAN_KS_PASS")
  if ($LASTEXITCODE -ne 0) { $out; throw "Gagal mengekspor sertifikat." }
  Save-Props $NewJks $p1 "upload"
  Write-Host ""
  Write-Host "Langkah berikut: Play Console > Stroban > Test and release > App integrity > App signing >" -ForegroundColor Cyan
  Write-Host "  'Request upload key reset' > alasan: lupa password > upload file: $pem" -ForegroundColor Cyan
  Write-Host "Setelah Google menyetujui (email, biasanya ~2 hari), pilih menu 3 untuk build AAB." -ForegroundColor Cyan
  explorer.exe $KeyDir
}

function Build-Aab {
  if (-not (Test-Path $Props)) { Write-Host "Belum ada $Props. Jalankan menu 1 atau 2 dulu." -ForegroundColor Red; return }
  $env:JAVA_HOME = $Jbr
  Push-Location $Repo
  try {
    npm run build;            if ($LASTEXITCODE -ne 0) { throw "npm run build gagal" }
    npx cap sync android;     if ($LASTEXITCODE -ne 0) { throw "cap sync gagal" }
    Push-Location android
    try { .\gradlew.bat bundleRelease; if ($LASTEXITCODE -ne 0) { throw "gradle bundleRelease gagal" } } finally { Pop-Location }
  } finally { Pop-Location }
  $aab = Join-Path $Repo "android\app\build\outputs\bundle\release\app-release.aab"
  Write-Host "AAB siap: $aab" -ForegroundColor Green
  explorer.exe "/select,`"$aab`""
}

Write-Host "=== Rilis Android Stroban ==="
Write-Host "1) Coba password keystore lama (stroban-release.jks)"
Write-Host "2) Buat kunci upload baru + file .pem untuk Play Console (kalau password lama hilang)"
Write-Host "3) Build AAB bertanda tangan"
switch (Read-Host "Pilih 1/2/3") {
  "1" { Try-OldPassword }
  "2" { New-UploadKey }
  "3" { Build-Aab }
  default { Write-Host "Batal." }
}
