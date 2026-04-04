const api = require('../../utils/api');

Page({
  data: {
    groups: [],
    loading: false
  },

  onLoad() {
    this.loadMyGroups();
  },

  onShow() {
    // 可根据需要加入返回刷新逻辑
  },

  async loadMyGroups() {
    this.setData({ loading: true });
    try {
      const params = { my: 'joined', page: 0, size: 100 };
      const res = await api.get('/groups', params);
      if (res.code === 200) {
        const d = res.data || {};
        const items = d.items || d.content || [];
        this.setData({ groups: items });
      }
    } catch (e) {
      wx.showToast({ title: '加载失败', icon: 'none' });
    } finally {
      this.setData({ loading: false });
    }
  },

  onGroupTap(e) {
    const id = e.currentTarget.dataset.id;
    if (id) {
      wx.navigateTo({ url: `/pages/groups/group-detail?id=${id}` });
    }
  },

  onPullDownRefresh() {
    this.loadMyGroups().finally(() => wx.stopPullDownRefresh());
  }
});
