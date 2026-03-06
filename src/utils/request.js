import axios from 'axios' // 导入axios模块
import { ElMessage } from 'element-plus' // 引入ElMessage

//定义一个变量记录公共的前缀
const baseURL = '/api'
const instance = axios.create({ baseURL })

import router from '../router/index.js' // 导入路由模块
import { useTokenStore } from '../stores/token.js' // 导入用户的token


// 定义请求拦截器
instance.interceptors.request.use((config) => {
    // 从pinia中获取token
    const token = useTokenStore();
    // 判断token是否存在
    if (token.token) {
        // 将token添加到请求头中
        config.headers.Authorization = token.token
    }
    return config;
},
    (error) => {
        // 请求前的回调
        Promise.reject(error);
    }
);

// 定义响应拦截器
instance.interceptors.response.use(
    result => {
        // 如果是blob类型的响应（如图片），直接返回
        if (result.config.responseType === 'blob') {
            return result;
        }
        
        // 登录接口、用户信息接口、日志接口、房价数据接口、区域下拉接口和文章接口特殊处理，不检查code是否为0
        if (result.config.url.includes('/login') || result.config.url.includes('/getUserInfo') || 
            result.config.url.includes('/getLogPageList') || result.config.url.includes('/getFjPageList') || 
            result.config.url.includes('/getDropdownData') || result.config.url.includes('/addFj') || 
            result.config.url.includes('/getFj') || result.config.url.includes('/updateFj') || 
            result.config.url.includes('/deleteFj') || result.config.url.includes('/article/') ||
            result.config.url.includes('/getAllYears') || result.config.url.includes('/getAllMonths') ||
            result.config.url.includes('/getMostHeightFjArea') ||
            result.config.url.includes('/getArticleTotalPageList') || result.config.url.includes('/getArticleById') ||
            result.config.url.includes('/getPredictCount') || result.config.url.includes('/getMostPopularArea') ||
            result.config.url.includes('/getDataTotal') || result.config.url.includes('/getProvinceTotal') ||
            result.config.url.includes('/getCityTotal') || result.config.url.includes('/getCountyTotal') ||
            result.config.url.includes('/getTownTotal') || result.config.url.includes('/getYearSpan') ||
            result.config.url.includes('/getAllProvinces') || result.config.url.includes('/getAllCities') ||
            result.config.url.includes('/getAllCounties') || result.config.url.includes('/getAllTowns')) {
            return result;
        }
        
        // 判断响应状态码
        if (result.data.code === 0) {
            return result;
        }
        // 返回一个错误的promise
        return Promise.reject(result.data);
    },
    error => {
            // 响应失败的回调
            if (error.response) {
                if (error.response.status === 401) {
                    ElMessage.error('请先登录')
                    // 清除token
                    useTokenStore().removeToken()
                    // 跳转到登录页面
                    router.push('/login')
                } else if (error.response.status === 403) {
                    ElMessage.error('你没有权限访问该页面')
                    router.push('/404')
                } else if (error.response.status === 405) {
                    ElMessage.error('你的账户已在其他地方登录')
                    // 清除token
                    useTokenStore().removeToken()
                    // 跳转到登录页面
                    router.push('/login')
                } else {
                    ElMessage.error('服务器异常')
                }
            } else {
                ElMessage.error('请求失败，请稍后重试')
            }
            return Promise.reject(error);
       }
)

export default instance;