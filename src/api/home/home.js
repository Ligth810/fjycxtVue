import request from '@/utils/request'

// 获取房价数据总数(首页)
export const getDataTotal = () => {
  return request({
    url: '/fj/getDataTotal',
    method: 'get'
  })
}

// 获取房价最高的地区
export const getMostHeightFjArea = (year, month) => {
  return request({
    url: '/fj/getMostHeightFjArea',
    method: 'post',
    params: { year, month }
  })
}

// 获取最受欢迎的地区
export const getMostPopularArea = () => {
  return request({
    url: '/baseRegion/getMostPopularArea',
    method: 'post'
  })
}

// 获取预测次数
export const getPredictCount = () => {
  return request({
    url: '/baseRegion/getPredictCount',
    method: 'post'
  })
}

// 获取所有年份
export const getAllYears = () => {
  return request({
    url: '/fj/getAllYears',
    method: 'post'
  })
}

// 获取所有月份
export const getAllMonths = () => {
  return request({
    url: '/fj/getAllMonths',
    method: 'post'
  })
}

// 获取年份跨度
export const getYearSpan = () => {
  return request({
    url: '/fj/getYearSpan',
    method: 'post'
  })
}

// 获取下拉数据
export const getDropdownData = (province, city, county) => {
  return request({
    url: '/fj/getDropdownData',
    method: 'post',
    params: { province, city, county }
  })
}