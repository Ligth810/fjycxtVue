<script setup>
import { ElMessage } from 'element-plus'
import { User, Lock, Phone, Message, TrendCharts, Check } from '@element-plus/icons-vue'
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
  <div class="login-page">
    <!-- 背景遮罩与装饰 -->
    <div class="bg-mask"></div>
    <div class="bg-glow bg-glow-1"></div>
    <div class="bg-glow bg-glow-2"></div>

    <div class="login-shell">
      <!-- 左侧品牌展示区 -->
      <aside class="brand-panel">
        <div class="brand-decorate brand-decorate-1"></div>
        <div class="brand-decorate brand-decorate-2"></div>

        <div class="brand-top">
          <div class="brand-badge">
            <el-icon><TrendCharts /></el-icon>
          </div>
          <span class="brand-name">房价预测系统</span>
        </div>

        <div class="brand-hero">
          <h2>洞悉房价脉络<br />预见城市未来</h2>
          <p>基于海量历史数据与智能算法，多维度分析房价走势，让每一次决策都有据可依</p>
        </div>

        <!-- 房价走势装饰图形 -->
        <div class="trend-wrap">
          <svg class="trend-svg" viewBox="0 0 300 120" preserveAspectRatio="none">
            <defs>
              <linearGradient id="trendArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#ffffff" stop-opacity="0.35" />
                <stop offset="100%" stop-color="#ffffff" stop-opacity="0" />
              </linearGradient>
            </defs>
            <path class="trend-area"
              d="M0,96 L42,82 L88,90 L132,56 L176,64 L222,32 L262,20 L300,8 L300,120 L0,120 Z"
              fill="url(#trendArea)" />
            <path class="trend-line"
              d="M0,96 L42,82 L88,90 L132,56 L176,64 L222,32 L262,20 L300,8"
              fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round"
              stroke-linejoin="round" />
            <circle class="trend-dot dot-1" cx="132" cy="56" r="4" fill="#fff" />
            <circle class="trend-dot dot-2" cx="222" cy="32" r="4" fill="#fff" />
            <circle class="trend-dot dot-3" cx="300" cy="8" r="4.5" fill="#fff" />
          </svg>
        </div>

        <ul class="feature-list">
          <li><span class="feature-icon"><el-icon><Check /></el-icon></span>智能算法 · 精准预测走势</li>
          <li><span class="feature-icon"><el-icon><Check /></el-icon></span>海量数据 · 覆盖主要城市</li>
          <li><span class="feature-icon"><el-icon><Check /></el-icon></span>可视图表 · 多维分析一目了然</li>
        </ul>
      </aside>

      <!-- 右侧登录表单区 -->
      <main class="form-panel">
        <el-form class="login-form">
          <!-- 小屏品牌标识（大屏由左侧展示） -->
          <div class="brand-mobile">
            <div class="brand-badge">
              <el-icon><TrendCharts /></el-icon>
            </div>
          </div>

          <h1 class="form-title">欢迎登录</h1>
          <p class="form-subtitle">请选择登录方式进入系统</p>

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
                  登 录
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
                  登 录
                </el-button>
              </el-form-item>
            </el-form>
          </div>

          <!-- 找回密码和注册链接 -->
          <div class="form-links">
            <router-link to="/emailPhoneResetPassword" class="link">忘记密码？</router-link>
            <div class="register-text">
              <span>还没有账号？</span>
              <router-link to="/register" class="link">立即注册</router-link>
            </div>
          </div>
        </el-form>
      </main>
    </div>

    <div class="page-footer">房价预测系统 ©2026 Created by HJL</div>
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
// ========== 页面背景 ==========
.login-page {
  position: fixed;
  inset: 0;
  background: url('@/assets/R-C.jpg') no-repeat center center;
  background-size: cover;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

// 蓝色渐变遮罩，统一背景色调
.bg-mask {
  position: absolute;
  inset: 0;
  background: linear-gradient(125deg, rgba(9, 25, 64, 0.72) 0%, rgba(23, 66, 150, 0.55) 55%, rgba(37, 99, 235, 0.42) 100%);
}

// 漂浮光斑装饰
.bg-glow {
  position: absolute;
  border-radius: 50%;
  filter: blur(70px);
  opacity: 0.35;
  pointer-events: none;
}

.bg-glow-1 {
  width: 380px;
  height: 380px;
  background: #3b82f6;
  top: -120px;
  left: -80px;
  animation: glowFloat 11s ease-in-out infinite;
}

.bg-glow-2 {
  width: 320px;
  height: 320px;
  background: #60a5fa;
  bottom: -120px;
  right: -60px;
  animation: glowFloat 13s ease-in-out infinite reverse;
}

@keyframes glowFloat {
  0%, 100% { transform: translate(0, 0); }
  50% { transform: translate(30px, 24px); }
}

// ========== 分栏主卡片 ==========
.login-shell {
  position: relative;
  z-index: 2;
  display: flex;
  width: 920px;
  max-width: 94vw;
  height: 580px;
  max-height: 92vh;
  border-radius: 24px;
  overflow: hidden;
  background: #fff;
  box-shadow: 0 30px 80px rgba(7, 20, 52, 0.45), 0 6px 20px rgba(7, 20, 52, 0.18);
  animation: shellEnter 0.5s cubic-bezier(0.22, 1, 0.36, 1) both;
}

@keyframes shellEnter {
  from {
    opacity: 0;
    transform: translateY(22px) scale(0.985);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

// ========== 左侧品牌区 ==========
.brand-panel {
  position: relative;
  width: 46%;
  flex-shrink: 0;
  padding: 42px 40px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  color: #fff;
  overflow: hidden;
  background: linear-gradient(155deg, #0d2a66 0%, #1746a8 48%, #2563eb 100%);
}

// 品牌区装饰圆环
.brand-decorate {
  position: absolute;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.12);
  pointer-events: none;
}

.brand-decorate-1 {
  width: 300px;
  height: 300px;
  top: -130px;
  right: -110px;
}

.brand-decorate-2 {
  width: 200px;
  height: 200px;
  bottom: -90px;
  left: -70px;
  border-color: rgba(255, 255, 255, 0.08);
}

.brand-top {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
}

.brand-badge {
  width: 44px;
  height: 44px;
  border-radius: 13px;
  background: rgba(255, 255, 255, 0.16);
  border: 1px solid rgba(255, 255, 255, 0.28);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  backdrop-filter: blur(6px);
}

.brand-name {
  font-size: 17px;
  font-weight: 600;
  letter-spacing: 2px;
}

.brand-hero {
  position: relative;

  h2 {
    margin: 0 0 14px;
    font-size: 28px;
    font-weight: 700;
    line-height: 1.45;
    letter-spacing: 1px;
  }

  p {
    margin: 0;
    font-size: 13.5px;
    line-height: 1.85;
    color: rgba(255, 255, 255, 0.75);
  }
}

// 走势线装饰
.trend-wrap {
  position: relative;
  height: 96px;
  margin: 6px 0;
}

.trend-svg {
  width: 100%;
  height: 100%;
  overflow: visible;
}

.trend-line {
  stroke-dasharray: 460;
  stroke-dashoffset: 460;
  animation: drawLine 2.2s ease 0.35s forwards;
  filter: drop-shadow(0 2px 6px rgba(255, 255, 255, 0.35));
}

@keyframes drawLine {
  to { stroke-dashoffset: 0; }
}

.trend-dot {
  opacity: 0;
  animation: dotIn 0.4s ease forwards;
}

.dot-1 { animation-delay: 1.5s; }
.dot-2 { animation-delay: 1.9s; }
.dot-3 { animation-delay: 2.25s; }

@keyframes dotIn {
  from { opacity: 0; transform: scale(0); }
  to { opacity: 1; transform: scale(1); }
}

.feature-list {
  position: relative;
  list-style: none;
  margin: 0;
  padding: 0;

  li {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 13.5px;
    color: rgba(255, 255, 255, 0.88);
    margin-bottom: 13px;
    opacity: 0;
    animation: featureIn 0.5s ease forwards;

    &:nth-child(1) { animation-delay: 0.7s; }
    &:nth-child(2) { animation-delay: 0.9s; }
    &:nth-child(3) { animation-delay: 1.1s; margin-bottom: 0; }
  }
}

@keyframes featureIn {
  from { opacity: 0; transform: translateX(-10px); }
  to { opacity: 1; transform: translateX(0); }
}

.feature-icon {
  flex-shrink: 0;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.18);
  border: 1px solid rgba(255, 255, 255, 0.3);
  display: flex;
  align-items: center;
  justify-content: center;

  .el-icon {
    font-size: 12px;
  }
}

// ========== 右侧表单区 ==========
.form-panel {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 48px;
  background: #fff;
}

.login-form {
  width: 100%;
  max-width: 350px;

  .el-form-item {
    width: 100%;
    margin-bottom: 18px;

    :deep(.el-form-item__content) {
      width: 100%;
    }
  }
}

// 小屏品牌标识（大屏隐藏）
.brand-mobile {
  display: none;
  justify-content: center;
  margin-bottom: 18px;

  .brand-badge {
    background: linear-gradient(135deg, #4f94f7 0%, #2563eb 100%);
    border: none;
    width: 52px;
    height: 52px;
    border-radius: 15px;
    font-size: 27px;
    box-shadow: 0 8px 20px rgba(59, 130, 246, 0.38);
  }
}

.form-title {
  margin: 0 0 8px;
  font-size: 25px;
  font-weight: 700;
  color: #16233b;
  letter-spacing: 2px;
}

.form-subtitle {
  margin: 0 0 24px;
  font-size: 13px;
  color: #93a0b5;
}

// ========== 分段式登录切换 ==========
.login-tabs {
  display: flex;
  width: 100%;
  padding: 4px;
  margin-bottom: 24px;
  background: #eef2f9;
  border-radius: 11px;

  .tab-item {
    flex: 1;
    text-align: center;
    padding: 9px 0;
    font-size: 14px;
    color: #76839a;
    cursor: pointer;
    border-radius: 8px;
    font-weight: 500;
    transition: all 0.25s ease;

    &.active {
      background: #fff;
      color: #2563eb;
      font-weight: 600;
      box-shadow: 0 2px 10px rgba(30, 64, 175, 0.14);
    }

    &:hover:not(.active) {
      color: #2563eb;
    }
  }
}

.form-container {
  width: 100%;
}

// ========== 输入框精修 ==========
.login-form :deep(.el-input__wrapper) {
  border-radius: 10px;
  background: #f5f7fb;
  box-shadow: none !important;
  border: 1.5px solid transparent;
  padding: 1px 13px;
  transition: all 0.2s ease;
}

.login-form :deep(.el-input__wrapper:hover) {
  background: #eef3fb;
}

.login-form :deep(.el-input__wrapper.is-focus) {
  background: #fff;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.12) !important;
}

.login-form :deep(.el-input__prefix-inner) {
  color: #9aa6bd;
  margin-right: 3px;
}

.login-form :deep(.el-input__inner) {
  color: #2c3a52;
}

.login-form :deep(.el-input__inner::placeholder) {
  color: #a4aec0;
}

// ========== 图形验证码 ==========
.captcha-container {
  display: flex;
  width: 100%;
  gap: 10px;

  .captcha-input {
    flex: 1;
  }

  .captcha-image {
    flex-shrink: 0;
    width: 118px;
    height: 40px;
    border: 1.5px solid #e4e9f2;
    border-radius: 10px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    background-color: #f5f7fb;
    overflow: hidden;
    transition: all 0.25s;

    &:hover {
      border-color: #3b82f6;
      box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
    }

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    span {
      font-size: 12px;
      color: #909399;
    }
  }
}

// ========== 短信验证码 ==========
.code-container {
  display: flex;
  width: 100%;
  gap: 10px;

  .code-input {
    flex: 1;
  }

  .code-button {
    flex-shrink: 0;
    width: 118px;
    height: 40px;
    border-radius: 10px;
    font-size: 13px;
    color: #2563eb;
    background: #fff;
    border: 1.5px solid #bfd5fb;
    transition: all 0.2s ease;

    &:hover:not(:disabled) {
      background: #2563eb;
      border-color: #2563eb;
      color: #fff;
    }

    &:disabled {
      background: #f1f4f9;
      border-color: #e4e9f2;
      color: #a4aec0;
      cursor: not-allowed;
    }
  }
}

// ========== 登录按钮 ==========
.login-button {
  width: 100%;
  height: 45px;
  font-size: 15.5px;
  font-weight: 600;
  letter-spacing: 6px;
  border-radius: 10px;
  border: none;
  background: linear-gradient(135deg, #4f94f7 0%, #2563eb 100%);
  box-shadow: 0 8px 20px rgba(37, 99, 235, 0.32);
  transition: transform 0.15s ease, box-shadow 0.2s ease, filter 0.2s ease;

  &:hover {
    filter: brightness(1.05);
    transform: translateY(-1px);
    box-shadow: 0 12px 26px rgba(37, 99, 235, 0.4);
  }

  &:active {
    transform: translateY(0);
  }
}

// ========== 底部链接 ==========
.form-links {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  margin-top: 4px;
  font-size: 13px;
  color: #76839a;

  .link {
    color: #2563eb;
    text-decoration: none;
    font-weight: 500;
    transition: color 0.2s;

    &:hover {
      color: #4f94f7;
    }
  }

  .register-text span {
    color: #93a0b5;
    margin-right: 4px;
  }
}

// ========== 页脚 ==========
.page-footer {
  position: relative;
  z-index: 2;
  margin-top: 22px;
  font-size: 12.5px;
  color: rgba(255, 255, 255, 0.72);
  letter-spacing: 1px;
}

// ========== 响应式：小屏单栏 ==========
@media (max-width: 800px) {
  .login-shell {
    width: min(440px, 92vw);
    height: auto;
    max-height: none;
  }

  .brand-panel {
    display: none;
  }

  .form-panel {
    padding: 36px 32px;
    border-radius: 24px;
    background: rgba(255, 255, 255, 0.95);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
  }

  .brand-mobile {
    display: flex;
  }

  .form-title,
  .form-subtitle {
    text-align: center;
  }

  .page-footer {
    color: rgba(255, 255, 255, 0.85);
  }
}

@media (max-width: 480px) {
  .form-panel {
    padding: 30px 24px;
  }

  .captcha-container .captcha-image,
  .code-container .code-button {
    width: 104px;
  }
}
</style>
