const app = getApp();
const api = require('../../utils/api');

Page({
  data: {
    activeTab: 0,
    posts: [],
    groups: [],
    page: 1,
    pageSize: 10,
    hasMore: true,
    loading: false,
    groupsLoading: false,
    refreshing: false,
    searchKeyword: '',
    cityFilter: '全部',
    cities: ['全部', '广东', '杭州', '成都'],
    groupsPage: 0,
    groupsSize: 10,
    groupsHasMore: true,
    groupsEnabled: true
  },

  // 批量获取新加载帖子的点赞用户并更新展示
  async prefetchLikers(baseIndex, newPosts) {
    try {
      const tasks = (newPosts || []).map((p, i) =>
        api.get(`/posts/${p.id}/likers`).then(res => {
          if (res && res.code === 200) {
            const likers = res.data || [];
            const likeDisplay = this.formatLikeDisplay(likers);
            const idx = baseIndex + i;
            const pathDisplay = `posts[${idx}].likeDisplay`;
            const pathCount = `posts[${idx}].likeCount`;
            this.setData({ [pathDisplay]: likeDisplay, [pathCount]: likers.length });
          }
        }).catch(() => {})
      );
      await Promise.all(tasks);
    } catch (e) {
      // 忽略批量错误
    }
  },

  onLoad() {
    console.log('Community page loading...');
    this.loadFeatureFlags();
    this.loadPosts(true);
    // 预取小组列表，避免初次进入页面没有任何请求
    this.loadGroups();
  },

  async loadFeatureFlags() {
    try {
      // 暂时跳过 feature flags 加载，避免页面空白
      this.setData({ groupsEnabled: true });
      console.log('Feature flags loaded');
    } catch (e) {
      console.error('Feature flags error:', e);
    }
  },

  switchTab(e) {
    const index = Number(e.currentTarget.dataset.index);
    console.log('=== FINAL VERSION switchTab called ===');
    console.log('Switching to tab:', index);
    console.log('Current activeTab:', this.data.activeTab);
    console.log('Current groups array:', this.data.groups);
    console.log('Groups length:', this.data.groups.length);
    console.log('Groups type:', typeof this.data.groups);
    console.log('Event object:', e);
    
    this.setData({ activeTab: index });
    
    console.log('After setData, activeTab:', this.data.activeTab);
    
    if (index === 1) {
      console.log('*** SWITCHING TO GROUPS TAB - FINAL VERSION ***');
      console.log('About to call loadGroups...');
      // 直接加载小组
      this.loadGroups();
    } else {
      console.log('Not loading groups. Tab:', index, 'Groups length:', this.data.groups.length);
    }
  },

  onSearchInput(e) {
    this.setData({ searchKeyword: e.detail.value });
  },

  onCityFilter(e) {
    const city = e.currentTarget.dataset.city;
    this.setData({ cityFilter: city, groupsPage: 0, groups: [], groupsHasMore: true });
    this.loadGroups();
  },

  async loadGroups() {
    if (this.data.groupsLoading || !this.data.groupsHasMore) return;
    this.setData({ groupsLoading: true });
    console.log('=== loadGroups called ===');
    console.log('Loading groups with params:', {
      q: this.data.searchKeyword,
      city: this.data.cityFilter === '全部' ? '' : this.data.cityFilter,
      page: this.data.groupsPage,
      size: this.data.groupsSize
    });
    
    try {
      const params = {
        q: this.data.searchKeyword,
        city: this.data.cityFilter === '全部' ? '' : this.data.cityFilter,
        page: this.data.groupsPage,
        size: this.data.groupsSize
      };
      // 直接调用通用 GET，避免命名空间引用异常
      console.log('Calling /groups with params:', params);
      const res = await api.get('/groups', params);
      console.log('Groups API response:', res);
      
      if (res && res.code === 200) {
        const d = res.data || {};
        const newGroups = d.items || d.content || [];
        const updated = this.data.groupsPage === 0 ? newGroups : [...this.data.groups, ...newGroups];
        const hasMore = typeof d.last === 'boolean' ? !d.last : (newGroups.length === this.data.groupsSize);
        this.setData({
          groups: updated,
          groupsHasMore: hasMore,
          groupsPage: this.data.groupsPage + 1
        });
        console.log('Groups loaded successfully:', updated.length);
      } else {
        console.log('Groups API error:', res);
        // 显示空状态并提示
        this.setData({
          groupsHasMore: false
        });
        wx.showToast({ title: '加载小组失败', icon: 'none' });
      }
    } catch (e) {
      console.error('加载小组失败:', e);
      // 显示空状态并提示
      this.setData({
        groupsHasMore: false
      });
      wx.showToast({ title: '网络错误，加载小组失败', icon: 'none' });
    } finally {
      this.setData({ groupsLoading: false });
    }
  },

  loadMockGroups() {
    console.log('=== loadMockGroups called ===');
    const mockGroups = [
      {
        id: 1,
        name: '广东小组',
        slug: 'guangdong',
        city: '广东',
        description: '广东地区的小组，欢迎大家加入',
        coverImageUrl: '',
        joinPolicy: 'APPROVAL_REQUIRED',
        memberCount: 25,
        maxMembers: 50
      },
      {
        id: 2,
        name: '杭州小组',
        slug: 'hangzhou',
        city: '杭州',
        description: '杭州地区的小组，定期组织活动',
        coverImageUrl: '',
        joinPolicy: 'APPROVAL_REQUIRED',
        memberCount: 18,
        maxMembers: 40
      },
      {
        id: 3,
        name: '成都小组',
        slug: 'chengdu',
        city: '成都',
        description: '成都地区的小组，山水风光优美',
        coverImageUrl: '',
        joinPolicy: 'APPROVAL_REQUIRED',
        memberCount: 32,
        maxMembers: 60
      }
    ];
    
    this.setData({
      groups: mockGroups,
      groupsHasMore: false
    });
    console.log('Loaded mock groups:', mockGroups.length);
  },

  onGroupTap(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/groups/group-detail?id=${id}` });
  },

  onCreateGroup() {
    if (!this.data.groupsEnabled) {
      wx.showToast({ title: '小组功能已关闭', icon: 'none' });
      return;
    }
    wx.navigateTo({ url: '/pages/groups/group-create' });
  },

  // 真实帖子加载
  // 生成朋友圈风格的点赞文案，带角色（若有）
  formatLikeDisplay(likers = []) {
    if (!likers || likers.length === 0) return '';
    const roleLabel = (r) => {
      if (!r) return '';
      const x = String(r).toUpperCase();
      if (x === 'LEADER') return '舵主';
      if (x === 'MODERATOR') return '管理员';
      if (x === 'MEMBER') return '成员';
      return r;
    };
    const displayNames = likers.map(l => {
      const name = (l && (l.mountainName || l.name || l.nickname || '')).trim();
      const role = l && (l.role || l.groupRole || l.userRole || l.membershipRole || '');
      if (name) {
        const rl = roleLabel(role);
        return rl ? `${name}（${rl}）` : name;
      }
      return null;
    }).filter(Boolean).slice(0, 3);
    const total = likers.length;
    if (displayNames.length === 0) return '';
    if (total <= 3) return `${displayNames.join('，')}觉得很赞`;
    return `${displayNames.join('，')}等${total}人觉得很赞`;
  },

  async loadPosts(reset = false) {
    if (this.data.loading) return;
    this.setData({ loading: true });
    try {
      const page = reset ? 0 : this.data.page - 1;
      const res = await api.posts.getList({ page, size: this.data.pageSize });
      console.log('Posts API response:', res);
      if (res && res.code === 200) {
        const responseData = res.data || {};
        const newPosts = responseData.content || responseData.items || [];
        // 处理帖子基础数据
        newPosts.forEach(post => {
          // 图片解析
          if (post.imageUrls) {
            try {
              const imageUrls = typeof post.imageUrls === 'string' ? JSON.parse(post.imageUrls) : post.imageUrls;
              post.images = Array.isArray(imageUrls) ? imageUrls : [];
            } catch (err) {
              console.error('解析图片URLs失败:', post.imageUrls, err);
              post.images = [];
            }
          } else {
            post.images = [];
          }
          // 简易瀑布流分列（保留原比例、不裁剪）
          if (post.images.length > 1) {
            const left = [];
            const right = [];
            post.images.forEach((url, idx) => {
              if (idx % 2 === 0) left.push(url); else right.push(url);
            });
            post.waterfall = { left, right };
          } else {
            post.waterfall = null;
          }
          // 兼容旧样式字段（不再使用）
          post.gridClass = '';
          // 时间
          post.timeAgo = this.formatTime(post.createdAt || post.created_at);
          // 兜底点赞相关初始值，避免 NaN/undefined
          post.likeCount = typeof post.likeCount === 'number' ? post.likeCount : 0;
          post.isLiked = !!post.isLiked;
          post.likeDisplay = post.likeDisplay || '';
        });

        const baseIndex = reset ? 0 : this.data.posts.length;
        const updatedPosts = reset ? newPosts : [...this.data.posts, ...newPosts];
        // 先渲染基础内容
        this.setData({
          posts: updatedPosts,
          hasMore: newPosts.length === this.data.pageSize,
          page: reset ? 2 : this.data.page + 1,
          loading: false,
          refreshing: false
        });
        // 异步获取点赞用户并更新展示文案（不阻塞列表）
        this.prefetchLikers(baseIndex, newPosts);
      } else {
        console.log('Posts API error:', res);
        this.setData({ loading: false, refreshing: false });
        wx.showToast({ title: '加载帖子失败', icon: 'none' });
      }
    } catch (err) {
      console.error('加载帖子失败:', err);
      this.setData({ loading: false, refreshing: false });
      wx.showToast({ title: '网络错误，加载帖子失败', icon: 'none' });
    }
  },

  publishPost() {
    wx.navigateTo({
      url: '/pages/post/post'
    });
  },

  toggleLike(e) {
    const postId = e.currentTarget.dataset.id;
    const index = e.currentTarget.dataset.index;
    console.log('Toggle like for post:', postId);
    const posts = (this.data.posts || []).slice();
    if (!posts[index]) return;

    // 记录原始状态
    const originalIsLiked = !!posts[index].isLiked;
    const originalCount = Number(posts[index].likeCount || 0);

    // 乐观更新UI
    const nextIsLiked = !originalIsLiked;
    const nextCount = Math.max(0, originalCount + (nextIsLiked ? 1 : -1));
    posts[index].isLiked = nextIsLiked;
    posts[index].likeCount = nextCount;
    this.setData({ posts });

    // 调用后端切换点赞
    api.post(`/posts/${postId}/like`).then(res => {
      if (!res || res.code !== 200) throw new Error(res && res.message || '点赞失败');

      // 以服务端为准校正 isLiked（后端返回的是当前是否已点赞）
      const serverIsLiked = !!res.data;
      if (serverIsLiked !== nextIsLiked) {
        const corrected = Math.max(0, originalCount + (serverIsLiked ? 1 : -1));
        this.setData({
          [`posts[${index}].isLiked`]: serverIsLiked,
          [`posts[${index}].likeCount`]: corrected
        });
      }

      // 刷新该帖子的点赞展示与数量
      return api.get(`/posts/${postId}/likers`).then(r2 => {
        if (r2 && r2.code === 200) {
          const likers = r2.data || [];
          const likeDisplay = this.formatLikeDisplay(likers);
          this.setData({
            [`posts[${index}].likeDisplay`]: likeDisplay,
            [`posts[${index}].likeCount`]: likers.length
          });
        }
      });
    }).catch(err => {
      console.error('切换点赞失败:', err);
      // 回滚UI
      this.setData({
        [`posts[${index}].isLiked`]: originalIsLiked,
        [`posts[${index}].likeCount`]: originalCount
      });
      wx.showToast({ title: '操作失败', icon: 'none' });
    });
  },

  viewComments(e) {
    const postId = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/post/post?mode=comment&postId=${postId}`
    });
  },

  viewUserDetail(e) {
    const userId = e.currentTarget.dataset.userId;
    if (userId) {
      wx.navigateTo({
        url: `/pages/user-detail/user-detail?userId=${userId}`
      });
    }
  },

  previewImage(e) {
    const current = e.currentTarget.dataset.url;
    const index = e.currentTarget.dataset.index;
    const posts = this.data.posts || [];
    const urls = (posts && posts[index] && Array.isArray(posts[index].images)) ? posts[index].images : [current];
    wx.previewImage({ current, urls });
  },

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

  onShow() {
    console.log('Community page shown');
    this.loadPosts(true);
    // 若创建成功返回，主动刷新小组列表
    try {
      const need = wx.getStorageSync('groupsNeedRefresh');
      if (need) {
        try { wx.removeStorageSync('groupsNeedRefresh'); } catch (e) {}
        this.setData({ groupsPage: 0, groups: [], groupsHasMore: true });
        this.loadGroups();
      }
    } catch (e) {}
  },

  onPullDownRefresh() {
    this.setData({ refreshing: true });
    this.loadPosts(true);
    setTimeout(() => {
      this.setData({ refreshing: false });
      wx.stopPullDownRefresh();
    }, 1000);
  },

  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.loadPosts(false);
    }
  }
});
