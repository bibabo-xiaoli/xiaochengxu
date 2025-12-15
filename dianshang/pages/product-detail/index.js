const api = require('../../utils/api.js');

// product-detail.js

// 将后台返回的商品详情 HTML 中的图片地址，统一转换为小程序可访问的完整地址
function getStaticBaseUrl() {
	// 约定：API_BASE_URL 类似 http://IP:PORT/api，这里去掉 /api 得到静态资源前缀
	var base = api && api.API_BASE_URL ? api.API_BASE_URL : '';
	if (!base) return '';
	return base.replace(/\/api\/?$/, '');
}

function normalizeDetailHtml(html) {
	if (!html) return '';

	var str = String(html);
	var staticBase = getStaticBaseUrl();
	if (!staticBase) {
		// 如果没有配置 API_BASE_URL，直接返回原始内容，避免渲染异常
		return str;
	}

	// 1) 兼容后端可能返回的 localhost / 127.0.0.1 形式
	str = str.replace(/src=(["'])http:\/\/localhost:8888/gi, function (match, quote) {
		return 'src=' + quote + staticBase;
	});
	str = str.replace(/src=(["'])http:\/\/127\.0\.0\.1:8888/gi, function (match, quote) {
		return 'src=' + quote + staticBase;
	});

	// 2) 处理相对路径 /uploads/xxx -> staticBase + /uploads/xxx
	str = str.replace(/src=(["'])\/uploads\//gi, function (match, quote) {
		return 'src=' + quote + staticBase + '/uploads/';
	});

	return str;
}

Page({
	data: {
		statusBarHeight: 20,
		productId: null,
		product: null,
		detailHtml: '',
		isLoading: false,
		hasError: false,
		cartCount: 0
	},

	onLoad(options) {
		try {
			const info = wx.getSystemInfoSync();
			this.setData({ statusBarHeight: info.statusBarHeight || 20 });
		} catch (e) {}

		const id = options && (options.id || options.productId);
		if (!id && id !== 0) {
			try {
				wx.showToast({ title: '商品ID缺失', icon: 'none' });
			} catch (e) {}
			return;
		}

		this.setData({ productId: id });
		this.loadProductDetail(id);
		this.updateCartCount();
	},

	onShow() {
		// 返回详情页时，同步底部购物车角标
		this.updateCartCount();
	},

	loadProductDetail(id) {
		const that = this;

		this.setData({ isLoading: true, hasError: false });

		try {
			wx.showLoading({ title: '加载中...', mask: true });
		} catch (e) {}

		api
			.getProductDetail(id)
				.then(function (data) {
				if (!data) {
					that.setData({ product: null, hasError: true });
					return;
				}

						let images = [];
						if (data.images && data.images.length) {
							images = data.images.slice();
						} else if (data.image) {
							images = [data.image];
						}
					
						var staticBase = getStaticBaseUrl();
						images = images.map(function (img) {
							if (!img) return '';
							// 兼容 http://localhost:8888 / http://127.0.0.1:8888 以及相对路径
							if (
								img.indexOf('http://localhost:8888') === 0 ||
								img.indexOf('http://127.0.0.1:8888') === 0
							) {
								var suffix = img.replace('http://localhost:8888', '');
								suffix = suffix.replace('http://127.0.0.1:8888', '');
								return staticBase ? staticBase + suffix : img;
							}
							if (img.indexOf('http') === 0) return img;
							// 真机调试时不要使用 localhost，这里改为本机局域网 IP
							return staticBase ? staticBase + img : img;
						});

				const product = {
					id: data.id,
					name: data.name,
					description: data.description,
					price: data.price,
					original_price: data.original_price,
					stock: data.stock,
					sales: data.sales || data.total_sales || 0,
					unit: data.unit || '件',
					category_name: data.category_name || '',
						images: images
				};

					let detailHtml = data.detail_html || data.detail || data.description || '';
					detailHtml = normalizeDetailHtml(detailHtml);
				
					that.setData({ product: product, detailHtml: detailHtml });
			})
			.catch(function (err) {
				console.error('getProductDetail error', err);
				that.setData({ hasError: true });
			})
			.finally(function () {
				that.setData({ isLoading: false });
				try {
					wx.hideLoading();
					wx.stopPullDownRefresh && wx.stopPullDownRefresh();
				} catch (e) {}
			});
	},

	onPullDownRefresh() {
		const id = this.data.productId;
		if (!id && id !== 0) {
			try {
				wx.stopPullDownRefresh && wx.stopPullDownRefresh();
			} catch (e) {}
			return;
		}
		this.loadProductDetail(id);
	},

	updateCartCount() {
		let cart = [];
		try {
			cart = wx.getStorageSync('cart_items') || [];
			if (!Array.isArray(cart)) cart = [];
		} catch (e) {
			cart = [];
		}
		let total = 0;
		cart.forEach(function (item) {
			if (!item) return;
			const qty = parseInt(item.quantity, 10) || 0;
			if (qty > 0) total += qty;
		});
		this.setData({ cartCount: total });
	},

	onBuyTap() {
		const product = this.data.product;
		const id = this.data.productId;
		if (!product || (!id && id !== 0)) {
			try {
				wx.showToast({ title: '商品信息加载中', icon: 'none' });
			} catch (e) {}
			return;
		}
		wx.navigateTo({ url: `/pages/order-confirm/index?productId=${id}` });
	},

	onAddToCartTap() {
		const product = this.data.product;
		const id = this.data.productId;
		if (!product || (!id && id !== 0)) {
			try {
				wx.showToast({ title: '商品信息加载中', icon: 'none' });
			} catch (e) {}
			return;
		}

		let cart = [];
		try {
			cart = wx.getStorageSync('cart_items') || [];
			if (!Array.isArray(cart)) cart = [];
		} catch (e) {
			cart = [];
		}

		const image = (product.images && product.images[0]) || '';
		const price = Number(product.price || 0);
		const stock = Number(product.stock || 0);

		let found = false;
		cart = (cart || []).map(function (item) {
			if (!item) return item;
			const pid = item.productId || item.product_id;
			if (String(pid) === String(id)) {
				found = true;
				const currentQty = parseInt(item.quantity, 10) || 0;
				let nextQty = currentQty + 1;
				if (stock && nextQty > stock) {
					nextQty = stock;
				}
				return Object.assign({}, item, { quantity: nextQty, checked: true });
			}
			return item;
		});

		if (!found) {
			cart.push({
				productId: id,
				productName: product.name,
				productImage: image,
				price: price,
				quantity: 1,
				stock: stock,
				unit: product.unit || '件',
				checked: true
			});
		}

		try {
			wx.setStorageSync('cart_items', cart);
			wx.showToast({ title: '已加入购物车', icon: 'success' });
		} catch (e) {
			console.error('setStorage cart_items error', e);
			try {
				wx.showToast({ title: '加入购物车失败', icon: 'none' });
			} catch (e2) {}
		}

		this.updateCartCount();
	},

	onGoCartTap() {
		try {
			wx.navigateTo({ url: '/pages/cart/index' });
		} catch (e) {}
	},

	onShareAppMessage() {
		const product = this.data.product || {};
		const id = this.data.productId;
		const images = product.images || [];
		const imageUrl = images.length ? images[0] : '';
		return {
			title: product.name || '好物分享',
			path: `/pages/product-detail/index?id=${id || ''}`,
			imageUrl: imageUrl
		};
	},

	goBack() {
		try {
			wx.navigateBack();
		} catch (e) {}
	}
});
