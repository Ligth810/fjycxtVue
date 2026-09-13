<script setup>
import { ref, onMounted } from 'vue'
import { DataLine, Location, OfficeBuilding, Place, MapLocation, Calendar } from '@element-plus/icons-vue'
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

<template>
  <div class="kpi-section">
    <div class="kpi-grid">
      <!-- 数据总量 -->
      <div class="kpi-card">
        <div class="kpi-icon kpi-icon--brand">
          <el-icon><DataLine /></el-icon>
        </div>
        <div class="kpi-info">
          <div class="kpi-value tabular-nums">
            {{ dataTotal }}<span class="kpi-unit"> 条</span>
          </div>
          <div class="kpi-label">房价数据总量</div>
        </div>
      </div>

      <!-- 省 -->
      <div class="kpi-card kpi-card--link" @click="openDialog(provinceType)">
        <div class="kpi-icon">
          <el-icon><Location /></el-icon>
        </div>
        <div class="kpi-info">
          <div class="kpi-value tabular-nums">
            {{ provinceTotal }}<span class="kpi-unit"> 个</span>
          </div>
          <div class="kpi-label">省级区域</div>
        </div>
      </div>

      <!-- 市 -->
      <div class="kpi-card kpi-card--link" @click="openDialog(cityType)">
        <div class="kpi-icon">
          <el-icon><OfficeBuilding /></el-icon>
        </div>
        <div class="kpi-info">
          <div class="kpi-value tabular-nums">
            {{ cityTotal }}<span class="kpi-unit"> 个</span>
          </div>
          <div class="kpi-label">市级城市</div>
        </div>
      </div>

      <!-- 县 -->
      <div class="kpi-card kpi-card--link" @click="openDialog(countyType)">
        <div class="kpi-icon">
          <el-icon><Place /></el-icon>
        </div>
        <div class="kpi-info">
          <div class="kpi-value tabular-nums">
            {{ countyTotal }}<span class="kpi-unit"> 个</span>
          </div>
          <div class="kpi-label">区县数量</div>
        </div>
      </div>

      <!-- 乡镇 -->
      <div class="kpi-card kpi-card--link" @click="openDialog(townType)">
        <div class="kpi-icon">
          <el-icon><MapLocation /></el-icon>
        </div>
        <div class="kpi-info">
          <div class="kpi-value tabular-nums">
            {{ townTotal }}<span class="kpi-unit"> 个</span>
          </div>
          <div class="kpi-label">乡镇区域</div>
        </div>
      </div>
    </div>

    <!-- 年份跨度 -->
    <div class="kpi-year">
      <el-icon><Calendar /></el-icon>
      <span>
        数据年份跨度：
        <strong class="tabular-nums">{{ yearSpanData.startYear }}</strong> 年 —
        <strong class="tabular-nums">{{ yearSpanData.endYear }}</strong> 年，共
        <strong class="tabular-nums">{{ yearSpanData.span }}</strong> 年
      </span>
    </div>

    <el-dialog v-model="dialogVisible" title="区域搜索" width="600px" append-to-body
      :close-on-click-modal="false">
      <div class="search-container">
        <div class="search-item" v-if="currentType !== 'provinces'">
          <label>省：</label>
          <el-select v-model="selectedProvince" placeholder="请选择省" :disabled="isProvinceDisabled()"
            @change="fetchCities" style="width: 100%">
            <el-option v-for="item in provinceList" :key="item" :label="item" :value="item" />
          </el-select>
        </div>
        <div class="search-item" v-if="currentType !== 'provinces' && currentType !== 'cities'">
          <label>市：</label>
          <el-select v-model="selectedCity" placeholder="请选择市" :disabled="isCityDisabled()"
            @change="fetchCounties" style="width: 100%">
            <el-option v-for="item in cityList" :key="item" :label="item" :value="item" />
          </el-select>
        </div>
        <div class="search-item"
          v-if="currentType !== 'provinces' && currentType !== 'cities' && currentType !== 'counties'">
          <label>县：</label>
          <el-select v-model="selectedCounty" placeholder="请选择县" :disabled="isCountyDisabled()"
            @change="fetchTowns" style="width: 100%">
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
  </div>
</template>

<style scoped lang="scss">
.kpi-section {
  margin-bottom: 12px;
}

// ========== 指标卡网格 ==========
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
  gap: 12px;
}

.kpi-card {
  display: flex;
  align-items: center;
  gap: 14px;
  background: #ffffff;
  border: 1px solid #edf0f5;
  border-radius: 14px;
  padding: 18px 20px;
  box-shadow: 0 1px 2px rgba(31, 41, 55, 0.04), 0 6px 20px rgba(31, 41, 55, 0.05);
  transition: box-shadow 0.25s ease, transform 0.25s ease, border-color 0.25s ease;

  &--link {
    cursor: pointer;

    &:hover {
      transform: translateY(-2px);
      border-color: #bfdbfe;
      box-shadow: 0 8px 24px rgba(37, 99, 235, 0.12);

      .kpi-icon {
        background: #2563eb;
        color: #fff;
      }
    }
  }
}

.kpi-icon {
  flex-shrink: 0;
  width: 42px;
  height: 42px;
  border-radius: 11px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  color: #2563eb;
  background: #eef4ff;
  transition: background 0.25s ease, color 0.25s ease;

  &--brand {
    background: linear-gradient(135deg, #4f94f7 0%, #2563eb 100%);
    color: #ffffff;
    box-shadow: 0 4px 10px rgba(37, 99, 235, 0.3);
  }
}

.kpi-info {
  min-width: 0;
}

.kpi-value {
  font-size: 24px;
  font-weight: 600;
  line-height: 1.25;
  color: #1f2937;
}

.kpi-unit {
  font-size: 13px;
  font-weight: 400;
  color: #6b7280;
}

.kpi-label {
  margin-top: 2px;
  font-size: 13px;
  color: #6b7280;
}

// ========== 年份跨度条 ==========
.kpi-year {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 12px;
  padding: 10px 16px;
  background: #eef2ff;
  border-radius: 10px;
  font-size: 13px;
  color: #4b5563;

  .el-icon {
    color: #2563eb;
    font-size: 16px;
  }

  strong {
    color: #2563eb;
    font-weight: 600;
  }
}

// 数字等宽，避免跳动
.tabular-nums {
  font-variant-numeric: tabular-nums;
}

// ========== 弹窗内区域列表 ==========
.search-container {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.search-item {
  display: flex;
  align-items: center;
  gap: 10px;

  label {
    width: 50px;
    flex-shrink: 0;
    text-align: right;
    color: #4b5563;
    font-size: 14px;
  }
}

.data-display-container {
  margin-top: 20px;
  border-top: 1px solid #f0f2f6;
  padding-top: 18px;
}

.data-title {
  font-weight: 600;
  font-size: 14px;
  margin-bottom: 12px;
  color: #1f2937;
}

.data-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  max-height: 240px;
  overflow-y: auto;
}

.data-item {
  padding: 6px 12px;
  background: #f3f6fb;
  border: 1px solid #edf0f5;
  border-radius: 20px;
  font-size: 13px;
  color: #4b5563;
}

.empty-data {
  width: 100%;
  text-align: center;
  color: #9aa3b2;
  padding: 28px 0;
  font-size: 13.5px;
}
</style>
