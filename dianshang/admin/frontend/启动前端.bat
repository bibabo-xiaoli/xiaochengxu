@echo off
chcp 65001 >nul
echo ==========================================
echo 启动前端管理系统
echo ==========================================
echo.

cd /d "%~dp0"

echo 正在启动前端服务器...
echo.
echo 提示：
echo - 前端地址: http://localhost:3000
echo - 浏览器会自动打开
echo - 按 Ctrl+C 停止服务器
echo.
echo ==========================================
echo.

npm run dev

pause



