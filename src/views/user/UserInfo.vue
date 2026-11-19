<script setup>
import { ref, onMounted } from 'vue'
import { User, WarningFilled, Key, Message, Iphone, InfoFilled } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox, ElLoading } from 'element-plus'
import { getUserInfo, updateInfo, updateAvatar } from '@/api/user/user.js'
import { uploadFile } from '@/api/user/upload.js'
import { sendVerificationCode, changeEmail, deleteEmail } from '@/api/user/email.js'
import { sendSmsCode } from '@/api/auth/sms.js'
import { bindPhone, unbindPhone } from '@/api/user/phone.js'
import { useUserInfoStore } from '@/stores/userinfo.js'

const userInfoStore = useUserInfoStore()

const userInfo = ref({
  id: '',
  username: '',
  name: '',
  sex: '',
  phone: '',
  address: '',
  email: '',
  userTypeDm: '',
  userTypeName: '',
  userPic: '',
  birthday: '',
  presentation: ''
})

const isEditing = ref(false)
const originalUserInfo = ref({})
const emailDialogVisible = ref(false)
const phoneDialogVisible = ref(false)
const emailUnbindDialogVisible = ref(false)
const phoneUnbindDialogVisible = ref(false)

// 头像相关
const avatarUrl = ref('')
const uploadedAvatarUrl = ref('')
const isUploaded = ref(false)

const emailForm = ref({
  email: '',
  code: ''
})

const phoneForm = ref({
  phone: '',
  code: ''
})

const unbindCodeForm = ref({
  code: ''
})

const emailCountdown = ref(0)
const phoneCountdown = ref(0)
const emailUnbindCountdown = ref(0)
const phoneUnbindCountdown = ref(0)

const DEFAULT_AVATAR = 'https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png'

const fetchUserInfo = async () => {
  const res = await getUserInfo()
  // 检查响应结构
  userInfo.value = res.data.data
  // 头像预览
  avatarUrl.value = userInfo.value.userPic || DEFAULT_AVATAR
  // 保存原始信息用于取消编辑
  originalUserInfo.value = JSON.parse(JSON.stringify(userInfo.value))
}

const handleEdit = () => {
  isEditing.value = true
}

const handleSave = async () => {
  // 准备要更新的字段
  const updateData = {
    name: userInfo.value.name,
    sex: userInfo.value.sex,
    address: userInfo.value.address,
    birthday: userInfo.value.birthday,
    presentation: userInfo.value.presentation
  }
  // 调用更新接口
  const response = await updateInfo(updateData)
  ElMessage.success(response.data.msg)
  isEditing.value = false
  // 保存更新后的原始信息
  originalUserInfo.value = JSON.parse(JSON.stringify(userInfo.value))
  // 同步更新 pinia，使右上角昵称实时刷新
  userInfoStore.setUserInfo({
    ...userInfoStore.info,
    name: userInfo.value.name
  })
}

const handleCancel = () => {
  // 恢复原始信息
  userInfo.value = JSON.parse(JSON.stringify(originalUserInfo.value))
  isEditing.value = false
}

// 头像上传
const handleAvatarUpload = async (event) => {
  const file = event.target.files[0]
  if (!file) {
    ElMessage.warning('请选择文件')
    return
  }
  const loading = ElLoading.service({
    lock: true,
    text: '上传中...',
    background: 'rgba(0, 0, 0, 0.7)'
  })

  try {
    const formData = new FormData()
    formData.append('file', file)
    const uploadRes = await uploadFile(formData)
    uploadedAvatarUrl.value = uploadRes.data.msg
    avatarUrl.value = uploadedAvatarUrl.value
    isUploaded.value = true
    ElMessage.success('头像上传成功，请点击保存头像')
  } finally {
    loading.close()
    event.target.value = ''
  }
}

// 保存头像
const handleSaveAvatar = async () => {
  if (!uploadedAvatarUrl.value) {
    ElMessage.warning('请先上传头像')
    return
  }
  const response = await updateAvatar(uploadedAvatarUrl.value)
  ElMessage.success(response.data.msg)
  isUploaded.value = false
  // 刷新用户信息
  await fetchUserInfo()
  // 更新 pinia
  userInfoStore.setUserInfo({
    ...userInfoStore.info,
    userPic: uploadedAvatarUrl.value
  })
}

const openEmailBindDialog = () => {
  emailForm.value = { email: '', code: '' }
  emailDialogVisible.value = true
}

const openPhoneBindDialog = () => {
  phoneForm.value = { phone: '', code: '' }
  phoneDialogVisible.value = true
}

const openEmailUnbindDialog = () => {
  unbindCodeForm.value = { code: '' }
  emailUnbindDialogVisible.value = true
}

const openPhoneUnbindDialog = () => {
  unbindCodeForm.value = { code: '' }
  phoneUnbindDialogVisible.value = true
}

const startCountdown = (type) => {
  let countdown
  let setCountdown
  if (type === 'email') {
    countdown = emailCountdown
    setCountdown = (val) => { emailCountdown.value = val }
  } else if (type === 'phone') {
    countdown = phoneCountdown
    setCountdown = (val) => { phoneCountdown.value = val }
  } else if (type === 'emailUnbind') {
    countdown = emailUnbindCountdown
    setCountdown = (val) => { emailUnbindCountdown.value = val }
  } else if (type === 'phoneUnbind') {
    countdown = phoneUnbindCountdown
    setCountdown = (val) => { phoneUnbindCountdown.value = val }
  }

  setCountdown(60)
  const timer = setInterval(() => {
    if (countdown.value <= 1) {
      clearInterval(timer)
      setCountdown(0)
    } else {
      setCountdown(countdown.value - 1)
    }
  }, 1000)
}

const sendEmailCode = async () => {
  if (!emailForm.value.email) {
    ElMessage.warning('请输入邮箱')
    return
  }
  const response = await sendVerificationCode({ email: emailForm.value.email })
  ElMessage.success(response.data.msg)
  startCountdown('email')
}

const sendPhoneCode = async () => {
  if (!phoneForm.value.phone) {
    ElMessage.warning('请输入手机号')
    return
  }
  const response = await sendSmsCode({ phone: phoneForm.value.phone })
  ElMessage.success(response.data.msg)
  startCountdown('phone')
}

const sendEmailUnbindCode = async () => {

  const response = await sendVerificationCode({ email: userInfo.value.email })
  ElMessage.success(response.data.msg)
  startCountdown('emailUnbind')
}

const sendPhoneUnbindCode = async () => {
  const response = await sendSmsCode({ phone: userInfo.value.phone })
  ElMessage.success(response.data.msg)
  startCountdown('phoneUnbind')
}

const bindEmail = async () => {
  const response = await changeEmail(emailForm.value.email, emailForm.value.code)
  ElMessage.success(response.data.msg)
  emailDialogVisible.value = false
  fetchUserInfo()
}

const bindPhoneNum = async () => {
  if (!phoneForm.value.phone || !phoneForm.value.code) {
    ElMessage.warning('请填写完整信息')
    return
  }
  const response = await bindPhone(phoneForm.value)
  ElMessage.success(response.data.msg)
  phoneDialogVisible.value = false
  fetchUserInfo()
}

const confirmUnbindEmail = async () => {
  if (!unbindCodeForm.value.code) {
    ElMessage.warning('请输入验证码')
    return
  }
  await ElMessageBox.confirm('您确定要解绑邮箱吗？', '提示', {
    confirmButtonText: '确认',
    cancelButtonText: '取消',
    type: 'warning'
  })
  const response = await deleteEmail(userInfo.value.email, unbindCodeForm.value.code)
  ElMessage.success(response.data.msg)
  emailUnbindDialogVisible.value = false
  fetchUserInfo()
}

const confirmUnbindPhone = async () => {
  if (!unbindCodeForm.value.code) {
    ElMessage.warning('请输入验证码')
    return
  }
  await ElMessageBox.confirm('您确定要解绑手机号吗？', '提示', {
    confirmButtonText: '确认',
    cancelButtonText: '取消',
    type: 'warning'
  })
  const response = await unbindPhone({ phone: userInfo.value.phone, code: unbindCodeForm.value.code })
  ElMessage.success(response.data.msg)
  phoneUnbindDialogVisible.value = false
  fetchUserInfo()
}

onMounted(() => {
  fetchUserInfo()
})
</script>

<template>
  <el-card>
    <template #header>
      <div class="card-header">
        <div style="display: flex; align-items: center;">
          <el-icon class="header-icon"><User /></el-icon>
          <span>基本资料</span>
        </div>
        <div class="card-actions">
          <el-button v-if="!isEditing" type="primary" @click="handleEdit">修改</el-button>
          <el-button v-if="isEditing" type="success" @click="handleSave" style="margin-left: 10px">保存</el-button>
          <el-button v-if="isEditing" @click="handleCancel" style="margin-left: 10px">取消</el-button>
        </div>
      </div>
    </template>

    <div class="user-info-container">
      <el-form :model="userInfo" label-width="100px" class="info-form">
        <el-form-item label="用户名">
          <el-input v-model="userInfo.username" disabled />
        </el-form-item>

        <el-form-item label="用户昵称">
          <el-input v-model="userInfo.name" :disabled="!isEditing" />
        </el-form-item>

        <el-form-item label="性别">
          <el-select v-model="userInfo.sex" :disabled="!isEditing" placeholder="请选择性别" style="max-width: 400px;">
            <el-option label="男" :value="1" />
            <el-option label="女" :value="0" />
            <el-option label="保密" :value="2" />
          </el-select>
        </el-form-item>

        <el-form-item label="手机号">
          <div class="phone-container">
            <el-input v-model="userInfo.phone" disabled style="flex: 1" />
            <el-button v-if="!userInfo.phone" type="primary" @click="openPhoneBindDialog">绑定</el-button>
            <el-button v-else type="danger" @click="openPhoneUnbindDialog">解绑</el-button>
          </div>
        </el-form-item>

        <el-form-item label="地址">
          <el-input v-model="userInfo.address" :disabled="!isEditing" />
        </el-form-item>

        <el-form-item label="邮箱">
          <div class="email-container">
            <el-input v-model="userInfo.email" disabled style="flex: 1" />
            <el-button v-if="!userInfo.email" type="primary" @click="openEmailBindDialog">绑定</el-button>
            <el-button v-else type="danger" @click="openEmailUnbindDialog">解绑</el-button>
          </div>
        </el-form-item>

        <el-form-item label="用户类型">
          <el-input v-model="userInfo.userTypeName" disabled />
        </el-form-item>

        <el-form-item label="生日">
          <el-date-picker v-model="userInfo.birthday" :disabled="!isEditing" type="date" placeholder="选择日期"
            style="max-width: 400px; width: 100%" format="YYYY-MM-DD" />
        </el-form-item>

        <el-form-item label="个人介绍">
          <el-input v-model="userInfo.presentation" type="textarea" :rows="3" :disabled="!isEditing" />
        </el-form-item>
      </el-form>

      <div class="avatar-section">
        <div class="avatar-title">用户头像</div>
        <el-avatar :size="260" :src="avatarUrl" class="avatar-preview" />
        <div class="avatar-actions">
          <el-button type="primary" size="default" @click="$refs.avatarInput.click()">上传头像</el-button>
          <input ref="avatarInput" type="file" accept="image/*" style="display: none"
            @change="handleAvatarUpload" />
          <el-button type="success" size="default" @click="handleSaveAvatar" :disabled="!isUploaded"
            style="margin-left: 10px">保存头像</el-button>
        </div>
      </div>
    </div>
  </el-card>

  <el-dialog v-model="emailDialogVisible" width="420px" class="bind-dialog" :show-close="false">
    <div class="bind-body">
      <div class="bind-icon">
        <el-icon><Message /></el-icon>
      </div>
      <h3 class="bind-title">绑定邮箱</h3>
      <p class="bind-desc">绑定邮箱后可用于找回密码及接收系统通知</p>
      <div class="bind-notice">
        <el-icon class="notice-icon"><InfoFilled /></el-icon>
        <span>请填写您常用的邮箱地址，验证码将发送至该邮箱，请注意查收。</span>
      </div>
      <div class="bind-field">
        <el-input v-model="emailForm.email" placeholder="请输入邮箱地址" size="large" clearable>
          <template #prefix>
            <el-icon><Message /></el-icon>
          </template>
        </el-input>
      </div>
      <div class="bind-code-row">
        <el-input v-model="emailForm.code" placeholder="请输入验证码" size="large" clearable
          @keyup.enter="bindEmail">
          <template #prefix>
            <el-icon><Key /></el-icon>
          </template>
        </el-input>
        <el-button size="large" class="code-send-btn code-send-btn--blue"
          :disabled="emailCountdown > 0" @click="sendEmailCode">
          {{ emailCountdown > 0 ? `${emailCountdown}s 后重发` : '获取验证码' }}
        </el-button>
      </div>
    </div>
    <template #footer>
      <div class="bind-footer">
        <el-button size="large" class="cancel-btn" @click="emailDialogVisible = false">取消</el-button>
        <el-button size="large" class="bind-confirm-btn" @click="bindEmail">确认绑定</el-button>
      </div>
    </template>
  </el-dialog>

  <el-dialog v-model="phoneDialogVisible" width="420px" class="bind-dialog" :show-close="false">
    <div class="bind-body">
      <div class="bind-icon">
        <el-icon><Iphone /></el-icon>
      </div>
      <h3 class="bind-title">绑定手机号</h3>
      <p class="bind-desc">绑定手机号后可用于登录验证及接收重要通知</p>
      <div class="bind-notice">
        <el-icon class="notice-icon"><InfoFilled /></el-icon>
        <span>请填写您本人正在使用的手机号，验证码将通过短信发送至该手机。</span>
      </div>
      <div class="bind-field">
        <el-input v-model="phoneForm.phone" placeholder="请输入手机号" size="large" clearable maxlength="11">
          <template #prefix>
            <el-icon><Iphone /></el-icon>
          </template>
        </el-input>
      </div>
      <div class="bind-code-row">
        <el-input v-model="phoneForm.code" placeholder="请输入验证码" size="large" clearable
          @keyup.enter="bindPhoneNum">
          <template #prefix>
            <el-icon><Key /></el-icon>
          </template>
        </el-input>
        <el-button size="large" class="code-send-btn code-send-btn--blue"
          :disabled="phoneCountdown > 0" @click="sendPhoneCode">
          {{ phoneCountdown > 0 ? `${phoneCountdown}s 后重发` : '获取验证码' }}
        </el-button>
      </div>
    </div>
    <template #footer>
      <div class="bind-footer">
        <el-button size="large" class="cancel-btn" @click="phoneDialogVisible = false">取消</el-button>
        <el-button size="large" class="bind-confirm-btn" @click="bindPhoneNum">确认绑定</el-button>
      </div>
    </template>
  </el-dialog>

  <el-dialog v-model="emailUnbindDialogVisible" width="420px" class="unbind-dialog" :show-close="false">
    <div class="unbind-body">
      <div class="unbind-icon">
        <el-icon><WarningFilled /></el-icon>
      </div>
      <h3 class="unbind-title">解绑邮箱</h3>
      <p class="unbind-desc">
        您正在解绑邮箱：<span class="unbind-target">{{ userInfo.email }}</span>
      </p>
      <div class="unbind-notice">
        <el-icon class="notice-icon"><WarningFilled /></el-icon>
        <span>验证码将发送至当前邮箱。解绑后该邮箱将无法用于找回密码及接收系统通知，请谨慎操作。</span>
      </div>
      <div class="unbind-code-row">
        <el-input v-model="unbindCodeForm.code" placeholder="请输入验证码" size="large" clearable>
          <template #prefix>
            <el-icon><Key /></el-icon>
          </template>
        </el-input>
        <el-button size="large" class="code-send-btn" :disabled="emailUnbindCountdown > 0"
          @click="sendEmailUnbindCode">
          {{ emailUnbindCountdown > 0 ? `${emailUnbindCountdown}s 后重发` : '获取验证码' }}
        </el-button>
      </div>
    </div>
    <template #footer>
      <div class="unbind-footer">
        <el-button size="large" class="cancel-btn" @click="emailUnbindDialogVisible = false">取消</el-button>
        <el-button size="large" class="confirm-btn" @click="confirmUnbindEmail">确认解绑</el-button>
      </div>
    </template>
  </el-dialog>

  <el-dialog v-model="phoneUnbindDialogVisible" width="420px" class="unbind-dialog" :show-close="false">
    <div class="unbind-body">
      <div class="unbind-icon">
        <el-icon><WarningFilled /></el-icon>
      </div>
      <h3 class="unbind-title">解绑手机号</h3>
      <p class="unbind-desc">
        您正在解绑手机号：<span class="unbind-target">{{ userInfo.phone }}</span>
      </p>
      <div class="unbind-notice">
        <el-icon class="notice-icon"><WarningFilled /></el-icon>
        <span>验证码将通过短信发送至当前手机号。解绑后该手机号将无法用于登录验证及接收通知，请谨慎操作。</span>
      </div>
      <div class="unbind-code-row">
        <el-input v-model="unbindCodeForm.code" placeholder="请输入验证码" size="large" clearable>
          <template #prefix>
            <el-icon><Key /></el-icon>
          </template>
        </el-input>
        <el-button size="large" class="code-send-btn" :disabled="phoneUnbindCountdown > 0"
          @click="sendPhoneUnbindCode">
          {{ phoneUnbindCountdown > 0 ? `${phoneUnbindCountdown}s 后重发` : '获取验证码' }}
        </el-button>
      </div>
    </div>
    <template #footer>
      <div class="unbind-footer">
        <el-button size="large" class="cancel-btn" @click="phoneUnbindDialogVisible = false">取消</el-button>
        <el-button size="large" class="confirm-btn" @click="confirmUnbindPhone">确认解绑</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<style scoped>
.card-header {
  font-size: 18px;
  font-weight: bold;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-actions {
  display: flex;
  gap: 10px;
}

.user-info-container {
  display: flex;
  gap: 40px;
}

.avatar-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 30px 25px;
  min-width: 340px;
  border-left: 1px solid #ebeef5;
}

.avatar-title {
  font-size: 18px;
  color: #303133;
  margin-bottom: 30px;
}

.avatar-preview {
  margin-bottom: 50px;
  border: 3px solid #ebeef5;
}

.avatar-actions {
  display: flex;
  gap: 10px;
}

.info-form {
  flex: 1;
}

.info-form :deep(.el-input__wrapper),
.info-form :deep(.el-select__wrapper) {
  max-width: 400px;
  width: 100%;
}

.phone-container,
.email-container {
  display: flex;
  gap: 10px;
  align-items: center;
  width: 54.3%;
}

.phone-container :deep(.el-input__wrapper),
.email-container :deep(.el-input__wrapper) {
  flex: 1;
  max-width: 400px;
  width: 54.3%;
}

/* ========== 解绑弹窗美化 ========== */
.unbind-dialog :deep(.el-dialog__header) {
  display: none;
}

.unbind-dialog :deep(.el-dialog) {
  border-radius: 16px;
  overflow: hidden;
}

.unbind-dialog :deep(.el-dialog__body) {
  padding: 30px 30px 10px;
}

.unbind-dialog :deep(.el-dialog__footer) {
  padding: 8px 30px 26px;
}

.unbind-body {
  text-align: center;
}

.unbind-icon {
  width: 64px;
  height: 64px;
  margin: 0 auto 16px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 32px;
  color: #fff;
  background: linear-gradient(135deg, #ff9a9e 0%, #f56c6c 100%);
  box-shadow: 0 10px 22px rgba(245, 108, 108, 0.38);
  animation: unbindPop 0.35s cubic-bezier(0.22, 1, 0.36, 1) both;
}

@keyframes unbindPop {
  from {
    opacity: 0;
    transform: scale(0.6);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

.unbind-title {
  margin: 0 0 8px;
  font-size: 19px;
  font-weight: 700;
  color: #1f2937;
  letter-spacing: 1px;
}

.unbind-desc {
  margin: 0 0 18px;
  font-size: 13.5px;
  color: #8a94a6;
}

.unbind-target {
  color: #f56c6c;
  font-weight: 600;
  word-break: break-all;
}

.unbind-notice {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  text-align: left;
  padding: 11px 13px;
  margin-bottom: 20px;
  background: linear-gradient(90deg, #fef0f0 0%, #fff7f7 100%);
  border: 1px solid #fde2e2;
  border-radius: 10px;
  font-size: 12.5px;
  line-height: 1.65;
  color: #b85c5c;

  .notice-icon {
    flex-shrink: 0;
    margin-top: 2px;
    font-size: 15px;
    color: #f56c6c;
  }
}

.unbind-code-row {
  display: flex;
  gap: 10px;

  :deep(.el-input__wrapper) {
    border-radius: 10px;
    box-shadow: 0 0 0 1px #e4e7ed inset;
    transition: box-shadow 0.2s;
  }

  :deep(.el-input__wrapper.is-focus) {
    box-shadow: 0 0 0 1px #f56c6c inset, 0 0 0 3px rgba(245, 108, 108, 0.12);
  }

  :deep(.el-input__prefix-inner) {
    color: #f56c6c;
    margin-right: 3px;
  }
}

.code-send-btn {
  flex-shrink: 0;
  width: 124px;
  border-radius: 10px;
  color: #f56c6c;
  border-color: #fbc4c4;
  font-weight: 500;
  transition: all 0.2s;

  &:hover:not(:disabled) {
    color: #fff;
    background: #f56c6c;
    border-color: #f56c6c;
  }

  &:disabled {
    color: #c0c4cc;
    background: #f5f7fa;
    border-color: #e4e7ed;
  }
}

.unbind-footer {
  display: flex;
  gap: 12px;

  .el-button {
    flex: 1;
    margin: 0;
    border-radius: 10px;
    font-weight: 600;
  }
}

.cancel-btn {
  background: #fff;
  border-color: #dcdfe6;
  color: #606266;

  &:hover {
    border-color: #c0c4cc;
    background: #f5f7fa;
    color: #303133;
  }
}

.confirm-btn {
  border: none;
  background: linear-gradient(135deg, #ff8080 0%, #f56c6c 100%);
  box-shadow: 0 6px 14px rgba(245, 108, 108, 0.35);
  transition: all 0.2s;

  &:hover {
    background: linear-gradient(135deg, #ff9090 0%, #f78080 100%);
    box-shadow: 0 8px 18px rgba(245, 108, 108, 0.45);
    transform: translateY(-1px);
  }
}

/* ========== 绑定弹窗美化（蓝色正向风格） ========== */
.bind-dialog :deep(.el-dialog__header) {
  display: none;
}

.bind-dialog :deep(.el-dialog) {
  border-radius: 16px;
  overflow: hidden;
}

.bind-dialog :deep(.el-dialog__body) {
  padding: 30px 30px 10px;
}

.bind-dialog :deep(.el-dialog__footer) {
  padding: 8px 30px 26px;
}

.bind-body {
  text-align: center;
}

.bind-icon {
  width: 64px;
  height: 64px;
  margin: 0 auto 16px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 30px;
  color: #fff;
  background: linear-gradient(135deg, #5b9dff 0%, #2563eb 100%);
  box-shadow: 0 10px 22px rgba(37, 99, 235, 0.35);
  animation: unbindPop 0.35s cubic-bezier(0.22, 1, 0.36, 1) both;
}

.bind-title {
  margin: 0 0 8px;
  font-size: 19px;
  font-weight: 700;
  color: #1f2937;
  letter-spacing: 1px;
}

.bind-desc {
  margin: 0 0 18px;
  font-size: 13.5px;
  color: #8a94a6;
}

.bind-notice {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  text-align: left;
  padding: 11px 13px;
  margin-bottom: 18px;
  background: linear-gradient(90deg, #eff6ff 0%, #f8fbff 100%);
  border: 1px solid #dbeafe;
  border-radius: 10px;
  font-size: 12.5px;
  line-height: 1.65;
  color: #4a6fa5;

  .notice-icon {
    flex-shrink: 0;
    margin-top: 2px;
    font-size: 15px;
    color: #2563eb;
  }
}

.bind-field {
  margin-bottom: 12px;

  :deep(.el-input__wrapper) {
    border-radius: 10px;
    box-shadow: 0 0 0 1px #e4e7ed inset;
    transition: box-shadow 0.2s;
  }

  :deep(.el-input__wrapper.is-focus) {
    box-shadow: 0 0 0 1px #2563eb inset, 0 0 0 3px rgba(37, 99, 235, 0.12);
  }

  :deep(.el-input__prefix-inner) {
    color: #2563eb;
    margin-right: 3px;
  }
}

.bind-code-row {
  display: flex;
  gap: 10px;

  :deep(.el-input__wrapper) {
    border-radius: 10px;
    box-shadow: 0 0 0 1px #e4e7ed inset;
    transition: box-shadow 0.2s;
  }

  :deep(.el-input__wrapper.is-focus) {
    box-shadow: 0 0 0 1px #2563eb inset, 0 0 0 3px rgba(37, 99, 235, 0.12);
  }

  :deep(.el-input__prefix-inner) {
    color: #2563eb;
    margin-right: 3px;
  }
}

.code-send-btn--blue {
  color: #2563eb;
  border-color: #b3ccf5;

  &:hover:not(:disabled) {
    color: #fff;
    background: #2563eb;
    border-color: #2563eb;
  }
}

.bind-footer {
  display: flex;
  gap: 12px;

  .el-button {
    flex: 1;
    margin: 0;
    border-radius: 10px;
    font-weight: 600;
  }
}

.bind-confirm-btn {
  border: none;
  background: linear-gradient(135deg, #5b9dff 0%, #2563eb 100%);
  box-shadow: 0 6px 14px rgba(37, 99, 235, 0.32);
  transition: all 0.2s;

  &:hover {
    background: linear-gradient(135deg, #6ba8ff 0%, #3b76ef 100%);
    box-shadow: 0 8px 18px rgba(37, 99, 235, 0.42);
    transform: translateY(-1px);
  }
}
</style>
