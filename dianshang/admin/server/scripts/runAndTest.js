const { spawn } = require('child_process');
const http = require('http');
const path = require('path');

console.log('🚀 启动服务器并运行测试\n');
console.log('='.repeat(60));
console.log();

// 获取服务器脚本路径
const serverPath = path.join(__dirname, '..', 'server.js');
console.log(`📂 服务器路径: ${serverPath}\n`);

// 启动服务器
console.log('⏳ 正在启动后端服务器...\n');
const server = spawn('node', [serverPath], {
  cwd: path.join(__dirname, '..'),
  stdio: ['ignore', 'pipe', 'pipe'],
  shell: true
});

let serverReady = false;
let serverOutput = '';

// 收集服务器输出
server.stdout.on('data', (data) => {
  const output = data.toString();
  serverOutput += output;
  console.log(output.trim());
  
  // 检查服务器是否启动成功
  if (output.includes('服务器运行在端口') || output.includes('8888')) {
    if (!serverReady) {
      serverReady = true;
      console.log('\n✅ 服务器启动成功！\n');
      setTimeout(() => {
        runTests();
      }, 2000);
    }
  }
});

server.stderr.on('data', (data) => {
  const error = data.toString();
  serverOutput += error;
  console.error(error.trim());
});

server.on('error', (error) => {
  console.error('\n❌ 启动服务器失败:', error.message);
  process.exit(1);
});

server.on('exit', (code) => {
  if (code !== 0 && !serverReady) {
    console.error('\n❌ 服务器异常退出，退出码:', code);
    console.log('\n服务器输出:');
    console.log(serverOutput);
    process.exit(1);
  }
});

// 等待服务器启动（最多等待30秒）
setTimeout(() => {
  if (!serverReady) {
    console.log('\n⚠️  等待服务器启动超时，尝试测试...\n');
    runTests();
  }
}, 30000);

// 运行测试
function runTests() {
  console.log('🔍 开始测试API...\n');
  console.log('='.repeat(60));
  console.log();

  // 测试1: 健康检查
  testHealth(() => {
    // 测试2: 登录API
    testLogin((token) => {
      // 测试3: 统计API
      testStatistics(token, () => {
        console.log();
        console.log('='.repeat(60));
        console.log('✅ 所有测试完成！\n');
        console.log('📋 服务器信息:');
        console.log('   后端API: http://localhost:8888/api');
        console.log('   前端地址: http://localhost:3000');
        console.log('   数据库: xiaochengxu');
        console.log('   默认账号: admin / admin123\n');
        console.log('💡 提示: 服务器正在运行，按 Ctrl+C 停止\n');
      });
    });
  });
}

// 测试健康检查
function testHealth(callback) {
  console.log('📡 [测试1/3] 健康检查...');
  const req = http.get('http://localhost:8888/health', (res) => {
    let data = '';
    res.on('data', (chunk) => { data += chunk; });
    res.on('end', () => {
      try {
        const result = JSON.parse(data);
        console.log('   ✅ 健康检查通过');
        console.log('   📊 状态:', result.status);
        console.log();
        callback();
      } catch (e) {
        console.log('   ⚠️  响应解析失败:', data);
        console.log();
        callback();
      }
    });
  });

  req.on('error', (error) => {
    console.log('   ❌ 健康检查失败:', error.message);
    console.log('   💡 请检查服务器是否正常运行\n');
    process.exit(1);
  });

  req.setTimeout(5000, () => {
    req.destroy();
    console.log('   ❌ 请求超时\n');
    process.exit(1);
  });
}

// 测试登录API
function testLogin(callback) {
  console.log('📡 [测试2/3] 登录API...');
  const postData = JSON.stringify({ username: 'admin', password: 'admin123' });
  
  const options = {
    hostname: 'localhost',
    port: 8888,
    path: '/api/auth/login',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(postData)
    }
  };

  const req = http.request(options, (res) => {
    let data = '';
    res.on('data', (chunk) => { data += chunk; });
    res.on('end', () => {
      try {
        const result = JSON.parse(data);
        if (result.code === 0) {
          console.log('   ✅ 登录成功');
          console.log('   🔑 Token:', result.data.token.substring(0, 30) + '...');
          console.log('   👤 管理员:', result.data.admin.nickname);
          console.log();
          callback(result.data.token);
        } else {
          console.log('   ❌ 登录失败:', result.message);
          console.log();
          callback(null);
        }
      } catch (e) {
        console.log('   ⚠️  响应解析失败:', data);
        console.log();
        callback(null);
      }
    });
  });

  req.on('error', (error) => {
    console.log('   ❌ 登录API调用失败:', error.message);
    console.log();
    callback(null);
  });

  req.setTimeout(5000, () => {
    req.destroy();
    console.log('   ❌ 请求超时\n');
    callback(null);
  });

  req.write(postData);
  req.end();
}

// 测试统计API
function testStatistics(token, callback) {
  if (!token) {
    console.log('📡 [测试3/3] 统计API (跳过，无Token)\n');
    callback();
    return;
  }

  console.log('📡 [测试3/3] 统计API...');
  
  const options = {
    hostname: 'localhost',
    port: 8888,
    path: '/api/statistics/overview',
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`
    }
  };

  const req = http.request(options, (res) => {
    let data = '';
    res.on('data', (chunk) => { data += chunk; });
    res.on('end', () => {
      try {
        const result = JSON.parse(data);
        if (result.code === 0) {
          console.log('   ✅ 统计API调用成功');
          console.log('   📊 用户数:', result.data.totalUsers || 0);
          console.log('   📊 订单数:', result.data.totalOrders || 0);
          console.log('   📊 商品数:', result.data.totalProducts || 0);
          console.log('   📊 营收:', result.data.totalRevenue || 0);
          console.log();
        } else {
          console.log('   ⚠️  统计API返回错误:', result.message);
          console.log();
        }
      } catch (e) {
        console.log('   ⚠️  响应解析失败:', data.substring(0, 100));
        console.log();
      }
      callback();
    });
  });

  req.on('error', (error) => {
    console.log('   ⚠️  统计API调用失败:', error.message);
    console.log();
    callback();
  });

  req.setTimeout(5000, () => {
    req.destroy();
    console.log('   ⚠️  请求超时\n');
    callback();
  });

  req.end();
}

// 优雅退出
process.on('SIGINT', () => {
  console.log('\n\n正在关闭服务器...');
  server.kill();
  process.exit(0);
});

process.on('SIGTERM', () => {
  server.kill();
  process.exit(0);
});



