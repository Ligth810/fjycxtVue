import instance from '../../utils/request.js'

// 获取用户列表
export const getUserList = (data) => {
  return instance.post('/user/getUserList', data)
}

// 获取用户回收站列表
export const getUserRecycleList = (data) => {
  return instance.post('/user/getUserRecycleList', data)
}

// 导出用户列表
export const exportUserList = (data) => {
  return instance.post('/user/exportUserList', data, {
    responseType: 'blob'
  })
}

// 用户注册
export const register = (data) => {
  return instance.post('/user/register', data)
}

// 用户退出登录
export const logout = () => {
  return instance.post('/user/logout', {}, {
    headers: {
      'Authorization': localStorage.getItem('token')
    }
  })
}

// 导出logoutService以保持兼容性
export const logoutService = logout

// 获取用户信息
export const getUserInfo = () => {
  return instance.post('/user/getUserInfo')
}

// 导出getUserInfoService以保持兼容性
export const getUserInfoService = getUserInfo

// 更新用户信息
export const updateInfo = (data) => {
  return instance.post('/user/updateInfo', data)
}

// 导出updateUserInfoService以保持兼容性
export const updateUserInfoService = updateInfo

// 更新用户密码
export const updatePassword = (data) => {
  return instance.post('/user/updatePassword', data, {
    headers: {
      'Authorization': localStorage.getItem('token')
    }
  })
}

// 导出updataPasswordService以保持兼容性
export const updataPasswordService = updatePassword

// 更新用户头像
export const updateAvatar = (avatarUrl) => {
  return instance.patch('/user/updateAvatar', null, {
    params: {
      avatarUrl: avatarUrl
    }
  })
}

// 根据用户名获取用户信息
export const getUserInfoByUsername = (username) => {
  return instance.post('/user/getUserInfoByUsername', null, {
    params: {
      username
    }
  })
}

// 密码注销账号
export const deleteByPassword = (data) => {
  return instance.post('/user/deleteByPassword', null, {
    params: data
  })
}

// 手机号注销账号
export const deleteByPhone = (data) => {
  return instance.post('/user/deleteByPhone', null, {
    params: data
  })
}