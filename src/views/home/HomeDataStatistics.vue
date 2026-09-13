<script setup>
import { ref, onMounted } from 'vue'
import { getYearSpan, getDataTotal } from '@/api/home/home.js'
import { getProvinceTotal, getCityTotal, getCountyTotal, getTownTotal, getAllProvinces, getAllCities, getAllCounties, getAllTowns } from '@/api/user/baseRegion.js'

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
  const [dataRes, provinceRes, cityRes, countyRes, townRes, yearRes] = await Promise.all([
    getDataTotal(),
    getProvinceTotal(),
    getCityTotal(),
    getCountyTotal(),
    getTownTotal(),
    getYearSpan()
  ])
  dataTotal.value = dataRes.data.data
  provinceTotal.value = provinceRes.data.data[0]
  provinceType.value = provinceRes.data.data[1]
  cityTotal.value = cityRes.data.data[0]
  cityType.value = cityRes.data.data[1]
  countyTotal.value = countyRes.data.data[0]
  countyType.value = countyRes.data.data[1]
  townTotal.value = townRes.data.data[0]
  townType.value = townRes.data.data[1]
  yearSpanData.value = yearRes.data.data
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

// 获取省份
const fetchProvinces = async () => {
  const res = await getAllProvinces()
  provinceList.value = res.data.data || [] // 只取data数组
}

// 获取城市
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
  const res = await getAllCities(selectedProvince.value)
  cityList.value = res.data.data || []
  selectedCity.value = ''
  countyList.value = []
  selectedCounty.value = ''
  townList.value = []
  fetchDisplayData()
}

// 获取区县
const fetchCounties = async () => {
  if (!selectedCity.value) {
    countyList.value = []
    selectedCounty.value = ''
    townList.value = []
    fetchDisplayData()
    return
  }
  const res = await getAllCounties(selectedProvince.value, selectedCity.value)
  countyList.value = res.data.data || []
  selectedCounty.value = ''
  townList.value = []
  fetchDisplayData()
}

// 获取乡镇
const fetchTowns = async () => {
  if (!selectedCounty.value) {
    townList.value = []
    fetchDisplayData()
    return
  }
  const res = await getAllTowns(selectedProvince.value, selectedCity.value, selectedCounty.value)
  townList.value = res.data.data || []
  fetchDisplayData()
}

// 获取展示列表
const fetchDisplayData = async () => {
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
  displayDataList.value = res.data.data || [] // 只取data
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

onMounted(() => {
  fetchData()
})
</script>

<!-- 下面 template 和 style 完全不变 -->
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

  <el-dialog v-model="dialogVisible" title="区域搜索" width="600px" append-to-body
    :close-on-click-modal="false">
    <div class="search-container">
      <div class="search-item" v-if="currentType !== 'provinces'">
        <label>省：</label>
        <el-select v-model="selectedProvince" placeholder="请选择省" :disabled="isProvinceDisabled()" @change="fetchCities"
          style="width: 100%">
          <el-option v-for="item in provinceList" :key="item" :label="item" :value="item" />
        </el-select>
      </div>
      <div class="search-item" v-if="currentType !== 'provinces' && currentType !== 'cities'">
        <label>市：</label>
        <el-select v-model="selectedCity" placeholder="请选择市" :disabled="isCityDisabled()" @change="fetchCounties"
          style="width: 100%">
          <el-option v-for="item in cityList" :key="item" :label="item" :value="item" />
        </el-select>
      </div>
      <div class="search-item"
        v-if="currentType !== 'provinces' && currentType !== 'cities' && currentType !== 'counties'">
        <label>县：</label>
        <el-select v-model="selectedCounty" placeholder="请选择县" :disabled="isCountyDisabled()" @change="fetchTowns"
          style="width: 100%">
          <el-option v-for="item in countyList" :key="item" :label="item" :value="item" />
        </el-select>
      </div>
    </div>
    <div class="data-display-container">
      <div class="data-title">数据列表：</div>
      <div class="data-list">
        <div v-for="(item, index) in displayDataList" :key="index" class="data-item">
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
  color: #374151;
}

.stat-label {
  color: #6b7280;
}

.stat-number {
  font-weight: 700;
  color: #2563eb;
  font-size: 18px;
  margin: 0 4px;
}

.stat-number.link {
  cursor: pointer;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.stat-number.link:hover {
  color: #3b82f6;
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
  border-top: 1px solid #f0f2f6;
  padding-top: 20px;
}

.data-title {
  font-weight: 600;
  margin-bottom: 10px;
  color: #374151;
}

.data-list {
  max-height: 320px;
  overflow-y: auto;
  border: 1px solid #edf0f5;
  border-radius: 10px;
  padding: 10px;
  background: #fafbfc;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.data-item {
  padding: 8px 12px;
  background: #f3f6fb;
  border-radius: 6px;
  color: #475569;
  text-align: center;
  transition: background-color 0.2s, color 0.2s;
}

.data-item:hover {
  background: #e8f0ff;
  color: #2563eb;
}

.empty-data {
  grid-column: 1 / -1;
  text-align: center;
  color: #909399;
  padding: 20px;
}
</style>