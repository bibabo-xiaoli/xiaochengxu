const mysql = require('mysql2/promise');
const http = require('http');

console.log('='.repeat(70));
console.log('🔍 运行时连接检查 - 测试实际运行状态');
console.log('='.repeat(70));
console.log('\n');

let errors = [];
let warnings = [];
let successes = [];

// 数据库配置（与实际代码保持一致）
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '114856',
  database: process.env.DB_NAME || 'xiaochengxu'
};

// 1. 测试数据库连接池（使用与代码相同的方式）
async function testDatabasePool() {
  console.log('📊 [1/4] 测试数据库连接池...');
  console.log(`   配置: ${dbConfig.host}:${dbConfig.port}/${dbConfig.database}`);
  console.log(`   用户: ${dbConfig.user}, 密码: ${'*'.repeat(dbConfig.password.length)}`);
  
  try {
    // 使用与 database.js 相同的配置创建连接池
    const pool = mysql.createPool({
      host: dbConfig.host,
      port: dbConfig.port,
      user: dbConfig.user,
      password: dbConfig.password,
      database: dbConfig.database,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      enableKeepAlive: true,
      keepAliveInitialDelay: 0
    });

    // 测试获取连接
    const connection = await pool.getConnection();
    console.log('   ✅ 成功从连接池获取连接');

    // 测试查询当前数据库
    const [dbResult] = await connection.query('SELECT DATABASE() as current_db');
    const currentDb = dbResult[0].current_db;
    
    if (currentDb !== dbConfig.database) {
      errors.push(`数据库名称不匹配: 期望 ${dbConfig.database}, 实际 ${currentDb}`);
      console.log(`   ❌ 数据库名称不匹配: 期望 ${dbConfig.database}, 实际 ${currentDb}`);
    } else {
      successes.push(`数据库连接成功: ${currentDb}`);
      console.log(`   ✅ 当前数据库: ${currentDb}`);
    }

    // 测试基本查询
    try {
      const [users] = await connection.query('SELECT COUNT(*) as total FROM users');
      console.log(`   ✅ 用户表查询成功: ${users[0].total} 条记录`);
      
      const [products] = await connection.query('SELECT COUNT(*) as total FROM products');
      console.log(`   ✅ 商品表查询成功: ${products[0].total} 条记录`);
      
      const [orders] = await connection.query('SELECT COUNT(*) as total FROM orders');
      console.log(`   ✅ 订单表查询成功: ${orders[0].total} 条记录`);
      
      const [admins] = await connection.query('SELECT COUNT(*) as total FROM admins');
      console.log(`   ✅ 管理员表查询成功: ${admins[0].total} 条记录`);
    } catch (queryError) {
      errors.push(`数据库查询失败: ${queryError.message}`);
      console.log(`   ❌ 查询失败: ${queryError.message}`);
    }

    // 测试 query 函数（模拟 database.js 中的使用方式）
    try {
      const [rows] = await pool.query('SELECT 1 as test');
      if (rows[0].test === 1) {
        successes.push('数据库 query 函数工作正常');
        console.log('   ✅ 数据库 query 函数测试通过');
      }
    } catch (queryError) {
      errors.push(`query 函数测试失败: ${queryError.message}`);
      console.log(`   ❌ query 函数测试失败: ${queryError.message}`);
    }

    connection.release();
    await pool.end();
    console.log('');
    
  } catch (error) {
    errors.push(`数据库连接失败: ${error.message}`);
    console.log(`   ❌ 连接失败: ${error.message}`);
    console.log('');
  }
}

// 2. 测试后端服务器健康检查
function testBackendHealth() {
  return new Promise((resolve) => {
    console.log('🖥️  [2/4] 测试后端服务器...');
    console.log('   地址: http://localhost:8888/health');
    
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
        if (res.statusCode === 200) {
          successes.push(`后端服务器运行正常 (状态码: ${res.statusCode})`);
          console.log(`   ✅ 服务器运行正常, 状态码: ${res.statusCode}`);
        } else {
          warnings.push(`后端服务器响应异常 (状态码: ${res.statusCode})`);
          console.log(`   ⚠️  响应状态码: ${res.statusCode}`);
        }
        console.log('');
        resolve();
      });
    });

    req.on('error', (error) => {
      errors.push(`后端服务器连接失败: ${error.message}`);
      console.log(`   ❌ 连接失败: ${error.message}`);
      console.log('   💡 请确保后端服务器已启动: cd admin/server && node server.js');
      console.log('');
      resolve();
    });

    req.on('timeout', () => {
      req.destroy();
      errors.push('后端服务器连接超时');
      console.log(`   ❌ 连接超时`);
      console.log('   💡 请确保后端服务器已启动');
      console.log('');
      resolve();
    });

    req.end();
  });
}

// 3. 测试后端 API（实际请求）
function testBackendAPI() {
  return new Promise((resolve) => {
    console.log('🌐 [3/4] 测试后端 API 接口...');
    console.log('   地址: http://localhost:8888/api/auth/login');
    
    const postData = JSON.stringify({
      username: 'test',
      password: 'test'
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
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          const result = JSON.parse(data);
          // 即使登录失败，只要能收到响应说明 API 可用
          if (result.code !== undefined) {
            if (result.code === 0) {
              successes.push('后端 API 接口工作正常 (登录成功)');
              console.log(`   ✅ API 接口正常，登录成功`);
            } else {
              successes.push('后端 API 接口工作正常 (收到错误响应，说明连接正常)');
              console.log(`   ✅ API 接口正常 (收到响应，错误码: ${result.code})`);
              console.log(`   说明: ${result.message || '无错误信息'}`);
            }
          } else {
            warnings.push('后端 API 响应格式异常');
            console.log(`   ⚠️  响应格式异常: ${data.substring(0, 100)}`);
          }
        } catch (e) {
          warnings.push(`API 响应解析失败: ${e.message}`);
          console.log(`   ⚠️  响应解析失败: ${data.substring(0, 100)}`);
        }
        console.log('');
        resolve();
      });
    });

    req.on('error', (error) => {
      errors.push(`后端 API 请求失败: ${error.message}`);
      console.log(`   ❌ 请求失败: ${error.message}`);
      console.log('');
      resolve();
    });

    req.on('timeout', () => {
      req.destroy();
      errors.push('后端 API 请求超时');
      console.log(`   ❌ 请求超时`);
      console.log('');
      resolve();
    });

    req.write(postData);
    req.end();
  });
}

// 4. 检查配置文件
function checkConfigFiles() {
  console.log('📋 [4/4] 检查配置文件...');
  
  const fs = require('fs');
  const path = require('path');
  
  const configs = [
    {
      name: '数据库配置',
      path: path.join(__dirname, '../config/database.js'),
      check: (content) => {
        const issues = [];
        if (!content.includes('114856')) {
          issues.push('密码配置可能不正确');
        }
        if (!content.includes('xiaochengxu')) {
          issues.push('数据库名称配置可能不正确');
        }
        if (!content.includes('mysql2/promise')) {
          issues.push('数据库驱动导入可能有问题');
        }
        return issues;
      }
    },
    {
      name: '后端服务器配置',
      path: path.join(__dirname, '../server.js'),
      check: (content) => {
        const issues = [];
        if (!content.includes('8888')) {
          issues.push('端口配置可能不正确');
        }
        if (!content.includes('testConnection')) {
          issues.push('数据库连接测试可能缺失');
        }
        return issues;
      }
    },
    {
      name: '前端 Vite 配置',
      path: path.join(__dirname, '../../frontend/vite.config.ts'),
      check: (content) => {
        const issues = [];
        if (!content.includes('localhost:8888')) {
          issues.push('代理目标地址可能不正确');
        }
        if (!content.includes("'/api'")) {
          issues.push('代理路径可能不正确');
        }
        return issues;
      }
    }
  ];

  configs.forEach(config => {
    try {
      if (fs.existsSync(config.path)) {
        const content = fs.readFileSync(config.path, 'utf-8');
        const issues = config.check(content);
        if (issues.length === 0) {
          successes.push(`${config.name}配置正确`);
          console.log(`   ✅ ${config.name}: 配置正确`);
        } else {
          warnings.push(`${config.name}: ${issues.join(', ')}`);
          console.log(`   ⚠️  ${config.name}: ${issues.join(', ')}`);
        }
      } else {
        warnings.push(`${config.name}文件不存在: ${config.path}`);
        console.log(`   ⚠️  ${config.name}文件不存在`);
      }
    } catch (error) {
      errors.push(`检查${config.name}失败: ${error.message}`);
      console.log(`   ❌ 检查${config.name}失败: ${error.message}`);
    }
  });
  
  console.log('');
}

// 主函数
async function main() {
  // 1. 测试数据库连接池
  await testDatabasePool();
  
  // 2. 测试后端服务器
  await testBackendHealth();
  
  // 3. 测试后端 API
  await testBackendAPI();
  
  // 4. 检查配置文件
  checkConfigFiles();
  
  // 输出总结
  console.log('='.repeat(70));
  console.log('📋 检查结果总结');
  console.log('='.repeat(70));
  
  if (successes.length > 0) {
    console.log('\n✅ 成功项 (' + successes.length + '):');
    successes.forEach(s => console.log(`   ✅ ${s}`));
  }
  
  if (warnings.length > 0) {
    console.log('\n⚠️  警告项 (' + warnings.length + '):');
    warnings.forEach(w => console.log(`   ⚠️  ${w}`));
  }
  
  if (errors.length > 0) {
    console.log('\n❌ 错误项 (' + errors.length + '):');
    errors.forEach(e => console.log(`   ❌ ${e}`));
  }
  
  console.log('\n' + '='.repeat(70));
  
  const hasErrors = errors.length > 0;
  const hasWarnings = warnings.length > 0;
  
  if (!hasErrors && !hasWarnings) {
    console.log('✅ 所有检查通过！代码运行正常，无错误！');
  } else if (!hasErrors) {
    console.log('⚠️  存在警告项，但不影响正常运行');
  } else {
    console.log('❌ 发现错误项，请修复后再运行！');
  }
  
  console.log('='.repeat(70) + '\n');
  
  process.exit(hasErrors ? 1 : 0);
}

main().catch(error => {
  console.error('\n❌ 检查过程中发生未预期的错误:', error);
  process.exit(1);
});



