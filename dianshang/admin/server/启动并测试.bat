@echo off
chcp 65001 >nul
echo ==========================================
echo 启动后台管理系统服务器并运行测试
echo ==========================================
echo.

cd /d "%~dp0"

echo [步骤 1/3] 正在启动后端服务器...
echo.
start "后端服务器-端口8888" cmd /k "node server.js"
echo ✅ 后端服务器已在新窗口启动
echo.
echo ⏳ 请等待服务器启动完成（约10秒）...
timeout /t 10 /nobreak >nul
echo.

echo [步骤 2/3] 运行测试脚本验证数据传输...
echo.
node scripts\testServer.js
echo.

echo [步骤 3/3] 测试完成！
echo.
echo ==========================================
echo 📋 服务器信息
echo ==========================================
echo - 后端服务器: http://localhost:8888/api
echo - 前端地址: http://localhost:3000
echo - 数据库: xiaochengxu
echo - 默认账号: admin / admin123
echo.
echo 💡 提示：
echo - 后端服务器运行在独立窗口中
echo - 如需启动前端，请在新终端执行: cd admin\frontend ^&^& npm run dev
echo.
pause



