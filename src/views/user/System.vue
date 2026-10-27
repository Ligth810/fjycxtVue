<script setup>
import { ref, onMounted, computed, nextTick, watch } from 'vue'
import { Setting, Clock, Close, Delete, Download } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getUserList, exportUserList } from '@/api/user/user.js'
import { disableUser, cancelDisableUser, deleteUser, deleteUsers, resetLoginFailure, resetUserPassword, addSystemAdmin, removeSystemAdmin, addUser } from '@/api/admin/admin.js'
import { getMySearchList, deleteSearch, deleteSearchByIds } from '@/api/user/search.js'
import { uploadFile } from '@/api/user/upload.js'
import { useUserInfoStore } from '@/stores/userinfo.js'

const userInfoStore = useUserInfoStore()
const userList = ref([])
const selectedIds = ref([])
const loading = ref(false)
const total = ref(0)
const pageNum = ref(1)
const pageSize = ref(10)

// 多选变化
const handleSelectionChange = (selection) => {
  selectedIds.value = selection.map(item => item.id)
}

// 检查是否有操作权限（userTypeDm === 3才有操作权限）
const hasPermission = computed(() => {
  return userInfoStore.info.userTypeDm === 3
})

const searchForm = ref({
  keyword: '',
  sex: null
})

// 搜索记录
const searchHistory = ref([])
const historyVisible = ref(false)
// 当前页面对应的菜单标识
const menu = 'user'
// 关键字输入框引用及搜索记录弹层宽度（与输入框宽度保持一致）
const keywordInputRef = ref(null)
const historyWidth = ref(300)

// 根据当前输入框内容过滤搜索记录
const filteredHistory = computed(() => {
  const keyword = searchForm.value.keyword.trim().toLowerCase()
  if (!keyword) return searchHistory.value
  return searchHistory.value.filter(item => item.keyword.toLowerCase().includes(keyword))
})

// 获取搜索记录
const fetchSearchHistory = async () => {
  try {
    const res = await getMySearchList(menu)
    searchHistory.value = res.data.data || []
  } catch (error) {
    searchHistory.value = []
  }
}

// 点击搜索记录，填充关键字并搜索
const handleHistoryClick = (item) => {
  searchForm.value.keyword = item.keyword
  historyVisible.value = false
  pageNum.value = 1
  fetchUserList()
}

// 删除单条搜索记录
const handleDeleteHistory = async (item) => {
  await deleteSearch(item.id)
  ElMessage.success('删除成功')
  fetchSearchHistory()
}

// 清空全部搜索记录
const handleClearHistory = async () => {
  await ElMessageBox.confirm('确定要清空全部搜索记录吗？', '清空确认', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  })
  await deleteSearchByIds(menu)
  ElMessage.success('清空成功')
  searchHistory.value = []
}

// 弹层打开时同步弹层宽度并刷新搜索记录
watch(historyVisible, (val) => {
  if (val) {
    nextTick(() => {
      const inputEl = keywordInputRef.value?.$el
      if (inputEl) {
        historyWidth.value = inputEl.offsetWidth
      }
    })
    fetchSearchHistory()
  }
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
    data = res.data.data
    if (data) {
      userList.value = data.records || []
      total.value = data.total || 0
    } else {
      userList.value = []
      total.value = 0
    }
  } catch (error) {
    userList.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pageNum.value = 1
  fetchUserList()
  // 有关键字时搜索后刷新搜索记录（后端在搜索时记录关键字）
  if (searchForm.value.keyword.trim()) {
    fetchSearchHistory()
  }
}

const handleReset = () => {
  searchForm.value = {
    keyword: '',
    sex: null
  }
  pageNum.value = 1
  fetchUserList()
}

// 导出用户列表
const exportLoading = ref(false)
const handleExport = async () => {
  exportLoading.value = true
  try {
    const params = {
      keyword: searchForm.value.keyword
    }
    if (searchForm.value.sex !== null) {
      params.sex = searchForm.value.sex
    }
    const res = await exportUserList(params)
    // 处理下载
    const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    // 解析后端返回的文件名
    const contentDisposition = res.headers['content-disposition']
    let filename = '用户列表.csv'
    if (contentDisposition) {
      // 匹配 filename*=utf-8'' 格式
      const utf8FilenameMatch = contentDisposition.match(/filename\*=utf-8''([^;]+)/)
      if (utf8FilenameMatch) {
        filename = decodeURIComponent(utf8FilenameMatch[1])
      }
    }
    link.download = filename
    link.click()
    window.URL.revokeObjectURL(url)
    ElMessage.success('导出成功')
  } catch (error) {
    ElMessage.error('导出失败')
  } finally {
    exportLoading.value = false
  }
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
  ElMessage.success(res.data.msg)
  fetchUserList()
}

// 删除用户
const handleDelete = async (row) => {
  await ElMessageBox.confirm(
    `确定要删除用户「${row.username}」吗？`,
    '警告',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'danger'
    }
  )
  const res = await deleteUser(row.id)
  ElMessage.success(res.data.msg)
  fetchUserList()
}

// 批量删除用户
const handleBatchDelete = async () => {
  if (selectedIds.value.length === 0) {
    ElMessage.warning('请先选择要删除的用户')
    return
  }
  await ElMessageBox.confirm(
    `确定要删除选中的 ${selectedIds.value.length} 个用户吗？`,
    '批量删除确认',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  )
  const res = await deleteUsers(selectedIds.value)
  ElMessage.success(res.data.msg)
  // 如果当前页数据全部被删除且不是第一页，则跳转到上一页
  if (userList.value.length === selectedIds.value.length && pageNum.value > 1) {
    pageNum.value--
  }
  fetchUserList()
}

// 清除登录时间限制
const handleResetLoginFailure = async () => {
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
  const res = await resetLoginFailure(username)
  ElMessage.success(res.data.msg)
  fetchUserList()
}

// 重置用户密码
const handleResetUserPassword = async () => {
  const { value: username } = await ElMessageBox.prompt(
    '请输入要重置密码的用户名:',
    '重置用户密码',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  )
  const res = await resetUserPassword(username)
  const msg = res.msg ?? res.data?.msg;
  ElMessage.success(msg)
  fetchUserList()
}

// 切换系统管理员状态
const toggleSystemAdmin = async (row) => {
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
  ElMessage.success(msg || `${action}系统管理员成功`)
  fetchUserList()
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
  const formData = new FormData()
  formData.append('file', file)
  const response = await uploadFile(formData)
  addUserForm.value.userPic = response.data.msg
  ElMessage.success('头像上传成功')
}

const addUserFormRef = ref(null)

const handleAddUserSubmit = async () => {
  addUserFormRef.value.validate(async (valid) => {
    if (valid) {
      await addUser(addUserForm.value)
      ElMessage.success('添加用户成功')
      addUserDialogVisible.value = false
      fetchUserList()
    }
  })
}

onMounted(() => {
  fetchUserList()
  fetchSearchHistory()
})
</script>

<template>
  <el-card>
    <template #header>
      <div class="card-header">
        <el-icon class="header-icon"><Setting /></el-icon>
        <span>系统管理</span>
      </div>
    </template>

    <el-form :model="searchForm">
      <el-row :gutter="20">
        <el-col :span="8">
          <el-form-item label="关键字">
            <el-popover v-model:visible="historyVisible" placement="bottom-start" :width="historyWidth" trigger="click"
              popper-class="search-history-popper">
              <template #reference>
                <el-input ref="keywordInputRef" v-model="searchForm.keyword" placeholder="请输入用户名或昵称" clearable
                  @keyup.enter="handleSearch" />
              </template>
              <div class="history-panel">
                <div class="history-panel-header">
                  <span class="history-panel-title">搜索记录</span>
                  <el-button v-if="searchHistory.length" link type="danger" size="small"
                    @click="handleClearHistory">
                    <el-icon><Delete /></el-icon>清空
                  </el-button>
                </div>
                <div v-if="filteredHistory.length" class="history-panel-list">
                  <div v-for="item in filteredHistory" :key="item.id" class="history-item"
                    @click="handleHistoryClick(item)">
                    <el-icon class="history-item-icon"><Clock /></el-icon>
                    <span class="history-item-keyword" :title="item.keyword">{{ item.keyword }}</span>
                    <el-icon class="history-item-close" title="删除" @click.stop="handleDeleteHistory(item)">
                      <Close />
                    </el-icon>
                  </div>
                </div>
                <el-empty v-else description="暂无搜索记录" :image-size="48" />
              </div>
            </el-popover>
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="性别">
            <el-select v-model="searchForm.sex" placeholder="请选择性别" clearable>
              <el-option v-for="item in sexOptions" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item>
            <el-button type="primary" @click="handleSearch">搜索</el-button>
            <el-button @click="handleReset">重置</el-button>
            <el-button type="success" :loading="exportLoading" @click="handleExport">
              导出数据
            </el-button>
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>

    <!-- 操作按钮区域 -->
    <div style="margin-bottom: 20px; display: flex; justify-content: space-between; align-items: center;">
      <div>
        <el-button type="primary" @click="handleOpenAddUserDialog">新增用户</el-button>
        <el-button style="margin-left: 10px;" @click="handleResetLoginFailure">清除登录时间限制</el-button>
        <el-button type="danger" style="margin-left: 10px;" :disabled="selectedIds.length === 0"
          @click="handleBatchDelete">批量删除</el-button>
      </div>
      <div v-if="hasPermission">
        <el-button type="warning" style="margin-left: 10px;" @click="handleResetUserPassword">重置用户密码</el-button>
      </div>
    </div>

    <el-table :data="userList" v-loading="loading" style="margin-top: 20px" stripe border
      @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" fixed="left" />
      <el-table-column prop="username" label="用户名" width="120" fixed="left" />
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
      <el-table-column prop="lastLoginTime" label="最后登录时间" width="200" />
      <el-table-column prop="disable" label="状态" width="100">
        <template #default="{ row }">
          <el-tag :type="row.disable === 0 ? 'success' : 'danger'">
            {{ formatStatus(row.disable) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="150">
        <template #default="{ row }">
          <el-button v-if="row.userTypeDm !== 3" :type="row.disable === 0 ? 'warning' : 'primary'" size="small"
            @click="handleToggleStatus(row)">
            {{ row.disable === 0 ? '禁用' : '启用' }}
          </el-button>
          <el-button v-if="row.userTypeDm !== 3" type="danger" size="small" @click="handleDelete(row)"
            style="margin-left: 10px">
            删除
          </el-button>
        </template>
      </el-table-column>
      <el-table-column label="管理员操作" width="150" v-if="hasPermission">
        <template #default="{ row }">
          <el-button v-if="row.userTypeDm !== 3" :type="row.userTypeDm === 2 ? 'warning' : 'primary'" size="small"
            @click="toggleSystemAdmin(row)">
            {{ row.userTypeDm === 2 ? '撤销系统管理员' : '设为系统管理员' }}
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-pagination v-model:current-page="pageNum" v-model:page-size="pageSize" :page-sizes="[10, 20, 50, 100]"
      :total="total" layout="total, sizes, prev, pager, next, jumper" @size-change="handleSizeChange"
      @current-change="handlePageChange" style="margin-top: 20px; justify-content: flex-end;" />
  </el-card>

  <!-- 新增用户对话框 -->
  <el-dialog v-model="addUserDialogVisible" title="新增用户" width="600px" :close-on-click-modal="false"
    @closed="resetAddUserForm">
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
          <el-upload :show-file-list="false" :before-upload="handleAvatarUpload" accept="image/*">
            <img v-if="addUserForm.userPic" :src="addUserForm.userPic" class="avatar" />
            <el-icon v-else class="avatar-uploader-icon">+</el-icon>
          </el-upload>
        </div>
      </el-form-item>

      <el-form-item label="生日">
        <el-date-picker v-model="addUserForm.birthday" type="date" placeholder="选择日期" style="width: 100%"
          format="YYYY-MM-DD" value-format="YYYY-MM-DD" />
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
.card-header {
  font-size: 18px;
  font-weight: bold;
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

/* 搜索记录弹层 */
.history-panel {
  margin: -4px 0;
}

.history-panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 4px 8px;
  border-bottom: 1px solid #ebeef5;
}

.history-panel-title {
  font-size: 13px;
  font-weight: bold;
  color: #606266;
}

.history-panel-list {
  max-height: 260px;
  overflow-y: auto;
  padding-top: 4px;
}

.history-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 8px;
  border-radius: 6px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.history-item:hover {
  background-color: #f5f7fa;
}

.history-item-icon {
  flex-shrink: 0;
  font-size: 14px;
  color: #909399;
}

.history-item-keyword {
  flex: 1;
  font-size: 14px;
  color: #303133;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.history-item-close {
  flex-shrink: 0;
  font-size: 14px;
  color: #c0c4cc;
  opacity: 0;
  transition: all 0.2s;
}

.history-item:hover .history-item-close {
  opacity: 1;
}

.history-item-close:hover {
  color: #f56c6c;
}
</style>
