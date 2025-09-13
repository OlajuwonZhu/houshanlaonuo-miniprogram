const app = getApp()

Page({
  data: {
    productId: null,
    product: null,
    selectedSpecs: {},
    quantity: 1,
    currentImageIndex: 0,
    showSpecModal: false,
    specifications: null
  },

  onLoad(options) {
    if (options.id) {
      this.setData({ productId: options.id });
      this.loadProductDetail();
    }
  },

  // 加载商品详情
  loadProductDetail() {
    wx.request({
      url: `${app.globalData.baseUrl}/products/${this.data.productId}`,
      method: 'GET',
      success: (res) => {
        if (res.statusCode === 200 && res.data.code === 200) {
          const product = res.data.data;
          
          // 处理图片
          if (product.imageUrls) {
            try {
              product.images = JSON.parse(product.imageUrls);
            } catch (e) {
              product.images = [];
            }
          } else {
            product.images = [];
          }

          // 处理规格
          if (product.specifications) {
            try {
              product.specs = JSON.parse(product.specifications);
            } catch (e) {
              product.specs = {};
            }
          } else {
            product.specs = {};
          }

          product.formattedPrice = `¥${product.price}`;
          
          this.setData({ 
            product,
            specifications: product.specs
          });
        }
      },
      fail: (err) => {
        console.error('加载商品详情失败:', err);
        wx.showToast({
          title: '加载失败',
          icon: 'error'
        });
      }
    });
  },

  // 切换图片
  onImageChange(e) {
    this.setData({
      currentImageIndex: e.detail.current
    });
  },

  // 预览图片
  previewImage(e) {
    const current = e.currentTarget.dataset.url;
    wx.previewImage({
      current: current,
      urls: this.data.product.images
    });
  },

  // 选择规格
  selectSpec(e) {
    const specType = e.currentTarget.dataset.type;
    const specValue = e.currentTarget.dataset.value;
    
    const selectedSpecs = { ...this.data.selectedSpecs };
    selectedSpecs[specType] = specValue;
    
    this.setData({ selectedSpecs });
  },

  // 增加数量
  increaseQuantity() {
    if (this.data.quantity < this.data.product.stockQuantity) {
      this.setData({
        quantity: this.data.quantity + 1
      });
    }
  },

  // 减少数量
  decreaseQuantity() {
    if (this.data.quantity > 1) {
      this.setData({
        quantity: this.data.quantity - 1
      });
    }
  },

  // 显示规格选择
  showSpecifications() {
    this.setData({ showSpecModal: true });
  },

  // 隐藏规格选择
  hideSpecifications() {
    this.setData({ showSpecModal: false });
  },

  // 立即购买
  buyNow() {
    if (this.data.product.stockQuantity <= 0) {
      wx.showToast({
        title: '商品已售罄',
        icon: 'none'
      });
      return;
    }

    // 检查是否选择了所有必需规格
    const requiredSpecs = Object.keys(this.data.specifications || {});
    const selectedSpecs = this.data.selectedSpecs;
    
    for (let spec of requiredSpecs) {
      if (!selectedSpecs[spec]) {
        wx.showToast({
          title: `请选择${spec}`,
          icon: 'none'
        });
        this.showSpecifications();
        return;
      }
    }

    // 创建订单
    this.createOrder();
  },

  // 创建订单
  createOrder() {
    const orderData = {
      items: [{
        productId: this.data.productId,
        quantity: this.data.quantity,
        specifications: JSON.stringify(this.data.selectedSpecs)
      }],
      shippingAddress: '待填写',
      shippingPhone: '待填写',
      shippingName: '待填写',
      remark: ''
    };

    wx.request({
      url: `${app.globalData.baseUrl}/orders`,
      method: 'POST',
      data: orderData,
      success: (res) => {
        if (res.statusCode === 200 && res.data.code === 200) {
          const order = res.data.data;
          wx.showModal({
            title: '订单创建成功',
            content: `订单号：${order.orderNo}\n总金额：¥${order.totalAmount}`,
            confirmText: '去支付',
            cancelText: '稍后支付',
            success: (modalRes) => {
              if (modalRes.confirm) {
                // 跳转到支付页面（暂时显示提示）
                wx.showToast({
                  title: '支付功能开发中',
                  icon: 'none'
                });
              }
            }
          });
        } else {
          wx.showToast({
            title: res.data.message || '创建订单失败',
            icon: 'error'
          });
        }
      },
      fail: (err) => {
        console.error('创建订单失败:', err);
        wx.showToast({
          title: '创建订单失败',
          icon: 'error'
        });
      }
    });
  },

  // 加入购物车
  addToCart() {
    wx.showToast({
      title: '购物车功能开发中',
      icon: 'none'
    });
  }
})
