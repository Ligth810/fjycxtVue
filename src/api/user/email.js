import instance from '../../utils/request.js'

// 发送邮箱验证码
export const sendVerificationCode = (data) => {
  return instance.post('/email/sendCode', data)
}

// 验证邮箱验证码
export const verifyCode = (email, code, businessType) => {
  return instance.post('/email/verifyCode', null, {
    params: {
      email,
      code,
      businessType
    }
  })
}

// 检查验证码是否存在
export const checkCodeExists = (email, businessType) => {
  return instance.get('/email/checkCode', {
    params: {
      email,
      businessType
    }
  })
}

// 修改邮箱
export const changeEmail = (email, code) => {
  return instance.post('/email/changeEmail', null, {
    params: {
      email,
      code
    }
  })
}

// 解绑邮箱
export const deleteEmail = (email, code) => {
  return instance.post('/email/deleteEmail', null, {
    params: {
      email,
      code
    }
  })
}