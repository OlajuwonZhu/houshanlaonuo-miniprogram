// 文件上传工具类
const app = getApp();

/**
 * 上传用户头像
 * @param {string} filePath 本地文件路径
 * @param {number} userId 用户ID
 * @returns {Promise} 上传结果
 */
function uploadAvatar(filePath, userId) {
  return new Promise((resolve, reject) => {
    wx.uploadFile({
      url: `${app.globalData.baseUrl}/upload/avatar`,
      filePath: filePath,
      name: 'file',
      formData: {
        'userId': userId
      },
      header: {
        'Authorization': `Bearer ${wx.getStorageSync('token')}`
      },
      success: (res) => {
        try {
          const data = JSON.parse(res.data);
          if (data.code === 200) {
            resolve(data.data);
          } else {
            reject(new Error(data.message || '上传失败'));
          }
        } catch (e) {
          reject(new Error('响应解析失败'));
        }
      },
      fail: (error) => {
        reject(error);
      }
    });
  });
}

/**
 * 上传团队图片
 * @param {string} filePath 本地文件路径
 * @param {string} teamType 团队类型 (freshmen/summer/secretariat/climbing)
 * @param {number} teamId 团队ID
 * @returns {Promise} 上传结果
 */
function uploadTeamImage(filePath, teamType, teamId) {
  return new Promise((resolve, reject) => {
    wx.uploadFile({
      url: `${app.globalData.baseUrl}/upload/team-image`,
      filePath: filePath,
      name: 'file',
      formData: {
        'teamType': teamType,
        'teamId': teamId
      },
      header: {
        'Authorization': `Bearer ${wx.getStorageSync('token')}`
      },
      success: (res) => {
        try {
          const data = JSON.parse(res.data);
          if (data.code === 200) {
            resolve(data.data);
          } else {
            reject(new Error(data.message || '上传失败'));
          }
        } catch (e) {
          reject(new Error('响应解析失败'));
        }
      },
      fail: (error) => {
        reject(error);
      }
    });
  });
}

/**
 * 上传会刊PDF
 * @param {string} filePath 本地文件路径
 * @param {number} year 年份
 * @param {number} issue 期号
 * @returns {Promise} 上传结果
 */
function uploadPublication(filePath, year, issue) {
  return new Promise((resolve, reject) => {
    wx.uploadFile({
      url: `${app.globalData.baseUrl}/upload/publication`,
      filePath: filePath,
      name: 'file',
      formData: {
        'year': year,
        'issue': issue
      },
      header: {
        'Authorization': `Bearer ${wx.getStorageSync('token')}`
      },
      success: (res) => {
        try {
          const data = JSON.parse(res.data);
          if (data.code === 200) {
            resolve(data.data);
          } else {
            reject(new Error(data.message || '上传失败'));
          }
        } catch (e) {
          reject(new Error('响应解析失败'));
        }
      },
      fail: (error) => {
        reject(error);
      }
    });
  });
}

/**
 * 上传通用图片
 * @param {string} filePath 本地文件路径
 * @returns {Promise} 上传结果
 */
function uploadImage(filePath) {
  return new Promise((resolve, reject) => {
    wx.uploadFile({
      url: `${app.globalData.baseUrl}/upload/image`,
      filePath: filePath,
      name: 'file',
      header: {
        'Authorization': `Bearer ${wx.getStorageSync('token')}`
      },
      success: (res) => {
        try {
          const data = JSON.parse(res.data);
          if (data.code === 200) {
            resolve(data.data);
          } else {
            reject(new Error(data.message || '上传失败'));
          }
        } catch (e) {
          reject(new Error('响应解析失败'));
        }
      },
      fail: (error) => {
        reject(error);
      }
    });
  });
}

/**
 * 上传通用PDF
 * @param {string} filePath 本地文件路径
 * @returns {Promise} 上传结果
 */
function uploadPDF(filePath) {
  return new Promise((resolve, reject) => {
    wx.uploadFile({
      url: `${app.globalData.baseUrl}/upload/pdf`,
      filePath: filePath,
      name: 'file',
      header: {
        'Authorization': `Bearer ${wx.getStorageSync('token')}`
      },
      success: (res) => {
        try {
          const data = JSON.parse(res.data);
          if (data.code === 200) {
            resolve(data.data);
          } else {
            reject(new Error(data.message || '上传失败'));
          }
        } catch (e) {
          reject(new Error('响应解析失败'));
        }
      },
      fail: (error) => {
        reject(error);
      }
    });
  });
}

/**
 * 选择并上传图片
 * @param {Object} options 配置选项
 * @param {string} options.type 上传类型 (avatar/team/general)
 * @param {Object} options.params 额外参数
 * @returns {Promise} 上传结果
 */
function chooseAndUploadImage(options = {}) {
  return new Promise((resolve, reject) => {
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: async (res) => {
        const filePath = res.tempFilePaths[0];
        
        try {
          wx.showLoading({
            title: '上传中...'
          });
          
          let result;
          switch (options.type) {
            case 'avatar':
              result = await uploadAvatar(filePath, options.params.userId);
              break;
            case 'team':
              result = await uploadTeamImage(filePath, options.params.teamType, options.params.teamId);
              break;
            default:
              result = await uploadImage(filePath);
          }
          
          wx.hideLoading();
          resolve(result);
          
        } catch (error) {
          wx.hideLoading();
          wx.showToast({
            title: error.message || '上传失败',
            icon: 'error'
          });
          reject(error);
        }
      },
      fail: (error) => {
        reject(error);
      }
    });
  });
}

/**
 * 选择并上传PDF文档
 * @param {Object} options 配置选项
 * @param {string} options.type 上传类型 (publication/general)
 * @param {Object} options.params 额外参数
 * @returns {Promise} 上传结果
 */
function chooseAndUploadPDF(options = {}) {
  return new Promise((resolve, reject) => {
    wx.chooseMessageFile({
      count: 1,
      type: 'file',
      extension: ['pdf'],
      success: async (res) => {
        const filePath = res.tempFiles[0].path;
        
        try {
          wx.showLoading({
            title: '上传中...'
          });
          
          let result;
          if (options.type === 'publication') {
            result = await uploadPublication(filePath, options.params.year, options.params.issue);
          } else {
            result = await uploadPDF(filePath);
          }
          
          wx.hideLoading();
          resolve(result);
          
        } catch (error) {
          wx.hideLoading();
          wx.showToast({
            title: error.message || '上传失败',
            icon: 'error'
          });
          reject(error);
        }
      },
      fail: (error) => {
        reject(error);
      }
    });
  });
}

/**
 * 预览图片
 * @param {string} current 当前图片URL
 * @param {Array} urls 图片URL数组
 */
function previewImage(current, urls = []) {
  wx.previewImage({
    current: current,
    urls: urls.length > 0 ? urls : [current]
  });
}

/**
 * 检查是否为云存储URL
 * @param {string} url 文件URL
 * @returns {boolean} 是否为云存储URL
 */
function isCloudStorageUrl(url) {
  return url && (url.startsWith('https://') && url.includes('.myqcloud.com'));
}

/**
 * 获取文件显示URL
 * @param {string} url 原始URL
 * @returns {string} 显示URL
 */
function getDisplayUrl(url) {
  if (!url) return '';
  
  // 如果是云存储URL，直接返回
  if (isCloudStorageUrl(url)) {
    return url;
  }
  
  // 如果是相对路径，拼接base URL
  if (url.startsWith('/')) {
    return `${app.globalData.baseUrl}${url}`;
  }
  
  return url;
}

module.exports = {
  uploadAvatar,
  uploadTeamImage,
  uploadPublication,
  uploadImage,
  uploadPDF,
  chooseAndUploadImage,
  chooseAndUploadPDF,
  previewImage,
  isCloudStorageUrl,
  getDisplayUrl
};
