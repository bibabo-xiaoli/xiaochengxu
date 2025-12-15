# 系统诊断脚本
Write-Host "========== 系统诊断报告 ==========" -ForegroundColor Cyan
Write-Host ""

# [1] Node.js 版本
Write-Host "[1] Node.js 版本:" -ForegroundColor Yellow
try {
    $nodeVersion = node --version 2>&1
    Write-Host "✅ $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ Node.js 未安装或不在PATH中" -ForegroundColor Red
}
Write-Host ""

# [2] npm 版本
Write-Host "[2] npm 版本:" -ForegroundColor Yellow
try {
    $npmVersion = npm --version 2>&1
    Write-Host "✅ $npmVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ npm 未安装或不在PATH中" -ForegroundColor Red
}
Write-Host ""

# [3] MySQL 服务状态
Write-Host "[3] MySQL 服务状态:" -ForegroundColor Yellow
$mysqlServices = @("mysql80", "mysql", "MySQL80", "MySQL")
$found = $false
foreach ($service in $mysqlServices) {
    $serviceStatus = Get-Service -Name $service -ErrorAction SilentlyContinue
    if ($serviceStatus) {
        Write-Host "✅ MySQL 服务: $service (状态: $($serviceStatus.Status))" -ForegroundColor Green
        $found = $true
        break
    }
}
if (-not $found) {
    Write-Host "⚠️  MySQL 服务未找到或未运行" -ForegroundColor Yellow
}
Write-Host ""

# [4] 端口占用情况
Write-Host "[4] 端口占用情况:" -ForegroundColor Yellow
Write-Host "端口 3000:" -ForegroundColor Gray
$port3000 = Get-NetTCPConnection -LocalPort 3000 -ErrorAction SilentlyContinue
if ($port3000) {
    Write-Host "   端口 3000 被占用 (PID: $($port3000.OwningProcess))" -ForegroundColor Green
} else {
    Write-Host "   无进程占用端口 3000" -ForegroundColor Gray
}

Write-Host "端口 8888:" -ForegroundColor Gray
$port8888 = Get-NetTCPConnection -LocalPort 8888 -ErrorAction SilentlyContinue
if ($port8888) {
    Write-Host "   端口 8888 被占用 (PID: $($port8888.OwningProcess))" -ForegroundColor Green
} else {
    Write-Host "   无进程占用端口 8888" -ForegroundColor Gray
}
Write-Host ""

# [5] Node.js 进程
Write-Host "[5] Node.js 进程:" -ForegroundColor Yellow
$nodeProcesses = Get-Process | Where-Object {$_.ProcessName -eq "node"}
if ($nodeProcesses) {
    Write-Host "   找到 $($nodeProcesses.Count) 个 Node.js 进程" -ForegroundColor Green
    $nodeProcesses | Select-Object Id, ProcessName, @{Name='Port';Expression={(Get-NetTCPConnection -OwningProcess $_.Id -ErrorAction SilentlyContinue | Select-Object -First 1).LocalPort}} | Format-Table
} else {
    Write-Host "   无 Node.js 进程运行" -ForegroundColor Gray
}
Write-Host ""

# [6] 项目文件检查
Write-Host "[6] 项目文件检查:" -ForegroundColor Yellow
if (Test-Path "admin\server\server.js") {
    Write-Host "✅ 后端文件存在" -ForegroundColor Green
} else {
    Write-Host "❌ 后端文件缺失" -ForegroundColor Red
}
if (Test-Path "admin\frontend\package.json") {
    Write-Host "✅ 前端文件存在" -ForegroundColor Green
} else {
    Write-Host "❌ 前端文件缺失" -ForegroundColor Red
}
if (Test-Path "admin\server\package.json") {
    Write-Host "✅ 后端package.json存在" -ForegroundColor Green
} else {
    Write-Host "❌ 后端package.json缺失" -ForegroundColor Red
}
Write-Host ""

# [7] 前端依赖检查
Write-Host "[7] 前端依赖检查:" -ForegroundColor Yellow
if (Test-Path "admin\frontend\node_modules") {
    $depCount = (Get-ChildItem "admin\frontend\node_modules" -Directory -ErrorAction SilentlyContinue | Measure-Object).Count
    Write-Host "✅ 前端依赖已安装 ($depCount 个包)" -ForegroundColor Green
} else {
    Write-Host "❌ 前端依赖未安装" -ForegroundColor Red
}
Write-Host ""

# [8] 数据库连接测试
Write-Host "[8] 数据库连接测试:" -ForegroundColor Yellow
Write-Host "   正在测试数据库连接..." -ForegroundColor Gray
Push-Location "admin\server"
try {
    $dbTest = node -e "const mysql=require('mysql2/promise');mysql.createConnection({host:'localhost',user:'root',password:'114856',database:'xiaochengxu'}).then(()=>{console.log('SUCCESS');process.exit(0)}).catch(err=>{console.log('FAILED:',err.message);process.exit(1)});" 2>&1
    if ($dbTest -match "SUCCESS") {
        Write-Host "✅ 数据库连接成功" -ForegroundColor Green
    } else {
        Write-Host "❌ 数据库连接失败" -ForegroundColor Red
        Write-Host "   错误信息: $dbTest" -ForegroundColor Yellow
    }
} catch {
    Write-Host "❌ 无法测试数据库连接" -ForegroundColor Red
    Write-Host "   错误: $_" -ForegroundColor Yellow
}
Pop-Location
Write-Host ""

# [9] 服务健康检查
Write-Host "[9] 服务健康检查:" -ForegroundColor Yellow
try {
    $health = Invoke-RestMethod -Uri http://localhost:8888/health -TimeoutSec 2 -ErrorAction Stop
    Write-Host "✅ 后端服务器运行正常" -ForegroundColor Green
    Write-Host "   响应: $($health | ConvertTo-Json -Compress)" -ForegroundColor Gray
} catch {
    Write-Host "❌ 后端服务器未运行或无法访问" -ForegroundColor Red
}

try {
    $frontend = Invoke-WebRequest -Uri http://localhost:3000 -TimeoutSec 2 -UseBasicParsing -ErrorAction Stop
    Write-Host "✅ 前端服务器运行正常 (状态码: $($frontend.StatusCode))" -ForegroundColor Green
} catch {
    Write-Host "❌ 前端服务器未运行或无法访问" -ForegroundColor Red
}
Write-Host ""

Write-Host "========== 诊断完成 ==========" -ForegroundColor Cyan

