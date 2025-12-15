@echo off
chcp 65001 >nul
echo ========================================
echo   系统诊断报告
echo ========================================
echo.

echo [1] Node.js 版本:
node --version 2>nul || echo   未安装或不在PATH中
echo.

echo [2] npm 版本:
where npm >nul 2>&1 && npm --version || echo   未安装或不在PATH中
echo.

echo [3] MySQL 服务状态:
sc query mysql80 >nul 2>&1 && echo   MySQL 80 服务运行中 || sc query mysql >nul 2>&1 && echo   MySQL 服务运行中 || echo   未找到MySQL服务
echo.

echo [4] 端口占用情况:
echo   端口 3000:
netstat -ano | findstr ":3000" || echo   无进程占用端口 3000
echo   端口 8888:
netstat -ano | findstr ":8888" || echo   无进程占用端口 8888
echo.

echo [5] Node.js 进程:
tasklist | findstr node.exe || echo   无 Node.js 进程运行
echo.

echo [6] 项目文件检查:
if exist "admin\server\server.js" (echo   [OK] 后端文件存在) else (echo   [FAIL] 后端文件缺失)
if exist "admin\frontend\package.json" (echo   [OK] 前端文件存在) else (echo   [FAIL] 前端文件缺失)
if exist "admin\server\package.json" (echo   [OK] 后端package.json存在) else (echo   [FAIL] 后端package.json缺失)
echo.

echo [7] 前端依赖检查:
if exist "admin\frontend\node_modules" (
    echo   [OK] 前端依赖已安装
    for /f %%i in ('dir /b /ad "admin\frontend\node_modules" 2^>nul ^| find /c /v ""') do echo   依赖包数量: %%i
) else (
    echo   [FAIL] 前端依赖未安装
)
echo.

echo [8] 后端服务器状态:
curl -s http://localhost:8888/health >nul 2>&1 && echo   [OK] 后端服务器运行正常 (端口 8888) || echo   [WARN] 后端服务器未运行
echo.

echo [9] 前端服务器状态:
curl -s http://localhost:3000 >nul 2>&1 && echo   [OK] 前端服务器运行正常 (端口 3000) || echo   [WARN] 前端服务器未运行
echo.

echo [10] 数据库连接测试:
cd admin\server
if exist config\database.js (
    echo   正在测试数据库连接...
    node -e "require('./config/database').testConnection().then(r=>console.log('   [OK] 数据库连接成功'),e=>console.log('   [FAIL] 数据库连接失败:',e.message))"
) else (
    echo   [FAIL] 数据库配置文件不存在
)
cd ..\..
echo.

echo ========================================
echo   诊断完成
echo ========================================
echo.
echo 访问地址:
echo   后端 API: http://localhost:8888/api
echo   前端管理: http://localhost:3000
echo.
pause
