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

// 导出爬虫数据
export const exportCrawlerData = (data) => {
  return instance.post('/predictFastApi/exportCrawlerData', data, {
    responseType: 'blob'
  })
}

// 获取模型指标（RMSE/MSE/MAE/MAPE/R2、模型类型）
export const getModelMetrics = (data) => {
  return instance.post('/predictFastApi/getModelMetrics', data)
}

// 获取模型预测明细（日期、实际值、预测值、误差）
export const getModelDetails = (data) => {
  return instance.post('/predictFastApi/getModelDetails', data)
}