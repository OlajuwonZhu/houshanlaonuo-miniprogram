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
    eventId: null,
    event: null,
    group: null,
    mySignup: null,
    signups: [],
    loading: false,
    signupsLoading: false,
    isManager: false,
    isLeader: false,
    eventsEnabled: true,
    signupsEnabled: true,
    canSignup: true,
    showSignupForm: false,
    answers: '',
    note: ''
  },

  onLoad(options) {
    const id = options.id;
    if (!id) {
      wx.showToast({ title: '参数错误', icon: 'none' });
      wx.navigateBack();
      return;
    }
    this.setData({ eventId: id });
    this.loadFeatureFlags();
    this.loadEventDetail();
    this.loadMySignup();
    this.loadSignups();
  },

  onShow() {
    const eid = this.data.eventId;
    if (!eid) return;
    const key = `signupsNeedRefresh:${eid}`;
    const need = wx.getStorageSync(key);
    if (need) {
      wx.removeStorageSync(key);
      this.loadEventDetail();
      this.loadMySignup();
      this.loadSignups();
    }
  },

  async loadFeatureFlags() {
    try {
      const res = await api.get('/admin/feature-flags');
      if (res.code === 200) {
        const flags = res.data || [];
        const eventsFlag = flags.find(f => f.key === 'events.enabled');
        const signupsFlag = flags.find(f => f.key === 'signups.enabled');
        this.setData({
          eventsEnabled: eventsFlag ? eventsFlag.enabled : true,
          signupsEnabled: signupsFlag ? signupsFlag.enabled : true
        });
      }
    } catch (e) {
      // ignore
    }
  },

  async loadEventDetail() {
    this.setData({ loading: true });
    try {
      const res = await api.get(`/events/${this.data.eventId}`);
      if (res.code === 200) {
        const event = res.data;
        event.startTimeFmt = formatDateTime(event.startTime);
        event.endTimeFmt = formatDateTime(event.endTime);
        event.signupStartTimeFmt = formatDateTime(event.signupStartTime);
        event.signupEndTimeFmt = formatDateTime(event.signupEndTime);
        // compute signup availability by time
        let canByTime = true;
        try {
          const now = Date.now();
          const st = event.signupStartTime ? new Date(event.signupStartTime).getTime() : null;
          const se = event.signupEndTime ? new Date(event.signupEndTime).getTime() : null;
          const et = event.endTime ? new Date(event.endTime).getTime() : null;
          if (st && now < st) canByTime = false;
          if (se && now > se) canByTime = false;
          if (et && now > et) canByTime = false;
        } catch (e) {}
        const canSignup = canByTime && this.data.signupsEnabled && event.status === 'PUBLISHED';
        this.setData({ event, group: event.group, canSignup });
      }
    } catch (e) {
      wx.showToast({ title: '加载失败', icon: 'none' });
    } finally {
      this.setData({ loading: false });
    }
  },

  async loadMySignup() {
    try {
      const res = await api.get(`/events/${this.data.eventId}/signups/me`);
      if (res.code === 200) {
        const my = res.data;
        if (my) {
          my.signupAtFmt = formatDateTime(my.signupAt);
        }
        this.setData({ mySignup: my });
      }
    } catch (e) {
      // ignore
    }
  },

  async loadSignups() {
    this.setData({ signupsLoading: true });
    try {
      const res = await api.get(`/events/${this.data.eventId}/signups`);
      if (res.code === 200) {
        const pageData = res.data || {};
        const items = pageData.items || pageData.content || [];
        this.setData({ signups: items });
      }
    } catch (e) {
      wx.showToast({ title: '加载报名失败', icon: 'none' });
    } finally {
      this.setData({ signupsLoading: false });
    }
  },

  // 报名
  onSignupTap() {
    if (!this.data.signupsEnabled) {
      wx.showToast({ title: '报名功能已关闭', icon: 'none' });
      return;
    }
    this.setData({ showSignupForm: true });
  },

  // 提交报名
  async onSubmitSignup() {
    try {
      const res = await api.post(`/events/${this.data.eventId}/signups`, {
        answers: this.data.answers,
        note: this.data.note
      });
      if (res.code === 200) {
        wx.showToast({ title: '报名成功', icon: 'success' });
        this.setData({ showSignupForm: false, answers: '', note: '' });
        this.loadEventDetail();
        this.loadMySignup();
        this.loadSignups();
      } else {
        wx.showToast({ title: res.message || '报名失败', icon: 'none' });
      }
    } catch (e) {
      wx.showToast({ title: '报名失败', icon: 'none' });
    }
  },

  // 取消报名
  async onCancelSignup() {
    wx.showModal({
      title: '确认取消',
      content: '确定要取消报名吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            await api.post(`/events/${this.data.eventId}/signups/${this.data.mySignup.id}/cancel`);
            wx.showToast({ title: '已取消', icon: 'success' });
            this.loadEventDetail();
            this.loadMySignup();
            this.loadSignups();
          } catch (e) {
            wx.showToast({ title: '取消失败', icon: 'none' });
          }
        }
      }
    });
  },

  // 管理报名
  onManageSignups() {
    wx.navigateTo({ url: `/pages/groups/manage-signups?eventId=${this.data.eventId}` });
  },

  // 编辑活动
  onEditEvent() {
    wx.navigateTo({ url: `/pages/groups/event-edit?id=${this.data.eventId}` });
  },

  // 发布活动
  async onPublishEvent() {
    try {
      const res = await api.post(`/events/${this.data.eventId}/publish`);
      if (res.code === 200) {
        wx.showToast({ title: '已发布', icon: 'success' });
        this.loadEventDetail();
      } else {
        wx.showToast({ title: res.message || '发布失败', icon: 'none' });
      }
    } catch (e) {
      wx.showToast({ title: '发布失败', icon: 'none' });
    }
  },

  // 取消活动
  async onCancelEvent() {
    wx.showModal({
      title: '确认取消',
      content: '取消活动不可恢复，是否继续？',
      confirmText: '取消',
      confirmColor: '#d32f2f',
      success: async (res) => {
        if (res.confirm) {
          try {
            await api.post(`/events/${this.data.eventId}/cancel`);
            wx.showToast({ title: '已取消', icon: 'success' });
            this.loadEventDetail();
          } catch (e) {
            wx.showToast({ title: '取消失败', icon: 'none' });
          }
        }
      }
    });
  },

  // 输入框
  onAnswersInput(e) {
    this.setData({ answers: e.detail.value });
  },

  onNoteInput(e) {
    this.setData({ note: e.detail.value });
  },

  // 关闭报名弹窗
  onCloseSignupForm() {
    this.setData({ showSignupForm: false, answers: '', note: '' });
  },

  onSignupUserTap(e) {
    const userId = e.currentTarget.dataset.userid;
    if (userId) {
      wx.navigateTo({ url: `/pages/user-detail/user-detail?userId=${userId}` });
    }
  }
});
