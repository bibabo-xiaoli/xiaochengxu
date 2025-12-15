const api = require('../../utils/api.js');

// 从 API 模块获取后台基础地址，用于拼接图片完整 URL
const API_BASE_URL = api.API_BASE_URL || '';

function resolveImageUrl(url) {
  if (!url) return '';
  if (url.indexOf('http') === 0) return url;
  if (!API_BASE_URL) return url;

  // API_BASE_URL 形如 http://192.168.1.3:8888/api，需要去掉末尾的 /api
  var base = API_BASE_URL;
  if (base.slice(-4) === '/api') {
    base = base.slice(0, -4);
  }
  return base + url;
}

// 模拟数据：作为接口不可用时的回退
const MOCK_CATEGORIES = [
  { id: 1, name: '所有商品' },
  { id: 2, name: '新品' },
  { id: 3, name: '摩登衣橱' },
  { id: 4, name: '为她甄选' },
  { id: 5, name: '暖意针织' },
  { id: 6, name: '摩登裤装' },
  { id: 7, name: '多元尺码' },
  { id: 8, name: '核心面料' }
];

const MOCK_SUB_CATEGORIES = [
  { name: '所有商品', img: 'https://images.unsplash.com/photo-1596870230751-ebdfce98ec42?w=300&q=80' },
  { name: '裤装', img: 'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?w=300&q=80' },
  { name: '毛衣/针织', img: 'https://images.unsplash.com/photo-1624426615256-a2751e845f95?w=300&q=80' },
  { name: '西装', img: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=300&q=80' },
  { name: '外套', img: 'https://images.unsplash.com/photo-1591047139384-d9090c5858c5?w=300&q=80' },
  { name: '连衣裙', img: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=300&q=80' },
  { name: '衬衫', img: 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?w=300&q=80' },
  { name: 'T恤', img: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=300&q=80' }
];

Page({
  data: {
    statusBarHeight: 20,
    categories: [],
    currentSubCategories: [],
    products: [], // 预留商品列表作为 fallback
    activeCategoryIndex: 0,
    selectedSubCategory: null, // 当前选中的二级分类（用于展示对应商品）
    isLoading: false
  },

  onLoad() {
    // 适配状态栏高度
    try {
      const info = wx.getSystemInfoSync();
      this.setData({ statusBarHeight: info.statusBarHeight || 20 });
    } catch (e) {}

    // 初始化为模拟数据，避免白屏
    this.setData({
      categories: MOCK_CATEGORIES,
      currentSubCategories: MOCK_SUB_CATEGORIES,
      activeCategoryIndex: 0
    });

    // 尝试加载真实分类数据
    this.loadCategoriesFromApi();
  },

  // 点击左侧一级分类
  onCategoryTap(e) {
    const index = e.currentTarget.dataset.index;
    if (index === this.data.activeCategoryIndex) return;

    const current = this.data.categories[index];
    let nextSubCategories = this.data.currentSubCategories;

    // 如果是从后台加载的分类树，则 children 中就是二级分类
    if (current && Array.isArray(current.children) && current.children.length) {
      nextSubCategories = current.children;
    }

    this.setData({
      activeCategoryIndex: index,
      currentSubCategories: nextSubCategories
    });
  },

  // 点击右侧二级分类
  onSubCategoryTap(e) {
	    const id = e.currentTarget.dataset.id;
	    const name = e.currentTarget.dataset.name || '';

	    if (!id) {
	      wx.showToast({ title: '分类信息缺失', icon: 'none' });
	      return;
	    }

	    this.loadProductsByCategory({
	      id: id,
	      name: name
	    });
	  },

	  // 根据二级分类加载商品列表
	  loadProductsByCategory(subCategory) {
	    if (!subCategory || !subCategory.id) return;

	    const that = this;
	    this.setData({ isLoading: true });

	    api
	      .getProducts({
	        page: 1,
	        limit: 20,
	        status: 'on_sale',
	        category_id: subCategory.id
	      })
	      .then(function (productData) {
	        let productList = [];
	        if (productData && productData.list && productData.list.length) {
	          productList = productData.list.map(function (item) {
	            var image =
	              (item.images && item.images.length && item.images[0]) ||
	              item.image ||
	              '';
	            image = resolveImageUrl(image);

	            return {
	              id: item.id,
	              name: item.name,
	              price: item.price,
	              image: image
	            };
	          });
	        }

	        that.setData({
	          products: productList,
	          // 清空二级分类列表，切换为当前分类下商品列表展示
	          currentSubCategories: [],
	          selectedSubCategory: {
	            id: subCategory.id,
	            name: subCategory.name || ''
	          },
	          isLoading: false
	        });
	      })
	      .catch(function (err) {
	        console.error('按分类加载商品失败', err);
	        that.setData({ isLoading: false });
	      });
	  },

	  // 点击商品（预留）
  onProductTap(e) {
    const id = e.currentTarget.dataset.id;
    if (id) {
      wx.navigateTo({ url: `/pages/product-detail/index?id=${id}` });
    }
  },

  // 从后台加载分类树
  loadCategoriesFromApi() {
    const that = this;
    this.setData({ isLoading: true });

    api.getCategoryTree()
      .then(function (tree) {
        if (Array.isArray(tree) && tree.length) {
          // 将后台分类树适配成页面需要的结构
          const categories = tree.map(function (cat) {
            const children = Array.isArray(cat.children) ? cat.children : [];
            return {
              id: cat.id,
              name: cat.name,
              // 二级分类列表
              children: children.map(function (sub) {
                var rawImage = sub.image || sub.icon || '';
                return {
                  id: sub.id,
                  name: sub.name,
                  image: resolveImageUrl(rawImage)
                };
              })
            };
          });

          const activeCategoryIndex = 0;
          const currentSubCategories =
            categories[activeCategoryIndex] && categories[activeCategoryIndex].children
              ? categories[activeCategoryIndex].children
              : [];

          that.setData({
            categories: categories,
            currentSubCategories: currentSubCategories,
            activeCategoryIndex: activeCategoryIndex,
            isLoading: false
          });
        } else {
          // 保留模拟数据
          that.setData({ isLoading: false });
        }
      })
      .catch(function (err) {
        console.error('加载分类失败', err);
        that.setData({ isLoading: false });
      });
  },

  // 底部导航
  goHome() {
    wx.reLaunch({ url: '/pages/index/index' });
  },

  goToProductList() {
    // 当前即为分类页
  },

  goToCart() {
    wx.reLaunch({ url: '/pages/cart/index' });
  },

  goToProfile() {
    wx.reLaunch({ url: '/pages/profile/index' });
  }
});
