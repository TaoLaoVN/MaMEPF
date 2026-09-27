$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$frontend = Join-Path $root "frontend"
$jdk = Get-ChildItem (Join-Path $env:LOCALAPPDATA "jdks") -Directory -ErrorAction SilentlyContinue |
  Where-Object { $_.Name -like "jdk-21*" } |
  Select-Object -First 1
if ($jdk) { $env:JAVA_HOME = $jdk.FullName }
$env:ANDROID_HOME = Join-Path $env:LOCALAPPDATA "Android\Sdk"
Set-Location $frontend
npm run android:sync
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Set-Location (Join-Path $frontend "android")
.\gradlew.bat assembleDebug
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Write-Host "APK: $(Join-Path $frontend 'android\app\build\outputs\apk\debug\app-debug.apk')"
