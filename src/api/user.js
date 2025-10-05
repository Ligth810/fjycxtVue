import instance from '@/utils/request.js'

// 登录接口
export const loginService = (formData) =>{
    const params = new URLSearchParams();
    for(const key in formData){
        if(formData[key]){
            params.append(key,formData[key])
        }
    }
    return instance.post('/user/login', params)
}

// 注册接口
export const registerService = (formData) => {
    const params = new URLSearchParams();
    for(const key in formData){
        if(formData[key]){
            params.append(key,formData[key])
        }
    }
    return instance.post('/user/register', params)
}

// 注销登录接口
export const logoutService = () => {
    return instance.post('/user/logout')
}

// 获取用户信息
export const getUserInfoService = () => {
    return instance.get('/user/info')
}


// 修改用户密码
// export const updataPasswordService = (formData) => {
//     const params = new URLSearchParams();
//     for(const key in formData){
//         if(formData[key]){
//             params.append(key, formData[key])
//         }
//     }
//     return instance.put('/user/updatePassword',params)
// }
export const updataPasswordService = (formData) => {
    const params = new URLSearchParams();
    params.append('oldPassword', formData.oldPassword);
    params.append('newPassword', formData.newPassword);
    params.append('confirmPassword', formData.confirmPassword);
    
    return instance.put('/user/updatePassword', params)
}
// 更新用户信息
export const updateUserInfoService = (formData) => {
    return instance.put('/user/updateInfo', formData)
}