const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const Response = require('../utils/response');
const Logger = require('../utils/logger');
const { protect } = require('../middleware/auth');

// 将老的小程序 products 表结构适配成前端商品列表需要的字段结构
function normalizeProductForFrontend(product) {
  const p = { ...product };

  // ID / 名称：老表是 product_id / product_name
  if (!p.id && p.product_id !== undefined) {
    p.id = p.product_id;
  }
  if (!p.name && p.product_name) {
    p.name = p.product_name;
  }

  // 图片字段：主图 + 子图数组
  if (!p.images) {
    const images = [];
    if (p.main_image) {
      images.push(p.main_image);
    }
    if (p.sub_images) {
      try {
        const subs = typeof p.sub_images === 'string'
          ? JSON.parse(p.sub_images)
          : p.sub_images;
        if (Array.isArray(subs)) {
          images.push(...subs);
        }
      } catch (e) {
        // 忽略解析错误，至少返回主图
      }
    }
    p.images = images;
  } else if (typeof p.images === 'string') {
    try {
      p.images = JSON.parse(p.images);
    } catch (e) {
      p.images = [p.images];
    }
  }

  // 状态：老库 status 0/1 => off_sale / on_sale
  if (p.status === 0 || p.status === '0') {
    p.status = 'off_sale';
  } else if (p.status === 1 || p.status === '1') {
    p.status = 'on_sale';
  }

  // 兼容推荐字段 / 排序字段
  if (p.is_recommended === undefined && p.is_recommend !== undefined) {
    p.is_recommended = p.is_recommend;
  }
  if (p.sort === undefined) {
    p.sort = 0;
  }

  return p;
}

// @route   GET /api/products
// @desc    获取商品列表（分页、搜索、筛选）
// @access  Public（对小程序前台开放浏览，不需要登录）
router.get('/', async (req, res) => {
  const {
    page = 1,
    limit = 10,
    keyword,
    category_id,
    status,
    is_recommended,
    is_hot,
    is_new
  } = req.query;
  const offset = (page - 1) * limit;

  let whereClauses = [];
  let params = [];

  if (keyword) {
    whereClauses.push('(p.name LIKE ? OR p.description LIKE ?)');
    const searchTerm = `%${keyword}%`;
    params.push(searchTerm, searchTerm);
  }

  if (category_id) {
    whereClauses.push('p.category_id = ?');
    params.push(category_id);
  }

	  if (status) {
	    // Support both new (string) and old (tinyint) status storage:
	    // - New table: status is 'on_sale' / 'off_sale' / 'sold_out'
	    // - Old table: status is 1 (on_sale) or 0 (others)
	    if (status === 'on_sale') {
	      whereClauses.push('(p.status = ? OR p.status = 1 OR p.status = "1")');
	      params.push(status);
	    } else if (status === 'off_sale' || status === 'sold_out') {
	      whereClauses.push('(p.status = ? OR p.status = 0 OR p.status = "0")');
	      params.push(status);
	    } else {
	      whereClauses.push('p.status = ?');
	      params.push(status);
	    }
	  }

  if (is_recommended !== undefined) {
    whereClauses.push('p.is_recommended = ?');
    params.push(is_recommended);
  }

  if (is_hot !== undefined) {
    whereClauses.push('p.is_hot = ?');
    params.push(is_hot);
  }

  if (is_new !== undefined) {
    whereClauses.push('p.is_new = ?');
    params.push(is_new);
  }

  const whereSQL = whereClauses.length > 0 ? 'WHERE ' + whereClauses.join(' AND ') : '';

  try {
    // 查询总数
    const countSQL = `SELECT COUNT(*) as total FROM products p ${whereSQL}`;
    const [countResult] = await query(countSQL, params);
    const total = countResult.total;

    // 简化：只从 products 表查询，不再关联分类表，避免旧库缺少 c.name/c.id 报错
    const sql = `
      SELECT p.*
      FROM products p
      ${whereSQL}
      ORDER BY p.created_at DESC
      LIMIT ? OFFSET ?
    `;
    const products = await query(sql, [...params, parseInt(limit), offset]);

    // 解析 JSON 字段（兼容 JSON 类型或字符串类型）
    products.forEach(product => {
      if (product.images && typeof product.images === 'string') {
        product.images = JSON.parse(product.images);
      }
      if (product.specs && typeof product.specs === 'string') {
        product.specs = JSON.parse(product.specs);
      }
      if (product.skus && typeof product.skus === 'string') {
        product.skus = JSON.parse(product.skus);
      }
    });

    // 将可能是老表结构的记录统一适配成前端需要的结构
    const normalized = products.map(normalizeProductForFrontend);

    return Response.paginate(res, normalized, page, limit, total);
  } catch (error) {
    console.error('获取商品列表失败:', error);

    // 兼容老版小程序数据库结构（products: product_id / product_name / main_image / sub_images 等）
    if (error.code === 'ER_BAD_FIELD_ERROR') {
      try {
        // 老库先不做筛选，保证至少能正常返回列表
        const countSQL = 'SELECT COUNT(*) as total FROM products';
        const [countResult] = await query(countSQL, []);
        const total = countResult.total;

        const sql = `
          SELECT p.*
          FROM products p
          ORDER BY p.created_at DESC
          LIMIT ? OFFSET ?
        `;
        const products = await query(sql, [parseInt(limit), offset]);

        // 将老库字段适配成新的返回结构，避免前端报错
        const normalized = products.map(normalizeProductForFrontend);

        return Response.paginate(res, normalized, page, limit, total);
      } catch (fallbackError) {
        console.error('获取商品列表失败（降级查询失败）:', fallbackError);
      }
    }

    return Response.error(res, '获取商品列表失败', 500);
  }
});

// @route   GET /api/products/:id
// @desc    获取商品详情（兼容新表结构和小程序旧表结构）
// @access  Public（对小程序前台开放浏览，不需要登录）
router.get('/:id', async (req, res) => {
  const { id } = req.params;

  // 先尝试按新表结构查询（products 表有 id 字段）
  try {
    const sqlNew = `
      SELECT *
      FROM products
      WHERE id = ?
    `;
    const [product] = await query(sqlNew, [id]);

    if (!product) {
      return Response.error(res, '商品不存在', 404);
    }

    // 解析 JSON 字段（兼容 JSON 类型或字符串类型）
    if (product.images && typeof product.images === 'string') {
      try {
        product.images = JSON.parse(product.images);
      } catch (e) {
        console.warn('解析商品图片 JSON 失败:', e.message);
      }
    }
    if (product.specs && typeof product.specs === 'string') {
      try {
        product.specs = JSON.parse(product.specs);
      } catch (e) {
        console.warn('解析商品规格 JSON 失败:', e.message);
      }
    }
    if (product.skus && typeof product.skus === 'string') {
      try {
        product.skus = JSON.parse(product.skus);
      } catch (e) {
        console.warn('解析商品SKU JSON 失败:', e.message);
      }
    }

    return Response.success(res, product);
  } catch (error) {
    console.error('获取商品详情失败(新结构):', error);

    // 如果不是字段不存在的错误，直接返回
    if (error.code !== 'ER_BAD_FIELD_ERROR') {
      return Response.error(res, '获取商品详情失败', 500);
    }
  }

  // 走到这里，说明新结构查询失败了，尝试兼容小程序旧表结构
  try {
    const sqlOld = `
      SELECT *
      FROM products
      WHERE product_id = ?
    `;
    const [product] = await query(sqlOld, [id]);

    if (!product) {
      return Response.error(res, '商品不存在', 404);
    }

    const p = { ...product };

    // ID / 名称
    if (!p.id && p.product_id !== undefined) {
      p.id = p.product_id;
    }
    if (!p.name && p.product_name) {
      p.name = p.product_name;
    }

    // 图片字段：主图 + 子图数组
    if (!p.images) {
      const images = [];
      if (p.main_image) {
        images.push(p.main_image);
      }
      if (p.sub_images) {
        try {
          const subs = typeof p.sub_images === 'string'
            ? JSON.parse(p.sub_images)
            : p.sub_images;
          if (Array.isArray(subs)) {
            images.push(...subs);
          }
        } catch (e) {
          // 忽略解析错误，至少返回主图
        }
      }
      p.images = images;
    } else if (typeof p.images === 'string') {
      try {
        p.images = JSON.parse(p.images);
      } catch (e) {
        p.images = [p.images];
      }
    }

    // 状态：老库 status 0/1 => off_sale / on_sale
    if (p.status === 0 || p.status === '0') {
      p.status = 'off_sale';
    } else if (p.status === 1 || p.status === '1') {
      p.status = 'on_sale';
    }

    // 兼容常用字段
    if (p.is_recommended === undefined && p.is_recommend !== undefined) {
      p.is_recommended = p.is_recommend;
    }
    if (p.sort === undefined) {
      p.sort = 0;
    }

    return Response.success(res, p);
  } catch (error) {
    console.error('获取商品详情失败（旧结构降级失败）:', error);
    return Response.error(res, '获取商品详情失败', 500);
  }
});

// @route   POST /api/products
// @desc    创建商品
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const {
      name,
      description,
      category_id,
      images = [],
      price,
      original_price = 0,
      cost_price = 0,
      stock = 0,
      unit = '件',
      specs = [],
      skus = [],
      status = 'on_sale',
      is_recommended = 0,
      is_hot = 0,
      is_new = 0,
      sort = 0,
    } = req.body;

    if (!name || !category_id || !price) {
      return Response.error(res, '请填写商品名称、分类和价格', 400);
    }

    // 优先按新表结构插入，字段不存在时自动降级到小程序旧表结构
    try {
      const sql = `
        INSERT INTO products (
          name, description, category_id, images, price, original_price, cost_price,
          stock, unit, specs, skus, status, is_recommended, is_hot, is_new, sort
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;

      const result = await query(sql, [
        name,
        description,
        category_id,
        JSON.stringify(images),
        price,
        original_price,
        cost_price,
        stock,
        unit,
        JSON.stringify(specs),
        JSON.stringify(skus),
        status,
        is_recommended,
        is_hot,
        is_new,
        sort,
      ]);

      try {
        await Logger.operationLog(
          req.admin.id,
          '创建商品',
          'product',
          `商品名称: ${name}`,
          req.ip,
        );
      } catch (logError) {
        console.error('记录创建商品操作日志失败:', logError);
      }

      return Response.success(res, { id: result.insertId }, '商品创建成功');
    } catch (error) {
      // 只有在字段不存在（说明当前是小程序旧表结构）时才尝试降级
      if (error.code !== 'ER_BAD_FIELD_ERROR') {
        throw error;
      }

      console.warn('商品创建使用小程序数据表结构降级插入:', error.message);

      // 旧结构字段映射：
      // - name           -> product_name
      // - category_id    -> category_id
      // - images[0]      -> main_image
      // - images[1..n]   -> sub_images(JSON)
      // - status         -> status(TINYINT，1=on_sale，其它=0)
      // - is_recommended -> is_recommend
      const mainImage = Array.isArray(images) && images.length > 0 ? images[0] : '';
      const subImagesArr = Array.isArray(images) && images.length > 1 ? images.slice(1) : [];
      const subImagesJson = JSON.stringify(subImagesArr);

      let tinyStatus = 0;
      if (status === 'on_sale') tinyStatus = 1;
      else if (status === 'sold_out') tinyStatus = 0;
      else if (status === 'off_sale') tinyStatus = 0;

      const oldSql = `
        INSERT INTO products (
          product_name, category_id, main_image, sub_images, price, original_price,
          stock, is_recommend, status, description
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;

      const oldResult = await query(oldSql, [
        name,
        category_id,
        mainImage,
        subImagesJson,
        price,
        original_price || 0,
        stock || 0,
        is_recommended || 0,
        tinyStatus,
        description || '',
      ]);

      try {
        await Logger.operationLog(
          req.admin.id,
          '创建商品(旧结构)',
          'product',
          `商品名称: ${name}`,
          req.ip,
        );
      } catch (logError) {
        console.error('记录创建商品(旧结构)操作日志失败:', logError);
      }

      return Response.success(res, { id: oldResult.insertId }, '商品创建成功');
    }
  } catch (error) {
    console.error('创建商品失败:', error);
    return Response.error(res, '创建商品失败', 500);
  }
});

// @route   PUT /api/products/:id
// @desc    更新商品（兼容新表结构和小程序旧表结构）
// @access  Private
router.put('/:id', protect, async (req, res) => {
  try {
    const { id } = req.params;

    // 先按新表结构尝试更新（使用 id 主键）
    const updates = [];
    const params = [];

    const fields = [
      'name', 'description', 'category_id', 'price', 'original_price', 'cost_price',
      'stock', 'unit', 'status', 'is_recommended', 'is_hot', 'is_new', 'sort'
    ];

    fields.forEach(field => {
      if (req.body[field] !== undefined) {
        updates.push(`${field} = ?`);
        params.push(req.body[field]);
      }
    });

    // 处理 JSON 字段
    if (req.body.images !== undefined) {
      updates.push('images = ?');
      params.push(JSON.stringify(req.body.images));
    }
    if (req.body.specs !== undefined) {
      updates.push('specs = ?');
      params.push(JSON.stringify(req.body.specs));
    }
    if (req.body.skus !== undefined) {
      updates.push('skus = ?');
      params.push(JSON.stringify(req.body.skus));
    }

    if (updates.length === 0) {
      return Response.error(res, '没有要更新的字段', 400);
    }

    params.push(id);
    const sqlNew = `UPDATE products SET ${updates.join(', ')} WHERE id = ?`;

    try {
      const result = await query(sqlNew, params);

      if (result.affectedRows === 0) {
        return Response.error(res, '商品不存在', 404);
      }

      await Logger.operationLog(
        req.admin.id,
        '更新商品',
        'product',
        `商品ID: ${id}`,
        req.ip,
      );

      return Response.success(res, null, '商品更新成功');
    } catch (error) {
      console.error('更新商品失败(新结构):', error);

      // 如果不是字段不存在的错误，直接抛出
      if (error.code !== 'ER_BAD_FIELD_ERROR') {
        throw error;
      }

      console.warn('商品更新使用小程序数据表结构降级更新:', error.message);
    }

    // 走到这里说明新结构更新失败，尝试按旧表结构（product_id 等字段）更新
    const body = req.body || {};
    const oldUpdates = [];
    const oldParams = [];

    // 名称
    if (body.name !== undefined) {
      oldUpdates.push('product_name = ?');
      oldParams.push(body.name);
    }

    // 分类
    if (body.category_id !== undefined) {
      oldUpdates.push('category_id = ?');
      oldParams.push(body.category_id);
    }

    // 图片：images 数组 => main_image + sub_images(JSON)
    if (body.images !== undefined) {
      const imagesArr = Array.isArray(body.images)
        ? body.images
        : body.images
        ? [body.images]
        : [];

      const mainImage = imagesArr[0] || '';
      const subImagesArr = imagesArr.length > 1 ? imagesArr.slice(1) : [];

      oldUpdates.push('main_image = ?');
      oldParams.push(mainImage);
      oldUpdates.push('sub_images = ?');
      oldParams.push(JSON.stringify(subImagesArr));
    }

    // 价格 / 库存
    if (body.price !== undefined) {
      oldUpdates.push('price = ?');
      oldParams.push(body.price);
    }
    if (body.original_price !== undefined) {
      oldUpdates.push('original_price = ?');
      oldParams.push(body.original_price);
    }
    if (body.stock !== undefined) {
      oldUpdates.push('stock = ?');
      oldParams.push(body.stock);
    }

    // 推荐标记
    if (body.is_recommended !== undefined) {
      oldUpdates.push('is_recommend = ?');
      oldParams.push(body.is_recommended);
    }

    // 状态：字符串 => 老库的 0/1
    if (body.status !== undefined) {
      let tinyStatus = 0;
      if (body.status === 'on_sale') tinyStatus = 1;
      else if (body.status === 'off_sale') tinyStatus = 0;
      else if (body.status === 'sold_out') tinyStatus = 0;

      oldUpdates.push('status = ?');
      oldParams.push(tinyStatus);
    }

    // 描述
    if (body.description !== undefined) {
      oldUpdates.push('description = ?');
      oldParams.push(body.description);
    }

    if (oldUpdates.length === 0) {
      return Response.error(res, '没有要更新的字段', 400);
    }

    oldParams.push(id);
    const sqlOld = `UPDATE products SET ${oldUpdates.join(', ')} WHERE product_id = ?`;
    const oldResult = await query(sqlOld, oldParams);

    if (oldResult.affectedRows === 0) {
      return Response.error(res, '商品不存在', 404);
    }

    try {
      await Logger.operationLog(
        req.admin.id,
        '更新商品(旧结构)',
        'product',
        `商品ID: ${id}`,
        req.ip,
      );
    } catch (logError) {
      console.error('记录更新商品(旧结构)操作日志失败:', logError);
    }

    return Response.success(res, null, '商品更新成功');
  } catch (error) {
    console.error('更新商品失败:', error);
    return Response.error(res, '更新商品失败', 500);
  }
});

// @route   DELETE /api/products/:id
// @desc    删除商品（兼容新表结构和小程序旧表结构）
// @access  Private
router.delete('/:id', protect, async (req, res) => {
	  const { id } = req.params;

	  // 先按新表结构尝试删除（使用 id 主键）
	  try {
	    const sql = 'DELETE FROM products WHERE id = ?';
	    const result = await query(sql, [id]);

	    if (result.affectedRows === 0) {
	      return Response.error(res, '商品不存在', 404);
	    }

	    try {
	      await Logger.operationLog(
	        req.admin.id,
	        '删除商品',
	        'product',
	        `商品ID: ${id}`,
	        req.ip,
	      );
	    } catch (logError) {
	      console.error('记录删除商品操作日志失败:', logError);
	    }

	    return Response.success(res, null, '商品删除成功');
	  } catch (error) {
	    console.error('删除商品失败(新结构):', error);

	    // 如果不是字段不存在的错误，直接返回
	    if (error.code !== 'ER_BAD_FIELD_ERROR') {
	      return Response.error(res, '删除商品失败', 500);
	    }

	    console.warn('删除商品使用小程序数据表结构降级删除:', error.message);
	  }

	  // 走到这里说明新结构删除失败，尝试按旧表结构（product_id）删除
	  try {
	    const oldSql = 'DELETE FROM products WHERE product_id = ?';
	    const oldResult = await query(oldSql, [id]);

	    if (oldResult.affectedRows === 0) {
	      return Response.error(res, '商品不存在', 404);
	    }

	    try {
	      await Logger.operationLog(
	        req.admin.id,
	        '删除商品(旧结构)',
	        'product',
	        `商品ID: ${id}`,
	        req.ip,
	      );
	    } catch (logError) {
	      console.error('记录删除商品(旧结构)操作日志失败:', logError);
	    }

	    return Response.success(res, null, '商品删除成功');
	  } catch (error) {
	    console.error('删除商品失败（旧结构降级失败）:', error);
	    return Response.error(res, '删除商品失败', 500);
	  }
	});

// @route   PUT /api/products/:id/status
// @desc    更新商品状态
// @access  Private
router.put('/:id/status', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status) {
      return Response.error(res, '请提供商品状态', 400);
    }

    const sql = 'UPDATE products SET status = ? WHERE id = ?';
    const result = await query(sql, [status, id]);

    if (result.affectedRows === 0) {
      return Response.error(res, '商品不存在', 404);
    }

    await Logger.operationLog(req.admin.id, '更新商品状态', 'product', `商品ID: ${id}, 状态: ${status}`, req.ip);

    Response.success(res, null, '商品状态更新成功');
  } catch (error) {
    console.error('更新商品状态失败:', error);
    Response.error(res, '更新商品状态失败', 500);
  }
});

// @route   PUT /api/products/:id/stock
// @desc    更新商品库存
// @access  Private
router.put('/:id/stock', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const { stock } = req.body;

    if (stock === undefined) {
      return Response.error(res, '请提供库存数量', 400);
    }

    const sql = 'UPDATE products SET stock = ? WHERE id = ?';
    const result = await query(sql, [stock, id]);

    if (result.affectedRows === 0) {
      return Response.error(res, '商品不存在', 404);
    }

    await Logger.operationLog(req.admin.id, '更新商品库存', 'product', `商品ID: ${id}, 库存: ${stock}`, req.ip);

    Response.success(res, null, '商品库存更新成功');
  } catch (error) {
    console.error('更新商品库存失败:', error);
    Response.error(res, '更新商品库存失败', 500);
  }
});

module.exports = router;

