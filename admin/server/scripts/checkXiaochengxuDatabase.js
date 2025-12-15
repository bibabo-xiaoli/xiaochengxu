const mysql = require('mysql2/promise');

// 数据库配置
const config = {
  host: 'localhost',
  port: 3306,
  user: 'root',
  password: '114856',
  database: 'xiaochengxu'
};

const REQUIRED_TABLES = [
  'users',
  'categories',
  'products',
  'orders',
  'order_items',
  'addresses',
  'banners'
];

async function checkDatabase() {
  let connection;
  
  try {
    console.log('🔍 正在检查数据库...\n');
    console.log(`📋 数据库信息:`);
    console.log(`   数据库名: ${config.database}`);
    console.log(`   主机: ${config.host}:${config.port}`);
    console.log(`   用户名: ${config.user}\n`);

    // 连接数据库
    console.log('⏳ 正在连接数据库...');
    connection = await mysql.createConnection(config);
    console.log(`✅ 成功连接到数据库 "${config.database}"\n`);

    // 查询所有表
    console.log('⏳ 正在查询数据库中的表...');
    const [tables] = await connection.query('SHOW TABLES');
    const existingTables = tables.map(table => {
      const key = Object.keys(table)[0];
      return table[key];
    });

    console.log(`✅ 找到 ${existingTables.length} 张表\n`);

    if (existingTables.length > 0) {
      console.log('📊 当前数据库中的表:');
      existingTables.forEach((tableName, index) => {
        console.log(`   ${index + 1}. ${tableName}`);
      });
      console.log('');
    }

    // 检查必需的表是否存在
    console.log('🔍 检查必需的表...\n');
    const missingTables = [];
    const existingRequiredTables = [];

    REQUIRED_TABLES.forEach(tableName => {
      if (existingTables.includes(tableName)) {
        existingRequiredTables.push(tableName);
        console.log(`✅ ${tableName} - 存在`);
      } else {
        missingTables.push(tableName);
        console.log(`❌ ${tableName} - 不存在`);
      }
    });

    console.log('\n' + '='.repeat(50));
    console.log(`📊 检查结果总结:`);
    console.log(`   必需表总数: ${REQUIRED_TABLES.length}`);
    console.log(`   已存在: ${existingRequiredTables.length}`);
    console.log(`   缺失: ${missingTables.length}`);
    
    if (missingTables.length > 0) {
      console.log(`\n⚠️  缺失的表: ${missingTables.join(', ')}`);
      console.log(`\n💡 建议运行建表脚本来创建缺失的表\n`);
    } else {
      console.log(`\n✅ 所有必需的表都已存在！\n`);
      
      // 如果表都存在，显示表结构概览
      console.log('📋 表结构概览:\n');
      for (const tableName of REQUIRED_TABLES) {
        const [columns] = await connection.query(`DESCRIBE ${tableName}`);
        console.log(`${tableName} (${columns.length} 个字段):`);
        columns.forEach(col => {
          const keyInfo = col.Key ? `[${col.Key}]` : '';
          console.log(`   - ${col.Field} (${col.Type}) ${keyInfo}`);
        });
        console.log('');
      }
    }

    await connection.end();
    console.log('✅ 检查完成');
    process.exit(0);
    
  } catch (error) {
    console.error('\n❌ 检查失败:', error.message);
    
    if (error.code === 'ECONNREFUSED') {
      console.error('💡 提示: 无法连接到 MySQL 服务器');
    } else if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      console.error('💡 提示: 用户名或密码错误');
    } else if (error.code === 'ER_BAD_DB_ERROR') {
      console.error(`💡 提示: 数据库 "${config.database}" 不存在`);
    } else {
      console.error('💡 错误详情:', error);
    }
    
    if (connection) {
      await connection.end();
    }
    process.exit(1);
  }
}

checkDatabase();



