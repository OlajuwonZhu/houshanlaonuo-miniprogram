const api = require('../../utils/api');

Page({
  data: {
    groupId: null,
    members: [],
    loading: false,
    statusFilter: 'APPROVED',
    statusOptions: ['APPROVED'],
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
    this.loadMembers();
  },

  async loadMembers() {
    if (this.data.loading || !this.data.hasMore) return;
    this.setData({ loading: true });
    try {
      const params = {
        status: this.data.statusFilter,
        page: this.data.page,
        size: this.data.size
      };
      const res = await api.groups.getMembers(this.data.groupId, params);
      if (res.code === 200) {
        const newMembers = res.data.items || [];
        const updated = this.data.page === 0 ? newMembers : [...this.data.members, ...newMembers];
        this.setData({
          members: updated,
          hasMore: newMembers.length === this.data.size,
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
    this.setData({ statusFilter: status, page: 0, members: [], hasMore: true });
    this.loadMembers();
  },

  // 审批通过
  async onApprove(e) {
    const { id, index } = e.currentTarget.dataset;
    try {
      const res = await api.groups.approveMember(this.data.groupId, id);
      if (res.code === 200) {
        wx.showToast({ title: '已通过', icon: 'success' });
        this.refreshMembers();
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
      content: '拒绝后用户可重新申请，是否继续？',
      confirmText: '拒绝',
      confirmColor: '#d32f2f',
      success: async (res) => {
        if (res.confirm) {
          try {
            const apiRes = await api.groups.rejectMember(this.data.groupId, id);
            if (apiRes.code === 200) {
              wx.showToast({ title: '已拒绝', icon: 'success' });
              this.refreshMembers();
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

  // 移除成员
  onRemove(e) {
    const { id, index } = e.currentTarget.dataset;
    wx.showModal({
      title: '确认移除',
      content: '移除后用户可重新申请，是否继续？',
      confirmText: '移除',
      confirmColor: '#d32f2f',
      success: async (res) => {
        if (res.confirm) {
          try {
            await api.groups.removeMember(this.data.groupId, id);
            wx.showToast({ title: '已移除', icon: 'success' });
            this.refreshMembers();
          } catch (e) {
            wx.showToast({ title: '操作失败', icon: 'none' });
          }
        }
      }
    });
  },

  // 升为管理员
  async onPromote(e) {
    const { id, index } = e.currentTarget.dataset;
    try {
      const res = await api.groups.promoteMember(this.data.groupId, id);
      if (res.code === 200) {
        wx.showToast({ title: '已升为管理员', icon: 'success' });
        this.refreshMembers();
      } else {
        wx.showToast({ title: res.message || '操作失败', icon: 'none' });
      }
    } catch (e) {
      wx.showToast({ title: '操作失败', icon: 'none' });
    }
  },

  // 降为成员
  async onDemote(e) {
    const { id, index } = e.currentTarget.dataset;
    try {
      const res = await api.groups.demoteMember(this.data.groupId, id);
      if (res.code === 200) {
        wx.showToast({ title: '已降为成员', icon: 'success' });
        this.refreshMembers();
      } else {
        wx.showToast({ title: res.message || '操作失败', icon: 'none' });
      }
    } catch (e) {
      wx.showToast({ title: '操作失败', icon: 'none' });
    }
  },

  // 转移舵主
  onTransferLeader(e) {
    const { id, index } = e.currentTarget.dataset;
    wx.navigateTo({ url: `/pages/groups/transfer-leader?groupId=${this.data.groupId}&targetMemberId=${id}` });
  },

  // 查看用户详情
  onUserTap(e) {
    const userId = e.currentTarget.dataset.userId;
    if (userId) {
      wx.navigateTo({ url: `/pages/user-detail/user-detail?userId=${userId}` });
    }
  },

  refreshMembers() {
    this.setData({ page: 0, members: [], hasMore: true });
    this.loadMembers();
  },

  onPullDownRefresh() {
    this.refreshMembers();
    wx.stopPullDownRefresh();
  },

  onReachBottom() {
    this.loadMembers();
  }
});
