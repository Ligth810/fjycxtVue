<script setup>
import { ref, onMounted } from 'vue'
import { getDataTotal, getProvinceTotal, getCityTotal, getCountyTotal, getTownTotal, getYearSpan, getAllProvinces, getAllCities, getAllCounties, getAllTowns, getDropdownData } from '@/api/home/home.js'
import { ElMessage } from 'element-plus'

const dataTotal = ref(0)
const yearSpanData = ref({ startYear: 0, endYear: 0, span: 0 })
const provinceTotal = ref(0)
const cityTotal = ref(0)
const countyTotal = ref(0)
const townTotal = ref(0)
const provinceType = ref('')
const cityType = ref('')
const countyType = ref('')
const townType = ref('')

const dialogVisible = ref(false)
const currentType = ref('')
const selectedProvince = ref('')
const selectedCity = ref('')
const selectedCounty = ref('')
const selectedTown = ref('')
const provinceList = ref([])
const cityList = ref([])
const countyList = ref([])
const townList = ref([])
const displayDataList = ref([])

const fetchData = async () => {
  try {
    const [dataRes, provinceRes, cityRes, countyRes, townRes, yearRes] = await Promise.all([
      getDataTotal(),
      getProvinceTotal(),
      getCityTotal(),
      getCountyTotal(),
      getTownTotal(),
      getYearSpan()
    ])
    
    dataTotal.value = dataRes.data ? dataRes.data : dataRes
    provinceTotal.value = provinceRes.data ? provinceRes.data[0] : provinceRes[0]
    provinceType.value = provinceRes.data ? provinceRes.data[1] : provinceRes[1]
    cityTotal.value = cityRes.data ? cityRes.data[0] : cityRes[0]
    cityType.value = cityRes.data ? cityRes.data[1] : cityRes[1]
    countyTotal.value = countyRes.data ? countyRes.data[0] : countyRes[0]
    countyType.value = countyRes.data ? countyRes.data[1] : countyRes[1]
    townTotal.value = townRes.data ? townRes.data[0] : townRes[0]
    townType.value = townRes.data ? townRes.data[1] : townRes[1]
    
    if (yearRes.data) {
      yearSpanData.value = yearRes.data
    } else {
      yearSpanData.value = yearRes
    }
  } catch (error) {
    console.error('获取统计数据失败:', error)
  }
}

const openDialog = (type) => {
  currentType.value = type
  dialogVisible.value = true
  resetSearch()
  fetchProvinces()
  fetchDisplayData()
}

const resetSearch = () => {
  selectedProvince.value = ''
  selectedCity.value = ''
  selectedCounty.value = ''
  selectedTown.value = ''
  cityList.value = []
  countyList.value = []
  townList.value = []
}

const fetchProvinces = async () => {
  try {
    const res = await getAllProvinces()
    provinceList.value = res.data ? res.data : res
  } catch (error) {
    console.error('获取省份列表失败:', error)
  }
}

const fetchCities = async () => {
  if (!selectedProvince.value) {
    cityList.value = []
    selectedCity.value = ''
    countyList.value = []
    selectedCounty.value = ''
    townList.value = []
    fetchDisplayData()
    return
  }
  
  try {
    const res = await getAllCities(selectedProvince.value)
    cityList.value = res.data ? res.data : res
    selectedCity.value = ''
    countyList.value = []
    selectedCounty.value = ''
    townList.value = []
    fetchDisplayData()
  } catch (error) {
    console.error('获取城市列表失败:', error)
  }
}

const fetchCounties = async () => {
  if (!selectedCity.value) {
    countyList.value = []
    selectedCounty.value = ''
    townList.value = []
    fetchDisplayData()
    return
  }
  
  try {
    const res = await getAllCounties(selectedProvince.value, selectedCity.value)
    countyList.value = res.data ? res.data : res
    selectedCounty.value = ''
    townList.value = []
    fetchDisplayData()
  } catch (error) {
    console.error('获取区县列表失败:', error)
  }
}

const fetchTowns = async () => {
  if (!selectedCounty.value) {
    townList.value = []
    fetchDisplayData()
    return
  }
  
  try {
    const res = await getAllTowns(selectedProvince.value, selectedCity.value, selectedCounty.value)
    townList.value = res.data ? res.data : res
    fetchDisplayData()
  } catch (error) {
    console.error('获取乡镇列表失败:', error)
  }
}

const fetchDisplayData = async () => {
  try {
    let res
    switch (currentType.value) {
      case 'provinces':
        res = await getAllProvinces()
        break
      case 'cities':
        res = await getAllCities(selectedProvince.value)
        break
      case 'counties':
        res = await getAllCounties(selectedProvince.value, selectedCity.value)
        break
      case 'towns':
        res = await getAllTowns(selectedProvince.value, selectedCity.value, selectedCounty.value)
        break
    }
    displayDataList.value = res.data ? res.data : res
  } catch (error) {
    console.error('获取显示数据失败:', error)
  }
}

const isProvinceDisabled = () => {
  return currentType.value === 'provinces'
}

const isCityDisabled = () => {
  return currentType.value === 'provinces' || currentType.value === 'cities'
}

const isCountyDisabled = () => {
  return currentType.value === 'provinces' || currentType.value === 'cities' || currentType.value === 'counties'
}

const handleSearch = () => {
  let message = ''
  switch (currentType.value) {
    case 'provinces':
      message = '查看所有省份数据'
      break
    case 'cities':
      message = selectedProvince.value 
        ? `查看 ${selectedProvince.value} 的城市数据`
        : '请选择省份'
      break
    case 'counties':
      message = selectedCity.value 
        ? `查看 ${selectedProvince.value} - ${selectedCity.value} 的区县数据`
        : '请选择省份和城市'
      break
    case 'towns':
      message = selectedCounty.value 
        ? (selectedTown.value 
            ? `查看 ${selectedProvince.value} - ${selectedCity.value} - ${selectedCounty.value} - ${selectedTown.value} 的数据`
            : `查看 ${selectedProvince.value} - ${selectedCity.value} - ${selectedCounty.value} 的区域数据`)
        : '请选择省份、城市和区县'
      break
  }
  
  if ((currentType.value === 'cities' && !selectedProvince.value) ||
      (currentType.value === 'counties' && (!selectedProvince.value || !selectedCity.value)) ||
      (currentType.value === 'towns' && (!selectedProvince.value || !selectedCity.value || !selectedCounty.value))) {
    ElMessage.warning(message)
    return
  }
  
  ElMessage.success(message)
  dialogVisible.value = false
}

onMounted(() => {
  fetchData()
})
</script>

<template>
  <div class="data-statistics-container">
    <div class="stat-item">
      <span class="stat-label">本系统房价数据来源于安居客全国历史房价，共收集数据</span>
      <span class="stat-number">{{ dataTotal }}</span>
      <span class="stat-label">条</span>
    </div>
    <div class="stat-item">
      <span class="stat-label">年份跨度为</span>
      <span class="stat-number">{{ yearSpanData.startYear }}</span>
      <span class="stat-label">年到</span>
      <span class="stat-number">{{ yearSpanData.endYear }}</span>
      <span class="stat-label">年，总跨度</span>
      <span class="stat-number">{{ yearSpanData.span }}</span>
      <span class="stat-label">年</span>
    </div>
    <div class="stat-item">
      <span class="stat-label">包含</span>
      <span class="stat-number link" @click="openDialog(provinceType)">{{ provinceTotal }}</span>
      <span class="stat-label">个省，</span>
      <span class="stat-number link" @click="openDialog(cityType)">{{ cityTotal }}</span>
      <span class="stat-label">个市，</span>
      <span class="stat-number link" @click="openDialog(countyType)">{{ countyTotal }}</span>
      <span class="stat-label">个县，</span>
      <span class="stat-number link" @click="openDialog(townType)">{{ townTotal }}</span>
      <span class="stat-label">个区域</span>
    </div>
  </div>
  
  <el-dialog
    v-model="dialogVisible"
    title="区域搜索"
    width="600px"
    :close-on-click-modal="false"
  >
    <div class="search-container">
      <div class="search-item" v-if="currentType !== 'provinces'">
        <label>省：</label>
        <el-select 
          v-model="selectedProvince" 
          placeholder="请选择省"
          :disabled="isProvinceDisabled()"
          @change="fetchCities"
          style="width: 100%"
        >
          <el-option
            v-for="item in provinceList"
            :key="item"
            :label="item"
            :value="item"
          />
        </el-select>
      </div>
      <div class="search-item" v-if="currentType !== 'provinces' && currentType !== 'cities'">
        <label>市：</label>
        <el-select 
          v-model="selectedCity" 
          placeholder="请选择市"
          :disabled="isCityDisabled()"
          @change="fetchCounties"
          style="width: 100%"
        >
          <el-option
            v-for="item in cityList"
            :key="item"
            :label="item"
            :value="item"
          />
        </el-select>
      </div>
      <div class="search-item" v-if="currentType !== 'provinces' && currentType !== 'cities' && currentType !== 'counties'">
        <label>县：</label>
        <el-select 
          v-model="selectedCounty" 
          placeholder="请选择县"
          :disabled="isCountyDisabled()"
          @change="fetchTowns"
          style="width: 100%"
        >
          <el-option
            v-for="item in countyList"
            :key="item"
            :label="item"
            :value="item"
          />
        </el-select>
      </div>
    </div>
    <div class="data-display-container">
      <div class="data-title">数据列表：</div>
      <div class="data-list">
        <div 
          v-for="(item, index) in displayDataList" 
          :key="index"
          class="data-item"
        >
          {{ item }}
        </div>
        <div v-if="displayDataList.length === 0" class="empty-data">
          暂无数据
        </div>
      </div>
    </div>
    <template #footer>
      <span class="dialog-footer">
        <el-button @click="dialogVisible = false">关闭</el-button>
      </span>
    </template>
  </el-dialog>
</template>

<style scoped>
.data-statistics-container {
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.stat-item {
  font-size: 15px;
  line-height: 1.8;
  color: #333;
}

.stat-label {
  color: #666;
}

.stat-number {
  font-weight: bold;
  color: #409eff;
  font-size: 18px;
  margin: 0 4px;
}

.stat-number.link {
  cursor: pointer;
  text-decoration: underline;
}

.stat-number.link:hover {
  color: #66b1ff;
}

.search-container {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.search-item {
  display: flex;
  align-items: center;
  gap: 10px;
}

.search-item label {
  width: 60px;
  text-align: right;
  color: #666;
}

.data-display-container {
  margin-top: 20px;
  border-top: 1px solid #eee;
  padding-top: 20px;
}

.data-title {
  font-weight: bold;
  margin-bottom: 10px;
  color: #333;
}

.data-list {
  max-height: 200px;
  overflow-y: auto;
  border: 1px solid #eee;
  border-radius: 4px;
  padding: 10px;
}

.data-item {
  padding: 8px 12px;
  background: #f5f7fa;
  border-radius: 4px;
  margin-bottom: 8px;
  color: #606266;
}

.data-item:last-child {
  margin-bottom: 0;
}

.empty-data {
  text-align: center;
  color: #909399;
  padding: 20px;
}
</style>
