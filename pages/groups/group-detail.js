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

function addCacheBuster(url) {
  if (!url) return url;
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}t=${Date.now()}`;
}

Page({
  data: {
    groupId: null,
    group: null,
    events: [],
    members: [],
    loading: false,
    eventsLoading: false,
    membersLoading: false,
    activeTab: 0,
    tabs: ['活动', '成员'],
    myMembership: null,
    isManager: false,
    isLeader: false,
    groupsEnabled: true,
    eventsEnabled: true,
    signupsEnabled: true
  },

  onLoad(options) {
    const id = options.id;
    if (!id) {
      wx.showToast({ title: '参数错误', icon: 'none' });
      wx.navigateBack();
      return;
    }
    this.setData({ groupId: id });
    this.loadFeatureFlags();
    this.loadGroupDetail();
    this.loadEvents();
  },

  onShow() {
    const gid = this.data.groupId;
    if (!gid) return;
    const k1 = `groupDetailNeedRefresh:${gid}`;
    const k2 = `eventsNeedRefresh:${gid}`;
    const k3 = `membersNeedRefresh:${gid}`;
    const need1 = wx.getStorageSync(k1);
    const need2 = wx.getStorageSync(k2);
    const need3 = wx.getStorageSync(k3);
    if (need1) wx.removeStorageSync(k1);
    if (need2) wx.removeStorageSync(k2);
    if (need3) wx.removeStorageSync(k3);
    if (need1 || need2 || need3) {
      this.loadGroupDetail();
      this.loadEvents();
      if (this.data.activeTab === 1 || need3) {
        this.loadMembers();
      }
    }
  },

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
      // ignore
    }
  },

  async loadGroupDetail() {
    this.setData({ loading: true });
    try {
      const res = await api.get(`/groups/${this.data.groupId}`);
      if (res.code === 200) {
        const group = res.data;
        const myMembership = group.myMembership || null;
        const isManager = myMembership && (myMembership.role === 'LEADER' || myMembership.role === 'MODERATOR');
        const isLeader = myMembership && myMembership.role === 'LEADER';
        group.coverImageUrlView = addCacheBuster(group.coverImageUrl);
        this.setData({ group, myMembership, isManager, isLeader });
      }
    } catch (e) {
      wx.showToast({ title: '加载失败', icon: 'none' });
    } finally {
      this.setData({ loading: false });
    }
  },

  async loadEvents() {
    this.setData({ eventsLoading: true });
    try {
      const params = { status: 'PUBLISHED', page: 0, size: 20 };
      const res = await api.get(`/groups/${this.data.groupId}/events`, params);
      if (res.code === 200) {
        const pageData = res.data || {};
        const items = pageData.items || pageData.content || [];
        const now = Date.now();
        const enriched = items.map(ev => {
          let label = '已发布';
          try {
            const st = ev.startTime ? new Date(ev.startTime).getTime() : null;
            const et = ev.endTime ? new Date(ev.endTime).getTime() : null;
            if (st && now >= st) {
              if (et && now < et) {
                label = '进行中';
              } else if (et && now >= et) {
                label = '已结束';
              } else {
                label = '进行中';
              }
            }
          } catch (e) {}
          ev.phaseLabel = label;
          ev.startTimeFmt = formatDateTime(ev.startTime);
          ev.endTimeFmt = formatDateTime(ev.endTime);
          return ev;
        });
        // 排序：进行中/已发布（未开始）在前，已结束在后；各自按时间升序
        const sorted = enriched.sort((a, b) => {
          const getPhase = (ev) => {
            const label = ev.phaseLabel;
            if (label === '进行中' || label === '已发布') return 0;
            if (label === '已结束') return 1;
            return 2;
          };
          const phaseA = getPhase(a);
          const phaseB = getPhase(b);
          if (phaseA !== phaseB) return phaseA - phaseB;
          // 同阶段按开始时间升序
          const timeA = a.startTime ? new Date(a.startTime).getTime() : 0;
          const timeB = b.startTime ? new Date(b.startTime).getTime() : 0;
          return timeA - timeB;
        });
        this.setData({ events: sorted });
      }
    } catch (e) {
      wx.showToast({ title: '加载活动失败', icon: 'none' });
    } finally {
      this.setData({ eventsLoading: false });
    }
  },

  async loadMembers() {
    this.setData({ membersLoading: true });
    try {
      const params = { status: 'APPROVED', page: 0, size: 50 };
      const res = await api.get(`/groups/${this.data.groupId}/members`, params);
      if (res.code === 200) {
        const pageData = res.data || {};
        const items = pageData.items || pageData.content || [];
        this.setData({ members: items });
      }
    } catch (e) {
      wx.showToast({ title: '加载成员失败', icon: 'none' });
    } finally {
      this.setData({ membersLoading: false });
    }
  },

  switchTab(e) {
    const index = Number(e.currentTarget.dataset.index);
    this.setData({ activeTab: index });
    if (index === 1 && this.data.members.length === 0) {
      this.loadMembers();
    }
    if (index === 0 && this.data.events.length === 0) {
      this.loadEvents();
    }
  },

  // 加入/申请加入小组
  async onJoinGroup() {
    if (!this.data.groupsEnabled) {
      wx.showToast({ title: '小组功能已关闭', icon: 'none' });
      return;
    }
    try {
      const res = await api.post(`/groups/${this.data.groupId}/members/apply`);
      if (res.code === 200) {
        const status = res.data.status;
        wx.showToast({ title: '加入成功', icon: 'success' });
        this.loadGroupDetail();
      } else {
        wx.showToast({ title: res.message || '操作失败', icon: 'none' });
      }
    } catch (e) {
      wx.showToast({ title: '操作失败', icon: 'none' });
    }
  },

  // 离开小组
  async onLeaveGroup() {
    wx.showModal({
      title: '确认离开',
      content: '确定要离开该小组吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            await api.post(`/groups/${this.data.groupId}/members/leave`);
            wx.showToast({ title: '已离开', icon: 'success' });
            this.loadGroupDetail();
            this.loadMembers();
            try { wx.setStorageSync(`membersNeedRefresh:${this.data.groupId}`, true); } catch (e) {}
          } catch (e) {
            wx.showToast({ title: '操作失败', icon: 'none' });
          }
        }
      }
    });
  },

  // 跳转到活动详情
  onEventTap(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/groups/event-detail?id=${id}` });
  },

  // 管理活动
  onManageEvents() {
    wx.navigateTo({ url: `/pages/groups/manage-events?groupId=${this.data.groupId}` });
  },

  // 管理成员
  onManageMembers() {
    wx.navigateTo({ url: `/pages/groups/manage-members?groupId=${this.data.groupId}` });
  },

  // 编辑小组
  onEditGroup() {
    wx.navigateTo({ url: `/pages/groups/group-edit?id=${this.data.groupId}` });
  },

  // 转移舵主
  onTransferLeader() {
    wx.navigateTo({ url: `/pages/groups/transfer-leader?groupId=${this.data.groupId}` });
  },

  // 删除小组
  onDeleteGroup() {
    wx.showModal({
      title: '危险操作',
      content: '删除小组不可恢复，请确认小组内无成员且无活动。是否继续？',
      confirmText: '删除',
      confirmColor: '#d32f2f',
      success: async (res) => {
        if (res.confirm) {
          try {
            await api.del(`/groups/${this.data.groupId}`);
            wx.showToast({ title: '已删除', icon: 'success' });
            setTimeout(() => wx.navigateBack(), 1500);
          } catch (e) {
            wx.showToast({ title: '删除失败', icon: 'none' });
          }
        }
      }
    });
  },

  // 成员点击跳转到用户资料
  onMemberTap(e) {
    const userId = e.currentTarget.dataset.userid;
    if (userId) {
      wx.navigateTo({ url: `/pages/user-detail/user-detail?userId=${userId}` });
    }
  }
});
