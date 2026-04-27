$root = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "Mastitis Sistemi baslatiliyor..." -ForegroundColor Cyan

Start-Process powershell -ArgumentList "-NoExit", "-Command", `
    "Set-Location '$root\ml-service'; Write-Host 'ML Servisi baslatiliyor (port 8000)...' -ForegroundColor Yellow; uvicorn main:app --reload --port 8000"

Start-Sleep -Seconds 2

Start-Process powershell -ArgumentList "-NoExit", "-Command", `
    "Set-Location '$root\dotnet-api\MastitisAPI'; Write-Host '.NET API baslatiliyor (port 5229)...' -ForegroundColor Green; dotnet run"

Start-Sleep -Seconds 3

Start-Process powershell -ArgumentList "-NoExit", "-Command", `
    "Set-Location '$root\react-frontend'; Write-Host 'React Frontend baslatiliyor (port 5173)...' -ForegroundColor Magenta; npm run dev"

Write-Host ""
Write-Host "Tum servisler baslatildi!" -ForegroundColor Cyan
Write-Host "  ML Servisi : http://localhost:8000" -ForegroundColor Yellow
Write-Host "  .NET API   : http://localhost:5229" -ForegroundColor Green
Write-Host "  Frontend   : http://localhost:5173" -ForegroundColor Magenta
