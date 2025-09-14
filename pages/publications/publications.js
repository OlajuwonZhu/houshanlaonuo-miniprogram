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
    canEdit: false,
    // 滑动相关数据
    touchStartX: 0,
    touchStartY: 0,
    currentSwipeIndex: -1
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
    
    // 检查是否需要刷新数据（从编辑页面返回时）
    if (app.globalData.needRefreshPublications) {
      console.log('检测到需要刷新会刊列表');
      this.loadPublications(true);
      app.globalData.needRefreshPublications = false;
    }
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
          
          // 检查每个会刊是否有ID
          newPublications.forEach((item, index) => {
            console.log(`Publication ${index}:`, {
              id: item.id,
              title: item.title,
              hasId: !!item.id
            });
          });
          
          // 处理会刊数据，添加权限检查和格式化时间
          const processedPublications = newPublications.map(item => {
            console.log('Processing publication:', item.title);
            console.log('uploadedBy:', item.uploadedBy);
            console.log('current userId:', app.globalData.userId);
            console.log('isLoggedIn:', app.globalData.isLoggedIn);
            console.log('isAdmin:', app.globalData.isAdmin);
            console.log('app.globalData full:', app.globalData);
            
            const canEdit = app.globalData.isLoggedIn && (
              (item.uploadedBy && item.uploadedBy.id === app.globalData.userId) || 
              app.globalData.isAdmin
            );
            
            // 临时：让所有登录用户都能看到编辑按钮来测试滑动功能
            const tempCanEdit = app.globalData.isLoggedIn;
            
            console.log('canEdit result:', canEdit, 'tempCanEdit:', tempCanEdit);
            console.log('Permission debug:', {
              isLoggedIn: app.globalData.isLoggedIn,
              currentUserId: app.globalData.userId,
              uploaderId: item.uploadedBy ? item.uploadedBy.id : null,
              isAdmin: app.globalData.isAdmin,
              finalCanEdit: tempCanEdit
            });
            
            return {
              ...item,
              canEdit: tempCanEdit, // 临时使用这个来测试
              updatedAt: this.formatDateTime(item.updatedAt),
              swipeOffset: 0,
              swiping: false
            };
          });
          
          this.setData({
            publications: reset ? processedPublications : [...this.data.publications, ...processedPublications],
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
          const downloadUrl = res.data.data.downloadUrl;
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
    console.log('预览PDF:', url);
    
    if (!url) {
      wx.showToast({
        title: 'PDF链接无效',
        icon: 'none'
      });
      return;
    }

    wx.showLoading({
      title: '准备预览...'
    });

    // 先下载文件到本地临时目录
    wx.downloadFile({
      url: url,
      success: (res) => {
        console.log('PDF下载成功:', res);
        wx.hideLoading();
        
        if (res.statusCode === 200) {
          // 使用微信小程序原生PDF预览
          wx.openDocument({
            filePath: res.tempFilePath,
            fileType: 'pdf',
            success: () => {
              console.log('PDF预览成功');
            },
            fail: (err) => {
              console.error('PDF预览失败:', err);
              wx.showModal({
                title: '预览失败',
                content: '无法预览PDF文件，是否下载到本地？',
                success: (modalRes) => {
                  if (modalRes.confirm) {
                    this.downloadPublication(e);
                  }
                }
              });
            }
          });
        } else {
          wx.showToast({
            title: '文件下载失败',
            icon: 'none'
          });
        }
      },
      fail: (err) => {
        console.error('PDF下载失败:', err);
        wx.hideLoading();
        wx.showToast({
          title: '网络错误，请重试',
          icon: 'none'
        });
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
    this.resetSwipe();
    wx.navigateTo({
      url: `/pages/edit/edit?type=publication&id=${id}`
    });
  },

  deletePublication(e) {
    const id = e.currentTarget.dataset.id;
    this.resetSwipe();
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
          // 删除成功后直接刷新列表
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
  },

  formatDateTime(dateTimeStr) {
    if (!dateTimeStr) return '未知';
    try {
      const date = new Date(dateTimeStr);
      const now = new Date();
      const diff = now - date;
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      
      if (days === 0) {
        const hours = Math.floor(diff / (1000 * 60 * 60));
        if (hours === 0) {
          const minutes = Math.floor(diff / (1000 * 60));
          return minutes <= 0 ? '刚刚' : `${minutes}分钟前`;
        }
        return `${hours}小时前`;
      } else if (days < 7) {
        return `${days}天前`;
      } else {
        return date.toLocaleDateString('zh-CN');
      }
    } catch (e) {
      return '未知';
    }
  },

  // 滑动交互方法
  onTouchStart(e) {
    const touch = e.touches[0];
    this.setData({
      touchStartX: touch.clientX,
      touchStartY: touch.clientY
    });
  },

  onTouchMove(e) {
    const touch = e.touches[0];
    const index = e.currentTarget.dataset.index;
    const deltaX = touch.clientX - this.data.touchStartX;
    const deltaY = touch.clientY - this.data.touchStartY;
    
    if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 10) {
      const publications = this.data.publications;
      const maxOffset = -120;
      
      let offset = deltaX;
      if (offset > 0) offset = 0;
      if (offset < maxOffset) offset = maxOffset;
      
      publications[index].swipeOffset = offset;
      publications[index].swiping = true;
      
      publications.forEach((item, i) => {
        if (i !== index) {
          item.swipeOffset = 0;
          item.swiping = false;
        }
      });
      
      this.setData({
        publications: publications,
        currentSwipeIndex: index
      });
    }
  },

  onTouchEnd(e) {
    const index = e.currentTarget.dataset.index;
    const publications = this.data.publications;
    const currentOffset = publications[index].swipeOffset || 0;
    
    const threshold = -60;
    let finalOffset = 0;
    
    if (currentOffset < threshold) {
      finalOffset = -120;
    } else {
      finalOffset = 0;
    }
    
    publications[index].swipeOffset = finalOffset;
    publications[index].swiping = false;
    
    this.setData({
      publications: publications,
      currentSwipeIndex: finalOffset === 0 ? -1 : index
    });
  },

  resetSwipe() {
    const publications = this.data.publications;
    publications.forEach(item => {
      item.swipeOffset = 0;
      item.swiping = false;
    });
    this.setData({
      publications: publications,
      currentSwipeIndex: -1
    });
  }
});
