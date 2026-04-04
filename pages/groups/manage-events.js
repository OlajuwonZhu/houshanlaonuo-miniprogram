const api = require('../../utils/api');

function formatDateTime(s) {
  if (!s) return '';
  const d = new Date(s);
  if (isNaN(d.getTime())) return s;
  const y = d.getFullYear();
  const m = (d.getMonth() + 1).toString().padStart(2, '0');
  const day = d.getDate().toString().padStart(2, '0');
  const hh = d.getHours().toString().padStart(2, '0');
  const mm = d.getMinutes().toString().padStart(2, '0');
  return `${y}-${m}-${day} ${hh}:${mm}`;
}

Page({
  data: {
    groupId: null,
    events: [],
    loading: false,
    statusFilter: '全部',
    statusOptions: ['全部', 'DRAFT', 'PUBLISHED', 'CANCELED', 'ENDED'],
    page: 0,
    size: 20,
    hasMore: true
  },

  onLoad(options) {
    const groupId = options.groupId;
    if (!groupId) {
      wx.showToast({ title: '参数错误', icon: 'none' });
      wx.navigateBack();
      return;
    }
    this.setData({ groupId });
    this.loadEvents();
  },

  onShow() {
    // 从创建/编辑页面返回时，如果有标记则刷新列表
    const key = `eventsNeedRefresh:${this.data.groupId}`;
    const need = wx.getStorageSync(key);
    if (need) {
      wx.removeStorageSync(key);
      this.refreshEvents();
      wx.setStorageSync(`groupDetailNeedRefresh:${this.data.groupId}`, true);
    }
  },

  async loadEvents() {
    if (this.data.loading || !this.data.hasMore) return;
    this.setData({ loading: true });
    try {
      const params = {
        status: this.data.statusFilter === '全部' ? '' : this.data.statusFilter,
        page: this.data.page,
        size: this.data.size
      };
      const res = await api.events.getList(this.data.groupId, params);
      if (res.code === 200) {
        const pageData = res.data || {};
        const rawEvents = pageData.items || pageData.content || [];
        const newEvents = rawEvents.map(ev => {
          ev.startTimeFmt = formatDateTime(ev.startTime);
          ev.endTimeFmt = formatDateTime(ev.endTime);
          ev.signupStartTimeFmt = formatDateTime(ev.signupStartTime);
          ev.signupEndTimeFmt = formatDateTime(ev.signupEndTime);
          return ev;
        });
        const updated = this.data.page === 0 ? newEvents : [...this.data.events, ...newEvents];
        const hasMore = (typeof pageData.last === 'boolean') ? !pageData.last : (newEvents.length === this.data.size);
        this.setData({
          events: updated,
          hasMore,
          page: this.data.page + 1
        });
      }
    } catch (e) {
      wx.showToast({ title: '加载失败', icon: 'none' });
    } finally {
      this.setData({ loading: false });
    }
  },

  onStatusFilterChange(e) {
    const idx = e.detail.value;
    const status = this.data.statusOptions[idx];
    this.setData({ statusFilter: status, page: 0, events: [], hasMore: true });
    this.loadEvents();
  },

  // 创建活动
  onCreateEvent() {
    wx.navigateTo({ url: `/pages/groups/event-create?groupId=${this.data.groupId}` });
  },

  // 编辑活动
  onEditEvent(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/groups/event-edit?id=${id}` });
  },

  // 发布活动
  async onPublishEvent(e) {
    const id = e.currentTarget.dataset.id;
    try {
      const res = await api.events.publish(id);
      if (res.code === 200) {
        wx.showToast({ title: '已发布', icon: 'success' });
        this.refreshEvents();
        wx.setStorageSync(`groupDetailNeedRefresh:${this.data.groupId}`, true);
      } else {
        wx.showToast({ title: res.message || '发布失败', icon: 'none' });
      }
    } catch (e) {
      wx.showToast({ title: '发布失败', icon: 'none' });
    }
  },

  // 取消活动
  onCancelEvent(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '确认取消',
      content: '取消活动不可恢复，是否继续？',
      confirmText: '取消',
      confirmColor: '#d32f2f',
      success: async (res) => {
        if (res.confirm) {
          try {
            await api.events.cancel(id);
            wx.showToast({ title: '已取消', icon: 'success' });
            this.refreshEvents();
            wx.setStorageSync(`groupDetailNeedRefresh:${this.data.groupId}`, true);
          } catch (e) {
            wx.showToast({ title: '取消失败', icon: 'none' });
          }
        }
      }
    });
  },

  // 查看活动详情
  onEventTap(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/groups/event-detail?id=${id}` });
  },

  // 管理报名
  onManageSignups(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/groups/manage-signups?eventId=${id}` });
  },

  // 刷新列表
  refreshEvents() {
    this.setData({ page: 0, events: [], hasMore: true });
    this.loadEvents();
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.refreshEvents();
    wx.stopPullDownRefresh();
  },

  // 触底加载更多
  onReachBottom() {
    this.loadEvents();
  }
});
