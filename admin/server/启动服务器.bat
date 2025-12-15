@echo off
chcp 65001 >nul
echo ==========================================
echo 启动后台管理系统服务器
echo ==========================================
echo.

cd /d "%~dp0"

echo 正在启动服务器...
echo 如果看到错误信息，请检查：
echo 1. MySQL 服务是否运行
echo 2. 数据库配置是否正确（xiaochengxu / 114856）
echo 3. 端口 8888 是否被占用
echo.
echo ==========================================
echo.

node server.js

pause



