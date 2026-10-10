<script setup>
import { ref, onMounted, nextTick } from 'vue'
import { Histogram } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { getFjdb, getFjPageList, getLastYearMonth } from '@/api/admin/fj.js'
import { getAllYears, getAllMonths } from '@/api/home/home.js'
import * as echarts from 'echarts'
import { getDropdownData } from '@/api/user/baseRegion.js'

const chartRef = ref(null)
let chartInstance = null
const lineChartRef = ref(null)
let lineChartInstance = null
const years = ref([])
const months = ref([])

// 默认年月由后端 /fj/getLastYearMonth 接口返回的最新年月填充
const defaultYear = ref('')
const defaultMonth = ref('')

const area1 = ref({
  province: '',
  city: '',
  county: '',
  town: '',
  year: '',
  month: ''
})

const area2 = ref({
  province: '',
  city: '',
  county: '',
  town: '',
  year: '',
  month: ''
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
const lineData1 = ref([])
const lineData2 = ref([])
const loadYears = async () => {
  const res = await getAllYears()
  if (res.data && res.data.data) {
    years.value = res.data.data
  }
}

const loadMonths = async () => {
  const res = await getAllMonths()
  if (res.data && res.data.data) {
    months.value = res.data.data
  }
}

const loadProvinces = async () => {
  const res = await getDropdownData('', '', '')
  if (res.data && res.data.data) {
    provinceOptions.value = res.data.data
  }
}

const loadCities = async (province, cityOptions) => {
  if (!province) return
  const res = await getDropdownData(province, '', '')
  if (res.data && res.data.data) {
    cityOptions.value = res.data.data
  }
}

const loadCounties = async (province, city, countyOptions) => {
  if (!province || !city) return
  const res = await getDropdownData(province, city, '')
  if (res.data && res.data.data) {
    countyOptions.value = res.data.data
  }
}

const loadTowns = async (province, city, county, townOptions) => {
  if (!province || !city || !county) return
  const res = await getDropdownData(province, city, county)
  if (res.data && res.data.data) {
    townOptions.value = res.data.data
  }
}

const isAreaComplete = (area) => {
  return area.province && area.city && area.county && area.town && area.year && area.month
}

const isAreaFourLevelComplete = (area) => {
  return area.province && area.city && area.county && area.town
}

// 省份选择器改变时触发
const handleProvinceChange = (areaNum) => {
  if (areaNum === 1) {
    area1.value.city = ''
    area1.value.county = ''
    area1.value.town = ''
    cityOptions1.value = []
    countyOptions1.value = []
    townOptions1.value = []
    price1.value = null
    lineData1.value = []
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
    lineData2.value = []
    if (area2.value.province) {
      loadCities(area2.value.province, cityOptions2)
    }
  }
  checkAndFetchData()
  renderLineChart()
}

// 城市选择器改变时触发
const handleCityChange = (areaNum) => {
  if (areaNum === 1) {
    area1.value.county = ''
    area1.value.town = ''
    countyOptions1.value = []
    townOptions1.value = []
    price1.value = null
    lineData1.value = []
    if (area1.value.city) {
      loadCounties(area1.value.province, area1.value.city, countyOptions1)
    }
  } else if (areaNum === 2) {
    area2.value.county = ''
    area2.value.town = ''
    countyOptions2.value = []
    townOptions2.value = []
    price2.value = null
    lineData2.value = []
    if (area2.value.city) {
      loadCounties(area2.value.province, area2.value.city, countyOptions2)
    }
  }
  checkAndFetchData()
  renderLineChart()
}

// 区县选择器改变时触发
const handleCountyChange = (areaNum) => {
  if (areaNum === 1) {
    area1.value.town = ''
    townOptions1.value = []
    price1.value = null
    lineData1.value = []
    if (area1.value.county) {
      loadTowns(area1.value.province, area1.value.city, area1.value.county, townOptions1)
    }
  } else if (areaNum === 2) {
    area2.value.town = ''
    townOptions2.value = []
    price2.value = null
    lineData2.value = []
    if (area2.value.county) {
      loadTowns(area2.value.province, area2.value.city, area2.value.county, townOptions2)
    }
  }
  checkAndFetchData()
  renderLineChart()
}

// 乡镇选择器改变时触发
const handleTownChange = (areaNum) => {
  if (areaNum === 1) {
    price1.value = null
    lineData1.value = []
    if (isAreaFourLevelComplete(area1.value)) {
      fetchLineData(1)
    }
  } else if (areaNum === 2) {
    price2.value = null
    lineData2.value = []
    if (isAreaFourLevelComplete(area2.value)) {
      fetchLineData(2)
    }
  }
  checkAndFetchData()
  renderLineChart()
}

// 年份选择器改变时触发
const handleYearChange = (areaNum) => {
  if (areaNum === 1) {
    price1.value = null
  } else if (areaNum === 2) {
    price2.value = null
  }
  checkAndFetchData()
}

// 月份选择器改变时触发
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
}

// 获取历史数据
const fetchLineData = async (areaNum) => {
  const area = areaNum === 1 ? area1.value : area2.value
  const res = await getFjPageList({
    province: area.province,
    city: area.city,
    county: area.county,
    town: area.town,
    pageNum: 1,
    pageSize: 9999
  })
  if (res.data && res.data.data && res.data.data.records) {
    const records = res.data.data.records
    const sorted = [...records].sort((a, b) => {
      if (a.year !== b.year) return a.year - b.year
      return a.month - b.month
    })
    if (areaNum === 1) {
      lineData1.value = sorted
    } else {
      lineData2.value = sorted
    }
    nextTick(() => {
      renderLineChart()
    })
  } else {
    if (areaNum === 1) {
      lineData1.value = []
    } else {
      lineData2.value = []
    }
  }
}

// 拼接地区名：空值和“全部”层级不显示，如 广西-南宁-青秀
const joinAreaParts = (area) => {
  return [area.province, area.city, area.county, area.town]
    .filter(item => item && item !== '全部')
    .join('-')
}

const getAreaName = (area) => {
  if (!area.province) return ''
  let name = joinAreaParts(area)
  if (area.year && area.month) name += ` (${area.year}年${area.month}月)`
  return name
}

const initChart = () => {
  chartInstance = echarts.init(chartRef.value)
  window.addEventListener('resize', () => {
    chartInstance && chartInstance.resize()
  })
}

// 绘制对比柱状图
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
  // 标题/文件名：拼接实际参与对比的地区，“全部”层级不显示
  const compareAreas = [
    price1.value !== null ? getAreaShortName(area1.value) : '',
    price2.value !== null ? getAreaShortName(area2.value) : ''
  ].filter(Boolean)
  // 仅一个地区时不加“对比”，两个地区时才显示“A 与 B 房价对比”
  const chartTitle = compareAreas.length === 2
    ? `${compareAreas.join(' 与 ')} 房价对比`
    : (compareAreas[0] ? `${compareAreas[0]} 房价` : '房价对比')
  const option = {
    title: {
      text: chartTitle,
      left: 'center',
      top: 5
    },
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'shadow'
      },
      formatter: function (params) {
        const param = params[0]
        return `${param.name}<br/>房价: ${param.value}元/㎡`
      }
    },
    toolbox: {
      feature: {
        saveAsImage: {
          title: '下载图片',
          type: 'png',
          name: chartTitle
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
        rotate: 0,
        fontSize: 15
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
          color: function (params) {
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

const getAreaShortName = (area) => {
  if (!area.province) return ''
  return joinAreaParts(area)
}

const initLineChart = () => {
  lineChartInstance = echarts.init(lineChartRef.value)
  window.addEventListener('resize', () => {
    lineChartInstance && lineChartInstance.resize()
  })
}

// 绘制对比折线图
const renderLineChart = () => {
  if (!lineChartInstance) {
    initLineChart()
    if (!lineChartInstance) {
      setTimeout(() => renderLineChart(), 100)
      return
    }
  }
  const allTimeSet = new Set()
  lineData1.value.forEach(item => {
    allTimeSet.add(`${item.year}-${String(item.month).padStart(2, '0')}`)
  })
  lineData2.value.forEach(item => {
    allTimeSet.add(`${item.year}-${String(item.month).padStart(2, '0')}`)
  })
  const xAxisData = [...allTimeSet].sort()
  const series = []
  if (lineData1.value.length > 0) {
    const dataMap = {}
    lineData1.value.forEach(item => {
      dataMap[`${item.year}-${String(item.month).padStart(2, '0')}`] = item.price
    })
    const seriesData = xAxisData.map(time => dataMap[time] ?? null)
    series.push({
      name: getAreaShortName(area1.value),
      type: 'line',
      data: seriesData,
      smooth: true,
      symbol: 'circle',
      symbolSize: 6,
      lineStyle: {
        width: 2,
        color: '#409eff'
      },
      itemStyle: {
        color: '#409eff'
      }
    })
  }
  if (lineData2.value.length > 0) {
    const dataMap = {}
    lineData2.value.forEach(item => {
      dataMap[`${item.year}-${String(item.month).padStart(2, '0')}`] = item.price
    })
    const seriesData = xAxisData.map(time => dataMap[time] ?? null)
    series.push({
      name: getAreaShortName(area2.value),
      type: 'line',
      data: seriesData,
      smooth: true,
      symbol: 'circle',
      symbolSize: 6,
      lineStyle: {
        width: 2,
        color: '#f56c6c'
      },
      itemStyle: {
        color: '#f56c6c'
      }
    })
  }
  if (series.length === 0) {
    lineChartInstance.clear()
    return
  }
  // 标题/文件名：拼接实际有走势数据的地区，“全部”层级不显示
  const seriesNames = series.map(item => item.name).filter(Boolean)
  // 仅一个地区时不加“对比”，两个地区时才显示“A 与 B 房价走势对比”
  const lineChartTitle = seriesNames.length === 2
    ? `${seriesNames.join(' 与 ')} 房价走势对比`
    : (seriesNames[0] ? `${seriesNames[0]} 房价走势` : '房价走势对比')
  const option = {
    title: {
      text: lineChartTitle,
      left: 'center',
      top: 5
    },
    tooltip: {
      trigger: 'axis',
      formatter: function (params) {
        let html = params[0].axisValue + '<br/>'
        params.forEach(param => {
          if (param.value !== null && param.value !== undefined) {
            html += `${param.marker} ${param.seriesName}: ${param.value}元/㎡<br/>`
          }
        })
        return html
      }
    },
    legend: {
      top: 45,
      left: 'center',
      textStyle: {
        fontSize: 12
      }
    },
    toolbox: {
      feature: {
        saveAsImage: {
          title: '下载图片',
          type: 'png',
          name: lineChartTitle
        }
      },
      right: 10,
      top: 10
    },
    grid: {
      left: '5%',
      right: '5%',
      bottom: '12%',
      top: '80px',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: xAxisData,
      axisLabel: {
        rotate: 45,
        fontSize: 11
      }
    },
    yAxis: {
      type: 'value',
      name: '价格(元/㎡)',
      axisLabel: {
        formatter: '{value}'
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
    series
  }
  lineChartInstance.setOption(option, true)
}

// 重置对比
const handleReset = () => {
  area1.value = {
    province: '',
    city: '',
    county: '',
    town: '',
    year: defaultYear.value,
    month: defaultMonth.value
  }
  area2.value = {
    province: '',
    city: '',
    county: '',
    town: '',
    year: defaultYear.value,
    month: defaultMonth.value
  }
  cityOptions1.value = []
  cityOptions2.value = []
  countyOptions1.value = []
  countyOptions2.value = []
  townOptions1.value = []
  townOptions2.value = []
  price1.value = null
  price2.value = null
  lineData1.value = []
  lineData2.value = []
  if (chartInstance) {
    chartInstance.clear()
  }
  if (lineChartInstance) {
    lineChartInstance.clear()
  }
}

onMounted(async () => {
  loadProvinces()
  nextTick(() => {
    initChart()
    initLineChart()
  })
  // 先加载年月下拉选项，再获取后端最新年月作为两组地区的默认值
  await Promise.all([loadYears(), loadMonths()])
  try {
    const res = await getLastYearMonth()
    const latest = res.data.data
    if (latest && latest.year && latest.month) {
      defaultYear.value = latest.year
      defaultMonth.value = latest.month
    } else {
      defaultYear.value = years.value.length ? Math.max(...years.value) : ''
      defaultMonth.value = months.value.length ? Math.max(...months.value) : ''
    }
  } catch (error) {
    defaultYear.value = years.value.length ? Math.max(...years.value) : ''
    defaultMonth.value = months.value.length ? Math.max(...months.value) : ''
  }
  area1.value.year = defaultYear.value
  area1.value.month = defaultMonth.value
  area2.value.year = defaultYear.value
  area2.value.month = defaultMonth.value
})
</script>

<template>
  <el-card>
    <template #header>
      <div class="card-header">
        <el-icon class="header-icon"><Histogram /></el-icon>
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
                <el-select v-model="area1.city" placeholder="请选择市" clearable :disabled="!area1.province"
                  @change="handleCityChange(1)">
                  <el-option v-for="item in cityOptions1" :key="item" :label="item" :value="item" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="6">
              <el-form-item>
                <el-select v-model="area1.county" placeholder="请选择县" clearable
                  :disabled="!area1.province || !area1.city" @change="handleCountyChange(1)">
                  <el-option v-for="item in countyOptions1" :key="item" :label="item" :value="item" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="6">
              <el-form-item>
                <el-select v-model="area1.town" placeholder="请选择区域" clearable
                  :disabled="!area1.province || !area1.city || !area1.county" @change="handleTownChange(1)">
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
                <el-select v-model="area2.city" placeholder="请选择市" clearable :disabled="!area2.province"
                  @change="handleCityChange(2)">
                  <el-option v-for="item in cityOptions2" :key="item" :label="item" :value="item" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="6">
              <el-form-item>
                <el-select v-model="area2.county" placeholder="请选择县" clearable
                  :disabled="!area2.province || !area2.city" @change="handleCountyChange(2)">
                  <el-option v-for="item in countyOptions2" :key="item" :label="item" :value="item" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="6">
              <el-form-item>
                <el-select v-model="area2.town" placeholder="请选择区域" clearable
                  :disabled="!area2.province || !area2.city || !area2.county" @change="handleTownChange(2)">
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
      </div>
    </div>

    <div class="button-container">
      <el-button @click="handleReset">重置</el-button>
    </div>

    <div style="margin-top: 20px;">
      <div ref="chartRef" style="width: 100%; height: 500px;"></div>
    </div>

    <div style="margin-top: 20px;">
      <div ref="lineChartRef" style="width: 100%; height: 500px;"></div>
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

.button-container {
  display: flex;
  justify-content: center;
  gap: 12px;
}
</style>
