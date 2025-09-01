const app = getApp();

Page({
  data: {
    teams: [],
    years: [],
    selectedYear: 0,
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
    this.loadTeams();
  },

  onShow() {
    this.setData({
      isLoggedIn: app.globalData.isLoggedIn
    });
  },

  loadYears() {
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let year = currentYear; year >= 1994; year--) {
      years.push(year);
    }
    this.setData({ years });
  },

  loadTeams(reset = false) {
    if (reset) {
      this.setData({
        teams: [],
        page: 1,
        hasMore: true
      });
    }

    wx.request({
      url: `${app.globalData.baseUrl}/freshmen/teams`,
      data: {
        page: this.data.page,
        size: this.data.pageSize,
        year: this.data.selectedYear || null
      },
      header: app.globalData.token ? {
        'Authorization': `Bearer ${app.globalData.token}`
      } : {},
      success: (res) => {
        if (res.statusCode === 200) {
          const newTeams = res.data.data || [];
          // 解析图片URLs
          newTeams.forEach(team => {
            if (team.imageUrls) {
              try {
                team.images = JSON.parse(team.imageUrls);
              } catch (e) {
                team.images = [];
              }
            } else {
              team.images = [];
            }
          });
          
          this.setData({
            teams: reset ? newTeams : [...this.data.teams, ...newTeams],
            hasMore: newTeams.length === this.data.pageSize,
            page: this.data.page + 1
          });
        }
      }
    });
  },

  selectYear(e) {
    const year = parseInt(e.currentTarget.dataset.year);
    this.setData({ selectedYear: year });
    this.loadTeams(true);
  },

  loadMore() {
    this.loadTeams();
  },

  addTeam() {
    if (!this.data.isLoggedIn) {
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      });
      return;
    }
    
    wx.navigateTo({
      url: '/pages/edit/edit?type=freshmen'
    });
  },

  editTeam(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/edit/edit?type=freshmen&id=${id}`
    });
  },

  deleteTeam(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这个新生队信息吗？',
      success: (res) => {
        if (res.confirm) {
          this.performDelete(id);
        }
      }
    });
  },

  performDelete(id) {
    wx.request({
      url: `${app.globalData.baseUrl}/freshmen/teams/${id}`,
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
          this.loadTeams(true);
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

  formatTime(timeStr) {
    const date = new Date(timeStr);
    return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')}`;
  }
});
