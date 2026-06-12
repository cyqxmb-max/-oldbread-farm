@echo off
cd /d "C:\Users\24307\Desktop\网站制作\backend"

echo.
echo ========================================
echo   老面包的农场 - 启动中...
echo ========================================
echo.

echo [1/2] 启动后端...
start /B python -m uvicorn main:app --host 0.0.0.0 --port 8080 >nul 2>&1
timeout /t 3 /nobreak >nul
echo       后端已就绪

echo [2/2] 启动公网隧道...
echo.
echo       正在获取公网地址，请稍候...
echo.

ssh -o StrictHostKeyChecking=no -o ConnectTimeout=10 -R 80:localhost:8080 nokey@localhost.run 2>&1 | findstr "lhr.life" > "%TEMP%\farm_url.txt"

set /p URL=<"%TEMP%\farm_url.txt"
for /f "tokens=*" %%a in ('echo %URL% ^| findstr /r "https://.*lhr.life"') do set FARM_URL=%%a

if defined FARM_URL (
    echo ========================================
    echo   公网地址:
    echo   %FARM_URL%
    echo.
    echo   把这个链接发给同学即可访问！
    echo ========================================
    echo.
) else (
    echo   未能获取公网地址，请检查网络
    echo.
)

echo 按任意键退出...
pause >nul
