const express = require('express');
const router = express.Router();

const { query } = require('../config/database');
const Response = require('../utils/response');
const { userProtect } = require('../middleware/auth');

// 将数据库行映射为前端友好的地址结构
function normalizeAddress(row) {
  if (!row) return null;
  const fullAddress = [row.province, row.city, row.district, row.detail_address]
    .filter(Boolean)
    .join('');
  return {
    id: row.address_id,
    userId: row.user_id,
    receiverName: row.receiver_name,
    receiverPhone: row.receiver_phone,
    province: row.province,
    city: row.city,
    district: row.district,
    detailAddress: row.detail_address,
    fullAddress,
    isDefault: row.is_default === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

// 获取当前登录用户的收货地址列表
router.get('/', userProtect, async (req, res) => {
  try {
    const userId = req.user.id;
    const sql = `
      SELECT
        address_id,
        user_id,
        receiver_name,
        receiver_phone,
        province,
        city,
        district,
        detail_address,
        is_default,
        created_at,
        updated_at
      FROM addresses
      WHERE user_id = ?
      ORDER BY is_default DESC, created_at DESC
    `;
    const rows = await query(sql, [userId]);
    const list = (rows || []).map(normalizeAddress);
    return Response.success(res, list, '获取地址列表成功');
  } catch (error) {
    console.error('获取地址列表失败:', error);
    return Response.error(res, '获取地址列表失败', 500);
  }
});

// 新增收货地址
router.post('/', userProtect, async (req, res) => {
  try {
    const userId = req.user.id;
    const body = req.body || {};
    const receiverName = body.receiverName || body.receiver_name;
    const receiverPhone = body.receiverPhone || body.receiver_phone;
    const province = body.province;
    const city = body.city;
    const district = body.district;
    const detailAddress = body.detailAddress || body.detail_address;
    const isDefault = body.isDefault || body.is_default ? 1 : 0;

    if (!receiverName || !receiverPhone || !province || !city || !district || !detailAddress) {
      return Response.error(res, '请完善收货人和地址信息', 400);
    }

    if (isDefault === 1) {
      await query('UPDATE addresses SET is_default = 0 WHERE user_id = ?', [userId]);
    }

    const insertSql = `
      INSERT INTO addresses (
        user_id,
        receiver_name,
        receiver_phone,
        province,
        city,
        district,
        detail_address,
        is_default
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const result = await query(insertSql, [
      userId,
      receiverName,
      receiverPhone,
      province,
      city,
      district,
      detailAddress,
      isDefault
    ]);

    const selectSql = `
      SELECT
        address_id,
        user_id,
        receiver_name,
        receiver_phone,
        province,
        city,
        district,
        detail_address,
        is_default,
        created_at,
        updated_at
      FROM addresses
      WHERE address_id = ?
    `;
    const rows = await query(selectSql, [result.insertId]);
    const address = rows && rows[0] ? normalizeAddress(rows[0]) : null;

    return Response.success(res, address, '创建地址成功');
  } catch (error) {
    console.error('创建地址失败:', error);
    return Response.error(res, '创建地址失败', 500);
  }
});

// 更新收货地址
router.put('/:id', userProtect, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const userId = req.user.id;
    if (!id) {
      return Response.error(res, '缺少地址ID', 400);
    }

    const existRows = await query(
      'SELECT address_id, user_id FROM addresses WHERE address_id = ? AND user_id = ?',
      [id, userId]
    );
    if (!existRows || existRows.length === 0) {
      return Response.error(res, '地址不存在', 404);
    }

    const body = req.body || {};
    const receiverName = body.receiverName || body.receiver_name;
    const receiverPhone = body.receiverPhone || body.receiver_phone;
    const province = body.province;
    const city = body.city;
    const district = body.district;
    const detailAddress = body.detailAddress || body.detail_address;
    const isDefault = body.isDefault || body.is_default ? 1 : 0;

    if (!receiverName || !receiverPhone || !province || !city || !district || !detailAddress) {
      return Response.error(res, '请完善收货人和地址信息', 400);
    }

    if (isDefault === 1) {
      await query('UPDATE addresses SET is_default = 0 WHERE user_id = ?', [userId]);
    }

    const updateSql = `
      UPDATE addresses
      SET receiver_name = ?,
          receiver_phone = ?,
          province = ?,
          city = ?,
          district = ?,
          detail_address = ?,
          is_default = ?
      WHERE address_id = ? AND user_id = ?
    `;

    await query(updateSql, [
      receiverName,
      receiverPhone,
      province,
      city,
      district,
      detailAddress,
      isDefault,
      id,
      userId
    ]);

    const rows = await query(
      'SELECT address_id, user_id, receiver_name, receiver_phone, province, city, district, detail_address, is_default, created_at, updated_at FROM addresses WHERE address_id = ?',
      [id]
    );
    const address = rows && rows[0] ? normalizeAddress(rows[0]) : null;

    return Response.success(res, address, '更新地址成功');
  } catch (error) {
    console.error('更新地址失败:', error);
    return Response.error(res, '更新地址失败', 500);
  }
});

// 删除收货地址
router.delete('/:id', userProtect, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const userId = req.user.id;
    if (!id) {
      return Response.error(res, '缺少地址ID', 400);
    }

    const result = await query('DELETE FROM addresses WHERE address_id = ? AND user_id = ?', [
      id,
      userId
    ]);

    if (!result || result.affectedRows === 0) {
      return Response.error(res, '地址不存在', 404);
    }

    return Response.success(res, null, '删除地址成功');
  } catch (error) {
    console.error('删除地址失败:', error);
    return Response.error(res, '删除地址失败', 500);
  }
});

module.exports = router;

