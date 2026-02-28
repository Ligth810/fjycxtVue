// api/auth/passwordLogin.js
import instance from '../../utils/request.js'

// 获取验证码
export const getLineCaptchaStream = () => {
  return instance.post('/passwordLogin/stream', {}, {
    responseType: 'blob',
    headers: {
      'Accept': 'image/*',
      'Content-Type': 'application/json'
    }
  })
}

// 用户登录
export const login = (data) => {
  return instance.post('/passwordLogin/login', data)
}