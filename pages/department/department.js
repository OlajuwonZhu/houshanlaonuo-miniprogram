const app = getApp();

Page({
  data: {
    departments: [],
    loading: true,
    selectedDepartment: null
  },

  onLoad: function (options) {
    this.loadDepartments();
  },

  loadDepartments: function() {
    this.setData({ loading: true });
    
    wx.request({
      url: `${app.globalData.baseUrl}/department`,
      method: 'GET',
      header: {
        'Authorization': `Bearer ${wx.getStorageSync('token')}`
      },
      success: (res) => {
        if (res.data.code === 200) {
          this.setData({
            departments: res.data.data,
            loading: false
          });
        } else {
          wx.showToast({
            title: res.data.message || '加载失败',
            icon: 'none'
          });
          this.setData({ loading: false });
        }
      },
      fail: () => {
        wx.showToast({
          title: '网络请求失败',
          icon: 'none'
        });
        this.setData({ loading: false });
      }
    });
  },

  viewDepartmentDetail: function(e) {
    const department = e.currentTarget.dataset.department;
    this.setData({
      selectedDepartment: department
    });
  },

  backToList: function() {
    this.setData({
      selectedDepartment: null
    });
  },

  previewImage: function(e) {
    const imageUrl = e.currentTarget.dataset.url;
    const imageUrls = JSON.parse(this.data.selectedDepartment.imageUrls || '[]');
    
    wx.previewImage({
      current: imageUrl,
      urls: imageUrls
    });
  },

  onShareAppMessage: function() {
    return {
      title: '后山老诺 - 部门介绍',
      path: '/pages/department/department'
    };
  }
});
