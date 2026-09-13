<script setup>
import { ElMessage } from 'element-plus'
import { User, Lock, Phone, Message, TrendCharts } from '@element-plus/icons-vue'
import { ref, onMounted, onUnmounted, watch, nextTick } from 'vue'
import router from "@/router"
import { useTokenStore } from "@/stores/token"
import Vue3SlideVerify from 'vue3-slide-verify'
import 'vue3-slide-verify/dist/style.css'

// 使用 token
const tokenStore = useTokenStore();

// 登录loading
const loading = ref(false)

// 当前登录方式：password 或 phone
const loginType = ref('password')

// 密码登录表单数据
const passwordFormData = ref({
  username: '',
  password: '',
  captcha: '',
  captchaKey: ''
})

// 手机号登录表单数据
const phoneFormData = ref({
  phone: '',
  code: ''
})

// 表单引用
const passwordFormRef = ref(null)
const phoneFormRef = ref(null)

// 验证码图片URL
const captchaUrl = ref('')

// 手机验证码发送状态
const codeSending = ref(false)
const countdown = ref(0)
const timer = ref(null)

// 滑动验证码对话框
const slideVerifyVisible = ref(false)
const slideVerifyRef = ref(null)

// 密码登录表单验证规则
const passwordRules = ref({
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 1, max: 10, message: '用户名长度为1-10个字符' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 8, max: 20, message: '密码长度为8-20个字符' }
  ],
  captcha: [
    { required: true, message: '请输入验证码', trigger: ['blur', 'change'] },
    { len: 4, message: '验证码必须为 4 个字符', trigger: ['blur', 'change'] }
  ]
})

// 手机号登录表单验证规则
const phoneRules = ref({
  phone: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号', trigger: 'blur' }
  ],
  code: [
    { required: true, message: '请输入验证码', trigger: 'blur' },
    { min: 6, max: 6, message: '验证码长度为6个字符' }
  ]
})

// 引入API
import { login as passwordLogin, getLineCaptchaStream } from "@/api/auth/passwordLogin"
import { sendSmsCode, smsLogin } from "@/api/auth/sms"

// 获取验证码图片
const getCaptcha = async () => {
  const response = await getLineCaptchaStream()
  // 检查响应数据
  if (!response.data) {
    throw new Error('响应中没有图片数据')
  }
  // 创建 Blob URL
  captchaUrl.value = URL.createObjectURL(response.data)
  // 从响应头中获取 captchaKey（尝试多种可能的 key 名称）
  const headers = response.headers
  const captchaKey = headers['captcha-key'] ||
    headers['x-captcha-key'] ||
    headers['Captcha-Key'] ||
    headers['captchaKey'] ||
    headers['CaptchaKey'] ||
    ''

  passwordFormData.value.captchaKey = captchaKey
}

// 刷新验证码
const refreshCaptcha = () => {
  getCaptcha()
}

// 密码登录
const handlePasswordLogin = async () => {
  try {
    // 验证整个表单
    await passwordFormRef.value.validate()
    // 验证通过，继续登录
    loading.value = true
    const response = await passwordLogin(passwordFormData.value)
    // 正确解析响应数据
    const result = response.data
    // 检查后端返回的 code
    if (result.code === 0) {
      // 登录成功
      tokenStore.setToken(result.data)  // result.data 就是 token 字符串
      ElMessage.success(result.msg || "登录成功")
      // 确保路由跳转前状态已更新，使用 nextTick 确保 DOM 更新后再跳转
      nextTick(() => {
        router.push('/home')
      })
      // 清空表单
      passwordFormData.value = { username: '', password: '', captcha: '', captchaKey: '' }
    } else {
      // 登录失败后刷新验证码
      refreshCaptcha()
    }
  } catch (error) {
    // 登录失败后刷新验证码
    refreshCaptcha()
  } finally {
    loading.value = false
  }
}

// 发送手机验证码
const sendCode = async () => {
  // 验证手机号
  await phoneFormRef.value.validateField('phone')
  // 显示滑动验证码
  slideVerifyVisible.value = true
}

// 滑动验证成功回调
const onSlideSuccess = async () => {
  try {
    codeSending.value = true
    const response = await sendSmsCode({ phone: phoneFormData.value.phone })
    // 处理成功响应
    const successMessage = response.data?.msg || "验证码已发送"
    ElMessage.success(successMessage)
    // 开始倒计时
    countdown.value = 60
    timer.value = setInterval(() => {
      countdown.value--
      if (countdown.value <= 0) {
        clearInterval(timer.value)
        timer.value = null
      }
    }, 1000)
    // 关闭滑动验证码对话框
    slideVerifyVisible.value = false
  } catch (error) {
    // 处理错误响应
    let errorMessage = '发送验证码失败，请稍后重试'
    // 情况1：拦截器返回的错误（包含msg字段）
    if (error.msg) {
      errorMessage = error.msg
    }
    // 情况2：axios响应错误
    else if (error.response?.data?.msg) {
      errorMessage = error.response.data.msg
    }
    ElMessage.error(errorMessage)
    // 发送失败时重置滑动验证码
    resetSlideVerify()
  } finally {
    codeSending.value = false
  }
}

// 滑动验证失败回调
const onSlideFail = () => {
  // 滑动验证失败时重置
  resetSlideVerify()
}

// 重置滑动验证码
const resetSlideVerify = () => {
  if (slideVerifyRef.value) {
    slideVerifyRef.value.refresh()
  }
}

// 监听对话框打开，自动重置滑动验证码
watch(slideVerifyVisible, (newVal) => {
  if (newVal) {
    // 使用nextTick确保DOM更新后再重置
    nextTick(() => {
      resetSlideVerify()
    })
  }
})

// 手机号登录
const handlePhoneLogin = async () => {
  try {
    await phoneFormRef.value.validate()
    loading.value = true
    const response = await smsLogin(phoneFormData.value)
    const result = response.data
    tokenStore.setToken(result.data)  // result.data 就是 token
    ElMessage.success(result.msg || "登录成功")
    // 确保路由跳转前状态已更新，使用 nextTick 确保 DOM 更新后再跳转
    nextTick(() => {
      router.push('/home')
    })
    // 清空表单
    phoneFormData.value = { phone: '', code: '' }
  } finally {
    loading.value = false
  }
}

// 监听键盘事件
const handleKeyup = (event) => {
  if (event.keyCode === 13) {
    if (loginType.value === 'password') {
      handlePasswordLogin()
    } else {
      handlePhoneLogin()
    }
  }
}

// 组件挂载时
onMounted(() => {
  document.addEventListener('keyup', handleKeyup)
  getCaptcha()
})

// 组件卸载时
onUnmounted(() => {
  document.removeEventListener('keyup', handleKeyup)
  if (timer.value) {
    clearInterval(timer.value)
  }
})
</script>

<template>
  <div class="background-div">
    <div class="login-container">
      <div class="login-card">
        <el-form class="login-form">
          <div class="brand-logo">
            <el-icon><TrendCharts /></el-icon>
          </div>
          <h1 class="title">房价预测系统</h1>
          <p class="subtitle">数据驱动的房价智能预测平台</p>

          <!-- 登录方式切换 -->
          <div class="login-tabs">
            <div class="tab-item" :class="{ active: loginType === 'password' }" @click="loginType = 'password'">
              密码登录
            </div>
            <div class="tab-item" :class="{ active: loginType === 'phone' }" @click="loginType = 'phone'">
              手机号登录
            </div>
          </div>

          <!-- 密码登录表单 -->
          <div v-if="loginType === 'password'" class="form-container">
            <el-form ref="passwordFormRef" :rules="passwordRules" :model="passwordFormData" @submit.prevent>
              <el-form-item prop="username">
                <el-input v-model="passwordFormData.username" placeholder="请输入用户名" :prefix-icon="User" clearable
                  size="large" />
              </el-form-item>

              <el-form-item prop="password">
                <el-input v-model="passwordFormData.password" type="password" placeholder="请输入密码" :prefix-icon="Lock"
                  show-password clearable size="large" />
              </el-form-item>

              <el-form-item prop="captcha" class="captcha-item">
                <div class="captcha-container">
                  <el-input v-model="passwordFormData.captcha" placeholder="请输入验证码" clearable size="large"
                    class="captcha-input" />
                  <div class="captcha-image" @click="refreshCaptcha">
                    <img v-if="captchaUrl" :src="captchaUrl" alt="验证码" />
                    <span v-else>获取验证码</span>
                  </div>
                </div>
              </el-form-item>

              <el-form-item>
                <el-button type="primary" @click="handlePasswordLogin" :loading="loading" size="large"
                  class="login-button">
                  登录
                </el-button>
              </el-form-item>
            </el-form>
          </div>

          <!-- 手机号登录表单 -->
          <div v-if="loginType === 'phone'" class="form-container">
            <el-form ref="phoneFormRef" :rules="phoneRules" :model="phoneFormData" @submit.prevent>
              <el-form-item prop="phone">
                <el-input v-model="phoneFormData.phone" placeholder="请输入手机号" :prefix-icon="Phone" clearable
                  size="large" />
              </el-form-item>

              <el-form-item prop="code" class="code-item">
                <div class="code-container">
                  <el-input v-model="phoneFormData.code" placeholder="请输入验证码" :prefix-icon="Message" clearable
                    size="large" class="code-input" />
                  <el-button :disabled="countdown > 0 || codeSending" @click="sendCode" class="code-button"
                    size="large">
                    {{ countdown > 0 ? `${countdown}s后重试` : '获取验证码' }}
                  </el-button>
                </div>
              </el-form-item>

              <el-form-item>
                <el-button type="primary" @click="handlePhoneLogin" :loading="loading" size="large"
                  class="login-button">
                  登录
                </el-button>
              </el-form-item>
            </el-form>
          </div>
          <!-- 找回密码和注册链接 -->
          <div style="display: flex; justify-content: space-between; align-items: center; width: 100%;">
            <div class="register-link">
              <router-link to="/emailPhoneResetPassword" class="link">忘记密码</router-link>
            </div>
            <div class="register-link">
              <span>还没有账号？</span>
              <router-link to="/register" class="link">立即注册</router-link>
            </div>
          </div>
        </el-form>
      </div>
    </div>
  </div>

  <!-- 滑动验证码对话框 -->
  <el-dialog v-model="slideVerifyVisible" title="滑动验证" width="400px" :close-on-click-modal="false"
    :close-on-press-escape="false">
    <div style="display: flex; justify-content: center;">
      <Vue3SlideVerify ref="slideVerifyRef" @success="onSlideSuccess" @fail="onSlideFail" />
    </div>
  </el-dialog>
</template>

<style scoped lang="scss">
// 外层背景 div
.background-div {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background: url('@/assets/R-C.jpg') no-repeat center center fixed;
  background-size: cover;
}

// 登录容器
.login-container {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 100%;
  height: 100%;
}

// 登录卡片
.login-card {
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
.login-form {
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

// 登录方式切换标签
.login-tabs {
  display: flex;
  width: 100%;
  margin-bottom: 30px;
  border-bottom: 1px solid #dcdfe6;

  .tab-item {
    flex: 1;
    text-align: center;
    padding: 12px 0;
    font-size: 16px;
    color: #606266;
    cursor: pointer;
    transition: all 0.3s;
    border-bottom: 2px solid transparent;
    margin-bottom: -1px;

    &.active {
      color: #2563eb;
      border-bottom-color: #3b82f6;
      font-weight: 600;
    }

    &:hover:not(.active) {
      color: #3b82f6;
    }
  }
}

// 表单容器
.form-container {
  width: 100%;
}

// 验证码容器
.captcha-container {
  display: flex;
  width: 100%;
  gap: 10px;

  .captcha-input {
    flex: 1;
  }

  .captcha-image {
    width: 120px;
    height: 40px;
    border: 1px solid #dcdfe6;
    border-radius: 4px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    background-color: #f5f7fa;
    transition: all 0.3s;

    &:hover {
      border-color: #3b82f6;
    }

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      border-radius: 4px;
    }

    span {
      font-size: 12px;
      color: #909399;
    }
  }
}

// 手机验证码容器
.code-container {
  display: flex;
  width: 100%;
  gap: 10px;

  .code-input {
    flex: 1;
  }

  .code-button {
    width: 120px;
    white-space: nowrap;
  }
}

// 登录按钮
.login-button {
  width: 100%;
  height: 46px;
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 4px;
  border-radius: 10px;
  border: none;
  background: linear-gradient(135deg, #4f94f7 0%, #2563eb 100%);
  box-shadow: 0 8px 18px rgba(59, 130, 246, 0.35);
  transition: transform 0.15s ease, box-shadow 0.2s ease, opacity 0.2s ease;

  &:hover {
    opacity: 0.92;
    transform: translateY(-1px);
    box-shadow: 0 10px 22px rgba(59, 130, 246, 0.42);
  }

  &:active {
    transform: translateY(0);
  }
}

// 注册链接
.register-link {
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
  .login-card {
    width: 90%;
    max-width: 400px;
    margin: 20px;
    padding: 30px 25px;
  }

  .title {
    font-size: 28px;
    margin-bottom: 25px;
  }

  .captcha-container,
  .code-container {
    flex-direction: column;
    gap: 10px;

    .captcha-image,
    .code-button {
      width: 100%;
    }
  }
}
</style>
