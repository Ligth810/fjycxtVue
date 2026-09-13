<script setup>
import { ref, watch, onMounted } from 'vue'
import { Location } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getRegionPageList, exportRegionList, addRegion, getRegionById, updateRegionById, deleteRegionById, deleteRegionByIds, getDropdownData, getRegionTree } from '@/api/user/baseRegion'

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
const addDialogVisible = ref(false)
const editDialogVisible = ref(false)
const exportLoading = ref(false)

// 区域树弹窗
const treeDialogVisible = ref(false)
const treeLoading = ref(false)
const treeData = ref([])
const treeFilterText = ref('')
const treeRef = ref()

// 打开区域树弹窗并实时加载
const handleViewTree = async () => {
  treeDialogVisible.value = true
  treeFilterText.value = ''
  treeLoading.value = true
  try {
    const res = await getRegionTree()
    treeData.value = res.data.data
  } catch (error) {
    treeData.value = []
  } finally {
    treeLoading.value = false
  }
}

// 树节点过滤：节点名称命中即保留，命中节点的上级路径由el-tree自动展开保留
const filterNode = (value, data) => {
  if (!value) return true
  return (data.name || '').includes(value)
}

watch(treeFilterText, (val) => {
  treeRef.value && treeRef.value.filter(val)
})

const searchForm = ref({
  province: '',
  city: '',
  county: '',
  town: ''
})

const addForm = ref({
  province: '',
  city: '',
  county: '',
  town: '',
  url: ''
})

const editForm = ref({
  id: '',
  province: '',
  city: '',
  county: '',
  town: '',
  url: ''
})

const provinceOptions = ref([])
const cityOptions = ref([])
const countyOptions = ref([])
const townOptions = ref([])

const loadProvinces = async () => {
  const res = await getDropdownData('', '', '')
  const data = res.data.data
  if (data) {
    provinceOptions.value = data
  }
}

const loadCities = async () => {
  if (!searchForm.value.province) return
  const res = await getDropdownData(searchForm.value.province, '', '')
  const data = res.data.data
  if (data) {
    cityOptions.value = data
  }
}

const loadCounties = async () => {
  if (!searchForm.value.province || !searchForm.value.city) return
  const res = await getDropdownData(searchForm.value.province, searchForm.value.city, '')
  const data = res.data.data
  if (data) {
    countyOptions.value = data
  }
}

const loadTowns = async () => {
  if (!searchForm.value.province || !searchForm.value.city || !searchForm.value.county) return
  const res = await getDropdownData(searchForm.value.province, searchForm.value.city, searchForm.value.county)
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
    const res = await getRegionPageList({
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

// 导出区域列表
const handleExport = async () => {
  exportLoading.value = true
  try {
    const res = await exportRegionList({ ...searchForm.value })
    // 处理下载
    const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    // 解析后端返回的文件名
    const contentDisposition = res.headers['content-disposition']
    let filename = '区域列表.csv'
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
  } finally {
    exportLoading.value = false
  }
}

const handleAdd = () => {
  addForm.value = {
    province: '',
    city: '',
    county: '',
    town: '',
    url: ''
  }
  addDialogVisible.value = true
}

const handleAddSubmit = async () => {
  if (!addForm.value.province) {
    ElMessage.warning('请输入省')
    return
  }
  if (!addForm.value.city) {
    ElMessage.warning('请输入市')
    return
  }
  if (!addForm.value.county) {
    ElMessage.warning('请输入县')
    return
  }
  if (!addForm.value.town) {
    ElMessage.warning('请输入镇')
    return
  }
  if (!addForm.value.url) {
    ElMessage.warning('请输入URL')
    return
  }
  const res = await addRegion({ ...addForm.value })
  ElMessage.success(res.data.msg)
  addDialogVisible.value = false
  fetchDataList()
}

const handleEdit = async (row) => {
  const res = await getRegionById(row.id)
  const data = res.data.data
  if (data) {
    editForm.value = {
      id: data.id,
      province: data.province,
      city: data.city,
      county: data.county,
      town: data.town,
      url: data.url
    }
    editDialogVisible.value = true
  }
}

const handleEditSubmit = async () => {
  if (!editForm.value.url) {
    ElMessage.warning('请输入URL')
    return
  }
  const res = await updateRegionById({
    id: editForm.value.id,
    url: editForm.value.url
  })
  ElMessage.success(res.data.msg)
  editDialogVisible.value = false
  fetchDataList()
}

const handleDelete = (row) => {
  ElMessageBox.confirm(
    '此操作为危险操作，您确定执行吗？',
    '温馨提示',
    {
      confirmButtonText: '确认',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(async () => {
    const res = await deleteRegionById(row.id)
    ElMessage.success(res.data.msg)
    fetchDataList()
  }).catch(() => {
    // 用户取消删除，不做任何处理
  })
}

// 批量删除区域
const handleBatchDelete = () => {
  if (selectedIds.value.length === 0) {
    ElMessage.warning('请先选择要删除的区域')
    return
  }
  ElMessageBox.confirm(
    `确定要删除选中的 ${selectedIds.value.length} 个区域吗？`,
    '批量删除确认',
    {
      confirmButtonText: '确认',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(async () => {
    const res = await deleteRegionByIds(selectedIds.value)
    ElMessage.success(res.data.msg)
    // 如果当前页数据全部被删除且不是第一页，则跳转到上一页
    if (dataList.value.length === selectedIds.value.length && pageNum.value > 1) {
      pageNum.value--
    }
    fetchDataList()
  }).catch(() => {
    // 用户取消删除，不做任何处理
  })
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
        <span>区域管理</span>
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
            <el-button type="warning" :loading="exportLoading" @click="handleExport">导出</el-button>
            <el-button type="success" @click="handleAdd">新增</el-button>
            <el-button type="danger" :disabled="selectedIds.length === 0" @click="handleBatchDelete">批量删除</el-button>
            <el-button type="info" @click="handleViewTree">查看区域树</el-button>
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>

    <el-table :data="dataList" v-loading="loading" stripe border @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" />
      <el-table-column prop="province" label="省" min-width="120" />
      <el-table-column prop="city" label="市" min-width="120" />
      <el-table-column prop="county" label="县" min-width="120" />
      <el-table-column prop="town" label="区域" min-width="120" />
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
          <el-button type="primary" size="small" @click="handleEdit(row)">编辑</el-button>
          <el-button type="danger" size="small" @click="handleDelete(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-pagination v-model:current-page="pageNum" v-model:page-size="pageSize" :page-sizes="[10, 20, 50, 100]"
      :total="total" layout="total, sizes, prev, pager, next, jumper" @size-change="handleSizeChange"
      @current-change="handlePageChange" style="margin-top: 20px; justify-content: flex-end;" />
  </el-card>

  <el-dialog v-model="addDialogVisible" title="新增区域" width="600px" :close-on-click-modal="false">
    <el-form :model="addForm" label-width="100px">
      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="省">
            <el-input v-model="addForm.province" placeholder="请输入省" clearable />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="市">
            <el-input v-model="addForm.city" placeholder="请输入市" clearable />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="县">
            <el-input v-model="addForm.county" placeholder="请输入县" clearable />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="镇">
            <el-input v-model="addForm.town" placeholder="请输入镇" clearable />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row :gutter="20">
        <el-col :span="24">
          <el-form-item label="URL">
            <el-input v-model="addForm.url" placeholder="请输入URL" clearable />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
    <template #footer>
      <el-button @click="addDialogVisible = false">取消</el-button>
      <el-button type="primary" @click="handleAddSubmit">确定</el-button>
    </template>
  </el-dialog>

  <el-dialog v-model="editDialogVisible" title="修改区域" width="600px" :close-on-click-modal="false">
    <el-form :model="editForm" label-width="100px">
      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="省">
            <el-input v-model="editForm.province" disabled />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="市">
            <el-input v-model="editForm.city" disabled />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="县">
            <el-input v-model="editForm.county" disabled />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="镇">
            <el-input v-model="editForm.town" disabled />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row :gutter="20">
        <el-col :span="24">
          <el-form-item label="URL">
            <el-input v-model="editForm.url" placeholder="请输入URL" clearable />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
    <template #footer>
      <el-button @click="editDialogVisible = false">取消</el-button>
      <el-button type="primary" @click="handleEditSubmit">确定</el-button>
    </template>
  </el-dialog>

  <el-dialog v-model="treeDialogVisible" title="区域树（省 / 市 / 县 / 区域）" width="600px"
    :close-on-click-modal="false">
    <el-input v-model="treeFilterText" placeholder="输入关键字筛选区域" clearable style="margin-bottom: 12px" />
    <div v-loading="treeLoading" class="region-tree-wrapper">
      <el-tree v-if="treeData.length > 0" ref="treeRef" :data="treeData"
        :props="{ label: 'name', children: 'children' }" :filter-node-method="filterNode"
        highlight-current :expand-on-click-node="true" />
      <el-empty v-else-if="!treeLoading" description="暂无区域数据" :image-size="80" />
    </div>
    <template #footer>
      <el-button @click="treeDialogVisible = false">关闭</el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.card-header {
  font-size: 18px;
  font-weight: bold;
}

.region-tree-wrapper {
  max-height: 480px;
  overflow-y: auto;
  border: 1px solid var(--el-border-color-light);
  border-radius: 4px;
  padding: 8px;
}
</style>
