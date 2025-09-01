const app = getApp();

Page({
  data: {
    editType: '', // profile, history, publication, freshmen, summer, association
    isEdit: false,
    itemId: null,
    formData: {},
    uploadedImages: [],
    eventTypes: [
      { value: 'GENERAL', text: '一般事件' },
      { value: 'ACTIVITY', text: '活动' },
      { value: 'ACHIEVEMENT', text: '成就' },
      { value: 'MILESTONE', text: '里程碑' },
      { value: 'ANNIVERSARY', text: '周年纪念' }
    ],
    eventTypeIndex: 0,
    years: [],
    yearIndex: 0,
    enrollmentYears: [],
    enrollmentYearIndex: 0,
    teamYears: [],
    teamYearIndex: 0,
    infoTypes: [
      { value: 'FLAG', text: '会旗' },
      { value: 'EMBLEM', text: '会徽' },
      { value: 'SONG', text: '会歌' },
      { value: 'FOUNDATION', text: '山诺基金会' }
    ],
    infoTypeIndex: 0
  },

  onLoad(options) {
    const editType = options.type;
    const id = options.id;
    
    this.setData({
      editType: editType,
      isEdit: !!id
    });

    this.initFormData(editType);
    this.loadPickerData();
    
    if (id) {
      this.loadEditData(editType, id);
    }
  },

  initFormData(type) {
    let formData = {};
    
    switch (type) {
      case 'profile':
        formData = app.globalData.userInfo || {};
        break;
      case 'history':
        formData = {
          title: '',
          description: '',
          eventDate: '',
          eventYear: new Date().getFullYear(),
          eventMonth: new Date().getMonth() + 1,
          eventType: 'GENERAL',
          imageUrls: ''
        };
        break;
      case 'publication':
        formData = {
          title: '',
          description: '',
          publishYear: new Date().getFullYear(),
          issueNumber: ''
        };
        break;
      case 'freshmen':
        formData = {
          year: new Date().getFullYear(),
          title: '',
          description: '',
          teamLeader: '',
          memberCount: '',
          activities: '',
          achievements: '',
          imageUrls: ''
        };
        break;
      case 'summer':
        formData = {
          year: new Date().getFullYear(),
          title: '',
          description: '',
          destination: '',
          teamLeader: '',
          memberCount: '',
          durationDays: '',
          activities: '',
          achievements: '',
          imageUrls: ''
        };
        break;
      case 'association':
        formData = {
          infoType: 'FLAG',
          title: '',
          content: '',
          imageUrl: '',
          fileUrl: '',
          displayOrder: 1
        };
        break;
    }
    
    this.setData({ formData });
  },

  loadPickerData() {
    // 生成年份数据
    const currentYear = new Date().getFullYear();
    const enrollmentYears = [];
    const publishYears = [];
    const teamYears = [];
    
    for (let year = currentYear; year >= 1990; year--) {
      enrollmentYears.push(year);
      publishYears.push(year);
      teamYears.push(year);
    }
    
    this.setData({
      enrollmentYears,
      years: publishYears,
      teamYears
    });
  },

  loadEditData(type, id) {
    let url = '';
    switch (type) {
      case 'history':
        url = `${app.globalData.baseUrl}/history/events/${id}`;
        break;
      case 'publication':
        url = `${app.globalData.baseUrl}/publications/${id}`;
        break;
    }

    if (url) {
      wx.request({
        url: url,
        header: {
          'Authorization': `Bearer ${app.globalData.token}`
        },
        success: (res) => {
          if (res.statusCode === 200) {
            this.setData({
              formData: res.data.data
            });
            
            if (type === 'history' && res.data.data.imageUrls) {
              try {
                const images = JSON.parse(res.data.data.imageUrls);
                this.setData({ uploadedImages: images });
              } catch (e) {
                console.error('解析图片URLs失败', e);
              }
            }
          }
        }
      });
    }
  },

  onInputChange(e) {
    const field = e.currentTarget.dataset.field;
    const value = e.detail.value;
    this.setData({
      [`formData.${field}`]: value
    });
  },

  onYearChange(e) {
    const index = e.detail.value;
    const year = this.data.enrollmentYears[index];
    this.setData({
      enrollmentYearIndex: index,
      'formData.enrollmentYear': year
    });
  },

  onPublishYearChange(e) {
    const index = e.detail.value;
    const year = this.data.publishYears[index];
    this.setData({
      publishYearIndex: index,
      'formData.publishYear': year
    });
  },

  onDateChange(e) {
    const date = e.detail.value;
    const dateObj = new Date(date);
    this.setData({
      'formData.eventDate': date,
      'formData.eventYear': dateObj.getFullYear(),
      'formData.eventMonth': dateObj.getMonth() + 1
    });
  },

  onEventTypeChange(e) {
    const index = e.detail.value;
    const eventType = this.data.eventTypes[index];
    this.setData({
      eventTypeIndex: index,
      'formData.eventType': eventType.value
    });
  },

  chooseImage() {
    wx.chooseImage({
      count: 9 - this.data.uploadedImages.length,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        this.uploadImages(res.tempFilePaths);
      }
    });
  },

  uploadImages(tempFilePaths) {
    wx.showLoading({
      title: '上传中...'
    });

    const uploadPromises = tempFilePaths.map(filePath => {
      return new Promise((resolve, reject) => {
        wx.uploadFile({
          url: `${app.globalData.baseUrl}/upload/image`,
          filePath: filePath,
          name: 'file',
          header: {
            'Authorization': `Bearer ${app.globalData.token}`
          },
          success: (res) => {
            const data = JSON.parse(res.data);
            if (data.code === 200) {
              resolve(data.data);
            } else {
              reject(data.message);
            }
          },
          fail: reject
        });
      });
    });

    Promise.all(uploadPromises)
      .then(imageUrls => {
        const newImages = [...this.data.uploadedImages, ...imageUrls];
        this.setData({ uploadedImages: newImages });
        wx.hideLoading();
        wx.showToast({
          title: '上传成功',
          icon: 'success'
        });
      })
      .catch(error => {
        wx.hideLoading();
        wx.showToast({
          title: '上传失败',
          icon: 'error'
        });
      });
  },

  deleteImage(e) {
    const index = e.currentTarget.dataset.index;
    const images = this.data.uploadedImages;
    images.splice(index, 1);
    this.setData({ uploadedImages: images });
  },

  previewImage(e) {
    const url = e.currentTarget.dataset.url;
    wx.previewImage({
      urls: this.data.uploadedImages,
      current: url
    });
  },

  choosePDF() {
    // 微信小程序暂不支持直接选择PDF文件
    // 这里提示用户通过其他方式上传
    wx.showModal({
      title: '文件上传',
      content: '由于小程序限制，PDF文件需要通过管理后台上传。请联系管理员协助上传。',
      showCancel: false
    });
  },

  saveProfile() {
    if (!this.validateProfileForm()) {
      return;
    }

    wx.showLoading({
      title: '保存中...'
    });

    wx.request({
      url: `${app.globalData.baseUrl}/user/info`,
      method: 'PUT',
      data: this.data.formData,
      header: {
        'Authorization': `Bearer ${app.globalData.token}`,
        'content-type': 'application/json'
      },
      success: (res) => {
        if (res.statusCode === 200) {
          app.globalData.userInfo = res.data.data;
          wx.showToast({
            title: '保存成功',
            icon: 'success'
          });
          setTimeout(() => {
            wx.navigateBack();
          }, 1500);
        } else {
          wx.showToast({
            title: '保存失败',
            icon: 'error'
          });
        }
      },
      complete: () => {
        wx.hideLoading();
      }
    });
  },

  saveEvent() {
    if (!this.validateEventForm()) {
      return;
    }

    const formData = { ...this.data.formData };
    if (this.data.uploadedImages.length > 0) {
      formData.imageUrls = JSON.stringify(this.data.uploadedImages);
    }

    wx.showLoading({
      title: '保存中...'
    });

    const method = this.data.isEdit ? 'PUT' : 'POST';
    const url = this.data.isEdit 
      ? `${app.globalData.baseUrl}/history/events/${formData.id}`
      : `${app.globalData.baseUrl}/history/events`;

    wx.request({
      url: url,
      method: method,
      data: formData,
      header: {
        'Authorization': `Bearer ${app.globalData.token}`,
        'content-type': 'application/json'
      },
      success: (res) => {
        if (res.statusCode === 200) {
          wx.showToast({
            title: '保存成功',
            icon: 'success'
          });
          setTimeout(() => {
            wx.navigateBack();
          }, 1500);
        } else {
          wx.showToast({
            title: '保存失败',
            icon: 'error'
          });
        }
      },
      complete: () => {
        wx.hideLoading();
      }
    });
  },

  savePublication() {
    if (!this.validatePublicationForm()) {
      return;
    }

    wx.showModal({
      title: '提示',
      content: '会刊PDF文件需要通过管理后台上传，这里只保存基本信息。',
      success: (res) => {
        if (res.confirm) {
          this.performSavePublication();
        }
      }
    });
  },

  performSavePublication() {
    wx.showLoading({
      title: '保存中...'
    });

    const method = this.data.isEdit ? 'PUT' : 'POST';
    const url = this.data.isEdit 
      ? `${app.globalData.baseUrl}/publications/${this.data.formData.id}`
      : `${app.globalData.baseUrl}/publications`;

    wx.request({
      url: url,
      method: method,
      data: this.data.formData,
      header: {
        'Authorization': `Bearer ${app.globalData.token}`,
        'content-type': 'application/json'
      },
      success: (res) => {
        if (res.statusCode === 200) {
          wx.showToast({
            title: '保存成功',
            icon: 'success'
          });
          setTimeout(() => {
            wx.navigateBack();
          }, 1500);
        } else {
          wx.showToast({
            title: '保存失败',
            icon: 'error'
          });
        }
      },
      complete: () => {
        wx.hideLoading();
      }
    });
  },

  validateProfileForm() {
    const { name, mountainName } = this.data.formData;
    if (!name || !mountainName) {
      wx.showToast({
        title: '请填写姓名和山号',
        icon: 'none'
      });
      return false;
    }
    return true;
  },

  validateEventForm() {
    const { title, description, eventDate } = this.data.formData;
    if (!title || !description || !eventDate) {
      wx.showToast({
        title: '请填写完整信息',
        icon: 'none'
      });
      return false;
    }
    return true;
  },

  validatePublicationForm() {
    const { title, publishYear } = this.data.formData;
    if (!title || !publishYear) {
      wx.showToast({
        title: '请填写标题和年份',
        icon: 'none'
      });
      return false;
    }
    return true;
  },

  // 新增方法：团队年份选择
  onTeamYearChange(e) {
    const index = e.detail.value;
    this.setData({
      teamYearIndex: index,
      'formData.year': this.data.teamYears[index]
    });
  },

  // 新增方法：信息类型选择
  onInfoTypeChange(e) {
    const index = e.detail.value;
    const infoType = this.data.infoTypes[index];
    this.setData({
      infoTypeIndex: index,
      'formData.infoType': infoType.value
    });
  },

  // 新增方法：保存新生队信息
  saveFreshmenTeam() {
    if (!this.validateTeamForm()) return;

    const data = {
      ...this.data.formData,
      imageUrls: this.data.uploadedImages.join(',')
    };

    wx.showLoading({ title: '保存中...' });

    const request = this.data.isEdit 
      ? wx.request({
          url: `${app.globalData.baseUrl}/freshmen/teams/${this.data.itemId}`,
          method: 'PUT',
          header: { 'Authorization': `Bearer ${app.globalData.token}` },
          data: data
        })
      : wx.request({
          url: `${app.globalData.baseUrl}/freshmen/teams`,
          method: 'POST',
          header: { 'Authorization': `Bearer ${app.globalData.token}` },
          data: data
        });

    request.success = (res) => {
      wx.hideLoading();
      if (res.data.code === 200) {
        wx.showToast({ title: '保存成功', icon: 'success' });
        setTimeout(() => wx.navigateBack(), 1500);
      } else {
        wx.showToast({ title: res.data.message || '保存失败', icon: 'none' });
      }
    };

    request.fail = () => {
      wx.hideLoading();
      wx.showToast({ title: '网络错误', icon: 'none' });
    };
  },

  // 新增方法：保存暑期队信息
  saveSummerTeam() {
    if (!this.validateSummerTeamForm()) return;

    const data = {
      ...this.data.formData,
      imageUrls: this.data.uploadedImages.join(',')
    };

    wx.showLoading({ title: '保存中...' });

    const request = this.data.isEdit 
      ? wx.request({
          url: `${app.globalData.baseUrl}/summer/teams/${this.data.itemId}`,
          method: 'PUT',
          header: { 'Authorization': `Bearer ${app.globalData.token}` },
          data: data
        })
      : wx.request({
          url: `${app.globalData.baseUrl}/summer/teams`,
          method: 'POST',
          header: { 'Authorization': `Bearer ${app.globalData.token}` },
          data: data
        });

    request.success = (res) => {
      wx.hideLoading();
      if (res.data.code === 200) {
        wx.showToast({ title: '保存成功', icon: 'success' });
        setTimeout(() => wx.navigateBack(), 1500);
      } else {
        wx.showToast({ title: res.data.message || '保存失败', icon: 'none' });
      }
    };

    request.fail = () => {
      wx.hideLoading();
      wx.showToast({ title: '网络错误', icon: 'none' });
    };
  },

  // 新增方法：保存协会信息
  saveAssociationInfo() {
    if (!this.validateAssociationForm()) return;

    const data = this.data.formData;

    wx.showLoading({ title: '保存中...' });

    const request = this.data.isEdit 
      ? wx.request({
          url: `${app.globalData.baseUrl}/association/info/${this.data.itemId}`,
          method: 'PUT',
          header: { 'Authorization': `Bearer ${app.globalData.token}` },
          data: data
        })
      : wx.request({
          url: `${app.globalData.baseUrl}/association/info`,
          method: 'POST',
          header: { 'Authorization': `Bearer ${app.globalData.token}` },
          data: data
        });

    request.success = (res) => {
      wx.hideLoading();
      if (res.data.code === 200) {
        wx.showToast({ title: '保存成功', icon: 'success' });
        setTimeout(() => wx.navigateBack(), 1500);
      } else {
        wx.showToast({ title: res.data.message || '保存失败', icon: 'none' });
      }
    };

    request.fail = () => {
      wx.hideLoading();
      wx.showToast({ title: '网络错误', icon: 'none' });
    };
  },

  // 新增方法：选择协会信息图片
  chooseAssociationImage() {
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        this.uploadAssociationImage(res.tempFilePaths[0]);
      }
    });
  },

  // 新增方法：上传协会信息图片
  uploadAssociationImage(tempFilePath) {
    wx.showLoading({ title: '上传中...' });

    wx.uploadFile({
      url: `${app.globalData.baseUrl}/upload/image`,
      filePath: tempFilePath,
      name: 'file',
      header: {
        'Authorization': `Bearer ${app.globalData.token}`
      },
      success: (res) => {
        wx.hideLoading();
        const data = JSON.parse(res.data);
        if (data.code === 200) {
          this.setData({
            'formData.imageUrl': data.data
          });
        } else {
          wx.showToast({ title: '上传失败', icon: 'none' });
        }
      },
      fail: () => {
        wx.hideLoading();
        wx.showToast({ title: '上传失败', icon: 'none' });
      }
    });
  },

  // 新增方法：删除协会信息图片
  deleteAssociationImage() {
    this.setData({
      'formData.imageUrl': ''
    });
  },

  // 新增方法：验证团队表单
  validateTeamForm() {
    const { title, teamLeader, memberCount, description } = this.data.formData;
    
    if (!title.trim()) {
      wx.showToast({ title: '请输入标题', icon: 'none' });
      return false;
    }
    
    if (!teamLeader.trim()) {
      wx.showToast({ title: '请输入队长姓名', icon: 'none' });
      return false;
    }
    
    if (!memberCount || memberCount <= 0) {
      wx.showToast({ title: '请输入正确的成员数量', icon: 'none' });
      return false;
    }
    
    if (!description.trim()) {
      wx.showToast({ title: '请输入描述', icon: 'none' });
      return false;
    }
    
    return true;
  },

  // 新增方法：验证暑期队表单
  validateSummerTeamForm() {
    const { title, destination, teamLeader, memberCount, durationDays, description } = this.data.formData;
    
    if (!title.trim()) {
      wx.showToast({ title: '请输入标题', icon: 'none' });
      return false;
    }
    
    if (!destination.trim()) {
      wx.showToast({ title: '请输入目的地', icon: 'none' });
      return false;
    }
    
    if (!teamLeader.trim()) {
      wx.showToast({ title: '请输入队长姓名', icon: 'none' });
      return false;
    }
    
    if (!memberCount || memberCount <= 0) {
      wx.showToast({ title: '请输入正确的成员数量', icon: 'none' });
      return false;
    }
    
    if (!durationDays || durationDays <= 0) {
      wx.showToast({ title: '请输入正确的活动天数', icon: 'none' });
      return false;
    }
    
    if (!description.trim()) {
      wx.showToast({ title: '请输入描述', icon: 'none' });
      return false;
    }
    
    return true;
  },

  // 新增方法：验证协会信息表单
  validateAssociationForm() {
    const { title, content } = this.data.formData;
    
    if (!title.trim()) {
      wx.showToast({ title: '请输入标题', icon: 'none' });
      return false;
    }
    
    if (!content.trim()) {
      wx.showToast({ title: '请输入内容', icon: 'none' });
      return false;
    }
    
    return true;
  },

  goBack() {
    wx.navigateBack();
  }
});
