const mysql = require('mysql2/promise');

const config = {
  host: 'localhost',
  port: 3306,
  user: 'root',
  password: '114856',
  database: 'xiaochengxu'
};

async function verifyTables() {
  let connection;
  
  try {
    connection = await mysql.createConnection(config);
    console.log('✅ 已连接到数据库 xiaochengxu\n');

    const tables = ['users', 'categories', 'products', 'orders', 'order_items', 'addresses', 'banners'];

    for (const tableName of tables) {
      console.log(`\n📋 表: ${tableName}`);
      console.log('-'.repeat(60));
      const [columns] = await connection.query(`DESCRIBE ${tableName}`);
      columns.forEach(col => {
        const nullable = col.Null === 'YES' ? '可空' : '非空';
        const defaultVal = col.Default ? `默认: ${col.Default}` : '';
        const keyInfo = col.Key ? ` [${col.Key}]` : '';
        console.log(`   ${col.Field.padEnd(20)} ${col.Type.padEnd(20)} ${nullable.padEnd(4)} ${defaultVal.padEnd(15)}${keyInfo}`);
      });
    }

    console.log('\n' + '='.repeat(60));
    console.log('✅ 所有表结构验证完成！\n');

    await connection.end();
    process.exit(0);
    
  } catch (error) {
    console.error('❌ 验证失败:', error.message);
    if (connection) await connection.end();
    process.exit(1);
  }
}

verifyTables();



