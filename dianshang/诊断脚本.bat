@echo off
chcp 65001 >nul
echo ========== 系统诊断报告 ==========
echo.
echo [1] Node.js 版本:
node --version 2>nul || echo ❌ Node.js 未安装或不在PATH中
echo.
echo [2] npm 版本:
npm --version 2>nul || echo ❌ npm 未安装或不在PATH中
echo.
echo [3] MySQL 服务状态:
sc query mysql80 2>nul || sc query mysql 2>nul || echo ❌ MySQL 服务未找到
echo.
echo [4] 端口占用情况:
echo 端口 3000:
netstat -ano | findstr :3000 || echo   无进程占用端口 3000
echo 端口 8888:
netstat -ano | findstr :8888 || echo   无进程占用端口 8888
echo.
echo [5] Node.js 进程:
tasklist | findstr node.exe || echo   无 Node.js 进程运行
echo.
echo [6] 项目文件检查:
if exist "admin\server\server.js" (echo ✅ 后端文件存在) else (echo ❌ 后端文件缺失)
if exist "admin\frontend\package.json" (echo ✅ 前端文件存在) else (echo ❌ 前端文件缺失)
if exist "admin\server\package.json" (echo ✅ 后端package.json存在) else (echo ❌ 后端package.json缺失)
echo.
echo [7] 数据库连接测试:
cd admin\server 2>nul && (
  echo 正在测试数据库连接...
  node -e "const mysql=require('mysql2/promise');mysql.createConnection({host:'localhost',user:'root',password:'114856',database:'xiaochengxu'}).then(()=>console.log('✅ 数据库连接成功')).catch(err=>console.log('❌ 数据库连接失败:',err.message));" 2>nul || echo ❌ 无法测试数据库连接
  cd ..
) || echo ❌ 无法进入后端目录
echo.
echo ========== 诊断完成 ==========
pause