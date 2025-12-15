const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const Response = require('../utils/response');
const Logger = require('../utils/logger');
const { protect } = require('../middleware/auth');

// @route   GET /api/categories
// @desc    获取分类列表
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const { status } = req.query;

    let whereSQL = '';
    const params = [];

    if (status !== undefined) {
      whereSQL = 'WHERE status = ?';
      params.push(status);
    }

    try {
      const sql = `
        SELECT * FROM categories ${whereSQL}
        ORDER BY sort ASC, id DESC
      `;
      const categories = await query(sql, params);

      return Response.success(res, categories);
    } catch (error) {
      // 兼容小程序数据库结构：categories 表使用 category_id/category_name/sort_order 等字段
      if (error.code !== 'ER_BAD_FIELD_ERROR') {
        throw error;
      }

      console.warn('分类列表使用小程序数据表结构降级查询:', error.message);

      const fallbackSql = `
        SELECT
          category_id AS id,
          category_name AS name,
          parent_id,
          sort_order AS sort,
          status,
          icon_url AS icon
        FROM categories ${whereSQL}
        ORDER BY sort_order ASC, category_id DESC
      `;
      const categories = await query(fallbackSql, params);

      return Response.success(res, categories);
    }
  } catch (error) {
    console.error('获取分类列表失败:', error);
    return Response.error(res, '获取分类列表失败', 500);
  }
});

// @route   GET /api/categories/tree
// @desc    获取分类树形结构
// @access  Private
router.get('/tree', protect, async (req, res) => {
  try {
    let categories;

    try {
      // 优先尝试新的 categories 表结构（initDatabase.js）
      const sqlNew = `
        SELECT
          id,
          name,
          parent_id,
          sort,
          status
        FROM categories
        WHERE status = 1
        ORDER BY sort ASC, id DESC
      `;
      categories = await query(sqlNew);
    } catch (error) {
      if (error.code !== 'ER_BAD_FIELD_ERROR') {
        throw error;
      }

      console.warn('分类树使用小程序数据表结构降级查询:', error.message);

      // 兼容小程序早期 categories 表结构（createXiaochengxuTables.js）
      const sqlOld = `
        SELECT
          category_id AS id,
          category_name AS name,
          parent_id,
          sort_order AS sort,
          status
        FROM categories
        WHERE status = 1
        ORDER BY sort_order ASC, category_id DESC
      `;
      categories = await query(sqlOld);
    }

    const buildTree = (parentId = 0) =>
      categories
        .filter((cat) => cat.parent_id === parentId)
        .map((cat) => ({
          ...cat,
          children: buildTree(cat.id),
        }));

    const tree = buildTree(0);
    return Response.success(res, tree);
  } catch (error) {
    console.error('获取分类树失败:', error);
    return Response.error(res, '获取分类树失败', 500);
  }
});

// @route   GET /api/categories/tree/public
// @desc    获取分类树形结构（公共接口，小程序等无需管理员登录）
// @access  Public
router.get('/tree/public', async (req, res) => {
  try {
    let categories;

    try {
      // 优先尝试新的 categories 表结构（initDatabase.js）
      const sqlNew = `
        SELECT
          id,
          name,
          parent_id,
          sort,
          status,
          image
        FROM categories
        WHERE status = 1
        ORDER BY sort ASC, id DESC
      `;
      categories = await query(sqlNew);
    } catch (error) {
      if (error.code !== 'ER_BAD_FIELD_ERROR') {
        throw error;
      }

      console.warn('分类树使用小程序数据表结构降级查询:', error.message);

      // 兼容小程序早期 categories 表结构（createXiaochengxuTables.js）
      const sqlOld = `
        SELECT
          category_id AS id,
          category_name AS name,
          parent_id,
          sort_order AS sort,
          status,
          icon_url AS image
        FROM categories
        WHERE status = 1
        ORDER BY sort_order ASC, category_id DESC
      `;
      categories = await query(sqlOld);
    }

    // 统一补全图片为绝对 URL，方便小程序和前端直接使用
    const baseUrl = `${req.protocol}://${req.headers.host}`;
    categories = categories.map((cat) => {
      let image = cat.image;
      if (image && typeof image === 'string' && !image.startsWith('http')) {
        image = `${baseUrl}${image}`;
      }
      return { ...cat, image };
    });

    const buildTree = (parentId = 0) =>
      categories
        .filter((cat) => cat.parent_id === parentId)
        .map((cat) => ({
          ...cat,
          children: buildTree(cat.id),
        }));

    const tree = buildTree(0);
    return Response.success(res, tree);
  } catch (error) {
    console.error('获取公共分类树失败:', error);
    return Response.error(res, '获取分类树失败', 500);
  }
});

// @route   GET /api/categories/:id
// @desc    获取分类详情
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const { id } = req.params;

    // 直接使用小程序表结构：category_id/category_name
    const sql = `
      SELECT
        category_id AS id,
        category_name AS name,
        parent_id,
        sort_order AS sort,
        status,
        icon_url AS icon,
        created_at,
        updated_at
      FROM categories
      WHERE category_id = ?
    `;
    const [category] = await query(sql, [id]);

    if (!category) {
      return Response.error(res, '分类不存在', 404);
    }

    return Response.success(res, category);
  } catch (error) {
    console.error('获取分类详情失败:', error);
    return Response.error(res, '获取分类详情失败', 500);
  }
});

// @route   POST /api/categories
// @desc    创建分类
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const { name, parent_id = 0, sort = 0, status = 1 } = req.body;

    if (!name) {
      return Response.error(res, '请输入分类名称', 400);
    }

    // 先按新版 categories 表结构插入，字段不存在时自动降级到小程序旧表结构
    const level = parent_id && Number(parent_id) !== 0 ? 2 : 1;

    try {
      const sqlNew = `
        INSERT INTO categories (name, parent_id, level, sort, status)
        VALUES (?, ?, ?, ?, ?)
      `;
      const result = await query(sqlNew, [name, parent_id || 0, level, sort || 0, status]);

      try {
        await Logger.operationLog(
          req.admin.id,
          '创建分类',
          'category',
          `分类名称: ${name}`,
          req.ip
        );
      } catch (logError) {
        console.error('记录创建分类操作日志失败:', logError);
      }

      return Response.success(res, { id: result.insertId }, '分类创建成功');
    } catch (error) {
      // 只有在字段不存在（说明当前是小程序旧表结构）时才尝试降级
      if (error.code !== 'ER_BAD_FIELD_ERROR') {
        throw error;
      }

      console.warn('创建分类使用小程序数据表结构降级插入:', error.message);

      const sqlOld = `
        INSERT INTO categories (category_name, parent_id, sort_order, status)
        VALUES (?, ?, ?, ?)
      `;
      const resultOld = await query(sqlOld, [name, parent_id || 0, sort || 0, status]);

      try {
        await Logger.operationLog(
          req.admin.id,
          '创建分类(旧结构)',
          'category',
          `分类名称: ${name}`,
          req.ip
        );
      } catch (logError) {
        console.error('记录创建分类(旧结构)操作日志失败:', logError);
      }

      return Response.success(res, { id: resultOld.insertId }, '分类创建成功');
    }
  } catch (error) {
    console.error('创建分类失败:', error);
    return Response.error(res, '创建分类失败', 500);
  }
});

// @route   PUT /api/categories/:id
// @desc    更新分类
// @access  Private
router.put('/:id', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, parent_id, sort, status } = req.body;

    const updates = [];
    const params = [];

    if (name !== undefined) { updates.push('category_name = ?'); params.push(name); }
    if (parent_id !== undefined) { updates.push('parent_id = ?'); params.push(parent_id || 0); }
    if (sort !== undefined) { updates.push('sort_order = ?'); params.push(sort); }
    if (status !== undefined) { updates.push('status = ?'); params.push(status); }

    if (updates.length === 0) {
      return Response.error(res, '没有要更新的字段', 400);
    }

    params.push(id);
    const sql = `UPDATE categories SET ${updates.join(', ')} WHERE category_id = ?`;
    const result = await query(sql, params);

    if (result.affectedRows === 0) {
      return Response.error(res, '分类不存在', 404);
    }

    try {
      await Logger.operationLog(req.admin.id, '更新分类', 'category', `分类ID: ${id}`, req.ip);
    } catch (logError) {
      console.error('记录更新分类操作日志失败:', logError);
    }

    return Response.success(res, null, '分类更新成功');
  } catch (error) {
    console.error('更新分类失败:', error);
    return Response.error(res, '更新分类失败', 500);
  }
});

// @route   DELETE /api/categories/:id
// @desc    删除分类
// @access  Private
router.delete('/:id', protect, async (req, res) => {
  try {
    const { id } = req.params;

    // 检查是否有子分类
    const [childCount] = await query('SELECT COUNT(*) as count FROM categories WHERE parent_id = ?', [id]);
    if (childCount.count > 0) {
      return Response.error(res, '该分类下有子分类，无法删除', 400);
    }

    // 检查是否有商品
    const [productCount] = await query('SELECT COUNT(*) as count FROM products WHERE category_id = ?', [id]);
    if (productCount.count > 0) {
      return Response.error(res, '该分类下有商品，无法删除', 400);
    }

    const sql = 'DELETE FROM categories WHERE category_id = ?';
    const result = await query(sql, [id]);

    if (result.affectedRows === 0) {
      return Response.error(res, '分类不存在', 404);
    }

    try {
      await Logger.operationLog(req.admin.id, '删除分类', 'category', `分类ID: ${id}`, req.ip);
    } catch (logError) {
      console.error('记录删除分类操作日志失败:', logError);
    }

    return Response.success(res, null, '分类删除成功');
  } catch (error) {
    console.error('删除分类失败:', error);
    return Response.error(res, '删除分类失败', 500);
  }
});

module.exports = router;

