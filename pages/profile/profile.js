const app = getApp();
const api = require('../../utils/api.js');

Page({
  data: {
    userInfo: null,
    myPostsCount: 0,
    myCommentsCount: 0,
    myGroupsCount: 0,
    myEventsCount: 0,
    isLoggedIn: false,
    isProfileComplete: false,
    viewingUserId: null, // 正在查看的用户ID
    isViewingOther: false // 是否在查看其他用户
  },

  onLoad(options) {
    // 检查是否传入了userId参数
    if (options.userId) {
      this.setData({
        viewingUserId: options.userId,
        isViewingOther: true
      });
      this.loadOtherUserInfo(options.userId);
    } else {
      this.checkLoginStatus();
    }
  },

  onShow() {
    this.checkLoginStatus();
  },

  async checkLoginStatus() {
    const token = wx.getStorageSync('token');
    if (token) {
      app.globalData.token = token;
      this.setData({ isLoggedIn: true });
      await this.loadUserInfo();
      // 在用户信息加载完成后再检查完整性
      setTimeout(() => {
        this.checkProfileComplete();
      }, 100);
    } else {
      this.setData({ 
        isLoggedIn: false,
        userInfo: null,
        isProfileComplete: false
      });
    }
  },

  async loadUserInfo() {
    try {
      const response = await new Promise((resolve, reject) => {
        wx.request({
          url: `${app.globalData.baseUrl}/user/info`,
          method: 'GET',
          header: {
            'Authorization': `Bearer ${app.globalData.token}`,
            'content-type': 'application/json'
          },
          success: (res) => {
            if (res.statusCode === 200) {
              resolve(res.data);
            } else {
              reject(res);
            }
          },
          fail: reject
        });
      });
      
      if (response.code === 200) {
        const u = response.data || {};
        u.avatarUrl = this.normalizeAvatar(u.avatarUrl);
        this.setData({ userInfo: u });
        app.globalData.userInfo = u;
        this.loadUserStats();
      }
    } catch (error) {
      console.error('加载用户信息失败:', error);
    }
  },

  async checkProfileComplete() {
    try {
      const response = await new Promise((resolve, reject) => {
        wx.request({
          url: `${app.globalData.baseUrl}/user/profile/complete`,
          method: 'GET',
          header: {
            'Authorization': `Bearer ${app.globalData.token}`,
            'content-type': 'application/json'
          },
          success: (res) => {
            if (res.statusCode === 200) {
              resolve(res.data);
            } else {
              reject(res);
            }
          },
          fail: reject
        });
      });
      
      if (response.code === 200) {
        this.setData({
          isProfileComplete: response.data
        });
      }
    } catch (error) {
      console.error('检查用户信息完整性失败:', error);
      // 如果接口调用失败，根据当前用户信息判断
      if (this.data.userInfo) {
        const isComplete = this.data.userInfo.name && 
                          this.data.userInfo.mountainName && 
                          this.data.userInfo.enrollmentYear;
        this.setData({
          isProfileComplete: isComplete
        });
      }
    }
  },

  // 加载其他用户信息
  loadOtherUserInfo(userId) {
    wx.request({
      url: `${app.globalData.baseUrl}/user/${userId}`,
      header: {
        'Authorization': `Bearer ${app.globalData.token}`
      },
      success: (res) => {
        if (res.statusCode === 200 && res.data.code === 200) {
          const userInfo = res.data.data;
          userInfo.avatarUrl = this.normalizeAvatar(userInfo.avatarUrl);
          this.setData({
            userInfo: userInfo
          });
        } else {
          wx.showToast({
            title: '用户信息加载失败',
            icon: 'none'
          });
        }
      },
      fail: (error) => {
        console.error('加载其他用户信息失败:', error);
        wx.showToast({
          title: '网络错误',
          icon: 'none'
        });
      }
    });
  },

  // 头像URL规范化
  normalizeAvatar(url) {
    if (!url) return '/images/default-avatar.png';
    if (/^wxfile:\/\//i.test(url)) return '/images/default-avatar.png';
    if (/^https?:\/\//i.test(url)) return url;
    if (url.startsWith('/')) return `${app.globalData.baseUrl.replace('/api', '')}${url}`;
    return '/images/default-avatar.png';
  },

  loadUserStats() {
    wx.request({
      url: `${app.globalData.baseUrl}/user/stats`,
      header: {
        'Authorization': `Bearer ${app.globalData.token}`
      },
      success: (res) => {
        if (res.statusCode === 200 && res.data.code === 200) {
          this.setData({
            myPostsCount: res.data.data.postCount || 0,
            myCommentsCount: res.data.data.commentCount || 0
          });
          this.loadMyGroupsCount();
          this.loadMyEventsCount();
        }
      },
      fail: (error) => {
        console.error('加载用户统计失败:', error);
      }
    });
  },

  async loadMyGroupsCount() {
    try {
      const params = { my: 'joined', page: 0, size: 1 };
      const res = await api.get('/groups', params);
      if (res && res.code === 200) {
        const d = res.data || {};
        const total = (typeof d.total === 'number') ? d.total : (typeof d.totalElements === 'number' ? d.totalElements : ((d.items || d.content || []).length || 0));
        this.setData({ myGroupsCount: total });
      }
    } catch (e) {
      console.error('加载我的小组数量失败:', e);
    }
  },

  async loadMyEventsCount() {
    try {
      const resAll = await api.events.listMySignups({ page: 0, size: 1 });
      const dAll = (resAll && resAll.code === 200) ? (resAll.data || {}) : {};
      const totalAll = (typeof dAll.total === 'number') ? dAll.total : (typeof dAll.totalElements === 'number' ? dAll.totalElements : ((dAll.items || dAll.content || []).length || 0));
      const resCanceled = await api.events.listMySignups({ status: 'CANCELED', page: 0, size: 1 });
      const dCanceled = (resCanceled && resCanceled.code === 200) ? (resCanceled.data || {}) : {};
      const totalCanceled = (typeof dCanceled.total === 'number') ? dCanceled.total : (typeof dCanceled.totalElements === 'number' ? dCanceled.totalElements : ((dCanceled.items || dCanceled.content || []).length || 0));

      const activeCount = Math.max(0, (totalAll || 0) - (totalCanceled || 0));
      this.setData({ myEventsCount: activeCount });
    } catch (e) {
      console.error('加载我的活动数量失败:', e);
    }
  },

  async handleLogin() {
    wx.showLoading({
      title: '登录中...'
    });

    try {
      // 获取微信登录code
      const loginRes = await new Promise((resolve, reject) => {
        wx.login({
          success: resolve,
          fail: reject
        });
      });
      
      // 发送到后端进行登录
      const response = await new Promise((resolve, reject) => {
        wx.request({
          url: `${app.globalData.baseUrl}/auth/login`,
          method: 'POST',
          data: {
            code: loginRes.code || 'test' // 开发环境使用test
          },
          header: {
            'content-type': 'application/json'
          },
          success: (res) => {
            if (res.statusCode === 200) {
              resolve(res.data);
            } else {
              reject(new Error(`请求失败: ${res.statusCode}`));
            }
          },
          fail: reject
        });
      });

      if (response.code === 200) {
        // 保存token到本地存储和全局数据
        wx.setStorageSync('token', response.data.token);
        app.globalData.token = response.data.token;
        app.globalData.userInfo = response.data.userInfo;
        
        this.setData({
          userInfo: response.data.userInfo,
          isLoggedIn: true,
          isProfileComplete: !response.data.isNewUser
        });

        wx.showToast({
          title: '登录成功',
          icon: 'success'
        });

        // 如果是新用户，引导完善信息
        if (response.data.isNewUser) {
          wx.showModal({
            title: '欢迎加入',
            content: '请完善您的个人信息，以便更好地使用应用功能',
            confirmText: '去完善',
            cancelText: '稍后',
            success: (res) => {
              if (res.confirm) {
                this.editProfile();
              }
            }
          });
        }
      } else {
        throw new Error(response.message || '登录失败');
      }
    } catch (error) {
      console.error('登录失败:', error);
      wx.showToast({
        title: error.message || '登录失败',
        icon: 'none'
      });
    } finally {
      wx.hideLoading();
    }
  },

  completeProfile() {
    this.editProfile();
  },

  editProfile() {
    if (!this.data.isLoggedIn) {
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      });
      return;
    }
    
    wx.navigateTo({
      url: '/pages/profile-edit/profile-edit'
    });
  },

  completeProfile() {
    this.editProfile();
  },

  viewMyPosts() {
    wx.navigateTo({
      url: '/pages/my-posts/my-posts'
    });
  },

  viewMyComments() {
    wx.navigateTo({
      url: '/pages/my-comments/my-comments'
    });
  },

  viewMyGroups() {
    wx.navigateTo({
      url: '/pages/my-groups/my-groups'
    });
  },

  viewMyEvents() {
    wx.navigateTo({
      url: '/pages/my-events/my-events'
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
          // 清除本地存储
          wx.removeStorageSync('token');
          
          this.setData({
            userInfo: null,
            myPostsCount: 0,
            myCommentsCount: 0,
            myGroupsCount: 0,
            myEventsCount: 0,
            isLoggedIn: false,
            isProfileComplete: false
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
