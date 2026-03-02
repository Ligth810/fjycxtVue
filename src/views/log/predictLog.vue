<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getLogPageList } from '@/api/user/log.js'

const logList = ref([])
const loading = ref(false)
const total = ref(0)
const pageNum = ref(1)
const pageSize = ref(10)
const keyword = ref('')

const fetchLogList = async () => {
  loading.value = true
  try {
    const res = await getLogPageList({
      type: 'predict',
      keyword: keyword.value,
      pageNum: pageNum.value,
      pageSize: pageSize.value
    })
    
    console.log('完整响应:', res)
    console.log('res.data:', res.data)
    
    let data = null
    if (res.data && res.data.records) {
      data = res.data
    } else if (res.data && res.data.data && res.data.data.records) {
      data = res.data.data
    } else if (res.records) {
      data = res
    }
    
    if (data && data.records) {
      logList.value = data.records
      total.value = data.total
    } else {
      logList.value = []
      total.value = 0
    }
  } catch (error) {
    console.error('获取日志错误:', error)
    ElMessage.error('获取日志列表失败')
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pageNum.value = 1
  fetchLogList()
}

const handlePageChange = (val) => {
  pageNum.value = val
  fetchLogList()
}

const handleSizeChange = (val) => {
  pageSize.value = val
  pageNum.value = 1
  fetchLogList()
}

onMounted(() => {
  fetchLogList()
})
</script>

<template>
  <el-card class="log-card">
    <template #header>
      <div class="card-header">
        <span>预测日志</span>
      </div>
    </template>
    
    <div class="search-container">
      <el-input 
        v-model="keyword" 
        placeholder="请输入关键字搜索" 
        style="width: 300px"
        clearable
        @keyup.enter="handleSearch"
      />
      <el-button type="primary" @click="handleSearch" style="margin-left: 10px">搜索</el-button>
    </div>
    
    <el-table 
      :data="logList" 
      v-loading="loading" 
      style="margin-top: 20px"
      stripe
      border
    >
      <el-table-column prop="time" label="时间" width="200" />
      <el-table-column prop="username" label="用户名" width="150" />
      <el-table-column prop="userTypeName" label="用户类型名称" width="150" />
      <el-table-column prop="event" label="事件" />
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
.log-card {
  margin: 20px;
}

.card-header {
  font-size: 18px;
  font-weight: bold;
}

.search-container {
  display: flex;
  align-items: center;
}
</style>
