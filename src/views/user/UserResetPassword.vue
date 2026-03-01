<script setup>
import { ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { updatePassword } from '@/api/user/user.js'

const passwordForm = ref({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
})

const rules = ref({
  oldPassword: [
    { required: true, message: '旧密码不能为空', trigger: 'blur' }
  ],
  newPassword: [
    { required: true, message: '新密码不能为空', trigger: 'blur' },
    { pattern: /^(?=.*[A-Za-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/, message: '新密码必须包含字母、数字和特殊字符(@$!%*?&)，且长度不少于8位', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, message: '确认密码不能为空', trigger: 'blur' },
    { validator: (rule, value, callback) => {
      if (value !== passwordForm.value.newPassword) {
        callback(new Error('两次输入的新密码不一致'))
      } else {
        callback()
      }
    }, trigger: 'blur' }
  ]
})

const formRef = ref(null)

const handleSubmit = async () => {
  try {
    await formRef.value.validate()
    
    // 弹出确认弹窗
    await ElMessageBox.confirm(
      '修改密码后将立即返回登录页面，您确认修改吗？',
      '温馨提示',
      {
        confirmButtonText: '确认',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    // 调用修改密码接口
    await updatePassword(passwordForm.value)
    
    ElMessage.success('密码修改成功，请重新登录')
    
    // 退出登录
    localStorage.removeItem('token')
    window.location.href = '/login'
  } catch (error) {
    if (error !== 'cancel' && error.message) {
      ElMessage.error(error.message)
    } else if (error !== 'cancel') {
      ElMessage.error('密码修改失败')
    }
  }
}
</script>

<template>
  <el-card class="password-card">
    <template #header>
      <div class="card-header">
        <span>修改密码</span>
      </div>
    </template>
    
    <div class="password-container">
      <el-form 
        :model="passwordForm" 
        :rules="rules" 
        ref="formRef" 
        label-width="120px" 
        class="password-form"
        style="max-width: 520px; margin: 0 auto;"
      >
        <el-form-item label="旧密码" prop="oldPassword">
          <el-input v-model="passwordForm.oldPassword" type="password" placeholder="请输入旧密码" show-password />
        </el-form-item>
        
        <el-form-item label="新密码" prop="newPassword">
          <el-input v-model="passwordForm.newPassword" type="password" placeholder="请输入新密码" show-password />
        </el-form-item>
        
        <el-form-item label="确认密码" prop="confirmPassword">
          <el-input v-model="passwordForm.confirmPassword" type="password" placeholder="请再次输入新密码" show-password />
        </el-form-item>
        
        <el-form-item>
          <div class="submit-container">
            <el-button type="primary" @click="handleSubmit">提交</el-button>
          </div>
        </el-form-item>
      </el-form>
    </div>
  </el-card>
</template>

<style scoped>
.password-card {
  margin: 20px;
  max-width: 600px;
}

.card-header {
  font-size: 18px;
  font-weight: bold;
}

.password-container {
  padding: 40px;
}

.password-form :deep(.el-input__wrapper) {
  max-width: 400px;
  width: 100%;
}

.submit-container {
  display: flex;
  justify-content: center;
  margin-top: 20px;
  width: 70%;
}
</style>
