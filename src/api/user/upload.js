import instance from '../../utils/request.js'

// 上传文件
export const uploadFile = (data) => {
  return instance.post('/upload/upload', data, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  })
}