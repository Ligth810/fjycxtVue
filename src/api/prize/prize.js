import instance from '@/utils/request.js'

// 我的积分（用户积分查询）
export const getUserPoints = () => {
  return instance.post('/userPoints/getUserPoints')
}

// 积分获取明细（累计）
export const getPointsLog = () => {
  return instance.post('/userPoints/getPointsLog')
}

// 积分获取明细（今日）
export const getPointsLogToday = () => {
  return instance.post('/userPoints/getPointsLogToday')
}

// 积分规则
export const getPointRule = () => {
  return instance.post('/prize/getPointRule')
}

// 用户积分列表（仅超级管理员）
export const getUserPointsPage = (data) => {
  return instance.post('/userPoints/getUserPointsPage', data)
}

// C端奖品列表
export const getPrizePage = (data) => {
  return instance.post('/prize/getPrizePage', data)
}

// 奖品详情
export const getPrizeDetail = (id) => {
  return instance.post('/prize/getPrizeDetail', null, { params: { id } })
}

// 最近一个待开抢奖品
export const getNextStartPrize = () => {
  return instance.post('/prize/getNextStartPrize')
}

// 抢购（兑换奖品）
export const seckill = (data) => {
  return instance.post('/prize/seckill', data)
}

// 取消订单
export const cancelOrder = (data) => {
  return instance.post('/prize/cancelOrder', data)
}

// 我的抢购记录
export const getMyOrders = (data) => {
  return instance.post('/prize/getMyOrders', data)
}

// 管理端奖品列表
export const getAdminPrizePage = (data) => {
  return instance.post('/prize/getAdminPrizePage', data)
}

// 管理端兑换订单列表
export const getAdminOrderPage = (data) => {
  return instance.post('/prize/getAdminOrderPage', data)
}

// 发放奖品
export const distributeOrder = (orderId) => {
  return instance.post('/prize/distributeOrder', null, { params: { orderId } })
}

// 发布奖品
export const addPrize = (data) => {
  return instance.post('/prize/addPrize', data)
}

// 取消待发布奖品
export const cancelPublish = (id) => {
  return instance.post('/prize/cancelPublish', null, { params: { id } })
}

// 待发布奖品改期
export const reschedulePublish = (data) => {
  return instance.post('/prize/reschedulePublish', data)
}

// 立即开抢
export const startNow = (id) => {
  return instance.post('/prize/startNow', null, { params: { id } })
}

// 结束抢购
export const endNow = (id) => {
  return instance.post('/prize/endNow', null, { params: { id } })
}
