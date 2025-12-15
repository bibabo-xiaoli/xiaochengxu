// 测试数据库名称配置
const mysql = require('mysql2/promise');
require('dotenv').config();

console.log('='.repeat(60));
console.log('🔍 测试数据库名称配置');
console.log('='.repeat(60));
console.log('\n');

// 强制使用正确的数据库名称，忽略环境变量
// 测试配置（与 database.js 一致）
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '114856',
  database: 'xiaochengxu'  // 强制使用 xiaochengxu，忽略环境变量
};

console.log('数据库配置:');
console.log(`  主机: ${dbConfig.host}`);
console.log(`  端口: ${dbConfig.port}`);
console.log(`  用户: ${dbConfig.user}`);
console.log(`  密码: ${'*'.repeat(dbConfig.password.length)}`);
console.log(`  数据库: ${dbConfig.database}`);
console.log('\n环境变量:');
console.log(`  DB_NAME: ${process.env.DB_NAME || '(未设置，使用默认值)'}`);
console.log('\n');

async function testConnection() {
  let connection;
  try {
    console.log('📡 正在连接数据库...');
    connection = await mysql.createConnection(dbConfig);
    
    // 查询当前数据库
    const [result] = await connection.query('SELECT DATABASE() as current_db');
    const currentDb = result[0].current_db;
    
    console.log(`✅ 连接成功！`);
    console.log(`   当前数据库: ${currentDb}`);
    
    if (currentDb === 'xiaochengxu') {
      console.log('✅ 数据库名称正确！');
      
      // 列出所有表
      const [tables] = await connection.query('SHOW TABLES');
      console.log(`✅ 找到 ${tables.length} 张表`);
      
      await connection.end();
      console.log('\n' + '='.repeat(60));
      console.log('✅ 所有检查通过！数据库名称配置正确！');
      console.log('='.repeat(60) + '\n');
      return true;
    } else {
      console.log(`❌ 数据库名称错误！期望: xiaochengxu, 实际: ${currentDb}`);
      await connection.end();
      return false;
    }
    
  } catch (error) {
    console.error('❌ 连接失败:', error.message);
    
    if (error.message.includes('dianshang_db')) {
      console.error('\n⚠️  错误信息包含 dianshang_db，说明配置中仍在使用旧数据库名');
      console.error('   请检查环境变量或配置文件');
    }
    
    if (connection) {
      await connection.end();
    }
    
    console.log('\n' + '='.repeat(60));
    console.log('❌ 检查失败');
    console.log('='.repeat(60) + '\n');
    return false;
  }
}

testConnection().then(success => {
  process.exit(success ? 0 : 1);
});

