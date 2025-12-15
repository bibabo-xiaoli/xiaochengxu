const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const Response = require('../utils/response');

// 复用 products 路由中的前端适配逻辑（简化版）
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

// 小程序首页活动专区数据（固定三个分区：口碑生活专区 / 服饰专区 / 限时优惠专区）
// 固定依赖 promotions 表中的三类活动：
//  - type = 'life_zone'    -> 口碑生活专区
//  - type = 'fashion_zone' -> 服饰专区
//  - type = 'discount'     -> 限时优惠专区（名称/文案可在后台修改）
router.get('/', async (req, res) => {
  try {
    // 1. 查询开启中的首页活动配置
    const promoSql = `
      SELECT *
      FROM promotions
      WHERE status = 1
        AND type IN ('life_zone', 'fashion_zone', 'discount')
      ORDER BY sort DESC, id DESC
    `;

    let promotions;
    try {
      promotions = await query(promoSql, []);
    } catch (error) {
      console.error('查询促销活动失败:', error);
      return Response.success(res, { lifeSection: null, fashionSection: null });
    }

    if (!promotions || promotions.length === 0) {
      // 固定返回三个分区 key，前端好做兜底
      return Response.success(res, {
        lifeSection: null,
        fashionSection: null,
        discountSection: null,
      });
    }

    promotions.forEach((promo) => {
      if (promo.products) {
        try {
          promo.products = typeof promo.products === 'string'
            ? JSON.parse(promo.products)
            : promo.products;
        } catch (e) {
          promo.products = [];
        }
      } else {
        promo.products = [];
      }
    });

    const lifePromo = promotions.find((p) => p.type === 'life_zone') || null;
    const fashionPromo = promotions.find((p) => p.type === 'fashion_zone') || null;
    const discountPromo = promotions.find((p) => p.type === 'discount') || null;

    // 2. 收集所有涉及到的商品 ID
    const idSet = new Set();
    //   life / fashion / discount  
    [lifePromo, fashionPromo, discountPromo].forEach((promo) => {
      if (promo && Array.isArray(promo.products)) {
        promo.products.forEach((id) => {
          if (id !== null && id !== undefined) {
            idSet.add(Number(id));
          }
        });
      }
    });

    const allIds = Array.from(idSet);
    const productsById = {};

    // 3. 查询商品详情并做前端适配
    if (allIds.length) {
      const placeholders = allIds.map(() => '?').join(',');
      try {
        // 新表结构：products.id
        const sqlNew = `SELECT * FROM products WHERE id IN (${placeholders})`;
        const rowsNew = await query(sqlNew, allIds);
        rowsNew.forEach((row) => {
          const p = normalizeProductForFrontend(row);
          productsById[Number(p.id)] = p;
        });
      } catch (error) {
        if (error.code !== 'ER_BAD_FIELD_ERROR') throw error;
        // 旧表结构：products.product_id
        const sqlOld = `SELECT * FROM products WHERE product_id IN (${placeholders})`;
        const rowsOld = await query(sqlOld, allIds);
        rowsOld.forEach((row) => {
          const p = normalizeProductForFrontend(row);
          productsById[Number(p.id)] = p;
        });
      }
    }

    const buildSection = (promo, defaultTitle, defaultSubtitle, key) => {
      if (!promo) return null;
      const ids = Array.isArray(promo.products) ? promo.products : [];
      const list = ids
        .map((rawId) => productsById[Number(rawId)])
        .filter(Boolean);

      if (!list.length) {
        return {
          key,
          title: promo.name || defaultTitle,
          subtitle: promo.description || defaultSubtitle || '',
          products: [],
          featured: null,
        };
      }

      const featured = list[0];
      return {
        key,
        title: promo.name || defaultTitle,
        subtitle: promo.description || defaultSubtitle || '',
        products: list,
        featured,
      };
    };

    const lifeSection = buildSection(
      lifePromo,
      '口碑生活专区',
      '人气好货限时秒杀',
      'life',
    );

    const fashionSection = buildSection(
      fashionPromo,
      '服饰专区',
      '焕新你的衣橱',
      'fashion',
    );

    const discountSection = buildSection(
      discountPromo,
      '限时优惠专区',
      '限时优惠，先到先得',
      'discount',
    );

    return Response.success(res, { lifeSection, fashionSection, discountSection });
  } catch (error) {
    console.error('获取首页活动专区失败:', error);
    return Response.error(res, '获取首页活动专区失败', 500);
  }
});

module.exports = router;

