<script setup>
import { ElMessage } from 'element-plus'
import { User, Lock, Phone, Message } from '@element-plus/icons-vue'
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
    { len: 5, message: '验证码必须为 5 个字符', trigger: ['blur', 'change'] }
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
  try {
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
  } catch (error) {
    ElMessage.error('获取验证码失败，请稍后重试')
  }
}

// 刷新验证码
const refreshCaptcha = () => {
  getCaptcha()
}

// 密码登录
const handlePasswordLogin = async () => {
  console.log('验证前表单数据:', passwordFormData.value)
  console.log('验证码值:', passwordFormData.value.captcha)
  console.log('验证码长度:', passwordFormData.value.captcha?.length)
  try {
    // 验证整个表单
    await passwordFormRef.value.validate()
    
    // 额外检查captchaKey
    if (!passwordFormData.value.captchaKey) {
      ElMessage.error('验证码已过期，请刷新验证码重新输入')
      refreshCaptcha()
      return
    }
    
    // 验证通过，继续登录
    loading.value = true
    const response = await passwordLogin(passwordFormData.value)
    
    // 正确解析响应数据
    // response 是 axios 的响应对象，实际数据在 response.data 中
    const result = response.data
    
    // 检查后端返回的 code
    if (result.code === 0) {
      // 登录成功
      tokenStore.setToken(result.data)  // result.data 就是 token 字符串
      ElMessage.success(result.msg || "登录成功")
      router.push('/home')
      // 清空表单
      passwordFormData.value = { username: '', password: '', captcha: '', captchaKey: '' }
    } else {
      // 登录失败，显示后端返回的错误信息
      ElMessage.error(result.msg || '登录失败')
      // 登录失败后刷新验证码
      refreshCaptcha()
    }
  } catch (error) {
    // 判断是表单验证错误还是登录错误
    if (error.message && error.message.includes('validate')) {
      // 这是表单验证错误，ElMessage 已经自动显示，不需要额外提示
      console.log('表单验证失败:', error)
    } else if (error.response) {
      // HTTP 错误（如 500 等）
      ElMessage.error(error.response?.data?.msg || '服务器错误，请稍后重试')
    } else {
      // 网络错误或其他错误
      ElMessage.error(error.message || '登录失败，请稍后重试')
    }
    // 登录失败后刷新验证码
    refreshCaptcha()
  } finally {
    loading.value = false
  }
}

// 发送手机验证码
const sendCode = async () => {
  try {
    // 验证手机号
    await phoneFormRef.value.validateField('phone')
    // 显示滑动验证码
    slideVerifyVisible.value = true
  } catch (error) {
    console.error('验证手机号失败:', error)
  }
}

// 滑动验证成功回调
const onSlideSuccess = async () => {
  try {
    codeSending.value = true
    await sendSmsCode({ phone: phoneFormData.value.phone })
    ElMessage.success("验证码已发送")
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
    console.error('发送验证码失败:', error)
    ElMessage.error(error.response?.data?.message || '发送验证码失败，请稍后重试')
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
    
    if (result.code === 0) {
      tokenStore.setToken(result.data)  // result.data 就是 token
      ElMessage.success(result.msg || "登录成功")
      router.push('/home')
      // 清空表单
      phoneFormData.value = { phone: '', code: '' }
    } else {
      ElMessage.error(result.msg || '登录失败')
    }
  } catch (error) {
    console.error('登录失败:', error)
    ElMessage.error(error.response?.data?.msg || '登录失败，请检查手机号和验证码')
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
          <h1 class="title">房价预测系统</h1>
          
          <!-- 登录方式切换 -->
          <div class="login-tabs">
            <div 
              class="tab-item" 
              :class="{ active: loginType === 'password' }"
              @click="loginType = 'password'"
            >
              密码登录
            </div>
            <div 
              class="tab-item" 
              :class="{ active: loginType === 'phone' }"
              @click="loginType = 'phone'"
            >
              手机号登录
            </div>
          </div>
          
          <!-- 密码登录表单 -->
          <div v-if="loginType === 'password'" class="form-container">
            <el-form 
              ref="passwordFormRef" 
              :rules="passwordRules" 
              :model="passwordFormData"
              @submit.prevent
            >
              <el-form-item prop="username">
                <el-input
                  v-model="passwordFormData.username"
                  placeholder="请输入用户名"
                  :prefix-icon="User"
                  clearable
                  size="large"
                />
              </el-form-item>
              
              <el-form-item prop="password">
                <el-input 
                  v-model="passwordFormData.password"
                  type="password"
                  placeholder="请输入密码"
                  :prefix-icon="Lock"
                  show-password
                  clearable
                  size="large"
                />
              </el-form-item>
              
              <el-form-item prop="captcha" class="captcha-item">
                <div class="captcha-container">
                  <el-input
                    v-model="passwordFormData.captcha"
                    placeholder="请输入验证码"
                    clearable
                    size="large"
                    class="captcha-input"
                  />
                  <div class="captcha-image" @click="refreshCaptcha">
                    <img v-if="captchaUrl" :src="captchaUrl" alt="验证码" />
                    <span v-else>获取验证码</span>
                  </div>
                </div>
              </el-form-item>
              
              <el-form-item>
                <el-button 
                  type="primary" 
                  @click="handlePasswordLogin" 
                  :loading="loading"
                  size="large"
                  class="login-button"
                >
                  登录
                </el-button>
              </el-form-item>
            </el-form>
          </div>
          
          <!-- 手机号登录表单 -->
          <div v-if="loginType === 'phone'" class="form-container">
            <el-form 
              ref="phoneFormRef" 
              :rules="phoneRules" 
              :model="phoneFormData"
              @submit.prevent
            >
              <el-form-item prop="phone">
                <el-input
                  v-model="phoneFormData.phone"
                  placeholder="请输入手机号"
                  :prefix-icon="Phone"
                  clearable
                  size="large"
                />
              </el-form-item>
              
              <el-form-item prop="code" class="code-item">
                <div class="code-container">
                  <el-input
                    v-model="phoneFormData.code"
                    placeholder="请输入验证码"
                    :prefix-icon="Message"
                    clearable
                    size="large"
                    class="code-input"
                  />
                  <el-button
                    :disabled="countdown > 0 || codeSending"
                    @click="sendCode"
                    class="code-button"
                    size="large"
                  >
                    {{ countdown > 0 ? `${countdown}s后重试` : '获取验证码' }}
                  </el-button>
                </div>
              </el-form-item>
              
              <el-form-item>
                <el-button 
                  type="primary" 
                  @click="handlePhoneLogin" 
                  :loading="loading"
                  size="large"
                  class="login-button"
                >
                  登录
                </el-button>
              </el-form-item>
            </el-form>
          </div>
          
          <!-- 注册链接 -->
          <div class="register-link">
            <span>还没有账号？</span>
            <router-link to="/register" class="link">立即注册</router-link>
          </div>
        </el-form>
      </div>
    </div>
  </div>
  
  <!-- 滑动验证码对话框 -->
  <el-dialog
    v-model="slideVerifyVisible"
    title="滑动验证"
    width="400px"
    :close-on-click-modal="false"
    :close-on-press-escape="false"
  >
    <div style="display: flex; justify-content: center;">
      <Vue3SlideVerify
        ref="slideVerifyRef"
        @success="onSlideSuccess"
        @fail="onSlideFail"
        @refresh="onSlideRefresh"
      />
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
  background: rgba(255, 255, 255, 0.9);
  border-radius: 15px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
  padding: 40px;
  border: 1px solid rgba(255, 255, 255, 0.3);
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
  font-family: "楷体", "KaiTi", "STKaiti", serif;
  text-align: center;
  margin-bottom: 30px;
  color: #333;
  font-size: 32px;
  font-weight: bold;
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
      color: #409EFF;
      border-bottom-color: #409EFF;
      font-weight: 600;
    }
    
    &:hover:not(.active) {
      color: #409EFF;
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
      border-color: #409EFF;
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
  height: 48px;
  font-size: 16px;
  font-weight: 600;
  border-radius: 8px;
}

// 注册链接
.register-link {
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


