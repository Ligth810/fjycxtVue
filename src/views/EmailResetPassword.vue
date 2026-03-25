<template>
  <div class="background-div">
    <div class="reset-password-container">
      <div class="reset-password-card">
        <el-form class="reset-password-form">
          <h2 class="title">重置密码</h2>
          <el-form :model="resetPasswordForm" :rules="resetPasswordRules" ref="resetPasswordFormRef" label-width="0px">
            <el-form-item prop="email">
              <el-input
                v-model="resetPasswordForm.email"
                type="email"
                placeholder="请输入邮箱"
                prefix-icon="el-icon-message"
              />
            </el-form-item>
            <el-form-item prop="code">
              <el-input
                v-model="resetPasswordForm.code"
                placeholder="请输入验证码"
                prefix-icon="el-icon-check"
              >
                <template #append>
                  <el-button
                    :disabled="codeButtonDisabled"
                    @click="sendVerificationCode"
                    type="primary"
                  >
                    {{ codeButtonText }}
                  </el-button>
                </template>
              </el-input>
            </el-form-item>
            <el-form-item prop="newPassword">
              <el-input
                v-model="resetPasswordForm.newPassword"
                type="password"
                placeholder="请输入新密码"
                prefix-icon="el-icon-lock"
              />
            </el-form-item>
            <el-form-item prop="confirmPassword">
              <el-input
                v-model="resetPasswordForm.confirmPassword"
                type="password"
                placeholder="请确认新密码"
                prefix-icon="el-icon-lock"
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
</template>

<script setup>
import { ref, reactive } from 'vue'
import { ElMessage } from 'element-plus'
import request from '@/utils/request.js'

const resetPasswordFormRef = ref(null)
const loading = ref(false)
const codeButtonDisabled = ref(false)
const codeButtonText = ref('获取验证码')
const countdown = ref(60)

const resetPasswordForm = reactive({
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
        if (value !== resetPasswordForm.newPassword) {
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
  if (!resetPasswordForm.email) {
    ElMessage.error('请先输入邮箱')
    return
  }

  try {
    const response = await request.post('/email/sendCode', {
      email: resetPasswordForm.email,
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
      } else {
        ElMessage.error(response.data.message)
      }
  } catch (error) {
    ElMessage.error('发送验证码失败，请稍后重试')
  }
}

const handleResetPassword = async () => {
  if (!resetPasswordFormRef.value) return

  await resetPasswordFormRef.value.validate(async (valid) => {
    if (valid) {
      loading.value = true
      try {
        const response = await request.post('/email/resetPassword', resetPasswordForm)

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

.reset-password-button {
  width: 100%;
  margin-top: 20px;
}
</style>