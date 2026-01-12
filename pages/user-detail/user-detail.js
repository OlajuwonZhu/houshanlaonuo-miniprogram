// pages/user-detail/user-detail.js
const app = getApp();

Page({
  data: {
    userId: null,
    userInfo: null,
    postCount: 0,
    commentCount: 0,
    recentPosts: [],
    loading: true
  },

  onLoad(options) {
    if (options.userId) {
      this.setData({
        userId: options.userId
      });
      this.loadUserDetail();
    } else {
      wx.showToast({
        title: '用户ID不存在',
        icon: 'none'
      });
      wx.navigateBack();
    }
  },

  async loadUserDetail() {
    this.setData({ loading: true });

    try {
      const token = wx.getStorageSync('token');
      if (!token) {
        wx.showToast({
          title: '请先登录',
          icon: 'none'
        });
        return;
      }

      const response = await new Promise((resolve, reject) => {
        wx.request({
          url: `${app.globalData.baseUrl}/user/${this.data.userId}/detail`,
          method: 'GET',
          header: {
            'Authorization': `Bearer ${token}`
          },
          success: (res) => {
            if (res.statusCode === 200) {
              resolve(res.data);
            } else {
              reject(new Error(`请求失败: ${res.statusCode}`));
            }
          },
          fail: reject
        });
      });

      if (response.code === 200) {
        const data = response.data;
        const userInfo = data.userInfo;
        
        // 处理头像URL
        if (!userInfo.avatarUrl || /^wxfile:\/\//i.test(userInfo.avatarUrl)) {
          userInfo.avatarUrl = '../../images/default-avatar.png';
        } else if (!/^https?:\/\//i.test(userInfo.avatarUrl)) {
          userInfo.avatarUrl = `${app.globalData.baseUrl.replace('/api', '')}${userInfo.avatarUrl}`;
        }

        // 处理帖子图片URL
        const recentPosts = data.recentPosts || [];
        recentPosts.forEach(post => {
          if (post.imageUrls) {
            try {
              const imageUrls = typeof post.imageUrls === 'string' ? JSON.parse(post.imageUrls) : post.imageUrls;
              post.imageUrls = imageUrls.map(url => {
                if (url && !url.startsWith('http')) {
                  return `${app.globalData.baseUrl.replace('/api', '')}${url}`;
                }
                return url;
              });
            } catch (e) {
              console.error('解析图片URL失败:', e);
              post.imageUrls = [];
            }
          }
          
          // 格式化时间
          if (post.createdAt) {
            post.createdAt = this.formatTime(post.createdAt);
          }
        });

        this.setData({
          userInfo: userInfo,
          postCount: data.postCount || 0,
          commentCount: data.commentCount || 0,
          recentPosts: recentPosts
        });
      } else {
        throw new Error(response.message || '获取用户信息失败');
      }
    } catch (error) {
      console.error('获取用户详情失败:', error);
      wx.showToast({
        title: error.message || '获取用户信息失败',
        icon: 'none'
      });
    } finally {
      this.setData({ loading: false });
    }
  },

  // 格式化时间
  formatTime(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    
    // 小于1分钟
    if (diff < 60000) {
      return '刚刚';
    }
    // 小于1小时
    if (diff < 3600000) {
      return Math.floor(diff / 60000) + '分钟前';
    }
    // 小于1天
    if (diff < 86400000) {
      return Math.floor(diff / 3600000) + '小时前';
    }
    // 小于7天
    if (diff < 604800000) {
      return Math.floor(diff / 86400000) + '天前';
    }
    
    // 超过7天显示具体日期
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  },

  // 查看帖子详情
  viewPostDetail(e) {
    const postId = e.currentTarget.dataset.postId;
    wx.navigateTo({
      url: `/pages/post/post?id=${postId}`
    });
  },

  // 预览图片
  previewImage(e) {
    const { current, urls } = e.currentTarget.dataset;
    wx.previewImage({
      current: current,
      urls: urls
    });
  },

  // 返回上一页
  goBack() {
    wx.navigateBack();
  }
});
