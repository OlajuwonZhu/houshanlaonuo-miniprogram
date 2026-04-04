const api = require('../../utils/api');

Page({
  data: {
    eventId: null,
    event: null,
    signups: [],
    loading: false,
    statusFilter: '',
    statusOptions: ['全部', 'PENDING', 'APPROVED', 'WAITLISTED', 'CANCELED', 'REJECTED', 'CHECKED_IN'],
    page: 0,
    size: 20,
    hasMore: true
  },

  onLoad(options) {
    const eventId = options.eventId;
    if (!eventId) {
      wx.showToast({ title: '参数错误', icon: 'none' });
      wx.navigateBack();
      return;
    }
    this.setData({ eventId });
    this.loadEvent();
    this.loadSignups();
  },

  async loadEvent() {
    try {
      const res = await api.events.getById(this.data.eventId);
      if (res.code === 200) {
        this.setData({ event: res.data });
      }
    } catch (e) {
      // ignore
    }
  },

  async loadSignups() {
    if (this.data.loading || !this.data.hasMore) return;
    this.setData({ loading: true });
    try {
      const params = {
        status: this.data.statusFilter === '全部' ? '' : this.data.statusFilter,
        page: this.data.page,
        size: this.data.size
      };
      const res = await api.events.getSignups(this.data.eventId, params);
      if (res.code === 200) {
        const newSignups = res.data.items || [];
        const updated = this.data.page === 0 ? newSignups : [...this.data.signups, ...newSignups];
        this.setData({
          signups: updated,
          hasMore: newSignups.length === this.data.size,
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
    const status = e.detail.value;
    this.setData({ statusFilter: status, page: 0, signups: [], hasMore: true });
    this.loadSignups();
  },

  // 审批通过
  async onApprove(e) {
    const { id, index } = e.currentTarget.dataset;
    try {
      const res = await api.events.approveSignup(this.data.eventId, id);
      if (res.code === 200) {
        wx.showToast({ title: '已通过', icon: 'success' });
        this.refreshSignups();
      } else {
        wx.showToast({ title: res.message || '操作失败', icon: 'none' });
      }
    } catch (e) {
      wx.showToast({ title: '操作失败', icon: 'none' });
    }
  },

  // 拒绝
  onReject(e) {
    const { id, index } = e.currentTarget.dataset;
    wx.showModal({
      title: '确认拒绝',
      content: '拒绝后用户可重新报名，是否继续？',
      confirmText: '拒绝',
      confirmColor: '#d32f2f',
      success: async (res) => {
        if (res.confirm) {
          try {
            const apiRes = await api.events.rejectSignup(this.data.eventId, id);
            if (apiRes.code === 200) {
              wx.showToast({ title: '已拒绝', icon: 'success' });
              this.refreshSignups();
            } else {
              wx.showToast({ title: apiRes.message || '操作失败', icon: 'none' });
            }
          } catch (e) {
            wx.showToast({ title: '操作失败', icon: 'none' });
          }
        }
      }
    });
  },

  // 转候补
  async onWaitlist(e) {
    const { id, index } = e.currentTarget.dataset;
    try {
      const res = await api.events.waitlistSignup(this.data.eventId, id);
      if (res.code === 200) {
        wx.showToast({ title: '已转候补', icon: 'success' });
        this.refreshSignups();
      } else {
        wx.showToast({ title: res.message || '操作失败', icon: 'none' });
      }
    } catch (e) {
      wx.showToast({ title: '操作失败', icon: 'none' });
    }
  },

  // 签到
  async onCheckIn(e) {
    const { id, index } = e.currentTarget.dataset;
    try {
      const res = await api.events.checkIn(this.data.eventId, id);
      if (res.code === 200) {
        wx.showToast({ title: '已签到', icon: 'success' });
        this.refreshSignups();
      } else {
        wx.showToast({ title: res.message || '操作失败', icon: 'none' });
      }
    } catch (e) {
      wx.showToast({ title: '操作失败', icon: 'none' });
    }
  },

  // 取消报名
  onCancel(e) {
    const { id, index } = e.currentTarget.dataset;
    wx.showModal({
      title: '确认取消',
      content: '取消后用户可重新报名，是否继续？',
      confirmText: '取消',
      confirmColor: '#d32f2f',
      success: async (res) => {
        if (res.confirm) {
          try {
            await api.events.cancelSignup(this.data.eventId, id);
            wx.showToast({ title: '已取消', icon: 'success' });
            this.refreshSignups();
          } catch (e) {
            wx.showToast({ title: '操作失败', icon: 'none' });
          }
        }
      }
    });
  },

  // 查看用户详情
  onUserTap(e) {
    const userId = e.currentTarget.dataset.userId;
    if (userId) {
      wx.navigateTo({ url: `/pages/user-detail/user-detail?userId=${userId}` });
    }
  },

  refreshSignups() {
    this.setData({ page: 0, signups: [], hasMore: true });
    this.loadSignups();
  },

  onPullDownRefresh() {
    this.refreshSignups();
    wx.stopPullDownRefresh();
  },

  onReachBottom() {
    this.loadSignups();
  }
});
