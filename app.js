App({
  globalData: {
    userInfo: null,
    token: null,
    isLoggedIn: false,
    baseUrl: 'https://houshanlaonuo.cloud/api'
    // baseUrl: 'http://192.168.31.46:8080/api'
    // baseUrl: 'http://localhost:8080/api'
  },
  appId: 'wxf8c903a46e471c2f',

  onLaunch() {
    // 检查登录状态
    this.checkLoginStatus();
  },

  checkLoginStatus() {
    const token = wx.getStorageSync('token');
    if (token) {
      this.globalData.token = token;
      this.globalData.isLoggedIn = true;
      this.getUserInfo();
    }
  },

  getUserInfo() {
    wx.request({
      url: `${this.globalData.baseUrl}/user/info`,
      header: {
        'Authorization': `Bearer ${this.globalData.token}`
      },
      success: (res) => {
        if (res.statusCode === 200 && res.data.code === 200) {
          this.globalData.userInfo = res.data.data;
        }
      },
      fail: (error) => {
        console.error('获取用户信息失败:', error);
      }
    });
  },

  login() {
    return new Promise((resolve, reject) => {
      wx.login({
        success: (res) => {
          if (res.code) {
            wx.request({
              url: `${this.globalData.baseUrl}/auth/login`,
              method: 'POST',
              data: {
                code: res.code
              },
              success: (response) => {
                if (response.statusCode === 200) {
                  this.globalData.token = response.data.token;
                  this.globalData.userInfo = response.data.userInfo;
                  this.globalData.isLoggedIn = true;
                  wx.setStorageSync('token', response.data.token);
                  resolve(response.data);
                } else {
                  reject(response);
                }
              },
              fail: reject
            });
          } else {
            reject(res);
          }
        },
        fail: reject
      });
    });
  },

  logout() {
    this.globalData.token = null;
    this.globalData.userInfo = null;
    this.globalData.isLoggedIn = false;
    wx.removeStorageSync('token');
  }
});
