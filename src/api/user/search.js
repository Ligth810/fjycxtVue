import instance from '../../utils/request.js'

// 删除搜索词
export const deleteSearch = (id) => {
  return instance.post('/search/deleteSearch', null, {
    params: {
      id
    }
  })
}

// 删除全部搜索词
export const deleteSearchByIds = () => {
  return instance.post('/search/deleteSearchByIds')
}

// 获取用户搜索词列表
export const getMySearchList = () => {
  return instance.post('/search/getMySearchList')
}
