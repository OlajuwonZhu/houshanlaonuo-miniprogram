const app = getApp();

Page({
  data: {
    climbingTeams: [],
    years: [],
    selectedYear: 0,
    page: 1,
    pageSize: 10,
    hasMore: true,
    isLoggedIn: false,
    canEdit: false,
    // 滑动相关数据
    touchStartX: 0,
    touchStartY: 0,
    currentSwipeIndex: -1
  },

  onLoad() {
    this.setData({
      isLoggedIn: app.globalData.isLoggedIn
    });
    this.loadYears();
    this.loadClimbingTeams();
  },

  onShow() {
    this.setData({
      isLoggedIn: app.globalData.isLoggedIn
    });
    // 重新加载数据以确保列表是最新的
    this.loadClimbingTeams(true);
  },

  loadYears() {
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let year = currentYear; year >= 1994; year--) {
      years.push(year);
    }
    this.setData({ years });
  },

  loadClimbingTeams(reset = false) {
    if (reset) {
      this.setData({
        climbingTeams: [],
        page: 1,
        hasMore: true
      });
    }

    const requestData = {
      page: this.data.page - 1,
      size: this.data.pageSize
    };
    
    // 只有当年份不为0时才添加year参数
    if (this.data.selectedYear !== 0) {
      requestData.year = this.data.selectedYear;
    }

    wx.request({
      url: `${app.globalData.baseUrl}/climbing-team`,
      data: requestData,
      header: app.globalData.token ? {
        'Authorization': `Bearer ${app.globalData.token}`
      } : {},
      success: (res) => {
        console.log('攀岩队API响应:', res);
        if (res.data.code === 200) {
          const responseData = res.data.data;
          const newTeams = Array.isArray(responseData) ? responseData : responseData.content || [];
          console.log('解析后的攀岩队数据:', newTeams);
          
          // 解析图片URLs和成员信息
          newTeams.forEach(team => {
            team.images = this.parseImages(team.imageUrls);
            team.members = this.parseMembers(team.members);
            
            // 格式化更新时间
            if (team.updatedAt) {
              team.updatedAt = this.formatDateTime(team.updatedAt);
            }
            
            // 检查当前用户是否可以编辑此攀岩队
            const currentUserId = app.globalData.userInfo?.id;
            const createdById = team.createdBy?.id || team.createdById;
            team.canEdit = this.data.isLoggedIn && currentUserId && currentUserId === createdById;
          });
          
          this.setData({
            climbingTeams: reset ? newTeams : [...this.data.climbingTeams, ...newTeams],
            hasMore: newTeams.length === this.data.pageSize,
            page: this.data.page + 1
          });
          console.log('设置后的climbingTeams数据:', this.data.climbingTeams);
        } else {
          console.error('攀岩队API调用失败:', res);
        }
      },
      fail: (err) => {
        console.error('攀岩队API请求失败:', err);
      }
    });
  },

  selectYear(e) {
    const year = parseInt(e.currentTarget.dataset.year);
    this.setData({ selectedYear: year });
    this.loadClimbingTeams(true);
  },

  loadMore() {
    this.loadClimbingTeams();
  },

  previewImage(e) {
    const urls = e.currentTarget.dataset.urls;
    const current = e.currentTarget.dataset.current;
    wx.previewImage({
      urls: urls,
      current: current
    });
  },

  formatTime(timeStr) {
    const date = new Date(timeStr);
    return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')}`;
  },

  // 格式化日期时间为 yyyy-MM-dd HH:mm:ss 格式
  formatDateTime(dateString) {
    if (!dateString) return '';
    
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  },

  // 解析图片URLs
  parseImages(imageUrls) {
    console.log('原始图片数据:', imageUrls, '类型:', typeof imageUrls);
    if (!imageUrls || imageUrls === 'null' || imageUrls === null || imageUrls === '') {
      console.log('图片数据为空，返回空数组');
      return [];
    }
    
    // 如果已经是数组，直接处理URL转换
    if (Array.isArray(imageUrls)) {
      console.log('图片数据已是数组:', imageUrls);
      return this.convertToFullUrls(imageUrls);
    }
    
    // 如果是字符串，先尝试解析JSON
    if (typeof imageUrls === 'string' && imageUrls.trim() !== '') {
      try {
        const parsed = JSON.parse(imageUrls);
        console.log('解析后的图片数据:', parsed);
        return Array.isArray(parsed) ? this.convertToFullUrls(parsed) : [];
      } catch (e) {
        // JSON解析失败，检查是否是逗号分隔的字符串
        if (imageUrls.includes(',')) {
          console.log('检测到逗号分隔的URL字符串:', imageUrls);
          const urls = imageUrls.split(',').map(url => url.trim()).filter(url => url);
          return this.convertToFullUrls(urls);
        } else {
          console.log('JSON解析失败，尝试作为单个URL处理:', imageUrls);
          return this.convertToFullUrls([imageUrls]);
        }
      }
    }
    
    return [];
  },

  // 转换相对URL为完整URL
  convertToFullUrls(urls) {
    console.log('转换前的URLs:', urls);
    const convertedUrls = urls.map(url => {
      if (url && url.startsWith('/api/files/')) {
        const fullUrl = `${app.globalData.baseUrl.replace('/api', '')}${url}`;
        console.log('转换URL:', url, '->', fullUrl);
        return fullUrl;
      }
      return url;
    }).filter(url => url && url.trim() !== '');
    console.log('转换后的URLs:', convertedUrls);
    return convertedUrls;
  },

  // 解析成员信息
  parseMembers(members) {
    console.log('原始成员数据:', members, '类型:', typeof members);
    if (!members || members === 'null' || members === null) {
      console.log('成员数据为空，返回空数组');
      return [];
    }
    
    // 如果已经是数组，直接返回
    if (Array.isArray(members)) {
      console.log('成员数据已是数组:', members);
      return members;
    }
    
    // 如果是字符串，尝试解析JSON
    if (typeof members === 'string' && members.trim() !== '') {
      try {
        const parsed = JSON.parse(members);
        console.log('解析后的成员数据:', parsed);
        return Array.isArray(parsed) ? parsed : [];
      } catch (e) {
        console.error('解析成员信息失败:', e, '原始数据:', members);
        return [];
      }
    }
    
    return [];
  },

  // 跳转到用户profile
  goToProfile(e) {
    console.log('点击成员，事件对象:', e);
    console.log('dataset:', e.currentTarget.dataset);
    
    // 在微信小程序中，data-user-id 会被转换为 dataset.userId
    const userId = e.currentTarget.dataset.userId;
    console.log('获取到的userId:', userId);
    
    if (userId) {
      console.log('准备跳转到profile页面，userId:', userId);
      wx.navigateTo({
        url: `/pages/user-detail/user-detail?userId=${userId}`
      });
    } else {
      console.error('未获取到userId，无法跳转');
    }
  },

  // 新增攀岩队
  addClimbingTeam() {
    wx.navigateTo({
      url: '/pages/edit/edit?type=climbing-team'
    });
  },

  // 滑动交互方法
  onTouchStart(e) {
    const touch = e.touches[0];
    this.setData({
      touchStartX: touch.clientX,
      touchStartY: touch.clientY
    });
  },

  onTouchMove(e) {
    const touch = e.touches[0];
    const index = e.currentTarget.dataset.index;
    const deltaX = touch.clientX - this.data.touchStartX;
    const deltaY = touch.clientY - this.data.touchStartY;
    
    if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 10) {
      const climbingTeams = this.data.climbingTeams;
      const maxOffset = -120;
      
      let offset = deltaX;
      if (offset > 0) offset = 0;
      if (offset < maxOffset) offset = maxOffset;
      
      climbingTeams[index].swipeOffset = offset;
      climbingTeams[index].swiping = true;
      
      climbingTeams.forEach((item, i) => {
        if (i !== index) {
          item.swipeOffset = 0;
          item.swiping = false;
        }
      });
      
      this.setData({
        climbingTeams: climbingTeams,
        currentSwipeIndex: index
      });
    }
  },

  onTouchEnd(e) {
    const index = e.currentTarget.dataset.index;
    const climbingTeams = this.data.climbingTeams;
    const currentOffset = climbingTeams[index].swipeOffset || 0;
    
    const threshold = -60;
    let finalOffset = 0;
    
    if (currentOffset < threshold) {
      finalOffset = -120;
    } else {
      finalOffset = 0;
    }
    
    climbingTeams[index].swipeOffset = finalOffset;
    climbingTeams[index].swiping = false;
    
    this.setData({
      climbingTeams: climbingTeams,
      currentSwipeIndex: finalOffset === 0 ? -1 : index
    });
  },

  resetSwipe() {
    const climbingTeams = this.data.climbingTeams;
    climbingTeams.forEach(item => {
      item.swipeOffset = 0;
      item.swiping = false;
    });
    this.setData({
      climbingTeams: climbingTeams,
      currentSwipeIndex: -1
    });
  },

  editClimbingTeam(e) {
    const id = e.currentTarget.dataset.id;
    this.resetSwipe();
    wx.navigateTo({
      url: `/pages/edit/edit?type=climbing-team&id=${id}`
    });
  },

  deleteClimbingTeam(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这个攀岩队信息吗？',
      success: (res) => {
        if (res.confirm) {
          this.performDelete(id);
        }
        this.resetSwipe();
      }
    });
  },

  performDelete(id) {
    wx.showLoading({
      title: '删除中...'
    });

    wx.request({
      url: `${app.globalData.baseUrl}/climbing-team/${id}`,
      method: 'DELETE',
      header: {
        'Authorization': `Bearer ${app.globalData.token}`,
        'Content-Type': 'application/json'
      },
      success: (res) => {
        wx.hideLoading();
        console.log('删除攀岩队响应:', res);
        
        if (res.data.code === 200) {
          wx.showToast({
            title: '删除成功',
            icon: 'success'
          });
          
          // 从列表中移除已删除的项目
          const climbingTeams = this.data.climbingTeams.filter(item => item.id !== id);
          this.setData({
            climbingTeams: climbingTeams
          });
        } else {
          wx.showToast({
            title: res.data.message || '删除失败',
            icon: 'none'
          });
        }
      },
      fail: (err) => {
        wx.hideLoading();
        console.error('删除攀岩队失败:', err);
        wx.showToast({
          title: '删除失败',
          icon: 'none'
        });
      }
    });
  },

  onShareAppMessage: function() {
    return {
      title: '后山老诺 - 攀岩队专区',
      path: '/pages/climbing-team/climbing-team'
    };
  }
});
