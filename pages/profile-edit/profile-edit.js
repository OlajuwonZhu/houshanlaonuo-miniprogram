// pages/profile-edit/profile-edit.js
const { api } = require('../../utils/api.js');
const app = getApp();

Page({
  data: {
    userInfo: {
      name: '',
      mountainName: '',
      enrollmentYear: '',
      className: '',
      currentJob: '',
      bio: '',
      phoneNumber: '',
      email: '',
      avatarUrl: ''
    },
    years: [], // 年份选项
    isSubmitting: false,
    isUploadingAvatar: false
  },

  onLoad: function (options) {
    this.loadUserInfo();
    this.generateYearOptions();
  },

  // 生成年份选项
  generateYearOptions() {
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let year = 1994; year <= currentYear; year++) {
      years.push(year);
    }
    this.setData({ years: years.reverse() });
  },

  // 加载用户信息
  async loadUserInfo() {
    try {
      // 检查登录状态
      if (!app.globalData.token) {
        wx.showToast({
          title: '请先登录',
          icon: 'none'
        });
        setTimeout(() => {
          wx.navigateBack();
        }, 1500);
        return;
      }

      console.log('开始加载用户信息...');
      
      // 直接使用wx.request调用API
      const response = await new Promise((resolve, reject) => {
        wx.request({
          url: `${app.globalData.baseUrl}/user/info`,
          method: 'GET',
          header: {
            'Authorization': `Bearer ${app.globalData.token}`,
            'content-type': 'application/json'
          },
          success: (res) => {
            console.log('API调用成功:', res);
            resolve(res.data);
          },
          fail: (err) => {
            console.error('API调用失败:', err);
            reject(err);
          }
        });
      });
      
      console.log('用户信息API响应:', response);
      
      if (response.code === 200 && response.data) {
        this.setData({
          userInfo: {
            name: response.data.name || '',
            mountainName: response.data.mountainName || '',
            enrollmentYear: response.data.enrollmentYear || '',
            className: response.data.className || '',
            currentJob: response.data.currentJob || '',
            bio: response.data.bio || '',
            phoneNumber: response.data.phoneNumber || '',
            email: response.data.email || '',
            avatarUrl: response.data.avatarUrl || ''
          }
        });
        console.log('用户信息已加载:', this.data.userInfo);
      } else {
        console.error('用户信息响应格式错误:', response);
        wx.showToast({
          title: response.message || '加载用户信息失败',
          icon: 'none'
        });
      }
    } catch (error) {
      console.error('加载用户信息失败:', error);
      wx.showToast({
        title: '网络错误，请重试',
        icon: 'none'
      });
    }
  },

  // 输入框变化处理
  onInputChange(e) {
    const { field } = e.currentTarget.dataset;
    const { value } = e.detail;
    this.setData({
      [`userInfo.${field}`]: value
    });
  },

  // 年份选择
  onYearChange(e) {
    const yearIndex = e.detail.value;
    const selectedYear = this.data.years[yearIndex];
    this.setData({
      'userInfo.enrollmentYear': selectedYear
    });
  },

  // 选择头像
  chooseAvatar() {
    if (this.data.isUploadingAvatar) return;

    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      maxDuration: 30,
      camera: 'back',
      success: (res) => {
        const tempFilePath = res.tempFiles[0].tempFilePath;
        this.uploadAvatar(tempFilePath);
      },
      fail: (err) => {
        console.error('选择图片失败:', err);
        wx.showToast({
          title: '选择图片失败',
          icon: 'none'
        });
      }
    });
  },

  // 上传头像
  uploadAvatar(filePath) {
    this.setData({ isUploadingAvatar: true });

    wx.showLoading({
      title: '上传中...'
    });

    wx.uploadFile({
      url: `${app.globalData.baseUrl}/upload/avatar`,
      filePath: filePath,
      name: 'file',
      header: {
        'Authorization': `Bearer ${app.globalData.token}`
      },
      success: (res) => {
        try {
          const data = JSON.parse(res.data);
          if (data.code === 200) {
            // 转换为完整URL
            let avatarUrl = data.data;
            if (avatarUrl.startsWith('/api/files/')) {
              avatarUrl = `${app.globalData.baseUrl.replace('/api', '')}${avatarUrl}`;
            }
            
            console.log('头像上传成功，URL:', avatarUrl);
            
            this.setData({
              'userInfo.avatarUrl': avatarUrl
            });
            
            console.log('头像URL已设置:', this.data.userInfo.avatarUrl);
            
            wx.showToast({
              title: '头像上传成功',
              icon: 'success'
            });
          } else {
            throw new Error(data.message || '上传失败');
          }
        } catch (e) {
          console.error('解析上传响应失败:', e);
          wx.showToast({
            title: '上传失败',
            icon: 'none'
          });
        }
      },
      fail: (err) => {
        console.error('上传头像失败:', err);
        wx.showToast({
          title: '上传失败',
          icon: 'none'
        });
      },
      complete: () => {
        wx.hideLoading();
        this.setData({ isUploadingAvatar: false });
      }
    });
  },

  // 使用微信头像 - 新版API
  onChooseAvatar(e) {
    const { avatarUrl } = e.detail;
    console.log('选择的微信头像URL:', avatarUrl);

    // 如果是本地临时路径（wxfile://），直接上传到后端 /upload/avatar
    if (/^wxfile:\/\//i.test(avatarUrl)) {
      this.uploadAvatar(avatarUrl);
      return;
    }

    // 如果是远端http(s)头像（如微信头像CDN），调用后端抓取上传接口 /upload/fetch-avatar
    if (/^https?:\/\//i.test(avatarUrl)) {
      wx.showLoading({ title: '同步头像中...' });
      wx.request({
        url: `${app.globalData.baseUrl}/upload/fetch-avatar`,
        method: 'POST',
        data: { url: avatarUrl },
        header: {
          'Authorization': `Bearer ${app.globalData.token}`,
          'content-type': 'application/json'
        },
        success: (res) => {
          wx.hideLoading();
          if (res.statusCode === 200 && res.data && res.data.code === 200) {
            let finalUrl = res.data.data;
            if (finalUrl && finalUrl.startsWith('/api/files/')) {
              finalUrl = `${app.globalData.baseUrl.replace('/api', '')}${finalUrl}`;
            }
            this.setData({ 'userInfo.avatarUrl': finalUrl });
            wx.showToast({ title: '头像已同步', icon: 'success' });
          } else {
            wx.showToast({ title: res.data?.message || '同步失败', icon: 'none' });
          }
        },
        fail: (err) => {
          wx.hideLoading();
          console.error('fetch-avatar失败:', err);
          wx.showToast({ title: '网络错误', icon: 'none' });
        }
      });
      return;
    }

    // 其他情况，回退提示
    wx.showToast({ title: '头像来源不支持，请重新选择', icon: 'none' });
  },

  // 保留旧方法以防兼容性问题
  useWechatAvatar() {
    wx.showToast({
      title: '请点击"使用微信头像"按钮',
      icon: 'none'
    });
  },

  // 表单验证
  validateForm() {
    const { name, mountainName, enrollmentYear } = this.data.userInfo;
    
    if (!name || !name.trim()) {
      wx.showToast({
        title: '请输入真实姓名',
        icon: 'none'
      });
      return false;
    }

    if (!mountainName || !mountainName.trim()) {
      wx.showToast({
        title: '请输入山号',
        icon: 'none'
      });
      return false;
    }

    if (!enrollmentYear) {
      wx.showToast({
        title: '请选择入学年份',
        icon: 'none'
      });
      return false;
    }

    return true;
  },

  // 提交表单
  async submitForm() {
    if (!this.validateForm() || this.data.isSubmitting) {
      return;
    }

    this.setData({ isSubmitting: true });

    try {
      const response = await new Promise((resolve, reject) => {
        wx.request({
          url: `${app.globalData.baseUrl}/user/profile`,
          method: 'PUT',
          data: this.data.userInfo,
          header: {
            'Authorization': `Bearer ${app.globalData.token}`,
            'content-type': 'application/json'
          },
          success: (res) => {
            console.log('更新API调用成功:', res);
            resolve(res.data);
          },
          fail: (err) => {
            console.error('更新API调用失败:', err);
            reject(err);
          }
        });
      });
      
      console.log('更新用户信息响应:', response);
      
      if (response.code === 200) {
        wx.showToast({
          title: '保存成功',
          icon: 'success'
        });
        
        // 更新全局用户信息
        app.globalData.userInfo = response.data;
        
        // 触发页面事件，通知其他页面更新
        const pages = getCurrentPages();
        if (pages.length > 1) {
          const prevPage = pages[pages.length - 2];
          if (prevPage.route === 'pages/profile/profile' && prevPage.onShow) {
            // 延迟执行，确保页面返回后再刷新
            setTimeout(() => {
              prevPage.onShow();
            }, 100);
          }
        }
        
        // 返回上一页
        setTimeout(() => {
          wx.navigateBack();
        }, 1500);
      } else {
        wx.showToast({
          title: response.message || '保存失败',
          icon: 'none'
        });
      }
    } catch (error) {
      console.error('保存失败:', error);
      wx.showToast({
        title: '网络错误，请重试',
        icon: 'none'
      });
    } finally {
      this.setData({ isSubmitting: false });
    }
  }
});
