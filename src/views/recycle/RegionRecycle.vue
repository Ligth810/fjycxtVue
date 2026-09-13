<script setup>
import { ref, onMounted } from 'vue'
import { Location } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getRecycleRegionPageList, recoverRegionById, recoverRegionByIds, cddeleteRegionById, cddeleteRegionByIds, getRecycleDropdownData } from '@/api/user/baseRegion'

const dataList = ref([])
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
  province: '',
  city: '',
  county: '',
  town: ''
})

const provinceOptions = ref([])
const cityOptions = ref([])
const countyOptions = ref([])
const townOptions = ref([])

const loadProvinces = async () => {
  const res = await getRecycleDropdownData('', '', '')
  const data = res.data.data
  if (data) {
    provinceOptions.value = data
  }
}

const loadCities = async () => {
  if (!searchForm.value.province) return
  const res = await getRecycleDropdownData(searchForm.value.province, '', '')
  const data = res.data.data
  if (data) {
    cityOptions.value = data
  }
}

const loadCounties = async () => {
  if (!searchForm.value.province || !searchForm.value.city) return
  const res = await getRecycleDropdownData(searchForm.value.province, searchForm.value.city, '')
  const data = res.data.data
  if (data) {
    countyOptions.value = data
  }
}

const loadTowns = async () => {
  if (!searchForm.value.province || !searchForm.value.city || !searchForm.value.county) return
  const res = await getRecycleDropdownData(searchForm.value.province, searchForm.value.city, searchForm.value.county)
  const data = res.data.data
  if (data) {
    townOptions.value = data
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
    const res = await getRecycleRegionPageList({
      ...searchForm.value,
      pageNum: pageNum.value,
      pageSize: pageSize.value
    })
    const data = res.data.data
    if (data && data.records) {
      dataList.value = data.records
      total.value = data.total
    } else {
      dataList.value = []
      total.value = 0
    }
  } finally {
    loading.value = false
  }
}

const handleReset = () => {
  searchForm.value = {
    province: '',
    city: '',
    county: '',
    town: ''
  }
  cityOptions.value = []
  countyOptions.value = []
  townOptions.value = []
  pageNum.value = 1
  fetchDataList()
}

const handleRecover = async (row) => {
  await ElMessageBox.confirm(
    `确定要恢复区域「${row.province}-${row.city}-${row.county}-${row.town}」吗？`,
    '提示',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  )
  const res = await recoverRegionById(row.id)
  ElMessage.success(res.data.msg)
  fetchDataList()
}

const handleDelete = async (row) => {
  await ElMessageBox.confirm(
    `确定要彻底删除区域「${row.province}-${row.city}-${row.county}-${row.town}」吗？删除后无法恢复！`,
    '警告',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'danger'
    }
  )
  const res = await cddeleteRegionById(row.id)
  ElMessage.success(res.data.msg)
  fetchDataList()
}

// 批量恢复区域
const handleBatchRecover = async () => {
  if (selectedIds.value.length === 0) {
    ElMessage.warning('请先选择要恢复的区域')
    return
  }
  await ElMessageBox.confirm(
    `确定要恢复选中的 ${selectedIds.value.length} 个区域吗？`,
    '批量恢复确认',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  )
  const res = await recoverRegionByIds(selectedIds.value)
  ElMessage.success(res.data.msg)
  // 如果当前页数据全部被恢复且不是第一页，则跳转到上一页
  if (dataList.value.length === selectedIds.value.length && pageNum.value > 1) {
    pageNum.value--
  }
  fetchDataList()
}

// 批量永久删除区域
const handleBatchDelete = async () => {
  if (selectedIds.value.length === 0) {
    ElMessage.warning('请先选择要删除的区域')
    return
  }
  await ElMessageBox.confirm(
    `确定要彻底删除选中的 ${selectedIds.value.length} 个区域吗？删除后无法恢复！`,
    '批量删除确认',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'danger'
    }
  )
  const res = await cddeleteRegionByIds(selectedIds.value)
  ElMessage.success(res.data.msg)
  // 如果当前页数据全部被删除且不是第一页，则跳转到上一页
  if (dataList.value.length === selectedIds.value.length && pageNum.value > 1) {
    pageNum.value--
  }
  fetchDataList()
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
        <el-icon class="header-icon"><Location /></el-icon>
        <span>区域数据回收</span>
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
        <el-col :span="24">
          <el-form-item>
            <el-button @click="handleReset">重置</el-button>
            <el-button type="success" :disabled="selectedIds.length === 0" @click="handleBatchRecover">批量恢复</el-button>
            <el-button type="danger" :disabled="selectedIds.length === 0" @click="handleBatchDelete">批量删除</el-button>
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
    <el-table :data="dataList" v-loading="loading" stripe border @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" />
      <el-table-column prop="province" label="省" width="120" />
      <el-table-column prop="city" label="市" width="120" />
      <el-table-column prop="county" label="县" width="120" />
      <el-table-column prop="town" label="区域" width="120" />
      <el-table-column prop="url" label="URL" min-width="240" show-overflow-tooltip>
        <template #default="{ row }">
          <el-link v-if="row.url" type="primary" :href="row.url" target="_blank" rel="noopener">
            {{ row.url }}
          </el-link>
          <span v-else>-</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="200" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" size="small" @click="handleRecover(row)">恢复</el-button>
          <el-button type="danger" size="small" @click="handleDelete(row)" style="margin-left: 10px">删除</el-button>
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
