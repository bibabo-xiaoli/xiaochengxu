const http = require('http');

console.log('🔍 检查服务器连接...\n');

function testConnection(attempt = 1, maxAttempts = 10) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 8888,
      path: '/health',
      method: 'GET',
      timeout: 3000
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        try {
          const result = JSON.parse(data);
          resolve({ success: true, data: result, status: res.statusCode });
        } catch (e) {
          resolve({ success: true, data: data, status: res.statusCode });
        }
      });
    });

    req.on('error', (error) => {
      if (attempt < maxAttempts) {
        console.log(`⏳ 尝试连接 (${attempt}/${maxAttempts})...`);
        setTimeout(() => {
          testConnection(attempt + 1, maxAttempts).then(resolve).catch(reject);
        }, 2000);
      } else {
        reject(error);
      }
    });

    req.on('timeout', () => {
      req.destroy();
      if (attempt < maxAttempts) {
        console.log(`⏳ 连接超时，重试中 (${attempt}/${maxAttempts})...`);
        setTimeout(() => {
          testConnection(attempt + 1, maxAttempts).then(resolve).catch(reject);
        }, 2000);
      } else {
        reject(new Error('连接超时'));
      }
    });

    req.end();
  });
}

async function main() {
  try {
    console.log('等待服务器启动...\n');
    const result = await testConnection();
    console.log('✅ 服务器连接成功！\n');
    console.log('状态码:', result.status);
    console.log('响应:', JSON.stringify(result.data));
    
    // 测试登录API
    console.log('\n📡 测试登录API...');
    const loginData = JSON.stringify({ username: 'admin', password: 'admin123' });
    const loginOptions = {
      hostname: 'localhost',
      port: 8888,
      path: '/api/auth/login',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(loginData)
      },
      timeout: 5000
    };

    const loginReq = http.request(loginOptions, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          const result = JSON.parse(data);
          if (result.code === 0) {
            console.log('✅ 登录测试成功！');
            console.log('   Token:', result.data.token.substring(0, 30) + '...');
            console.log('   管理员:', result.data.admin.nickname);
            console.log('\n🎉 所有测试通过！数据传输正常！\n');
            process.exit(0);
          } else {
            console.log('❌ 登录失败:', result.message);
            process.exit(1);
          }
        } catch (e) {
          console.log('⚠️  响应解析失败:', data);
          process.exit(1);
        }
      });
    });

    loginReq.on('error', (error) => {
      console.error('❌ 登录API调用失败:', error.message);
      process.exit(1);
    });

    loginReq.write(loginData);
    loginReq.end();
    
  } catch (error) {
    console.error('\n❌ 服务器连接失败:', error.message);
    console.log('\n💡 请确保后端服务器已启动：');
    console.log('   1. 打开新终端窗口');
    console.log('   2. 执行: cd admin\\server');
    console.log('   3. 执行: node server.js\n');
    process.exit(1);
  }
}

main();



