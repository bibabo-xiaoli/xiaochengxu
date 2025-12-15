/**
 * 创建退款申请表和相关字段
 */
const { query, testConnection } = require('../config/database');

async function createRefundTable() {
  console.log('开始创建退款相关表和字段...\n');

  try {
    // 测试数据库连接
    const connected = await testConnection();
    if (!connected) {
      console.error('❌ 数据库连接失败');
      process.exit(1);
    }

    // 1. 创建退款申请表
    const createTableSql = `
      CREATE TABLE IF NOT EXISTS refund_requests (
        id INT AUTO_INCREMENT PRIMARY KEY,
        order_id INT NOT NULL COMMENT '订单ID',
        user_id INT NOT NULL COMMENT '用户ID',
        refund_amount DECIMAL(10, 2) NOT NULL COMMENT '退款金额',
        reason VARCHAR(500) NOT NULL COMMENT '退款原因',
        images TEXT COMMENT '凭证图片JSON数组',
        status TINYINT DEFAULT 0 COMMENT '状态: 0待审核 1已同意 2已拒绝 3已完成',
        reject_reason VARCHAR(500) COMMENT '拒绝原因',
        admin_id INT COMMENT '处理管理员ID',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '申请时间',
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
        INDEX idx_order_id (order_id),
        INDEX idx_user_id (user_id),
        INDEX idx_status (status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='退款申请表';
    `;
    await query(createTableSql);
    console.log('✅ 退款申请表 refund_requests 创建成功');

    // 2. 给 orders 表添加退款状态字段（如果不存在）
    try {
      await query(`
        ALTER TABLE orders 
        ADD COLUMN refund_status TINYINT DEFAULT 0 COMMENT '退款状态: 0无 1退款中 2已退款'
      `);
      console.log('✅ orders 表添加 refund_status 字段成功');
    } catch (e) {
      if (e.code === 'ER_DUP_FIELDNAME') {
        console.log('ℹ️  orders 表 refund_status 字段已存在，跳过');
      } else {
        throw e;
      }
    }

    // 3. 给 orders 表添加微信支付交易号字段（如果不存在）
    try {
      await query(`
        ALTER TABLE orders 
        ADD COLUMN transaction_id VARCHAR(64) COMMENT '微信支付交易号'
      `);
      console.log('✅ orders 表添加 transaction_id 字段成功');
    } catch (e) {
      if (e.code === 'ER_DUP_FIELDNAME') {
        console.log('ℹ️  orders 表 transaction_id 字段已存在，跳过');
      } else {
        throw e;
      }
    }

    // 4. 给 orders 表添加支付时间字段（如果不存在）
    try {
      await query(`
        ALTER TABLE orders 
        ADD COLUMN payment_time DATETIME COMMENT '支付时间'
      `);
      console.log('✅ orders 表添加 payment_time 字段成功');
    } catch (e) {
      if (e.code === 'ER_DUP_FIELDNAME') {
        console.log('ℹ️  orders 表 payment_time 字段已存在，跳过');
      } else {
        throw e;
      }
    }

    console.log('\n✅ 所有退款相关表和字段创建完成！');
    process.exit(0);

  } catch (error) {
    console.error('❌ 创建失败:', error);
    process.exit(1);
  }
}

createRefundTable();

