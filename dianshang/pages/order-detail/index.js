const api = require('../../utils/api.js');

// order-detail.js

Page({
  data: {
    statusBarHeight: 20,
    orderId: null,
    order: null,
    isLoading: false,
    hasError: false,
    refundStatus: null  // 退款状态
  },

  onLoad(options) {
    try {
      const info = wx.getSystemInfoSync();
      this.setData({ statusBarHeight: info.statusBarHeight || 20 });
    } catch (e) {}

    const id = options && options.id;
    if (!id) {
      this.setData({ hasError: true });
      return;
    }

    this.setData({ orderId: id });
    this.fetchOrderDetail();
  },

  onPullDownRefresh() {
    this.fetchOrderDetail();
  },

  fetchOrderDetail() {
    const id = this.data.orderId;
    if (!id) return;

    const that = this;
    this.setData({ isLoading: true, hasError: false });

    api
      .getOrderDetail(id)
      .then(function (data) {
        that.setData({ order: data || null });
        // 同时获取退款状态
        return api.getOrderRefundStatus(id);
      })
      .then(function (refundData) {
        if (refundData && refundData.hasRefund) {
          that.setData({ refundStatus: refundData.refund });
        }
      })
      .catch(function (err) {
        console.error('getOrderDetail error', err);
        that.setData({ hasError: true });
      })
      .finally(function () {
        that.setData({ isLoading: false });
        try {
          wx.stopPullDownRefresh && wx.stopPullDownRefresh();
        } catch (e) {}
      });
  },

  // 申请退款
  onRefundTap() {
    const order = this.data.order;
    if (!order) return;

    wx.navigateTo({
      url: '/pages/refund-apply/index?orderId=' + order.id + '&amount=' + (order.payAmount || order.pay_amount || order.totalAmount || order.total_amount)
    });
  },

  // 支付订单
  onPayTap() {
    const that = this;
    const order = this.data.order;
    if (!order) return;

    wx.showLoading({ title: '发起支付...', mask: true });

    api.createPayment(order.id)
      .then(function (payParams) {
        wx.hideLoading();
        if (!payParams) {
          throw new Error('获取支付参数失败');
        }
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
        that.fetchOrderDetail();
      })
      .catch(function (err) {
        wx.hideLoading();
        if (err && err.message && err.message.indexOf('未配置') > -1) {
          that.mockPay();
        } else if (err && err.message === '用户取消支付') {
          wx.showToast({ title: '已取消支付', icon: 'none' });
        } else {
          wx.showToast({ title: err.message || '支付失败', icon: 'none' });
        }
      });
  },

  mockPay() {
    const that = this;
    const order = this.data.order;
    const money = Number(order.payAmount || order.pay_amount || order.totalAmount || order.total_amount || 0).toFixed(2);
    wx.showModal({
      title: '模拟支付',
      content: '确认支付 ¥' + money + ' 吗？\n（当前为模拟支付模式）',
      success: function (res) {
        if (res.confirm) {
          wx.showLoading({ title: '处理中...', mask: true });
          api.mockPayment(order.id)
            .then(function () {
              wx.hideLoading();
              wx.showToast({ title: '支付成功', icon: 'success' });
              that.fetchOrderDetail();
            })
            .catch(function (err) {
              wx.hideLoading();
              wx.showToast({ title: err.message || '支付失败', icon: 'none' });
            });
        }
      }
    });
  },

  // 取消退款申请
  onCancelRefundTap() {
    const that = this;
    const refund = this.data.refundStatus;
    if (!refund || !refund.id) return;

    wx.showModal({
      title: '提示',
      content: '确认取消退款申请吗？',
      success: function (res) {
        if (res.confirm) {
          api.cancelRefund(refund.id)
            .then(function () {
              wx.showToast({ title: '已取消退款', icon: 'success' });
              that.setData({ refundStatus: null });
            })
            .catch(function (err) {
              wx.showToast({ title: err.message || '操作失败', icon: 'none' });
            });
        }
      }
    });
  },

  goBack() {
    try {
      const pages = getCurrentPages && getCurrentPages();
      if (pages && pages.length > 1) {
        wx.navigateBack({ delta: 1 });
      } else {
        wx.reLaunch({ url: '/pages/order-list/index' });
      }
    } catch (e) {
      try {
        wx.reLaunch({ url: '/pages/order-list/index' });
      } catch (err) {}
    }
  }
});

