import request from '@/utils/request'

// 获取房价数据总数(首页)
export const getDataTotal = () => {
  return request({
    url: '/fj/getDataTotal',
    method: 'get'
  })
}

// 获取省数量(首页)
export const getProvinceTotal = () => {
  return request({
    url: '/fj/getProvinceTotal',
    method: 'get'
  })
}

// 获取市数量(首页)
export const getCityTotal = (province) => {
  return request({
    url: '/fj/getCityTotal',
    method: 'get',
    params: { province }
  })
}

// 获取县数量(首页)
export const getCountyTotal = (province, city) => {
  return request({
    url: '/fj/getCountyTotal',
    method: 'get',
    params: { province, city }
  })
}

// 获取镇数量(首页)
export const getTownTotal = (province, city, county) => {
  return request({
    url: '/fj/getTownTotal',
    method: 'get',
    params: { province, city, county }
  })
}

// 获取所有省(首页)
export const getAllProvinces = () => {
  return request({
    url: '/fj/getAllProvinces', 
    method: 'get'
  })
}

// 获取所有市(首页)
export const getAllCities = (province) => {
  return request({
    url: '/fj/getAllCities',
    method: 'get',
    params: { province }
  })
}

// 获取所有县(首页)
export const getAllCounties = (province, city) => {
  return request({
    url: '/fj/getAllCounties',
    method: 'get',
    params: { province, city }
  })
}

// 获取所有镇(首页)
export const getAllTowns = (province, city, county) => {
  return request({
    url: '/fj/getAllTowns',
    method: 'get',
    params: { province, city, county }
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
    url: '/log/getMostPopularArea',
    method: 'post'
  })
}

// 获取预测次数
export const getPredictCount = () => {
  return request({
    url: '/log/getPredictCount',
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