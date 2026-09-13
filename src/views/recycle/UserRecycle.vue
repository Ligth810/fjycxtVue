<script setup>
import { ref, onMounted } from 'vue'
import { UserFilled } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getUserRecycleList } from '@/api/user/user.js'
import { deleteUserByAdmin, recoverUserByAdmin, deleteUsersByAdmin, recoverUsersByAdmin } from '@/api/admin/admin.js'

const userList = ref([])
const selectedIds = ref([])
const loading = ref(false)

// 多选变化
const handleSelectionChange = (selection) => {
  selectedIds.value = selection.map(item => item.id)
}
const total = ref(0)
const pageNum = ref(1)
const pageSize = ref(10)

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
    const res = await getUserRecycleList(params)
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

const handlePageChange = (val) => {
  pageNum.value = val
  fetchUserList()
}

const handleSizeChange = (val) => {
  pageSize.value = val
  pageNum.value = 1
  fetchUserList()
}

const handleRecover = async (row) => {
  await ElMessageBox.confirm(
    `确定要恢复用户「${row.username}」吗？`,
    '提示',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  )
  const res = await recoverUserByAdmin(row.id)
  ElMessage.success(res.data.msg || '恢复用户成功')
  fetchUserList()
}

const handleDelete = async (row) => {
  await ElMessageBox.confirm(
    `确定要彻底删除用户「${row.username}」吗？删除后无法恢复！`,
    '警告',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'danger'
    }
  )
  const res = await deleteUserByAdmin(row.id)
  ElMessage.success(res.data.msg || '彻底删除用户成功')
  fetchUserList()
}

// 批量恢复用户
const handleBatchRecover = async () => {
  if (selectedIds.value.length === 0) {
    ElMessage.warning('请先选择要恢复的用户')
    return
  }
  await ElMessageBox.confirm(
    `确定要恢复选中的 ${selectedIds.value.length} 个用户吗？`,
    '批量恢复确认',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  )
  const res = await recoverUsersByAdmin(selectedIds.value)
  ElMessage.success(res.data.msg || '批量恢复成功')
  // 如果当前页数据全部被恢复且不是第一页，则跳转到上一页
  if (userList.value.length === selectedIds.value.length && pageNum.value > 1) {
    pageNum.value--
  }
  fetchUserList()
}

// 批量彻底删除用户
const handleBatchDelete = async () => {
  if (selectedIds.value.length === 0) {
    ElMessage.warning('请先选择要删除的用户')
    return
  }
  await ElMessageBox.confirm(
    `确定要彻底删除选中的 ${selectedIds.value.length} 个用户吗？删除后无法恢复！`,
    '批量删除确认',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'danger'
    }
  )
  const res = await deleteUsersByAdmin(selectedIds.value)
  ElMessage.success(res.data.msg || '批量删除成功')
  // 如果当前页数据全部被删除且不是第一页，则跳转到上一页
  if (userList.value.length === selectedIds.value.length && pageNum.value > 1) {
    pageNum.value--
  }
  fetchUserList()
}

onMounted(() => {
  fetchUserList()
})
</script>

<template>
  <el-card>
    <template #header>
      <div class="card-header">
        <el-icon class="header-icon"><UserFilled /></el-icon>
        <span>用户数据回收</span>
      </div>
    </template>

    <el-form :model="searchForm">
      <el-row :gutter="20">
        <el-col :span="8">
          <el-form-item label="关键字">
            <el-input v-model="searchForm.keyword" placeholder="请输入用户名或昵称" clearable />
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
            <el-button type="success" :disabled="selectedIds.length === 0" @click="handleBatchRecover">批量恢复</el-button>
            <el-button type="danger" :disabled="selectedIds.length === 0" @click="handleBatchDelete">批量删除</el-button>
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>

    <el-table :data="userList" v-loading="loading" style="margin-top: 20px" stripe border
      @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" />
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
      <el-table-column label="操作" width="200">
        <template #default="{ row }">
          <el-button type="primary" size="small" @click="handleRecover(row)">
            恢复
          </el-button>
          <el-button type="danger" size="small" @click="handleDelete(row)" style="margin-left: 10px">
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-pagination v-model:current-page="pageNum" v-model:page-size="pageSize" :page-sizes="[10, 20, 50, 100]"
      :total="total" layout="total, sizes, prev, pager, next, jumper" @size-change="handleSizeChange"
      @current-change="handlePageChange" style="margin-top: 20px; justify-content: flex-end;" />
  </el-card>
</template>

<style scoped>
.card-header {
  font-size: 18px;
  font-weight: bold;
}
</style>
