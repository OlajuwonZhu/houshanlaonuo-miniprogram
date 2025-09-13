const app = getApp();

Page({
  data: {
    publications: [],
    years: [],
    selectedYear: 0,
    page: 1,
    pageSize: 10,
    hasMore: true,
    isLoggedIn: false,
    canEdit: false
  },

  onLoad() {
    console.log('会刊页面加载开始');
    console.log('baseUrl:', app.globalData.baseUrl);
    this.setData({
      isLoggedIn: app.globalData.isLoggedIn
    });
    this.loadYears();
    this.loadPublications();
  },

  onShow() {
    this.setData({
      isLoggedIn: app.globalData.isLoggedIn
    });
  },

  loadYears() {
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let year = currentYear; year >= 1994; year--) {
      years.push(year);
    }
    this.setData({ years });
  },

  loadPublications(reset = false) {
    if (reset) {
      this.setData({
        publications: [],
        page: 1,
        hasMore: true
      });
    }

    console.log('开始加载会刊数据...');
    console.log('请求URL:', `${app.globalData.baseUrl}/publications`);
    console.log('请求参数:', {
      page: this.data.page,
      size: this.data.pageSize,
      year: this.data.selectedYear || null
    });

    wx.request({
      url: `${app.globalData.baseUrl}/publications`,
      method: 'GET',
      data: {
        page: this.data.page - 1,
        size: this.data.pageSize,
        year: this.data.selectedYear || null
      },
      header: {
        'Content-Type': 'application/json',
        ...(app.globalData.token ? {
          'Authorization': `Bearer ${app.globalData.token}`
        } : {})
      },
      success: (res) => {
        console.log('API响应成功:', res);
        if (res.statusCode === 200) {
          const responseData = res.data;
          console.log('完整响应数据:', responseData);
          
          // 检查响应数据结构
          let newPublications = [];
          if (responseData && responseData.data) {
            if (responseData.data.content) {
              // 分页响应格式
              newPublications = responseData.data.content;
            } else if (Array.isArray(responseData.data)) {
              // 数组响应格式
              newPublications = responseData.data;
            }
          }
          
          console.log('解析后的会刊数据:', newPublications);
          this.setData({
            publications: reset ? newPublications : [...this.data.publications, ...newPublications],
            hasMore: newPublications.length === this.data.pageSize,
            page: this.data.page + 1
          });
        } else {
          console.error('API响应错误:', res);
          wx.showToast({
            title: `请求失败: ${res.statusCode}`,
            icon: 'error'
          });
        }
      },
      fail: (err) => {
        console.error('API请求失败:', err);
        console.error('错误详情:', JSON.stringify(err));
        wx.showToast({
          title: '网络请求失败',
          icon: 'error'
        });
      }
    });
  },

  selectYear(e) {
    const year = parseInt(e.currentTarget.dataset.year);
    console.log('选择年份:', year);
    this.setData({ selectedYear: year });
    this.loadPublications(true);
  },

  loadMore() {
    this.loadPublications();
  },

  downloadPublication(e) {
    const id = e.currentTarget.dataset.id;
    wx.showLoading({
      title: '准备下载...'
    });

    wx.request({
      url: `${app.globalData.baseUrl}/publications/download/${id}`,
      header: app.globalData.token ? {
        'Authorization': `Bearer ${app.globalData.token}`
      } : {},
      success: (res) => {
        if (res.statusCode === 200) {
          const downloadUrl = res.data.data;
          wx.downloadFile({
            url: downloadUrl,
            success: (downloadRes) => {
              wx.openDocument({
                filePath: downloadRes.tempFilePath,
                success: () => {
                  wx.showToast({
                    title: '下载成功',
                    icon: 'success'
                  });
                }
              });
            },
            fail: () => {
              wx.showToast({
                title: '下载失败',
                icon: 'error'
              });
            }
          });
        }
      },
      complete: () => {
        wx.hideLoading();
      }
    });
  },

  previewPublication(e) {
    const url = e.currentTarget.dataset.url;
    wx.showModal({
      title: '提示',
      content: '是否要在浏览器中预览PDF？',
      success: (res) => {
        if (res.confirm) {
          wx.navigateTo({
            url: `/pages/webview/webview?url=${encodeURIComponent(url)}`
          });
        }
      }
    });
  },

  addPublication() {
    if (!this.data.isLoggedIn) {
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      });
      return;
    }
    
    wx.navigateTo({
      url: '/pages/edit/edit?type=publication'
    });
  },

  editPublication(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/edit/edit?type=publication&id=${id}`
    });
  },

  deletePublication(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这份会刊吗？',
      success: (res) => {
        if (res.confirm) {
          this.performDelete(id);
        }
      }
    });
  },

  performDelete(id) {
    wx.request({
      url: `${app.globalData.baseUrl}/publications/${id}`,
      method: 'DELETE',
      header: {
        'Authorization': `Bearer ${app.globalData.token}`
      },
      success: (res) => {
        if (res.statusCode === 200) {
          wx.showToast({
            title: '删除成功',
            icon: 'success'
          });
          this.loadPublications(true);
        } else {
          wx.showToast({
            title: '删除失败',
            icon: 'error'
          });
        }
      }
    });
  },

  formatFileSize(bytes) {
    if (!bytes) return '未知';
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  }
});
