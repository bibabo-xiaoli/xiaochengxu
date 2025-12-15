@echo off
chcp 65001 >nul
echo ========================================
echo   启动后端服务器和前端管理系统
echo ========================================
echo.

echo [1/2] 启动后端服务器 (端口 8888)...
start "后端服务器" cmd /k "cd /d %~dp0admin\server && node server.js"
timeout /t 3 /nobreak >nul

echo [2/2] 启动前端管理系统 (端口 3000)...
start "前端管理系统" cmd /k "cd /d %~dp0admin\frontend && npm run dev"

echo.
echo ========================================
echo   服务启动中...
echo ========================================
echo.
echo 后端服务器: http://localhost:8888
echo 前端管理系统: http://localhost:3000
echo API 文档: http://localhost:8888/api
echo 健康检查: http://localhost:8888/health
echo.
echo 按任意键退出...
pause >nul



