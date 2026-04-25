import instance from '../../utils/request.js'

// 添加评论
export const addComment = (data) => {
  return instance.post('/comment/addComment', data)
}

// 删除评论
export const deleteComment = (id) => {
  return instance.post('/comment/deleteComment', null, {
    params: {
      id
    }
  })
}
