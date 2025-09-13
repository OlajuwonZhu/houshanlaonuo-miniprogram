const app = getApp();

Page({
  data: {
    editType: '', // profile, history, publication, freshmen, summer, association
    isEdit: false,
    editId: null,
    formData: {},
    selectedFile: null,
    publishYears: [],
    publishYearIndex: 0,
    uploadedImages: [],
    imageUrls: [],
    // 成员管理相关
    memberSearchKeyword: '',
    searchResults: [],
    selectedMembers: [],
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
      this.setData({ editId: id });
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
        this.setData({
          selectedFile: null,
          publishYears: this.generatePublishYears(),
          publishYearIndex: 0
        });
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
      case 'secretariat':
        formData = {
          year: new Date().getFullYear(),
          secretaryGeneral: '',
          deputySecretary: '',
          achievements: '',
          activities: '',
          description: '',
          imageUrls: ''
        };
        break;
      case 'climbing-team':
        formData = {
          year: new Date().getFullYear(),
          teamLeader: '',
          viceLeader: '',
          climbingRoutes: '',
          achievements: '',
          trainingActivities: '',
          competitions: '',
          equipment: '',
          description: '',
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
      case 'department':
        formData = {
          year: new Date().getFullYear(),
          departmentName: '',
          description: '',
          currentHead: '',
          responsibilities: '',
          achievements: '',
          imageUrls: ''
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
      case 'freshmen':
        url = `${app.globalData.baseUrl}/freshmen/teams/${id}`;
        break;
      case 'summer':
        url = `${app.globalData.baseUrl}/summer/teams/${id}`;
        break;
      case 'secretariat':
        url = `${app.globalData.baseUrl}/secretariat/${id}`;
        break;
      case 'climbing-team':
        url = `${app.globalData.baseUrl}/climbing-team/${id}`;
        break;
      case 'association':
        url = `${app.globalData.baseUrl}/association/info/${id}`;
        break;
      case 'department':
        url = `${app.globalData.baseUrl}/department/${id}`;
        break;
    }

    if (url) {
      wx.request({
        url: url,
        header: {
          'Authorization': `Bearer ${app.globalData.token}`
        },
        success: (res) => {
          console.log(`Loading ${type} data for ID ${id}:`, res);
          if (res.statusCode === 200) {
            // 处理部门数据的字段映射
            let formData = res.data.data;
            if (type === 'department') {
              formData = {
                ...res.data.data,
                departmentName: res.data.data.departmentName || '',
                currentHead: res.data.data.currentHead || '',
                responsibilities: res.data.data.responsibilities || '',
                achievements: res.data.data.achievements || '',
                description: res.data.data.description || '',
                imageUrls: res.data.data.imageUrls || '',
                year: res.data.data.year || new Date().getFullYear()
              };
            } else if (type === 'publication') {
              // 处理会刊数据
              console.log('Publication data received:', formData);
              formData = {
                ...res.data.data,
                title: res.data.data.title || '',
                description: res.data.data.description || '',
                publishYear: res.data.data.publishYear || new Date().getFullYear(),
                issueNumber: res.data.data.issueNumber || ''
              };
              console.log('Processed publication formData:', formData);
              
              // 设置年份选择器的索引
              const publishYears = this.generatePublishYears();
              const yearIndex = publishYears.findIndex(year => year === formData.publishYear);
              console.log('Setting publication year picker:', {
                publishYears: publishYears,
                formDataYear: formData.publishYear,
                yearIndex: yearIndex,
                finalIndex: yearIndex >= 0 ? yearIndex : 0
              });
              this.setData({
                publishYears: publishYears,
                publishYearIndex: yearIndex >= 0 ? yearIndex : 0
              });
            }
            
            this.setData({
              formData: formData
            });
            
            console.log('Final formData set in page:', this.data.formData);
            console.log('Page data after setting:', {
              editType: this.data.editType,
              isEdit: this.data.isEdit,
              formData: this.data.formData,
              publishYears: this.data.publishYears,
              publishYearIndex: this.data.publishYearIndex
            });
            
            // 解析图片数据
            if (['history', 'department', 'freshmen', 'summer', 'secretariat', 'climbing-team'].includes(type) && res.data.data.imageUrls) {
              try {
                let images = [];
                if (typeof res.data.data.imageUrls === 'string') {
                  if (res.data.data.imageUrls.includes(',')) {
                    images = res.data.data.imageUrls.split(',').map(url => url.trim()).filter(url => url);
                  } else {
                    images = JSON.parse(res.data.data.imageUrls);
                  }
                } else {
                  images = res.data.data.imageUrls;
                }
                this.setData({ uploadedImages: images || [] });
              } catch (e) {
                console.error('解析图片URLs失败', e);
                this.setData({ uploadedImages: [] });
              }
            }
            
            // 解析成员数据（新生队、暑期队、秘书处、攀岩队、部门）
            if (['freshmen', 'summer', 'secretariat', 'climbing-team', 'department'].includes(type) && res.data.data.members) {
              try {
                const members = JSON.parse(res.data.data.members);
                this.setData({ selectedMembers: members || [] });
              } catch (e) {
                console.error('解析成员数据失败', e);
                this.setData({ selectedMembers: [] });
              }
            }
            
            // 处理协会信息的图片URL
            if (type === 'association' && res.data.data.imageUrl) {
              this.setData({ uploadedImages: [res.data.data.imageUrl] });
            }
            
            // 解析图片URLs
            if (res.data.data.imageUrls) {
              try {
                let images = [];
                if (typeof res.data.data.imageUrls === 'string') {
                  // 如果是逗号分隔的字符串，先按逗号分割
                  if (res.data.data.imageUrls.includes(',')) {
                    images = res.data.data.imageUrls.split(',').map(url => url.trim()).filter(url => url);
                  } else {
                    // 尝试JSON解析
                    try {
                      images = JSON.parse(res.data.data.imageUrls);
                    } catch (jsonError) {
                      // 如果不是JSON，当作单个URL处理
                      images = [res.data.data.imageUrls];
                    }
                  }
                } else if (Array.isArray(res.data.data.imageUrls)) {
                  images = res.data.data.imageUrls;
                }
                
                // 转换为完整URL
                const fullUrls = images.map(url => {
                  if (url && url.startsWith('/api/files/')) {
                    return `${app.globalData.baseUrl.replace('/api', '')}${url}`;
                  }
                  return url;
                }).filter(url => url && url.trim() !== '');
                
                this.setData({ uploadedImages: fullUrls });
              } catch (e) {
                console.error('解析图片URLs失败', e);
                this.setData({ uploadedImages: [] });
              }
            }
          } else {
            console.error(`Failed to load ${type} data:`, res);
            wx.showToast({
              title: `加载${type}数据失败`,
              icon: 'error'
            });
          }
        },
        fail: (err) => {
          console.error(`加载${type}数据失败:`, err);
          wx.showToast({
            title: '网络请求失败',
            icon: 'error'
          });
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

    // 使用通用分类上传接口
    const uploadUrl = `${app.globalData.baseUrl}/upload/categorized-image`;
    
    // 根据编辑类型确定分类参数
    let category, subCategory;
    switch (this.data.editType) {
      case 'freshmen':
        category = 'teams';
        subCategory = 'freshmen';
        break;
      case 'summer':
        category = 'teams';
        subCategory = 'summer';
        break;
      case 'secretariat':
        category = 'teams';
        subCategory = 'secretariat';
        break;
      case 'climbing-team':
        category = 'teams';
        subCategory = 'climbing-team';
        break;
      case 'community':
        category = 'community';
        subCategory = 'posts';
        break;
      case 'history':
        category = 'history';
        subCategory = 'events';
        break;
      case 'department':
        category = 'departments';
        subCategory = 'info';
        break;
      default:
        // 使用原有的通用接口
        return this.uploadImagesLegacy(tempFilePaths);
    }

    const uploadPromises = tempFilePaths.map(filePath => {
      return new Promise((resolve, reject) => {
        wx.uploadFile({
          url: uploadUrl,
          filePath: filePath,
          name: 'file',
          formData: {
            'category': category,
            'subCategory': subCategory
          },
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
        if (res.statusCode === 200 && res.data.code === 200) {
          wx.showToast({
            title: '保存成功',
            icon: 'success'
          });
          setTimeout(() => {
            wx.navigateBack();
          }, 1500);
        } else {
          wx.showToast({
            title: res.data.message || '保存失败',
            icon: 'none'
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

    if (this.data.isEdit) {
      // 编辑模式只更新基本信息
      this.performSavePublication();
    } else {
      // 新增模式需要上传PDF文件
      if (!this.data.selectedFile) {
        wx.showToast({
          title: '请选择PDF文件',
          icon: 'none'
        });
        return;
      }
      this.uploadPublicationWithFile();
    }
  },

  uploadPublicationWithFile() {
    wx.showLoading({
      title: '上传中...'
    });

    const formData = {
      title: this.data.formData.title,
      description: this.data.formData.description || '',
      publishYear: this.data.formData.publishYear,
      issueNumber: this.data.formData.issueNumber || ''
    };

    wx.uploadFile({
      url: `${app.globalData.baseUrl}/publications`,
      filePath: this.data.selectedFile.path,
      name: 'file',
      formData: formData,
      header: {
        'Authorization': `Bearer ${app.globalData.token}`
      },
      success: (res) => {
        console.log('Upload response:', res);
        if (res.statusCode === 200) {
          const responseData = JSON.parse(res.data);
          if (responseData.code === 200) {
            wx.showToast({
              title: '上传成功',
              icon: 'success'
            });
            // 设置刷新标志，通知会刊列表页面需要刷新
            app.globalData.needRefreshPublications = true;
            setTimeout(() => {
              wx.navigateBack();
            }, 1500);
          } else {
            wx.showToast({
              title: responseData.message || '上传失败',
              icon: 'none'
            });
          }
        } else {
          wx.showToast({
            title: '上传失败',
            icon: 'error'
          });
        }
      },
      fail: (err) => {
        console.error('Upload failed:', err);
        wx.showToast({
          title: '上传失败',
          icon: 'error'
        });
      },
      complete: () => {
        wx.hideLoading();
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
          // 设置刷新标志，通知会刊列表页面需要刷新
          if (this.data.editType === 'publication') {
            app.globalData.needRefreshPublications = true;
          }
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

  // PDF文件选择
  choosePDF() {
    wx.chooseMessageFile({
      count: 1,
      type: 'file',
      extension: ['pdf'],
      success: (res) => {
        const file = res.tempFiles[0];
        if (file.size > 50 * 1024 * 1024) { // 50MB限制
          wx.showToast({
            title: '文件大小不能超过50MB',
            icon: 'none'
          });
          return;
        }
        
        this.setData({
          selectedFile: {
            name: file.name,
            path: file.path,
            size: file.size
          }
        });
        
        wx.showToast({
          title: '文件选择成功',
          icon: 'success'
        });
      },
      fail: (err) => {
        console.error('选择文件失败:', err);
        wx.showToast({
          title: '选择文件失败',
          icon: 'none'
        });
      }
    });
  },

  // 生成发布年份列表
  generatePublishYears() {
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let year = currentYear; year >= 1994; year--) {
      years.push(year);
    }
    return years;
  },

  // 发布年份选择
  onPublishYearChange(e) {
    const index = e.detail.value;
    const selectedYear = this.data.publishYears[index];
    this.setData({
      publishYearIndex: index,
      'formData.publishYear': selectedYear
    });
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
      imageUrls: JSON.stringify(this.data.uploadedImages),
      members: JSON.stringify(this.data.selectedMembers)
    };

    wx.showLoading({ title: '保存中...' });

    const requestConfig = {
      method: this.data.isEdit ? 'PUT' : 'POST',
      url: this.data.isEdit 
        ? `${app.globalData.baseUrl}/freshmen/teams/${this.data.editId}`
        : `${app.globalData.baseUrl}/freshmen/teams`,
      header: { 'Authorization': `Bearer ${app.globalData.token}` },
      data: data,
      success: (res) => {
        wx.hideLoading();
        if (res.statusCode === 200 && res.data.code === 200) {
          wx.showToast({ title: '保存成功', icon: 'success' });
          setTimeout(() => wx.navigateBack(), 1500);
        } else {
          wx.showToast({ title: res.data.message || '保存失败', icon: 'none' });
        }
      },
      fail: () => {
        wx.hideLoading();
        wx.showToast({ title: '网络错误', icon: 'none' });
      }
    };

    wx.request(requestConfig);
  },

  // 新增方法：保存暑期队信息
  saveSummerTeam() {
    if (!this.validateSummerTeamForm()) return;

    const data = {
      ...this.data.formData,
      imageUrls: JSON.stringify(this.data.uploadedImages),
      members: JSON.stringify(this.data.selectedMembers)
    };

    wx.showLoading({ title: '保存中...' });

    const requestConfig = {
      method: this.data.isEdit ? 'PUT' : 'POST',
      url: this.data.isEdit 
        ? `${app.globalData.baseUrl}/summer/teams/${this.data.editId}`
        : `${app.globalData.baseUrl}/summer/teams`,
      header: { 'Authorization': `Bearer ${app.globalData.token}` },
      data: data,
      success: (res) => {
        wx.hideLoading();
        if (res.statusCode === 200 && res.data.code === 200) {
          wx.showToast({ title: '保存成功', icon: 'success' });
          setTimeout(() => wx.navigateBack(), 1500);
        } else {
          wx.showToast({ title: res.data.message || '保存失败', icon: 'none' });
        }
      },
      fail: () => {
        wx.hideLoading();
        wx.showToast({ title: '网络错误', icon: 'none' });
      }
    };

    wx.request(requestConfig);
  },

  // 保存秘书处信息
  saveSecretariat() {
    if (!this.validateSecretariatForm()) return;

    const data = {
      ...this.data.formData,
      imageUrls: JSON.stringify(this.data.uploadedImages),
      members: JSON.stringify(this.data.selectedMembers)
    };

    wx.showLoading({ title: '保存中...' });

    const requestConfig = {
      method: this.data.isEdit ? 'PUT' : 'POST',
      url: this.data.isEdit 
        ? `${app.globalData.baseUrl}/secretariat/${this.data.editId}`
        : `${app.globalData.baseUrl}/secretariat`,
      header: { 'Authorization': `Bearer ${app.globalData.token}` },
      data: data,
      success: (res) => {
        wx.hideLoading();
        if (res.statusCode === 200 && res.data.code === 200) {
          wx.showToast({ title: '保存成功', icon: 'success' });
          setTimeout(() => wx.navigateBack(), 1500);
        } else {
          wx.showToast({ title: res.data.message || '保存失败', icon: 'none' });
        }
      },
      fail: () => {
        wx.hideLoading();
        wx.showToast({ title: '网络错误', icon: 'none' });
      }
    };

    wx.request(requestConfig);
  },

  // 保存攀岩队信息
  saveClimbingTeam() {
    if (!this.validateClimbingTeamForm()) return;

    const data = {
      ...this.data.formData,
      imageUrls: this.data.uploadedImages.join(','),
      members: JSON.stringify(this.data.selectedMembers)
    };

    wx.showLoading({ title: '保存中...' });

    const requestConfig = {
      method: this.data.isEdit ? 'PUT' : 'POST',
      url: this.data.isEdit 
        ? `${app.globalData.baseUrl}/climbing-team/${this.data.editId}`
        : `${app.globalData.baseUrl}/climbing-team`,
      header: { 'Authorization': `Bearer ${app.globalData.token}` },
      data: data,
      success: (res) => {
        wx.hideLoading();
        if (res.statusCode === 200 && res.data.code === 200) {
          wx.showToast({ title: '保存成功', icon: 'success' });
          setTimeout(() => wx.navigateBack(), 1500);
        } else {
          wx.showToast({ title: res.data.message || '保存失败', icon: 'none' });
        }
      },
      fail: () => {
        wx.hideLoading();
        wx.showToast({ title: '网络错误', icon: 'none' });
      }
    };

    wx.request(requestConfig);
  },

  // 新增方法：保存协会信息
  saveAssociationInfo() {
    if (!this.validateAssociationForm()) return;

    const data = this.data.formData;

    wx.showLoading({ title: '保存中...' });

    wx.request({
      url: this.data.isEdit 
        ? `${app.globalData.baseUrl}/association/info/${this.data.editId}`
        : `${app.globalData.baseUrl}/association/info`,
      method: this.data.isEdit ? 'PUT' : 'POST',
      header: { 'Authorization': `Bearer ${app.globalData.token}`, 'content-type': 'application/json' },
      data: data,
      success: (res) => {
        wx.hideLoading();
        if (res.statusCode === 200 && res.data.code === 200) {
          wx.showToast({ title: '保存成功', icon: 'success' });
          setTimeout(() => wx.navigateBack(), 1500);
        } else {
          wx.showToast({ title: res.data.message || '保存失败', icon: 'none' });
        }
      },
      fail: () => {
        wx.hideLoading();
        wx.showToast({ title: '网络错误', icon: 'none' });
      }
    });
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

    // 协会信息图片也使用通用接口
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

  goToPublish() {
    wx.switchTab({
      url: '/pages/community/community'
    });
  },

  // 成员搜索输入
  onMemberSearchInput(e) {
    this.setData({
      memberSearchKeyword: e.detail.value
    });
  },

  // 部门成员搜索输入
  onSearchInput(e) {
    this.setData({
      searchKeyword: e.detail.value
    });
  },

  // 年份选择器变化
  onYearPickerChange(e) {
    const yearIndex = parseInt(e.detail.value);
    const selectedYear = this.data.years[yearIndex];
    this.setData({
      yearIndex: yearIndex,
      'formData.year': selectedYear
    });
  },

  // 搜索成员
  async searchMembers() {
    const keyword = (this.data.memberSearchKeyword || this.data.searchKeyword || '').trim();
    if (!keyword) {
      wx.showToast({
        title: '请输入搜索关键词',
        icon: 'none'
      });
      return;
    }

    wx.showLoading({ title: '搜索中...' });

    try {
      const response = await new Promise((resolve, reject) => {
        wx.request({
          url: `${app.globalData.baseUrl}/user/search`,
          method: 'GET',
          data: { keyword },
          header: {
            'Authorization': `Bearer ${app.globalData.token}`,
            'content-type': 'application/json'
          },
          success: (res) => {
            if (res.statusCode === 200) {
              resolve(res.data);
            } else {
              reject(res);
            }
          },
          fail: reject
        });
      });

      if (response.code === 200) {
        // 过滤掉已经选择的成员，确保数据结构正确
        const selectedIds = this.data.selectedMembers.map(member => member.id).filter(id => id !== undefined);
        const filteredResults = response.data.filter(user => {
          // 确保用户对象有id属性
          if (!user || user.id === undefined) {
            console.warn('搜索结果中发现无效用户对象:', user);
            return false;
          }
          return !selectedIds.includes(user.id);
        });
        
        this.setData({
          searchResults: filteredResults
        });

        if (filteredResults.length === 0) {
          wx.showToast({
            title: '未找到匹配的成员',
            icon: 'none'
          });
        }
      }
    } catch (error) {
      console.error('搜索成员失败:', error);
      wx.showToast({
        title: '搜索失败',
        icon: 'none'
      });
    } finally {
      wx.hideLoading();
    }
  },

  // 添加成员
  addMember(e) {
    const user = e.currentTarget.dataset.user;
    
    // 验证用户对象
    if (!user || user.id === undefined) {
      console.error('无效的用户对象:', user);
      wx.showToast({
        title: '用户信息错误',
        icon: 'none'
      });
      return;
    }
    
    const selectedMembers = [...this.data.selectedMembers];
    
    // 检查是否已经添加
    if (selectedMembers.some(member => member && member.id === user.id)) {
      wx.showToast({
        title: '该成员已添加',
        icon: 'none'
      });
      return;
    }

    selectedMembers.push(user);
    
    // 从搜索结果中移除已添加的成员，确保数据安全
    const searchResults = this.data.searchResults.filter(item => {
      return item && item.id !== undefined && item.id !== user.id;
    });
    
    this.setData({
      selectedMembers,
      searchResults
    });

    wx.showToast({
      title: '添加成功',
      icon: 'success'
    });
  },

  // 移除成员
  removeMember(e) {
    const index = e.currentTarget.dataset.index;
    const selectedMembers = [...this.data.selectedMembers];
    selectedMembers.splice(index, 1);
    
    this.setData({
      selectedMembers
    });

    wx.showToast({
      title: '移除成功',
      icon: 'success'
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

  // 验证秘书处表单
  validateSecretariatForm() {
    const { year, secretaryGeneral, description } = this.data.formData;
    
    if (!year || year <= 0) {
      wx.showToast({ title: '请选择年份', icon: 'none' });
      return false;
    }
    
    if (!secretaryGeneral.trim()) {
      wx.showToast({ title: '请输入秘书长姓名', icon: 'none' });
      return false;
    }
    
    if (!description.trim()) {
      wx.showToast({ title: '请输入描述', icon: 'none' });
      return false;
    }
    
    return true;
  },

  // 验证攀岩队表单
  validateClimbingTeamForm() {
    const { year, teamLeader, description } = this.data.formData;
    
    if (!year || year <= 0) {
      wx.showToast({ title: '请选择年份', icon: 'none' });
      return false;
    }
    
    if (!teamLeader.trim()) {
      wx.showToast({ title: '请输入队长姓名', icon: 'none' });
      return false;
    }
    
    if (!description.trim()) {
      wx.showToast({ title: '请输入描述', icon: 'none' });
      return false;
    }
    
    return true;
  },

  // 验证部门表单
  validateDepartmentForm() {
    const { year, departmentName, description, currentHead } = this.data.formData;
    
    console.log('Validating form:', { year, departmentName, description, currentHead });
    
    if (!year || year <= 0) {
      console.log('Year validation failed:', year);
      wx.showToast({ title: '请选择年份', icon: 'none' });
      return false;
    }
    
    if (!departmentName || !departmentName.trim()) {
      console.log('Department name validation failed:', departmentName);
      wx.showToast({ title: '请输入部门名称', icon: 'none' });
      return false;
    }
    
    if (!description || !description.trim()) {
      console.log('Description validation failed:', description);
      wx.showToast({ title: '请输入部门介绍', icon: 'none' });
      return false;
    }
    
    if (!currentHead || !currentHead.trim()) {
      console.log('Current head validation failed:', currentHead);
      wx.showToast({ title: '请输入部长姓名', icon: 'none' });
      return false;
    }
    
    console.log('Validation passed');
    return true;
  },

  // 保存部门信息
  saveDepartment() {
    console.log('saveDepartment called');
    console.log('formData:', this.data.formData);
    
    if (!this.validateDepartmentForm()) {
      console.log('Validation failed');
      return;
    }

    const data = {
      ...this.data.formData,
      imageUrls: JSON.stringify(this.data.uploadedImages || []),
      members: JSON.stringify(this.data.selectedMembers || [])
    };
    
    console.log('Sending data:', data);

    wx.showLoading({ title: '保存中...' });

    wx.request({
      url: this.data.isEdit 
        ? `${app.globalData.baseUrl}/department/${this.data.editId}`
        : `${app.globalData.baseUrl}/department`,
      method: this.data.isEdit ? 'PUT' : 'POST',
      header: { 'Authorization': `Bearer ${app.globalData.token}`, 'content-type': 'application/json' },
      data: data,
      success: (res) => {
        wx.hideLoading();
        if (res.statusCode === 200 && res.data.code === 200) {
          wx.showToast({ title: '保存成功', icon: 'success' });
          setTimeout(() => wx.navigateBack(), 1500);
        } else {
          wx.showToast({ title: res.data.message || '保存失败', icon: 'none' });
        }
      },
      fail: () => {
        wx.hideLoading();
        wx.showToast({ title: '网络错误', icon: 'none' });
      }
    });
  },

  // 新增方法：保存攀岩队信息
  saveClimbingTeam() {
    if (!this.validateClimbingTeamForm()) return;

    const data = {
      ...this.data.formData,
      imageUrls: JSON.stringify(this.data.uploadedImages),
      members: JSON.stringify(this.data.selectedMembers)
    };

    wx.showLoading({ title: '保存中...' });

    const requestConfig = {
      method: this.data.isEdit ? 'PUT' : 'POST',
      url: this.data.isEdit 
        ? `${app.globalData.baseUrl}/climbing-team/${this.data.editId}`
        : `${app.globalData.baseUrl}/climbing-team`,
      header: { 
        'Authorization': `Bearer ${app.globalData.token}`,
        'content-type': 'application/json'
      },
      data: data,
      success: (res) => {
        wx.hideLoading();
        if (res.statusCode === 200 && res.data.code === 200) {
          wx.showToast({ title: '保存成功', icon: 'success' });
          setTimeout(() => wx.navigateBack(), 1500);
        } else {
          wx.showToast({ title: res.data.message || '保存失败', icon: 'none' });
        }
      },
      fail: () => {
        wx.hideLoading();
        wx.showToast({ title: '网络错误', icon: 'none' });
      }
    };

    wx.request(requestConfig);
  },

  // 新增方法：验证秘书处表单
  validateSecretariatForm() {
    const { secretaryGeneral, description } = this.data.formData;
    
    if (!secretaryGeneral || !secretaryGeneral.trim()) {
      wx.showToast({ title: '请输入秘书长姓名', icon: 'none' });
      return false;
    }
    
    if (!description || !description.trim()) {
      wx.showToast({ title: '请输入描述', icon: 'none' });
      return false;
    }
    
    return true;
  },

  // 新增方法：验证攀岩队表单
  validateClimbingTeamForm() {
    const { teamLeader, description } = this.data.formData;
    
    if (!teamLeader || !teamLeader.trim()) {
      wx.showToast({ title: '请输入队长姓名', icon: 'none' });
      return false;
    }
    
    if (!description || !description.trim()) {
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

  // 跳转到用户详情页面
  goToProfile(e) {
    console.log('=== 编辑页面 goToProfile 被调用 ===');
    console.log('编辑页面点击成员 - dataset:', e.currentTarget.dataset);
    
    const userId = e.currentTarget.dataset.userId;
    console.log('编辑页面获取userId:', userId, '类型:', typeof userId);
    
    if (userId) {
      wx.navigateTo({
        url: `/pages/user-detail/user-detail?userId=${userId}`
      });
    } else {
      console.error('编辑页面未获取到用户ID, dataset:', e.currentTarget.dataset);
      wx.showToast({
        title: '未获取到用户ID',
        icon: 'none'
      });
    }
  },

  goBack() {
    wx.navigateBack();
  }
});
