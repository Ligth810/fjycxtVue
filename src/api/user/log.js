import instance from '../../utils/request.js'

// 获取日志列表
export const getLogPageList = (data) => {
  return instance.post('/log/getLogPageList', data)
}