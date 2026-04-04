const api = require('../../utils/api');

Page({
  data: {
    form: {
      name: '',
      slug: '',
      city: '',
      description: '',
      coverImageUrl: '',
      joinPolicy: 'APPROVAL_REQUIRED',
      maxMembers: null
    },
    submitting: false,
    cities: ['广东', '杭州', '成都', '北京', '上海', '其他'],
    joinPolicyOptions: [
      { label: '开放加入', value: 'OPEN' },
      { label: '需审批', value: 'APPROVAL_REQUIRED' },
      { label: '禁止加入', value: 'CLOSED' }
    ]
  },

  onLoad() {
    // 默认值
    this.setData({ 'form.joinPolicy': 'APPROVAL_REQUIRED' });
  },

  onInput(e) {
    const field = e.currentTarget.dataset.field;
    const value = e.detail.value;
    this.setData({ [`form.${field}`]: value });
  },

  onCityChange(e) {
    const index = e.detail.value;
    this.setData({ 'form.city': this.data.cities[index] });
  },

  onJoinPolicyChange(e) {
    const index = e.detail.value;
    this.setData({ 'form.joinPolicy': this.data.joinPolicyOptions[index].value });
  },

  // 选择封面图片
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

  // 提交创建
  async onSubmit() {
    if (!this.validateForm()) return;
    this.setData({ submitting: true });
    try {
      const res = await api.groups.create(this.data.form);
      if (res.code === 200) {
        wx.showToast({ title: '创建成功', icon: 'success' });
        try { wx.setStorageSync('groupsNeedRefresh', true); } catch (e) {}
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
    const { name, slug, city, description } = this.data.form;
    if (!name || !name.trim()) {
      wx.showToast({ title: '请输入小组名称', icon: 'none' });
      return false;
    }
    if (!slug || !slug.trim()) {
      wx.showToast({ title: '请输入标识', icon: 'none' });
      return false;
    }
    if (!city || !city.trim()) {
      wx.showToast({ title: '请选择城市', icon: 'none' });
      return false;
    }
    if (!description || !description.trim()) {
      wx.showToast({ title: '请输入简介', icon: 'none' });
      return false;
    }
    return true;
  }
});
