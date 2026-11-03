import instance from '../../utils/request.js'

// 点赞文章
export const upvoteArticle = (articleId) => {
  return instance.post('/articleLike/upvoteArticle', null, {
    params: {
      articleId
    }
  })
}

// 取消点赞文章
export const cancelUpvoteArticle = (articleId) => {
  return instance.post('/articleLike/cancelUpvoteArticle', null, {
    params: {
      articleId
    }
  })
}

// 收藏文章
export const collectArticle = (articleId) => {
  return instance.post('/articleLike/collectArticle', null, {
    params: {
      articleId
    }
  })
}

// 取消收藏文章
export const cancelCollectArticle = (articleId) => {
  return instance.post('/articleLike/cancelCollectArticle', null, {
    params: {
      articleId
    }
  })
}

// 获取个人喜欢的文章列表
export const getLikeArticlePageList = (data) => {
  return instance.post('/articleLike/getLikeArticlePageList', data)
}
