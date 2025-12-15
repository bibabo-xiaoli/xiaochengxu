const { query } = require('../config/database');

(async () => {
  try {
    console.log('开始按接口逻辑测试 /api/promotions...');
    const page = 1;
    const limit = 10;
    const status = undefined;
    const type = undefined;
    const offset = (page - 1) * limit;

    let whereClauses = [];
    let params = [];

    if (status !== undefined) {
      whereClauses.push('status = ?');
      params.push(status);
    }
    if (type) {
      whereClauses.push('type = ?');
      params.push(type);
    }

    const whereSQL = whereClauses.length > 0 ? 'WHERE ' + whereClauses.join(' AND ') : '';
    console.log('whereSQL =', whereSQL, 'params =', params);

    const [countResult] = await query(
      `SELECT COUNT(*) as total FROM promotions ${whereSQL}`,
      params,
    );
    console.log('countResult =', countResult);

    const promotions = await query(
      `SELECT * FROM promotions ${whereSQL} ORDER BY sort DESC, created_at DESC LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), offset],
    );

    console.log('promotions 原始数据 =', promotions);

    promotions.forEach((promo) => {
      if (promo.products) promo.products = JSON.parse(promo.products);
      if (promo.rules) promo.rules = JSON.parse(promo.rules);
    });

    console.log('promotions 解析后 =', promotions);
    console.log('total =', countResult.total);
    console.log('✅ 本地脚本执行成功，没有抛错');
    process.exit(0);
  } catch (err) {
    console.error('❌ 按接口逻辑测试 /api/promotions 失败:', err);
    process.exit(1);
  }
})();

