<script setup>
import { ref, onMounted, nextTick, onUnmounted } from 'vue'
import { View } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { getMostChangeRateArea, getLowChangeRateTown, getFjPageList, getLastYearMonth } from '@/api/admin/fj.js'
import { getAllYears, getAllMonths } from '@/api/home/home.js'
import * as echarts from 'echarts'
import { getDropdownData } from '@/api/user/baseRegion.js'

// 默认年月由后端 /fj/getLastYearMonth 接口返回的最新年月填充
const searchForm = ref({
  year: '',
  month: ''
})

const years = ref([])
const months = ref([])
const mostChangeRateData = ref([])
const lowChangeRateData = ref([])
const loading = ref(false)
const chartInstance1 = ref(null)
const chartInstance2 = ref(null)
let chartCleanup1 = null
let chartCleanup2 = null
const changeRateChartData = ref([])
const changeRateChartRef = ref(null)
let changeRateChartInstance = null
const areaSearchForm = ref({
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
const fetchYears = async () => {
  const res = await getAllYears()
  years.value = res.data.data || []
}

const fetchMonths = async () => {
  const res = await getAllMonths()
  months.value = res.data.data || []
}

const loadProvinces = async () => {
  const res = await getDropdownData('', '', '')
  let data = null
  data = res.data.data
  if (data) {
    provinceOptions.value = data
  }
}

const loadCities = async () => {
  if (!areaSearchForm.value.province) return
  const res = await getDropdownData(areaSearchForm.value.province, '', '')
  let data = null
  data = res.data.data
  if (data) {
    cityOptions.value = data
  }
}

const loadCounties = async () => {
  if (!areaSearchForm.value.province || !areaSearchForm.value.city) return
  const res = await getDropdownData(areaSearchForm.value.province, areaSearchForm.value.city, '')
  let data = null
  data = res.data.data
  if (data) {
    countyOptions.value = data
  }
}

const loadTowns = async () => {
  if (!areaSearchForm.value.province || !areaSearchForm.value.city || !areaSearchForm.value.county) return
  const res = await getDropdownData(areaSearchForm.value.province, areaSearchForm.value.city, areaSearchForm.value.county)
  let data = null
  data = res.data.data
  if (data) {
    townOptions.value = data
  }
}

const handleSearch = async () => {
  loading.value = true
  try {
    const [mostRes, lowRes] = await Promise.all([
      getMostChangeRateArea(searchForm.value.year, searchForm.value.month),
      getLowChangeRateTown(searchForm.value.year, searchForm.value.month)
    ])
    if (mostRes.data && mostRes.data.data) {
      mostChangeRateData.value = mostRes.data.data
    } else {
      mostChangeRateData.value = []
    }
    if (lowRes.data && lowRes.data.data) {
      lowChangeRateData.value = lowRes.data.data
    } else {
      lowChangeRateData.value = []
    }
    await nextTick()
    initCharts()
  } finally {
    loading.value = false
  }
}

const handleYearChange = () => {
  handleSearch()
}

const handleMonthChange = () => {
  handleSearch()
}

const handleAreaProvinceChange = () => {
  areaSearchForm.value.city = ''
  areaSearchForm.value.county = ''
  areaSearchForm.value.town = ''
  cityOptions.value = []
  countyOptions.value = []
  townOptions.value = []
  if (areaSearchForm.value.province) {
    loadCities()
  }
}

const handleAreaCityChange = () => {
  areaSearchForm.value.county = ''
  areaSearchForm.value.town = ''
  countyOptions.value = []
  townOptions.value = []
  if (areaSearchForm.value.city) {
    loadCounties()
  }
}

const handleAreaCountyChange = () => {
  areaSearchForm.value.town = ''
  townOptions.value = []
  if (areaSearchForm.value.county) {
    loadTowns()
  }
}

const handleAreaReset = () => {
  areaSearchForm.value = {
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
  changeRateChartData.value = []
  if (changeRateChartInstance) {
    changeRateChartInstance.clear()
  }
}

// 绘制涨幅最高的地区柱状图
const initMostChangeRateChart = () => {
  const chartDom = document.getElementById('most-change-rate-chart')
  if (chartInstance1.value) {
    chartInstance1.value.dispose()
  }
  chartInstance1.value = echarts.init(chartDom)
  const data = mostChangeRateData.value.map(item => ({
    name: `${item.city}-${item.county}-${item.town}`,
    value: item.changeRate
  }))
  const option = {
    title: {
      text: '涨幅最高的地区',
      left: 'center',
      textStyle: {
        fontSize: 16,
        fontWeight: 'bold'
      }
    },
    tooltip: {
      trigger: 'item',
      formatter: function (params) {
        return `${params.name}<br/>涨幅: ${params.value}%`
      }
    },
    toolbox: {
      feature: {
        saveAsImage: {
          title: '下载图片',
          type: 'png',
          name: '涨幅最高的地区'
        }
      },
      right: 10,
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
      data: data.map(item => item.name),
      axisLabel: {
        interval: 0,
        rotate: 45,
        fontSize: 13
      }
    },
    yAxis: {
      type: 'value',
      name: '涨幅(%)',
      axisLabel: {
        formatter: '{value}%'
      }
    },
    series: [
      {
        name: '涨幅',
        type: 'bar',
        data: data.map(item => item.value),
        barWidth: '60%',
        itemStyle: {
          // 红色系垂直渐变：柱顶橙红、柱底深红，涨幅越高视觉越强烈
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#ff9a44' },
            { offset: 0.55, color: '#ff6a3d' },
            { offset: 1, color: '#e5323e' }
          ]),
          borderRadius: [4, 4, 0, 0]
        },

      }
    ]
  }
  chartInstance1.value.setOption(option)
  const resizeObserver = new ResizeObserver(() => {
    chartInstance1.value && chartInstance1.value.resize()
  })
  resizeObserver.observe(chartDom)
  chartCleanup1 = () => {
    resizeObserver.disconnect()
    chartInstance1.value && chartInstance1.value.dispose()
  }
}

// 绘制跌幅最高的地区柱状图
const initLowChangeRateChart = () => {
  const chartDom = document.getElementById('low-change-rate-chart')
  if (chartInstance2.value) {
    chartInstance2.value.dispose()
  }

  chartInstance2.value = echarts.init(chartDom)
  const data = lowChangeRateData.value.map(item => ({
    name: `${item.city}-${item.county}-${item.town}`,
    value: item.changeRate
  }))

  const option = {
    title: {
      text: '跌幅最高的地区',
      left: 'center',
      textStyle: {
        fontSize: 16,
        fontWeight: 'bold'
      }
    },
    tooltip: {
      trigger: 'item',
      formatter: function (params) {
        return `${params.name}<br/>跌幅: ${params.value}%`
      }
    },
    toolbox: {
      feature: {
        saveAsImage: {
          title: '下载图片',
          type: 'png',
          name: '跌幅最高的地区'
        }
      },
      right: 10,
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
      data: data.map(item => item.name),
      axisLabel: {
        interval: 0,
        rotate: 45,
        fontSize: 13
      }
    },
    yAxis: {
      type: 'value',
      name: '跌幅(%)',
      axisLabel: {
        formatter: '{value}%'
      },
      axisTick: {
        show: true,
        inside: true
      },
      splitLine: {
        show: true,
        lineStyle: {
          color: '#f0f0f0'
        }
      }
    },
    series: [
      {
        name: '跌幅',
        type: 'bar',
        data: data.map(item => item.value),
        barWidth: '60%',
        itemStyle: {
          // 绿色系垂直渐变：轴向浅绿、末端深绿（跌幅为负值，柱子向下生长）
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#1d8a3e' },
            { offset: 0.55, color: '#52c41a' },
            { offset: 1, color: '#a7f36b' }
          ]),
          borderRadius: [0, 0, 4, 4]
        },
      }
    ]
  }
  chartInstance2.value.setOption(option)
  const resizeObserver = new ResizeObserver(() => {
    chartInstance2.value && chartInstance2.value.resize()
  })
  resizeObserver.observe(chartDom)
  chartCleanup2 = () => {
    resizeObserver.disconnect()
    chartInstance2.value && chartInstance2.value.dispose()
  }
}

const initCharts = () => {
  initMostChangeRateChart()
  initLowChangeRateChart()
}

const initChangeRateChart = () => {
  changeRateChartInstance = echarts.init(changeRateChartRef.value)
  window.addEventListener('resize', () => {
    changeRateChartInstance && changeRateChartInstance.resize()
  })
}

// 绘制环比涨幅走势图表
const renderChangeRateChart = () => {
  if (!changeRateChartInstance) {
    initChangeRateChart()
    if (!changeRateChartInstance) {
      setTimeout(() => renderChangeRateChart(), 100)
    }
    return
  }
  if (changeRateChartData.value.length === 0) {
    return
  }
  const dates = changeRateChartData.value.map(item => `${item.year}-${String(item.month).padStart(2, '0')}`)
  const changeRates = changeRateChartData.value.map(item => item.changeRate)
  const locationInfo = `${areaSearchForm.value.province}-${areaSearchForm.value.city}-${areaSearchForm.value.county}-${areaSearchForm.value.town}`
  const option = {
    title: {
      text: `${locationInfo} 环比走势`,
      left: 'center',
      top: 5
    },
    tooltip: {
      trigger: 'axis',
      formatter: function (params) {
        const param = params[0]
        return `${param.name}<br/>环比涨幅: ${param.value > 0 ? '+' : ''}${param.value}%`
      }
    },
    toolbox: {
      feature: {
        saveAsImage: {
          title: '下载图片',
          type: 'png',
          name: `${areaSearchForm.value.province}-${areaSearchForm.value.city}-${areaSearchForm.value.county}-${areaSearchForm.value.town}-环比涨幅走势`
        }
      },
      right: 10,
      top: 10
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      top: 50,
      containLabel: true
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: dates,
      axisLabel: {
        rotate: 45
      }
    },
    yAxis: {
      type: 'value',
      name: '环比涨幅(%)',
      axisLabel: {
        formatter: '{value}%'
      }
    },
    dataZoom: [
      {
        type: 'slider',
        start: 0,
        end: 100
      },
      {
        type: 'inside',
        start: 0,
        end: 100
      }
    ],
    series: [
      {
        name: '环比涨幅',
        type: 'line',
        smooth: true,
        data: changeRates,
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(64, 158, 255, 0.3)' },
            { offset: 1, color: 'rgba(64, 158, 255, 0.05)' }
          ])
        },
        lineStyle: {
          color: '#409eff',
          width: 2
        },
        itemStyle: {
          color: '#409eff'
        }
      }
    ]
  }
  changeRateChartInstance.setOption(option, true)
}

const handleDrawChangeRateChart = async () => {
  if (!areaSearchForm.value.province || !areaSearchForm.value.city || !areaSearchForm.value.county || !areaSearchForm.value.town) {
    ElMessage.warning('请先选择省、市、县、区域')
    return
  }
  const reqData = {
    province: areaSearchForm.value.province,
    city: areaSearchForm.value.city,
    county: areaSearchForm.value.county,
    town: areaSearchForm.value.town,
    pageNum: 1,
    pageSize: 1000
  }
  if (areaSearchForm.value.startTime) {
    reqData.startTime = areaSearchForm.value.startTime
  }
  if (areaSearchForm.value.endTime) {
    reqData.endTime = areaSearchForm.value.endTime
  }
  const res = await getFjPageList(reqData)
  let data = null
  data = res.data.data.records
  if (data.length === 0) {
    ElMessage.warning('暂无数据可绘制')
    return
  }
  changeRateChartData.value = data.sort((a, b) => {
    if (a.year !== b.year) {
      return a.year - b.year
    }
    return a.month - b.month
  })
  nextTick(() => {
    renderChangeRateChart()
  })
}

onMounted(async () => {
  // 不依赖年月的初始化并行先行
  loadProvinces()
  nextTick(() => {
    initChangeRateChart()
  })
  // 先加载年月下拉选项，再获取后端最新年月作为默认值，最后查询涨跌幅数据
  await Promise.all([fetchYears(), fetchMonths()])
  try {
    const res = await getLastYearMonth()
    const latest = res.data.data
    if (latest && latest.year && latest.month) {
      searchForm.value.year = latest.year
      searchForm.value.month = latest.month
    } else {
      searchForm.value.year = years.value.length ? Math.max(...years.value) : ''
      searchForm.value.month = months.value.length ? Math.max(...months.value) : ''
    }
  } catch (error) {
    searchForm.value.year = years.value.length ? Math.max(...years.value) : ''
    searchForm.value.month = months.value.length ? Math.max(...months.value) : ''
  }
  handleSearch()
})

onUnmounted(() => {
  if (chartCleanup1) {
    chartCleanup1()
  }
  if (chartCleanup2) {
    chartCleanup2()
  }
  if (changeRateChartInstance) {
    changeRateChartInstance.dispose()
  }
})
</script>

<template>
  <el-card>
    <template #header>
      <div class="card-header">
        <el-icon class="header-icon"><View /></el-icon>
        <span>环比可视化</span>
      </div>
    </template>

    <div class="filter-container">
      <label for="year-select">年份</label>
      <select id="year-select" v-model="searchForm.year" @change="handleYearChange">
        <option v-for="year in years" :key="year" :value="year">{{ year }}</option>
      </select>
      <label for="month-select">月份</label>
      <select id="month-select" v-model="searchForm.month" @change="handleMonthChange">
        <option v-for="month in months" :key="month" :value="month">{{ month }}</option>
      </select>
    </div>

    <div class="chart-container">
      <div class="chart-item">
        <div id="most-change-rate-chart" class="chart-box"></div>
      </div>
      <div class="chart-item">
        <div id="low-change-rate-chart" class="chart-box"></div>
      </div>
    </div>

    <div class="change-rate-section" style="margin-top: 30px;">
      <el-divider content-position="left">环比涨幅走势查询</el-divider>

      <el-form :model="areaSearchForm" class="area-search-form">
        <el-row :gutter="20">
          <el-col :span="6">
            <el-form-item label="省">
              <el-select v-model="areaSearchForm.province" placeholder="请选择省" clearable
                @change="handleAreaProvinceChange">
                <el-option v-for="item in provinceOptions" :key="item" :label="item" :value="item" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="6">
            <el-form-item label="市">
              <el-select v-model="areaSearchForm.city" placeholder="请选择市" clearable :disabled="!areaSearchForm.province"
                @change="handleAreaCityChange">
                <el-option v-for="item in cityOptions" :key="item" :label="item" :value="item" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="6">
            <el-form-item label="县">
              <el-select v-model="areaSearchForm.county" placeholder="请选择县" clearable
                :disabled="!areaSearchForm.province || !areaSearchForm.city" @change="handleAreaCountyChange">
                <el-option v-for="item in countyOptions" :key="item" :label="item" :value="item" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="6">
            <el-form-item label="区域">
              <el-select v-model="areaSearchForm.town" placeholder="请选择区域" clearable
                :disabled="!areaSearchForm.province || !areaSearchForm.city || !areaSearchForm.county">
                <el-option v-for="item in townOptions" :key="item" :label="item" :value="item" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="6">
            <el-form-item label="开始时间">
              <el-date-picker v-model="areaSearchForm.startTime" type="month" placeholder="选择开始时间"
                value-format="YYYY-MM" :clearable="true" />
            </el-form-item>
          </el-col>
          <el-col :span="6">
            <el-form-item label="结束时间">
              <el-date-picker v-model="areaSearchForm.endTime" type="month" placeholder="选择结束时间" value-format="YYYY-MM"
                :clearable="true" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item>
              <el-button type="primary" @click="handleDrawChangeRateChart"
                :disabled="!areaSearchForm.province || !areaSearchForm.city || !areaSearchForm.county || !areaSearchForm.town">
                绘制折线图
              </el-button>
              <el-button @click="handleAreaReset">重置</el-button>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>

      <div style="margin-top: 20px;">
        <div ref="changeRateChartRef" style="width: 100%; height: 400px;"></div>
      </div>
    </div>
  </el-card>
</template>

<style scoped>
.card-header {
  font-size: 18px;
  font-weight: bold;
}

.filter-container {
  display: flex;
  gap: 15px;
  align-items: center;
  justify-content: center;
  margin-bottom: 20px;
}

.filter-container label {
  font-size: 14px;
  color: #666;
  font-weight: 500;
}

.filter-container select {
  padding: 6px 10px;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  font-size: 14px;
  min-width: 100px;
  background-color: #fff;
  cursor: pointer;
}

.filter-container select:hover {
  border-color: #1890ff;
}

.filter-container select:focus {
  outline: none;
  border-color: #1890ff;
  box-shadow: 0 0 0 2px rgba(24, 144, 255, 0.2);
}

.chart-container {
  display: flex;
  gap: 20px;
  height: 500px;
}

.chart-item {
  flex: 1;
  height: 100%
}

.chart-box {
  width: 100%;
  height: 100%;
}

.area-search-form {
  margin-top: 20px;
}
</style>