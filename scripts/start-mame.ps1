param([int]$ApiPort = 8000, [int]$WebPort = 5173)
$ErrorActionPreference = 'Stop'
$projectDir = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$pythonExe = Join-Path $projectDir '.venv\Scripts\python.exe'
$frontendDir = Join-Path $projectDir 'frontend'
$nodeExe = (Get-Command node -ErrorAction Stop).Source
if (!(Test-Path -LiteralPath $pythonExe)) { throw 'Chua co .venv. Xem README-MAME.md.' }
if (!(Test-Path -LiteralPath (Join-Path $frontendDir 'node_modules\vite\bin\vite.js'))) { throw 'Chay npm ci trong frontend truoc.' }
$listeners = [System.Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners()
if ($ApiPort -eq $WebPort -or $ApiPort -lt 1024 -or $WebPort -lt 1024 -or $ApiPort -gt 65535 -or $WebPort -gt 65535) { throw 'Can hai cong khac nhau trong 1024..65535.' }
if ($listeners.Port -contains $ApiPort -or $listeners.Port -contains $WebPort) { throw "Cong $ApiPort hoac $WebPort dang duoc su dung. Dung -ApiPort / -WebPort khac; khong dung tien trinh cua du an khac." }
$runtimeDir = Join-Path $projectDir 'work\runtime'
New-Item -ItemType Directory -Force $runtimeDir | Out-Null
$apiProcess = Start-Process -FilePath $pythonExe -ArgumentList @('-m', 'uvicorn', 'backend.main:app', '--host', '127.0.0.1', '--port', "$ApiPort") -WorkingDirectory $projectDir -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $runtimeDir 'api.log') -RedirectStandardError (Join-Path $runtimeDir 'api-error.log')
$previousApiTarget = $env:MAME_API_TARGET
$previousClientBase = $env:VITE_API_BASE
try {
    $env:MAME_API_TARGET = "http://127.0.0.1:$ApiPort"
    $env:VITE_API_BASE = ''
    $webProcess = Start-Process -FilePath $nodeExe -ArgumentList @('node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', "$WebPort", '--strictPort') -WorkingDirectory $frontendDir -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $runtimeDir 'web.log') -RedirectStandardError (Join-Path $runtimeDir 'web-error.log')
} finally {
    $env:MAME_API_TARGET = $previousApiTarget
    $env:VITE_API_BASE = $previousClientBase
}
$record = @{
    api = @{ pid = $apiProcess.Id; started = $apiProcess.StartTime.ToUniversalTime().ToString('o'); executable = $pythonExe }
    web = @{ pid = $webProcess.Id; started = $webProcess.StartTime.ToUniversalTime().ToString('o'); executable = $nodeExe }
    url = "http://127.0.0.1:$WebPort/calc/vietnam-electrical"
}
$record | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath (Join-Path $runtimeDir 'processes.json') -Encoding utf8
$ready = $false
for ($attempt = 0; $attempt -lt 20; $attempt++) {
    try {
        $null = Invoke-WebRequest -Uri "http://127.0.0.1:$ApiPort/health" -TimeoutSec 1
        $null = Invoke-WebRequest -Uri "http://127.0.0.1:$WebPort" -TimeoutSec 1
        $ready = $true
        break
    } catch { Start-Sleep -Milliseconds 200 }
}
if (!$ready) { throw "Khong khoi dong duoc MaElectric. Xem log tai $runtimeDir; dung stop-mame.ps1 de don phien." }
Write-Output "MaME: $($record.url)"
Write-Output "API: http://127.0.0.1:$ApiPort/docs"
Write-Output "Logs: $runtimeDir"
