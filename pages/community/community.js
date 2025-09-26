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

          // 装饰点赞用户信息并渲染
          this.decoratePostsWithLikers(newPosts).then((decorated) => {
            this.setData({
              posts: reset ? decorated : [...this.data.posts, ...decorated],
              hasMore: newPosts.length === this.data.pageSize,
              page: reset ? 2 : this.data.page + 1,
              loading: false,
              refreshing: false
            });

            if (reset) {
              wx.stopPullDownRefresh();
            }
          }).catch(err => {
            console.error('获取点赞用户失败:', err);
            // 即使失败也渲染基本帖子
            this.setData({
              posts: reset ? newPosts : [...this.data.posts, ...newPosts],
              hasMore: newPosts.length === this.data.pageSize,
              page: reset ? 2 : this.data.page + 1,
              loading: false,
              refreshing: false
            });
          });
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
    const token = app.globalData.token || wx.getStorageSync('token');

    if (!token) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      return;
    }

    wx.request({
      url: `${app.globalData.baseUrl}/posts/${postId}/like`,
      method: 'POST',
      header: {
        'Authorization': `Bearer ${token}`
      },
      success: (res) => {
        if (res.statusCode === 200 && res.data.code === 200) {
          const isLiked = res.data.data;
          const posts = this.data.posts;
          
          if (isLiked) {
            posts[index].likeCount++;
            posts[index].isLiked = true;
            // 将当前用户加入点赞列表
            const me = app.globalData.userInfo || {};
            if (!posts[index].likers) posts[index].likers = [];
            const exists = posts[index].likers.find(l => l.userId === me.id);
            if (!exists && me.id) {
              posts[index].likers.unshift({ userId: me.id, mountainName: me.mountainName || me.name || '匿名' });
            }
          } else {
            posts[index].likeCount--;
            posts[index].isLiked = false;
            // 将当前用户从点赞列表移除
            const me = app.globalData.userInfo || {};
            if (posts[index].likers && me.id) {
              posts[index].likers = posts[index].likers.filter(l => l.userId !== me.id);
            }
          }
          // 更新展示文案
          posts[index].likeDisplay = this.formatLikeDisplay(posts[index].likers || []);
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
        
        // 统一使用app.globalData.baseUrl，去掉/api后缀
        fullUrl = `${app.globalData.baseUrl.replace('/api', '')}${url}`;
        
        console.log('转换URL:', url, '->', fullUrl);
        return fullUrl;
      }
      return url;
    }).filter(url => url && url.trim() !== '' && url !== 'null');
    console.log('转换后的URLs:', convertedUrls);
    return convertedUrls;
  },

  // 批量获取帖子点赞用户并装饰帖子
  decoratePostsWithLikers(posts) {
    return new Promise((resolve, reject) => {
      if (!posts || posts.length === 0) return resolve([]);
      const ids = posts.map(p => p.id).join(',');
      wx.request({
        url: `${app.globalData.baseUrl}/posts/likers`,
        method: 'GET',
        data: { ids },
        success: (res) => {
          if (res.statusCode === 200 && res.data.code === 200) {
            const map = res.data.data || {};
            const me = app.globalData.userInfo || {};
            const decorated = posts.map(p => {
              const likers = map[p.id] || [];
              p.likers = likers;
              p.likeCount = Array.isArray(likers) ? likers.length : (p.likeCount || 0);
              p.likeDisplay = this.formatLikeDisplay(likers);
              p.isLiked = !!(me && me.id && likers.some(l => l.userId === me.id));
              return p;
            });
            resolve(decorated);
          } else {
            reject(new Error(res.data.message || '接口返回错误'));
          }
        },
        fail: reject
      });
    });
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
