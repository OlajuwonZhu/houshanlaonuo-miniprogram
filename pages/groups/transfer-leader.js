const api = require('../../utils/api');

Page({
  data: {
    groupId: null,
    group: null,
    members: [],
    loading: false,
    submitting: false
  },

  onLoad(options) {
    const { groupId } = options;
    if (!groupId) {
      wx.showToast({ title: '参数错误', icon: 'none' });
      wx.navigateBack();
      return;
    }
    this.setData({ groupId });
    this.loadGroup();
    this.loadMembers();
  },

  async loadGroup() {
    try {
      const res = await api.groups.getById(this.data.groupId);
      if (res.code === 200) {
        this.setData({ group: res.data });
      }
    } catch (e) {
      // ignore
    }
  },

  async loadMembers() {
    this.setData({ loading: true });
    try {
      const res = await api.groups.getMembers(this.data.groupId, { status: 'APPROVED', page: 0, size: 100 });
      if (res.code === 200) {
        const items = res.data.items || res.data.content || [];
        // 仅展示普通成员，排除所有舵主
        const filtered = items.filter(m => m.role !== 'LEADER');
        this.setData({ members: filtered });
      }
    } catch (e) {
      wx.showToast({ title: '加载成员失败', icon: 'none' });
    } finally {
      this.setData({ loading: false });
    }
  },

  // 选择目标成员
  onSelectMember(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '确认转移',
      content: '确定将舵主身份转移给该成员吗？转移后你将成为普通成员。',
      confirmText: '转移',
      confirmColor: '#2E8B57',
      success: (res) => {
        if (res.confirm) {
          this.doTransfer(id);
        }
      }
    });
  },

  async doTransfer(targetMemberId) {
    this.setData({ submitting: true });
    try {
      const res = await api.groups.transferLeader(this.data.groupId, targetMemberId);
      if (res.code === 200) {
        wx.showToast({ title: '转移成功', icon: 'success' });
        try { wx.setStorageSync(`groupDetailNeedRefresh:${this.data.groupId}`, true); } catch (e) {}
        setTimeout(() => wx.navigateBack(), 1500);
      } else {
        wx.showToast({ title: res.message || '转移失败', icon: 'none' });
      }
    } catch (e) {
      wx.showToast({ title: '转移失败', icon: 'none' });
    } finally {
      this.setData({ submitting: false });
    }
  },

  // 查看用户详情
  onUserTap(e) {
    const userId = e.currentTarget.dataset.userId;
    if (userId) {
      wx.navigateTo({ url: `/pages/user-detail/user-detail?userId=${userId}` });
    }
  }
});
