import instance from '../../utils/request.js'

// 删除搜索词
export const deleteSearch = (id) => {
  return instance.post('/search/deleteSearch', null, {
    params: {
      id
    }
  })
}

// 删除菜单全部搜索词
export const deleteSearchByIds = (menu) => {
  return instance.post('/search/deleteSearchByIds', null, {
    params: {
      menu
    }
  })
}

// 获取菜单用户搜索词列表
export const getMySearchList = (menu) => {
  return instance.post('/search/getMySearchList', null, {
    params: {
      menu
    }
  })
}
