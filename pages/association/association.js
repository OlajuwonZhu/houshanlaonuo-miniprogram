const app = getApp();

Page({
  data: {
    associationInfo: [],
    isLoggedIn: false,
    canEdit: false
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
          this.setData({
            associationInfo: res.data.data || []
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
  }
});
