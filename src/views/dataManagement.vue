<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getFjPageList, getDropdownData, addFj, getFj, updateFj, deleteFj } from '@/api/admin/fj.js'

const dataList = ref([])
const loading = ref(false)
const total = ref(0)
const pageNum = ref(1)
const pageSize = ref(10)
const dialogVisible = ref(false)
const editDialogVisible = ref(false)

const searchForm = ref({
  province: '',
  city: '',
  county: '',
  town: '',
  startTime: '',
  endTime: ''
})

const addForm = ref({
  province: '',
  city: '',
  county: '',
  town: '',
  year: '',
  month: '',
  price: '',
  changeRate: ''
})

const editForm = ref({
  id: '',
  province: '',
  city: '',
  county: '',
  town: '',
  year: '',
  month: '',
  price: '',
  changeRate: ''
})

const addProvinceOptions = ref([])
const addCityOptions = ref([])
const addCountyOptions = ref([])
const addTownOptions = ref([])

const provinceOptions = ref([])
const cityOptions = ref([])
const countyOptions = ref([])
const townOptions = ref([])

const loadProvinces = async () => {
  try {
    const res = await getDropdownData('', '', '')
    console.log('获取省份响应:', res)
    
    let data = null
    if (Array.isArray(res)) {
      data = res
    } else if (res.data && Array.isArray(res.data)) {
      data = res.data
    } else if (res.data && res.data.data && Array.isArray(res.data.data)) {
      data = res.data.data
    }
    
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
    console.log('获取城市响应:', res)
    
    let data = null
    if (Array.isArray(res)) {
      data = res
    } else if (res.data && Array.isArray(res.data)) {
      data = res.data
    } else if (res.data && res.data.data && Array.isArray(res.data.data)) {
      data = res.data.data
    }
    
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
    console.log('获取区县响应:', res)
    
    let data = null
    if (Array.isArray(res)) {
      data = res
    } else if (res.data && Array.isArray(res.data)) {
      data = res.data
    } else if (res.data && res.data.data && Array.isArray(res.data.data)) {
      data = res.data.data
    }
    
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
    console.log('获取区域响应:', res)
    
    let data = null
    if (Array.isArray(res)) {
      data = res
    } else if (res.data && Array.isArray(res.data)) {
      data = res.data
    } else if (res.data && res.data.data && Array.isArray(res.data.data)) {
      data = res.data.data
    }
    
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
    const res = await getFjPageList({
      ...searchForm.value,
      pageNum: pageNum.value,
      pageSize: pageSize.value
    })
    
    console.log('获取房价数据响应:', res)
    
    let data = null
    if (res.data && res.data.records) {
      data = res.data
    } else if (res.data && res.data.data && res.data.data.records) {
      data = res.data.data
    } else if (res.records) {
      data = res
    }
    
    if (data && data.records) {
      dataList.value = data.records
      total.value = data.total
    } else {
      dataList.value = []
      total.value = 0
    }
  } catch (error) {
    console.error('获取房价数据错误:', error)
    ElMessage.error('获取房价数据失败')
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

const loadAddProvinces = async () => {
  try {
    const res = await getDropdownData('', '', '')
    console.log('获取添加省份响应:', res)
    
    let data = null
    if (Array.isArray(res)) {
      data = res
    } else if (res.data && Array.isArray(res.data)) {
      data = res.data
    } else if (res.data && res.data.data && Array.isArray(res.data.data)) {
      data = res.data.data
    }
    
    if (data) {
      addProvinceOptions.value = data
    }
  } catch (error) {
    console.error('获取添加省份列表失败:', error)
  }
}

const loadAddCities = async () => {
  if (!addForm.value.province) return
  
  try {
    const res = await getDropdownData(addForm.value.province, '', '')
    console.log('获取添加城市响应:', res)
    
    let data = null
    if (Array.isArray(res)) {
      data = res
    } else if (res.data && Array.isArray(res.data)) {
      data = res.data
    } else if (res.data && res.data.data && Array.isArray(res.data.data)) {
      data = res.data.data
    }
    
    if (data) {
      addCityOptions.value = data
    }
  } catch (error) {
    console.error('获取添加城市列表失败:', error)
  }
}

const loadAddCounties = async () => {
  if (!addForm.value.province || !addForm.value.city) return
  
  try {
    const res = await getDropdownData(addForm.value.province, addForm.value.city, '')
    console.log('获取添加区县响应:', res)
    
    let data = null
    if (Array.isArray(res)) {
      data = res
    } else if (res.data && Array.isArray(res.data)) {
      data = res.data
    } else if (res.data && res.data.data && Array.isArray(res.data.data)) {
      data = res.data.data
    }
    
    if (data) {
      addCountyOptions.value = data
    }
  } catch (error) {
    console.error('获取添加区县列表失败:', error)
  }
}

const loadAddTowns = async () => {
  if (!addForm.value.province || !addForm.value.city || !addForm.value.county) return
  
  try {
    const res = await getDropdownData(addForm.value.province, addForm.value.city, addForm.value.county)
    console.log('获取添加区域响应:', res)
    
    let data = null
    if (Array.isArray(res)) {
      data = res
    } else if (res.data && Array.isArray(res.data)) {
      data = res.data
    } else if (res.data && res.data.data && Array.isArray(res.data.data)) {
      data = res.data.data
    }
    
    if (data) {
      addTownOptions.value = data
    }
  } catch (error) {
    console.error('获取添加区域列表失败:', error)
  }
}

const handleAddProvinceChange = () => {
  addForm.value.city = ''
  addForm.value.county = ''
  addForm.value.town = ''
  addCityOptions.value = []
  addCountyOptions.value = []
  addTownOptions.value = []
  if (addForm.value.province) {
    loadAddCities()
  }
}

const handleAddCityChange = () => {
  addForm.value.county = ''
  addForm.value.town = ''
  addCountyOptions.value = []
  addTownOptions.value = []
  if (addForm.value.city) {
    loadAddCounties()
  }
}

const handleAddCountyChange = () => {
  addForm.value.town = ''
  addTownOptions.value = []
  if (addForm.value.county) {
    loadAddTowns()
  }
}

const handleAddSubmit = async () => {
  if (!addForm.value.province) {
    ElMessage.warning('请选择省')
    return
  }
  if (!addForm.value.city) {
    ElMessage.warning('请选择市')
    return
  }
  if (!addForm.value.county) {
    ElMessage.warning('请选择县')
    return
  }
  if (!addForm.value.town) {
    ElMessage.warning('请选择区域')
    return
  }
  if (!addForm.value.year) {
    ElMessage.warning('请选择年份')
    return
  }
  if (!addForm.value.month) {
    ElMessage.warning('请选择月份')
    return
  }
  if (!addForm.value.price) {
    ElMessage.warning('请输入房价')
    return
  }
  if (addForm.value.changeRate === '' || addForm.value.changeRate === null) {
    ElMessage.warning('请输入涨幅')
    return
  }
  
  try {
    const res = await addFj({
      province: addForm.value.province,
      city: addForm.value.city,
      county: addForm.value.county,
      town: addForm.value.town,
      year: parseInt(addForm.value.year),
      month: parseInt(addForm.value.month),
      price: parseInt(addForm.value.price),
      changeRate: parseFloat(addForm.value.changeRate)
    })
    
    console.log('添加响应:', res)
    
    if (res.data && res.data.code === 0) {
      ElMessage.success(res.data.msg || '添加成功')
      dialogVisible.value = false
      fetchDataList()
    } else if (res.data && res.data.msg) {
      ElMessage.error(res.data.msg)
    } else if (res.msg) {
      ElMessage.error(res.msg)
    } else {
      ElMessage.error('添加失败')
    }
  } catch (error) {
    console.error('添加失败:', error)
    if (error.msg) {
      ElMessage.error(error.msg)
    } else if (error.message) {
      ElMessage.error(error.message)
    } else {
      ElMessage.error('添加失败')
    }
  }
}

const handleAdd = () => {
  dialogVisible.value = true
  addForm.value = {
    province: '',
    city: '',
    county: '',
    town: '',
    year: '',
    month: '',
    price: '',
    changeRate: ''
  }
  addCityOptions.value = []
  addCountyOptions.value = []
  addTownOptions.value = []
  loadAddProvinces()
}

const handleEdit = async (row) => {
  try {
    const res = await getFj(row.id)
    console.log('获取详情响应:', res)
    
    let data = null
    if (res.data && res.data.id) {
      data = res.data
    } else if (res.id) {
      data = res
    }
    
    if (data) {
      editForm.value = {
        id: data.id,
        province: data.province,
        city: data.city,
        county: data.county,
        town: data.town,
        year: data.year,
        month: data.month,
        price: data.price,
        changeRate: data.changeRate
      }
      editDialogVisible.value = true
    }
  } catch (error) {
    console.error('获取详情失败:', error)
    ElMessage.error('获取详情失败')
  }
}

const handleEditSubmit = async () => {
  if (!editForm.value.price) {
    ElMessage.warning('请输入房价')
    return
  }
  if (editForm.value.changeRate === '' || editForm.value.changeRate === null) {
    ElMessage.warning('请输入涨幅')
    return
  }
  
  try {
    const res = await updateFj({
      id: editForm.value.id,
      price: parseInt(editForm.value.price),
      changeRate: parseFloat(editForm.value.changeRate)
    })
    
    console.log('修改响应:', res)
    
    if (res.data && res.data.code === 0) {
      ElMessage.success(res.data.msg || '修改成功')
      editDialogVisible.value = false
      fetchDataList()
    } else if (res.data && res.data.msg) {
      ElMessage.error(res.data.msg)
    } else if (res.msg) {
      ElMessage.error(res.msg)
    } else {
      ElMessage.error('修改失败')
    }
  } catch (error) {
    console.error('修改失败:', error)
    if (error.msg) {
      ElMessage.error(error.msg)
    } else if (error.message) {
      ElMessage.error(error.message)
    } else {
      ElMessage.error('修改失败')
    }
  }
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
    try {
      const res = await deleteFj(row.id)
      
      console.log('删除响应:', res)
      
      if (res.data && res.data.code === 0) {
        ElMessage.success(res.data.msg || '删除成功')
        fetchDataList()
      } else if (res.data && res.data.msg) {
        ElMessage.error(res.data.msg)
      } else if (res.msg) {
        ElMessage.error(res.msg)
      } else {
        ElMessage.error('删除失败')
      }
    } catch (error) {
      console.error('删除失败:', error)
      if (error.msg) {
        ElMessage.error(error.msg)
      } else if (error.message) {
        ElMessage.error(error.message)
      } else {
        ElMessage.error('删除失败')
      }
    }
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
  <el-card class="data-card">
    <template #header>
      <div class="card-header">
        <span>房价数据管理</span>
      </div>
    </template>
    
    <el-form :model="searchForm" class="search-form">
      <el-row :gutter="20">
        <el-col :span="6">
          <el-form-item label="省">
            <el-select 
              v-model="searchForm.province" 
              placeholder="请选择省" 
              clearable
              @change="handleProvinceChange"
            >
              <el-option 
                v-for="item in provinceOptions" 
                :key="item" 
                :label="item" 
                :value="item"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="6">
          <el-form-item label="市">
            <el-select 
              v-model="searchForm.city" 
              placeholder="请选择市" 
              clearable
              :disabled="!searchForm.province"
              @change="handleCityChange"
            >
              <el-option 
                v-for="item in cityOptions" 
                :key="item" 
                :label="item" 
                :value="item"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="6">
          <el-form-item label="县">
            <el-select 
              v-model="searchForm.county" 
              placeholder="请选择县" 
              clearable
              :disabled="!searchForm.province || !searchForm.city"
              @change="handleCountyChange"
            >
              <el-option 
                v-for="item in countyOptions" 
                :key="item" 
                :label="item" 
                :value="item"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="6">
          <el-form-item label="区域">
            <el-select 
              v-model="searchForm.town" 
              placeholder="请选择区域" 
              clearable
              :disabled="!searchForm.province || !searchForm.city || !searchForm.county"
              @change="handleTownChange"
            >
              <el-option 
                v-for="item in townOptions" 
                :key="item" 
                :label="item" 
                :value="item"
              />
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>
      <el-row :gutter="20">
        <el-col :span="6">
          <el-form-item label="开始时间">
            <el-date-picker 
              v-model="searchForm.startTime"
              type="month" 
              placeholder="选择开始时间" 
              value-format="YYYY-MM"
              :clearable="true"
            />
          </el-form-item>
        </el-col>
        <el-col :span="6">
          <el-form-item label="结束时间">
            <el-date-picker 
              v-model="searchForm.endTime"
              type="month" 
              placeholder="选择结束时间" 
              value-format="YYYY-MM"
              :clearable="true"
            />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item>
            <el-button type="primary" @click="handleSearch">搜索</el-button>
            <el-button @click="handleReset">重置</el-button>
            <el-button type="success" @click="handleAdd">添加</el-button>
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
    <el-table 
      :data="dataList" 
      v-loading="loading" 
      style="margin-top: 20px"
      stripe
      border
    >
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
          <el-button type="primary" size="small" @click="handleEdit(row)">编辑</el-button>
          <el-button type="danger" size="small" @click="handleDelete(row)">删除</el-button>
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
  
  <el-dialog 
    v-model="dialogVisible" 
    title="添加房价数据" 
    width="600px"
    :close-on-click-modal="false"
  >
    <el-form :model="addForm" label-width="100px">
      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="省">
            <el-select 
              v-model="addForm.province" 
              placeholder="请选择省" 
              style="width: 100%"
              @change="handleAddProvinceChange"
            >
              <el-option 
                v-for="item in addProvinceOptions" 
                :key="item" 
                :label="item" 
                :value="item"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="市">
            <el-select 
              v-model="addForm.city" 
              placeholder="请选择市" 
              style="width: 100%"
              :disabled="!addForm.province"
              @change="handleAddCityChange"
            >
              <el-option 
                v-for="item in addCityOptions" 
                :key="item" 
                :label="item" 
                :value="item"
              />
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>
      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="县">
            <el-select 
              v-model="addForm.county" 
              placeholder="请选择县" 
              style="width: 100%"
              :disabled="!addForm.province || !addForm.city"
              @change="handleAddCountyChange"
            >
              <el-option 
                v-for="item in addCountyOptions" 
                :key="item" 
                :label="item" 
                :value="item"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="区域">
            <el-select 
              v-model="addForm.town" 
              placeholder="请选择区域" 
              style="width: 100%"
              :disabled="!addForm.province || !addForm.city || !addForm.county"
            >
              <el-option 
                v-for="item in addTownOptions" 
                :key="item" 
                :label="item" 
                :value="item"
              />
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>
      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="年份">
            <el-select 
              v-model="addForm.year" 
              placeholder="请选择年份" 
              style="width: 100%"
            >
              <el-option 
                v-for="year in 20" 
                :key="year" 
                :label="2020 + year - 1" 
                :value="2020 + year - 1"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="月份">
            <el-select 
              v-model="addForm.month" 
              placeholder="请选择月份" 
              style="width: 100%"
            >
              <el-option 
                v-for="month in 12" 
                :key="month" 
                :label="month + '月'" 
                :value="month"
              />
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>
      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="房价">
            <el-input-number 
              v-model="addForm.price" 
              :min="0" 
              :precision="0"
              placeholder="请输入房价" 
              style="width: 100%"
            />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="涨幅">
            <el-input-number 
              v-model="addForm.changeRate" 
              :step="0.1"
              :precision="2"
              placeholder="请输入涨幅" 
              style="width: 100%"
            />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
    <template #footer>
      <el-button @click="dialogVisible = false">取消</el-button>
      <el-button type="primary" @click="handleAddSubmit">确定</el-button>
    </template>
  </el-dialog>
  
  <el-dialog 
    v-model="editDialogVisible" 
    title="修改房价数据" 
    width="600px"
    :close-on-click-modal="false"
  >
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
          <el-form-item label="区域">
            <el-input v-model="editForm.town" disabled />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="年份">
            <el-input :value="editForm.year" disabled />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="月份">
            <el-input :value="editForm.month + '月'" disabled />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="房价">
            <el-input-number 
              v-model="editForm.price" 
              :min="0" 
              :precision="0"
              placeholder="请输入房价" 
              style="width: 100%"
            />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="涨幅">
            <el-input-number 
              v-model="editForm.changeRate" 
              :step="0.1"
              :precision="2"
              placeholder="请输入涨幅" 
              style="width: 100%"
            />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
    <template #footer>
      <el-button @click="editDialogVisible = false">取消</el-button>
      <el-button type="primary" @click="handleEditSubmit">确定</el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.data-card {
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
