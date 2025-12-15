const api = require('../../utils/api.js');

// address-list.js

Page({
  data: {
    statusBarHeight: 20,
    addresses: [],
    isLoading: false,
    hasError: false,
    selectMode: false
  },

  onLoad(options) {
    try {
      const info = wx.getSystemInfoSync();
      this.setData({ statusBarHeight: info.statusBarHeight || 20 });
    } catch (e) {}

    const selectMode = options && (options.select === '1' || options.mode === 'select');
    this.setData({ selectMode: !!selectMode });
  },

  onShow() {
    this.loadAddresses();
  },

  loadAddresses() {
    const that = this;
    if (this.data.isLoading) return;
    this.setData({ isLoading: true, hasError: false });

    api
      .getAddresses()
      .then(function (list) {
        that.setData({ addresses: list || [] });
      })
      .catch(function (err) {
        console.error('getAddresses error', err);
        that.setData({ hasError: true });
      })
      .finally(function () {
        that.setData({ isLoading: false });
      });
  },

  goBack() {
    try {
      wx.navigateBack();
    } catch (e) {}
  },

  onAddTap() {
    try {
      wx.navigateTo({ url: '/pages/address-edit/index' });
    } catch (e) {}
  },

  onEditTap(e) {
    const id = e.currentTarget.dataset.id;
    if (!id) return;
    try {
      wx.navigateTo({ url: '/pages/address-edit/index?id=' + id });
    } catch (err) {
      console.error('navigate to address-edit failed', err);
    }
  },

  onDeleteTap(e) {
    const id = e.currentTarget.dataset.id;
    if (!id) return;
    const that = this;
    try {
      wx.showModal({
        title: '删除地址',
        content: '确定要删除该收货地址吗？',
        confirmText: '删除',
        confirmColor: '#f43f5e',
        success(res) {
          if (!res.confirm) return;
          api
            .deleteAddress(id)
            .then(function () {
              try {
                wx.showToast({ title: '已删除', icon: 'none' });
              } catch (e) {}
              that.loadAddresses();
            })
            .catch(function (err) {
              console.error('deleteAddress error', err);
            });
        }
      });
    } catch (e) {
      console.error('showModal deleteAddress error', e);
    }
  },

  onSetDefaultTap(e) {
    const index = e.currentTarget.dataset.index;
    const list = this.data.addresses || [];
    const addr = list[index];
    if (!addr || addr.isDefault) return;

    const payload = {
      receiverName: addr.receiverName,
      receiverPhone: addr.receiverPhone,
      province: addr.province,
      city: addr.city,
      district: addr.district,
      detailAddress: addr.detailAddress,
      isDefault: 1
    };

    const that = this;
    api
      .updateAddress(addr.id, payload)
      .then(function () {
        that.loadAddresses();
      })
      .catch(function (err) {
        console.error('updateAddress setDefault error', err);
      });
  },

  // 选择地址：用于确认订单页
  onAddressTap(e) {
    const id = e.currentTarget.dataset.id;
    const index = e.currentTarget.dataset.index;
    const list = this.data.addresses || [];
    const addr = list[index];
    if (!id || !addr) return;

    if (this.data.selectMode) {
      try {
        wx.setStorageSync && wx.setStorageSync('selected_address', addr);
      } catch (e) {}
      try {
        wx.navigateBack();
      } catch (e) {}
    } else {
      // 非选择模式，默认进入编辑
      this.onEditTap(e);
    }
  }
});

