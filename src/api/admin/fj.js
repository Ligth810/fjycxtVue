import instance from '../../utils/request.js'

// 添加房价数据
export const addFj = (data) => {
  return instance.post('/fj/addFj', data)
}

// 删除房价数据
export const deleteFj = (id) => {
  return instance.post('/fj/deleteFj', null, {
    params: {
      id
    }
  })
}

// 修改房价数据
export const updateFj = (data) => {
  return instance.post('/fj/updateFj', data)
}

// 获取房价数据详情
export const getFj = (id) => {
  return instance.get('/fj/getFj', {
    params: {
      id
    }
  })
}

// 获取房价数据列表
export const getFjPageList = (data) => {
  return instance.post('/fj/getFjPageList', data)
}

// 获取地区下拉
export const getDropdownData = (province, city, county) => {
  return instance.post('/fj/getDropdownData', null, {
    params: {
      province,
      city,
      county
    }
  })
}

// 批量保存爬虫数据
export const batchSaveCrawlerData = (data) => {
  return instance.post('/fj/batchSaveCrawlerData', data)
}

// 获取价格区间占比
export const getJgqjzb = (data) => {
  return instance.post('/fj/getJgqjzb', data)
}

// 导出房价数据
export const exportFjList = (data) => {
  return instance.post('/fj/exportFjList', data, {
    responseType: 'blob'
  })
}

// 获取涨幅最高的地区
export const getMostChangeRateArea = (year, month) => {
  return instance.post('/fj/getMostChangeRateArea', null, {
    params: {
      year,
      month
    }
  })
}

// 获取跌幅最高的地区
export const getLowChangeRateTown = (year, month) => {
  return instance.post('/fj/getLowChangeRateTown', null, {
    params: {
      year,
      month
    }
  })
}

// 获取某一月房价
export const getFjdb = (data) => {
  return instance.post('/fj/getFjdb', data)
}

// 获取回收站房价数据列表
export const getFjRecyclePageList = (data) => {
  return instance.post('/fj/getFjRecyclePageList', data)
}

// 彻底删除房价数据
export const CdDeleteFj = (id) => {
  return instance.post('/fj/CdDeleteFj', null, {
    params: {
      id
    }
  })
}

// 恢复房价数据
export const recoverFj = (id) => {
  return instance.post('/fj/recoverFj', null, {
    params: {
      id
    }
  })
}

// 获取用户IP地址定位
export const getIpLocation = () => {
  return instance.get('/fj/ipdw')
}