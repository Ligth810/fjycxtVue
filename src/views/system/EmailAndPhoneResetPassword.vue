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
  <div class="background-div">
    <div class="reset-password-container">
      <div class="reset-password-card">
        <el-form class="reset-password-form">
          <div class="brand-logo">
            <el-icon><TrendCharts /></el-icon>
          </div>
          <h1 class="title">重置密码</h1>
          <p class="subtitle">通过邮箱或手机号找回您的账号</p>

          <!-- 重置方式切换 -->
          <div class="login-tabs">
            <div class="tab-item" :class="{ active: resetType === 'email' }" @click="resetType = 'email'">
              邮箱重置
            </div>
            <div class="tab-item" :class="{ active: resetType === 'phone' }" @click="resetType = 'phone'">
              手机号重置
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
                  <el-button :disabled="emailCountdown > 0 || emailCodeSending" @click="sendEmailCode" type="primary"
                    size="large" class="code-button">
                    {{ emailCountdown > 0 ? `${emailCountdown}s后重试` : '获取验证码' }}
                  </el-button>
                </div>
              </el-form-item>
              <el-form-item prop="newPassword">
                <el-input v-model="emailFormData.newPassword" type="password" placeholder="请输入新密码" :prefix-icon="Lock"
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
                  <el-button :disabled="phoneCountdown > 0 || phoneCodeSending" @click="sendPhoneCode" type="primary"
                    size="large" class="code-button">
                    {{ phoneCountdown > 0 ? `${phoneCountdown}s后重试` : '获取验证码' }}
                  </el-button>
                </div>
              </el-form-item>
              <el-form-item prop="newPassword">
                <el-input v-model="phoneFormData.newPassword" type="password" placeholder="请输入新密码" :prefix-icon="Lock"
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
            <router-link to="/login" class="link">返回登录</router-link>
          </div>
        </el-form>
      </div>
    </div>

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
// 外层背景 div
.background-div {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background: url('@/assets/2198771.jpg') no-repeat center center fixed;
  background-size: cover;
}

// 重置密码容器
.reset-password-container {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 100%;
  height: 100%;
}

// 重置密码卡片
.reset-password-card {
  width: 450px;
  max-height: 92vh;
  overflow-y: auto;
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
.reset-password-form {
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

// 重置方式切换标签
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

// 重置密码按钮
.reset-password-button {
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

// 返回登录链接
.login-link {
  margin-top: 20px;
  font-size: 14px;
  color: #606266;

  .link {
    color: #2563eb;
    text-decoration: none;
    font-weight: 500;

    &:hover {
      color: #3b82f6;
    }
  }
}

// 响应式设计
@media (max-width: 768px) {
  .reset-password-card {
    width: 90%;
    max-width: 400px;
    margin: 20px;
    padding: 30px 25px;
  }

  .title {
    font-size: 28px;
    margin-bottom: 25px;
  }

  .code-container {
    flex-direction: column;
    gap: 10px;

    .code-button {
      width: 100%;
    }
  }
}
</style>