const api = require('../../utils/api.js');

// order-list.js

// 顶部状态 Tab（与 ui2 的“全部 / 待付款 / 待发货 / 待收货”保持一致）
const STATUS_TABS = [
  { key: '', label: '全部' },
  { key: 'pending', label: '待付款' },
  { key: 'paid', label: '待发货' }, // 注意：这里保持与后端一致的 status key，UI2 叫 'shipping' 但逻辑上是已支付待发货
  { key: 'shipped', label: '待收货' }
];

Page({
  data: {
    statusBarHeight: 20, // Default
    tabs: STATUS_TABS,
    activeStatus: '',
    orders: [],
    page: 1,
    pageSize: 10,
    hasMore: true,
    isLoading: false,
    hasError: false
  },

  onLoad(options) {
    // 允许从外部传入 status (e.g. openOrderPage('pending'))
    const initialStatus = options.status || '';
    
    try {
      const info = wx.getSystemInfoSync();
      this.setData({ 
        statusBarHeight: info.statusBarHeight || 20,
        activeStatus: initialStatus
      });
    } catch (e) {}

    this.fetchOrders(true);
  },

  onPullDownRefresh() {
    this.fetchOrders(true);
  },

  onReachBottom() {
    this.fetchOrders(false);
  },

  // 切换顶部状态筛选 Tab
  onTabTap(e) {
    const key = e.currentTarget.dataset.key;
    if (key === this.data.activeStatus) return;
    this.setData({ activeStatus: key });
    this.fetchOrders(true);
  },

  // 加载订单列表
  fetchOrders(refresh) {
    const that = this;

    if (this.data.isLoading) return;
    if (!refresh && !this.data.hasMore) return;

    const nextPage = refresh ? 1 : this.data.page + 1;
    const pageSize = this.data.pageSize;
    const status = this.data.activeStatus;

    this.setData({ isLoading: true, hasError: false });

    // 调用实际 API (如果后端没准备好，可以用 mock 数据测试 UI)
      api.getMyOrders({ page: nextPage, pageSize, status })
      .then(function (data) {
        const list = (data && data.list) || [];
        const pagination = (data && data.pagination) || {};

        // 处理一些兼容性字段，确保 UI 能渲染
        const processedList = list.map(item => {
          // 统一处理时间字段
          const createdAt = item.created_at
            ? item.created_at.substring(0, 10)
            : (item.createdAt ? item.createdAt.substring(0, 10) : '');

          // 优先使用后端直接给的首商品图片/名称（兼容不同命名）
          let firstImg = item.first_product_img
            || item.firstProductImg
            || item.first_product_image
            || item.firstProductImage
            || '';
          let firstName = item.first_product_name || item.firstProductName || '';
          let totalQty = item.total_quantity || item.totalQuantity || 0;

          // 如果没有提供简化字段，则尝试从订单明细 items 中推导
          if ((!firstImg || !firstName || !totalQty) && item.items && item.items.length) {
            const firstItem = item.items[0] || {};

            if (!firstImg) {
              firstImg = firstItem.productImage || firstItem.product_image || firstItem.image || '';
            }

            if (!firstName) {
              firstName = firstItem.productName || firstItem.product_name || '';
            }

            if (!totalQty) {
              totalQty = item.items.reduce(function (sum, it) {
                const q = Number(it.quantity || it.qty || 0);
                return sum + (isNaN(q) ? 0 : q);
              }, 0);
            }
          }

          // 最终兜底：名称/数量给一个合理的默认值，图片允许为空（不再使用 Unsplash 占位图）
          if (!firstName) {
            firstName = '商品';
          }
          if (!totalQty) {
            totalQty = 1;
          }

          return {
            ...item,
            created_at: createdAt,
            first_product_img: firstImg,
            first_product_name: firstName,
            first_product_spec: item.product_spec || '默认规格', // 假设有规格字段，没有则默认
            total_quantity: totalQty,
            final_amount: parseFloat(item.final_amount || item.pay_amount || item.total_amount || 0).toFixed(2)
          };
        });

        const combined = refresh ? processedList : (that.data.orders || []).concat(processedList);
        const totalPages = pagination.pages || 1;
        const hasMore = nextPage < totalPages;

        that.setData({
          orders: combined,
          page: nextPage,
          hasMore
        });
      })
      .catch(function (err) {
        console.error('getMyOrders error', err);
        // 如果 API 失败，不显示空页面而是错误提示，或者在这里注入 Mock 数据用于演示 UI
        that.setData({ hasError: true });
      })
      .finally(function () {
        that.setData({ isLoading: false });
        try {
          wx.stopPullDownRefresh && wx.stopPullDownRefresh();
        } catch (e) {}
      });
  },

  onOrderTap(e) {
    const id = e.currentTarget.dataset.id;
    if (!id) return;
    wx.navigateTo({
      url: '/pages/order-detail/index?id=' + id
    });
  },

  onCancelTap(e) {
    // 取消订单逻辑
    wx.showToast({ title: '点击了取消订单', icon: 'none' });
  },

  onPayTap(e) {
    const that = this;
    const orderId = e.currentTarget.dataset.id;
    const amount = e.currentTarget.dataset.amount || 0;

    if (!orderId) {
      wx.showToast({ title: '订单信息有误', icon: 'none' });
      return;
    }

    wx.showLoading({ title: '发起支付...', mask: true });

    // 调用支付接口
    api.createPayment(orderId)
      .then(function (payParams) {
        wx.hideLoading();
        if (!payParams) {
          throw new Error('获取支付参数失败');
        }
        // 调用微信支付
        return new Promise(function (resolve, reject) {
          wx.requestPayment({
            timeStamp: payParams.timeStamp,
            nonceStr: payParams.nonceStr,
            package: payParams.package,
            signType: payParams.signType || 'MD5',
            paySign: payParams.paySign,
            success: resolve,
            fail: function (err) {
              if (err.errMsg && err.errMsg.indexOf('cancel') > -1) {
                reject(new Error('用户取消支付'));
              } else {
                reject(new Error(err.errMsg || '支付失败'));
              }
            }
          });
        });
      })
      .then(function () {
        wx.showToast({ title: '支付成功', icon: 'success' });
        that.fetchOrders(true);
      })
      .catch(function (err) {
        wx.hideLoading();
        console.error('pay error', err);
        // 如果是微信支付未配置，使用模拟支付
        if (err && err.message && err.message.indexOf('未配置') > -1) {
          that.mockPay(orderId, amount);
        } else if (err && err.message === '用户取消支付') {
          wx.showToast({ title: '已取消支付', icon: 'none' });
        } else {
          wx.showToast({ title: err.message || '支付失败', icon: 'none' });
        }
      });
  },

  // 模拟支付（开发测试用）
  mockPay(orderId, amount) {
    const that = this;
    const money = Number(amount || 0).toFixed(2);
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
              wx.showToast({ title: '支付成功', icon: 'success' });
              that.fetchOrders(true);
            })
            .catch(function (err) {
              wx.hideLoading();
              wx.showToast({ title: err.message || '支付失败', icon: 'none' });
            });
        }
      }
    });
  },

  onRemindTap(e) {
    wx.showToast({ title: '已提醒发货', icon: 'success' });
  },

  onLogisticsTap(e) {
    wx.showToast({ title: '查看物流', icon: 'none' });
  },

  onConfirmReceiveTap(e) {
    const that = this;
    wx.showModal({
      title: '确认收货',
      content: '确认收到商品了吗？',
      success(res) {
        if (res.confirm) {
          // 调用确认收货 API
          wx.showToast({ title: '收货成功', icon: 'success' });
          that.fetchOrders(true);
        }
      }
    });
  },

  onInvoiceTap(e) {
    wx.showToast({ title: '查看发票', icon: 'none' });
  },

  onBuyAgainTap(e) {
    wx.showToast({ title: '再次购买', icon: 'none' });
  },

  goBack() {
    const pages = getCurrentPages();
    if (pages.length > 1) {
      wx.navigateBack({ delta: 1 });
    } else {
      wx.reLaunch({ url: '/pages/profile/index' });
    }
  }
});
