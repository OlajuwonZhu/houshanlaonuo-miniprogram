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
    canEdit: false
  },

  onLoad() {
    this.setData({
      isLoggedIn: app.globalData.isLoggedIn
    });
    this.loadYears();
    this.loadEvents();
  },

  onShow() {
    this.setData({
      isLoggedIn: app.globalData.isLoggedIn
    });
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
        page: this.data.page,
        size: this.data.pageSize,
        year: this.data.selectedYear || null,
        type: this.data.selectedType || null
      },
      header: app.globalData.token ? {
        'Authorization': `Bearer ${app.globalData.token}`
      } : {},
      success: (res) => {
        if (res.statusCode === 200) {
          const newEvents = res.data.data || [];
          this.setData({
            events: reset ? newEvents : [...this.data.events, ...newEvents],
            hasMore: newEvents.length === this.data.pageSize,
            page: this.data.page + 1
          });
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
    if (!this.data.isLoggedIn) {
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      });
      return;
    }
    
    wx.navigateTo({
      url: '/pages/edit/edit?type=history'
    });
  },

  editEvent(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/edit/edit?type=history&id=${id}`
    });
  },

  deleteEvent(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这个历史事件吗？',
      success: (res) => {
        if (res.confirm) {
          this.performDelete(id);
        }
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
        if (res.statusCode === 200) {
          wx.showToast({
            title: '删除成功',
            icon: 'success'
          });
          this.loadEvents(true);
        } else {
          wx.showToast({
            title: '删除失败',
            icon: 'error'
          });
        }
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
  }
});
