const api = require('../../utils/api.js');

// address-edit.js

Page({
  data: {
    statusBarHeight: 20,
    id: null,
    receiverName: '',
    receiverPhone: '',
    province: '',
    city: '',
    district: '',
    detailAddress: '',
    isDefault: false,
    isSaving: false,
    isDeleting: false
  },

  onLoad(options) {
    try {
      const info = wx.getSystemInfoSync();
      this.setData({ statusBarHeight: info.statusBarHeight || 20 });
    } catch (e) {}

    const id = options && options.id ? parseInt(options.id, 10) : null;
    if (id) {
      this.setData({ id: id });
      this.loadAddressDetail(id);
    }
  },

  loadAddressDetail(id) {
    const that = this;
    api
      .getAddresses()
      .then(function (list) {
        list = list || [];
        const found = list.find(function (item) {
          return item.id === id;
        });
        if (!found) {
          try {
            wx.showToast({ title: '地址不存在', icon: 'none' });
          } catch (e) {}
          return;
        }
        that.setData({
          receiverName: found.receiverName || '',
          receiverPhone: found.receiverPhone || '',
          province: found.province || '',
          city: found.city || '',
          district: found.district || '',
          detailAddress: found.detailAddress || '',
          isDefault: !!found.isDefault
        });
      })
      .catch(function (err) {
        console.error('loadAddressDetail error', err);
      });
  },

  goBack() {
    try {
      wx.navigateBack();
    } catch (e) {}
  },

  onNameInput(e) {
    this.setData({ receiverName: (e.detail && e.detail.value) || '' });
  },

  onPhoneInput(e) {
    this.setData({ receiverPhone: (e.detail && e.detail.value) || '' });
  },

  onProvinceInput(e) {
    this.setData({ province: (e.detail && e.detail.value) || '' });
  },

  onCityInput(e) {
    this.setData({ city: (e.detail && e.detail.value) || '' });
  },

  onDistrictInput(e) {
    this.setData({ district: (e.detail && e.detail.value) || '' });
  },

  onDetailInput(e) {
    this.setData({ detailAddress: (e.detail && e.detail.value) || '' });
  },

  onDefaultChange(e) {
    const value = e.detail && (e.detail.value === true || e.detail.value === 1 || e.detail.value === 'true');
    this.setData({ isDefault: !!value });
  },

  validateForm() {
    const d = this.data;
    if (!d.receiverName) {
      wx.showToast({ title: '请填写收货人', icon: 'none' });
      return false;
    }
    if (!d.receiverPhone) {
      wx.showToast({ title: '请填写手机号', icon: 'none' });
      return false;
    }
    if (!d.province || !d.city || !d.district) {
      wx.showToast({ title: '请填写省市区', icon: 'none' });
      return false;
    }
    if (!d.detailAddress) {
      wx.showToast({ title: '请填写详细地址', icon: 'none' });
      return false;
    }
    return true;
  },

  onSaveTap() {
    if (this.data.isSaving) return;
    if (!this.validateForm()) return;

    const d = this.data;
    const payload = {
      receiverName: d.receiverName,
      receiverPhone: d.receiverPhone,
      province: d.province,
      city: d.city,
      district: d.district,
      detailAddress: d.detailAddress,
      isDefault: d.isDefault ? 1 : 0
    };

    const that = this;
    this.setData({ isSaving: true });

    const promise = d.id
      ? api.updateAddress(d.id, payload)
      : api.createAddress(payload);

    promise
      .then(function () {
        try {
          wx.showToast({ title: '保存成功', icon: 'success' });
        } catch (e) {}
        setTimeout(function () {
          try {
            wx.navigateBack();
          } catch (e) {}
        }, 400);
      })
      .catch(function (err) {
        console.error('save address error', err);
      })
      .finally(function () {
        that.setData({ isSaving: false });
      });
  },

  onDeleteTap() {
    const id = this.data.id;
    if (!id || this.data.isDeleting) return;

    const that = this;
    this.setData({ isDeleting: true });
    try {
      wx.showModal({
        title: '删除地址',
        content: '确定要删除该收货地址吗？',
        confirmText: '删除',
        confirmColor: '#f43f5e',
        success(res) {
          if (!res.confirm) {
            that.setData({ isDeleting: false });
            return;
          }
          api
            .deleteAddress(id)
            .then(function () {
              try {
                wx.showToast({ title: '已删除', icon: 'none' });
              } catch (e) {}
              setTimeout(function () {
                try {
                  wx.navigateBack();
                } catch (e) {}
              }, 400);
            })
            .catch(function (err) {
              console.error('delete address error', err);
            })
            .finally(function () {
              that.setData({ isDeleting: false });
            });
        }
      });
    } catch (e) {
      console.error('showModal delete address error', e);
      this.setData({ isDeleting: false });
    }
  }
});

