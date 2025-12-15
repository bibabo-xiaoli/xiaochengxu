const api = require('../../utils/api.js');

Page({
  data: {
    phone: '',
    password: '',
    loading: false
  },

  onPhoneInput(e) {
    const value = (e.detail && e.detail.value) || '';
    this.setData({ phone: value.trim() });
  },

  onPasswordInput(e) {
    const value = (e.detail && e.detail.value) || '';
    this.setData({ password: value });
  },

  // 这里不再强制做手机号格式校验，直接把输入当作后台的用户名
  validatePhone(phone) {
    return !!phone;
  },

  onLoginTap() {
    const { phone, password } = this.data;

    if (!phone) {
      wx.showToast({ title: '请输入账号', icon: 'none' });
      return;
    }

    // 这里不再限制 11 位数字，方便直接使用后台管理员用户名或手机号

    if (!password) {
      wx.showToast({ title: '请输入密码', icon: 'none' });
      return;
    }

    const that = this;
    this.setData({ loading: true });
    try {
      wx.showLoading({ title: '登录中...', mask: true });
    } catch (e) {}

    // 这里将“手机号”作为后台登录接口的 username 传递
    api
      .login(phone, password)
      .then(function () {
        try {
          wx.showToast({ title: '登录成功', icon: 'success' });
        } catch (e) {}

        // 登录成功后跳转到首页
        setTimeout(function () {
          wx.reLaunch({ url: '/pages/index/index' });
        }, 500);
      })
      .catch(function (err) {
        console.error('login error', err);
        // request 内部已经处理了大部分错误提示
      })
      .finally(function () {
        that.setData({ loading: false });
        try {
          wx.hideLoading();
        } catch (e) {}
      });
  },

  // 微信一键登录（获取微信 code -> /wechat/login）
  onWechatLoginTap() {
    const that = this;
    if (this.data.loading) return;
    this.setData({ loading: true });
    try {
      wx.showLoading({ title: '登录中...', mask: true });
    } catch (e) {}

    try {
      wx.login({
        success(res) {
          const code = (res && res.code) || '';
          if (!code) {
            try {
              wx.showToast({ title: '获取微信登录信息失败', icon: 'none' });
            } catch (e2) {}
            return;
          }

          api
            .wechatLogin(code)
            .then(function () {
              try {
                wx.showToast({ title: '登录成功', icon: 'success' });
              } catch (e3) {}

              // 登录成功后跳转到首页
              setTimeout(function () {
                wx.reLaunch({ url: '/pages/index/index' });
              }, 500);
            })
            .catch(function (err) {
              console.error('wechatLogin error', err);
            })
            .finally(function () {
              that.setData({ loading: false });
              try {
                wx.hideLoading();
              } catch (e4) {}
            });
        },
        fail(err) {
          console.error('wx.login error', err);
          that.setData({ loading: false });
          try {
            wx.hideLoading();
          } catch (e5) {}
          try {
            wx.showToast({ title: '微信登录失败，请稍后重试', icon: 'none' });
          } catch (e6) {}
        }
      });
    } catch (e) {
      console.error('wx.login exception', e);
      that.setData({ loading: false });
      try {
        wx.hideLoading();
      } catch (e7) {}
    }
  }
});

