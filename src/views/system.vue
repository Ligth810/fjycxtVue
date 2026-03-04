<script setup>
import { ref, onMounted, computed, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getUserList } from '@/api/user/user.js'
import { disableUser, cancelDisableUser, deleteUser, resetLoginFailure, resetUserPassword, addSystemAdmin, removeSystemAdmin, addUser } from '@/api/admin/admin.js'
import { uploadFile } from '@/api/user/upload.js'
import { useUserInfoStore } from '@/stores/userinfo.js'

const userInfoStore = useUserInfoStore()
const userList = ref([])
const loading = ref(false)
const total = ref(0)
const pageNum = ref(1)
const pageSize = ref(10)

// 检查是否有操作权限（userTypeDm === 3才有操作权限）
const hasPermission = computed(() => {
  return userInfoStore.info.userTypeDm === 3
})

const searchForm = ref({
  keyword: '',
  sex: null
})

const sexOptions = [
  { label: '全部', value: null },
  { label: '男', value: 1 },
  { label: '女', value: 0 },
  { label: '保密', value: 2 }
]

const fetchUserList = async () => {
  loading.value = true
  try {
    const params = {
      keyword: searchForm.value.keyword,
      pageNum: pageNum.value,
      pageSize: pageSize.value
    }
    
    if (searchForm.value.sex !== null) {
      params.sex = searchForm.value.sex
    }
    
    const res = await getUserList(params)
    
    let data = null
    if (res.data && res.data.records) {
      data = res.data
    } else if (res.data && res.data.data && res.data.data.records) {
      data = res.data.data
    } else if (res.records) {
      data = res
    }
    
    if (data) {
      userList.value = data.records || []
      total.value = data.total || 0
    } else {
      userList.value = []
      total.value = 0
    }
  } catch (error) {
    console.error('获取用户列表失败:', error)
    ElMessage.error('获取用户列表失败')
    userList.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pageNum.value = 1
  fetchUserList()
}

const handleReset = () => {
  searchForm.value = {
    keyword: '',
    sex: null
  }
  pageNum.value = 1
  fetchUserList()
}

const formatSex = (sex) => {
  if (sex === 0) return '女'
  if (sex === 1) return '男'
  if (sex === 2) return '保密'
  return '-'
}

const formatStatus = (disable) => {
  if (disable === 0) return '未禁用'
  if (disable === 1) return '已禁用'
  return '-' 
}

const handlePageChange = (val) => {
  pageNum.value = val
  fetchUserList()
}

const handleSizeChange = (val) => {
  pageSize.value = val
  pageNum.value = 1
  fetchUserList()
}

// 切换用户状态（禁用/启用）
const handleToggleStatus = async (row) => {
  try {
    const action = row.disable === 0 ? '禁用' : '启用'
    await ElMessageBox.confirm(
      `确定要${action}用户「${row.username}」吗？`,
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    const api = row.disable === 0 ? disableUser : cancelDisableUser
    const res = await api(row.id)
    
    if (res.data.code === 0) {
      ElMessage.success(res.data.msg || `${action}用户成功`)
      fetchUserList()
    } else {
      ElMessage.error(res.data.msg || `${action}用户失败`)
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('操作失败:', error)
      ElMessage.error(error.response?.data?.msg || '操作失败，请稍后重试')
    }
  }
}

// 删除用户
const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除用户「${row.username}」吗？删除后无法恢复！`,
      '警告',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'danger'
      }
    )
    
    const res = await deleteUser(row.id)
    
    if (res.data.code === 0) {
      ElMessage.success(res.data.msg || '删除用户成功')
      fetchUserList()
    } else {
      ElMessage.error(res.data.msg || '删除用户失败')
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除失败:', error)
      ElMessage.error(error.response?.data?.msg || '删除失败，请稍后重试')
    }
  }
}

// 清除登录时间限制
const handleResetLoginFailure = async () => {
  try {
    console.log('清除登录时间限制按钮被点击')
    const { value: username } = await ElMessageBox.prompt(
      '请输入要清除登录时间限制的用户名:',
      '清除登录时间限制',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
        inputPattern: /^[a-zA-Z0-9_]+$/,
        inputErrorMessage: '用户名只能包含字母、数字和下划线'
      }
    )
    
    if (!username) {
      ElMessage.warning('用户名不能为空')
      return
    }
    
    console.log('准备调用接口，用户名:', username)
    const res = await resetLoginFailure(username)
    
    console.log('接口返回:', res)
    if (res.data.code === 0) {
      ElMessage.success(res.data.msg || '清除登录时间限制成功')
      fetchUserList()
    } else {
      ElMessage.error(res.data.msg || '清除登录时间限制失败')
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('清除登录时间限制失败:', error)
      ElMessage.error(error.response?.data?.msg || '清除登录时间限制失败，请稍后重试')
    }
  }
}

// 重置用户密码
const handleResetUserPassword = async () => {
  try {
    console.log('重置用户密码按钮被点击')
    const { value: username } = await ElMessageBox.prompt(
      '请输入要重置密码的用户名:',
      '重置用户密码',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    if (!username) {
      ElMessage.warning('用户名不能为空')
      return
    }
    
    console.log('准备调用接口，用户名:', username)
    const res = await resetUserPassword(username)
    
    console.log('接口返回:', res)
    const code = res.code ?? res.data?.code;
    const msg = res.msg ?? res.data?.msg;
    if (code === 0) {
      ElMessage.success(msg || '重置用户密码成功')
      fetchUserList()
    } else {
      ElMessage.error(msg || '重置用户密码失败')
    }
  } catch (error) {
    if (error === 'cancel') {
      console.log('用户取消了重置密码操作')
    } else {
      console.error('重置用户密码失败:', error)
      ElMessage.error(error.response?.data?.msg || '重置用户密码失败，请稍后重试')
    }
  }
}

// 切换系统管理员状态
const toggleSystemAdmin = async (row) => {
  try {
    const isAdmin = row.userTypeDm === 2
    const action = isAdmin ? '撤销' : '设为'
    const api = isAdmin ? removeSystemAdmin : addSystemAdmin
    
    await ElMessageBox.confirm(
      `确定要${action}用户「${row.username}」为系统管理员吗？`,
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    const res = await api(row.id)
    
    const code = res.code ?? res.data?.code;
    const msg = res.msg ?? res.data?.msg;
    if (code === 0) {
      ElMessage.success(msg || `${action}系统管理员成功`)
      fetchUserList()
    } else {
      ElMessage.error(msg || `${action}系统管理员失败`)
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('切换系统管理员状态失败:', error)
      ElMessage.error(error.response?.data?.msg || '切换系统管理员状态失败，请稍后重试')
    }
  }
}

const addUserDialogVisible = ref(false)
const addUserRules = ref({
  username: [
    { required: true, message: '用户名不能为空', trigger: 'blur' },
    { pattern: /^[a-zA-Z0-9!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/?]{1,10}$/, message: '用户名只能包含字母、数字或特殊字符，长度为1-10个字符', trigger: 'blur' }
  ],
  name: [
    { min: 2, max: 10, message: '用户昵称长度为2-10字符', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '密码不能为空', trigger: 'blur' },
    { min: 8, max: 20, message: '密码长度必须在8-20个字符之间', trigger: 'blur' },
    { pattern: /^(?=.*[A-Za-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/, message: '密码必须包含字母、数字和特殊字符(@$!%*?&)', trigger: 'blur' }
  ]
})

const addUserForm = ref({
  username: '',
  name: '',
  password: '',
  sex: null,
  address: '',
  userPic: '',
  birthday: '',
  presentation: ''
})

const resetAddUserForm = () => {
  addUserForm.value = {
    username: '',
    name: '',
    password: '',
    sex: null,
    address: '',
    userPic: '',
    birthday: '',
    presentation: ''
  }
}

const handleOpenAddUserDialog = () => {
  resetAddUserForm()
  nextTick(() => {
    addUserDialogVisible.value = true
  })
}

const handleAvatarUpload = async (file) => {
  try {
    const formData = new FormData()
    formData.append('file', file)
    const response = await uploadFile(formData)
    addUserForm.value.userPic = response.data.data
    ElMessage.success('头像上传成功')
  } catch (error) {
    console.error('头像上传失败:', error)
    ElMessage.error('头像上传失败')
  }
}

const addUserFormRef = ref(null)

const handleAddUserSubmit = async () => {
  addUserFormRef.value.validate(async (valid) => {
    if (valid) {
      try {
        await addUser(addUserForm.value)
        ElMessage.success('添加用户成功')
        addUserDialogVisible.value = false
        fetchUserList()
      } catch (error) {
        console.error('添加用户失败:', error)
        ElMessage.error(error.response?.data?.msg || '添加用户失败')
      }
    }
  })
}

onMounted(() => {
  fetchUserList()
})
</script>

<template>
  <el-card class="system-card">
    <template #header>
      <div class="card-header">
        <span>用户管理</span>
      </div>
    </template>
    
    <el-form :model="searchForm" class="search-form">
      <el-row :gutter="20">
        <el-col :span="8">
          <el-form-item label="关键字">
            <el-input 
              v-model="searchForm.keyword" 
              placeholder="请输入用户名或昵称" 
              clearable
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="性别">
            <el-select 
              v-model="searchForm.sex" 
              placeholder="请选择性别" 
              clearable
            >
              <el-option 
                v-for="item in sexOptions" 
                :key="item.value" 
                :label="item.label" 
                :value="item.value"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item>
            <el-button type="primary" @click="handleSearch">搜索</el-button>
            <el-button @click="handleReset">重置</el-button>
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
    
    <!-- 操作按钮区域 -->
    <div style="margin-bottom: 20px; display: flex; justify-content: space-between; align-items: center;">
      <div>
        <el-button type="primary" @click="handleOpenAddUserDialog">新增用户</el-button>
        <el-button style="margin-left: 10px;" @click="handleResetLoginFailure">清除登录时间限制</el-button>
      </div>
      <div v-if="hasPermission">
        <el-button type="warning" style="margin-left: 10px;" @click="handleResetUserPassword">重置用户密码</el-button>
      </div>
    </div>
    
    <el-table 
      :data="userList" 
      v-loading="loading" 
      style="margin-top: 20px"
      stripe
      border
    >
      <el-table-column prop="username" label="用户名" width="120" />
      <el-table-column prop="name" label="昵称" width="120" />
      <el-table-column prop="userTypeName" label="用户类型" width="120" />
      <el-table-column prop="sex" label="性别" width="80">
        <template #default="{ row }">
          {{ formatSex(row.sex) }}
        </template>
      </el-table-column>
      <el-table-column prop="birthday" label="生日" width="120" />
      <el-table-column prop="phone" label="手机号" width="130" />
      <el-table-column prop="email" label="邮箱" width="180" />
      <el-table-column prop="address" label="地址" min-width="150" show-overflow-tooltip />
      <el-table-column prop="lastLoginTime" label="最后登录时间" width="180" />
      <el-table-column prop="disable" label="状态" width="100">
        <template #default="{ row }">
          <el-tag :type="row.disable === 0 ? 'success' : 'danger'">
            {{ formatStatus(row.disable) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="200">
        <template #default="{ row }">
          <el-button 
            :type="row.disable === 0 ? 'warning' : 'primary'" 
            size="small"
            :disabled="!hasPermission"
            @click="handleToggleStatus(row)"
          >
            {{ row.disable === 0 ? '禁用' : '启用' }}
          </el-button>
          <el-button 
            type="danger" 
            size="small"
            :disabled="!hasPermission"
            @click="handleDelete(row)"
            style="margin-left: 10px"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
        <el-table-column label="管理员操作" width="150" v-if="hasPermission">
          <template #default="{ row }">
            <el-button 
              v-if="row.userTypeDm !== 3"
              :type="row.userTypeDm === 2 ? 'warning' : 'primary'" 
              size="small"
              @click="toggleSystemAdmin(row)"
            >
              {{ row.userTypeDm === 2 ? '撤销系统管理员' : '设为系统管理员' }}
            </el-button>
          </template>
        </el-table-column>
    </el-table>
    
    <el-pagination
      v-model:current-page="pageNum"
      v-model:page-size="pageSize"
      :page-sizes="[10, 20, 50, 100]"
      :total="total"
      layout="total, sizes, prev, pager, next, jumper"
      @size-change="handleSizeChange"
      @current-change="handlePageChange"
      style="margin-top: 20px; justify-content: flex-end;"
    />
  </el-card>

  <!-- 新增用户对话框 -->
  <el-dialog
    v-model="addUserDialogVisible"
    title="新增用户"
    width="600px"
    :close-on-click-modal="false"
    @closed="resetAddUserForm"
  >
    <el-form :model="addUserForm" label-width="100px" :rules="addUserRules" ref="addUserFormRef">
      <el-form-item label="用户名" prop="username">
        <el-input v-model="addUserForm.username" placeholder="请输入用户名" />
      </el-form-item>
      
      <el-form-item label="用户昵称" prop="name">
        <el-input v-model="addUserForm.name" placeholder="请输入用户昵称" />
      </el-form-item>
      
      <el-form-item label="密码" prop="password">
        <el-input v-model="addUserForm.password" type="password" placeholder="请输入密码" show-password />
      </el-form-item>
      
      <el-form-item label="性别">
        <el-select v-model="addUserForm.sex" placeholder="请选择性别">
          <el-option label="男" :value="1" />
          <el-option label="女" :value="0" />
          <el-option label="保密" :value="2" />
        </el-select>
      </el-form-item>
      
      <el-form-item label="头像">
        <div class="avatar-uploader">
          <el-upload
            :show-file-list="false"
            :before-upload="handleAvatarUpload"
            accept="image/*"
          >
            <img v-if="addUserForm.userPic" :src="addUserForm.userPic" class="avatar" />
            <el-icon v-else class="avatar-uploader-icon">+</el-icon>
          </el-upload>
        </div>
      </el-form-item>
      
      <el-form-item label="生日">
        <el-date-picker
          v-model="addUserForm.birthday"
          type="date"
          placeholder="选择日期"
          style="width: 100%"
          format="YYYY-MM-DD"
          value-format="YYYY-MM-DD"
        />
      </el-form-item>
      
      <el-form-item label="地址">
        <el-input v-model="addUserForm.address" placeholder="请输入地址" />
      </el-form-item>
      
      <el-form-item label="个人介绍">
        <el-input v-model="addUserForm.presentation" type="textarea" :rows="3" placeholder="请输入个人介绍" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="addUserDialogVisible = false">取消</el-button>
      <el-button type="primary" @click="handleAddUserSubmit">确定</el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.system-card {
  margin: 20px;
}

.card-header {
  font-size: 18px;
  font-weight: bold;
}

.search-form {
  margin-bottom: 20px;
}

.avatar-uploader {
  :deep() {
    .avatar {
      width: 178px;
      height: 178px;
      display: block;
      border-radius: 6px;
    }

    .el-upload {
      border: 1px dashed var(--el-border-color);
      border-radius: 6px;
      cursor: pointer;
      position: relative;
      overflow: hidden;
      transition: var(--el-transition-duration-fast);
    }

    .el-upload:hover {
      border-color: var(--el-color-primary);
    }

    .el-icon.avatar-uploader-icon {
      font-size: 28px;
      color: #8c939d;
      width: 178px;
      height: 178px;
      text-align: center;
      line-height: 178px;
    }
  }
}
</style>
