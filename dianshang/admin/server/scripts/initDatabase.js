const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function initDatabase() {
  let connection;
  
  try {
    // 连接到 MySQL（不指定数据库）
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || ''
    });

    console.log('✅ 已连接到 MySQL 服务器');

    // 删除旧数据库并创建新数据库
    const dbName = process.env.DB_NAME || 'xiaochengxu';
    await connection.query(`DROP DATABASE IF EXISTS ${dbName}`);
    await connection.query(`CREATE DATABASE ${dbName} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    console.log(`✅ 数据库 ${dbName} 创建成功`);

    // 使用数据库
    await connection.query(`USE ${dbName}`);

    // 创建管理员表
    await connection.query(`
      CREATE TABLE IF NOT EXISTS admins (
        id INT PRIMARY KEY AUTO_INCREMENT,
        username VARCHAR(50) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        nickname VARCHAR(50) DEFAULT '',
        email VARCHAR(100) DEFAULT '',
        phone VARCHAR(20) DEFAULT '',
        avatar VARCHAR(255) DEFAULT '',
        role VARCHAR(20) DEFAULT 'operator',
        status TINYINT(1) DEFAULT 1,
        last_login_time DATETIME,
        last_login_ip VARCHAR(50),
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_username (username),
        INDEX idx_role (role)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('✅ 管理员表创建成功');

    // 创建角色表
    await connection.query(`
      CREATE TABLE IF NOT EXISTS roles (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(50) NOT NULL,
        code VARCHAR(50) UNIQUE NOT NULL,
        description TEXT,
        permissions JSON,
        status TINYINT(1) DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_code (code)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('✅ 角色表创建成功');

    // 创建用户表
    await connection.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT PRIMARY KEY AUTO_INCREMENT,
        openid VARCHAR(100) UNIQUE,
        nickname VARCHAR(100) DEFAULT '',
        avatar VARCHAR(255) DEFAULT '',
        phone VARCHAR(20) DEFAULT '',
        email VARCHAR(100) DEFAULT '',
        gender TINYINT DEFAULT 0 COMMENT '0:未知 1:男 2:女',
        birthday DATE,
        points INT DEFAULT 0,
        balance DECIMAL(10,2) DEFAULT 0.00,
        level VARCHAR(20) DEFAULT '普通会员',
        status TINYINT(1) DEFAULT 1,
        register_time DATETIME DEFAULT CURRENT_TIMESTAMP,
        last_login_time DATETIME,
        total_orders INT DEFAULT 0,
        total_spent DECIMAL(10,2) DEFAULT 0.00,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_openid (openid),
        INDEX idx_phone (phone),
        INDEX idx_level (level)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('✅ 用户表创建成功');

    // 创建商品分类表
    await connection.query(`
      CREATE TABLE IF NOT EXISTS categories (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(100) NOT NULL,
        description TEXT,
        icon VARCHAR(255) DEFAULT '',
        image VARCHAR(255) DEFAULT '',
        parent_id INT DEFAULT 0,
        level INT DEFAULT 1,
        sort INT DEFAULT 0,
        status TINYINT(1) DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_parent_id (parent_id),
        INDEX idx_sort (sort)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('✅ 商品分类表创建成功');

    // 创建商品表
    await connection.query(`
      CREATE TABLE IF NOT EXISTS products (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(200) NOT NULL,
        description TEXT,
        category_id INT NOT NULL,
        images JSON,
        price DECIMAL(10,2) NOT NULL,
        original_price DECIMAL(10,2) DEFAULT 0.00,
        cost_price DECIMAL(10,2) DEFAULT 0.00,
        stock INT DEFAULT 0,
        sales INT DEFAULT 0,
        unit VARCHAR(20) DEFAULT '件',
        specs JSON COMMENT '规格定义',
        skus JSON COMMENT 'SKU列表',
        status VARCHAR(20) DEFAULT 'on_sale',
        is_recommended TINYINT(1) DEFAULT 0,
        is_hot TINYINT(1) DEFAULT 0,
        is_new TINYINT(1) DEFAULT 0,
        sort INT DEFAULT 0,
        views INT DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_category_id (category_id),
        INDEX idx_status (status),
        INDEX idx_sort (sort),
        FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('✅ 商品表创建成功');

    // 创建订单表
    await connection.query(`
      CREATE TABLE IF NOT EXISTS orders (
        id INT PRIMARY KEY AUTO_INCREMENT,
        order_no VARCHAR(50) UNIQUE NOT NULL,
        user_id INT NOT NULL,
        items JSON NOT NULL,
        total_amount DECIMAL(10,2) NOT NULL,
        discount_amount DECIMAL(10,2) DEFAULT 0.00,
        shipping_fee DECIMAL(10,2) DEFAULT 0.00,
        final_amount DECIMAL(10,2) NOT NULL,
        coupon_id INT,
        status VARCHAR(20) DEFAULT 'pending',
        payment_method VARCHAR(50),
        payment_time DATETIME,
        shipping_address JSON,
        shipping_method VARCHAR(50),
        tracking_number VARCHAR(100),
        shipping_time DATETIME,
        completed_time DATETIME,
        cancelled_time DATETIME,
        refund_amount DECIMAL(10,2) DEFAULT 0.00,
        refund_reason TEXT,
        refund_time DATETIME,
        remark TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_order_no (order_no),
        INDEX idx_user_id (user_id),
        INDEX idx_status (status),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('✅ 订单表创建成功');

    // 创建优惠券表
    await connection.query(`
      CREATE TABLE IF NOT EXISTS coupons (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(100) NOT NULL,
        code VARCHAR(50) UNIQUE,
        type VARCHAR(20) NOT NULL COMMENT 'discount:折扣 fixed:固定金额 shipping:包邮',
        value DECIMAL(10,2) NOT NULL,
        min_amount DECIMAL(10,2) DEFAULT 0.00,
        max_discount DECIMAL(10,2),
        total_quantity INT DEFAULT 0,
        used_quantity INT DEFAULT 0,
        per_user_limit INT DEFAULT 1,
        start_time DATETIME,
        end_time DATETIME,
        status TINYINT(1) DEFAULT 1,
        description TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_code (code),
        INDEX idx_status (status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('✅ 优惠券表创建成功');

    // 创建促销活动表
    await connection.query(`
      CREATE TABLE IF NOT EXISTS promotions (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(100) NOT NULL,
        type VARCHAR(20) NOT NULL,
        description TEXT,
        banner VARCHAR(255),
        products JSON,
        rules JSON,
        start_time DATETIME,
        end_time DATETIME,
        status TINYINT(1) DEFAULT 1,
        sort INT DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_type (type),
        INDEX idx_status (status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('✅ 促销活动表创建成功');

    // 创建积分商品表
    await connection.query(`
      CREATE TABLE IF NOT EXISTS points_products (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(200) NOT NULL,
        description TEXT,
        image VARCHAR(255),
        points INT NOT NULL,
        stock INT DEFAULT 0,
        exchanged_count INT DEFAULT 0,
        status TINYINT(1) DEFAULT 1,
        sort INT DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_status (status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('✅ 积分商品表创建成功');

    // 创建轮播图表
    await connection.query(`
      CREATE TABLE IF NOT EXISTS banners (
        id INT PRIMARY KEY AUTO_INCREMENT,
        title VARCHAR(100),
        image VARCHAR(255) NOT NULL,
        link VARCHAR(255),
        link_type VARCHAR(20) DEFAULT 'page',
        sort INT DEFAULT 0,
        status TINYINT(1) DEFAULT 1,
        start_time DATETIME,
        end_time DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_sort (sort),
        INDEX idx_status (status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('✅ 轮播图表创建成功');

    // 创建公告表
    await connection.query(`
      CREATE TABLE IF NOT EXISTS announcements (
        id INT PRIMARY KEY AUTO_INCREMENT,
        title VARCHAR(200) NOT NULL,
        content TEXT NOT NULL,
        type VARCHAR(20) DEFAULT 'notice',
        status TINYINT(1) DEFAULT 1,
        publish_time DATETIME,
        views INT DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_type (type),
        INDEX idx_status (status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('✅ 公告表创建成功');

    // 创建帮助文章表
    await connection.query(`
      CREATE TABLE IF NOT EXISTS help_articles (
        id INT PRIMARY KEY AUTO_INCREMENT,
        question VARCHAR(200) NOT NULL,
        answer TEXT NOT NULL,
        category VARCHAR(50) DEFAULT 'other',
        status TINYINT(1) DEFAULT 1,
        sort INT DEFAULT 0,
        views INT DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_category (category),
        INDEX idx_status (status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('✅ 帮助文章表创建成功');

    // 创建关于我们表
    await connection.query(`
      CREATE TABLE IF NOT EXISTS about (
        id INT PRIMARY KEY AUTO_INCREMENT,
        company_name VARCHAR(200),
        description TEXT,
        address VARCHAR(255),
        phone VARCHAR(50),
        email VARCHAR(100),
        wechat VARCHAR(100),
        business_hours VARCHAR(100),
        logo VARCHAR(255),
        images JSON,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('✅ 关于我们表创建成功');

	    // 创建首页服务条配置表（home_services）
	    await connection.query(`
	      CREATE TABLE IF NOT EXISTS home_services (
	        id INT PRIMARY KEY AUTO_INCREMENT,
	        type VARCHAR(20) NOT NULL COMMENT 'notice: 顶部公告条; tag: 右侧服务标签',
	        title VARCHAR(100) NOT NULL COMMENT '主文案，例如：平台资质公示 / 会员专享优惠',
	        description VARCHAR(200) DEFAULT NULL COMMENT '辅助文案，例如：去了解 >',
	        icon VARCHAR(50) DEFAULT NULL COMMENT '图标文本或图标类名',
	        link VARCHAR(255) DEFAULT NULL COMMENT '点击跳转链接，小程序路径或外部URL',
	        link_type VARCHAR(20) DEFAULT 'none' COMMENT 'page: 小程序页面; url: 外部链接; none: 无跳转',
	        sort INT DEFAULT 0 COMMENT '排序，越大越靠前',
	        status TINYINT(1) DEFAULT 1 COMMENT '状态：0=禁用 1=启用',
	        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
	        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	        INDEX idx_type (type),
	        INDEX idx_status (status),
	        INDEX idx_sort (sort)
	      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
	    `);
	    console.log('✅ 首页服务配置表创建成功');

    // 创建库存记录表
    await connection.query(`
      CREATE TABLE IF NOT EXISTS inventory_records (
        id INT PRIMARY KEY AUTO_INCREMENT,
        product_id INT NOT NULL,
        type VARCHAR(20) NOT NULL COMMENT 'in:入库 out:出库 check:盘点',
        quantity INT NOT NULL,
        before_stock INT NOT NULL,
        after_stock INT NOT NULL,
        reason VARCHAR(255),
        operator VARCHAR(50),
        remark TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_product_id (product_id),
        INDEX idx_type (type)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('✅ 库存记录表创建成功');

    // 创建操作日志表
    await connection.query(`
      CREATE TABLE IF NOT EXISTS operation_logs (
        id INT PRIMARY KEY AUTO_INCREMENT,
        user_id INT,
        action VARCHAR(100) NOT NULL,
        module VARCHAR(50) NOT NULL,
        details TEXT,
        ip VARCHAR(50),
        status VARCHAR(20) DEFAULT 'success',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_user_id (user_id),
        INDEX idx_module (module),
        INDEX idx_created_at (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('✅ 操作日志表创建成功');

    // 创建登录日志表
    await connection.query(`
      CREATE TABLE IF NOT EXISTS login_logs (
        id INT PRIMARY KEY AUTO_INCREMENT,
        user_id INT,
        username VARCHAR(50),
        ip VARCHAR(50),
        status VARCHAR(20) DEFAULT 'success',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_user_id (user_id),
        INDEX idx_created_at (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('✅ 登录日志表创建成功');

    // 创建系统配置表
    await connection.query(`
      CREATE TABLE IF NOT EXISTS system_config (
        id INT PRIMARY KEY AUTO_INCREMENT,
        config_key VARCHAR(100) UNIQUE NOT NULL,
        config_value TEXT,
        description VARCHAR(255),
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_config_key (config_key)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('✅ 系统配置表创建成功');

    // 插入默认角色
    await connection.query(`
      INSERT INTO roles (name, code, description, permissions) VALUES
      ('超级管理员', 'admin', '拥有所有权限', '["*"]'),
      ('管理员', 'manager', '拥有大部分管理权限', '["user:view","user:edit","product:*","order:*","marketing:*"]'),
      ('操作员', 'operator', '基础操作权限', '["user:view","product:view","order:view"]')
      ON DUPLICATE KEY UPDATE name=VALUES(name)
    `);
    console.log('✅ 默认角色插入成功');

    // 插入默认管理员账号
    const hashedPassword = await bcrypt.hash('admin123', 10);
    await connection.query(`
      INSERT INTO admins (username, password, nickname, role, status) VALUES
      ('admin', ?, '超级管理员', 'admin', 1)
      ON DUPLICATE KEY UPDATE password=VALUES(password)
    `, [hashedPassword]);
    console.log('✅ 默认管理员账号创建成功');
    console.log('   用户名: admin');
    console.log('   密码: admin123');

    console.log('\n🎉 数据库初始化完成！\n');

  } catch (error) {
    console.error('❌ 数据库初始化失败:', error);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

// 运行初始化
initDatabase();

