const api = require('../../utils/api.js');

// 头像上传地址 & 客服电话（请按实际情况调整）
// 注意：真机调试时不要使用 localhost，要使用本机局域网 IP
const AVATAR_UPLOAD_URL = 'http://192.168.1.3:8888/api/upload/avatar'; // TODO: 与后端确认上传接口地址
const DEFAULT_SERVICE_PHONE = '13800000000'; // TODO: 替换为实际客服电话

// profile.js
Page({
  data: {
    statusBarHeight: 20,
    username: '微信用户',
    phone: '138****8888',
    avatar:
      'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=400&h=400&fit=crop',
    orderBadge: 0,
    systemName: '',
    systemVersion: '',
	    isUserLoggedIn: false,
	    servicePhone: ''
  },

	  onLoad() {
	    try {
	      const info = wx.getSystemInfoSync();
	      this.setData({ statusBarHeight: info.statusBarHeight || 20 });
	    } catch (e) {}

	    // 仅从本地缓存初始化用户信息，不主动发起微信登录
	    this.initUserFromCache();
	    // 系统信息依然在进入页面时加载
	    this.loadSystemInfo();
	  },

	  // 只从本地缓存中读取 current_user，初始化昵称 / 头像
	  initUserFromCache() {
	    try {
	      if (api.getCurrentUser) {
	        const current = api.getCurrentUser();
	        if (current && current.openid) {
	          this.setData({
	            isUserLoggedIn: true,
	            username: current.nickname || this.data.username,
	            phone: current.phone || this.data.phone,
	            avatar: current.avatar || this.data.avatar
	          });
	        }
	      }
	    } catch (e) {
	      console.error('initUserFromCache error', e);
	    }
	  },

  // 确保有可用的用户会话（本地缓存 / 微信登录）
  ensureUserSession() {
    const that = this;

    // 1）先从本地缓存的 current_user 读取
    try {
      if (api.getCurrentUser) {
        const current = api.getCurrentUser();
        if (current && current.openid) {
          that.setData({
            isUserLoggedIn: true,
            username: current.nickname || that.data.username,
            phone: current.phone || that.data.phone,
            avatar: current.avatar || that.data.avatar
          });
          return;
        }
      }
    } catch (e) {
      console.error('getCurrentUser error', e);
    }

    // 2）如本地没有用户信息，则走一次微信登录 + /wechat/login
    try {
      wx.login({
        success(res) {
          const code = (res && res.code) || '';
          if (!code) {
            console.error('wx.login error: empty code', res);
            return;
          }
          api
            .wechatLogin(code)
            .then(function (data) {
              const user =
                (data && data.user) ||
                (api.getCurrentUser && api.getCurrentUser()) ||
                null;
              if (!user) return;

              that.setData({
                isUserLoggedIn: true,
                username: user.nickname || that.data.username,
                phone: user.phone || that.data.phone,
                avatar: user.avatar || that.data.avatar
              });

              // 登录成功提示
              try {
                wx.showToast({ title: '登录成功', icon: 'success' });
              } catch (e) {}

              // 如需要，可在登录后刷新一次个人资料
              try {
                if (that.loadProfile) {
                  that.loadProfile();
                }
              } catch (e) {
                console.error('loadProfile after login error', e);
              }
            })
            .catch(function (err) {
              console.error('wechatLogin error', err);
              try {
                wx.showToast({
                  title: '登录失败，请稍后重试',
                  icon: 'none'
                });
              } catch (e) {}
            });
        },
        fail(err) {
          console.error('wx.login error', err);
          try {
            wx.showToast({ title: '微信登录失败，请稍后重试', icon: 'none' });
          } catch (e) {}
        }
      });
    } catch (e) {
      console.error('wx.login error', e);
    }
  },

		  // 从本地缓存的 current_user 获取更完整的资料
		  // 说明：当前后端没有 /personal/profile 接口，避免报“接口不存在”错误
		  loadProfile() {
		    try {
		      if (api.getCurrentUser) {
		        const profile = api.getCurrentUser();
		        if (!profile) return;
		        this.setData({
		          username:
		            profile.nickname ||
		            profile.name ||
		            this.data.username,
		          phone: profile.phone || this.data.phone,
		          avatar:
		            profile.avatar ||
		            profile.avatar_url ||
		            this.data.avatar
		        });
		      }
		    } catch (e) {
		      console.error('loadProfile from cache error', e);
		    }
		  },

  // 系统管理模块：获取系统基础信息
  loadSystemInfo() {
    const that = this;
    api
      .getSystemInfo()
      .then(function (info) {
        if (!info) return;
		        that.setData({
		          systemName: info.systemName || '',
		          systemVersion: info.version || info.systemVersion || '',
		          servicePhone:
		            info.servicePhone ||
		            info.service_phone ||
		            info.contactPhone ||
		            info.contact_phone ||
		            that.data.servicePhone ||
		            DEFAULT_SERVICE_PHONE
		        });
      })
      .catch(function (err) {
        console.error('getSystemInfo error', err);
      });
  },

  onAvatarTap() {
    const that = this;

    // 如果已经登录，直接返回
    if (this.data.isUserLoggedIn && api.getCurrentUser && api.getCurrentUser()) {
      return;
    }

    // 使用 wx.getUserProfile 获取用户信息（微信基础库 2.10.4+）
    // 注意：必须由用户主动点击触发
    wx.getUserProfile({
      desc: '用于完善用户资料',
      success: function (profileRes) {
        const userInfo = profileRes.userInfo || {};

        // 获取到用户信息后，调用 wx.login 获取 code
        wx.login({
          success: function (loginRes) {
            const code = loginRes.code;
            if (!code) {
              wx.showToast({ title: '登录失败', icon: 'none' });
              return;
            }

            // 调用后端登录接口，传入用户信息
            api.wechatLogin(code, {
              nickName: userInfo.nickName,
              avatarUrl: userInfo.avatarUrl,
              gender: userInfo.gender
            })
              .then(function (data) {
                const user = (data && data.user) || api.getCurrentUser() || null;
                if (!user) return;

                that.setData({
                  isUserLoggedIn: true,
                  username: user.nickname || userInfo.nickName || '微信用户',
                  avatar: user.avatar || userInfo.avatarUrl || that.data.avatar
                });

                wx.showToast({ title: '登录成功', icon: 'success' });
              })
              .catch(function (err) {
                console.error('wechatLogin error', err);
                wx.showToast({ title: '登录失败', icon: 'none' });
              });
          },
          fail: function (err) {
            console.error('wx.login error', err);
            wx.showToast({ title: '登录失败', icon: 'none' });
          }
        });
      },
      fail: function (err) {
        console.error('getUserProfile error', err);
        // 用户拒绝授权，使用静默登录
        that.ensureUserSession();
      }
    });
  },

  onOrderTap() {
    try {
      wx.navigateTo({ url: '/pages/order-list/index' });
    } catch (e) {}
  },

  onOrderStatusTap(e) {
    // 目前所有状态统一跳到订单列表页，后续可按 status 做筛选
    const status = e.currentTarget.dataset.status;
    try {
      // 如果是待评价，暂时也跳全部或特定页面，这里假设跳全部
      if (status === 'comment') {
         wx.navigateTo({ url: '/pages/order-list/index' });
         return;
      }
      wx.navigateTo({ url: '/pages/order-list/index?status=' + (status || '') });
    } catch (err) {}
  },

  onServiceTap() {
    try {
      wx.navigateTo({ url: '/pages/service/index' });
    } catch (e) {
      console.error('navigate to service failed', e);
    }
  },

  onCouponTap() {
    try {
      wx.showToast({ title: '优惠券功能即将开放', icon: 'none' });
    } catch (e) {}
  },

  onAddressTap() {
    try {
      wx.navigateTo({ url: '/pages/address-list/index' });
    } catch (e) {}
  },

  onSettingTap() {
    wx.showToast({ title: '设置功能即将开放', icon: 'none' });
  },

  onAdminLoginTap() {
    try {
      wx.navigateTo({ url: '/pages/login/index' });
    } catch (e) {}
  },

  goHome() {
    wx.reLaunch({ url: '/pages/index/index' });
  },

  goToProductList() {
    wx.reLaunch({ url: '/pages/product-list/index' });
  },

  goToCart() {
    wx.reLaunch({ url: '/pages/cart/index' });
  },

  goToProfile() {
    wx.pageScrollTo({ scrollTop: 0, duration: 300 });
  }
});
