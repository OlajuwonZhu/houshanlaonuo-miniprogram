// API请求封装
const app = getApp();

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

    // 添加认证头
    if (app.globalData.token) {
      defaultOptions.header['Authorization'] = `Bearer ${app.globalData.token}`;
    }

    const requestOptions = Object.assign({}, defaultOptions, options);
    
    wx.request({
      ...requestOptions,
      success: (res) => {
        if (res.statusCode === 200) {
          resolve(res.data);
        } else if (res.statusCode === 401) {
          // Token过期，清除登录状态
          app.logout();
          wx.showToast({
            title: '登录已过期',
            icon: 'none'
          });
          reject(res);
        } else {
          reject(res);
        }
      },
      fail: reject
    });
  });
}

/**
 * GET请求
 */
function get(url, data = {}) {
  return request({
    url: `${app.globalData.baseUrl}${url}`,
    method: 'GET',
    data: data
  });
}

/**
 * POST请求
 */
function post(url, data = {}) {
  return request({
    url: `${app.globalData.baseUrl}${url}`,
    method: 'POST',
    data: data
  });
}

/**
 * PUT请求
 */
function put(url, data = {}) {
  return request({
    url: `${app.globalData.baseUrl}${url}`,
    method: 'PUT',
    data: data
  });
}

/**
 * DELETE请求
 */
function del(url) {
  return request({
    url: `${app.globalData.baseUrl}${url}`,
    method: 'DELETE'
  });
}

/**
 * 文件上传
 */
function uploadFile(filePath, type = 'image') {
  return new Promise((resolve, reject) => {
    wx.uploadFile({
      url: `${app.globalData.baseUrl}/upload/${type}`,
      filePath: filePath,
      name: 'file',
      header: {
        'Authorization': `Bearer ${app.globalData.token}`
      },
      success: (res) => {
        const data = JSON.parse(res.data);
        if (data.code === 200) {
          resolve(data.data);
        } else {
          reject(data.message);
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
  }
};

module.exports = {
  request,
  get,
  post,
  put,
  del,
  uploadFile,
  api
};
