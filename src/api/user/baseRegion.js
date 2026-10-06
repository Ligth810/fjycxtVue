import instance from '../../utils/request.js'

// 获取url
export const getUrl = (data) => {
  return instance.post('/baseRegion/getUrl', data)
}

// 获取地区下拉
export const getDropdownData = (province, city, county) => {
  return instance.post('/baseRegion/getDropdownData', null, {
    params: {
      province,
      city,
      county
    }
  })
}

// 添加区域
export const addRegion = (data) => {
  return instance.post('/baseRegion/addRegion', data)
}

// 根据id获取区域详情
export const getRegionById = (id) => {
  return instance.post('/baseRegion/getRegionById', null, {
    params: {
      id
    }
  })
}

// 根据id修改区域
export const updateRegionById = (data) => {
  return instance.post('/baseRegion/updateRegionById', data)
}

// 根据id删除区域
export const deleteRegionById = (id) => {
  return instance.post('/baseRegion/deleteRegionById', null, {
    params: {
      id
    }
  })
}

// 获取回收站区域分页列表
export const getRecycleRegionPageList = (data) => {
  return instance.post('/baseRegion/getRecycleRegionPageList', data)
}

// 获取回收站地区下拉
export const getRecycleDropdownData = (province, city, county) => {
  return instance.post('/baseRegion/getRecycleDropdownData', null, {
    params: {
      province,
      city,
      county
    }
  })
}

// 根据id恢复区域
export const recoverRegionById = (id) => {
  return instance.post('/baseRegion/recoverRegionById', null, {
    params: {
      id
    }
  })
}

// 根据id永久删除区域
export const cddeleteRegionById = (id) => {
  return instance.post('/baseRegion/cddeleteRegionById', null, {
    params: {
      id
    }
  })
}

// 根据id批量删除区域
export const deleteRegionByIds = (ids) => {
  return instance.post('/baseRegion/deleteRegionByIds', ids)
}

// 根据id批量恢复区域
export const recoverRegionByIds = (ids) => {
  return instance.post('/baseRegion/recoverRegionByIds', ids)
}

// 根据id批量永久删除区域
export const cddeleteRegionByIds = (ids) => {
  return instance.post('/baseRegion/cddeleteRegionByIds', ids)
}

// 获取区域分页列表
export const getRegionPageList = (data) => {
  return instance.post('/baseRegion/getRegionPageList', data)
}

// 导出区域列表
export const exportRegionList = (data) => {
  return instance.post('/baseRegion/exportRegionList', data, {
    responseType: 'blob'
  })
}

// 获取省数量(首页)
export const getProvinceTotal = () => {
  return instance({
    url: '/baseRegion/getProvinceTotal',
    method: 'get'
  })
}

// 获取市数量(首页)
export const getCityTotal = (province) => {
  return instance({
    url: '/baseRegion/getCityTotal',
    method: 'get',
    params: { province }
  })
}

// 获取县数量(首页)
export const getCountyTotal = (province, city) => {
  return instance({
    url: '/baseRegion/getCountyTotal',
    method: 'get',
    params: { province, city }
  })
}

// 获取镇数量(首页)
export const getTownTotal = (province, city, county) => {
  return instance({
    url: '/baseRegion/getTownTotal',
    method: 'get',
    params: { province, city, county }
  })
}

// 获取所有省(首页)
export const getAllProvinces = () => {
  return instance({
    url: '/baseRegion/getAllProvinces', 
    method: 'get'
  })
}

// 获取所有市(首页)
export const getAllCities = (province) => {
  return instance({
    url: '/baseRegion/getAllCities',
    method: 'get',
    params: { province }
  })
}

// 获取所有县(首页)
export const getAllCounties = (province, city) => {
  return instance({
    url: '/baseRegion/getAllCounties',
    method: 'get',
    params: { province, city }
  })
}

// 获取所有镇(首页)
export const getAllTowns = (province, city, county) => {
  return instance({
    url: '/baseRegion/getAllTowns',
    method: 'get',
    params: { province, city, county }
  })
}

// 获取区域树（省/市/县/镇四级树，接口直接返回数组）
export const getRegionTree = () => {
  return instance({
    url: '/baseRegion/tree',
    method: 'get'
  })
}

// 获取区域数据信息（最大/最小年份月份、数据点数）
export const getRegionInfo = (data) => {
  return instance.post('/baseRegion/getRegionInfo', data)
}