<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Lock, Phone, Message, Delete } from '@element-plus/icons-vue'
import { getUserInfo, deleteByPassword, deleteByPhone } from '@/api/user/user.js'
import { getLineCaptchaStream } from '@/api/auth/passwordLogin.js'
import { sendSmsCode } from '@/api/auth/sms.js'
import { useUserInfoStore } from '@/stores/userinfo.js'
import { useTokenStore } from '@/stores/token.js'

const router = useRouter()
const userInfoStore = useUserInfoStore()
const tokenStore = useTokenStore()

const loading = ref(false)
const activeTab = ref('password')

// 用户信息
const currentUser = ref({
  username: '',
  phone: ''
})

// 密码注销表单
const passwordForm = ref({
  password: '',
  captcha: '',
  captchaKey: ''
})

// 手机注销表单
const phoneForm = ref({
  phone: '',
  captcha: ''
})

const passwordRules = ref({
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 8, max: 20, message: '密码长度为8-20个字符', trigger: 'blur' }
  ],
  captcha: [
    { required: true, message: '请输入验证码', trigger: ['blur', 'change'] },
    { len: 4, message: '验证码必须为 4 个字符', trigger: ['blur', 'change'] }
  ]
})

const phoneRules = ref({
  captcha: [
    { required: true, message: '请输入验证码', trigger: 'blur' },
    { min: 6, max: 6, message: '验证码长度为6个字符' }
  ]
})

const passwordFormRef = ref(null)
const phoneFormRef = ref(null)

// 图形验证码
const captchaUrl = ref('')

// 手机验证码倒计时
const codeSending = ref(false)
const countdown = ref(0)
const timer = ref(null)

// 获取图形验证码
const getCaptcha = async () => {
  try {
    const response = await getLineCaptchaStream()
    if (response.data) {
      captchaUrl.value = URL.createObjectURL(response.data)
      const headers = response.headers
      const captchaKey = headers['captcha-key'] ||
        headers['x-captcha-key'] ||
        headers['Captcha-Key'] ||
        headers['captchaKey'] ||
        headers['CaptchaKey'] ||
        ''
      passwordForm.value.captchaKey = captchaKey
    }
  } catch (e) {
    console.error('获取验证码失败', e)
  }
}

const refreshCaptcha = () => {
  getCaptcha()
}

// 发送手机短信验证码
const sendPhoneCode = async () => {
  if (!phoneForm.value.phone) {
    ElMessage.warning('未绑定手机号，无法通过手机注销')
    return
  }
  try {
    codeSending.value = true
    await sendSmsCode({ phone: phoneForm.value.phone })
    ElMessage.success('验证码发送成功')
    countdown.value = 60
    timer.value = setInterval(() => {
      countdown.value--
      if (countdown.value <= 0) {
        clearInterval(timer.value)
        timer.value = null
      }
    }, 1000)
  } catch (error) {
    let errorMessage = '发送验证码失败，请稍后重试'
    if (error.msg) {
      errorMessage = error.msg
    } else if (error.response?.data?.msg) {
      errorMessage = error.response.data.msg
    }
    ElMessage.error(errorMessage)
  } finally {
    codeSending.value = false
  }
}

// 注销后清理并跳转注册页
const afterDelete = () => {
  userInfoStore.removeUserInfo()
  tokenStore.removeToken()
  localStorage.removeItem('userInfo')
  localStorage.removeItem('token')
  ElMessage.success('账号注销成功')
  router.replace('/register')
}

// 密码注销提交
const handlePasswordDelete = async () => {
  try {
    await passwordFormRef.value.validate()
    await ElMessageBox.confirm(
      '注销账号后所有数据将不可恢复，您确定要注销吗？',
      '高危操作提醒',
      {
        confirmButtonText: '确认注销',
        cancelButtonText: '取消',
        type: 'error',
        confirmButtonClass: 'el-button--danger'
      }
    )
    loading.value = true
    await deleteByPassword({
      password: passwordForm.value.password,
      captcha: passwordForm.value.captcha,
      captchaKey: passwordForm.value.captchaKey
    })
    afterDelete()
  } catch (error) {
    if (error === 'cancel' || error === 'close') {
      return
    }
    refreshCaptcha()
    passwordForm.value.captcha = ''
  } finally {
    loading.value = false
  }
}

// 手机号注销提交
const handlePhoneDelete = async () => {
  try {
    await phoneFormRef.value.validate()
    await ElMessageBox.confirm(
      '注销账号后所有数据将不可恢复，您确定要注销吗？',
      '高危操作提醒',
      {
        confirmButtonText: '确认注销',
        cancelButtonText: '取消',
        type: 'error',
        confirmButtonClass: 'el-button--danger'
      }
    )
    loading.value = true
    await deleteByPhone({
      phone: phoneForm.value.phone,
      captcha: phoneForm.value.captcha
    })
    afterDelete()
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') {
      phoneForm.value.captcha = ''
    }
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  getCaptcha()
  const res = await getUserInfo()
  currentUser.value = res.data.data
  phoneForm.value.phone = res.data.data.phone || ''
})

onUnmounted(() => {
  if (timer.value) {
    clearInterval(timer.value)
  }
})
</script>

<template>
  <el-card class="delete-card">
    <template #header>
      <div class="card-header">
        <el-icon class="header-icon"><Delete /></el-icon>
        <span>账号注销</span>
      </div>
    </template>

    <el-alert title="账号注销为高危操作，注销后您的所有个人数据、文章、评论等将被永久删除，无法恢复，请谨慎操作！"
      type="error" :closable="false" show-icon style="margin-bottom: 25px;" />

    <div class="delete-container">
      <el-tabs v-model="activeTab" class="delete-tabs">
        <!-- 密码注销 -->
        <el-tab-pane label="密码注销" name="password">
          <el-form ref="passwordFormRef" :model="passwordForm" :rules="passwordRules" label-width="100px"
            class="delete-form">
            <el-form-item label="用户名">
              <el-input :value="currentUser.username" disabled />
            </el-form-item>

            <el-form-item label="密码" prop="password">
              <el-input v-model="passwordForm.password" type="password" placeholder="请输入登录密码" :prefix-icon="Lock"
                show-password clearable />
            </el-form-item>

            <el-form-item label="验证码" prop="captcha">
              <div class="captcha-container">
                <el-input v-model="passwordForm.captcha" placeholder="请输入验证码" clearable class="captcha-input" />
                <div class="captcha-image" @click="refreshCaptcha">
                  <img v-if="captchaUrl" :src="captchaUrl" alt="验证码" />
                  <span v-else>获取验证码</span>
                </div>
              </div>
            </el-form-item>

            <el-form-item class="delete-button-item">
              <el-button type="danger" @click="handlePasswordDelete" :loading="loading" size="large"
                class="delete-button">
                确认注销账号
              </el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>

        <!-- 手机注销 -->
        <el-tab-pane label="手机号注销" name="phone">
          <el-form ref="phoneFormRef" :model="phoneForm" :rules="phoneRules" label-width="100px" class="delete-form">
            <el-form-item label="手机号">
              <el-input v-model="phoneForm.phone" disabled :prefix-icon="Phone" />
              <div v-if="!phoneForm.phone" class="tip-text">您尚未绑定手机号，无法使用此方式注销</div>
            </el-form-item>

            <el-form-item label="验证码" prop="captcha">
              <div class="code-container">
                <el-input v-model="phoneForm.captcha" placeholder="请输入短信验证码" :prefix-icon="Message" clearable
                  class="code-input" />
                <el-button :disabled="countdown > 0 || codeSending || !phoneForm.phone" @click="sendPhoneCode"
                  class="code-button" size="large">
                  {{ countdown > 0 ? `${countdown}s后重试` : '获取验证码' }}
                </el-button>
              </div>
            </el-form-item>

            <el-form-item class="delete-button-item">
              <el-button type="danger" @click="handlePhoneDelete" :loading="loading" size="large"
                class="delete-button" :disabled="!phoneForm.phone">
                确认注销账号
              </el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>
      </el-tabs>
    </div>
  </el-card>
</template>

<style scoped>
.delete-card {
  margin: 20px;
  max-width: 650px;
}

.card-header {
  font-size: 18px;
  font-weight: bold;
}

.delete-container {
  padding: 20px;
}

.delete-tabs {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: stretch;
}

.delete-form {
  max-width: 480px;
  margin: 0 auto;
  padding-top: 10px;
  width: 100%;
}

.delete-form .delete-button-item {
  justify-content: center;
}

.delete-form :deep(.el-input__wrapper) {
  max-width: 400px;
  width: 100%;
}

.captcha-container {
  display: flex;
  width: 100%;
  max-width: 400px;
  gap: 10px;
  align-items: center;
}

.captcha-input {
  flex: 1;
}

.captcha-input :deep(.el-input__wrapper) {
  max-width: none !important;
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
  flex-shrink: 0;
}

.captcha-image:hover {
  border-color: #f56c6c;
}

.captcha-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 4px;
}

.captcha-image span {
  font-size: 12px;
  color: #909399;
}

.code-container {
  display: flex;
  width: 100%;
  max-width: 400px;
  gap: 10px;
  align-items: center;
}

.code-input {
  flex: 1;
}

.code-input :deep(.el-input__wrapper) {
  max-width: none !important;
}

.code-button {
  width: 120px;
  white-space: nowrap;
  flex-shrink: 0;
}

.delete-button {
  width: 100%;
  max-width: 400px;
  height: 44px;
  font-size: 16px;
  font-weight: 600;
  border-radius: 8px;
}

.tip-text {
  color: #f56c6c;
  font-size: 12px;
  margin-top: 5px;
}

.delete-tabs :deep(.el-tabs__item) {
  font-size: 15px;
}

.delete-tabs :deep(.el-tabs__nav-wrap) {
  justify-content: center;
}

.delete-tabs :deep(.el-tabs__nav-scroll) {
  display: flex;
  justify-content: center;
}
</style>
