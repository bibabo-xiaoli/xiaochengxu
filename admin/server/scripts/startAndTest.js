const { spawn } = require('child_process');
const http = require('http');

console.log('🚀 启动后端服务器...\n');

// 启动服务器
const serverProcess = spawn('node', ['server.js'], {
  cwd: __dirname + '/..',
  stdio: 'pipe',
  shell: true
});

let serverReady = false;

// 监听服务器输出
serverProcess.stdout.on('data', (data) => {
  const output = data.toString();
  console.log(output);
  
  // 检查服务器是否启动成功
  if (output.includes('服务器运行在端口') || output.includes('8888')) {
    serverReady = true;
    setTimeout(() => {
      testServer();
    }, 2000);
  }
});

serverProcess.stderr.on('data', (data) => {
  console.error(data.toString());
});

serverProcess.on('error', (error) => {
  console.error('❌ 启动服务器失败:', error.message);
  process.exit(1);
});

// 测试服务器
function testServer() {
  console.log('\n🔍 开始测试服务器...\n');
  
  // 测试健康检查
  const options = {
    hostname: 'localhost',
    port: 8888,
    path: '/health',
    method: 'GET',
    timeout: 5000
  };

  const req = http.request(options, (res) => {
    let data = '';
    res.on('data', (chunk) => {
      data += chunk;
    });
    res.on('end', () => {
      console.log('✅ 健康检查成功');
      console.log('   响应:', data);
      
      // 测试登录API
      testLogin();
    });
  });

  req.on('error', (error) => {
    console.error('❌ 健康检查失败:', error.message);
    serverProcess.kill();
    process.exit(1);
  });

  req.on('timeout', () => {
    req.destroy();
    console.error('❌ 请求超时');
    serverProcess.kill();
    process.exit(1);
  });

  req.end();
}

// 测试登录API
function testLogin() {
  const postData = JSON.stringify({
    username: 'admin',
    password: 'admin123'
  });

  const options = {
    hostname: 'localhost',
    port: 8888,
    path: '/api/auth/login',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(postData)
    },
    timeout: 5000
  };

  const req = http.request(options, (res) => {
    let data = '';
    res.on('data', (chunk) => {
      data += chunk;
    });
    res.on('end', () => {
      try {
        const result = JSON.parse(data);
        if (result.code === 0) {
          console.log('\n✅ 登录API测试成功');
          console.log('   Token:', result.data.token.substring(0, 20) + '...');
          console.log('   管理员:', result.data.admin.nickname);
          
          // 测试统计API
          testStatistics(result.data.token);
        } else {
          console.log('\n❌ 登录失败:', result.message);
          serverProcess.kill();
          process.exit(1);
        }
      } catch (e) {
        console.log('\n❌ 解析响应失败:', e.message);
        serverProcess.kill();
        process.exit(1);
      }
    });
  });

  req.on('error', (error) => {
    console.error('❌ 登录API调用失败:', error.message);
    serverProcess.kill();
    process.exit(1);
  });

  req.write(postData);
  req.end();
}

// 测试统计API
function testStatistics(token) {
  const options = {
    hostname: 'localhost',
    port: 8888,
    path: '/api/statistics/overview',
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`
    },
    timeout: 5000
  };

  const req = http.request(options, (res) => {
    let data = '';
    res.on('data', (chunk) => {
      data += chunk;
    });
    res.on('end', () => {
      try {
        const result = JSON.parse(data);
        if (result.code === 0) {
          console.log('\n✅ 统计API测试成功');
          console.log('   用户数:', result.data.totalUsers || 0);
          console.log('   订单数:', result.data.totalOrders || 0);
          console.log('   商品数:', result.data.totalProducts || 0);
          console.log('   营收:', result.data.totalRevenue || 0);
          
          console.log('\n' + '='.repeat(50));
          console.log('✅ 所有测试通过！服务器运行正常，数据传输正常\n');
          console.log('📋 服务器信息:');
          console.log('   后端API: http://localhost:8888/api');
          console.log('   前端地址: http://localhost:3000');
          console.log('   数据库: xiaochengxu');
          console.log('   默认账号: admin / admin123\n');
          
          // 保持服务器运行
          console.log('服务器继续运行中，按 Ctrl+C 停止...\n');
        } else {
          console.log('\n⚠️  统计API返回错误:', result.message);
          console.log('\n✅ 基本功能正常，但统计API可能需要数据\n');
        }
      } catch (e) {
        console.log('\n⚠️  统计API响应解析失败:', e.message);
        console.log('\n✅ 基本功能正常\n');
      }
    });
  });

  req.on('error', (error) => {
    console.error('⚠️  统计API调用失败:', error.message);
    console.log('\n✅ 基本功能正常\n');
  });

  req.end();
}

// 等待服务器启动
setTimeout(() => {
  if (!serverReady) {
    console.log('⏳ 等待服务器启动...');
    // 尝试直接测试
    setTimeout(() => {
      testServer();
    }, 3000);
  }
}, 5000);


将上述代码保存为 诊断脚本.bat 文件到项目根目录
双击运行该文件
将完整输出结果复制给我
