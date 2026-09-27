$ErrorActionPreference = 'Stop'
$projectDir = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$stateFile = Join-Path $projectDir 'work\runtime\processes.json'
if (!(Test-Path -LiteralPath $stateFile)) { Write-Output 'Khong co phien MaME do script khoi dong.'; return }
$state = Get-Content -Raw -LiteralPath $stateFile | ConvertFrom-Json
function Stop-MameProcessTree([int]$ProcessId) {
    # Called only after the saved root identity and start time have been verified.
    $children = Get-CimInstance Win32_Process -Filter "ParentProcessId = $ProcessId"
    foreach ($child in $children) { Stop-MameProcessTree -ProcessId $child.ProcessId }
    $tracked = Get-Process -Id $ProcessId -ErrorAction SilentlyContinue
    Stop-Process -Id $ProcessId -ErrorAction SilentlyContinue
    if ($tracked) { $null = $tracked.WaitForExit(5000) }
}
foreach ($entry in @($state.api, $state.web)) {
    $process = Get-Process -Id $entry.pid -ErrorAction SilentlyContinue
    if ($process -and $process.Path -eq $entry.executable -and $process.StartTime.ToUniversalTime() -eq ([datetime]$entry.started).ToUniversalTime()) {
        Stop-MameProcessTree -ProcessId $process.Id
        Write-Output "Da dung tien trinh MaME $($entry.pid)."
    }
}
