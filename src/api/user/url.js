import instance from '../../utils/request.js'

// 获取url
export const getUrl = (data) => {
  return instance.post('/url/getUrl', data)
}
