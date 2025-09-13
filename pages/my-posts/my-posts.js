const app = getApp();

Page({
  data: {
    posts: [],
    loading: false,
    hasMore: true,
    page: 0,
    pageSize: 10
  },

  onLoad() {
    this.loadMyPosts();
  },

  onShow() {
    // 刷新数据，以防有新的发布或删除
    this.setData({
      posts: [],
      page: 0,
      hasMore: true
    });
    this.loadMyPosts();
  },

  async loadMyPosts() {
    if (this.data.loading || !this.data.hasMore) return;

    this.setData({ loading: true });

    try {
      const response = await new Promise((resolve, reject) => {
        wx.request({
          url: `${app.globalData.baseUrl}/posts/my`,
          method: 'GET',
          data: {
            page: this.data.page,
            size: this.data.pageSize
          },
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
        const newPosts = response.data.content || [];
        const allPosts = this.data.page === 0 ? newPosts : [...this.data.posts, ...newPosts];
        
        this.setData({
          posts: allPosts,
          hasMore: newPosts.length === this.data.pageSize,
          page: this.data.page + 1
        });
      }
    } catch (error) {
      console.error('加载我的发布失败:', error);
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      });
    } finally {
      this.setData({ loading: false });
    }
  },

  onReachBottom() {
    this.loadMyPosts();
  },

  onPullDownRefresh() {
    this.setData({
      posts: [],
      page: 0,
      hasMore: true
    });
    this.loadMyPosts().then(() => {
      wx.stopPullDownRefresh();
    });
  },

  viewPost(e) {
    const postId = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/post/post?mode=comment&postId=${postId}`
    });
  },

  editPost(e) {
    const postId = e.currentTarget.dataset.id;
    wx.showModal({
      title: '编辑动态',
      content: '编辑功能开发中，敬请期待！',
      showCancel: false
    });
  },

  deletePost(e) {
    const postId = e.currentTarget.dataset.id;
    const postIndex = e.currentTarget.dataset.index;
    
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这条动态吗？删除后无法恢复。',
      success: (res) => {
        if (res.confirm) {
          this.performDeletePost(postId, postIndex);
        }
      }
    });
  },

  async performDeletePost(postId, postIndex) {
    wx.showLoading({ title: '删除中...' });

    try {
      const response = await new Promise((resolve, reject) => {
        wx.request({
          url: `${app.globalData.baseUrl}/posts/${postId}`,
          method: 'DELETE',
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
        // 从列表中移除已删除的帖子
        const posts = this.data.posts;
        posts.splice(postIndex, 1);
        this.setData({ posts });
        
        wx.showToast({
          title: '删除成功',
          icon: 'success'
        });
      }
    } catch (error) {
      console.error('删除动态失败:', error);
      wx.showToast({
        title: '删除失败',
        icon: 'none'
      });
    } finally {
      wx.hideLoading();
    }
  },

  previewImage(e) {
    const url = e.currentTarget.dataset.url;
    const urls = e.currentTarget.dataset.urls;
    wx.previewImage({
      current: url,
      urls: urls
    });
  },

  goToPublish() {
    wx.switchTab({
      url: '/pages/community/community'
    });
  }
});
