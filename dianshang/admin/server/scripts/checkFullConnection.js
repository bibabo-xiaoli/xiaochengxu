const mysql = require('mysql2/promise');
const http = require('http');

console.log('='.repeat(70));
console.log('🔍 完整连接检查 - 前后端和数据库');
console.log('='.repeat(70));
console.log('\n');

// 数据库配置
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '114856',
  database: process.env.DB_NAME || 'xiaochengxu'
};

let results = {
  database: { status: 'pending', message: '' },
  backend: { status: 'pending', message: '' },
  frontend: { status: 'pending', message: '' }
};

// 1. 检查数据库连接
async function checkDatabase() {
  console.log('📊 [1/3] 检查数据库连接...');
  console.log(`   配置: ${dbConfig.host}:${dbConfig.port}/${dbConfig.database}`);
  
  let connection;
  try {
    connection = await mysql.createConnection(dbConfig);
    const [dbResult] = await connection.query('SELECT DATABASE() as current_db');
    const [tables] = await connection.query('SHOW TABLES');
    
    results.database = {
      status: 'success',
      message: `连接成功！当前数据库: ${dbResult[0].current_db}, 找到 ${tables.length} 张表`
    };
    console.log(`   ✅ ${results.database.message}\n`);
    
    await connection.end();
  } catch (error) {
    results.database = {
      status: 'error',
      message: `连接失败: ${error.message}`
    };
    console.log(`   ❌ ${results.database.message}\n`);
  }
}

// 2. 检查后端服务器
function checkBackend() {
  return new Promise((resolve) => {
    console.log('🖥️  [2/3] 检查后端服务器...');
    console.log('   地址: http://localhost:8888');
    
    const options = {
      hostname: 'localhost',
      port: 8888,
      path: '/health',
      method: 'GET',
      timeout: 3000
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        results.backend = {
          status: 'success',
          message: `服务器运行正常, 状态码: ${res.statusCode}`
        };
        console.log(`   ✅ ${results.backend.message}\n`);
        resolve();
      });
    });

    req.on('error', (error) => {
      results.backend = {
        status: 'error',
        message: `无法连接: ${error.message}`
      };
      console.log(`   ❌ ${results.backend.message}`);
      console.log('   💡 请确保后端服务器已启动 (node server.js)\n');
      resolve();
    });

    req.on('timeout', () => {
      req.destroy();
      results.backend = {
        status: 'error',
        message: '连接超时'
      };
      console.log(`   ❌ ${results.backend.message}\n`);
      resolve();
    });

    req.end();
  });
}

// 3. 检查前端代理配置（通过检查 vite.config.ts）
function checkFrontend() {
  console.log('🌐 [3/3] 检查前端配置...');
  
  const fs = require('fs');
  const path = require('path');
  
  try {
    const viteConfigPath = path.join(__dirname, '../../frontend/vite.config.ts');
    const requestPath = path.join(__dirname, '../../frontend/src/utils/request.ts');
    
    if (fs.existsSync(viteConfigPath)) {
      const viteConfig = fs.readFileSync(viteConfigPath, 'utf-8');
      if (viteConfig.includes('localhost:8888')) {
        results.frontend = {
          status: 'success',
          message: 'Vite 代理配置正确 (代理到 http://localhost:8888)'
        };
        console.log(`   ✅ ${results.frontend.message}`);
      } else {
        results.frontend = {
          status: 'warning',
          message: 'Vite 代理配置可能有问题'
        };
        console.log(`   ⚠️  ${results.frontend.message}`);
      }
    } else {
      results.frontend = {
        status: 'warning',
        message: '未找到 vite.config.ts'
      };
      console.log(`   ⚠️  ${results.frontend.message}`);
    }
    
    if (fs.existsSync(requestPath)) {
      const requestCode = fs.readFileSync(requestPath, 'utf-8');
      if (requestCode.includes("'/api'")) {
        console.log(`   ✅ 前端请求配置正确 (baseURL: /api)`);
      }
    }
    
    console.log('');
  } catch (error) {
    results.frontend = {
      status: 'error',
      message: `检查失败: ${error.message}`
    };
    console.log(`   ❌ ${results.frontend.message}\n`);
  }
}

// 主函数
async function main() {
  // 检查数据库
  await checkDatabase();
  
  // 检查后端
  await checkBackend();
  
  // 检查前端配置
  checkFrontend();
  
  // 输出总结
  console.log('='.repeat(70));
  console.log('📋 检查结果总结');
  console.log('='.repeat(70));
  
  const statusIcons = {
    success: '✅',
    error: '❌',
    warning: '⚠️',
    pending: '⏳'
  };
  
  console.log('\n1. 数据库连接:');
  console.log(`   ${statusIcons[results.database.status]} ${results.database.message}`);
  
  console.log('\n2. 后端服务器:');
  console.log(`   ${statusIcons[results.backend.status]} ${results.backend.message}`);
  
  console.log('\n3. 前端配置:');
  console.log(`   ${statusIcons[results.frontend.status]} ${results.frontend.message}`);
  
  console.log('\n' + '='.repeat(70));
  
  // 判断整体状态
  const allSuccess = results.database.status === 'success' && 
                     results.backend.status === 'success' && 
                     results.frontend.status !== 'error';
  
  if (allSuccess) {
    console.log('✅ 所有检查通过！系统配置正确！');
  } else {
    console.log('⚠️  部分检查未通过，请查看上面的详细信息。');
  }
  
  console.log('='.repeat(70) + '\n');
  
  process.exit(allSuccess ? 0 : 1);
}

main();



