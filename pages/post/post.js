const app = getApp();

Page({
  data: {
    mode: 'publish', // publish: 发布帖子, comment: 查看评论
    postId: null,
    content: '',
    images: [],
    maxImages: 9,
    publishing: false,
    navPaddingTop: 88,
    
    // 评论相关
    post: null,
    comments: [],
    commentContent: '',
    commentPage: 1,
    commentPageSize: 20,
    hasMoreComments: true,
    loadingComments: false
  },

  // 生成朋友圈风格的点赞展示文案
  formatLikeDisplay(likers) {
    if (!likers || likers.length === 0) return '';
    const names = likers
      .map(l => l && (l.mountainName || '').trim())
      .filter(n => n && n !== '')
      .slice(0, 3);
    const total = likers.length;
    if (total <= 3) {
      return `${names.join('，')}觉得很赞`;
    }
    return `${names.join('，')}等${total}人觉得很赞`;
  },

  onLoad(options) {
    // 计算顶部安全间距，确保自定义导航不与胶囊（返回/更多）重叠
    try {
      const info = wx.getSystemInfoSync();
      const capsule = wx.getMenuButtonBoundingClientRect ? wx.getMenuButtonBoundingClientRect() : null;
      let paddingTop = 0;
      if (capsule && info && info.statusBarHeight) {
        const gap = capsule.top - info.statusBarHeight; // 胶囊与状态栏间隙
        const navBarHeight = gap * 2 + capsule.height; // 常规自定义导航栏高度算法
        paddingTop = info.statusBarHeight + navBarHeight + 8; // 再加一点缓冲，避免边缘遮挡
      } else if (info) {
        // 兜底：状态栏 + 固定导航高度（约44）+ 缓冲
        paddingTop = (info.statusBarHeight || 20) + 44 + 8;
      } else {
        paddingTop = 88; // 最兜底
      }
      this.setData({ navPaddingTop: paddingTop });
    } catch (e) {
      // 忽略计算失败
    }
    if (options.postId && options.mode === 'comment') {
      this.setData({
        mode: 'comment',
        postId: options.postId
      });
      this.loadPostDetail();
      this.loadComments(true);
    }
  },

  // 输入内容
  onContentInput(e) {
    this.setData({
      content: e.detail.value
    });
  },

  // 选择图片
  chooseImages() {
    const remainingCount = this.data.maxImages - this.data.images.length;
    if (remainingCount <= 0) {
      wx.showToast({
        title: '最多只能选择9张图片',
        icon: 'none'
      });
      return;
    }

    wx.chooseMedia({
      count: remainingCount,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const newImages = res.tempFiles.map(file => file.tempFilePath);
        this.setData({
          images: [...this.data.images, ...newImages]
        });
      }
    });
  },

  // 预览图片
  previewImage(e) {
    const current = e.currentTarget.dataset.url;
    wx.previewImage({
      current: current,
      urls: this.data.images
    });
  },

  // 删除图片
  deleteImage(e) {
    const index = e.currentTarget.dataset.index;
    const images = this.data.images;
    images.splice(index, 1);
    this.setData({ images });
  },

  // 发布帖子
  publishPost() {
    if (!this.data.content.trim()) {
      wx.showToast({
        title: '请输入内容',
        icon: 'none'
      });
      return;
    }

    if (this.data.publishing) return;

    this.setData({ publishing: true });

    // 先上传图片
    this.uploadImages().then(imageUrls => {
      // 发布帖子
      wx.request({
        url: `${app.globalData.baseUrl}/posts`,
        method: 'POST',
        data: {
          content: this.data.content,
          imageUrls: imageUrls
        },
        header: {
          'Authorization': `Bearer ${app.globalData.token}`,
          'content-type': 'application/json'
        },
        success: (res) => {
          if (res.statusCode === 200 && res.data.code === 200) {
            wx.showToast({
              title: '发布成功',
              icon: 'success'
            });
            setTimeout(() => {
              wx.navigateBack();
            }, 1500);
          } else {
            wx.showToast({
              title: res.data.message || '发布失败',
              icon: 'error'
            });
          }
        },
        fail: (err) => {
          console.error('发布失败:', err);
          wx.showToast({
            title: '发布失败',
            icon: 'error'
          });
        },
        complete: () => {
          this.setData({ publishing: false });
        }
      });
    }).catch(err => {
      console.error('上传图片失败:', err);
      wx.showToast({
        title: '上传图片失败',
        icon: 'error'
      });
      this.setData({ publishing: false });
    });
  },

  // 上传图片
  uploadImages() {
    return new Promise((resolve, reject) => {
      if (this.data.images.length === 0) {
        resolve([]);
        return;
      }

      const uploadPromises = this.data.images.map(imagePath => {
        return new Promise((resolveUpload, rejectUpload) => {
          wx.uploadFile({
            url: `${app.globalData.baseUrl}/upload/categorized-image`,
            filePath: imagePath,
            name: 'file',
            formData: {
              'category': 'community',
              'subCategory': 'posts'
            },
            success: (res) => {
              try {
                console.log('上传响应:', res.data);
                const data = JSON.parse(res.data);
                if (data.code === 200) {
                  // 新的通用接口直接返回URL字符串
                  resolveUpload(data.data);
                } else {
                  rejectUpload(new Error(data.message));
                }
              } catch (e) {
                console.error('解析上传响应失败:', e);
                rejectUpload(e);
              }
            },
            fail: rejectUpload
          });
        });
      });

      Promise.all(uploadPromises)
        .then(resolve)
        .catch(reject);
    });
  },

  // 加载帖子详情
  loadPostDetail() {
    wx.request({
      url: `${app.globalData.baseUrl}/posts/${this.data.postId}`,
      method: 'GET',
      success: (res) => {
        if (res.statusCode === 200 && res.data.code === 200) {
          const post = res.data.data;
          if (post.imageUrls) {
            try {
              post.images = JSON.parse(post.imageUrls);
            } catch (e) {
              post.images = [];
            }
          } else {
            post.images = [];
          }
          post.timeAgo = this.formatTime(post.createdAt);
          this.setData({ post });

          // 获取点赞用户
          this.fetchLikers();
        }
      }
    });
  },

  // 获取点赞用户
  fetchLikers() {
    wx.request({
      url: `${app.globalData.baseUrl}/posts/${this.data.postId}/likers`,
      method: 'GET',
      success: (res) => {
        if (res.statusCode === 200 && res.data.code === 200) {
          const likers = res.data.data || [];
          const post = this.data.post || {};
          post.likers = likers;
          post.likeCount = likers.length;
          post.likeDisplay = this.formatLikeDisplay(likers);
          this.setData({ post });
        }
      }
    });
  },

  // 加载评论
  loadComments(reset = false) {
    if (this.data.loadingComments) return;

    this.setData({ loadingComments: true });

    const page = reset ? 0 : this.data.commentPage - 1;

    wx.request({
      url: `${app.globalData.baseUrl}/comments/post/${this.data.postId}`,
      method: 'GET',
      data: {
        page: page,
        size: this.data.commentPageSize
      },
      success: (res) => {
        if (res.statusCode === 200 && res.data.code === 200) {
          const responseData = res.data.data;
          const newComments = responseData.content || [];
          
          newComments.forEach(comment => {
            comment.timeAgo = this.formatTime(comment.createdAt);
          });

          this.setData({
            comments: reset ? newComments : [...this.data.comments, ...newComments],
            hasMoreComments: newComments.length === this.data.commentPageSize,
            commentPage: reset ? 2 : this.data.commentPage + 1,
            loadingComments: false
          });
        }
      },
      fail: (err) => {
        console.error('加载评论失败:', err);
        this.setData({ loadingComments: false });
      }
    });
  },

  // 输入评论
  onCommentInput(e) {
    this.setData({
      commentContent: e.detail.value
    });
  },

  // 发布评论
  publishComment() {
    if (!this.data.commentContent.trim()) {
      wx.showToast({
        title: '请输入评论内容',
        icon: 'none'
      });
      return;
    }

    wx.request({
      url: `${app.globalData.baseUrl}/comments`,
      method: 'POST',
      data: {
        postId: this.data.postId,
        content: this.data.commentContent
      },
      header: {
        'Authorization': `Bearer ${app.globalData.token}`,
        'content-type': 'application/json'
      },
      success: (res) => {
        if (res.statusCode === 200 && res.data.code === 200) {
          wx.showToast({
            title: '评论成功',
            icon: 'success'
          });
          this.setData({ commentContent: '' });
          this.loadComments(true);
          
          // 更新帖子评论数
          if (this.data.post) {
            const post = this.data.post;
            post.commentCount = (post.commentCount || 0) + 1;
            this.setData({ post });
          }
        } else {
          wx.showToast({
            title: res.data.message || '评论失败',
            icon: 'error'
          });
        }
      },
      fail: (err) => {
        console.error('评论失败:', err);
        wx.showToast({
          title: '评论失败',
          icon: 'error'
        });
      }
    });
  },

  // 格式化时间
  formatTime(dateString) {
    const now = new Date();
    const postTime = new Date(dateString);
    const diff = now - postTime;
    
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
      return postTime.toLocaleDateString();
    }
  }
})
