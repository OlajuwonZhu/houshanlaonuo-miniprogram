const api = require('../../utils/api');

Page({
  data: {
    groupId: null,
    form: {
      title: '',
      description: '',
      location: '',
      // 以下三个字段仅用于展示与组合，不直接发送
      gatherDate: '',
      gatherTime: '',
      dismissDate: '',
      dismissTime: '',
      signupDeadlineDate: '',
      signupDeadlineTime: '',
      capacity: null,
      waitlistEnabled: true,
      coverImageUrl: '',
      externalLink: '',
      formSchema: ''
    },
    submitting: false
  },

  onLoad(options) {
    const groupId = options.groupId;
    if (!groupId) {
      wx.showToast({ title: '参数错误', icon: 'none' });
      wx.navigateBack();
      return;
    }
    this.setData({ groupId });
  },

  onInput(e) {
    const field = e.currentTarget.dataset.field;
    const value = e.detail.value;
    this.setData({ [`form.${field}`]: value });
  },

  onSwitchChange(e) {
    const field = e.currentTarget.dataset.field;
    const checked = e.detail.value;
    this.setData({ [`form.${field}`]: checked });
  },

  onDateChange(e) {
    const field = e.currentTarget.dataset.field;
    const value = e.detail.value; // yyyy-MM-dd
    this.setData({ [`form.${field}`]: value });
  },

  onTimeChange(e) {
    const field = e.currentTarget.dataset.field;
    const value = e.detail.value; // HH:mm
    this.setData({ [`form.${field}`]: value });
  },

  combineDateTime(dateStr, timeStr) {
    if (!dateStr || !timeStr) return '';
    // 组合为 ISO 局部时间，方便后端解析
    return `${dateStr}T${timeStr}:00`;
  },

  onChooseCover() {
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const tempFilePath = res.tempFilePaths[0];
        this.uploadCover(tempFilePath);
      }
    });
  },

  async uploadCover(filePath) {
    try {
      const res = await api.upload.image(filePath);
      if (res && res.url) {
        this.setData({ 'form.coverImageUrl': res.url });
      }
    } catch (e) {
      wx.showToast({ title: '上传失败', icon: 'none' });
    }
  },

  async onSubmit() {
    if (!this.validateForm()) return;
    this.setData({ submitting: true });
    try {
      const f = this.data.form;
      const payload = {
        title: f.title,
        description: f.description,
        location: f.location,
        startTime: this.combineDateTime(f.gatherDate, f.gatherTime),
        endTime: this.combineDateTime(f.dismissDate, f.dismissTime),
        signupEndTime: (f.signupDeadlineDate && f.signupDeadlineTime) ? this.combineDateTime(f.signupDeadlineDate, f.signupDeadlineTime) : null,
        capacity: f.capacity,
        waitlistEnabled: f.waitlistEnabled,
        coverImageUrl: f.coverImageUrl,
        externalLink: f.externalLink,
        formSchema: f.formSchema
      };
      const res = await api.events.create(this.data.groupId, payload);
      if (res.code === 200) {
        wx.showToast({ title: '创建成功', icon: 'success' });
        wx.setStorageSync(`eventsNeedRefresh:${this.data.groupId}`, true);
        setTimeout(() => wx.navigateBack(), 1500);
      } else {
        wx.showToast({ title: res.message || '创建失败', icon: 'none' });
      }
    } catch (e) {
      wx.showToast({ title: '创建失败', icon: 'none' });
    } finally {
      this.setData({ submitting: false });
    }
  },

  validateForm() {
    const { title, description, location, gatherDate, gatherTime, dismissDate, dismissTime, signupDeadlineDate, signupDeadlineTime } = this.data.form;
    if (!title || !title.trim()) {
      wx.showToast({ title: '请输入活动标题', icon: 'none' });
      return false;
    }
    if (!description || !description.trim()) {
      wx.showToast({ title: '请输入活动描述', icon: 'none' });
      return false;
    }
    if (!location || !location.trim()) {
      wx.showToast({ title: '请输入活动地点', icon: 'none' });
      return false;
    }
    if (!gatherDate || !gatherTime) {
      wx.showToast({ title: '请选择集合时间(日期与时间)', icon: 'none' });
      return false;
    }
    if (!dismissDate || !dismissTime) {
      wx.showToast({ title: '请选择解散时间(日期与时间)', icon: 'none' });
      return false;
    }
    const start = new Date(`${gatherDate}T${gatherTime}:00`);
    const end = new Date(`${dismissDate}T${dismissTime}:00`);
    if (!(start < end)) {
      wx.showToast({ title: '解散时间需晚于集合时间', icon: 'none' });
      return false;
    }
    if ((signupDeadlineDate && !signupDeadlineTime) || (!signupDeadlineDate && signupDeadlineTime)) {
      wx.showToast({ title: '请完整选择报名截止日期与时间', icon: 'none' });
      return false;
    }
    if (signupDeadlineDate && signupDeadlineTime) {
      const deadline = new Date(`${signupDeadlineDate}T${signupDeadlineTime}:00`);
      if (!(deadline <= start)) {
        wx.showToast({ title: '报名截止需不晚于集合时间', icon: 'none' });
        return false;
      }
    }
    return true;
  }
});
