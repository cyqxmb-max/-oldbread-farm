@echo off
chcp 65001 >nul
cd /d "C:\Users\24307\Desktop\老面包网站制作\backend"
echo ========================================
echo   老面包的农场 - 一键启动
echo ========================================
echo.
echo [1/2] 启动后端...
start "" /B python -m uvicorn main:app --host 0.0.0.0 --port 8080
timeout /t 5 /nobreak >nul
echo       后端已启动
echo.
echo [2/2] 启动公网隧道...
echo       正在获取地址，请稍候...
echo.
start "" python "C:\Users\24307\Desktop\老面包网站制作\run_tunnel.py"
echo.
echo ========================================
echo   本地访问: http://localhost:8080
echo   校园网:   http://10.61.133.4:8080
echo   公网地址: 见隧道窗口
echo ========================================
echo.
echo 不要关闭本窗口！按 Ctrl+C 停止
pause >nul