const express = require('express');
const crypto = require('crypto');
const https = require('https');
const router = express.Router();

const { query } = require('../config/database');
const Response = require('../utils/response');
const { userProtect } = require('../middleware/auth');

// 订单状态枚举
const DB_STATUS = {
  PENDING: 0,
  PAID: 1,
  SHIPPED: 2,
  COMPLETED: 3,
  CANCELLED: 4
};

// 获取微信支付配置
async function getWeChatPayConfig() {
  const config = {
    appid: process.env.WECHAT_APPID,
    mch_id: process.env.WECHAT_MCH_ID,
    api_key: process.env.WECHAT_PAY_API_KEY,
    notify_url: process.env.WECHAT_PAY_NOTIFY_URL
  };

  // 从环境变量获取
  if (config.appid && config.mch_id && config.api_key) {
    return config;
  }

  // 回退到数据库配置
  try {
    const rows = await query(
      'SELECT config_key, config_value FROM system_config WHERE config_key IN (?, ?, ?, ?)',
      ['wechat_appid', 'wechat_mch_id', 'wechat_pay_api_key', 'wechat_pay_notify_url']
    );
    rows.forEach((row) => {
      if (row.config_key === 'wechat_appid') config.appid = row.config_value;
      if (row.config_key === 'wechat_mch_id') config.mch_id = row.config_value;
      if (row.config_key === 'wechat_pay_api_key') config.api_key = row.config_value;
      if (row.config_key === 'wechat_pay_notify_url') config.notify_url = row.config_value;
    });
  } catch (e) {
    console.error('获取微信支付配置失败:', e);
  }

  return config;
}

// 生成随机字符串
function generateNonceStr(length = 32) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

// 生成签名
function generateSign(params, apiKey) {
  const keys = Object.keys(params).sort();
  let stringA = keys
    .filter(k => params[k] !== '' && params[k] !== undefined && params[k] !== null)
    .map(k => `${k}=${params[k]}`)
    .join('&');
  const stringSignTemp = stringA + '&key=' + apiKey;
  return crypto.createHash('md5').update(stringSignTemp, 'utf8').digest('hex').toUpperCase();
}

// 对象转XML
function objectToXml(obj) {
  let xml = '<xml>';
  for (const key in obj) {
    if (obj.hasOwnProperty(key)) {
      xml += `<${key}><![CDATA[${obj[key]}]]></${key}>`;
    }
  }
  xml += '</xml>';
  return xml;
}

// XML转对象
function xmlToObject(xml) {
  const result = {};
  const regex = /<(\w+)><!\[CDATA\[(.*?)\]\]><\/\1>|<(\w+)>(.*?)<\/\3>/g;
  let match;
  while ((match = regex.exec(xml)) !== null) {
    const key = match[1] || match[3];
    const value = match[2] || match[4];
    result[key] = value;
  }
  return result;
}

// 调用微信统一下单接口
function unifiedOrder(params) {
  return new Promise((resolve, reject) => {
    const xml = objectToXml(params);
    const options = {
      hostname: 'api.mch.weixin.qq.com',
      path: '/pay/unifiedorder',
      method: 'POST',
      headers: {
        'Content-Type': 'application/xml',
        'Content-Length': Buffer.byteLength(xml)
      }
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          const result = xmlToObject(data);
          resolve(result);
        } catch (err) {
          reject(err);
        }
      });
    });

    req.on('error', reject);
    req.write(xml);
    req.end();
  });
}

// @route   POST /api/payment/create
// @desc    创建微信支付订单，返回支付参数
// @access  Private (用户登录)
router.post('/create', userProtect, async (req, res) => {
  try {
    const { orderId } = req.body;
    const userId = req.user.id;

    if (!orderId) {
      return Response.error(res, '缺少订单ID', 400);
    }

    // 查询订单
    const [order] = await query(
      'SELECT order_id, order_no, user_id, pay_amount, status FROM orders WHERE order_id = ?',
      [orderId]
    );

    if (!order) {
      return Response.error(res, '订单不存在', 404);
    }
    if (order.user_id !== userId) {
      return Response.error(res, '无权操作此订单', 403);
    }
    if (order.status !== DB_STATUS.PENDING) {
      return Response.error(res, '订单状态不允许支付', 400);
    }

    const config = await getWeChatPayConfig();
    if (!config.appid || !config.mch_id || !config.api_key) {
      return Response.error(res, '微信支付未配置，请联系管理员', 500);
    }

    const openid = req.user.openid;
    if (!openid) {
      return Response.error(res, '用户openid缺失，请重新登录', 400);
    }

    // 金额转为分
    const totalFee = Math.round(order.pay_amount * 100);
    const nonceStr = generateNonceStr();
    const timestamp = Math.floor(Date.now() / 1000).toString();

    // 构建统一下单参数
    const unifiedOrderParams = {
      appid: config.appid,
      mch_id: config.mch_id,
      nonce_str: nonceStr,
      body: '商品订单-' + order.order_no,
      out_trade_no: order.order_no,
      total_fee: totalFee,
      spbill_create_ip: req.ip || '127.0.0.1',
      notify_url: config.notify_url || 'https://yourdomain.com/api/payment/notify',
      trade_type: 'JSAPI',
      openid: openid
    };
    unifiedOrderParams.sign = generateSign(unifiedOrderParams, config.api_key);

    // 调用微信统一下单
    const wxResult = await unifiedOrder(unifiedOrderParams);

    if (wxResult.return_code !== 'SUCCESS') {
      console.error('微信统一下单失败:', wxResult);
      return Response.error(res, wxResult.return_msg || '微信支付下单失败', 500);
    }
    if (wxResult.result_code !== 'SUCCESS') {
      console.error('微信统一下单业务失败:', wxResult);
      return Response.error(res, wxResult.err_code_des || '微信支付下单失败', 500);
    }

    // 生成小程序调起支付的参数
    const prepay_id = wxResult.prepay_id;
    const payParams = {
      appId: config.appid,
      timeStamp: timestamp,
      nonceStr: nonceStr,
      package: 'prepay_id=' + prepay_id,
      signType: 'MD5'
    };
    payParams.paySign = generateSign(payParams, config.api_key);

    return Response.success(res, {
      timeStamp: payParams.timeStamp,
      nonceStr: payParams.nonceStr,
      package: payParams.package,
      signType: payParams.signType,
      paySign: payParams.paySign
    }, '支付参数获取成功');

  } catch (error) {
    console.error('创建支付订单失败:', error);
    return Response.error(res, '创建支付订单失败', 500);
  }
});

// @route   POST /api/payment/notify
// @desc    微信支付回调通知
// @access  Public
router.post('/notify', async (req, res) => {
  try {
    let xmlData = '';
    req.on('data', (chunk) => { xmlData += chunk; });
    req.on('end', async () => {
      const data = xmlToObject(xmlData);

      if (data.return_code !== 'SUCCESS') {
        res.set('Content-Type', 'application/xml');
        res.send('<xml><return_code><![CDATA[FAIL]]></return_code><return_msg><![CDATA[参数格式校验错误]]></return_msg></xml>');
        return;
      }

      const config = await getWeChatPayConfig();

      // 验证签名
      const sign = data.sign;
      delete data.sign;
      const calculatedSign = generateSign(data, config.api_key);
      if (sign !== calculatedSign) {
        console.error('微信支付回调签名验证失败');
        res.set('Content-Type', 'application/xml');
        res.send('<xml><return_code><![CDATA[FAIL]]></return_code><return_msg><![CDATA[签名验证失败]]></return_msg></xml>');
        return;
      }

      if (data.result_code === 'SUCCESS') {
        const orderNo = data.out_trade_no;
        const transactionId = data.transaction_id;

        // 更新订单状态为已支付
        await query(
          'UPDATE orders SET status = ?, payment_time = NOW(), transaction_id = ? WHERE order_no = ? AND status = ?',
          [DB_STATUS.PAID, transactionId, orderNo, DB_STATUS.PENDING]
        );

        console.log('订单支付成功:', orderNo);
      }

      res.set('Content-Type', 'application/xml');
      res.send('<xml><return_code><![CDATA[SUCCESS]]></return_code><return_msg><![CDATA[OK]]></return_msg></xml>');
    });
  } catch (error) {
    console.error('支付回调处理失败:', error);
    res.set('Content-Type', 'application/xml');
    res.send('<xml><return_code><![CDATA[FAIL]]></return_code><return_msg><![CDATA[服务器错误]]></return_msg></xml>');
  }
});

// @route   POST /api/payment/mock/:orderId
// @desc    模拟支付（仅开发测试使用）
// @access  Private (用户登录)
router.post('/mock/:orderId', userProtect, async (req, res) => {
  try {
    const { orderId } = req.params;
    const userId = req.user.id;

    // 检查是否允许模拟支付（可以通过环境变量控制）
    const allowMock = process.env.ALLOW_MOCK_PAYMENT !== 'false';
    if (!allowMock) {
      return Response.error(res, '模拟支付未启用', 403);
    }

    const [order] = await query(
      'SELECT order_id, order_no, user_id, status FROM orders WHERE order_id = ?',
      [orderId]
    );

    if (!order) {
      return Response.error(res, '订单不存在', 404);
    }
    if (order.user_id !== userId) {
      return Response.error(res, '无权操作此订单', 403);
    }
    if (order.status !== DB_STATUS.PENDING) {
      return Response.error(res, '订单状态不允许支付', 400);
    }

    // 更新订单状态为已支付
    await query(
      'UPDATE orders SET status = ?, payment_time = NOW(), transaction_id = ? WHERE order_id = ?',
      [DB_STATUS.PAID, 'MOCK_' + Date.now(), orderId]
    );

    return Response.success(res, { success: true }, '模拟支付成功');
  } catch (error) {
    console.error('模拟支付失败:', error);
    return Response.error(res, '模拟支付失败', 500);
  }
});

// @route   GET /api/payment/status/:orderId
// @desc    查询订单支付状态
// @access  Private
router.get('/status/:orderId', userProtect, async (req, res) => {
  try {
    const { orderId } = req.params;
    const userId = req.user.id;

    const [order] = await query(
      'SELECT order_id, order_no, status, payment_time FROM orders WHERE order_id = ? AND user_id = ?',
      [orderId, userId]
    );

    if (!order) {
      return Response.error(res, '订单不存在', 404);
    }

    const statusMap = { 0: 'pending', 1: 'paid', 2: 'shipped', 3: 'completed', 4: 'cancelled' };
    return Response.success(res, {
      orderId: order.order_id,
      orderNo: order.order_no,
      status: statusMap[order.status] || 'pending',
      isPaid: order.status >= DB_STATUS.PAID,
      paymentTime: order.payment_time
    });
  } catch (error) {
    console.error('查询支付状态失败:', error);
    return Response.error(res, '查询支付状态失败', 500);
  }
});

module.exports = router;

