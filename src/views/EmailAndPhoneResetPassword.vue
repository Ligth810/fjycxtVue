<template>
  <div class="background-div">
    <div class="reset-password-container">
      <div class="reset-password-card">
        <el-form class="reset-password-form">
          <h2 class="title">重置密码</h2>
          <el-form :model="emailResetPasswordForm" :rules="resetPasswordRules" ref="emailResetPasswordFormRef" label-width="0px">
            <el-form-item prop="email">
              <el-input
                v-model="emailResetPasswordForm.email"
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
                  v-model="emailResetPasswordForm.code"
                  placeholder="请输入验证码"
                  :prefix-icon="Check"
                  size="large"
                  class="code-input"
                />
                <el-button
                  :disabled="codeButtonDisabled || codeSending"
                  @click="sendVerificationCode"
                  type="primary"
                  size="large"
                  class="code-button"
                >
                  {{ codeButtonText }}
                </el-button>
              </div>
            </el-form-item>
            <el-form-item prop="newPassword">
              <el-input
                v-model="emailResetPasswordForm.newPassword"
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
                v-model="emailResetPasswordForm.confirmPassword"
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
                @click="handleResetPassword"
                :loading="loading"
                class="reset-password-button"
              >
                重置密码
              </el-button>
            </el-form-item>
          </el-form>
        </el-form>
      </div>
    </div>
  </div>

  <!-- 滑动验证码对话框 -->
  <el-dialog v-model="slideVerifyVisible" title="滑动验证" width="400px" :close-on-click-modal="false"
    :close-on-press-escape="false">
    <div style="display: flex; justify-content: center;">
      <Vue3SlideVerify ref="slideVerifyRef" @success="onSlideSuccess" @fail="onSlideFail" @refresh="onSlideRefresh" />
    </div>
  </el-dialog>
</template>

<script setup>
import { ref, reactive, watch, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import { Message, Check, Lock } from '@element-plus/icons-vue'
import Vue3SlideVerify from 'vue3-slide-verify'
import 'vue3-slide-verify/dist/style.css'
import request from '@/utils/request.js'

const emailResetPasswordFormRef = ref(null)
const loading = ref(false)
const codeButtonDisabled = ref(false)
const codeButtonText = ref('获取验证码')
const countdown = ref(60)
const codeSending = ref(false)
const slideVerifyVisible = ref(false)
const slideVerifyRef = ref(null)

const emailResetPasswordForm = reactive({
  email: '',
  code: '',
  newPassword: '',
  confirmPassword: ''
})

const resetPasswordRules = {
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
        if (value !== emailResetPasswordForm.newPassword) {
          callback(new Error('两次输入的密码不一致'))
        } else {
          callback()
        }
      },
      trigger: 'blur'
    }
  ]
}

const sendVerificationCode = async () => {
  if (!emailResetPasswordForm.email) {
    ElMessage.error('请先输入邮箱')
    return
  }

  try {
    // 验证邮箱格式
    await emailResetPasswordFormRef.value.validateField('email')
    // 显示滑动验证码
    slideVerifyVisible.value = true
  } catch (error) {
    console.error('验证邮箱失败:', error)
  }
}

// 滑动验证成功回调
const onSlideSuccess = async () => {
  try {
    codeSending.value = true
    const response = await request.post('/email/sendCode', {
      email: emailResetPasswordForm.email,
      businessType: ''
    })

    if (response.data.code === 0) {
      ElMessage.success('验证码发送成功')
      codeButtonDisabled.value = true
      codeButtonText.value = `${countdown.value}秒后重新获取`

      const timer = setInterval(() => {
        countdown.value--
        codeButtonText.value = `${countdown.value}秒后重新获取`

        if (countdown.value <= 0) {
          clearInterval(timer)
          codeButtonDisabled.value = false
          codeButtonText.value = '获取验证码'
          countdown.value = 60
        }
      }, 1000)
      // 关闭滑动验证码对话框
      slideVerifyVisible.value = false
    } else {
      ElMessage.error(response.data.message)
    }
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
  ElMessage.error('滑动验证失败，请重试')
  // 滑动验证失败时重置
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
    // 使用nextTick确保DOM更新后再重置
    nextTick(() => {
      resetSlideVerify()
    })
  }
})

const handleResetPassword = async () => {
  if (!emailResetPasswordFormRef.value) return

  await emailResetPasswordFormRef.value.validate(async (valid) => {
    if (valid) {
      loading.value = true
      try {
        const response = await request.post('/email/emailResetPassword', emailResetPasswordForm)

        if (response.data.code === 0) {
            ElMessage.success('重置密码成功')
            // 重置成功后跳转到登录页
            setTimeout(() => {
              window.location.href = '/login'
            }, 1500)
          } else {
            ElMessage.error(response.data.message)
          }
      } catch (error) {
        ElMessage.error('重置密码失败，请稍后重试')
      } finally {
        loading.value = false
      }
    }
  })
}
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