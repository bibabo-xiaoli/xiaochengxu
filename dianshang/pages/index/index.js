const api = require('../../utils/api.js');

// 首页
Page({
  data: {
    statusBarHeight: 20,
    banners: [],
    products: [],
    // 数据统计概览
    overview: null,
    // 首页服务条：顶部公告 + 三个服务标签
    serviceNotice: null,
    serviceTags: [],
    // 活动专区分类 & 活动主题专区
    activityCategories: [],
    lifeSection: null,
    fashionSection: null,
  },

  onLoad() {
    try {
      const info = wx.getSystemInfoSync();
      this.setData({ statusBarHeight: info.statusBarHeight || 20 });
    } catch (e) {}
    this.loadHomeData();
  },

  // 首页数据加载：商品列表 + 概览统计 + 轮播图 + 服务条
  loadHomeData() {
    const that = this;
    try {
      wx.showLoading({ title: '加载中...', mask: true });
    } catch (e) {}

    const productsPromise = api
	      .getProducts({ page: 1, limit: 3, status: 'on_sale', is_recommended: 1 })
      .catch(function (err) {
        console.error('getProducts error', err);
        return null;
      });

    const overviewPromise = api
      .getStatisticsOverview()
      .catch(function (err) {
        console.error('getStatisticsOverview error', err);
        return null;
      });

    const bannersPromise = api
      .getBanners({ status: 1 })
      .catch(function (err) {
        console.error('getBanners error', err);
        return null;
      });

    const homeServicesPromise = api
      .getHomeServices({ status: 1 })
      .catch(function (err) {
        console.error('getHomeServices error', err);
        return null;
      });

    const categoriesPromise = api
      .getCategoryTreePublic()
      .catch(function (err) {
        console.error('getCategoryTreePublic error', err);
        return null;
      });

    const homeActivitiesPromise = api
      .getHomeActivities()
      .catch(function (err) {
        console.error('getHomeActivities error', err);
        return null;
      });

    Promise.all([
      overviewPromise,
      productsPromise,
      bannersPromise,
      homeServicesPromise,
      categoriesPromise,
      homeActivitiesPromise,
    ])
      .then(function (results) {
        const overview = results[0];
        const productData = results[1];
        const bannersData = results[2];
        const homeServicesData = results[3];
        const categoryTree = results[4];
        const homeActivitiesData = results[5];

        if (overview) {
          that.setData({ overview });
        }

	        // 商品列表（热门推荐）：最多展示 3 个，并为每个商品准备两张图片
	        let productList = [];
	        if (productData && productData.list && productData.list.length) {
	          productList = productData.list.map(function (item) {
	            var images = item.images || [];
	            var image = images[0] || item.image || '';
	            var image2 = images[1] || '';
	            // 后台有可能返回带 HTML 标签的描述（例如 <p>xxx</p>），这里转成纯文本
	            var rawDesc = item.description || '';
	            if (typeof rawDesc !== 'string') {
	              rawDesc = String(rawDesc || '');
	            }
	            var desc = rawDesc.replace(/<[^>]+>/g, '').trim();

	            function normalizeImage(url) {
	              if (!url) return '';
	              if (
	                url.indexOf('http://localhost:8888') === 0 ||
	                url.indexOf('http://127.0.0.1:8888') === 0
	              ) {
	                var suffix = url.replace('http://localhost:8888', '');
	                suffix = suffix.replace('http://127.0.0.1:8888', '');
	                return 'http://192.168.1.3:8888' + suffix;
	              } else if (url.indexOf('http') !== 0) {
	                return 'http://192.168.1.3:8888' + url;
	              }
	              return url;
	            }

	            image = normalizeImage(image);
	            image2 = normalizeImage(image2);

	            return {
	              id: item.id,
	              name: item.name,
	              price: item.price,
	              sales: item.sales || item.total_sales || 0,
	              image: image,
	              image2: image2,
	              desc: desc,
	            };
	          });

	          // 出于安全考虑，再截断一次，确保最多只展示 3 个
	          if (productList.length > 3) {
	            productList = productList.slice(0, 3);
	          }
	        }
	        that.setData({ products: productList });

        // 轮播图
        let bannerList = [];
        if (bannersData && bannersData.length) {
          const mappedBanners = bannersData
            .filter(function (b) {
              return !!b.image;
            })
            .map(function (b) {
              var image = b.image || '';
              if (image) {
                if (
                  image.indexOf('http://localhost:8888') === 0 ||
                  image.indexOf('http://127.0.0.1:8888') === 0
                ) {
                  var suffix2 = image.replace('http://localhost:8888', '');
                  suffix2 = suffix2.replace('http://127.0.0.1:8888', '');
                  image = 'http://192.168.1.3:8888' + suffix2;
                } else if (image.indexOf('http') !== 0) {
                  image = 'http://192.168.1.3:8888' + image;
                }
              }
              return {
                id: b.id,
                image: image,
                title: b.title || '',
                category: 'banner',
                link: b.link || '',
                link_type: b.link_type || 'none',
              };
            });
          if (mappedBanners.length) {
            bannerList = mappedBanners;
          }
        }
        that.setData({ banners: bannerList });

        // 首页服务条数据
        if (homeServicesData && homeServicesData.length) {
          var serviceNotice = null;
          var serviceTags = [];
          homeServicesData.forEach(function (item) {
            if (item.type === 'notice' && !serviceNotice) {
              serviceNotice = item;
            } else if (item.type === 'tag') {
              serviceTags.push(item);
            }
          });
          that.setData({ serviceNotice, serviceTags });
        }

        // 活动专区分类：从公共分类树中取前几个一级分类
        if (categoryTree && categoryTree.length) {
          var activityCategories = categoryTree.slice(0, 6).map(function (cat) {
            return {
              id: cat.id,
              name: cat.name,
              image: cat.image || '',
            };
          });
          that.setData({ activityCategories: activityCategories });
        }

        // 活动主题专区（口碑生活专区 / 服饰专区）
          if (homeActivitiesData) {
            var lifeSection = null;
            var fashionSection = null;
            var discountSection = null;

            if (
            homeActivitiesData.lifeSection &&
            homeActivitiesData.lifeSection.products &&
            homeActivitiesData.lifeSection.products.length
          ) {
            var lifeProducts = homeActivitiesData.lifeSection.products.map(function (item) {
              var image2 = (item.images && item.images[0]) || item.image || '';
              if (image2) {
                if (
                  image2.indexOf('http://localhost:8888') === 0 ||
                  image2.indexOf('http://127.0.0.1:8888') === 0
                ) {
                  var suffix3 = image2.replace('http://localhost:8888', '');
                  suffix3 = suffix3.replace('http://127.0.0.1:8888', '');
                  image2 = 'http://192.168.1.3:8888' + suffix3;
                } else if (image2.indexOf('http') !== 0) {
                  image2 = 'http://192.168.1.3:8888' + image2;
                }
              }
              return {
                id: item.id,
                name: item.name,
                price: item.price,
                sales: item.sales || item.total_sales || 0,
                image: image2,
              };
            });

            lifeSection = {
              title:
                (homeActivitiesData.lifeSection && homeActivitiesData.lifeSection.title) ||
                '口碑生活专区',
              subtitle:
                (homeActivitiesData.lifeSection && homeActivitiesData.lifeSection.subtitle) ||
                '人气好货限时秒杀',
              products: lifeProducts,
            };
          }

          if (
            homeActivitiesData.fashionSection &&
            homeActivitiesData.fashionSection.products &&
            homeActivitiesData.fashionSection.products.length
          ) {
            var fashionProducts = homeActivitiesData.fashionSection.products.map(function (item) {
              var image3 = (item.images && item.images[0]) || item.image || '';
              if (image3) {
                if (
                  image3.indexOf('http://localhost:8888') === 0 ||
                  image3.indexOf('http://127.0.0.1:8888') === 0
                ) {
                  var suffix4 = image3.replace('http://localhost:8888', '');
                  suffix4 = suffix4.replace('http://127.0.0.1:8888', '');
                  image3 = 'http://192.168.1.3:8888' + suffix4;
                } else if (image3.indexOf('http') !== 0) {
                  image3 = 'http://192.168.1.3:8888' + image3;
                }
              }
              return {
                id: item.id,
                name: item.name,
                price: item.price,
                sales: item.sales || item.total_sales || 0,
                image: image3,
              };
            });

            fashionSection = {
              title:
                (homeActivitiesData.fashionSection &&
                  homeActivitiesData.fashionSection.title) || '服饰专区',
              subtitle:
                (homeActivitiesData.fashionSection &&
                  homeActivitiesData.fashionSection.subtitle) || '焕新你的衣橱',
              products: fashionProducts,
            };
          }

            // 第三个固定分区：限时优惠专区（由 type = 'discount' 的活动驱动）
            if (
              homeActivitiesData.discountSection &&
              homeActivitiesData.discountSection.products &&
              homeActivitiesData.discountSection.products.length
            ) {
              var discountProducts = homeActivitiesData.discountSection.products.map(function (item) {
                var image5 = (item.images && item.images[0]) || item.image || '';
                if (image5) {
                  if (
                    image5.indexOf('http://localhost:8888') === 0 ||
                    image5.indexOf('http://127.0.0.1:8888') === 0
                  ) {
                    var suffix5 = image5.replace('http://localhost:8888', '');
                    suffix5 = suffix5.replace('http://127.0.0.1:8888', '');
                    image5 = 'http://192.168.1.3:8888' + suffix5;
                  } else if (image5.indexOf('http') !== 0) {
                    image5 = 'http://192.168.1.3:8888' + image5;
                  }
                }
                return {
                  id: item.id,
                  name: item.name,
                  price: item.price,
                  sales: item.sales || item.total_sales || 0,
                  image: image5,
                };
              });

              discountSection = {
                title:
                  (homeActivitiesData.discountSection &&
                    homeActivitiesData.discountSection.title) || '限时优惠专区',
                subtitle:
                  (homeActivitiesData.discountSection &&
                    homeActivitiesData.discountSection.subtitle) || '限时优惠，先到先得',
                products: discountProducts,
              };
            }

            if (lifeSection || fashionSection || discountSection) {
              that.setData({
                lifeSection: lifeSection,
                fashionSection: fashionSection,
                discountSection: discountSection,
              });
          }
        }

        // 统一折扣结构
        that.loadDiscounts();
      })
      .finally(function () {
        try {
          wx.hideLoading();
        } catch (e) {}
      });
  },

  // 折扣活动：当前后端没有 /discounts 接口，这里仅在前端统一一下价格结构
  loadDiscounts() {
    const baseList = this.data.products || [];
    const enhanced = baseList.map(function (p) {
      return Object.assign({}, p, {
        originalPrice: p.price,
        finalPrice: p.price,
        hasDiscount: false,
      });
    });
    this.setData({ products: enhanced });
  },

  goHome() {
    wx.pageScrollTo({ scrollTop: 0, duration: 300 });
  },

  goToProductList() {
    wx.reLaunch({ url: '/pages/product-list/index' });
  },

  goToCart() {
    wx.reLaunch({ url: '/pages/cart/index' });
  },

  goToProfile() {
    wx.reLaunch({ url: '/pages/profile/index' });
  },

  onBannerTap(e) {
    const dataset = e.currentTarget.dataset || {};
    const linkType = dataset.linkType || dataset.link_type || '';
    const link = dataset.link || '';
    if (link && linkType === 'page') {
      wx.navigateTo({ url: link });
      return;
    }
    const category = dataset.category;
    if (category) {
      wx.reLaunch({ url: `/pages/product-list/index?category=${category}` });
    }
  },

  // 顶部“平台资质公示”点击
  onServiceNoticeTap() {
    const item = this.data.serviceNotice;
    if (!item) return;
    this._handleServiceItemTap(item);
  },

  // 右侧服务标签点击
  onServiceTagTap(e) {
    const item = e.currentTarget.dataset.item;
    if (!item) return;
    this._handleServiceItemTap(item);
  },

  _handleServiceItemTap(item) {
    const linkType = item.link_type || item.linkType || 'none';
    const link = item.link || '';
    if (!link || linkType === 'none') return;
    if (linkType === 'page') {
      wx.navigateTo({ url: link });
    } else if (linkType === 'url') {
      // 这里可以跳转到通用 webview 页面
      wx.navigateTo({ url: `/pages/webview/index?url=${encodeURIComponent(link)}` });
    }
  },

  onProductTap(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/product-detail/index?id=${id}` });
  },

  // 活动专区分类点击：跳转到商品列表并按分类筛选
  onActivityCategoryTap(e) {
    const id = e.currentTarget.dataset.id;
    if (!id) return;
    wx.reLaunch({ url: `/pages/product-list/index?category=${id}` });
  },
});
