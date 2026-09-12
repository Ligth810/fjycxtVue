import instance from '../../utils/request.js'

// 添加文章
export const addArticle = (data) => {
  return instance.post('/article/addArticle', data)
}

// 删除文章
export const deleteArticle = (id) => {
  return instance.post('/article/deleteArticle', null, {
    params: {
      id
    }
  })
}

// 批量删除文章
export const deleteArticleByIds = (ids) => {
  return instance.post('/article/deleteArticleByIds', ids)
}

// 修改文章
export const updateArticle = (data) => {
  return instance.post('/article/updateArticle', data)
}

// 获取文章列表
export const getArticleTotalPageList = (data) => {
  return instance.post('/article/getArticleTotalPageList', data)
}

// 获取个人文章列表
export const getArticleUserPageList = (data) => {
  return instance.post('/article/getArticleUserPageList', data)
}

// 获取文章详情
export const getArticleById = (id) => {
  return instance.post('/article/getArticleById', null, {
    params: {
      id
    }
  })
}

// 获取文章详情及评论列表
export const getArticleAndComment = (id) => {
  return instance.post('/article/getArticleAndComment', null, {
    params: {
      id
    }
  })
}

// 发布文章
export const uploadArticle = (id) => {
  return instance.post('/article/uploadArticle', null, {
    params: {
      id
    }
  })
}

// 取消发布文章
export const cancelUploadArticle = (id) => {
  return instance.post('/article/cancelUploadArticle', null, {
    params: {
      id
    }
  })
}

// 获取回收站个人文章列表
export const getRecycleArticleUserPageList = (data) => {
  return instance.post('/article/getRecycleArticleUserPageList', data)
}

// 恢复文章
export const recoverArticle = (id) => {
  return instance.post('/article/recoverArticle', null, {
    params: {
      id
    }
  })
}

// 批量恢复文章
export const recoverArticleByIds = (ids) => {
  return instance.post('/article/recoverArticleByIds', ids)
}

// 彻底删除文章
export const cdDeleteArticle = (id) => {
  return instance.post('/article/cdDeleteArticle', null, {
    params: {
      id
    }
  })
}

// 批量彻底删除文章
export const cdDeleteArticleByIds = (ids) => {
  return instance.post('/article/cdDeleteArticleByIds', ids)
}