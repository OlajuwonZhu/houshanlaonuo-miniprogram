const app = getApp()

Page({
  data: {
    posts: [],
    page: 1,
    pageSize: 10,
    hasMore: true,
    loading: false,
    refreshing: false
  },

  onLoad() {
    this.loadPosts(true);
  },

  onShow() {
    // 每次显示页面时刷新数据
    this.loadPosts(true);
  },

  onPullDownRefresh() {
    this.refreshPosts();
  },

  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.loadPosts(false);
    }
  },

  // 加载帖子列表
  loadPosts(reset = false) {
    if (this.data.loading) return;

    this.setData({ loading: true });

    const page = reset ? 0 : this.data.page - 1;

    wx.request({
      url: `${app.globalData.baseUrl}/posts`,
      method: 'GET',
      data: {
        page: page,
        size: this.data.pageSize
      },
      success: (res) => {
        if (res.statusCode === 200 && res.data.code === 200) {
          const responseData = res.data.data;
          const newPosts = responseData.content || [];
          
          // 处理帖子数据
          newPosts.forEach(post => {
            // 处理图片
            if (post.imageUrls) {
              try {
                const imageUrls = JSON.parse(post.imageUrls);
                post.images = this.convertToFullUrls(imageUrls);
              } catch (e) {
                console.error('解析图片URLs失败:', post.imageUrls, e);
                post.images = [];
              }
            } else {
              post.images = [];
            }

            // 添加图片网格样式类
            if (post.images.length === 2) {
              post.gridClass = 'two-images';
            } else if (post.images.length === 3) {
              post.gridClass = 'three-images';
            } else {
              post.gridClass = '';
            }
            
            // 格式化时间
            post.timeAgo = this.formatTime(post.createdAt);
          });

          this.setData({
            posts: reset ? newPosts : [...this.data.posts, ...newPosts],
            hasMore: newPosts.length === this.data.pageSize,
            page: reset ? 2 : this.data.page + 1,
            loading: false,
            refreshing: false
          });

          if (reset) {
            wx.stopPullDownRefresh();
          }
        }
      },
      fail: (err) => {
        console.error('加载帖子失败:', err);
        wx.showToast({
          title: '加载失败',
          icon: 'error'
        });
        this.setData({ 
          loading: false,
          refreshing: false 
        });
      }
    });
  },

  // 刷新帖子
  refreshPosts() {
    this.setData({ refreshing: true });
    this.loadPosts(true);
  },

  // 发布帖子
  publishPost() {
    wx.navigateTo({
      url: '/pages/post/post'
    });
  },

  // 点赞
  toggleLike(e) {
    const postId = e.currentTarget.dataset.id;
    const index = e.currentTarget.dataset.index;

    wx.request({
      url: `${app.globalData.baseUrl}/posts/${postId}/like`,
      method: 'POST',
      success: (res) => {
        if (res.statusCode === 200 && res.data.code === 200) {
          const isLiked = res.data.data;
          const posts = this.data.posts;
          
          if (isLiked) {
            posts[index].likeCount++;
            posts[index].isLiked = true;
          } else {
            posts[index].likeCount--;
            posts[index].isLiked = false;
          }
          
          this.setData({ posts });
        }
      },
      fail: (err) => {
        console.error('点赞失败:', err);
      }
    });
  },

  // 查看评论
  viewComments(e) {
    const postId = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/post/post?mode=comment&postId=${postId}`
    });
  },

  // 查看用户详情
  viewUserDetail(e) {
    const userId = e.currentTarget.dataset.userId;
    if (userId) {
      wx.navigateTo({
        url: `/pages/user-detail/user-detail?userId=${userId}`
      });
    }
  },

  // 预览图片
  previewImage(e) {
    const current = e.currentTarget.dataset.url;
    const urls = e.currentTarget.dataset.urls;
    
    wx.previewImage({
      current: current,
      urls: urls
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
  },

  // 转换相对URL为完整URL
  convertToFullUrls(urls) {
    if (!Array.isArray(urls)) return [];
    
    console.log('转换前的URLs:', urls);
    const convertedUrls = urls.map(url => {
      if (url && url.startsWith('/api/files/')) {
        // 尝试多种URL格式以解决真机调试问题
        let fullUrl;
        
        // 检查是否在真机环境
        try {
          const systemInfo = wx.getSystemInfoSync();
          if (systemInfo.platform === 'devtools') {
            // 开发者工具环境
            fullUrl = `${app.globalData.baseUrl.replace('/api', '')}${url}`;
          } else {
            // 真机环境，使用域名
            fullUrl = `https://houshanlaonuo.cloud${url}`;
          }
        } catch (e) {
          fullUrl = `${app.globalData.baseUrl.replace('/api', '')}${url}`;
        }
        
        console.log('转换URL:', url, '->', fullUrl);
        return fullUrl;
      }
      return url;
    }).filter(url => url && url.trim() !== '' && url !== 'null');
    console.log('转换后的URLs:', convertedUrls);
    return convertedUrls;
  },

  // 图片加载成功回调
  onImageLoad(e) {
    console.log('图片加载成功:', e.detail);
  },

  // 图片加载失败回调
  onImageError(e) {
    console.error('图片加载失败:', e.detail);
    const { src } = e.detail;
    console.error('失败的图片URL:', src);
    
    // 测试网络连接
    wx.request({
      url: app.globalData.baseUrl + '/test',
      success: (res) => {
        console.log('网络连接正常:', res);
      },
      fail: (err) => {
        console.error('网络连接失败:', err);
        wx.showModal({
          title: '网络问题',
          content: '无法连接到服务器，请检查网络连接或确保手机和电脑在同一WiFi网络下',
          showCancel: false
        });
      }
    });
  }
})
