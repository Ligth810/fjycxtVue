import instance from '../../utils/request.js'

// 绑定手机号
export const bindPhone = (data) => {
  return instance.post('/sms/bindPhone', data)
}

// 解绑手机号
export const unbindPhone = (data) => {
  return instance.post('/sms/unbindPhone', data)
}

// 手机号重置密码
export const phoneResetPassword = (dto) => {
  return instance.post('/sms/phoneResetPassword', dto)
}