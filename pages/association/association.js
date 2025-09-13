const app = getApp();

Page({
  data: {
    associationInfo: [],
    isLoggedIn: false,
    canEdit: false,
    touchStartX: 0,
    touchStartY: 0,
    currentSwipeIndex: -1
  },

  onLoad() {
    this.setData({
      isLoggedIn: app.globalData.isLoggedIn
    });
    this.loadAssociationInfo();
  },

  onShow() {
    this.setData({
      isLoggedIn: app.globalData.isLoggedIn
    });
    this.loadAssociationInfo();
  },

  loadAssociationInfo() {
    wx.request({
      url: `${app.globalData.baseUrl}/association/info`,
      header: app.globalData.token ? {
        'Authorization': `Bearer ${app.globalData.token}`
      } : {},
      success: (res) => {
        if (res.statusCode === 200) {
          const infoList = res.data.data || [];
          
          // 处理每个协会信息项
          infoList.forEach(info => {
            // 格式化更新时间
            if (info.updatedAt) {
              info.updatedAt = this.formatDateTime(info.updatedAt);
            }
            
            // 检查当前用户是否可以编辑此信息
            const currentUserId = app.globalData.userInfo?.id;
            const updatedById = info.updatedBy?.id;
            info.canEdit = this.data.isLoggedIn && currentUserId && currentUserId === updatedById;
          });
          
          this.setData({
            associationInfo: infoList
          });
        }
      }
    });
  },

  addInfo(e) {
    if (!this.data.isLoggedIn) {
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      });
      return;
    }
    
    const type = e.currentTarget.dataset.type;
    wx.navigateTo({
      url: `/pages/edit/edit?type=association&infoType=${type}`
    });
  },

  editInfo(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/edit/edit?type=association&id=${id}`
    });
  },

  playSong(e) {
    const url = e.currentTarget.dataset.url;
    if (!url) {
      wx.showToast({
        title: '暂无音频文件',
        icon: 'none'
      });
      return;
    }
    
    // 播放音频
    const audioContext = wx.createInnerAudioContext();
    audioContext.src = url;
    audioContext.play();
    
    audioContext.onPlay(() => {
      wx.showToast({
        title: '开始播放',
        icon: 'success'
      });
    });
    
    audioContext.onError((res) => {
      wx.showToast({
        title: '播放失败',
        icon: 'error'
      });
    });
  },

  // 滑动相关方法
  onTouchStart(e) {
    this.setData({
      touchStartX: e.touches[0].clientX,
      touchStartY: e.touches[0].clientY
    });
  },

  onTouchMove(e) {
    const index = e.currentTarget.dataset.index;
    const touchX = e.touches[0].clientX;
    const touchY = e.touches[0].clientY;
    const deltaX = touchX - this.data.touchStartX;
    const deltaY = touchY - this.data.touchStartY;

    // 判断是否为水平滑动
    if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 10) {
      const offset = Math.max(-160, Math.min(0, deltaX));
      const key = `associationInfo[${index}].swipeOffset`;
      const swipingKey = `associationInfo[${index}].swiping`;
      
      this.setData({
        [key]: offset,
        [swipingKey]: true,
        currentSwipeIndex: index
      });
    }
  },

  onTouchEnd(e) {
    const index = e.currentTarget.dataset.index;
    const touchX = e.changedTouches[0].clientX;
    const deltaX = touchX - this.data.touchStartX;
    
    let finalOffset = 0;
    if (deltaX < -80) {
      finalOffset = -160; // 显示操作按钮
    }
    
    const key = `associationInfo[${index}].swipeOffset`;
    const swipingKey = `associationInfo[${index}].swiping`;
    
    this.setData({
      [key]: finalOffset,
      [swipingKey]: false
    });
  },

  resetSwipe() {
    if (this.data.currentSwipeIndex >= 0) {
      const key = `associationInfo[${this.data.currentSwipeIndex}].swipeOffset`;
      this.setData({
        [key]: 0,
        currentSwipeIndex: -1
      });
    }
  },

  // 删除协会信息
  deleteInfo(e) {
    const id = e.currentTarget.dataset.id;
    const index = e.currentTarget.dataset.index;
    
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这条协会信息吗？',
      success: (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '删除中...' });
          
          wx.request({
            url: `${app.globalData.baseUrl}/association/info/${id}`,
            method: 'DELETE',
            header: {
              'Authorization': `Bearer ${app.globalData.token}`
            },
            success: (res) => {
              wx.hideLoading();
              if (res.data.code === 200) {
                wx.showToast({ title: '删除成功', icon: 'success' });
                this.loadAssociationInfo(); // 重新加载数据
              } else {
                wx.showToast({ title: res.data.message || '删除失败', icon: 'none' });
              }
            },
            fail: () => {
              wx.hideLoading();
              wx.showToast({ title: '网络错误', icon: 'none' });
            }
          });
        }
      }
    });
  },

  // 格式化日期时间为 yyyy-MM-dd HH:mm:ss 格式
  formatDateTime(dateString) {
    if (!dateString) return '';
    
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  }
});
