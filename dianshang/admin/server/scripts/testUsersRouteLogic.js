const { query } = require('../config/database');

async function testUsersRouteLogic() {
  try {
    const page = 1;
    const limit = 10;
    const keyword = '';
    const status = '';
    const level = '';
    const startDate = undefined;
    const endDate = undefined;

    const offset = (page - 1) * limit;

    let whereClauses = [];
    let params = [];

    if (keyword) {
      whereClauses.push('(nickname LIKE ? OR phone LIKE ? OR email LIKE ?)');
      const searchTerm = `%${keyword}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    if (status !== undefined && status !== '') {
      whereClauses.push('status = ?');
      params.push(status);
    }

    if (level && level !== '') {
      whereClauses.push('level = ?');
      params.push(level);
    }

    if (startDate && endDate) {
      whereClauses.push('register_time BETWEEN ? AND ?');
      params.push(startDate, endDate);
    }

    const whereSQL = whereClauses.length > 0 ? 'WHERE ' + whereClauses.join(' AND ') : '';

    const countSQL = `SELECT COUNT(*) as total FROM users ${whereSQL}`;
    console.log('Executing countSQL:', countSQL, 'params:', params);
    const [countResult] = await query(countSQL, params);
    const total = countResult.total;
    console.log('Total users:', total);

    const sql = `
      SELECT id, openid, nickname, avatar, phone, email, gender, birthday, 
             points, balance, level, status, register_time, last_login_time, 
             total_orders, total_spent, created_at
      FROM users ${whereSQL}
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
    `;
    const finalParams = [...params, parseInt(limit), offset];
    console.log('Executing list SQL:', sql, 'params:', finalParams);
    const users = await query(sql, finalParams);
    console.log('Loaded users rows:', users.length);
    console.log(users);
  } catch (error) {
    console.error('测试 users 路由逻辑时出错:', error);
  }
}


testUsersRouteLogic();

