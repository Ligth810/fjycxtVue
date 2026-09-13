<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { User, Lock, Refresh, EditPen, TrendCharts } from '@element-plus/icons-vue'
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
          <div class="brand-logo">
            <el-icon><TrendCharts /></el-icon>
          </div>
          <h1 class="title">用户注册</h1>
          <p class="subtitle">创建账号，开启房价智能预测之旅</p>

          <!-- 注册表单 -->
          <div class="form-container">
            <el-form ref="registerFormRef" :rules="registerRules" :model="registerFormData" @submit.prevent>
              <el-form-item prop="username">
                <el-input v-model="registerFormData.username" placeholder="请输入用户名" :prefix-icon="User" clearable
                  size="large" />
              </el-form-item>

              <el-form-item prop="password">
                <el-input v-model="registerFormData.password" type="password" placeholder="请输入密码" :prefix-icon="Lock"
                  show-password clearable size="large" />
              </el-form-item>

              <el-form-item prop="confirmPassword">
                <el-input v-model="registerFormData.confirmPassword" type="password" placeholder="请确认密码"
                  :prefix-icon="Lock" show-password clearable size="large" />
              </el-form-item>

              <el-form-item>
                <div class="button-container">
                  <el-button type="info" @click="resetForm" :icon="Refresh" size="large" class="reset-button">
                    重置
                  </el-button>
                  <el-button type="primary" @click="submitForm" :loading="loading" :icon="EditPen" size="large"
                    class="submit-button">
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
  background: rgba(255, 255, 255, 0.88);
  backdrop-filter: blur(22px);
  -webkit-backdrop-filter: blur(22px);
  border-radius: 20px;
  box-shadow: 0 18px 50px rgba(30, 64, 175, 0.16), 0 4px 12px rgba(31, 41, 55, 0.06);
  padding: 42px 40px 36px;
  border: 1px solid rgba(255, 255, 255, 0.55);
  animation: cardEnter 0.45s ease both;
}

@keyframes cardEnter {
  from {
    opacity: 0;
    transform: translateY(18px) scale(0.98);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

// 品牌Logo
.brand-logo {
  width: 56px;
  height: 56px;
  border-radius: 16px;
  margin: 0 auto 14px;
  background: linear-gradient(135deg, #4f94f7 0%, #2563eb 100%);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 30px;
  box-shadow: 0 8px 20px rgba(59, 130, 246, 0.4);
}

.subtitle {
  text-align: center;
  margin: -22px 0 24px;
  color: #8a94a6;
  font-size: 13px;
  letter-spacing: 1px;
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
  text-align: center;
  margin-bottom: 30px;
  color: #1f2937;
  font-size: 28px;
  font-weight: 700;
  letter-spacing: 2px;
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
    height: 46px;
    font-size: 16px;
    font-weight: 600;
    border-radius: 10px;
  }

  .submit-button {
    border: none;
    background: linear-gradient(135deg, #4f94f7 0%, #2563eb 100%);
    box-shadow: 0 8px 18px rgba(59, 130, 246, 0.35);
    transition: transform 0.15s ease, box-shadow 0.2s ease, opacity 0.2s ease;

    &:hover {
      opacity: 0.92;
      transform: translateY(-1px);
      box-shadow: 0 10px 22px rgba(59, 130, 246, 0.42);
    }
  }
}

// 登录链接
.login-link {
  margin-top: 20px;
  font-size: 14px;
  color: #606266;
  .link {
    color: #2563eb;
    text-decoration: none;
    margin-left: 5px;
    font-weight: 500;
    &:hover {
      color: #3b82f6;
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
