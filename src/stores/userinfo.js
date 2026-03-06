import { defineStore } from "pinia"; // 引入defineStore方法
import { ref } from "vue";

export const useUserInfoStore = defineStore('userInfo',
    () => {
        const info = ref({})
        const setUserInfo = (newUserInfo) => {
            info.value = newUserInfo
        }

        const removeUserInfo = () => {
            info.value = {}
        }

        return {
            info, setUserInfo, removeUserInfo
        }
    },
    {
        persist: { enabled: true }
    }
);
