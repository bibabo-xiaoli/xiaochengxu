const api = require('../../utils/api.js');

// 从 API 模块获取后台基础地址，用于拼接图片完整 URL（如 /uploads/xxx -> http://IP:8888/uploads/xxx）
const API_BASE_URL = api.API_BASE_URL || '';

// 计算静态资源基础地址（去掉 API_BASE_URL 末尾的 /api）
let STATIC_BASE_URL = '';
if (API_BASE_URL) {
  STATIC_BASE_URL =
    API_BASE_URL.slice(-4) === '/api' ? API_BASE_URL.slice(0, -4) : API_BASE_URL;
}

// 统一处理图片地址：
// 1. 后台可能返回相对路径 /uploads/xxx.jpg
// 2. 也可能返回 http://localhost:8888/uploads/xxx.jpg 或 http://127.0.0.1:8888
// 3. 最终都转换为当前配置的局域网地址（STATIC_BASE_URL）开头，保证和管理后台中看到的图片一致
function resolveImageUrl(img) {
  if (!img) return '';

  // 兼容老数据中的 localhost / 127.0.0.1
  if (
    img.indexOf('http://localhost:8888') === 0 ||
    img.indexOf('http://127.0.0.1:8888') === 0
  ) {
    let suffix = img.replace('http://localhost:8888', '');
    suffix = suffix.replace('http://127.0.0.1:8888', '');
    if (!STATIC_BASE_URL) return img; // 没有配置时原样返回
    return STATIC_BASE_URL + suffix;
  }

  // 已经是 http(s) 开头，且不是 localhost 的情况，直接使用
  if (img.indexOf('http') === 0) return img;

  // 纯相对路径，补上当前服务地址前缀
  if (!STATIC_BASE_URL) return img;
  return STATIC_BASE_URL + img;
}

// order-confirm.js

Page({
  data: {
    statusBarHeight: 20,
    productId: null,
    product: null,
    items: [],
    quantity: 1,
    totalAmount: '0.00',
    remark: '',
    shippingName: '',
    shippingPhone: '',
    shippingDetail: '',
    addressId: null,
    isSubmitting: false,
    fromCart: false
  },

  onLoad(options) {
    try {
      const info = wx.getSystemInfoSync();
      this.setData({ statusBarHeight: info.statusBarHeight || 20 });
    } catch (e) {}

    const fromCart = options && options.from === 'cart';
    this.setData({ fromCart: !!fromCart });

    if (fromCart) {
      this.loadItemsFromCart();
      this.loadDefaultAddress();
      return;
    }

    const id = options && (options.productId || options.id);
    if (!id && id !== 0) {
      try {
        wx.showToast({ title: '商品ID缺失', icon: 'none' });
      } catch (e) {}
      return;
    }

    this.setData({ productId: id });
    this.loadProduct(id);
    this.loadDefaultAddress();
  },

  onShow() {
    this.applySelectedAddressFromStorage();
  },

  // 从购物车中读取待结算商品
  loadItemsFromCart() {
    let items = [];
    try {
      if (wx.getStorageSync) {
        items = wx.getStorageSync('pending_order_items');
      }
    } catch (e) {}

    if (!Array.isArray(items) || !items.length) {
      try {
        wx.showToast({ title: '购物车数据已失效，请重新选择商品', icon: 'none' });
      } catch (e) {}
      this.goBack();
      return;
    }

    items = items
      .map(function (raw) {
        if (!raw) return null;
        const productId = raw.productId || raw.product_id;
        const productName = raw.productName || raw.product_name || '';
        const price = raw.price || raw.product_price || 0;
        const quantity = parseInt(raw.quantity, 10) || 1;
        let img = raw.productImage || raw.product_image || '';
        img = resolveImageUrl(img);
        return {
          productId: productId,
          productName: productName,
          productImage: img,
          price: price,
          quantity: quantity,
          stock: raw.stock || 0,
          unit: raw.unit || '件'
        };
      })
      .filter(function (item) {
        return item && item.productId && item.quantity > 0;
      });

    if (!items.length) {
      try {
        wx.showToast({ title: '购物车数据已失效，请重新选择商品', icon: 'none' });
      } catch (e) {}
      this.goBack();
      return;
    }

    try {
      wx.removeStorageSync && wx.removeStorageSync('pending_order_items');
    } catch (e) {}

    this.setData({
      items: items,
      product: null,
      productId: null
    });
    this.recalcTotal();
  },

  // 加载当前用户默认收货地址
  loadDefaultAddress() {
    const that = this;
    if (!api.getAddresses) return;

    api
      .getAddresses()
      .then(function (list) {
        list = list || [];
        if (!list.length) return;
        let addr = list.find(function (item) {
          return item && item.isDefault;
        });
        if (!addr) {
          addr = list[0];
        }
        that.applyAddress(addr);
      })
      .catch(function (err) {
        console.error('loadDefaultAddress error', err);
      });
  },

  applyAddress(addr) {
    if (!addr) return;
    const full =
      addr.fullAddress ||
      [addr.province, addr.city, addr.district, addr.detailAddress].filter(Boolean).join('');

    this.setData({
      addressId: addr.id || null,
      shippingName: addr.receiverName || '',
      shippingPhone: addr.receiverPhone || '',
      shippingDetail: full || addr.detailAddress || ''
    });
  },

  applySelectedAddressFromStorage() {
    let addr = null;
    try {
      if (wx.getStorageSync) {
        addr = wx.getStorageSync('selected_address');
      }
    } catch (e) {}

    if (addr && addr.id) {
      this.applyAddress(addr);
      try {
        wx.removeStorageSync && wx.removeStorageSync('selected_address');
      } catch (e) {}
    }
  },

  onChooseAddressTap() {
    try {
      wx.navigateTo({ url: '/pages/address-list/index?select=1' });
    } catch (e) {}
  },

  loadProduct(id) {
    const that = this;

    try {
      wx.showLoading({ title: '加载中...', mask: true });
    } catch (e) {}

    api
      .getProductDetail(id)
      .then(function (data) {
        if (!data) {
          try {
            wx.showToast({ title: '商品不存在或已下架', icon: 'none' });
          } catch (e) {}
          return;
        }

        let images = [];
        if (data.images && data.images.length) {
          images = data.images.slice();
        } else if (data.image) {
          images = [data.image];
        }

        // 使用统一的图片地址处理逻辑，保证与商品详情页/首页看到的图片一致
        images = images.map(function (img) {
          return resolveImageUrl(img);
        });

        const product = {
          id: data.id,
          name: data.name,
          price: data.price,
          stock: data.stock,
          unit: data.unit || '件',
          images: images
        };

        const quantity = 1;
        const item = {
          productId: product.id,
          productName: product.name,
          productImage: images[0] || '',
          price: product.price,
          quantity: quantity,
          stock: product.stock,
          unit: product.unit
        };

        that.setData({
          product: product,
          items: [item]
        });
        that.recalcTotal();
      })
      .catch(function (err) {
        console.error('loadProduct error', err);
        try {
          wx.showToast({ title: '加载商品失败', icon: 'none' });
        } catch (e) {}
      })
      .finally(function () {
        try {
          wx.hideLoading();
        } catch (e) {}
      });
  },

  recalcTotal() {
    const items = this.data.items || [];
    if (!items.length) {
      this.setData({ totalAmount: '0.00' });
      return;
    }
    let total = 0;
    items.forEach(function (item) {
      if (!item) return;
      const price = Number(item.price || 0);
      const qty = Number(item.quantity || 0);
      if (!isNaN(price) && !isNaN(qty) && qty > 0) {
        total += price * qty;
      }
    });
    this.setData({ totalAmount: total.toFixed(2) });
  },

  onQuantityMinus() {
    const items = this.data.items || [];
    if (!items.length) return;
    const item = items[0];
    let quantity = parseInt(item.quantity, 10) || 1;
    if (quantity <= 1) return;
    quantity -= 1;
    item.quantity = quantity;
    items[0] = item;
    this.setData({ items: items, quantity: quantity });
    this.recalcTotal();
  },

  onQuantityPlus() {
    const items = this.data.items || [];
    if (!items.length) return;
    const item = items[0];
    let quantity = parseInt(item.quantity, 10) || 1;
    const stock = item.stock || (this.data.product ? this.data.product.stock || 0 : 0);
    if (stock && quantity >= stock) {
      try {
        wx.showToast({ title: '库存不足', icon: 'none' });
      } catch (e) {}
      return;
    }
    quantity += 1;
    item.quantity = quantity;
    items[0] = item;
    this.setData({ items: items, quantity: quantity });
    this.recalcTotal();
  },

  onQuantityInput(e) {
    const items = this.data.items || [];
    if (!items.length) return;
    let value = parseInt((e.detail && e.detail.value) || '1', 10);
    if (isNaN(value) || value <= 0) {
      value = 1;
    }
    const item = items[0];
    const stock = item.stock || (this.data.product ? this.data.product.stock || 0 : 0);
    if (stock && value > stock) {
      value = stock;
    }
    item.quantity = value;
    items[0] = item;
    this.setData({ items: items, quantity: value });
    this.recalcTotal();
  },

  onRemarkInput(e) {
    this.setData({ remark: (e.detail && e.detail.value) || '' });
  },

  onShippingNameInput(e) {
    this.setData({ shippingName: (e.detail && e.detail.value) || '' });
  },

  onShippingPhoneInput(e) {
    this.setData({ shippingPhone: (e.detail && e.detail.value) || '' });
  },

  onShippingDetailInput(e) {
    this.setData({ shippingDetail: (e.detail && e.detail.value) || '' });
  },

  goBack() {
    try {
      wx.navigateBack();
    } catch (e) {}
  },

  // 调用微信支付
  payOrder(orderId, amount) {
    return new Promise(function (resolve, reject) {
      // 先获取支付参数
      api.createPayment(orderId)
        .then(function (payParams) {
          if (!payParams) {
            reject(new Error('获取支付参数失败'));
            return;
          }
          // 调用微信支付
          wx.requestPayment({
            timeStamp: payParams.timeStamp,
            nonceStr: payParams.nonceStr,
            package: payParams.package,
            signType: payParams.signType || 'MD5',
            paySign: payParams.paySign,
            success: function (res) {
              resolve(res);
            },
            fail: function (err) {
              if (err.errMsg && err.errMsg.indexOf('cancel') > -1) {
                reject(new Error('用户取消支付'));
              } else {
                reject(new Error(err.errMsg || '支付失败'));
              }
            }
          });
        })
        .catch(function (err) {
          reject(err);
        });
    });
  },

  // 模拟支付（用于开发测试，微信支付未配置时使用）
  mockPayOrder(orderId, amount) {
    return new Promise(function (resolve, reject) {
      const money = Number(amount || 0).toFixed(2);
      try {
        wx.showModal({
          title: '模拟支付',
          content: '确认支付 ¥' + money + ' 吗？\n（当前为模拟支付模式）',
          confirmText: '支付',
          cancelText: '取消',
          success: function (res) {
            if (res.confirm) {
              wx.showLoading({ title: '处理中...', mask: true });
              api.mockPayment(orderId)
                .then(function () {
                  wx.hideLoading();
                  resolve();
                })
                .catch(function (err) {
                  wx.hideLoading();
                  reject(err);
                });
            } else {
              reject(new Error('用户取消支付'));
            }
          },
          fail: function (err) {
            reject(err);
          }
        });
      } catch (e) {
        reject(e);
      }
    });
  },

  onSubmitOrder() {
    const that = this;
    const items = this.data.items || [];

    if (!items.length) {
      try {
        wx.showToast({ title: '商品信息有误', icon: 'none' });
      } catch (e) {}
      return;
    }

    if (!this.data.shippingName || !this.data.shippingPhone || !this.data.shippingDetail) {
      try {
        wx.showToast({ title: '请先选择收货地址', icon: 'none' });
      } catch (e) {}
      return;
    }

    if (this.data.isSubmitting) {
      return;
    }

    // 优先使用界面上展示的合计金额；如有异常则重新根据 items 计算
    let totalAmount = Number(this.data.totalAmount || 0);
    if (!(totalAmount > 0)) {
      let sum = 0;
      items.forEach(function (item) {
        if (!item) return;
        const price = Number(item.price || 0);
        const qty = Number(item.quantity || 0);
        if (!isNaN(price) && !isNaN(qty) && qty > 0) {
          sum += price * qty;
        }
      });
      totalAmount = sum;
    }

    if (!(totalAmount > 0)) {
      try {
        wx.showToast({ title: '订单金额有误', icon: 'none' });
      } catch (e) {}
      return;
    }

    const payload = {
      items: items,
      remark: this.data.remark || '',
      receiver_name: this.data.shippingName || '',
      receiver_phone: this.data.shippingPhone || '',
      receiver_address: this.data.shippingDetail || ''
    };

    this.setData({ isSubmitting: true });

    try {
      wx.showLoading({ title: '创建订单中...', mask: true });
    } catch (e) {}

    // 先创建订单，再发起支付
    api.createUserOrder(payload)
      .then(function (orderData) {
        if (!orderData || !orderData.orderId) {
          throw new Error('订单创建失败');
        }

        try {
          wx.hideLoading();
          wx.showLoading({ title: '发起支付...', mask: true });
        } catch (e) {}

        // 尝试真实微信支付
        return that.payOrder(orderData.orderId, totalAmount)
          .catch(function (payErr) {
            // 如果是微信支付未配置，使用模拟支付
            if (payErr && payErr.message && payErr.message.indexOf('未配置') > -1) {
              return that.mockPayOrder(orderData.orderId, totalAmount);
            }
            throw payErr;
          });
      })
      .then(function () {
        try {
          wx.showToast({ title: '支付成功', icon: 'success' });
        } catch (e) {}
        try {
          setTimeout(function () {
            wx.reLaunch({ url: '/pages/order-list/index' });
          }, 800);
        } catch (e) {}
      })
      .catch(function (err) {
        console.error('createOrder or pay error', err);
        if (err && err.message === '用户取消支付') {
          try {
            wx.showToast({ title: '订单已创建，请在订单列表中完成支付', icon: 'none', duration: 2500 });
          } catch (e) {}
          // 订单已创建，跳转到订单列表
          try {
            setTimeout(function () {
              wx.reLaunch({ url: '/pages/order-list/index' });
            }, 1500);
          } catch (e) {}
        } else {
          const msg = (err && err.message) || '操作失败，请稍后重试';
          try {
            wx.showToast({ title: msg, icon: 'none' });
          } catch (e) {}
        }
      })
      .finally(function () {
        that.setData({ isSubmitting: false });
        try {
          wx.hideLoading();
        } catch (e) {}
      });
  }
});
