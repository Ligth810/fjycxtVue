<script setup>
import { ref, onMounted, nextTick, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { getFjdb, getDropdownData } from '@/api/admin/fj.js'
import { getAllYears, getAllMonths } from '@/api/home/home.js'
import * as echarts from 'echarts'

const chartRef = ref(null)
let chartInstance = null

const years = ref([])
const months = ref([])

const area1 = ref({
  province: '',
  city: '',
  county: '',
  town: '',
  year: 2025,
  month: 12
})

const area2 = ref({
  province: '',
  city: '',
  county: '',
  town: '',
  year: 2025,
  month: 12
})

const provinceOptions = ref([])
const cityOptions1 = ref([])
const cityOptions2 = ref([])
const countyOptions1 = ref([])
const countyOptions2 = ref([])
const townOptions1 = ref([])
const townOptions2 = ref([])

const price1 = ref(null)
const price2 = ref(null)

const loadYears = async () => {
  try {
    const res = await getAllYears()
    if (res.data && res.data.data) {
      years.value = res.data.data
    }
  } catch (error) {
    console.error('获取年份数据失败:', error)
  }
}

const loadMonths = async () => {
  try {
    const res = await getAllMonths()
    if (res.data && res.data.data) {
      months.value = res.data.data
    }
  } catch (error) {
    console.error('获取月份数据失败:', error)
  }
}

const loadProvinces = async () => {
  try {
    const res = await getDropdownData('', '', '')
    if (res.data && res.data.data) {
      provinceOptions.value = res.data.data
    }
  } catch (error) {
    console.error('获取省份列表失败:', error)
  }
}

const loadCities = async (province, cityOptions) => {
  if (!province) return
  try {
    const res = await getDropdownData(province, '', '')
    if (res.data && res.data.data) {
      cityOptions.value = res.data.data
    }
  } catch (error) {
    console.error('获取城市列表失败:', error)
  }
}

const loadCounties = async (province, city, countyOptions) => {
  if (!province || !city) return
  try {
    const res = await getDropdownData(province, city, '')
    if (res.data && res.data.data) {
      countyOptions.value = res.data.data
    }
  } catch (error) {
    console.error('获取区县列表失败:', error)
  }
}

const loadTowns = async (province, city, county, townOptions) => {
  if (!province || !city || !county) return
  try {
    const res = await getDropdownData(province, city, county)
    if (res.data && res.data.data) {
      townOptions.value = res.data.data
    }
  } catch (error) {
    console.error('获取区域列表失败:', error)
  }
}

const isAreaComplete = (area) => {
  return area.province && area.city && area.county && area.town && area.year && area.month
}

const handleProvinceChange = (areaNum) => {
  if (areaNum === 1) {
    area1.value.city = ''
    area1.value.county = ''
    area1.value.town = ''
    cityOptions1.value = []
    countyOptions1.value = []
    townOptions1.value = []
    price1.value = null
    if (area1.value.province) {
      loadCities(area1.value.province, cityOptions1)
    }
  } else if (areaNum === 2) {
    area2.value.city = ''
    area2.value.county = ''
    area2.value.town = ''
    cityOptions2.value = []
    countyOptions2.value = []
    townOptions2.value = []
    price2.value = null
    if (area2.value.province) {
      loadCities(area2.value.province, cityOptions2)
    }
  }
  checkAndFetchData()
}

const handleCityChange = (areaNum) => {
  if (areaNum === 1) {
    area1.value.county = ''
    area1.value.town = ''
    countyOptions1.value = []
    townOptions1.value = []
    price1.value = null
    if (area1.value.city) {
      loadCounties(area1.value.province, area1.value.city, countyOptions1)
    }
  } else if (areaNum === 2) {
    area2.value.county = ''
    area2.value.town = ''
    countyOptions2.value = []
    townOptions2.value = []
    price2.value = null
    if (area2.value.city) {
      loadCounties(area2.value.province, area2.value.city, countyOptions2)
    }
  }
  checkAndFetchData()
}

const handleCountyChange = (areaNum) => {
  if (areaNum === 1) {
    area1.value.town = ''
    townOptions1.value = []
    price1.value = null
    if (area1.value.county) {
      loadTowns(area1.value.province, area1.value.city, area1.value.county, townOptions1)
    }
  } else if (areaNum === 2) {
    area2.value.town = ''
    townOptions2.value = []
    price2.value = null
    if (area2.value.county) {
      loadTowns(area2.value.province, area2.value.city, area2.value.county, townOptions2)
    }
  }
  checkAndFetchData()
}

const handleTownChange = (areaNum) => {
  if (areaNum === 1) {
    price1.value = null
  } else if (areaNum === 2) {
    price2.value = null
  }
  checkAndFetchData()
}

const handleYearChange = (areaNum) => {
  if (areaNum === 1) {
    price1.value = null
  } else if (areaNum === 2) {
    price2.value = null
  }
  checkAndFetchData()
}

const handleMonthChange = (areaNum) => {
  if (areaNum === 1) {
    price1.value = null
  } else if (areaNum === 2) {
    price2.value = null
  }
  checkAndFetchData()
}

const checkAndFetchData = () => {
  if (isAreaComplete(area1.value) && price1.value === null) {
    fetchAreaData(1)
  }
  if (isAreaComplete(area2.value) && price2.value === null) {
    fetchAreaData(2)
  }
}

const fetchAreaData = async (areaNum) => {
  const area = areaNum === 1 ? area1.value : area2.value
  try {
    const res = await getFjdb({
      province: area.province,
      city: area.city,
      county: area.county,
      town: area.town,
      year: area.year,
      month: area.month
    })

    if (res.data && res.data.data && res.data.data.price !== null && res.data.data.price !== undefined) {
      if (areaNum === 1) {
        price1.value = res.data.data.price
      } else {
        price2.value = res.data.data.price
      }
      ElMessage.success(`地区${areaNum}数据获取成功`)
      nextTick(() => {
        renderChart()
      })
    } else {
      ElMessage.warning(`地区${areaNum}暂无数据`)
    }
  } catch (error) {
    console.error(`获取地区${areaNum}数据失败:`, error)
    ElMessage.error(`获取地区${areaNum}数据失败`)
  }
}

const getAreaName = (area) => {
  if (!area.province) return ''
  let name = area.province
  if (area.city) name += `-${area.city}`
  if (area.county) name += `-${area.county}`
  if (area.town) name += `-${area.town}`
  if (area.year && area.month) name += ` (${area.year}年${area.month}月)`
  return name
}

const initChart = () => {
  if (!chartRef.value) {
    console.log('图表容器未找到')
    return
  }
  chartInstance = echarts.init(chartRef.value)

  window.addEventListener('resize', () => {
    chartInstance && chartInstance.resize()
  })
}

const renderChart = () => {
  if (!chartInstance) {
    initChart()
    if (!chartInstance) {
      setTimeout(() => renderChart(), 100)
    }
    return
  }

  const seriesData = []
  const xAxisData = []

  if (price1.value !== null) {
    xAxisData.push(getAreaName(area1.value))
    seriesData.push(price1.value)
  }

  if (price2.value !== null) {
    xAxisData.push(getAreaName(area2.value))
    seriesData.push(price2.value)
  }

  const option = {
    title: {
      text: '房价对比',
      left: 'center',
      top: 5
    },
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'shadow'
      },
      formatter: function(params) {
        const param = params[0]
        return `${param.name}<br/>房价: ${param.value}元/㎡`
      }
    },
    toolbox: {
      feature: {
        saveAsImage: {
          title: '下载图片',
          type: 'png',
          name: '房价对比'
        }
      },
      right: 10,
      top: 10
    },
    grid: {
      left: '5%',
      right: '5%',
      bottom: '15%',
      top: '15%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: xAxisData,
      axisLabel: {
        interval: 0,
        rotate: 45,
        fontSize: 12
      }
    },
    yAxis: {
      type: 'value',
      name: '价格(元/㎡)',
      axisLabel: {
        formatter: '{value}'
      }
    },
    series: [
      {
        name: '房价',
        type: 'bar',
        data: seriesData,
        barWidth: '40%',
        itemStyle: {
          color: function(params) {
            const colors = ['#409eff', '#f56c6c']
            return colors[params.dataIndex % colors.length]
          },
          borderRadius: [4, 4, 0, 0]
        }
      }
    ]
  }

  chartInstance.setOption(option, true)
}

const handleReset = () => {
  area1.value = {
    province: '',
    city: '',
    county: '',
    town: '',
    year: 2025,
    month: 12
  }
  area2.value = {
    province: '',
    city: '',
    county: '',
    town: '',
    year: 2025,
    month: 12
  }
  
  cityOptions1.value = []
  cityOptions2.value = []
  countyOptions1.value = []
  countyOptions2.value = []
  townOptions1.value = []
  townOptions2.value = []
  
  price1.value = null
  price2.value = null
  
  if (chartInstance) {
    chartInstance.clear()
  }
}

onMounted(() => {
  loadProvinces()
  loadYears()
  loadMonths()
  nextTick(() => {
    initChart()
  })
})
</script>

<template>
  <el-card>
    <template #header>
      <div class="card-header">
        <span>房价对比</span>
      </div>
    </template>

    <div class="areas-container">
      <div class="area-item">
        <div class="area-title">地区 1</div>
        <el-form :model="area1" class="area-form">
          <el-row :gutter="10">
            <el-col :span="6">
              <el-form-item>
                <el-select v-model="area1.province" placeholder="请选择省" clearable @change="handleProvinceChange(1)">
                  <el-option v-for="item in provinceOptions" :key="item" :label="item" :value="item" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="6">
              <el-form-item>
                <el-select v-model="area1.city" placeholder="请选择市" clearable :disabled="!area1.province" @change="handleCityChange(1)">
                  <el-option v-for="item in cityOptions1" :key="item" :label="item" :value="item" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="6">
              <el-form-item>
                <el-select v-model="area1.county" placeholder="请选择县" clearable :disabled="!area1.province || !area1.city" @change="handleCountyChange(1)">
                  <el-option v-for="item in countyOptions1" :key="item" :label="item" :value="item" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="6">
              <el-form-item>
                <el-select v-model="area1.town" placeholder="请选择区域" clearable :disabled="!area1.province || !area1.city || !area1.county" @change="handleTownChange(1)">
                  <el-option v-for="item in townOptions1" :key="item" :label="item" :value="item" />
                </el-select>
              </el-form-item>
            </el-col>
          </el-row>
          <el-row :gutter="10">
            <el-col :span="12">
              <div class="date-select">
                <label>年份</label>
                <select v-model="area1.year" @change="handleYearChange(1)">
                  <option v-for="year in years" :key="year" :value="year">{{ year }}</option>
                </select>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="date-select">
                <label>月份</label>
                <select v-model="area1.month" @change="handleMonthChange(1)">
                  <option v-for="month in months" :key="month" :value="month">{{ month }}</option>
                </select>
              </div>
            </el-col>
          </el-row>
        </el-form>
        <div v-if="price1 !== null" class="price-display">
          <span class="price-label">房价：</span>
          <span class="price-value">{{ price1 }} 元/㎡</span>
        </div>
      </div>

      <div class="area-item">
        <div class="area-title">地区 2</div>
        <el-form :model="area2" class="area-form">
          <el-row :gutter="10">
            <el-col :span="6">
              <el-form-item>
                <el-select v-model="area2.province" placeholder="请选择省" clearable @change="handleProvinceChange(2)">
                  <el-option v-for="item in provinceOptions" :key="item" :label="item" :value="item" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="6">
              <el-form-item>
                <el-select v-model="area2.city" placeholder="请选择市" clearable :disabled="!area2.province" @change="handleCityChange(2)">
                  <el-option v-for="item in cityOptions2" :key="item" :label="item" :value="item" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="6">
              <el-form-item>
                <el-select v-model="area2.county" placeholder="请选择县" clearable :disabled="!area2.province || !area2.city" @change="handleCountyChange(2)">
                  <el-option v-for="item in countyOptions2" :key="item" :label="item" :value="item" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="6">
              <el-form-item>
                <el-select v-model="area2.town" placeholder="请选择区域" clearable :disabled="!area2.province || !area2.city || !area2.county" @change="handleTownChange(2)">
                  <el-option v-for="item in townOptions2" :key="item" :label="item" :value="item" />
                </el-select>
              </el-form-item>
            </el-col>
          </el-row>
          <el-row :gutter="10">
            <el-col :span="12">
              <div class="date-select">
                <label>年份</label>
                <select v-model="area2.year" @change="handleYearChange(2)">
                  <option v-for="year in years" :key="year" :value="year">{{ year }}</option>
                </select>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="date-select">
                <label>月份</label>
                <select v-model="area2.month" @change="handleMonthChange(2)">
                  <option v-for="month in months" :key="month" :value="month">{{ month }}</option>
                </select>
              </div>
            </el-col>
          </el-row>
        </el-form>
        <div v-if="price2 !== null" class="price-display">
          <span class="price-label">房价：</span>
          <span class="price-value">{{ price2 }} 元/㎡</span>
        </div>
      </div>
    </div>

    <div class="button-container">
      <el-button @click="handleReset">重置</el-button>
    </div>

    <div style="margin-top: 20px;">
      <div ref="chartRef" style="width: 100%; height: 400px;"></div>
    </div>
  </el-card>
</template>

<style scoped>
.card-header {
  font-size: 18px;
  font-weight: bold;
}

.areas-container {
  display: flex;
  gap: 20px;
  margin-bottom: 20px;
}

.area-item {
  flex: 1;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  padding: 16px;
  background-color: #fafafa;
}

.area-title {
  font-size: 16px;
  font-weight: bold;
  color: #303133;
  margin-bottom: 12px;
  text-align: center;
}

.area-form {
  margin-bottom: 12px;
}

.date-select {
  display: flex;
  gap: 10px;
  align-items: center;
  justify-content: center;
}

.date-select label {
  font-size: 14px;
  color: #666;
  font-weight: 500;
}

.date-select select {
  padding: 6px 10px;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  font-size: 14px;
  min-width: 100px;
  background-color: #fff;
  cursor: pointer;
}

.date-select select:hover {
  border-color: #1890ff;
}

.date-select select:focus {
  outline: none;
  border-color: #1890ff;
  box-shadow: 0 0 0 2px rgba(24, 144, 255, 0.2);
}

.price-display {
  text-align: center;
  padding: 12px;
  background-color: #ecf5ff;
  border-radius: 4px;
  margin-top: 12px;
}

.price-label {
  font-size: 14px;
  color: #606266;
}

.price-value {
  font-size: 20px;
  font-weight: bold;
  color: #409eff;
}

.button-container {
  display: flex;
  justify-content: center;
  gap: 12px;
}
</style>
