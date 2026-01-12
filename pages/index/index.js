const app = getApp();

Page({
  data: {
    userInfo: null,
    logoSrc: '/images/logo.png',
    stats: {
      memberCount: 0,
      publicationCount: 0,
      eventCount: 0
    }
  },

  onLoad() {
    let userInfo = app.globalData.userInfo;
    if (userInfo && userInfo.avatarUrl) {
      userInfo = { ...userInfo };
      userInfo.avatarUrl = this.convertToFullUrl(userInfo.avatarUrl);
    }
    this.setData({
      userInfo: userInfo
    });
    this.loadStats();
  },

  onShow() {
    // 如果已登录，刷新用户信息
    if (app.globalData.token) {
      this.loadUserInfo();
    } else {
      // 未登录时清空用户信息
      this.setData({
        userInfo: null
      });
    }
  },

  loadUserInfo() {
    wx.request({
      url: `${app.globalData.baseUrl}/user/info`,
      header: {
        'Authorization': `Bearer ${app.globalData.token}`
      },
      success: (res) => {
        if (res.statusCode === 200 && res.data.code === 200) {
          let userInfo = res.data.data;
          app.globalData.userInfo = userInfo;
          
          if (userInfo && userInfo.avatarUrl) {
            userInfo = { ...userInfo };
            userInfo.avatarUrl = this.convertToFullUrl(userInfo.avatarUrl);
          }
          
          this.setData({
            userInfo: userInfo
          });
        }
      },
      fail: (error) => {
        console.error('加载用户信息失败:', error);
        // 失败时使用全局数据
        let userInfo = app.globalData.userInfo;
        if (userInfo && userInfo.avatarUrl) {
          userInfo = { ...userInfo };
          userInfo.avatarUrl = this.convertToFullUrl(userInfo.avatarUrl);
        }
        this.setData({
          userInfo: userInfo
        });
      }
    });
  },

  // 转换为完整URL
  convertToFullUrl(url) {
    if (!url) return url;
    // 忽略本机临时路径，返回默认头像
    if (/^wxfile:\/\//i.test(url)) {
      return '/images/default-avatar.png';
    }
    
    if (url.startsWith('/api/files/')) {
      const systemInfo = wx.getSystemInfoSync();
      if (systemInfo.platform === 'devtools') {
        return `${app.globalData.baseUrl.replace('/api', '')}${url}`;
      } else {
        return `${app.globalData.baseUrl.replace('/api', '')}${url}`;
      }
    }
    return url;
  },

  async handleLogin() {
    wx.showLoading({
      title: '登录中...'
    });

    try {
      await app.login();
      let userInfo = app.globalData.userInfo;
      if (userInfo && userInfo.avatarUrl) {
        userInfo = { ...userInfo };
        userInfo.avatarUrl = this.convertToFullUrl(userInfo.avatarUrl);
      }
      this.setData({
        userInfo: userInfo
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
    console.log('Loading stats from:', `${app.globalData.baseUrl}/stats/overview`);
    wx.request({
      url: `${app.globalData.baseUrl}/stats/overview`,
      header: app.globalData.token ? {
        'Authorization': `Bearer ${app.globalData.token}`
      } : {},
      success: (res) => {
        console.log('Stats response:', res);
        if (res.statusCode === 200) {
          console.log('Stats data:', res.data);
          // 检查响应数据格式
          let statsData = res.data;
          if (res.data.data) {
            statsData = res.data.data;
          }
          console.log('Final stats data:', statsData);
          this.setData({
            stats: statsData
          });
        }
      },
      fail: (error) => {
        console.error('Failed to load stats:', error);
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

  navigateToSecretariat() {
    wx.navigateTo({
      url: '/pages/secretariat/secretariat'
    });
  },

  navigateToClimbingTeam() {
    wx.navigateTo({
      url: '/pages/climbing-team/climbing-team'
    });
  },

  navigateToDepartment() {
    wx.navigateTo({
      url: '/pages/department/department'
    });
  },

  navigateToAssociation() {
    wx.navigateTo({
      url: '/pages/association/association'
    });
  },

  // 跳转到会员列表
  navigateToMembers() {
    wx.navigateTo({
      url: '/pages/members/members'
    });
  },

  // 打开工信部备案链接
  openICP() {
    const url = 'https://beian.miit.gov.cn/';
    // 优先使用内置 web-view 页面打开
    try {
      wx.navigateTo({
        url: `/pages/webview/webview?url=${encodeURIComponent(url)}`,
        fail: () => {
          // 如果业务域名未配置，降级为复制链接
          wx.setClipboardData({
            data: url,
            success: () => {
              wx.showToast({ title: '链接已复制，请在浏览器中打开', icon: 'none' });
            }
          });
        }
      });
    } catch (e) {
      wx.setClipboardData({
        data: url,
        success: () => {
          wx.showToast({ title: '链接已复制，请在浏览器中打开', icon: 'none' });
        }
      });
    }
  },

  onLogoError(e) {
    console.error('Logo加载失败:', e);
    console.log('尝试加载备用logo');
    // 尝试多个备用方案
    const fallbackLogos = [
      '/images/logo.png',
      '/images/default-avatar.png',
      '../../images/logo.png.webp',
      '../../images/default-avatar.png'
    ];
    
    // 尝试第一个备用logo
    this.setData({
      logoSrc: fallbackLogos[0]
    });
  }
});
