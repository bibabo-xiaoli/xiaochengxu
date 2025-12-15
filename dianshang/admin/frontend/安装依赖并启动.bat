@echo off
chcp 65001 >nul
echo ========================================
echo   安装前端依赖并启动服务器
echo ========================================
echo.

echo [1/2] 检查并安装依赖...
if not exist node_modules (
    echo 正在安装依赖，请稍候...
    call npm install
    if errorlevel 1 (
        echo.
        echo ❌ 依赖安装失败！
        pause
        exit /b 1
    )
    echo.
    echo ✅ 依赖安装成功！
) else (
    echo ✅ 依赖已存在，跳过安装
)

echo.
echo [2/2] 启动前端开发服务器...
echo.
echo 服务器将运行在: http://localhost:3000
echo 浏览器会自动打开
echo.
echo 按 Ctrl+C 停止服务器
echo.

call npm run dev



