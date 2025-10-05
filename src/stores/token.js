import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useTokenStore = defineStore('token', () => {
    const token = ref('')
    
    const setToken = (newToken) => {
        token.value = newToken
        // 可选：存储到localStorage
        localStorage.setItem('token', newToken)
    }
    
    const removeToken = () => {
        token.value = ''
        localStorage.removeItem('token')
    }
    
    // 初始化时从localStorage读取
    const initToken = () => {
        const storedToken = localStorage.getItem('token')
        if (storedToken) {
            token.value = storedToken
        }
    }
    
    // 初始化
    initToken()
    
    return {
        token,
        setToken,
        removeToken
    }
})