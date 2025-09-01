const app = getApp();

Page({
  data: {
    userInfo: null,
    stats: {
      memberCount: 0,
      publicationCount: 0,
      eventCount: 0
    }
  },

  onLoad() {
    this.setData({
      userInfo: app.globalData.userInfo
    });
    this.loadStats();
  },

  onShow() {
    this.setData({
      userInfo: app.globalData.userInfo
    });
  },

  async handleLogin() {
    wx.showLoading({
      title: '登录中...'
    });

    try {
      await app.login();
      this.setData({
        userInfo: app.globalData.userInfo
      });
      wx.showToast({
        title: '登录成功',
        icon: 'success'
      });
    } catch (error) {
      wx.showToast({
        title: '登录失败',
        icon: 'error'
      });
    } finally {
      wx.hideLoading();
    }
  },

  loadStats() {
    wx.request({
      url: `${app.globalData.baseUrl}/stats/overview`,
      header: app.globalData.token ? {
        'Authorization': `Bearer ${app.globalData.token}`
      } : {},
      success: (res) => {
        if (res.statusCode === 200) {
          this.setData({
            stats: res.data
          });
        }
      }
    });
  },

  navigateToPublications() {
    wx.navigateTo({
      url: '/pages/publications/publications'
    });
  },

  navigateToHistory() {
    wx.navigateTo({
      url: '/pages/history/history'
    });
  },

  navigateToFreshmen() {
    wx.navigateTo({
      url: '/pages/freshmen/freshmen'
    });
  },

  navigateToSummer() {
    wx.navigateTo({
      url: '/pages/summer/summer'
    });
  },

  navigateToAssociation() {
    wx.navigateTo({
      url: '/pages/association/association'
    });
  }
});
