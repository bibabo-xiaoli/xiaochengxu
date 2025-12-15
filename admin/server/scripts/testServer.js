const http = require('http');

// 测试后端服务器
function testBackendServer() {
  return new Promise((resolve, reject) => {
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
        try {
          const result = JSON.parse(data);
          resolve({ status: res.statusCode, data: result });
        } catch (e) {
          resolve({ status: res.statusCode, data: data });
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    req.on('timeout', () => {
      req.destroy();
      reject(new Error('请求超时'));
    });

    req.end();
  });
}

// 测试登录接口
function testLoginAPI() {
  return new Promise((resolve, reject) => {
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
          resolve({ status: res.statusCode, data: result });
        } catch (e) {
          resolve({ status: res.statusCode, data: data });
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    req.on('timeout', () => {
      req.destroy();
      reject(new Error('请求超时'));
    });

    req.write(postData);
    req.end();
  });
}

// 测试统计接口
function testStatisticsAPI(token) {
  return new Promise((resolve, reject) => {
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
          resolve({ status: res.statusCode, data: result });
        } catch (e) {
          resolve({ status: res.statusCode, data: data });
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    req.on('timeout', () => {
      req.destroy();
      reject(new Error('请求超时'));
    });

    req.end();
  });
}

// 测试商品列表接口
function testProductsAPI(token) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 8888,
      path: '/api/products?page=1&limit=10',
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
          resolve({ status: res.statusCode, data: result });
        } catch (e) {
          resolve({ status: res.statusCode, data: data });
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    req.on('timeout', () => {
      req.destroy();
      reject(new Error('请求超时'));
    });

    req.end();
  });
}

// 运行测试
async function runTests() {
  console.log('🔍 开始测试服务器和API...\n');

  // 1. 测试健康检查
  console.log('📡 测试后端服务器健康检查...');
  try {
    const healthResult = await testBackendServer();
    console.log(`✅ 后端服务器运行正常 (状态码: ${healthResult.status})`);
    console.log(`   响应: ${JSON.stringify(healthResult.data)}\n`);
  } catch (error) {
    console.log(`❌ 后端服务器未启动或无法连接: ${error.message}\n`);
    console.log('💡 请确保后端服务器已启动: cd admin/server && node server.js\n');
    process.exit(1);
  }

  // 2. 测试登录接口
  console.log('📡 测试登录API...');
  try {
    const loginResult = await testLoginAPI();
    if (loginResult.status === 200 && loginResult.data.code === 0) {
      console.log(`✅ 登录成功 (状态码: ${loginResult.status})`);
      console.log(`   Token: ${loginResult.data.data.token.substring(0, 20)}...`);
      console.log(`   管理员: ${loginResult.data.data.admin.nickname}\n`);

      const token = loginResult.data.data.token;

      // 3. 测试商品列表接口
      console.log('📡 测试商品列表API...');
      try {
        const productsResult = await testProductsAPI(token);
        console.log(`   HTTP 状态码: ${productsResult.status}`);
        console.log(`   返回数据: ${JSON.stringify(productsResult.data)}\n`);
      } catch (error) {
        console.log(`❌ 商品列表API调用失败: ${error.message}\n`);
      }

      // 4. 测试统计接口
      console.log('📡 测试统计API...');
      try {
        const statsResult = await testStatisticsAPI(token);
        if (statsResult.status === 200 && statsResult.data.code === 0) {
          console.log(`✅ 统计API调用成功 (状态码: ${statsResult.status})`);
          console.log(`   用户数: ${statsResult.data.data.totalUsers || 0}`);
          console.log(`   订单数: ${statsResult.data.data.totalOrders || 0}`);
          console.log(`   商品数: ${statsResult.data.data.totalProducts || 0}`);
          console.log(`   营收: ${statsResult.data.data.totalRevenue || 0}\n`);
        } else {
          console.log(`⚠️  统计API返回错误: ${JSON.stringify(statsResult.data)}\n`);
        }
      } catch (error) {
        console.log(`❌ 统计API调用失败: ${error.message}\n`);
      }
    } else {
      console.log(`❌ 登录失败: ${JSON.stringify(loginResult.data)}\n`);
    }
  } catch (error) {
    console.log(`❌ 登录API调用失败: ${error.message}\n`);
  }

  console.log('='.repeat(50));
  console.log('✅ 测试完成\n');
  console.log('📋 服务器信息:');
  console.log('   后端API: http://localhost:8888/api');
  console.log('   前端地址: http://localhost:3000');
  console.log('   数据库: xiaochengxu');
  console.log('   默认账号: admin / admin123\n');
}

runTests();



