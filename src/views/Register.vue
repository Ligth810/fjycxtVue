<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { User, Lock, Refresh, EditPen } from '@element-plus/icons-vue'
import { register } from '@/api/user/user'

const router = useRouter()

// 注册loading状态
const loading = ref(false)

// 表单数据
const registerFormData = ref({
  username: '',
  password: '',
  confirmPassword: ''
})

// 表单引用
const registerFormRef = ref(null)

// 注册表单验证规则
const registerRules = ref({
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 1, max: 10, message: '用户名长度为1-10个字符' },
    { pattern: /^[a-zA-Z0-9!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/?]{1,10}$/, message: '用户名只能包含字母、数字或特殊字符', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 8, max: 20, message: '密码长度为8-20个字符' },
    { pattern: /^(?=.*[A-Za-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/, message: '密码必须包含字母、数字和特殊字符(@$!%*?&)', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, message: '请确认密码', trigger: 'blur' },
    { 
      validator: (rule, value, callback) => {
        if (value !== registerFormData.value.password) {
          callback(new Error('两次输入密码不一致'))
        } else {
          callback()
        }
      }, 
      trigger: 'blur' 
    }
  ]
})

// 提交注册表单
const submitForm = async () => {
  try {
    await registerFormRef.value.validate()
    loading.value = true
    
    // 准备提交数据
    const submitData = {
      username: registerFormData.value.username,
      password: registerFormData.value.password,
      confirmPassword: registerFormData.value.confirmPassword
    }
    
    await register(submitData)
    
    ElMessage.success("注册成功，请登录")
    router.push('/login')
  } catch (error) {
    console.error('注册失败:', error)
    ElMessage.error(error.response?.data?.message || '注册失败，请稍后重试')
  } finally {
    loading.value = false
  }
}

// 重置表单
const resetForm = () => {
  registerFormRef.value?.resetFields()
  registerFormData.value = {
    username: '',
    password: '',
    confirmPassword: ''
  }
}

// 监听键盘事件
const handleKeyup = (event) => {
  if (event.keyCode === 13) {
    submitForm()
  }
}

// 组件挂载时
onMounted(() => {
  document.addEventListener('keyup', handleKeyup)
})

// 组件卸载时
onUnmounted(() => {
  document.removeEventListener('keyup', handleKeyup)
})
</script>

<template>
  <div class="background-div">
    <div class="register-container">
      <div class="register-card">
        <el-form class="register-form">
          <h1 class="title">用户注册</h1>
          
          <!-- 注册表单 -->
          <div class="form-container">
            <el-form 
              ref="registerFormRef" 
              :rules="registerRules" 
              :model="registerFormData"
              @submit.prevent
            >
              <el-form-item prop="username">
                <el-input
                  v-model="registerFormData.username"
                  placeholder="请输入用户名"
                  :prefix-icon="User"
                  clearable
                  size="large"
                />
              </el-form-item>
              
              <el-form-item prop="password">
                <el-input 
                  v-model="registerFormData.password"
                  type="password"
                  placeholder="请输入密码"
                  :prefix-icon="Lock"
                  show-password
                  clearable
                  size="large"
                />
              </el-form-item>
              
              <el-form-item prop="confirmPassword">
                <el-input 
                  v-model="registerFormData.confirmPassword"
                  type="password"
                  placeholder="请确认密码"
                  :prefix-icon="Lock"
                  show-password
                  clearable
                  size="large"
                />
              </el-form-item>
              
              <el-form-item>
                <div class="button-container">
                  <el-button 
                    type="info" 
                    @click="resetForm" 
                    :icon="Refresh"
                    size="large"
                    class="reset-button"
                  >
                    重置
                  </el-button>
                  <el-button 
                    type="primary" 
                    @click="submitForm" 
                    :loading="loading"
                    :icon="EditPen"
                    size="large"
                    class="submit-button"
                  >
                    注册
                  </el-button>
                </div>
              </el-form-item>
            </el-form>
          </div>
          
          <!-- 登录链接 -->
          <div class="login-link">
            <span>已有账号？</span>
            <router-link to="/login" class="link">立即登录</router-link>
          </div>
        </el-form>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
// 外层背景div
.background-div {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background-image: url('@/assets/Register.jpg');
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
  background-attachment: fixed;
}

// 注册容器
.register-container {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 100%;
  height: 100%;
}

// 注册卡片
.register-card {
  width: 450px;
  background: rgba(255, 255, 255, 0.9);
  border-radius: 15px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
  padding: 40px;
  border: 1px solid rgba(255, 255, 255, 0.3);
}

// 表单区域
.register-form {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  
  .el-form-item {
    width: 100%;
    margin-bottom: 20px;
    
    :deep(.el-form-item__content) {
      width: 100%;
    }
  }
}

// 表单头部标题
.title {
  font-family: "楷体", "KaiTi", "STKaiti", serif;
  text-align: center;
  margin-bottom: 30px;
  color: #333;
  font-size: 32px;
  font-weight: bold;
}

// 表单容器
.form-container {
  width: 100%;
}

// 按钮容器
.button-container {
  display: flex;
  width: 100%;
  gap: 15px;
  
  .reset-button,
  .submit-button {
    flex: 1;
    height: 48px;
    font-size: 16px;
    font-weight: 600;
    border-radius: 8px;
  }
}

// 登录链接
.login-link {
  margin-top: 20px;
  font-size: 14px;
  color: #606266;
  
  .link {
    color: #409EFF;
    text-decoration: none;
    margin-left: 5px;
    
    &:hover {
      text-decoration: underline;
    }
  }
}

// 响应式设计
@media (max-width: 768px) {
  .register-card {
    width: 90%;
    max-width: 400px;
    margin: 20px;
    padding: 30px 25px;
  }
  
  .title {
    font-size: 28px;
    margin-bottom: 25px;
  }
  
  .button-container {
    flex-direction: column;
    gap: 10px;
  }
}
</style>
