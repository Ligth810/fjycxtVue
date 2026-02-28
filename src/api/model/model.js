import instance from '../../utils/request.js'

// 房价预测FastApi
export const predictFastApi = (data) => {
  return instance.post('/predictFastApi/predictFastApi', data)
}