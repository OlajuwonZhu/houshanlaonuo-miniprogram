const app = getApp();

Page({
  data: {
    teams: [],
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
    this.loadTeams();
  },

  onShow() {
    this.setData({
      isLoggedIn: app.globalData.isLoggedIn
    });
    // 重新加载数据以确保列表是最新的
    this.loadTeams(true);
  },

  loadYears() {
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let year = currentYear; year >= 1994; year--) {
      years.push(year);
    }
    this.setData({ years });
  },

  loadTeams(reset = false) {
    if (reset) {
      this.setData({ page: 1, teams: [] });
    }
    
    wx.request({
      url: `${app.globalData.baseUrl}/freshmen/teams`,
      data: {
        page: this.data.page - 1,
        size: this.data.pageSize,
        year: this.data.selectedYear || null
      },
      header: app.globalData.token ? {
        'Authorization': `Bearer ${app.globalData.token}`
      } : {},
      success: (res) => {
        console.log('新生队API响应:', res);
        if (res.statusCode === 200 && res.data.code === 200) {
          // 处理分页响应数据
          const responseData = res.data.data;
          
          // 检查是否是分页对象
          let newTeams = [];
          if (responseData && responseData.content) {
            // 分页对象
            newTeams = responseData.content;
          } else if (Array.isArray(responseData)) {
            // 直接数组
            newTeams = responseData;
          }
          
          // 解析图片URLs和成员信息，添加权限控制
          newTeams.forEach((team, index) => {
            console.log(`处理第${index + 1}个团队:`, team.title);
            team.images = this.parseImages(team.imageUrls);
            team.members = this.parseMembers(team.members);
            
            // 格式化更新时间
            if (team.updatedAt) {
              team.updatedAt = this.formatDateTime(team.updatedAt);
            }
            
            // 检查当前用户是否可以编辑此团队
            const currentUserId = app.globalData.userInfo?.id;
            const createdById = team.createdBy?.id || team.createdById;
            team.canEdit = this.data.isLoggedIn && currentUserId && currentUserId === createdById;
            
            console.log(`团队${team.title}解析后的成员:`, team.members);
          });
          
          const finalTeams = reset ? newTeams : [...this.data.teams, ...newTeams];
          console.log('准备设置的最终数据:', finalTeams);
          
          this.setData({
            teams: finalTeams,
            hasMore: newTeams.length === this.data.pageSize,
            page: this.data.page + 1
          });
          
          console.log('setData完成，当前teams长度:', this.data.teams.length);
          console.log('第一个团队数据:', this.data.teams[0]);
        } else {
          console.error('新生队API调用失败:', res);
        }
      },
      fail: (err) => {
        console.error('新生队API请求失败:', err);
      }
    });
  },

  selectYear(e) {
    const year = parseInt(e.currentTarget.dataset.year);
    this.setData({ selectedYear: year });
    this.loadTeams(true);
  },

  loadMore() {
    this.loadTeams();
  },

  addTeam() {
    wx.navigateTo({
      url: '/pages/edit/edit?type=freshmen'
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
      const teams = this.data.teams;
      const maxOffset = -120;
      
      let offset = deltaX;
      if (offset > 0) offset = 0;
      if (offset < maxOffset) offset = maxOffset;
      
      teams[index].swipeOffset = offset;
      teams[index].swiping = true;
      
      teams.forEach((item, i) => {
        if (i !== index) {
          item.swipeOffset = 0;
          item.swiping = false;
        }
      });
      
      this.setData({
        teams: teams,
        currentSwipeIndex: index
      });
    }
  },

  onTouchEnd(e) {
    const index = e.currentTarget.dataset.index;
    const teams = this.data.teams;
    const currentOffset = teams[index].swipeOffset || 0;
    
    const threshold = -60;
    let finalOffset = 0;
    
    if (currentOffset < threshold) {
      finalOffset = -120;
    } else {
      finalOffset = 0;
    }
    
    teams[index].swipeOffset = finalOffset;
    teams[index].swiping = false;
    
    this.setData({
      teams: teams,
      currentSwipeIndex: finalOffset === 0 ? -1 : index
    });
  },

  resetSwipe() {
    const teams = this.data.teams;
    teams.forEach(item => {
      item.swipeOffset = 0;
      item.swiping = false;
    });
    this.setData({
      teams: teams,
      currentSwipeIndex: -1
    });
  },

  editTeam(e) {
    const id = e.currentTarget.dataset.id;
    this.resetSwipe();
    wx.navigateTo({
      url: `/pages/edit/edit?type=freshmen&id=${id}`
    });
  },

  deleteTeam(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这个新生队信息吗？',
      success: (res) => {
        if (res.confirm) {
          this.performDelete(id);
        }
        this.resetSwipe();
      }
    });
  },

  performDelete(id) {
    wx.request({
      url: `${app.globalData.baseUrl}/freshmen/teams/${id}`,
      method: 'DELETE',
      header: {
        'Authorization': `Bearer ${app.globalData.token}`
      },
      success: (res) => {
        if (res.statusCode === 200) {
          wx.showToast({
            title: '删除成功',
            icon: 'success'
          });
          this.loadTeams(true);
        } else {
          wx.showToast({
            title: '删除失败',
            icon: 'error'
          });
        }
      }
    });
  },

  previewImage(e) {
    const { urls, current } = e.currentTarget.dataset;
    wx.previewImage({
      urls: urls,
      current: current
    });
  },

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

  formatTime(timeStr) {
    const date = new Date(timeStr);
    return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')}`;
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
        // JSON解析失败，可能是单个URL字符串
        console.log('JSON解析失败，尝试作为单个URL处理:', imageUrls);
        return this.convertToFullUrls([imageUrls]);
      }
    }
    
    return [];
  },

  // 转换相对URL为完整URL
  convertToFullUrls(urls) {
    return urls.map(url => {
      if (url && url.startsWith('/api/files/')) {
        return `${app.globalData.baseUrl.replace('/api', '')}${url}`;
      }
      return url;
    }).filter(url => url && url.trim() !== '');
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
      // 检查每个成员对象的结构
      members.forEach((member, index) => {
        console.log(`成员${index}:`, member);
        console.log(`成员${index}的id:`, member.id, '类型:', typeof member.id);
      });
      return members;
    }
    
    // 如果是字符串，尝试解析JSON
    if (typeof members === 'string' && members.trim() !== '') {
      try {
        const parsed = JSON.parse(members);
        console.log('解析后的成员数据:', parsed);
        if (Array.isArray(parsed)) {
          // 检查每个成员对象的结构
          parsed.forEach((member, index) => {
            console.log(`解析后成员${index}:`, member);
            console.log(`解析后成员${index}的id:`, member.id, '类型:', typeof member.id);
          });
          return parsed;
        }
        return [];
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
    console.log('currentTarget:', e.currentTarget);
    
    // 在微信小程序中，data-user-id 会被转换为 dataset.userId
    const userId = e.currentTarget.dataset.userId;
    console.log('获取到的userId:', userId, '类型:', typeof userId);
    
    // 如果userId是字符串类型的数字，确保转换
    const finalUserId = userId ? String(userId) : null;
    console.log('最终userId:', finalUserId);
    
    if (finalUserId) {
      console.log('准备跳转到profile页面，userId:', finalUserId);
      wx.navigateTo({
        url: `/pages/user-detail/user-detail?userId=${finalUserId}`,
        success: () => {
          console.log('跳转成功');
        },
        fail: (err) => {
          console.error('跳转失败:', err);
        }
      });
    } else {
      console.error('未获取到userId，无法跳转');
      // 显示提示
      wx.showToast({
        title: '无法获取用户信息',
        icon: 'none'
      });
    }
  }
});
