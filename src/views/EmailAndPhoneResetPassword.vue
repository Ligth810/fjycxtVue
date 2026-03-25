<template>
  <div class="background-div">
    <div class="reset-password-container">
      <div class="reset-password-card">
        <el-form class="reset-password-form">
          <h2 class="title">重置密码</h2>
          
          <!-- 登录方式切换 -->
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
                <el-input
                  v-model="emailFormData.email"
                  type="email"
                  placeholder="请输入邮箱"
                  :prefix-icon="Message"
                  size="large"
                  clearable
                />
              </el-form-item>
              <el-form-item prop="code" class="code-item">
                <div class="code-container">
                  <el-input
                    v-model="emailFormData.code"
                    placeholder="请输入验证码"
                    :prefix-icon="Check"
                    size="large"
                    class="code-input"
                  />
                  <el-button
                    :disabled="emailCountdown > 0 || emailCodeSending"
                    @click="sendEmailCode"
                    type="primary"
                    size="large"
                    class="code-button"
                  >
                    {{ emailCountdown > 0 ? `${emailCountdown}s后重试` : '获取验证码' }}
                  </el-button>
                </div>
              </el-form-item>
              <el-form-item prop="newPassword">
                <el-input
                  v-model="emailFormData.newPassword"
                  type="password"
                  placeholder="请输入新密码"
                  :prefix-icon="Lock"
                  size="large"
                  show-password
                  clearable
                />
              </el-form-item>
              <el-form-item prop="confirmPassword">
                <el-input
                  v-model="emailFormData.confirmPassword"
                  type="password"
                  placeholder="请确认新密码"
                  :prefix-icon="Lock"
                  size="large"
                  show-password
                  clearable
                />
              </el-form-item>
              <el-form-item>
                <el-button
                  type="primary"
                  @click="handleEmailReset"
                  :loading="emailLoading"
                  size="large"
                  class="reset-password-button"
                >
                  重置密码
                </el-button>
              </el-form-item>
            </el-form>
          </div>

          <!-- 手机号重置表单 -->
          <div v-if="resetType === 'phone'" class="form-container">
            <el-form ref="phoneFormRef" :rules="phoneRules" :model="phoneFormData" @submit.prevent>
              <el-form-item prop="phone">
                <el-input
                  v-model="phoneFormData.phone"
                  placeholder="请输入手机号"
                  :prefix-icon="Phone"
                  size="large"
                  clearable
                />
              </el-form-item>
              <el-form-item prop="code" class="code-item">
                <div class="code-container">
                  <el-input
                    v-model="phoneFormData.code"
                    placeholder="请输入验证码"
                    :prefix-icon="Check"
                    size="large"
                    class="code-input"
                  />
                  <el-button
                    :disabled="phoneCountdown > 0 || phoneCodeSending"
                    @click="sendPhoneCode"
                    type="primary"
                    size="large"
                    class="code-button"
                  >
                    {{ phoneCountdown > 0 ? `${phoneCountdown}s后重试` : '获取验证码' }}
                  </el-button>
                </div>
              </el-form-item>
              <el-form-item prop="newPassword">
                <el-input
                  v-model="phoneFormData.newPassword"
                  type="password"
                  placeholder="请输入新密码"
                  :prefix-icon="Lock"
                  size="large"
                  show-password
                  clearable
                />
              </el-form-item>
              <el-form-item prop="confirmPassword">
                <el-input
                  v-model="phoneFormData.confirmPassword"
                  type="password"
                  placeholder="请确认新密码"
                  :prefix-icon="Lock"
                  size="large"
                  show-password
                  clearable
                />
              </el-form-item>
              <el-form-item>
                <el-button
                  type="primary"
                  @click="handlePhoneReset"
                  :loading="phoneLoading"
                  size="large"
                  class="reset-password-button"
                >
                  重置密码
                </el-button>
              </el-form-item>
            </el-form>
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

<script setup>
import { ref, reactive, watch, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import { Message, Check, Lock, Phone } from '@element-plus/icons-vue'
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
      validator: (rule, value, callback) => {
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
  if (!emailFormData.email) {
    ElMessage.error('请先输入邮箱')
    return
  }

  try {
    await emailFormRef.value.validateField('email')
    currentSlideType.value = 'email'
    slideVerifyVisible.value = true
  } catch (error) {
    console.error('验证邮箱失败:', error)
  }
}

// 发送手机号验证码
const sendPhoneCode = async () => {
  if (!phoneFormData.phone) {
    ElMessage.error('请先输入手机号')
    return
  }

  try {
    await phoneFormRef.value.validateField('phone')
    currentSlideType.value = 'phone'
    slideVerifyVisible.value = true
  } catch (error) {
    console.error('验证手机号失败:', error)
  }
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
    let errorMessage = '发送验证码失败，请稍后重试'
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
    let errorMessage = '发送验证码失败，请稍后重试'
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
      } catch (error) {
        ElMessage.error('重置密码失败，请稍后重试')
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
      } catch (error) {
        ElMessage.error('重置密码失败，请稍后重试')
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
    try {
      slideVerifyRef.value.refresh()
    } catch (error) {
      console.error('重置滑动验证码失败:', error)
    }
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

<style scoped>
.background-div {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background: url('@/assets/R-C.jpg') no-repeat center center fixed;
  background-size: cover;
}

.reset-password-container {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 100%;
  height: 100%;
}

.reset-password-card {
  width: 450px;
  background: rgba(255, 255, 255, 0.9);
  border-radius: 15px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
  padding: 40px;
  border: 1px solid rgba(255, 255, 255, 0.3);
}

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

.title {
  font-family: "楷体", "KaiTi", "STKaiti", serif;
  text-align: center;
  margin-bottom: 30px;
  color: #333;
  font-size: 32px;
  font-weight: bold;
}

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
      color: #409EFF;
      border-bottom-color: #409EFF;
      font-weight: 600;
    }

    &:hover:not(.active) {
      color: #409EFF;
    }
  }
}

.form-container {
  width: 100%;
}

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

.reset-password-button {
  width: 100%;
  height: 48px;
  font-size: 16px;
  font-weight: 600;
  border-radius: 8px;
  margin-top: 20px;
}

:deep(.el-input__wrapper) {
  border-radius: 8px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
  transition: all 0.3s;
}

:deep(.el-input__wrapper:hover) {
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.15);
}

:deep(.el-input__wrapper.is-focus) {
  box-shadow: 0 2px 12px 0 rgba(64, 158, 255, 0.3);
}
</style>