$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$Backend = Join-Path $Root 'backend'
$Venv = Join-Path $Root '.venv'
$Python = Join-Path $Venv 'Scripts\python.exe'

Write-Host 'Starting backend...' -ForegroundColor Green

if (-not (Test-Path $Python)) {
    Write-Host 'Creating virtual environment...'
    python -m venv $Venv
    if ($LASTEXITCODE -ne 0) { throw 'Failed to create virtual environment. Is Python installed?' }
}

& $Python -m pip install -r (Join-Path $Backend 'requirements.txt')
if ($LASTEXITCODE -ne 0) { throw 'Failed to install dependencies.' }

Remove-Item (Join-Path $Backend '__pycache__') -Recurse -Force -ErrorAction SilentlyContinue
Set-Location $Backend
& $Python -m uvicorn main:app --host 0.0.0.0 --port 8080 --reload
