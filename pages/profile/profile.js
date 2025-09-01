const app = getApp();

Page({
  data: {
    userInfo: null,
    myPostsCount: 0,
    myCommentsCount: 0
  },

  onLoad() {
    this.loadUserInfo();
  },

  onShow() {
    this.loadUserInfo();
  },

  loadUserInfo() {
    if (app.globalData.userInfo) {
      this.setData({
        userInfo: app.globalData.userInfo
      });
      this.loadUserStats();
    }
  },

  loadUserStats() {
    wx.request({
      url: `${app.globalData.baseUrl}/user/stats`,
      header: {
        'Authorization': `Bearer ${app.globalData.token}`
      },
      success: (res) => {
        if (res.statusCode === 200) {
          this.setData({
            myPostsCount: res.data.postsCount || 0,
            myCommentsCount: res.data.commentsCount || 0
          });
        }
      }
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

  editProfile() {
    wx.navigateTo({
      url: '/pages/edit/edit?type=profile'
    });
  },

  viewMyPosts() {
    wx.navigateTo({
      url: '/pages/edit/edit?type=myposts'
    });
  },

  viewMyComments() {
    wx.navigateTo({
      url: '/pages/edit/edit?type=mycomments'
    });
  },

  changePassword() {
    wx.showModal({
      title: '功能开发中',
      content: '密码修改功能正在开发中，敬请期待！',
      showCancel: false
    });
  },

  about() {
    wx.showModal({
      title: '关于后山老诺',
      content: '版本：1.0.0\n开发者：山诺会技术团队\n联系邮箱：senol@example.com',
      showCancel: false
    });
  },

  logout() {
    wx.showModal({
      title: '确认退出',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          app.logout();
          this.setData({
            userInfo: null,
            myPostsCount: 0,
            myCommentsCount: 0
          });
          wx.showToast({
            title: '已退出登录',
            icon: 'success'
          });
        }
      }
    });
  }
});
