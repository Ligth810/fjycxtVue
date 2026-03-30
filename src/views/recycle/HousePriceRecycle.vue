<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getFjRecyclePageList, getDropdownData, CdDeleteFj, recoverFj } from '@/api/admin/fj.js'

const dataList = ref([])
const loading = ref(false)
const total = ref(0)
const pageNum = ref(1)
const pageSize = ref(10)

const searchForm = ref({
  province: '',
  city: '',
  county: '',
  town: '',
  startTime: '',
  endTime: ''
})

const provinceOptions = ref([])
const cityOptions = ref([])
const countyOptions = ref([])
const townOptions = ref([])

const loadProvinces = async () => {
  try {
    const res = await getDropdownData('', '', '')
    let data = null
    data = res.data.data
    if (data) {
      provinceOptions.value = data
    }
  } catch (error) {
    console.error('获取省份列表失败:', error)
  }
}

const loadCities = async () => {
  if (!searchForm.value.province) return

  try {
    const res = await getDropdownData(searchForm.value.province, '', '')
    let data = null
    data = res.data.data
    if (data) {
      cityOptions.value = data
    }
  } catch (error) {
    console.error('获取城市列表失败:', error)
  }
}

const loadCounties = async () => {
  if (!searchForm.value.province || !searchForm.value.city) return

  try {
    const res = await getDropdownData(searchForm.value.province, searchForm.value.city, '')
    let data = null
    data = res.data.data
    if (data) {
      countyOptions.value = data
    }
  } catch (error) {
    console.error('获取区县列表失败:', error)
  }
}

const loadTowns = async () => {
  if (!searchForm.value.province || !searchForm.value.city || !searchForm.value.county) return

  try {
    const res = await getDropdownData(searchForm.value.province, searchForm.value.city, searchForm.value.county)
    let data = null
    data = res.data.data
    if (data) {
      townOptions.value = data
    }
  } catch (error) {
    console.error('获取区域列表失败:', error)
  }
}

const handleProvinceChange = () => {
  searchForm.value.city = ''
  searchForm.value.county = ''
  searchForm.value.town = ''
  cityOptions.value = []
  countyOptions.value = []
  townOptions.value = []
  if (searchForm.value.province) {
    loadCities()
  }
  pageNum.value = 1
  fetchDataList()
}

const handleCityChange = () => {
  searchForm.value.county = ''
  searchForm.value.town = ''
  countyOptions.value = []
  townOptions.value = []
  if (searchForm.value.city) {
    loadCounties()
  }
  pageNum.value = 1
  fetchDataList()
}

const handleCountyChange = () => {
  searchForm.value.town = ''
  townOptions.value = []
  if (searchForm.value.county) {
    loadTowns()
  }
  pageNum.value = 1
  fetchDataList()
}

const handleTownChange = () => {
  pageNum.value = 1
  fetchDataList()
}

const fetchDataList = async () => {
  loading.value = true
  try {
    const res = await getFjRecyclePageList({
      ...searchForm.value,
      pageNum: pageNum.value,
      pageSize: pageSize.value
    })

    console.log('获取房价回收站数据响应:', res)

    let data = null
    data = res.data.data

    if (data && data.records) {
      dataList.value = data.records
      total.value = data.total
    } else {
      dataList.value = []
      total.value = 0
    }
  } catch (error) {
    console.error('获取房价回收站数据错误:', error)
    ElMessage.error('获取房价回收站数据失败')
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  console.log('搜索条件:', searchForm.value)
  pageNum.value = 1
  fetchDataList()
}

const handleReset = () => {
  searchForm.value = {
    province: '',
    city: '',
    county: '',
    town: '',
    startTime: '',
    endTime: ''
  }
  cityOptions.value = []
  countyOptions.value = []
  townOptions.value = []
  pageNum.value = 1
  fetchDataList()
}

const handleRecover = async (row) => {
  try {
    await ElMessageBox.confirm(
      `确定要恢复房价数据「${row.province}-${row.city}-${row.county}-${row.town}-${row.year}年${row.month}月」吗？`,
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    const res = await recoverFj(row.id)

    if (res.data && res.data.code === 0) {
      ElMessage.success(res.data.msg || '恢复成功')
      fetchDataList()
    } else if (res.data && res.data.msg) {
      ElMessage.error(res.data.msg)
    } else {
      ElMessage.error('恢复失败')
    }
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error(error.response?.data?.msg || '恢复失败，请稍后重试')
    }
  }
}

const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm(
      `确定要彻底删除房价数据「${row.province}-${row.city}-${row.county}-${row.town}-${row.year}年${row.month}月」吗？删除后无法恢复！`,
      '警告',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'danger'
      }
    )

    const res = await CdDeleteFj(row.id)

    if (res.data && res.data.code === 0) {
      ElMessage.success(res.data.msg || '删除成功')
      fetchDataList()
    } else if (res.data && res.data.msg) {
      ElMessage.error(res.data.msg)
    } else {
      ElMessage.error('删除失败')
    }
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error(error.response?.data?.msg || '删除失败，请稍后重试')
    }
  }
}

const handlePageChange = (val) => {
  pageNum.value = val
  fetchDataList()
}

const handleSizeChange = (val) => {
  pageSize.value = val
  pageNum.value = 1
  fetchDataList()
}

onMounted(() => {
  loadProvinces()
  fetchDataList()
})
</script>

<template>
  <el-card>
    <template #header>
      <div class="card-header">
        <span>房价数据回收</span>
      </div>
    </template>

    <el-form :model="searchForm">
      <el-row :gutter="20">
        <el-col :span="6">
          <el-form-item label="省">
            <el-select v-model="searchForm.province" placeholder="请选择省" clearable @change="handleProvinceChange">
              <el-option v-for="item in provinceOptions" :key="item" :label="item" :value="item" />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="6">
          <el-form-item label="市">
            <el-select v-model="searchForm.city" placeholder="请选择市" clearable :disabled="!searchForm.province"
              @change="handleCityChange">
              <el-option v-for="item in cityOptions" :key="item" :label="item" :value="item" />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="6">
          <el-form-item label="县">
            <el-select v-model="searchForm.county" placeholder="请选择县" clearable
              :disabled="!searchForm.province || !searchForm.city" @change="handleCountyChange">
              <el-option v-for="item in countyOptions" :key="item" :label="item" :value="item" />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="6">
          <el-form-item label="区域">
            <el-select v-model="searchForm.town" placeholder="请选择区域" clearable
              :disabled="!searchForm.province || !searchForm.city || !searchForm.county" @change="handleTownChange">
              <el-option v-for="item in townOptions" :key="item" :label="item" :value="item" />
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>
      <el-row :gutter="20">
        <el-col :span="6">
          <el-form-item label="开始时间">
            <el-date-picker v-model="searchForm.startTime" type="month" placeholder="选择开始时间" value-format="YYYY-MM"
              :clearable="true" />
          </el-form-item>
        </el-col>
        <el-col :span="6">
          <el-form-item label="结束时间">
            <el-date-picker v-model="searchForm.endTime" type="month" placeholder="选择结束时间" value-format="YYYY-MM"
              :clearable="true" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item>
            <el-button type="primary" @click="handleSearch">搜索</el-button>
            <el-button @click="handleReset">重置</el-button>
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
    <el-table :data="dataList" v-loading="loading" stripe border>
      <el-table-column prop="province" label="省" width="120" />
      <el-table-column prop="city" label="市" width="120" />
      <el-table-column prop="county" label="县" width="120" />
      <el-table-column prop="town" label="区域" width="120" />
      <el-table-column prop="year" label="年份" width="100" />
      <el-table-column prop="month" label="月份" width="100" />
      <el-table-column prop="price" label="价格" width="120" />
      <el-table-column prop="changeRate" label="涨幅" width="120">
        <template #default="{ row }">
          <span :style="{ color: row.changeRate > 0 ? '#f56c6c' : row.changeRate < 0 ? '#67c23a' : '#909399' }">
            {{ row.changeRate ? (row.changeRate > 0 ? '+' : '') + row.changeRate + '%' : '-' }}
          </span>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="200" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" size="small" @click="handleRecover(row)">恢复</el-button>
          <el-button type="danger" size="small" @click="handleDelete(row)" style="margin-left: 10px">彻底删除</el-button>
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
