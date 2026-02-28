import instance from '../../utils/request.js'

// 文件上传
export const uploadFile = (file) => {
  const formData = new FormData()
  formData.append('file', file)
  
  return instance.post('/upload/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  })
}