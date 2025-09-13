const app = getApp();

Page({
  data: {
    departments: [],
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
    this.loadDepartments();
  },

  onShow() {
    this.setData({
      isLoggedIn: app.globalData.isLoggedIn
    });
    // 刷新数据列表
    this.loadDepartments(true);
  },

  // 加载年份数据
  loadYears() {
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let year = currentYear; year >= 1994; year--) {
      years.push(year);
    }
    this.setData({ years });
  },

  // 年份选择
  selectYear(e) {
    const year = parseInt(e.currentTarget.dataset.year);
    this.setData({ selectedYear: year });
    this.loadDepartments(true);
  },

  loadDepartments(refresh = false) {
    if (refresh) {
      this.setData({ page: 1, hasMore: true });
    }
    
    const selectedYear = this.data.selectedYear || null;
    
    wx.request({
      url: `${app.globalData.baseUrl}/department`,
      method: 'GET',
      header: {
        'Authorization': `Bearer ${app.globalData.token}`
      },
      data: selectedYear === 0 ? {
        page: this.data.page,
        pageSize: this.data.pageSize
      } : {
        page: this.data.page,
        pageSize: this.data.pageSize,
        year: selectedYear
      },
      success: (res) => {
        if (res.statusCode === 200 && res.data.code === 200) {
          let departments = res.data.data.map(dept => {
            // 解析图片URLs
            if (dept.imageUrls) {
              try {
                if (typeof dept.imageUrls === 'string') {
                  if (dept.imageUrls.includes(',')) {
                    dept.parsedImages = dept.imageUrls.split(',').map(url => url.trim()).filter(url => url);
                  } else {
                    try {
                      dept.parsedImages = JSON.parse(dept.imageUrls);
                    } catch {
                      dept.parsedImages = [dept.imageUrls];
                    }
                  }
                } else {
                  dept.parsedImages = dept.imageUrls;
                }
              } catch (e) {
                dept.parsedImages = [];
              }
            } else {
              dept.parsedImages = [];
            }
            
            // 转换图片URL为完整URL
            dept.parsedImages = dept.parsedImages.map(url => {
              if (url && !url.startsWith('http')) {
                return `${app.globalData.baseUrl}${url}`;
              }
              return url;
            });
            
            // 解析成员数据
            if (dept.members) {
              try {
                dept.parsedMembers = JSON.parse(dept.members);
              } catch (e) {
                dept.parsedMembers = [];
              }
            } else {
              dept.parsedMembers = [];
            }
            
            // 计算成员数量
            dept.memberCount = dept.parsedMembers.length;
            
            // 权限控制
            const currentUserId = app.globalData.userInfo?.id;
            const createdById = dept.createdBy?.id || dept.createdBy;
            dept.canEdit = app.globalData.isLoggedIn && currentUserId && currentUserId === createdById;
            
            // 设置发布者信息
            if (dept.createdBy && typeof dept.createdBy === 'object') {
              dept.publisherName = dept.createdBy.name || dept.createdBy.mountainName || '匿名';
            } else {
              dept.publisherName = dept.createdBy ? '用户' + dept.createdBy : '匿名';
            }
            
            // 格式化时间
            dept.formattedTime = this.formatDateTime(dept.updatedAt || dept.createdAt);
            
            return dept;
          });
          
          if (refresh) {
            this.setData({ departments });
          } else {
            this.setData({ departments: [...this.data.departments, ...departments] });
          }
          
          this.setData({
            hasMore: departments.length === this.data.pageSize,
            page: this.data.page + 1
          });
        } else {
          wx.showToast({
            title: res.data.message || '加载失败',
            icon: 'none'
          });
        }
      },
      fail: () => {
        wx.showToast({
          title: '网络请求失败',
          icon: 'none'
        });
      }
    });
  },

  // 格式化日期时间
  formatDateTime(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  },

  // 添加部门
  addDepartment() {
    if (!app.globalData.isLoggedIn) {
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      });
      return;
    }
    
    wx.navigateTo({
      url: '/pages/edit/edit?type=department'
    });
  },

  // 编辑部门
  editDepartment(e) {
    const { id } = e.currentTarget.dataset;
    wx.navigateTo({
      url: `/pages/edit/edit?type=department&id=${id}`
    });
  },

  // 删除部门
  deleteDepartment(e) {
    const { id, index } = e.currentTarget.dataset;
    
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这个部门信息吗？',
      success: (res) => {
        if (res.confirm) {
          wx.request({
            url: `${app.globalData.baseUrl}/department/${id}`,
            method: 'DELETE',
            header: {
              'Authorization': `Bearer ${app.globalData.token}`
            },
            success: (res) => {
              if (res.statusCode === 200 && res.data.code === 200) {
                wx.showToast({
                  title: '删除成功',
                  icon: 'success'
                });
                // 从列表中移除
                const departments = this.data.departments;
                departments.splice(index, 1);
                this.setData({ departments });
              } else {
                wx.showToast({
                  title: res.data.message || '删除失败',
                  icon: 'none'
                });
              }
            },
            fail: () => {
              wx.showToast({
                title: '网络错误',
                icon: 'none'
              });
            }
          });
        }
      }
    });
  },

  // 跳转到用户profile
  goToProfile(e) {
    console.log('部门页面 goToProfile 被调用');
    console.log('部门页面 dataset:', e.currentTarget.dataset);
    
    const userId = e.currentTarget.dataset.userId;
    console.log('部门页面获取userId:', userId, '类型:', typeof userId);
    
    if (userId) {
      wx.navigateTo({
        url: `/pages/user-detail/user-detail?userId=${userId}`
      });
    } else {
      console.error('部门页面未获取到用户ID, dataset:', e.currentTarget.dataset);
      wx.showToast({
        title: '未获取到用户ID',
        icon: 'error'
      });
    }
  },

  // 预览图片
  previewImage(e) {
    const { url, images } = e.currentTarget.dataset;
    wx.previewImage({
      current: url,
      urls: images
    });
  },

  // 触摸开始
  onTouchStart(e) {
    this.setData({
      touchStartX: e.touches[0].clientX,
      touchStartY: e.touches[0].clientY
    });
  },

  // 触摸移动
  onTouchMove(e) {
    const { index } = e.currentTarget.dataset;
    const touchX = e.touches[0].clientX;
    const touchY = e.touches[0].clientY;
    const deltaX = touchX - this.data.touchStartX;
    const deltaY = touchY - this.data.touchStartY;
    
    // 判断是否为水平滑动
    if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 10) {
      const departments = this.data.departments;
      const offset = Math.max(-120, Math.min(0, deltaX));
      
      departments[index].swipeOffset = offset;
      departments[index].swiping = true;
      
      this.setData({ departments });
    }
  },

  // 触摸结束
  onTouchEnd(e) {
    const { index } = e.currentTarget.dataset;
    const departments = this.data.departments;
    const item = departments[index];
    
    if (item.swipeOffset < -60) {
      item.swipeOffset = -120;
      this.setData({ currentSwipeIndex: index });
    } else {
      item.swipeOffset = 0;
    }
    
    item.swiping = false;
    this.setData({ departments });
  },

  // 重置滑动
  resetSwipe() {
    if (this.data.currentSwipeIndex >= 0) {
      const departments = this.data.departments;
      departments[this.data.currentSwipeIndex].swipeOffset = 0;
      this.setData({ 
        departments,
        currentSwipeIndex: -1 
      });
    }
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadDepartments(true);
    wx.stopPullDownRefresh();
  },

  // 上拉加载更多
  onReachBottom() {
    if (this.data.hasMore) {
      this.loadDepartments();
    }
  },

  onShareAppMessage() {
    return {
      title: '后山老诺 - 部门介绍',
      path: '/pages/department/department'
    };
  }
});
