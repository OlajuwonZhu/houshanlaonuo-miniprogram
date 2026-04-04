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
    signups: [],
    loading: false
  },

  onLoad() {
    this.loadMyEvents();
  },

  async loadMyEvents() {
    this.setData({ loading: true });
    try {
      const params = { page: 0, size: 100 };
      const res = await api.events.listMySignups(params);
      if (res.code === 200) {
        const d = res.data || {};
        const items = d.items || d.content || [];
        const formatted = items.map(s => {
          if (s && s.event) {
            s.event.startTimeFmt = formatDateTime(s.event.startTime);
            s.event.endTimeFmt = formatDateTime(s.event.endTime);
          }
          return s;
        });
        this.setData({ signups: formatted });
      }
    } catch (e) {
      wx.showToast({ title: '加载失败', icon: 'none' });
    } finally {
      this.setData({ loading: false });
    }
  },

  onEventTap(e) {
    const eventId = e.currentTarget.dataset.eventId;
    if (eventId) {
      wx.navigateTo({ url: `/pages/groups/event-detail?id=${eventId}` });
    }
  },

  onPullDownRefresh() {
    this.loadMyEvents().finally(() => wx.stopPullDownRefresh());
  }
});
