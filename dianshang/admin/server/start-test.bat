@echo off
chcp 65001 >nul
echo ==========================================
echo 启动后台管理系统服务器并运行测试
echo ==========================================
echo.

cd /d "%~dp0"

echo [1/3] 正在启动后端服务器...
start "后端服务器-端口8888" /min cmd /c "node server.js"
echo ✅ 后端服务器启动命令已执行
echo.

echo [2/3] 等待服务器启动完成...
timeout /t 8 /nobreak >nul
echo.

echo [3/3] 运行测试脚本...
echo.
node scripts\testServer.js
echo.

echo ==========================================
echo 测试完成！
echo ==========================================
echo.
echo 提示：
echo - 后端服务器运行在独立窗口中（已最小化）
echo - 如需查看服务器日志，请在任务栏找到"后端服务器-端口8888"窗口
echo - 前端访问地址: http://localhost:3000
echo - 后端API地址: http://localhost:8888/api
echo - 默认登录账号: admin / admin123
echo.
pause



