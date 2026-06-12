Set-Location 'C:\Users\24307\Desktop\老面包网站制作\backend'
Write-Host 'Starting backend...' -ForegroundColor Green
Remove-Item __pycache__ -Recurse -Force -ErrorAction SilentlyContinue
python -m uvicorn main:app --host 0.0.0.0 --port 8080 --reload
