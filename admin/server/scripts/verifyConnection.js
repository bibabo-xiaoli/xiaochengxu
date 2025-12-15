const mysql = require('mysql2/promise');

// 数据库配置
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '114856',
  database: process.env.DB_NAME || 'xiaochengxu'
};

console.log('='.repeat(60));
console.log('🔍 数据库连接配置检查');
console.log('='.repeat(60));
console.log('\n配置信息:');
console.log(`  主机: ${dbConfig.host}`);
console.log(`  端口: ${dbConfig.port}`);
console.log(`  用户: ${dbConfig.user}`);
console.log(`  密码: ${'*'.repeat(dbConfig.password.length)}`);
console.log(`  数据库: ${dbConfig.database}`);
console.log('\n');

async function testDatabaseConnection() {
  let connection;
  
  try {
    console.log('📡 正在连接数据库...');
    connection = await mysql.createConnection(dbConfig);
    console.log('✅ 数据库连接成功！\n');
    
    // 测试查询当前数据库
    const [dbResult] = await connection.query('SELECT DATABASE() as current_db');
    console.log(`✅ 当前数据库: ${dbResult[0].current_db}`);
    
    // 列出所有表
    const [tables] = await connection.query('SHOW TABLES');
    console.log(`✅ 找到 ${tables.length} 张表:`);
    const tableNameKey = Object.keys(tables[0])[0];
    tables.forEach((table, index) => {
      console.log(`   ${index + 1}. ${table[tableNameKey]}`);
    });
    
    // 测试基本统计查询
    try {
      const [userCount] = await connection.query('SELECT COUNT(*) as total FROM users');
      console.log(`\n✅ 用户表查询成功: ${userCount[0].total} 条记录`);
    } catch (e) {
      console.log(`\n⚠️  用户表查询失败: ${e.message}`);
    }
    
    try {
      const [productCount] = await connection.query('SELECT COUNT(*) as total FROM products');
      console.log(`✅ 商品表查询成功: ${productCount[0].total} 条记录`);
    } catch (e) {
      console.log(`⚠️  商品表查询失败: ${e.message}`);
    }
    
    try {
      const [orderCount] = await connection.query('SELECT COUNT(*) as total FROM orders');
      console.log(`✅ 订单表查询成功: ${orderCount[0].total} 条记录`);
    } catch (e) {
      console.log(`⚠️  订单表查询失败: ${e.message}`);
    }
    
    connection.end();
    console.log('\n' + '='.repeat(60));
    console.log('✅ 数据库连接检查完成！');
    console.log('='.repeat(60) + '\n');
    return true;
    
  } catch (error) {
    console.error('\n❌ 数据库连接失败！');
    console.error('错误信息:', error.message);
    console.error('\n可能的原因:');
    console.error('  1. MySQL 服务未启动');
    console.error('  2. 数据库密码错误');
    console.error('  3. 数据库不存在');
    console.error('  4. 主机或端口配置错误\n');
    
    if (connection) {
      await connection.end();
    }
    
    console.log('='.repeat(60));
    console.log('❌ 数据库连接检查失败');
    console.log('='.repeat(60) + '\n');
    return false;
  }
}

// 执行测试
testDatabaseConnection().then((success) => {
  process.exit(success ? 0 : 1);
});



