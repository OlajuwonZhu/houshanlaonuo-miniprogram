const api = require('../../utils/api');

Page({
  data: {
    eventId: null,
    form: {
      title: '',
      description: '',
      location: '',
      startTime: '',
      endTime: '',
      signupStartTime: '',
      signupEndTime: '',
      capacity: null,
      waitlistEnabled: true,
      requireApproval: false,
      coverImageUrl: '',
      externalLink: '',
      formSchema: ''
    },
    submitting: false
  },

  onLoad(options) {
    const eventId = options.id;
    if (!eventId) {
      wx.showToast({ title: '参数错误', icon: 'none' });
      wx.navigateBack();
      return;
    }
    this.setData({ eventId });
    this.loadEvent();
  },

  async loadEvent() {
    try {
      const res = await api.events.getById(this.data.eventId);
      if (res.code === 200) {
        const event = res.data;
        this.setData({
          'form.title': event.title || '',
          'form.description': event.description || '',
          'form.location': event.location || '',
          'form.startTime': event.startTime || '',
          'form.endTime': event.endTime || '',
          'form.signupStartTime': event.signupStartTime || '',
          'form.signupEndTime': event.signupEndTime || '',
          'form.capacity': event.capacity || null,
          'form.waitlistEnabled': event.waitlistEnabled !== false,
          'form.requireApproval': event.requireApproval === true,
          'form.coverImageUrl': event.coverImageUrl || '',
          'form.externalLink': event.externalLink || '',
          'form.formSchema': event.formSchema || ''
        });
      }
    } catch (e) {
      wx.showToast({ title: '加载失败', icon: 'none' });
    }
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

  onDateTimeChange(e) {
    const field = e.currentTarget.dataset.field;
    const value = e.detail.value;
    this.setData({ [`form.${field}`]: value });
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
      const res = await api.events.update(this.data.eventId, this.data.form);
      if (res.code === 200) {
        wx.showToast({ title: '更新成功', icon: 'success' });
        setTimeout(() => wx.navigateBack(), 1500);
      } else {
        wx.showToast({ title: res.message || '更新失败', icon: 'none' });
      }
    } catch (e) {
      wx.showToast({ title: '更新失败', icon: 'none' });
    } finally {
      this.setData({ submitting: false });
    }
  },

  validateForm() {
    const { title, description, location, startTime, endTime } = this.data.form;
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
    if (!startTime) {
      wx.showToast({ title: '请选择开始时间', icon: 'none' });
      return false;
    }
    if (!endTime) {
      wx.showToast({ title: '请选择结束时间', icon: 'none' });
      return false;
    }
    if (new Date(startTime) >= new Date(endTime)) {
      wx.showToast({ title: '结束时间需晚于开始时间', icon: 'none' });
      return false;
    }
    return true;
  }
});
