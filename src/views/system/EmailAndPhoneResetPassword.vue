<script setup>
import { ref, reactive, watch, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import { Message, Check, Lock, Phone, TrendCharts } from '@element-plus/icons-vue'
import Vue3SlideVerify from 'vue3-slide-verify'
import 'vue3-slide-verify/dist/style.css'
import { sendSmsCode } from '@/api/auth/sms'
import { phoneResetPassword } from '@/api/user/phone'
import request from '@/utils/request.js'

const resetType = ref('email')

// 邮箱重置相关
const emailFormRef = ref(null)
const emailLoading = ref(false)
const emailCodeSending = ref(false)
const emailCountdown = ref(0)
const emailTimer = ref(null)

const emailFormData = reactive({
  email: '',
  code: '',
  newPassword: '',
  confirmPassword: ''
})

const emailRules = {
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', message: '请输入正确的邮箱格式', trigger: 'blur' }
  ],
  code: [
    { required: true, message: '请输入验证码', trigger: 'blur' }
  ],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, message: '密码长度不能少于6位', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, message: '请确认新密码', trigger: 'blur' },
    {
      validator: (rule, value, callback) => {
        if (value !== emailFormData.newPassword) {
          callback(new Error('两次输入的密码不一致'))
        } else {
          callback()
        }
      },
      trigger: 'blur'
    }
  ]
}

// 手机号重置相关
const phoneFormRef = ref(null)
const phoneLoading = ref(false)
const phoneCodeSending = ref(false)
const phoneCountdown = ref(0)
const phoneTimer = ref(null)

const phoneFormData = reactive({
  phone: '',
  code: '',
  newPassword: '',
  confirmPassword: ''
})

const phoneRules = {
  phone: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号格式', trigger: 'blur' }
  ],
  code: [
    { required: true, message: '请输入验证码', trigger: 'blur' }
  ],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, message: '密码长度不能少于6位', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, message: '请确认新密码', trigger: 'blur' },
    {
      validator: (value, callback) => {
        if (value !== phoneFormData.newPassword) {
          callback(new Error('两次输入的密码不一致'))
        } else {
          callback()
        }
      },
      trigger: 'blur'
    }
  ]
}

// 滑动验证码相关
const slideVerifyVisible = ref(false)
const slideVerifyRef = ref(null)
const currentSlideType = ref('') // 'email' or 'phone'

// 发送邮箱验证码
const sendEmailCode = async () => {
  await emailFormRef.value.validateField('email')
  currentSlideType.value = 'email'
  slideVerifyVisible.value = true
}

// 发送手机号验证码
const sendPhoneCode = async () => {
  await phoneFormRef.value.validateField('phone')
  currentSlideType.value = 'phone'
  slideVerifyVisible.value = true
}

// 滑动验证成功回调
const onSlideSuccess = async () => {
  if (currentSlideType.value === 'email') {
    await sendEmailCodeAfterVerify()
  } else if (currentSlideType.value === 'phone') {
    await sendPhoneCodeAfterVerify()
  }
}

// 邮箱验证成功后发送验证码
const sendEmailCodeAfterVerify = async () => {
  try {
    emailCodeSending.value = true
    const response = await request.post('/email/sendCode', {
      email: emailFormData.email,
      businessType: ''
    })

    if (response.data.code === 0) {
      ElMessage.success('验证码发送成功')
      emailCountdown.value = 60
      emailTimer.value = setInterval(() => {
        emailCountdown.value--
        if (emailCountdown.value <= 0) {
          clearInterval(emailTimer.value)
          emailTimer.value = null
        }
      }, 1000)
      slideVerifyVisible.value = false
    } else {
      ElMessage.error(response.data.message)
    }
  } catch (error) {
    if (error.msg) {
      errorMessage = error.msg
    } else if (error.response?.data?.msg) {
      errorMessage = error.response.data.msg
    }
    ElMessage.error(errorMessage)
    resetSlideVerify()
  } finally {
    emailCodeSending.value = false
  }
}

// 手机号验证成功后发送验证码
const sendPhoneCodeAfterVerify = async () => {
  try {
    phoneCodeSending.value = true
    const response = await sendSmsCode({ phone: phoneFormData.phone })

    if (response.data.code === 0) {
      ElMessage.success('验证码发送成功')
      phoneCountdown.value = 60
      phoneTimer.value = setInterval(() => {
        phoneCountdown.value--
        if (phoneCountdown.value <= 0) {
          clearInterval(phoneTimer.value)
          phoneTimer.value = null
        }
      }, 1000)
      slideVerifyVisible.value = false
    } else {
      ElMessage.error(response.data.message)
    }
  } catch (error) {
    if (error.msg) {
      errorMessage = error.msg
    } else if (error.response?.data?.msg) {
      errorMessage = error.response.data.msg
    }
    ElMessage.error(errorMessage)
    resetSlideVerify()
  } finally {
    phoneCodeSending.value = false
  }
}

// 邮箱重置密码
const handleEmailReset = async () => {
  if (!emailFormRef.value) return
  await emailFormRef.value.validate(async (valid) => {
    if (valid) {
      emailLoading.value = true
      try {
        const response = await request.post('/email/emailResetPassword', emailFormData)

        if (response.data.code === 0) {
          ElMessage.success('重置密码成功')
          setTimeout(() => {
            window.location.href = '/login'
          }, 1500)
        } else {
          ElMessage.error(response.data.message)
        }
      } finally {
        emailLoading.value = false
      }
    }
  })
}

// 手机号重置密码
const handlePhoneReset = async () => {
  if (!phoneFormRef.value) return
  await phoneFormRef.value.validate(async (valid) => {
    if (valid) {
      phoneLoading.value = true
      try {
        const response = await phoneResetPassword(phoneFormData)

        if (response.data.code === 0) {
          ElMessage.success('重置密码成功')
          setTimeout(() => {
            window.location.href = '/login'
          }, 1500)
        } else {
          ElMessage.error(response.data.message)
        }
      } finally {
        phoneLoading.value = false
      }
    }
  })
}

// 滑动验证失败回调
const onSlideFail = () => {
  ElMessage.error('滑动验证失败，请重试')
  resetSlideVerify()
}

// 滑动验证刷新回调
const onSlideRefresh = () => {
  ElMessage.info('验证码已刷新')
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
    nextTick(() => {
      resetSlideVerify()
    })
  }
})
</script>

<template>
  <div class="reset-page">
    <!-- 背景遮罩与装饰 -->
    <div class="bg-mask"></div>
    <div class="bg-glow bg-glow-1"></div>
    <div class="bg-glow bg-glow-2"></div>

    <div class="reset-shell">
      <!-- 左侧品牌展示区 -->
      <aside class="visual-panel">
        <div class="visual-decorate visual-decorate-1"></div>
        <div class="visual-decorate visual-decorate-2"></div>

        <div class="visual-top">
          <div class="brand-badge light">
            <el-icon><TrendCharts /></el-icon>
          </div>
          <span class="brand-name">房价预测系统</span>
        </div>

        <div class="visual-hero">
          <h2>忘记密码？<br />别担心，三步即可重置</h2>
          <p>通过绑定的邮箱或手机号验证身份，安全快速地找回您的账号</p>
        </div>

        <!-- 重置流程步骤 -->
        <ol class="step-list">
          <li>
            <span class="step-num">1</span>
            <div class="step-text">
              <strong>选择验证方式</strong>
              <small>使用注册时绑定的邮箱或手机号</small>
            </div>
          </li>
          <li>
            <span class="step-num">2</span>
            <div class="step-text">
              <strong>输入验证码</strong>
              <small>完成滑块校验后获取短信 / 邮件验证码</small>
            </div>
          </li>
          <li>
            <span class="step-num">3</span>
            <div class="step-text">
              <strong>设置新密码</strong>
              <small>提交后即可使用新密码登录系统</small>
            </div>
          </li>
        </ol>

        <!-- 安全锁装饰 -->
        <div class="secure-badge">
          <span class="pulse-ring"></span>
          <span class="pulse-ring delay"></span>
          <el-icon class="secure-icon"><Lock /></el-icon>
        </div>
      </aside>

      <!-- 右侧重置表单区 -->
      <main class="form-panel">
        <el-form class="reset-password-form">
          <!-- 小屏品牌标识（大屏由左侧展示） -->
          <div class="brand-mobile">
            <div class="brand-badge">
              <el-icon><TrendCharts /></el-icon>
            </div>
          </div>

          <h1 class="form-title">重置密码</h1>
          <p class="form-subtitle">通过邮箱或手机号找回您的账号</p>

          <!-- 重置方式切换 -->
          <div class="type-switch">
            <div class="switch-track">
              <button type="button" class="switch-item" :class="{ active: resetType === 'email' }"
                @click="resetType = 'email'">
                <el-icon><Message /></el-icon>邮箱重置
              </button>
              <button type="button" class="switch-item" :class="{ active: resetType === 'phone' }"
                @click="resetType = 'phone'">
                <el-icon><Phone /></el-icon>手机号重置
              </button>
            </div>
          </div>

          <!-- 邮箱重置表单 -->
          <div v-if="resetType === 'email'" class="form-container">
            <el-form ref="emailFormRef" :rules="emailRules" :model="emailFormData" @submit.prevent>
              <el-form-item prop="email">
                <el-input v-model="emailFormData.email" type="email" placeholder="请输入邮箱" :prefix-icon="Message"
                  size="large" clearable />
              </el-form-item>
              <el-form-item prop="code" class="code-item">
                <div class="code-container">
                  <el-input v-model="emailFormData.code" placeholder="请输入验证码" :prefix-icon="Check" size="large"
                    class="code-input" />
                  <el-button :disabled="emailCountdown > 0 || emailCodeSending" @click="sendEmailCode"
                    size="large" class="code-button">
                    {{ emailCountdown > 0 ? `${emailCountdown}s后重试` : '获取验证码' }}
                  </el-button>
                </div>
              </el-form-item>
              <el-form-item prop="newPassword">
                <el-input v-model="emailFormData.newPassword" type="password" placeholder="请输入新密码（不少于6位）" :prefix-icon="Lock"
                  size="large" show-password clearable />
              </el-form-item>
              <el-form-item prop="confirmPassword">
                <el-input v-model="emailFormData.confirmPassword" type="password" placeholder="请确认新密码"
                  :prefix-icon="Lock" size="large" show-password clearable />
              </el-form-item>
              <el-form-item>
                <el-button type="primary" @click="handleEmailReset" :loading="emailLoading" size="large"
                  class="reset-password-button">
                  重置密码
                </el-button>
              </el-form-item>
            </el-form>
          </div>

          <!-- 手机号重置表单 -->
          <div v-if="resetType === 'phone'" class="form-container">
            <el-form ref="phoneFormRef" :rules="phoneRules" :model="phoneFormData" @submit.prevent>
              <el-form-item prop="phone">
                <el-input v-model="phoneFormData.phone" placeholder="请输入手机号" :prefix-icon="Phone" size="large"
                  clearable />
              </el-form-item>
              <el-form-item prop="code" class="code-item">
                <div class="code-container">
                  <el-input v-model="phoneFormData.code" placeholder="请输入验证码" :prefix-icon="Check" size="large"
                    class="code-input" />
                  <el-button :disabled="phoneCountdown > 0 || phoneCodeSending" @click="sendPhoneCode"
                    size="large" class="code-button">
                    {{ phoneCountdown > 0 ? `${phoneCountdown}s后重试` : '获取验证码' }}
                  </el-button>
                </div>
              </el-form-item>
              <el-form-item prop="newPassword">
                <el-input v-model="phoneFormData.newPassword" type="password" placeholder="请输入新密码（不少于6位）" :prefix-icon="Lock"
                  size="large" show-password clearable />
              </el-form-item>
              <el-form-item prop="confirmPassword">
                <el-input v-model="phoneFormData.confirmPassword" type="password" placeholder="请确认新密码"
                  :prefix-icon="Lock" size="large" show-password clearable />
              </el-form-item>
              <el-form-item>
                <el-button type="primary" @click="handlePhoneReset" :loading="phoneLoading" size="large"
                  class="reset-password-button">
                  重置密码
                </el-button>
              </el-form-item>
            </el-form>
          </div>

          <!-- 返回登录链接 -->
          <div class="login-link">
            <span>想起密码了？</span>
            <router-link to="/login" class="link">返回登录</router-link>
          </div>
        </el-form>
      </main>
    </div>

    <div class="page-footer">房价预测系统 ©2026 Created by HJL</div>

    <!-- 滑动验证码对话框 -->
    <el-dialog v-model="slideVerifyVisible" title="滑动验证" width="400px" :close-on-click-modal="false"
      :close-on-press-escape="false">
      <div style="display: flex; justify-content: center;">
        <Vue3SlideVerify ref="slideVerifyRef" @success="onSlideSuccess" @fail="onSlideFail" @refresh="onSlideRefresh" />
      </div>
    </el-dialog>
  </div>
</template>

<style scoped lang="scss">
// ========== 页面背景 ==========
.reset-page {
  position: fixed;
  inset: 0;
  background: url('@/assets/2198771.jpg') no-repeat center center;
  background-size: cover;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

// 暖琥珀棕渐变遮罩，区别于登录蓝、注册青绿
.bg-mask {
  position: absolute;
  inset: 0;
  background: linear-gradient(125deg, rgba(60, 28, 8, 0.78) 0%, rgba(154, 72, 18, 0.62) 55%, rgba(234, 88, 12, 0.44) 100%);
}

.bg-glow {
  position: absolute;
  border-radius: 50%;
  filter: blur(70px);
  opacity: 0.3;
  pointer-events: none;
}

.bg-glow-1 {
  width: 360px;
  height: 360px;
  background: #fbbf24;
  top: -110px;
  left: -70px;
  animation: glowFloat 12s ease-in-out infinite;
}

.bg-glow-2 {
  width: 300px;
  height: 300px;
  background: #fb923c;
  bottom: -120px;
  right: -70px;
  animation: glowFloat 14s ease-in-out infinite reverse;
}

@keyframes glowFloat {
  0%, 100% { transform: translate(0, 0); }
  50% { transform: translate(28px, 22px); }
}

// ========== 分栏主卡片 ==========
.reset-shell {
  position: relative;
  z-index: 2;
  display: flex;
  width: 880px;
  max-width: 94vw;
  height: 620px;
  max-height: 94vh;
  border-radius: 24px;
  overflow: hidden;
  background: #fff;
  box-shadow: 0 30px 80px rgba(45, 22, 6, 0.42), 0 6px 20px rgba(45, 22, 6, 0.16);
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

// ========== 右侧表单区 ==========
.form-panel {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 36px 48px;
  background: #fff;
  overflow-y: auto;
}

.reset-password-form {
  width: 100%;
  max-width: 360px;
  display: flex;
  flex-direction: column;

  .el-form-item {
    width: 100%;
    margin-bottom: 17px;

    :deep(.el-form-item__content) {
      width: 100%;
    }
  }
}

// 小屏品牌标识（大屏隐藏）
.brand-mobile {
  display: none;
  justify-content: center;
  margin-bottom: 16px;

  .brand-badge {
    width: 52px;
    height: 52px;
    border-radius: 15px;
    background: linear-gradient(135deg, #fbbf24 0%, #ea580c 100%);
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 27px;
    box-shadow: 0 8px 20px rgba(234, 88, 12, 0.38);
  }
}

.form-title {
  margin: 0 0 8px;
  font-size: 25px;
  font-weight: 700;
  color: #3b1f08;
  letter-spacing: 2px;
}

.form-subtitle {
  margin: 0 0 22px;
  font-size: 13px;
  color: #9aa3b2;
}

// ========== 胶囊分段切换 ==========
.type-switch {
  margin-bottom: 22px;
}

.switch-track {
  display: flex;
  background: #f6f1ea;
  border-radius: 12px;
  padding: 4px;
  gap: 4px;
}

.switch-item {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 38px;
  border: none;
  border-radius: 9px;
  background: transparent;
  font-size: 14px;
  color: #9c8670;
  cursor: pointer;
  transition: all 0.25s ease;

  .el-icon {
    font-size: 15px;
  }

  &:hover:not(.active) {
    color: #c2410c;
  }

  &.active {
    background: #fff;
    color: #c2410c;
    font-weight: 600;
    box-shadow: 0 3px 10px rgba(154, 72, 18, 0.16);
  }
}

// ========== 输入框（琥珀聚焦色） ==========
.reset-password-form :deep(.el-input__wrapper) {
  border-radius: 10px;
  background: #faf7f2;
  box-shadow: none !important;
  border: 1.5px solid transparent;
  padding: 1px 13px;
  transition: all 0.2s ease;
}

.reset-password-form :deep(.el-input__wrapper:hover) {
  background: #f5efe7;
}

.reset-password-form :deep(.el-input__wrapper.is-focus) {
  background: #fff;
  border-color: #f97316;
  box-shadow: 0 0 0 3px rgba(249, 115, 22, 0.13) !important;
}

.reset-password-form :deep(.el-input__prefix-inner) {
  color: #b09a82;
  margin-right: 3px;
}

.reset-password-form :deep(.el-input__inner) {
  color: #3f2d18;
}

.reset-password-form :deep(.el-input__inner::placeholder) {
  color: #bdaea0;
}

// ========== 验证码行 ==========
.code-container {
  display: flex;
  width: 100%;
  gap: 10px;

  .code-input {
    flex: 1;
  }

  .code-button {
    width: 118px;
    flex-shrink: 0;
    height: 40px;
    padding: 0;
    border-radius: 10px;
    font-size: 13px;
    color: #c2410c;
    background: #fff;
    border: 1.5px solid #f0c9a3;
    transition: all 0.2s ease;

    &:hover:not(:disabled) {
      background: #fff7ed;
      border-color: #f97316;
      color: #9a3412;
    }

    &:disabled {
      color: #b6a899;
    }
  }
}

// ========== 重置密码按钮 ==========
.reset-password-button {
  width: 100%;
  height: 45px;
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 4px;
  border-radius: 10px;
  border: none;
  background: linear-gradient(135deg, #fbbf24 0%, #ea580c 100%);
  box-shadow: 0 8px 20px rgba(234, 88, 12, 0.32);
  transition: transform 0.15s ease, box-shadow 0.2s ease, filter 0.2s ease;

  &:hover {
    filter: brightness(1.04);
    transform: translateY(-1px);
    box-shadow: 0 12px 26px rgba(234, 88, 12, 0.4);
  }

  &:active {
    transform: translateY(0);
  }
}

// ========== 返回登录链接 ==========
.login-link {
  margin-top: 16px;
  text-align: center;
  font-size: 13px;
  color: #9aa3b2;

  .link {
    color: #c2410c;
    text-decoration: none;
    margin-left: 5px;
    font-weight: 600;
    transition: color 0.2s;

    &:hover {
      color: #ea580c;
    }
  }
}

// ========== 左侧视觉区 ==========
.visual-panel {
  position: relative;
  width: 46%;
  flex-shrink: 0;
  padding: 42px 40px;
  display: flex;
  flex-direction: column;
  color: #fff;
  overflow: hidden;
  background: linear-gradient(160deg, #4a2408 0%, #b45309 52%, #f59e0b 100%);
}

.visual-decorate {
  position: absolute;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.12);
  pointer-events: none;
}

.visual-decorate-1 {
  width: 280px;
  height: 280px;
  top: -140px;
  left: -90px;
}

.visual-decorate-2 {
  width: 190px;
  height: 190px;
  bottom: -90px;
  right: -70px;
  border-color: rgba(255, 255, 255, 0.08);
}

.visual-top {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
}

.brand-badge {
  width: 44px;
  height: 44px;
  border-radius: 13px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;

  &.light {
    background: rgba(255, 255, 255, 0.16);
    border: 1px solid rgba(255, 255, 255, 0.28);
    backdrop-filter: blur(6px);
  }
}

.brand-name {
  font-size: 17px;
  font-weight: 600;
  letter-spacing: 2px;
}

.visual-hero {
  position: relative;
  margin-top: 38px;

  h2 {
    margin: 0 0 12px;
    font-size: 26px;
    font-weight: 700;
    line-height: 1.5;
    letter-spacing: 1px;
  }

  p {
    margin: 0;
    font-size: 13.5px;
    line-height: 1.8;
    color: rgba(255, 255, 255, 0.8);
  }
}

// ========== 三步流程 ==========
.step-list {
  position: relative;
  list-style: none;
  margin: 30px 0 0;
  padding: 0;

  li {
    display: flex;
    align-items: center;
    gap: 14px;
    padding-bottom: 22px;
    position: relative;
    opacity: 0;
    animation: stepIn 0.5s ease forwards;

    &:last-child {
      padding-bottom: 0;
    }

    // 步骤间连线
    &:not(:last-child)::after {
      content: '';
      position: absolute;
      left: 15px;
      top: 36px;
      bottom: 4px;
      width: 2px;
      background: rgba(255, 255, 255, 0.22);
    }

    &:nth-child(1) { animation-delay: 0.35s; }
    &:nth-child(2) { animation-delay: 0.55s; }
    &:nth-child(3) { animation-delay: 0.75s; }
  }
}

@keyframes stepIn {
  from { opacity: 0; transform: translateX(-12px); }
  to { opacity: 1; transform: translateX(0); }
}

.step-num {
  flex-shrink: 0;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.18);
  border: 1.5px solid rgba(255, 255, 255, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 15px;
  font-weight: 700;
  position: relative;
  z-index: 1;
}

.step-text {
  display: flex;
  flex-direction: column;
  gap: 3px;

  strong {
    font-size: 14.5px;
    font-weight: 600;
  }

  small {
    font-size: 12px;
    color: rgba(255, 255, 255, 0.68);
  }
}

// ========== 安全锁装饰 ==========
.secure-badge {
  position: relative;
  margin-top: auto;
  align-self: center;
  width: 84px;
  height: 84px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.secure-icon {
  position: relative;
  z-index: 2;
  font-size: 34px;
  color: #fff;
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.16);
  border: 1.5px solid rgba(255, 255, 255, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  backdrop-filter: blur(4px);
}

.pulse-ring {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  border: 2px solid rgba(255, 255, 255, 0.5);
  animation: pulseRing 2.6s ease-out infinite;

  &.delay {
    animation-delay: 1.3s;
  }
}

@keyframes pulseRing {
  0% {
    transform: scale(0.75);
    opacity: 0.9;
  }
  100% {
    transform: scale(1.35);
    opacity: 0;
  }
}

// ========== 页脚 ==========
.page-footer {
  position: relative;
  z-index: 2;
  margin-top: 18px;
  font-size: 12.5px;
  color: rgba(255, 255, 255, 0.72);
  letter-spacing: 1px;
}

// ========== 响应式：小屏单栏 ==========
@media (max-width: 800px) {
  .reset-shell {
    width: min(440px, 92vw);
    height: auto;
    max-height: 94vh;
  }

  .visual-panel {
    display: none;
  }

  .form-panel {
    padding: 32px 28px;
    border-radius: 24px;
    background: rgba(255, 255, 255, 0.95);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
  }

  .brand-mobile {
    display: flex;
  }

  .form-title,
  .form-subtitle,
  .login-link {
    text-align: center;
  }
}

@media (max-width: 480px) {
  .form-panel {
    padding: 26px 22px;
  }
}
</style>