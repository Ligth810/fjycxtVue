<script setup>
import { ElMessage } from 'element-plus'
import { User, Lock } from '@element-plus/icons-vue'
import { ref, onMounted, onUnmounted } from 'vue'
import router from "@/router" // 引入路由
// 引入token中的pinia
import { useTokenStore } from "@/stores/token"

// 使用token
const tokenStore = useTokenStore();

// 登录loading
const loading = ref(false)

const loginFormData = ref({username: '',password: '', confirmPassword: ''});
const loginRef = ref(null);
const loginRules = ref({
    username:[
        {required: true, message: '请输入用户名', trigger: 'blur'},
        {min: 5, max: 20, message: '用户名长度为5-20个字符'}
    ],
    password:[
        {required: true, message: '请输入密码', trigger: 'blur'},
        {min: 6, max: 32, message: '密码长度为6-32个字符'}
    ],
    confirmPassword:[
        {required: true, message: '请输入确认密码', trigger: 'blur'},
        {min: 6, max: 32, message: '确认密码长度为6-32个字符'}
    ]
})

// 登录
import { loginService } from "@/api/user" // 引入登录接口
const login = async () => {
    // 校验表单
    try{
        await loginRef.value.validate();
    }catch(error){
        return false
    }
    // 登录状态切换
    loginStatusChange();
    // 调用登录接口
    const result = await loginService(loginFormData.value);
    // 登录成功,将token存储到token中
    tokenStore.setToken(result.data);
    // 登录成功,跳转到首页
    router.push('/home')
    ElMessage({
        message: "登录成功",
        type: "success"
    })
    // 清空表单
    loginFormData.value = {username: '',password: '', confirmPassword: ''};
}
// 登录状态切换
const loginStatusChange = () => {
    // 切换至loading状态
    loading.value = true;
    // 5秒后取消loading状态
    setTimeout(() => {
        loading.value = false;
    }, 5000)
}
// 监听键盘事件
const handleKeyup = (event) => {
    // 如果当前是注册页面，不响应回车键
    if (is_register.value) return;
    // 检查是否按下回车键 (keyCode 13)
    if (event.keyCode === 13) {
        login();
    }
};

// 组件挂载时添加事件监听
onMounted(() => {
    document.addEventListener('keyup', handleKeyup);
});

// 组件卸载时移除事件监听
onUnmounted(() => {
    document.removeEventListener('keyup', handleKeyup);
});
// 注册
const is_register = ref(false)
import { registerService } from "@/api/user"
const register = async () => {
    // 校验表单
    try{
        await loginRef.value.validate();
    }catch(error){
        return false;
    }
    // 调用注册接口
    if(loginFormData.value.password !== loginFormData.value.confirmPassword){
        ElMessage({
            message: "两次密码不一致",
            type: "error"
        })
        return;
    }
    await registerService(loginFormData.value);
    is_register.value = false;
    ElMessage({
        message: "注册成功",
        type: "success"
    })
    // 清空表单
    loginFormData.value = {username: '',password: '', confirmPassword: ''};
}
</script>
<template>
    <div class="background-div">
        <div class="login-container">
            <div class="login-card">
                <el-form ref="loginRef" :rules="loginRules" :model="loginFormData" class="login-form">
                    <h1 class="title">用户管理系统</h1>
                    <el-form-item label="用户名" prop="username">
                        <el-input
                            v-model="loginFormData.username"
                            placeholder="请输入用户名"
                            :prefix-icon="User"
                            clearable></el-input>
                    </el-form-item>
                    <el-form-item label="密码" prop="password">
                        <el-input 
                            v-model="loginFormData.password"
                            type="password"
                            placeholder="请输入密码"
                            :prefix-icon="Lock"
                            show-password
                            clearable></el-input>
                    </el-form-item>
                    <el-form-item label="确认密码" v-if="is_register" prop="confirmPassword">
                        <el-input 
                            v-model="loginFormData.confirmPassword"
                            type="password"
                            placeholder="请输入密码"
                            :prefix-icon="Lock"
                            show-password
                            clearable></el-input>
                    </el-form-item>
                    <div class="login-button-div">
                        <el-button @click="is_register = true" v-if="!is_register">注册</el-button>
                        <el-button type="primary" @click="login" v-if="!is_register" :loading="loading">登录</el-button>
                        <el-button @click="is_register = false" v-if="is_register">返回登录</el-button>
                        <el-button type="primary" @click="register" v-if="is_register">注册</el-button>
                    </div>
                </el-form>
            </div>
        </div>
    </div>
</template>

<style scoped lang="scss">
// 外层背景div - 使用1.JPG铺满屏幕
.background-div {
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    background-image: url('@/assets/1.JPG');
    background-size: cover;
    background-position: center;
    background-repeat: no-repeat;
    background-attachment: fixed;
}

// 登录容器 - 居中
.login-container {
    display: flex;
    justify-content: center;
    align-items: center;
    width: 100%;
    height: 100%;
    transform: translateX(-200px);
}

// 登录卡片 - 半透明效果
.login-card {
    width: 450px;
    height: auto;
    min-height: 500px;
    background: rgba(255, 255, 255, 0.5);// 半透明白色背景
    // backdrop-filter: blur(10px);毛玻璃
    border-radius: 15px;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
    padding: 40px;
    border: 1px solid rgba(255, 255, 255, 0.3);
}

// 表单区域 - 占据整个卡片
.login-form {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    justify-content: center;
    
    .el-input {
        width: 100%;
    }
    
    .el-form-item {
        :deep(.el-form-item__label) {
            font-size: 16px;
            font-weight: 600;
            color: #333;
            margin-bottom: 8px;
            display: block;
        }
        
        :deep(.el-form-item__content) {
            display: flex;
            flex-direction: column;
        }
        
        :deep(.el-input__inner) {
            height: 48px;
            border-radius: 8px;
            border: 1px solid #dcdfe6;
            font-size: 14px;
        }
        
        :deep(.el-input__clear) {
            font-size: 16px;
        }
        
        margin-bottom: 30px;
    }
}

// 表单头部标题
.title {
    font-family: "楷体", "KaiTi", "STKaiti", serif;
    text-align: center;
    margin-bottom: 50px;
    color: #333;
    font-size: 32px;
    font-weight: bold;
}

// 按钮区域
.login-button-div {
    display: flex;
    justify-content: center;
    gap: 20px;
    margin-top: 30px;
    
    .el-button {
        font-size: 16px;
        width: 140px;
        height: 44px;
        border-radius: 8px;
        font-weight: 600;
        transition: all 0.3s ease;
        
        // 注册按钮和返回登录按钮样式
        &:not(.el-button--primary) {
            border: 2px solid #409EFF;
            color: #409EFF;
            background: transparent;
            
            &:hover {
                background-color: #409EFF;
                color: white;
                transform: translateY(-2px);
            }
        }
        
        // 登录按钮和注册按钮样式
        &.el-button--primary {
            background-color: #409EFF;
            border-color: #409EFF;
            
            &:hover {
                background-color: #66b1ff;
                border-color: #66b1ff;
                transform: translateY(-2px);
            }
            
            &:active {
                transform: translateY(0);
            }
        }
    }
}

// 响应式设计
@media (max-width: 768px) {
    .login-card {
        width: 90%;
        max-width: 400px;
        margin: 20px;
        padding: 30px 25px;
    }
    
    .login-button-div {
        flex-direction: column;
        align-items: center;
        gap: 15px;
        
        .el-button {
            width: 100%;
            max-width: 200px;
        }
    }
    
    .title {
        font-size: 28px;
        margin-bottom: 40px;
    }
}

// 加载状态样式
:deep(.el-button--primary.is-loading) {
    opacity: 0.8;
}
</style>