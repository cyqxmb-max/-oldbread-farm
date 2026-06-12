$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$Venv = Join-Path $Root '.venv'
$Python = Join-Path $Venv 'Scripts\python.exe'
$TunnelScript = Join-Path $Root 'run_tunnel.py'

Write-Host 'Starting tunnel...' -ForegroundColor Green

if (-not (Test-Path $Python)) {
    Write-Host 'Creating virtual environment...'
    python -m venv $Venv
    if ($LASTEXITCODE -ne 0) { throw 'Failed to create virtual environment. Is Python installed?' }
}

& $Python $TunnelScript
