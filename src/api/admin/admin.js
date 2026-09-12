import instance from '../../utils/request.js'

// 管理员删除用户
export const deleteUser = (id) => {
  return instance.post('/admin/deleteUser', null, {
    params: {
      id
    }
  })
}

// 超级管理员设置系统管理员
export const addSystemAdmin = (id) => {
  return instance.post('/admin/addSystemAdmin', null, {
    params: {
      id
    }
  })
}

// 超级管理员撤销系统管理员
export const removeSystemAdmin = (id) => {
  return instance.post('/admin/removeSystemAdmin', null, {
    params: {
      id
    }
  })
}

// 重置用户登录失败次数
export const resetLoginFailure = (username) => {
  return instance.post('/admin/reset-login-failure', null, {
    params: {
      username
    }
  })
}

// 添加用户
export const addUser = (data) => {
  return instance.post('/admin/addUser', data)
}

// 重置用户密码
export const resetUserPassword = (username) => {
  return instance.post('/admin/resetUserPassword', null, {
    params: {
      username
    }
  })
}

// 禁用用户
export const disableUser = (id) => {
  return instance.post('/admin/disableUser', null, {
    params: {
      id
    }
  })
}

// 取消禁用用户
export const cancelDisableUser = (id) => {
  return instance.post('/admin/cancelDisableUser', null, {
    params: {
      id
    }
  })
}

// 超级管理员彻底删除用户
export const deleteUserByAdmin = (id) => {
  return instance.post('/admin/deleteUserByAdmin', null, {
    params: {
      id
    }
  })
}

// 超级管理员恢复用户
export const recoverUserByAdmin = (id) => {
  return instance.post('/admin/recoverUserByAdmin', null, {
    params: {
      id
    }
  })
}

// 管理员批量删除用户
export const deleteUsers = (ids) => {
  return instance.post('/admin/deleteUsers', ids)
}

// 超级管理员批量删除用户（彻底删除）
export const deleteUsersByAdmin = (ids) => {
  return instance.post('/admin/deleteUsersByAdmin', ids)
}

// 超级管理员批量恢复用户
export const recoverUsersByAdmin = (ids) => {
  return instance.post('/admin/recoverUsersByAdmin', ids)
}