const mysql = require('mysql2/promise');
require('dotenv').config();

// 数据库配置（不指定数据库，先连接MySQL服务器）
const config = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '114856',
};

const DB_NAME = process.env.DB_NAME || 'xiaochengxu';

async function checkDatabase() {
  let connection;
  
  try {
    console.log('🔍 正在检查数据库...\n');
    console.log(`📋 连接信息:`);
    console.log(`   主机: ${config.host}:${config.port}`);
    console.log(`   用户名: ${config.user}`);
    console.log(`   数据库名: ${DB_NAME}\n`);

    // 1. 先连接MySQL服务器（不指定数据库）
    console.log('⏳ 正在连接 MySQL 服务器...');
    connection = await mysql.createConnection(config);
    console.log('✅ MySQL 服务器连接成功\n');

    // 2. 查询所有数据库
    console.log('⏳ 正在查询所有数据库...');
    const [databases] = await connection.query('SHOW DATABASES');
    console.log(`✅ 找到 ${databases.length} 个数据库\n`);

    // 3. 检查目标数据库是否存在
    const dbExists = databases.some(db => db.Database === DB_NAME);
    
    if (dbExists) {
      console.log(`✅ 数据库 "${DB_NAME}" 存在！\n`);
      
      // 4. 连接目标数据库
      await connection.end();
      config.database = DB_NAME;
      connection = await mysql.createConnection(config);
      
      // 5. 查询数据库中的表
      console.log('⏳ 正在查询数据库中的表...');
      const [tables] = await connection.query('SHOW TABLES');
      console.log(`✅ 数据库中有 ${tables.length} 个表\n`);
      
      if (tables.length > 0) {
        console.log('📊 数据库表列表:');
        const tableNames = tables.map(table => {
          const key = Object.keys(table)[0];
          return table[key];
        });
        
        tableNames.forEach((tableName, index) => {
          console.log(`   ${index + 1}. ${tableName}`);
        });
        
        console.log(`\n✅ 数据库 "${DB_NAME}" 完整，包含 ${tables.length} 张表`);
      } else {
        console.log(`⚠️  数据库 "${DB_NAME}" 存在，但是空的（没有表）`);
        console.log(`💡 建议运行: npm run initdb 来初始化数据库\n`);
      }
    } else {
      console.log(`❌ 数据库 "${DB_NAME}" 不存在！\n`);
      console.log('📋 所有数据库列表:');
      databases.forEach((db, index) => {
        console.log(`   ${index + 1}. ${db.Database}`);
      });
      console.log(`\n💡 建议运行: npm run initdb 来创建数据库\n`);
    }

    await connection.end();
    console.log('\n✅ 检查完成');
    process.exit(0);
    
  } catch (error) {
    console.error('\n❌ 检查失败:', error.message);
    
    if (error.code === 'ECONNREFUSED') {
      console.error('💡 提示: 无法连接到 MySQL 服务器，请确保:');
      console.error('   1. MySQL 服务已启动');
      console.error('   2. 主机和端口配置正确');
      console.error('   3. 防火墙允许连接\n');
    } else if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      console.error('💡 提示: 用户名或密码错误，请检查:');
      console.error('   1. 用户名是否正确');
      console.error('   2. 密码是否正确');
      console.error('   3. 用户是否有连接权限\n');
    } else {
      console.error('💡 错误详情:', error);
    }
    
    if (connection) {
      await connection.end();
    }
    process.exit(1);
  }
}

// 运行检查
checkDatabase();

