import instance from '../../utils/request.js'

// 房价预测FastApi
export const predictFastApi = (data) => {
  return instance.post('/predictFastApi/predictFastApi', data)
}

// 获取预测期限下拉框
export const getMonthsXl = () => {
  return instance.post('/predictFastApi/getMonthsXl')
}

// 爬虫接口
export const crawler = (data) => {
  return instance.post('/predictFastApi/crawler', data)
}