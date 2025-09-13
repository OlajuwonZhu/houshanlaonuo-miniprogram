const app = getApp()

Page({
  data: {
    categories: [],
    products: [],
    selectedCategoryId: null,
    page: 1,
    pageSize: 10,
    hasMore: true,
    loading: false,
    keyword: '',
    showSearch: false
  },

  onLoad() {
    this.loadCategories();
    this.loadProducts(true);
  },

  onShow() {
    // 每次显示页面时刷新数据
    this.loadProducts(true);
  },

  onPullDownRefresh() {
    this.refreshData();
  },

  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.loadProducts(false);
    }
  },

  // 加载商品分类
  loadCategories() {
    wx.request({
      url: `${app.globalData.baseUrl}/products/categories`,
      method: 'GET',
      success: (res) => {
        if (res.statusCode === 200 && res.data.code === 200) {
          this.setData({
            categories: res.data.data
          });
        }
      },
      fail: (err) => {
        console.error('加载分类失败:', err);
      }
    });
  },

  // 加载商品列表
  loadProducts(reset = false) {
    if (this.data.loading) return;

    this.setData({ loading: true });

    const page = reset ? 0 : this.data.page - 1;

    // 构建请求参数，过滤掉null值
    const params = {
      page: page,
      size: this.data.pageSize
    };
    
    if (this.data.selectedCategoryId && this.data.selectedCategoryId !== 'all') {
      params.categoryId = this.data.selectedCategoryId;
    }
    
    if (this.data.keyword && this.data.keyword.trim()) {
      params.keyword = this.data.keyword.trim();
    }

    wx.request({
      url: `${app.globalData.baseUrl}/products`,
      method: 'GET',
      data: params,
      success: (res) => {
        if (res.statusCode === 200 && res.data.code === 200) {
          const responseData = res.data.data;
          const newProducts = responseData.content || [];
          
          // 处理商品数据
          newProducts.forEach(product => {
            if (product.imageUrls) {
              try {
                product.images = JSON.parse(product.imageUrls);
              } catch (e) {
                product.images = [];
              }
            } else {
              product.images = [];
            }
            
            // 格式化价格
            product.formattedPrice = `¥${product.price}`;
          });

          this.setData({
            products: reset ? newProducts : [...this.data.products, ...newProducts],
            hasMore: newProducts.length === this.data.pageSize,
            page: reset ? 2 : this.data.page + 1,
            loading: false
          });

          if (reset) {
            wx.stopPullDownRefresh();
          }
        }
      },
      fail: (err) => {
        console.error('加载商品失败:', err);
        wx.showToast({
          title: '加载失败',
          icon: 'error'
        });
        this.setData({ loading: false });
      }
    });
  },

  // 刷新数据
  refreshData() {
    this.loadCategories();
    this.loadProducts(true);
  },

  // 选择分类
  selectCategory(e) {
    const categoryId = e.currentTarget.dataset.id;
    this.setData({
      selectedCategoryId: categoryId === this.data.selectedCategoryId ? null : categoryId,
      page: 1
    });
    this.loadProducts(true);
  },

  // 显示搜索
  showSearchBar() {
    this.setData({ showSearch: true });
  },

  // 隐藏搜索
  hideSearchBar() {
    this.setData({ 
      showSearch: false,
      keyword: ''
    });
    this.loadProducts(true);
  },

  // 搜索输入
  onSearchInput(e) {
    this.setData({
      keyword: e.detail.value
    });
  },

  // 执行搜索
  performSearch() {
    this.setData({ page: 1 });
    this.loadProducts(true);
  },

  // 查看商品详情
  viewProduct(e) {
    const productId = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/product/product?id=${productId}`
    });
  },

  // 加入购物车
  addToCart(e) {
    const productId = e.currentTarget.dataset.id;
    const product = this.data.products.find(p => p.id === productId);
    
    if (!product) return;

    if (product.stockQuantity <= 0) {
      wx.showToast({
        title: '商品已售罄',
        icon: 'none'
      });
      return;
    }

    // 这里可以实现购物车功能，暂时直接跳转到商品详情页
    this.viewProduct(e);
  }
})
