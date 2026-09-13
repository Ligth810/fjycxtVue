<script setup>
import { ref, onMounted } from 'vue'
import { User } from '@element-plus/icons-vue'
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
  await updateInfo(updateData)
  ElMessage.success('基本资料更新成功')
  isEditing.value = false
  // 保存更新后的原始信息
  originalUserInfo.value = JSON.parse(JSON.stringify(userInfo.value))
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
  await updateAvatar(uploadedAvatarUrl.value)
  ElMessage.success('头像保存成功')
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
  await sendVerificationCode({ email: emailForm.value.email })
  ElMessage.success('验证码发送成功')
  startCountdown('email')
}

const sendPhoneCode = async () => {
  if (!phoneForm.value.phone) {
    ElMessage.warning('请输入手机号')
    return
  }
  await sendSmsCode({ phone: phoneForm.value.phone })
  ElMessage.success('验证码发送成功')
  startCountdown('phone')
}

const sendEmailUnbindCode = async () => {
  if (!userInfo.value.email) {
    ElMessage.warning('请先绑定邮箱')
    return
  }
  await sendVerificationCode({ email: userInfo.value.email })
  ElMessage.success('验证码发送成功')
  startCountdown('emailUnbind')
}

const sendPhoneUnbindCode = async () => {
  if (!userInfo.value.phone) {
    ElMessage.warning('请先绑定手机号')
    return
  }
  await sendSmsCode({ phone: userInfo.value.phone })
  ElMessage.success('验证码发送成功')
  startCountdown('phoneUnbind')
}

const bindEmail = async () => {
  if (!emailForm.value.email || !emailForm.value.code) {
    ElMessage.warning('请填写完整信息')
    return
  }
  await changeEmail(emailForm.value.email, emailForm.value.code)
  ElMessage.success('邮箱绑定成功')
  emailDialogVisible.value = false
  fetchUserInfo()
}

const bindPhoneNum = async () => {
  if (!phoneForm.value.phone || !phoneForm.value.code) {
    ElMessage.warning('请填写完整信息')
    return
  }
  await bindPhone(phoneForm.value)
  ElMessage.success('手机号绑定成功')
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
  await deleteEmail(userInfo.value.email, unbindCodeForm.value.code)
  ElMessage.success('邮箱解绑成功')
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
  await unbindPhone({ phone: userInfo.value.phone, code: unbindCodeForm.value.code })
  ElMessage.success('手机号解绑成功')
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

  <el-dialog v-model="emailDialogVisible" title="绑定邮箱" width="400px">
    <el-form :model="emailForm" label-width="80px">
      <el-form-item label="邮箱">
        <el-input v-model="emailForm.email" placeholder="请输入邮箱" />
      </el-form-item>
      <el-form-item label="验证码">
        <div class="code-input">
          <el-input v-model="emailForm.code" placeholder="请输入验证码" style="flex: 1" />
          <el-button :disabled="emailCountdown > 0" @click="sendEmailCode" style="margin-left: 10px">
            {{ emailCountdown > 0 ? `${emailCountdown}s` : '发送验证码' }}
          </el-button>
        </div>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="emailDialogVisible = false">取消</el-button>
      <el-button type="primary" @click="bindEmail">完成</el-button>
    </template>
  </el-dialog>

  <el-dialog v-model="phoneDialogVisible" title="绑定手机号" width="400px">
    <el-form :model="phoneForm" label-width="80px">
      <el-form-item label="手机号">
        <el-input v-model="phoneForm.phone" placeholder="请输入手机号" />
      </el-form-item>
      <el-form-item label="验证码">
        <div class="code-input">
          <el-input v-model="phoneForm.code" placeholder="请输入验证码" style="flex: 1" />
          <el-button :disabled="phoneCountdown > 0" @click="sendPhoneCode" style="margin-left: 10px">
            {{ phoneCountdown > 0 ? `${phoneCountdown}s` : '发送验证码' }}
          </el-button>
        </div>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="phoneDialogVisible = false">取消</el-button>
      <el-button type="primary" @click="bindPhoneNum">完成</el-button>
    </template>
  </el-dialog>

  <el-dialog v-model="emailUnbindDialogVisible" title="解绑邮箱" width="400px">
    <el-form :model="unbindCodeForm" label-width="80px">
      <el-form-item label="验证码">
        <div class="code-input">
          <el-input v-model="unbindCodeForm.code" placeholder="请输入验证码" style="flex: 1" />
          <el-button :disabled="emailUnbindCountdown > 0" @click="sendEmailUnbindCode" style="margin-left: 10px">
            {{ emailUnbindCountdown > 0 ? `${emailUnbindCountdown}s` : '发送验证码' }}
          </el-button>
        </div>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="emailUnbindDialogVisible = false">取消</el-button>
      <el-button type="danger" @click="confirmUnbindEmail">解绑</el-button>
    </template>
  </el-dialog>

  <el-dialog v-model="phoneUnbindDialogVisible" title="解绑手机号" width="400px">
    <el-form :model="unbindCodeForm" label-width="80px">
      <el-form-item label="验证码">
        <div class="code-input">
          <el-input v-model="unbindCodeForm.code" placeholder="请输入验证码" style="flex: 1" />
          <el-button :disabled="phoneUnbindCountdown > 0" @click="sendPhoneUnbindCode" style="margin-left: 10px">
            {{ phoneUnbindCountdown > 0 ? `${phoneUnbindCountdown}s` : '发送验证码' }}
          </el-button>
        </div>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="phoneUnbindDialogVisible = false">取消</el-button>
      <el-button type="danger" @click="confirmUnbindPhone">解绑</el-button>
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

.code-input {
  display: flex;
  align-items: center;
  width: 100%;
}
</style>
