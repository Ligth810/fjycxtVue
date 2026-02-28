import instance from '../../utils/request.js'

// 发送验证码
export const sendSmsCode = (data) => {
  return instance.post('/smsLogin/sendCode', data)
}

// 手机号登录
export const smsLogin = (data) => {
  return instance.post('/smsLogin/login', data)
}