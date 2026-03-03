<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getUserList } from '@/api/user/user.js'

const userList = ref([])
const loading = ref(false)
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
            @click="handleToggleStatus(row)"
          >
            {{ row.disable === 0 ? '禁用' : '启用' }}
          </el-button>
          <el-button 
            type="danger" 
            size="small"
            @click="handleDelete(row)"
            style="margin-left: 10px"
          >
            删除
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
</style>
