@echo off
chcp 65001 >nul
setlocal

set "ROOT=%~dp0"
set "BACKEND=%ROOT%backend"
set "VENV=%ROOT%.venv"
set "PYTHON=%VENV%\Scripts\python.exe"

echo ========================================
echo   老面包的农场 - 一键启动
echo ========================================
echo.

if not exist "%PYTHON%" (
    echo [1/4] 创建虚拟环境...
    python -m venv "%VENV%"
    if errorlevel 1 goto :python_error
) else (
    echo [1/4] 虚拟环境已存在
)

echo [2/4] 安装/检查依赖...
"%PYTHON%" -m pip install -r "%BACKEND%\requirements.txt"
if errorlevel 1 goto :pip_error

echo [3/4] 启动后端...
start "OldBread Farm Backend" /D "%BACKEND%" "%PYTHON%" -m uvicorn main:app --host 0.0.0.0 --port 8080
timeout /t 5 /nobreak >nul
echo       后端已启动
echo.

echo [4/4] 启动公网隧道...
echo       正在获取地址，请稍候...
start "OldBread Farm Tunnel" /D "%ROOT%" "%PYTHON%" "%ROOT%run_tunnel.py"
echo.
echo ========================================
echo   本地访问: http://localhost:8080
echo   公网地址: 见隧道窗口，或查看 public_url.txt
echo ========================================
echo.
echo 不要关闭后端和隧道窗口。
pause
goto :end

:python_error
echo.
echo 未能创建虚拟环境。请确认已安装 Python，并且 python 命令可用。
pause
goto :end

:pip_error
echo.
echo 依赖安装失败。请检查网络或 Python/pip 环境。
pause

:end
