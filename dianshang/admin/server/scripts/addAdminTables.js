const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

// 数据库配置
const config = {
  host: 'localhost',
  port: 3306,
  user: 'root',
  password: '114856',
  database: 'xiaochengxu'
};

async function addAdminTables() {
  let connection;
  
  try {
    console.log('🚀 开始添加后台管理系统所需的数据表...\n');

    // 连接数据库
    connection = await mysql.createConnection(config);
    console.log('✅ 已连接到数据库 xiaochengxu\n');

    // 1. 创建管理员表（admins）
    console.log('📝 创建管理员表（admins）...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS admins (
        id INT PRIMARY KEY AUTO_INCREMENT,
        username VARCHAR(50) UNIQUE NOT NULL COMMENT '用户名',
        password VARCHAR(255) NOT NULL COMMENT '密码',
        nickname VARCHAR(50) DEFAULT '' COMMENT '昵称',
        email VARCHAR(100) DEFAULT '' COMMENT '邮箱',
        phone VARCHAR(20) DEFAULT '' COMMENT '手机号',
        avatar VARCHAR(255) DEFAULT '' COMMENT '头像',
        role VARCHAR(20) DEFAULT 'operator' COMMENT '角色',
        status TINYINT(1) DEFAULT 1 COMMENT '状态：0=禁用/1=启用',
        last_login_time DATETIME COMMENT '最后登录时间',
        last_login_ip VARCHAR(50) COMMENT '最后登录IP',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
        INDEX idx_username (username),
        INDEX idx_role (role)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='管理员表'
    `);
    console.log('✅ 管理员表创建成功\n');

    // 2. 创建角色表（roles）
    console.log('📝 创建角色表（roles）...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS roles (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(50) NOT NULL COMMENT '角色名称',
        code VARCHAR(50) UNIQUE NOT NULL COMMENT '角色代码',
        description TEXT COMMENT '描述',
        permissions JSON COMMENT '权限列表',
        status TINYINT(1) DEFAULT 1 COMMENT '状态：0=禁用/1=启用',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
        INDEX idx_code (code)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='角色表'
    `);
    console.log('✅ 角色表创建成功\n');

    // 3. 检查是否需要创建操作日志表和登录日志表
    console.log('📝 创建操作日志表（operation_logs）...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS operation_logs (
        id INT PRIMARY KEY AUTO_INCREMENT,
        admin_id INT COMMENT '管理员ID',
        action VARCHAR(100) NOT NULL COMMENT '操作动作',
        module VARCHAR(50) COMMENT '模块',
        content TEXT COMMENT '操作内容',
        ip VARCHAR(50) COMMENT 'IP地址',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
        INDEX idx_admin_id (admin_id),
        INDEX idx_module (module),
        INDEX idx_created_at (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='操作日志表'
    `);
    console.log('✅ 操作日志表创建成功\n');

    console.log('📝 创建登录日志表（login_logs）...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS login_logs (
        id INT PRIMARY KEY AUTO_INCREMENT,
        admin_id INT COMMENT '管理员ID',
        username VARCHAR(50) COMMENT '用户名',
        ip VARCHAR(50) COMMENT 'IP地址',
        status VARCHAR(20) COMMENT '状态：success/failed',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
        INDEX idx_admin_id (admin_id),
        INDEX idx_username (username),
        INDEX idx_created_at (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='登录日志表'
    `);
    console.log('✅ 登录日志表创建成功\n');

    // 4. 创建系统配置表
    console.log('📝 创建系统配置表（system_config）...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS system_config (
        id INT PRIMARY KEY AUTO_INCREMENT,
        config_key VARCHAR(100) UNIQUE NOT NULL COMMENT '配置键',
        config_value TEXT COMMENT '配置值',
        description VARCHAR(255) COMMENT '描述',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
        INDEX idx_config_key (config_key)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='系统配置表'
    `);
    console.log('✅ 系统配置表创建成功\n');

    // 5. 检查并插入默认角色
    console.log('📝 检查并插入默认角色...');
    const [roles] = await connection.query('SELECT COUNT(*) as count FROM roles');
    if (roles[0].count === 0) {
      await connection.query(`
        INSERT INTO roles (name, code, description, permissions) VALUES
        ('超级管理员', 'admin', '拥有所有权限', '["*"]'),
        ('管理员', 'manager', '拥有大部分管理权限', '["user:view","user:edit","product:*","order:*","marketing:*"]'),
        ('操作员', 'operator', '基础操作权限', '["user:view","product:view","order:view"]')
      `);
      console.log('✅ 默认角色插入成功\n');
    } else {
      console.log('✅ 角色表已有数据，跳过插入\n');
    }

    // 6. 检查并插入默认管理员账号
    console.log('📝 检查并插入默认管理员账号...');
    const [admins] = await connection.query('SELECT COUNT(*) as count FROM admins WHERE username = ?', ['admin']);
    if (admins[0].count === 0) {
      const hashedPassword = await bcrypt.hash('admin123', 10);
      await connection.query(`
        INSERT INTO admins (username, password, nickname, role, status) VALUES
        (?, ?, '超级管理员', 'admin', 1)
      `, ['admin', hashedPassword]);
      console.log('✅ 默认管理员账号创建成功');
      console.log('   用户名: admin');
      console.log('   密码: admin123\n');
    } else {
      console.log('✅ 管理员账号已存在，跳过插入\n');
    }

    // 7. 验证所有表
    console.log('🔍 验证所有表...\n');
    const [tables] = await connection.query('SHOW TABLES');
    const tableNames = tables.map(table => {
      const key = Object.keys(table)[0];
      return table[key];
    });

    console.log('📊 数据库中的所有表:');
    tableNames.forEach((tableName, index) => {
      console.log(`   ${index + 1}. ${tableName}`);
    });

    await connection.end();
    console.log('\n' + '='.repeat(50));
    console.log('✅ 所有后台管理系统所需表创建成功！\n');
    process.exit(0);
    
  } catch (error) {
    console.error('\n❌ 创建失败:', error.message);
    if (connection) await connection.end();
    process.exit(1);
  }
}

addAdminTables();



