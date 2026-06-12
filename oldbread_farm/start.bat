@echo off
chcp 65001 >nul
setlocal

set "ROOT=%~dp0"
set "BACKEND=%ROOT%backend"
set "VENV=%ROOT%.venv"
set "PYTHON=%VENV%\Scripts\python.exe"

echo.
echo ========================================
echo   老面包的农场 - 本地启动
echo ========================================
echo.

if not exist "%PYTHON%" (
    echo [1/3] 创建虚拟环境...
    python -m venv "%VENV%"
    if errorlevel 1 goto :python_error
) else (
    echo [1/3] 虚拟环境已存在
)

echo [2/3] 安装/检查依赖...
"%PYTHON%" -m pip install -r "%BACKEND%\requirements.txt"
if errorlevel 1 goto :pip_error

echo [3/3] 启动网站...
echo.
echo 本地访问: http://localhost:8080
echo 按 Ctrl+C 停止服务
echo.
cd /d "%BACKEND%"
"%PYTHON%" -m uvicorn main:app --host 0.0.0.0 --port 8080
goto :end

:python_error
echo.
echo 未能创建虚拟环境。请确认已安装 Python，并且 python 命令可用。
goto :end

:pip_error
echo.
echo 依赖安装失败。请检查网络或 Python/pip 环境。
goto :end

:end
pause
