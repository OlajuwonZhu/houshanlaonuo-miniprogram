const app = getApp();

Page({
  data: {
    users: [],
    loading: false,
    searchKeyword: ''
  },

  onLoad() {
    wx.setNavigationBarTitle({ title: '注册会员' });
    this.loadUsers();
  },

  onPullDownRefresh() {
    this.loadUsers(() => wx.stopPullDownRefresh());
  },

  // 加载用户列表
  loadUsers(done) {
    this.setData({ loading: true });

    const token = wx.getStorageSync('token');
    wx.request({
      url: `${app.globalData.baseUrl}/user/list`,
      header: token ? { 'Authorization': `Bearer ${token}` } : {},
      success: (res) => {
        if (res.statusCode === 200 && res.data && (res.data.code === 200 || res.data.data)) {
          const list = res.data.data || res.data; // 兼容两种响应结构
          const processed = (list || []).map(u => {
            let avatar = u.avatarUrl;
            if (!avatar || /^wxfile:\/\//i.test(avatar)) {
              // 无头像或本地临时路径，使用默认头像
              avatar = '../../images/default-avatar.png';
            } else if (/^https?:\/\//i.test(avatar)) {
              // 已是公网URL，直接使用
              avatar = avatar;
            } else if (avatar.startsWith('/api/')) {
              // 服务器相对路径，拼接为完整URL
              avatar = `${app.globalData.baseUrl.replace('/api', '')}${avatar}`;
            } else if (avatar.startsWith('/')) {
              avatar = `${app.globalData.baseUrl.replace('/api', '')}${avatar}`;
            } else {
              // 其他未知情况，回退默认头像
              avatar = '../../images/default-avatar.png';
            }
            return { ...u, avatarUrl: avatar };
          });
          this.setData({ users: processed });
        } else {
          wx.showToast({ title: '加载失败', icon: 'none' });
        }
      },
      fail: (err) => {
        console.error('加载用户列表失败:', err);
        wx.showToast({ title: '网络错误', icon: 'none' });
      },
      complete: () => {
        this.setData({ loading: false });
        if (typeof done === 'function') done();
      }
    });
  },

  // 打开用户资料
  openProfile(e) {
    const userId = e.currentTarget.dataset.userId;
    if (!userId) return;
    wx.navigateTo({
      url: `/pages/user-detail/user-detail?userId=${userId}`
    });
  }
});
