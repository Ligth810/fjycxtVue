import request from '@/utils/request'

// 获取房价数据总数(首页)
export const getDataTotal = () => {
  return request({
    url: '/home/getDataTotal',
    method: 'get'
  })
}

// 获取省数量(首页)
export const getProvinceTotal = () => {
  return request({
    url: '/home/getProvinceTotal',
    method: 'get'
  })
}

// 获取市数量(首页)
export const getCityTotal = (province) => {
  return request({
    url: '/home/getCityTotal',
    method: 'get',
    params: { province }
  })
}

// 获取县数量(首页)
export const getCountyTotal = (province, city) => {
  return request({
    url: '/home/getCountyTotal',
    method: 'get',
    params: { province, city }
  })
}

// 获取镇数量(首页)
export const getTownTotal = (province, city, county) => {
  return request({
    url: '/home/getTownTotal',
    method: 'get',
    params: { province, city, county }
  })
}

// 获取所有省(首页)
export const getAllProvinces = () => {
  return request({
    url: '/home/getAllProvinces',
    method: 'get'
  })
}

// 获取所有市(首页)
export const getAllCities = (province) => {
  return request({
    url: '/home/getAllCities',
    method: 'get',
    params: { province }
  })
}

// 获取所有县(首页)
export const getAllCounties = (province, city) => {
  return request({
    url: '/home/getAllCounties',
    method: 'get',
    params: { province, city }
  })
}

// 获取所有镇(首页)
export const getAllTowns = (province, city, county) => {
  return request({
    url: '/home/getAllTowns',
    method: 'get',
    params: { province, city, county }
  })
}