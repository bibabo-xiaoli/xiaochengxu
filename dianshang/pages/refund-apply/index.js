const api = require('../../utils/api.js');

Page({
  data: {
    statusBarHeight: 20,
    orderId: null,
    maxAmount: 0,
    refundAmount: '',
    reason: '',
    reasonOptions: [
      '商品质量问题',
      '商品与描述不符',
      '收到商品损坏',
      '商品发错/漏发',
      '不想要了/拍错了',
      '其他原因'
    ],
    selectedReasonIndex: -1,
    isSubmitting: false
  },

  onLoad(options) {
    try {
      const info = wx.getSystemInfoSync();
      this.setData({ statusBarHeight: info.statusBarHeight || 20 });
    } catch (e) {}

    const orderId = options && options.orderId;
    const amount = options && options.amount;

    if (!orderId) {
      wx.showToast({ title: '订单信息有误', icon: 'none' });
      setTimeout(function () {
        wx.navigateBack();
      }, 1500);
      return;
    }

    this.setData({
      orderId: orderId,
      maxAmount: parseFloat(amount) || 0,
      refundAmount: (parseFloat(amount) || 0).toFixed(2)
    });
  },

  onReasonPick(e) {
    const index = parseInt(e.detail.value);
    this.setData({
      selectedReasonIndex: index,
      reason: this.data.reasonOptions[index] || ''
    });
  },

  onReasonInput(e) {
    this.setData({ reason: e.detail.value || '' });
  },

  onAmountInput(e) {
    let val = e.detail.value || '';
    // 只允许数字和小数点
    val = val.replace(/[^\d.]/g, '');
    this.setData({ refundAmount: val });
  },

  onSubmit() {
    const that = this;
    const orderId = this.data.orderId;
    const reason = this.data.reason.trim();
    let amount = parseFloat(this.data.refundAmount);

    if (!reason) {
      wx.showToast({ title: '请选择或填写退款原因', icon: 'none' });
      return;
    }

    if (isNaN(amount) || amount <= 0) {
      wx.showToast({ title: '请输入正确的退款金额', icon: 'none' });
      return;
    }

    if (amount > this.data.maxAmount) {
      wx.showToast({ title: '退款金额不能超过订单金额', icon: 'none' });
      return;
    }

    if (this.data.isSubmitting) return;
    this.setData({ isSubmitting: true });

    wx.showLoading({ title: '提交中...', mask: true });

    api.applyRefund({
      orderId: orderId,
      reason: reason,
      refundAmount: amount
    })
      .then(function () {
        wx.hideLoading();
        wx.showToast({ title: '退款申请已提交', icon: 'success' });
        setTimeout(function () {
          wx.navigateBack();
        }, 1500);
      })
      .catch(function (err) {
        wx.hideLoading();
        wx.showToast({ title: err.message || '提交失败', icon: 'none' });
      })
      .finally(function () {
        that.setData({ isSubmitting: false });
      });
  },

  goBack() {
    wx.navigateBack();
  }
});

