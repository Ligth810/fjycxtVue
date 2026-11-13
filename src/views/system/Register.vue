<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { User, Lock, Refresh, EditPen, TrendCharts, Check } from '@element-plus/icons-vue'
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

// 密码强度（仅用于前端视觉提示，不影响提交校验）
const passwordStrength = computed(() => {
  const pwd = registerFormData.value.password || ''
  if (!pwd) return 0
  let score = 0
  if (pwd.length >= 8) score++
  if (/[A-Za-z]/.test(pwd) && /\d/.test(pwd)) score++
  if (/[@$!%*?&]/.test(pwd)) score++
  if (pwd.length >= 12) score++
  return Math.min(score, 4)
})

const strengthMeta = computed(() => {
  const map = [
    { label: '', color: '' },
    { label: '弱', color: '#f56c6c' },
    { label: '一般', color: '#e6a23c' },
    { label: '较强', color: '#0d9488' },
    { label: '很强', color: '#0f9d58' }
  ]
  return map[passwordStrength.value]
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
    const result = await register(submitData)
    ElMessage.success(result.data.msg)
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
  <div class="register-page">
    <!-- 背景遮罩与装饰 -->
    <div class="bg-mask"></div>
    <div class="bg-glow bg-glow-1"></div>
    <div class="bg-glow bg-glow-2"></div>

    <div class="register-shell">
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
          <h2>加入我们<br />洞察每一次房价动向</h2>
          <p>注册后即可使用智能预测、历史走势、区域对比等全部功能</p>
        </div>

        <!-- 城市房价柱状装饰 -->
        <div class="skyline">
          <div class="building b1"><i></i><i></i><i></i></div>
          <div class="building b2"><i></i><i></i><i></i><i></i></div>
          <div class="building b3"><i></i><i></i><i></i></div>
          <div class="building b4"><i></i><i></i><i></i><i></i></div>
          <div class="building b5"><i></i><i></i><i></i></div>
        </div>

        <ul class="benefit-list">
          <li><span class="benefit-icon"><el-icon><Check /></el-icon></span>免费注册，解锁全部预测功能</li>
          <li><span class="benefit-icon"><el-icon><Check /></el-icon></span>账号加密存储，保障信息安全</li>
          <li><span class="benefit-icon"><el-icon><Check /></el-icon></span>随时回看历史预测与房价走势</li>
        </ul>
      </aside>

      <!-- 右侧注册表单区 -->
      <main class="form-panel">
        <el-form class="register-form">
          <!-- 小屏品牌标识（大屏由左侧展示） -->
          <div class="brand-mobile">
            <div class="brand-badge">
              <el-icon><TrendCharts /></el-icon>
            </div>
          </div>

          <h1 class="form-title">创建账号</h1>
          <p class="form-subtitle">填写信息，即刻开启房价智能预测之旅</p>

          <!-- 注册表单 -->
          <div class="form-container">
            <el-form ref="registerFormRef" :rules="registerRules" :model="registerFormData" @submit.prevent>
              <el-form-item prop="username">
                <el-input v-model="registerFormData.username" placeholder="请输入用户名（1-10个字符）" :prefix-icon="User"
                  clearable size="large" />
              </el-form-item>

              <el-form-item prop="password">
                <div class="password-wrap">
                  <el-input v-model="registerFormData.password" type="password" placeholder="8-20位，含字母、数字和特殊字符"
                    :prefix-icon="Lock" show-password clearable size="large" />
                  <!-- 密码强度指示条 -->
                  <div v-if="registerFormData.password" class="strength-row">
                    <div class="strength-bars">
                      <span v-for="i in 4" :key="i" class="strength-seg"
                        :class="{ on: i <= passwordStrength }"
                        :style="i <= passwordStrength ? { backgroundColor: strengthMeta.color } : {}"></span>
                    </div>
                    <span class="strength-label" :style="{ color: strengthMeta.color }">{{ strengthMeta.label }}</span>
                  </div>
                </div>
              </el-form-item>

              <el-form-item prop="confirmPassword">
                <el-input v-model="registerFormData.confirmPassword" type="password" placeholder="请再次输入密码"
                  :prefix-icon="Lock" show-password clearable size="large" />
              </el-form-item>

              <el-form-item>
                <div class="button-container">
                  <el-button @click="resetForm" :icon="Refresh" size="large" class="reset-button">
                    重置
                  </el-button>
                  <el-button type="primary" @click="submitForm" :loading="loading" :icon="EditPen" size="large"
                    class="submit-button">
                    注 册
                  </el-button>
                </div>
              </el-form-item>
            </el-form>
          </div>

          <!-- 登录链接 -->
          <div class="login-link">
            <span>已有账号？</span>
            <router-link to="/login" class="link">返回登录</router-link>
          </div>
        </el-form>
      </main>
    </div>

    <div class="page-footer">房价预测系统 ©2026 Created by HJL</div>
  </div>
</template>

<style scoped lang="scss">
// ========== 页面背景 ==========
.register-page {
  position: fixed;
  inset: 0;
  background: url('@/assets/Register.jpg') no-repeat center center;
  background-size: cover;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

// 青绿色渐变遮罩，与登录页蓝色区分
.bg-mask {
  position: absolute;
  inset: 0;
  background: linear-gradient(125deg, rgba(8, 58, 54, 0.74) 0%, rgba(13, 110, 100, 0.58) 55%, rgba(20, 184, 166, 0.42) 100%);
}

.bg-glow {
  position: absolute;
  border-radius: 50%;
  filter: blur(70px);
  opacity: 0.32;
  pointer-events: none;
}

.bg-glow-1 {
  width: 360px;
  height: 360px;
  background: #2dd4bf;
  top: -110px;
  right: -70px;
  animation: glowFloat 12s ease-in-out infinite;
}

.bg-glow-2 {
  width: 300px;
  height: 300px;
  background: #5eead4;
  bottom: -120px;
  left: -70px;
  animation: glowFloat 14s ease-in-out infinite reverse;
}

@keyframes glowFloat {
  0%, 100% { transform: translate(0, 0); }
  50% { transform: translate(-28px, 22px); }
}

// ========== 分栏主卡片 ==========
.register-shell {
  position: relative;
  z-index: 2;
  display: flex;
  width: 880px;
  max-width: 94vw;
  height: 580px;
  max-height: 92vh;
  border-radius: 24px;
  overflow: hidden;
  background: #fff;
  box-shadow: 0 30px 80px rgba(4, 38, 35, 0.42), 0 6px 20px rgba(4, 38, 35, 0.16);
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

// ========== 左侧表单区 ==========
.form-panel {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 48px;
  background: #fff;
}

.register-form {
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
    width: 52px;
    height: 52px;
    border-radius: 15px;
    background: linear-gradient(135deg, #2dd4bf 0%, #0d9488 100%);
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 27px;
    box-shadow: 0 8px 20px rgba(13, 148, 136, 0.38);
  }
}

.form-title {
  margin: 0 0 8px;
  font-size: 25px;
  font-weight: 700;
  color: #11302c;
  letter-spacing: 2px;
}

.form-subtitle {
  margin: 0 0 24px;
  font-size: 13px;
  color: #93a0b5;
}

// ========== 输入框（青绿聚焦色） ==========
.register-form :deep(.el-input__wrapper) {
  border-radius: 10px;
  background: #f4f8f7;
  box-shadow: none !important;
  border: 1.5px solid transparent;
  padding: 1px 13px;
  transition: all 0.2s ease;
}

.register-form :deep(.el-input__wrapper:hover) {
  background: #ecf4f3;
}

.register-form :deep(.el-input__wrapper.is-focus) {
  background: #fff;
  border-color: #14b8a6;
  box-shadow: 0 0 0 3px rgba(20, 184, 166, 0.14) !important;
}

.register-form :deep(.el-input__prefix-inner) {
  color: #8fa8a4;
  margin-right: 3px;
}

.register-form :deep(.el-input__inner) {
  color: #24403c;
}

.register-form :deep(.el-input__inner::placeholder) {
  color: #a4b8b4;
}

// ========== 密码强度 ==========
.password-wrap {
  width: 100%;
}

.strength-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 7px;
  padding: 0 2px;
}

.strength-bars {
  display: flex;
  gap: 5px;
  flex: 1;
}

.strength-seg {
  flex: 1;
  height: 4px;
  border-radius: 3px;
  background: #e2e8f0;
  transition: background-color 0.25s ease;
}

.strength-label {
  flex-shrink: 0;
  font-size: 12px;
  font-weight: 600;
  width: 30px;
  text-align: right;
}

// ========== 按钮 ==========
.button-container {
  display: flex;
  width: 100%;
  gap: 12px;

  .reset-button,
  .submit-button {
    flex: 1;
    height: 45px;
    font-size: 15px;
    font-weight: 600;
    border-radius: 10px;
    margin: 0;
  }

  .reset-button {
    color: #0d9488;
    background: #fff;
    border: 1.5px solid #9ddbd3;
    transition: all 0.2s ease;

    &:hover {
      background: #f0faf8;
      border-color: #14b8a6;
      color: #0f766e;
    }
  }

  .submit-button {
    border: none;
    letter-spacing: 4px;
    background: linear-gradient(135deg, #2dd4bf 0%, #0d9488 100%);
    box-shadow: 0 8px 20px rgba(13, 148, 136, 0.32);
    transition: transform 0.15s ease, box-shadow 0.2s ease, filter 0.2s ease;

    &:hover {
      filter: brightness(1.05);
      transform: translateY(-1px);
      box-shadow: 0 12px 26px rgba(13, 148, 136, 0.4);
    }

    &:active {
      transform: translateY(0);
    }
  }
}

// ========== 登录链接 ==========
.login-link {
  text-align: center;
  font-size: 13px;
  color: #93a0b5;

  .link {
    color: #0d9488;
    text-decoration: none;
    margin-left: 5px;
    font-weight: 600;
    transition: color 0.2s;

    &:hover {
      color: #14b8a6;
    }
  }
}

// ========== 右侧视觉区 ==========
.visual-panel {
  position: relative;
  width: 46%;
  flex-shrink: 0;
  padding: 42px 40px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  color: #fff;
  overflow: hidden;
  background: linear-gradient(160deg, #0b3b36 0%, #0f766e 48%, #14b8a6 100%);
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
  bottom: -140px;
  right: -90px;
}

.visual-decorate-2 {
  width: 180px;
  height: 180px;
  top: -80px;
  left: -70px;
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

  h2 {
    margin: 0 0 14px;
    font-size: 27px;
    font-weight: 700;
    line-height: 1.45;
    letter-spacing: 1px;
  }

  p {
    margin: 0;
    font-size: 13.5px;
    line-height: 1.85;
    color: rgba(255, 255, 255, 0.78);
  }
}

// 城市楼房装饰
.skyline {
  position: relative;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 8px;
  height: 110px;
  padding: 0 4px;
}

.building {
  flex: 1;
  max-width: 42px;
  border-radius: 7px 7px 0 0;
  background: rgba(255, 255, 255, 0.14);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-bottom: none;
  display: flex;
  flex-wrap: wrap;
  align-content: flex-start;
  gap: 5px;
  padding: 8px 7px;
  transform-origin: bottom center;
  animation: buildingUp 0.7s cubic-bezier(0.22, 1, 0.36, 1) both;

  i {
    display: block;
    width: 6px;
    height: 6px;
    border-radius: 1.5px;
    background: rgba(255, 255, 255, 0.55);
  }

  &.b1 { height: 52%; animation-delay: 0.35s; }
  &.b2 { height: 78%; animation-delay: 0.5s; }
  &.b3 { height: 60%; animation-delay: 0.65s; }
  &.b4 { height: 100%; animation-delay: 0.8s; }
  &.b5 { height: 68%; animation-delay: 0.95s; }
}

@keyframes buildingUp {
  from {
    opacity: 0;
    transform: scaleY(0);
  }
  to {
    opacity: 1;
    transform: scaleY(1);
  }
}

// 权益列表
.benefit-list {
  position: relative;
  list-style: none;
  margin: 0;
  padding: 0;

  li {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 13.5px;
    color: rgba(255, 255, 255, 0.9);
    margin-bottom: 13px;
    opacity: 0;
    animation: benefitIn 0.5s ease forwards;

    &:nth-child(1) { animation-delay: 1.05s; }
    &:nth-child(2) { animation-delay: 1.2s; }
    &:nth-child(3) { animation-delay: 1.35s; margin-bottom: 0; }
  }
}

@keyframes benefitIn {
  from { opacity: 0; transform: translateX(10px); }
  to { opacity: 1; transform: translateX(0); }
}

.benefit-icon {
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
  .register-shell {
    width: min(440px, 92vw);
    height: auto;
    max-height: none;
  }

  .visual-panel {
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
  .form-subtitle,
  .login-link {
    text-align: center;
  }
}

@media (max-width: 480px) {
  .form-panel {
    padding: 30px 24px;
  }

  .button-container {
    gap: 10px;
  }
}
</style>
