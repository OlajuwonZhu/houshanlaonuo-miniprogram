const app = getApp();

Page({
  data: {
    events: [],
    years: [],
    selectedYear: 0,
    selectedType: '',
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
    this.setData({
      isLoggedIn: app.globalData.isLoggedIn,
      userInfo: app.globalData.userInfo
    });
    this.loadYears();
    this.loadEvents();
  },

  onShow() {
    this.setData({
      isLoggedIn: app.globalData.isLoggedIn,
      userInfo: app.globalData.userInfo
    });
    // 重新加载数据以确保列表是最新的
    this.loadEvents(true);
  },

  loadYears() {
    // 生成1994年到当前年份的年份列表
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let year = currentYear; year >= 1994; year--) {
      years.push(year);
    }
    this.setData({ years });
  },

  loadEvents(reset = false) {
    if (reset) {
      this.setData({
        events: [],
        page: 1,
        hasMore: true
      });
    }

    wx.request({
      url: `${app.globalData.baseUrl}/history/events`,
      data: {
        page: this.data.page - 1,
        size: this.data.pageSize,
        year: this.data.selectedYear || null,
        type: this.data.selectedType || null
      },
      header: app.globalData.token ? {
        'Authorization': `Bearer ${app.globalData.token}`
      } : {},
      success: (res) => {
        console.log('历史事件API响应:', res.data);
        if (res.statusCode === 200 && res.data.code === 200) {
          // 正确解析分页数据结构
          const pageData = res.data.data;
          const newEvents = pageData.content || [];
          
          // 解析每个事件的图片数据和权限
          const processedEvents = newEvents.map(event => {
            const processedEvent = { ...event };
            
            // 格式化更新时间
            if (event.updatedAt) {
              processedEvent.updatedAt = this.formatDateTime(event.updatedAt);
            }
            
            // 解析imageUrls JSON字符串
            if (event.imageUrls) {
              try {
                const imageUrls = typeof event.imageUrls === 'string' 
                  ? JSON.parse(event.imageUrls) 
                  : event.imageUrls;
                
                // 转换相对URL为完整URL
                const fullImageUrls = Array.isArray(imageUrls) 
                  ? imageUrls.map(url => {
                      if (url && url.startsWith('/api/files/')) {
                        const fullUrl = `${app.globalData.baseUrl.replace('/api', '')}${url}`;
                        console.log('转换历史事件图片URL:', url, '->', fullUrl);
                        return fullUrl;
                      }
                      return url;
                    }).filter(url => url && url.trim() !== '' && url !== 'null')
                  : [];
                
                processedEvent.images = fullImageUrls;
                console.log('解析图片URLs:', processedEvent.images);
              } catch (e) {
                console.error('解析图片URLs失败:', e, '原始数据:', event.imageUrls);
                processedEvent.images = [];
              }
            } else {
              processedEvent.images = [];
            }
            
            // 检查当前用户是否可以编辑此事件
            const currentUserId = app.globalData.userInfo?.id;
            const createdById = event.createdBy?.id || event.createdById;
            processedEvent.canEdit = this.data.isLoggedIn && currentUserId && currentUserId === createdById;
            
            return processedEvent;
          });
          
          console.log('处理后的事件数据:', processedEvents);
          
          this.setData({
            events: reset ? processedEvents : [...this.data.events, ...processedEvents],
            hasMore: !pageData.last, // 使用分页信息判断是否还有更多
            page: this.data.page + 1
          });
        } else {
          console.error('API响应错误:', res.data);
        }
      }
    });
  },

  selectYear(e) {
    const year = parseInt(e.currentTarget.dataset.year);
    this.setData({ selectedYear: year });
    this.loadEvents(true);
  },

  selectType(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({ selectedType: type });
    this.loadEvents(true);
  },

  loadMore() {
    this.loadEvents();
  },

  addEvent() {
    wx.navigateTo({
      url: '/pages/edit/edit?type=history'
    });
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
    
    // 只有水平滑动距离大于垂直滑动距离时才处理
    if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 10) {
      const events = this.data.events;
      const maxOffset = -120; // 最大左滑距离
      
      // 计算滑动偏移量
      let offset = deltaX;
      if (offset > 0) offset = 0; // 不允许右滑超出
      if (offset < maxOffset) offset = maxOffset; // 限制最大左滑距离
      
      // 更新当前项的滑动状态
      events[index].swipeOffset = offset;
      events[index].swiping = true;
      
      // 重置其他项的滑动状态
      events.forEach((item, i) => {
        if (i !== index) {
          item.swipeOffset = 0;
          item.swiping = false;
        }
      });
      
      this.setData({
        events: events,
        currentSwipeIndex: index
      });
    }
  },

  onTouchEnd(e) {
    const index = e.currentTarget.dataset.index;
    const events = this.data.events;
    const currentOffset = events[index].swipeOffset || 0;
    
    // 根据滑动距离决定最终状态
    const threshold = -60; // 触发阈值
    let finalOffset = 0;
    
    if (currentOffset < threshold) {
      finalOffset = -120; // 完全展开
    } else {
      finalOffset = 0; // 收回
    }
    
    // 更新最终状态
    events[index].swipeOffset = finalOffset;
    events[index].swiping = false;
    
    this.setData({
      events: events,
      currentSwipeIndex: finalOffset === 0 ? -1 : index
    });
  },

  // 重置所有滑动状态
  resetSwipe() {
    const events = this.data.events;
    events.forEach(item => {
      item.swipeOffset = 0;
      item.swiping = false;
    });
    this.setData({
      events: events,
      currentSwipeIndex: -1
    });
  },

  editEvent(e) {
    const id = e.currentTarget.dataset.id;
    const index = e.currentTarget.dataset.index;
    
    // 重置滑动状态
    this.resetSwipe();
    
    wx.navigateTo({
      url: `/pages/edit/edit?type=history&id=${id}`
    });
  },

  deleteEvent(e) {
    const id = e.currentTarget.dataset.id;
    const index = e.currentTarget.dataset.index;
    
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这个历史事件吗？',
      success: (res) => {
        if (res.confirm) {
          this.performDelete(id);
        }
        // 重置滑动状态
        this.resetSwipe();
      }
    });
  },

  performDelete(id) {
    wx.request({
      url: `${app.globalData.baseUrl}/history/events/${id}`,
      method: 'DELETE',
      header: {
        'Authorization': `Bearer ${app.globalData.token}`
      },
      success: (res) => {
        if (res.statusCode === 200 && res.data.code === 200) {
          wx.showToast({
            title: '删除成功',
            icon: 'success'
          });
          this.loadEvents(true);
        } else {
          const errorMsg = res.data?.message || '删除失败';
          wx.showToast({
            title: errorMsg,
            icon: 'none',
            duration: 2000
          });
        }
      },
      fail: (err) => {
        console.error('删除历史事件失败:', err);
        wx.showToast({
          title: '网络错误',
          icon: 'error'
        });
      }
    });
  },

  previewImage(e) {
    const urls = e.currentTarget.dataset.urls;
    const current = e.currentTarget.dataset.current;
    wx.previewImage({
      urls: urls,
      current: current
    });
  },

  getEventTypeText(type) {
    const typeMap = {
      'GENERAL': '一般事件',
      'ACTIVITY': '活动',
      'ACHIEVEMENT': '成就',
      'MILESTONE': '里程碑',
      'ANNIVERSARY': '周年纪念'
    };
    return typeMap[type] || '未知';
  },

  formatTime(timeStr) {
    const date = new Date(timeStr);
    return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')}`;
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
  },
});
