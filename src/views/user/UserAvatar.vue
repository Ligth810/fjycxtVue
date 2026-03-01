<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElLoading } from 'element-plus'
import { getUserInfo, updateAvatar } from '@/api/user/user.js'
import { uploadFile } from '@/api/user/upload.js'
import { useUserInfoStore } from '@/stores/userinfo.js'

const userInfoStore = useUserInfoStore()

const userInfo = ref({
  userPic: ''
})

const avatarUrl = ref('')
const uploadedAvatarUrl = ref('')
const isUploaded = ref(false)

const fetchUserInfo = async () => {
  try {
    const res = await getUserInfo()
    if (res.data && res.data.code === 0) {
      userInfo.value = res.data.data
    } else {
      userInfo.value = res.data
    }
    avatarUrl.value = userInfo.value.userPic || 'https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png'
  } catch (error) {
    ElMessage.error('获取用户信息失败')
  }
}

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
    // 上传文件到阿里云OSS
    const formData = new FormData()
    formData.append('file', file)
    
    const uploadRes = await uploadFile(formData)
    uploadedAvatarUrl.value = uploadRes.data.data
    
    // 显示上传后的头像预览
    avatarUrl.value = uploadedAvatarUrl.value
    isUploaded.value = true
    
    ElMessage.success('头像上传成功，请点击保存')
  } catch (error) {
    ElMessage.error('头像上传失败')
  } finally {
    loading.close()
    // 清空文件输入
    event.target.value = ''
  }
}

const handleSaveAvatar = async () => {
  if (!uploadedAvatarUrl.value) {
    ElMessage.warning('请先上传头像')
    return
  }
  
  try {
    // 更新用户头像
    await updateAvatar(uploadedAvatarUrl.value)
    
    ElMessage.success('头像保存成功')
    isUploaded.value = false
    
    // 刷新用户信息，同步到Layout
    fetchUserInfo()
    
    // 更新pinia中的用户信息
    userInfoStore.setUserInfo({
      ...userInfoStore.info,
      userPic: uploadedAvatarUrl.value
    })
  } catch (error) {
    ElMessage.error('头像保存失败')
  }
}

onMounted(() => {
  fetchUserInfo()
})
</script>

<template>
  <el-card class="avatar-card">
    <template #header>
      <div class="card-header">
        <span>用户头像</span>
      </div>
    </template>
    
    <div class="avatar-container">
      <el-avatar :size="200" :src="avatarUrl" />
      <div class="avatar-actions">
        <el-button type="primary" @click="$refs.avatarInput.click()">上传头像</el-button>
        <input 
          ref="avatarInput" 
          type="file" 
          accept="image/*" 
          style="display: none"
          @change="handleAvatarUpload"
        />
        <el-button 
          type="success" 
          @click="handleSaveAvatar" 
          :disabled="!isUploaded"
          style="margin-left: 10px"
        >保存头像</el-button>
      </div>
    </div>
  </el-card>
</template>

<style scoped>
.avatar-card {
  margin: 20px;
  max-width: 600px;
  text-align: left;
}

.card-header {
  font-size: 18px;
  font-weight: bold;
}

.avatar-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
  padding: 40px;
}

.avatar-actions {
  margin-top: 20px;
}
</style>
