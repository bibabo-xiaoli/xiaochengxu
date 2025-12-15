const mysql = require('mysql2/promise');

async function inspect() {
  const conn = await mysql.createConnection({
    host: 'localhost',
    port: 3306,
    user: 'root',
    password: '114856',
    database: 'xiaochengxu'
  });

  const tables = [
    'users',
    'orders',
    'order_items',
    'products',
    'categories',
    'banners',
    'admins'
  ];

  for (const t of tables) {
    try {
      const [desc] = await conn.query(`DESCRIBE ${t};`);
      console.log(`\n===== DESCRIBE ${t} =====`);
      console.log(desc);
      const [sample] = await conn.query(`SELECT * FROM ${t} LIMIT 3;`);
      console.log(`SAMPLE ${t}:`, sample);
    } catch (e) {
      console.log(`\n===== TABLE ${t} ERROR =====`);
      console.error(e.message || e);
    }
  }

  await conn.end();
}

inspect().catch((err) => {
  console.error('INSPECT ERROR:', err);
});

