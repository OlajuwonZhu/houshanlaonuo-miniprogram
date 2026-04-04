const api = require('../../utils/api');

Page({
  data: {
    tabs: ['广场', '小组'],
    activeTab: 0,
    groups: [],
    myGroups: [],
    loading: false,
    hasMore: true,
    page: 0,
    size: 10,
    searchKeyword: '',
    cityFilter: '全部',
    cities: ['全部', '广东', '杭州', '成都'],
    groupsEnabled: true,
    eventsEnabled: true,
    signupsEnabled: true
  },

  onLoad() {
    this.loadFeatureFlags();
    this.loadGroups();
  },

  onShow() {
    // 创建成功返回时，主动刷新
    try {
      const need = wx.getStorageSync('groupsNeedRefresh');
      if (need) {
        try { wx.removeStorageSync('groupsNeedRefresh'); } catch (e) {}
        if (this.data.activeTab === 0) {
          this.setData({ page: 0, groups: [], hasMore: true });
          this.loadGroups();
        } else {
          this.loadMyGroups();
        }
        return;
      }
    } catch (e) {}
    // 常规：在“我的小组”页签时刷新
    if (this.data.activeTab === 1) {
      this.loadMyGroups();
    }
  },

  // 加载特性开关
  async loadFeatureFlags() {
    try {
      const res = await api.get('/admin/feature-flags');
      if (res.code === 200) {
        const flags = res.data || [];
        const groupsFlag = flags.find(f => f.key === 'groups.enabled');
        const eventsFlag = flags.find(f => f.key === 'events.enabled');
        const signupsFlag = flags.find(f => f.key === 'signups.enabled');
        this.setData({
          groupsEnabled: groupsFlag ? groupsFlag.enabled : true,
          eventsEnabled: eventsFlag ? eventsFlag.enabled : true,
          signupsEnabled: signupsFlag ? signupsFlag.enabled : true
        });
      }
    } catch (e) {
      // 忽略错误，使用默认值
    }
  },

  // 切换标签
  switchTab(e) {
    const index = e.currentTarget.dataset.index;
    this.setData({ activeTab: index });
    if (index === 0) {
      this.loadGroups();
    } else {
      this.loadMyGroups();
    }
  },

  // 搜索输入
  onSearchInput(e) {
    this.setData({ searchKeyword: e.detail.value });
  },

  // 城市筛选
  onCityFilter(e) {
    const city = e.currentTarget.dataset.city;
    this.setData({ cityFilter: city, page: 0, groups: [], hasMore: true });
    this.loadGroups();
  },

  // 加载小组列表（广场）
  async loadGroups() {
    if (this.data.loading || !this.data.hasMore) return;
    this.setData({ loading: true });
    try {
      const params = {
        q: this.data.searchKeyword,
        city: this.data.cityFilter === '全部' ? '' : this.data.cityFilter,
        page: this.data.page,
        size: this.data.size
      };
      const res = await api.get('/groups', params);
      if (res.code === 200) {
        const d = res.data || {};
        const newGroups = d.items || d.content || [];
        const updated = this.data.page === 0 ? newGroups : [...this.data.groups, ...newGroups];
        const hasMore = typeof d.last === 'boolean' ? !d.last : (newGroups.length === this.data.size);
        this.setData({
          groups: updated,
          hasMore: hasMore,
          page: this.data.page + 1
        });
      }
    } catch (e) {
      wx.showToast({ title: '加载失败', icon: 'none' });
    } finally {
      this.setData({ loading: false });
    }
  },

  // 加载我的小组
  async loadMyGroups() {
    this.setData({ loading: true });
    try {
      const params = { my: 'joined', page: 0, size: 100 };
      const res = await api.get('/groups', params);
      if (res.code === 200) {
        const d = res.data || {};
        this.setData({ myGroups: d.items || d.content || [] });
      }
    } catch (e) {
      wx.showToast({ title: '加载失败', icon: 'none' });
    } finally {
      this.setData({ loading: false });
    }
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.setData({ page: 0, groups: [], hasMore: true });
    if (this.data.activeTab === 0) {
      this.loadGroups().then(() => wx.stopPullDownRefresh());
    } else {
      this.loadMyGroups().then(() => wx.stopPullDownRefresh());
    }
  },

  // 触底加载更多
  onReachBottom() {
    if (this.data.activeTab === 0) {
      this.loadGroups();
    }
  },

  // 点击小组卡片
  onGroupTap(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/groups/group-detail?id=${id}` });
  },

  // 创建小组（如果启用且是管理员）
  onCreateGroup() {
    if (!this.data.groupsEnabled) {
      wx.showToast({ title: '小组功能已关闭', icon: 'none' });
      return;
    }
    wx.navigateTo({ url: '/pages/groups/group-create' });
  }
});
