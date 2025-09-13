const app = getApp();

Page({
  data: {
    comments: [],
    loading: false,
    hasMore: true,
    page: 0,
    pageSize: 10
  },

  onLoad() {
    this.loadMyComments();
  },

  onShow() {
    // 刷新数据，以防有新的评论或删除
    this.setData({
      comments: [],
      page: 0,
      hasMore: true
    });
    this.loadMyComments();
  },

  async loadMyComments() {
    if (this.data.loading || !this.data.hasMore) return;

    this.setData({ loading: true });

    try {
      const response = await new Promise((resolve, reject) => {
        wx.request({
          url: `${app.globalData.baseUrl}/comments/my`,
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
        const newComments = response.data.content || [];
        const allComments = this.data.page === 0 ? newComments : [...this.data.comments, ...newComments];
        
        // 处理评论数据，添加时间格式化
        allComments.forEach(comment => {
          comment.timeAgo = this.formatTime(comment.createdAt);
        });
        
        this.setData({
          comments: allComments,
          hasMore: newComments.length === this.data.pageSize,
          page: this.data.page + 1
        });
      }
    } catch (error) {
      console.error('加载我的评论失败:', error);
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      });
    } finally {
      this.setData({ loading: false });
    }
  },

  onReachBottom() {
    this.loadMyComments();
  },

  onPullDownRefresh() {
    this.setData({
      comments: [],
      page: 0,
      hasMore: true
    });
    this.loadMyComments().then(() => {
      wx.stopPullDownRefresh();
    });
  },

  viewPost(e) {
    const postId = e.currentTarget.dataset.postId;
    wx.navigateTo({
      url: `/pages/post/post?mode=comment&postId=${postId}`
    });
  },

  deleteComment(e) {
    const commentId = e.currentTarget.dataset.id;
    const commentIndex = e.currentTarget.dataset.index;
    
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这条评论吗？删除后无法恢复。',
      success: (res) => {
        if (res.confirm) {
          this.performDeleteComment(commentId, commentIndex);
        }
      }
    });
  },

  async performDeleteComment(commentId, commentIndex) {
    wx.showLoading({ title: '删除中...' });

    try {
      const response = await new Promise((resolve, reject) => {
        wx.request({
          url: `${app.globalData.baseUrl}/comments/${commentId}`,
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
        // 从列表中移除已删除的评论
        const comments = this.data.comments;
        comments.splice(commentIndex, 1);
        this.setData({ comments });
        
        wx.showToast({
          title: '删除成功',
          icon: 'success'
        });
      }
    } catch (error) {
      console.error('删除评论失败:', error);
      wx.showToast({
        title: '删除失败',
        icon: 'none'
      });
    } finally {
      wx.hideLoading();
    }
  },

  goToPublish() {
    wx.switchTab({
      url: '/pages/community/community'
    });
  },

  formatTime(dateString) {
    const now = new Date();
    const commentTime = new Date(dateString);
    const diff = now - commentTime;
    
    const minutes = Math.floor(diff / (1000 * 60));
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (minutes < 1) {
      return '刚刚';
    } else if (minutes < 60) {
      return `${minutes}分钟前`;
    } else if (hours < 24) {
      return `${hours}小时前`;
    } else if (days < 7) {
      return `${days}天前`;
    } else {
      return commentTime.toLocaleDateString();
    }
  }
});
