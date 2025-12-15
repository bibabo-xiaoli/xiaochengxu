// pages/service/index.js
const api = require('../../utils/api.js');

Page({
  data: {
    statusBarHeight: 20,
    servicePhone: '13800000000' // Default placeholder
  },

  onLoad(options) {
    try {
      const info = wx.getSystemInfoSync();
      this.setData({ statusBarHeight: info.statusBarHeight || 20 });
    } catch (e) {}

	    this.loadServicePhone();
  },

	  loadServicePhone() {
	    const that = this;
	    try {
	      api
	        .getSystemInfo()
	        .then(function (info) {
	          if (!info) return;
	          that.setData({
	            servicePhone:
	              (info && (
	                info.servicePhone ||
	                info.service_phone ||
	                info.contactPhone ||
	                info.contact_phone
	              )) ||
	              that.data.servicePhone
	          });
	        })
	        .catch(function (err) {
	          console.error('getSystemInfo error', err);
	        });
	    } catch (e) {
	      console.error('loadServicePhone error', e);
	    }
	  },

  goBack() {
    wx.navigateBack();
  },

  onCallTap() {
    wx.makePhoneCall({
      phoneNumber: this.data.servicePhone
    });
  }
});

