// API请求封装（动态获取 baseUrl/token，避免模块加载时机导致的 undefined）

function getAppSafe() {
  try { return getApp(); } catch (e) { return { globalData: {} }; }
}

const DEFAULT_BASE_URL = 'http://localhost:8080/api';

function getBaseUrl() {
  const app = getAppSafe();
  return (app && app.globalData && app.globalData.baseUrl) ? app.globalData.baseUrl : DEFAULT_BASE_URL;
}

/**
 * 封装wx.request
 */
function request(options) {
  return new Promise((resolve, reject) => {
    const defaultOptions = {
      header: {
        'content-type': 'application/json'
      },
      timeout: 10000
    };

    // 动态添加认证头
    const app = getAppSafe();
    if (app && app.globalData && app.globalData.token) {
      defaultOptions.header['Authorization'] = `Bearer ${app.globalData.token}`;
    }

    const requestOptions = Object.assign({}, defaultOptions, options);
    // 动态拼接 baseUrl
    requestOptions.url = `${getBaseUrl()}${options.url}`;

    // 轻量日志，便于排查“无请求”问题
    try { console.log('API request:', requestOptions.method || 'GET', requestOptions.url, requestOptions.data || {}); } catch (e) {}
    
    wx.request({
      ...requestOptions,
      success: (res) => {
        if (res.statusCode === 200) {
          resolve(res.data);
        } else if (res.statusCode === 401) {
          // Token过期，清除登录状态
          if (app && typeof app.logout === 'function') { app.logout(); }
          wx.showToast({
            title: '登录已过期',
            icon: 'none'
          });
          reject(res);
        } else {
          reject(res);
        }
      },
      fail: (err) => {
        try { console.error('API request failed:', requestOptions.url, err); } catch (e) {}
        reject(err);
      }
    });
  });
}

/**
 * GET请求
 */
function get(url, data = {}) {
  return request({
    url: url,
    method: 'GET',
    data: data
  });
}

/**
 * POST请求
 */
function post(url, data = {}) {
  return request({
    url: url,
    method: 'POST',
    data: data
  });
}

/**
 * PUT请求
 */
function put(url, data = {}) {
  return request({
    url: url,
    method: 'PUT',
    data: data
  });
}

/**
 * DELETE请求
 */
function del(url) {
  return request({
    url: url,
    method: 'DELETE'
  });
}

/**
 * 文件上传
 */
function uploadFile(filePath, type = 'image') {
  return new Promise((resolve, reject) => {
    const baseUrl = getBaseUrl();
    const app = getAppSafe();
    const token = (app && app.globalData && app.globalData.token) ? app.globalData.token : null;
    wx.uploadFile({
      url: `${baseUrl}/upload/${type}`,
      filePath: filePath,
      name: 'file',
      header: token ? { 'Authorization': `Bearer ${token}` } : {},
      success: (res) => {
        try {
          const data = JSON.parse(res.data);
          if (data.code === 200) {
            const url = data.data;
            resolve(typeof url === 'string' ? { url } : url);
          } else {
            reject(data.message || '上传失败');
          }
        } catch (e) {
          reject(e);
        }
      },
      fail: reject
    });
  });
}

// 具体API接口
const api = {
  // 用户相关
  user: {
    getInfo: () => get('/user/info'),
    updateInfo: (data) => put('/user/info', data),
    getList: () => get('/user/list'),
    getStats: () => get('/user/stats')
  },

  // 会刊相关
  publications: {
    getList: (params) => get('/publications', params),
    getById: (id) => get(`/publications/${id}`),
    create: (data) => post('/publications', data),
    update: (id, data) => put(`/publications/${id}`, data),
    delete: (id) => del(`/publications/${id}`),
    getDownloadUrl: (id) => get(`/publications/download/${id}`)
  },

  // 历史事件相关
  history: {
    getEvents: (params) => get('/history/events', params),
    getById: (id) => get(`/history/events/${id}`),
    create: (data) => post('/history/events', data),
    update: (id, data) => put(`/history/events/${id}`, data),
    delete: (id) => del(`/history/events/${id}`)
  },

  // 新生队相关
  freshmen: {
    getTeams: (params) => get('/freshmen/teams', params),
    getById: (id) => get(`/freshmen/teams/${id}`),
    create: (data) => post('/freshmen/teams', data),
    update: (id, data) => put(`/freshmen/teams/${id}`, data),
    delete: (id) => del(`/freshmen/teams/${id}`)
  },

  // 暑期队相关
  summer: {
    getTeams: (params) => get('/summer/teams', params),
    getById: (id) => get(`/summer/teams/${id}`),
    create: (data) => post('/summer/teams', data),
    update: (id, data) => put(`/summer/teams/${id}`, data),
    delete: (id) => del(`/summer/teams/${id}`)
  },

  // 协会信息相关
  association: {
    getInfo: () => get('/association/info'),
    getById: (id) => get(`/association/info/${id}`),
    create: (data) => post('/association/info', data),
    update: (id, data) => put(`/association/info/${id}`, data),
    delete: (id) => del(`/association/info/${id}`)
  },

  // 统计数据
  stats: {
    getOverview: () => get('/stats/overview')
  },

  // 文件上传
  upload: {
    image: (filePath) => uploadFile(filePath, 'image'),
    pdf: (filePath) => uploadFile(filePath, 'pdf')
  },

  // 帖子相关
  posts: {
    getList: (params) => get('/posts', params)
  },

  // 小组相关（baseUrl 已包含 /api，这里不再加 /api 前缀）
  groups: {
    getList: (params) => get('/groups', params),
    getById: (id) => get(`/groups/${id}`),
    create: (data) => post('/groups', data),
    update: (id, data) => put(`/groups/${id}`, data),
    delete: (id) => del(`/groups/${id}`),
    apply: (id) => post(`/groups/${id}/members/apply`),
    leave: (id) => post(`/groups/${id}/members/leave`),
    getMembers: (id, params) => get(`/groups/${id}/members`, params),
    removeMember: (gid, mid) => post(`/groups/${gid}/members/${mid}/remove`),
    promoteMember: (gid, mid) => post(`/groups/${gid}/members/${mid}/promote`),
    demoteMember: (gid, mid) => post(`/groups/${gid}/members/${mid}/demote`),
    transferLeader: (gid, mid) => post(`/groups/${gid}/members/${mid}/transfer-leader`)
  },

  // 活动相关（同样不加 /api 前缀）
  events: {
    getList: (gid, params) => get(`/groups/${gid}/events`, params),
    getById: (id) => get(`/events/${id}`),
    create: (gid, data) => post(`/groups/${gid}/events`, data),
    update: (id, data) => put(`/events/${id}`, data),
    publish: (id) => post(`/events/${id}/publish`),
    cancel: (id) => post(`/events/${id}/cancel`),
    signup: (eid, data) => post(`/events/${eid}/signups`, data),
    getSignups: (eid, params) => get(`/events/${eid}/signups`, params),
    mySignup: (eid) => get(`/events/${eid}/signups/me`),
    listMySignups: (params) => get(`/me/signups`, params),
    cancelSignup: (eid, sid) => post(`/events/${eid}/signups/${sid}/cancel`),
    checkIn: (eid, sid) => post(`/events/${eid}/signups/${sid}/check-in`)
  },

  // 特性开关（管理端）
  featureFlags: {
    list: () => get('/admin/feature-flags'),
    set: (key, data) => put(`/admin/feature-flags/${key}`, data)
  }
};

module.exports = {
  request,
  get,
  post,
  put,
  del,
  uploadFile,
  // 直接导出所有业务端点，兼容 const api = require('...') 的使用方式
  ...api,
  // 同时保留命名空间导出，兼容 const { api } = require('...') 或 require('...').api
  api
};
