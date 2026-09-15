<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import { Loading } from '@element-plus/icons-vue'
import { getMostHeightFjArea, getAllYears, getAllMonths, getPredictCount, getMostPopularArea } from '@/api/home/home.js'
import { getJgqjzb, getFjPageList, getIpLocation, getLastYearMonth } from '@/api/admin/fj.js'
import { getDropdownData } from '@/api/user/baseRegion.js'
import * as echarts from 'echarts'
import HomeDataStatistics from './HomeDataStatistics.vue'

const chartData = ref([])
const years = ref([])
const months = ref([])
// 默认年月由后端 /fj/getLastYearMonth 接口返回的最新年月填充
const selectedYear = ref('')
const selectedMonth = ref('')
const predictCount = ref(0)
const popularAreaData = ref([])
const jgqjzbData = ref([])
const jgProvince = ref('')
const jgCity = ref('')
const jgProvinceOptions = ref([])
const jgCityOptions = ref([])
const jgSelectedYear = ref('')
const jgSelectedMonth = ref('')
// 当前定位地区房价走势
const localTrendTitle = ref('当前地区房价走势')
const localTrendData = ref([])
// loading 定位加载中 | success 有数据 | empty 无数据 | error 定位/查询失败
const localTrendStatus = ref('loading')
const localTrendMessage = ref('')

// 获取房价最高地区数据
const fetchData = async () => {
  const res = await getMostHeightFjArea(selectedYear.value, selectedMonth.value)
  chartData.value = res.data.data
  nextTick(() => {
    initChart()
  })
}

// 通用选项获取函数，减少代码重复
const fetchOptions = async (apiCall, defaultOptions = []) => {
  try {
    const res = await apiCall()
    return res.data.data
  } catch (error) {
    return defaultOptions
  }
}

const loadJgProvinces = async () => {
  const res = await getDropdownData('', '', '')
  let data = null
  data = res.data.data
  if (data) {
    jgProvinceOptions.value = data
  }
}

const loadJgCities = async () => {
  if (!jgProvince.value) return
  const res = await getDropdownData(jgProvince.value, '', '')
  let data = null
  data = res.data.data
  if (data) {
    jgCityOptions.value = data
  }
}

const fetchYears = async () => {
  years.value = await fetchOptions(getAllYears)
}

const fetchMonths = async () => {
  months.value = await fetchOptions(getAllMonths)
}

// 绘制房价最高地区柱状图
const initChart = () => {
  const chartDom = document.getElementById('top20-chart')
  // 确保容器有足够高度
  if (chartDom.offsetHeight === 0) {
    chartDom.style.height = '400px'
  }
  const myChart = echarts.init(chartDom)
  const xAxisData = chartData.value.map(item => {
    // 处理长地区名称，显示市县镇
    let result = ''
    if (item.city) result += item.city
    if (item.county) result += '-' + item.county
    if (item.town) result += '-' + item.town
    return result
  })
  const seriesData = chartData.value.map(item => item.price)
  const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'shadow'
      }
    },
    grid: {
      left: '5%',
      right: '5%',
      bottom: '5%', // 增加底部边距，防止标签重叠
      top: '10%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: xAxisData,
      axisLabel: {
        interval: 0,
        rotate: 45,
        fontSize: 13,
      }
    },
    yAxis: {
      type: 'value',
      name: '价格(元/㎡)'
    },
    series: [
      {
        name: '房价',
        type: 'bar',
        data: seriesData,
        label: {
          show: false
        },
        barWidth: '60%',
        itemStyle: {
          // 橙色垂直渐变：柱顶浅、柱底深
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#FFC04D' },
            { offset: 1, color: '#FF7A00' }
          ]),
          borderRadius: [4, 4, 0, 0]
        }
      }
    ]
  }
  myChart.setOption(option)
  const resizeObserver = new ResizeObserver(() => {
    myChart.resize()
  })
  resizeObserver.observe(chartDom)
  chartCleanup = () => {
    resizeObserver.disconnect()
    myChart.dispose()
  }
}

// 获取热门区域数据
const fetchPopularAreaData = async () => {
  const res = await getMostPopularArea()
  let data = []
  data = res.data.data
  if (Array.isArray(data)) {
    popularAreaData.value = data
    // 确保DOM更新完成后再初始化图表
    nextTick(() => {
      initPopularAreaChart()
    })
  } else {
    popularAreaData.value = []
  }
}

// 绘制热门区域柱状图
const initPopularAreaChart = () => {
  const chartDom = document.getElementById('popular-area-chart')
  const myChart = echarts.init(chartDom)
  // 确保数据不为空
  if (popularAreaData.value.length === 0) {
    const option = {
      title: {
        text: '暂无热门区域数据',
        left: 'center',
        top: 'center',
        textStyle: {
          fontSize: 14,
          color: '#999'
        }
      }
    }
    myChart.setOption(option)
    return
  }
  const xAxisData = popularAreaData.value.map(item => item.area)
  const seriesData = popularAreaData.value.map(item => item.count)
  const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'shadow'
      }
    },
    grid: {
      left: '5%',
      right: '5%',
      bottom: '15%', // 增加底部边距，防止标签重叠
      top: '10%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: xAxisData,
      axisLabel: {
        interval: 0,
        rotate: 45,
        fontSize: 13,
      }
    },
    yAxis: {
      type: 'value',
      axisLabel: {
        formatter: '{value} 次'
      }
    },
    series: [
      {
        name: '预测次数',
        type: 'bar',
        data: seriesData,
        label: {
          show: false
        },
        // 调整柱子宽度
        barWidth: '60%',
        itemStyle: {
          // 紫色垂直渐变：柱顶浅、柱底深
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#9D8DF1' },
            { offset: 1, color: '#5849B8' }
          ]),
          borderRadius: [4, 4, 0, 0]
        }
      }
    ]
  }
  myChart.setOption(option)
  const resizeObserver = new ResizeObserver(() => {
    myChart.resize()
  })
  resizeObserver.observe(chartDom)
  popularAreaChartCleanup = () => {
    resizeObserver.disconnect()
    myChart.dispose()
  }
}

let chartCleanup = null
let popularAreaChartCleanup = null
let jgqjzbChartCleanup = null
let localTrendChartCleanup = null

// 获取房价预测占比数据
const fetchJgqjzbData = async () => {
  try {
    const requestData = {
      year: jgSelectedYear.value,
      month: jgSelectedMonth.value
    }
    if (jgProvince.value) {
      requestData.province = jgProvince.value
    }
    if (jgCity.value) {
      requestData.city = jgCity.value
    }
    const res = await getJgqjzb(requestData)
    let data = null
    data = res.data.data
    if (data) {
      jgqjzbData.value = data
      nextTick(() => {
        initJgqjzbChart()
      })
    } else {
      jgqjzbData.value = []
      nextTick(() => {
        initJgqjzbChart()
      })
    }
  } catch (error) {
    jgqjzbData.value = []
    nextTick(() => {
      initJgqjzbChart()
    })
  }
}

// 绘制房价预测占比饼图
const initJgqjzbChart = () => {
  const chartDom = document.getElementById('jgqjzb-chart')
  if (jgqjzbChartCleanup) {
    jgqjzbChartCleanup()
  }
  chartDom.style.height = '380px'
  const myChart = echarts.init(chartDom)
  if (jgqjzbData.value.length === 0) {
    const option = {
      title: {
        text: '暂无数据',
        left: 'center',
        top: 'center',
        textStyle: {
          fontSize: 14,
          color: '#999'
        }
      }
    }
    myChart.setOption(option, true)
  } else {
    const option = {
      tooltip: {
        trigger: 'item',
        formatter: '{b}: {c}%'
      },
      legend: {
        orient: 'vertical',
        right: 'right',
        top: 'center',
        itemGap: 15
      },
      series: [
        {
          name: '占比',
          type: 'pie',
          radius: ['35%', '65%'],
          center: ['45%', '50%'],
          avoidLabelOverlap: true,
          itemStyle: {
            borderRadius: 10,
            borderColor: '#fff',
            borderWidth: 2
          },
          label: {
            show: true,
            formatter: '{b}: {c}%',
            distance: 20
          },
          emphasis: {
            label: {
              show: true,
              fontSize: 16,
              fontWeight: 'bold'
            }
          },
          data: jgqjzbData.value.map(item => ({
            value: item.ratio,
            name: item.priceRange
          }))
        }
      ]
    }
    myChart.setOption(option, true)
  }
  const resizeObserver = new ResizeObserver(() => {
    myChart.resize()
  })
  resizeObserver.observe(chartDom)
  jgqjzbChartCleanup = () => {
    resizeObserver.disconnect()
    myChart.dispose()
  }
}

const handleJgProvinceChange = () => {
  jgCity.value = ''
  jgCityOptions.value = []
  if (jgProvince.value) {
    loadJgCities()
  }
  fetchJgqjzbData()
}

const handleJgCityChange = () => {
  fetchJgqjzbData()
}

const handleJgYearChange = () => {
  fetchJgqjzbData()
}

const handleJgMonthChange = () => {
  fetchJgqjzbData()
}

const handleYearChange = () => {
  if (selectedYear.value && selectedMonth.value) {
    fetchData()
  }
}

const handleMonthChange = () => {
  if (selectedYear.value && selectedMonth.value) {
    fetchData()
  }
}

const fetchPredictCount = async () => {
  const res = await getPredictCount()
  let count = 0
  count = res.data.data
  if (typeof count === 'number') {
    predictCount.value = count
  } else {
    predictCount.value = 0
  }
}

// ========== 当前定位地区房价走势 ==========

// 定位返回的省份名称归一化（如：广西壮族自治区 -> 广西）
const normalizeProvince = (name) => {
  if (!name) return ''
  if (name.includes('广西')) return '广西'
  if (name.includes('广东')) return '广东'
  // 其余省份去掉 省/自治区/特别行政区 后缀
  return name.replace(/(壮族|回族|维吾尔|蒙古族)?自治区|省|特别行政区/g, '').trim()
}

// 城市去掉“市”后缀（如：南宁市 -> 南宁）
const normalizeCity = (name) => {
  if (!name) return ''
  return name.endsWith('市') ? name.slice(0, -1) : name.trim()
}

// 区县去掉“区/县”后缀（如：青秀区 -> 青秀）
const normalizeCounty = (name) => {
  if (!name) return ''
  const trimmed = name.trim()
  if (trimmed.endsWith('区') || trimmed.endsWith('县')) {
    return trimmed.slice(0, -1)
  }
  return trimmed
}

// 定位后直接查询并绘制当前地区房价走势
const fetchLocalTrend = async () => {
  localTrendStatus.value = 'loading'
  localTrendMessage.value = ''
  try {
    const locationRes = await getIpLocation()
    if (locationRes.data.code !== 0 || !locationRes.data.data) {
      localTrendStatus.value = 'error'
      localTrendMessage.value = locationRes.data.msg || '定位失败，暂无房价走势数据'
      return
    }

    const loc = locationRes.data.data
    const province = normalizeProvince(loc.province)
    const city = normalizeCity(loc.city)
    // 县：兼容 county / district 两种字段
    const county = normalizeCounty(loc.county || loc.district || '')
    // 区域（如：东葛路），保留原始名称不裁剪后缀
    const town = (loc.town || '').trim()

    if (!city) {
      localTrendStatus.value = 'error'
      localTrendMessage.value = '未定位到城市，暂无房价走势数据'
      return
    }

    // 板块标题：省不展示，县/区域为空则不拼接
    localTrendTitle.value = [city, county, town].filter(Boolean).join('-') + '房价走势'

    // 查询参数：县/区域为空时按后端约定传“全部”（与历史数据模块一致）
    const reqData = {
      pageNum: 1,
      pageSize: 1000,
      province: province || '全部',
      city: city || '全部',
      county: county || '全部',
      town: town || '全部'
    }

    const fjRes = await getFjPageList(reqData)
    const records = fjRes.data?.data?.records || []
    if (records.length === 0) {
      localTrendData.value = []
      localTrendStatus.value = 'empty'
      localTrendMessage.value = '该地区暂无房价数据'
      return
    }

    localTrendData.value = records.sort((a, b) => {
      if (a.year !== b.year) return a.year - b.year
      return a.month - b.month
    })
    localTrendStatus.value = 'success'
    await nextTick()
    initLocalTrendChart()
  } catch (error) {
    localTrendStatus.value = 'error'
    localTrendMessage.value = '定位或房价数据加载失败'
  }
}

// 绘制当前地区房价走势折线图
const initLocalTrendChart = () => {
  const chartDom = document.getElementById('local-trend-chart')
  if (!chartDom) return
  if (localTrendChartCleanup) {
    localTrendChartCleanup()
  }
  const myChart = echarts.init(chartDom)
  const dates = localTrendData.value.map(item =>
    `${item.year}-${String(item.month).padStart(2, '0')}`
  )
  const prices = localTrendData.value.map(item => item.price)
  const option = {
    tooltip: {
      trigger: 'axis'
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      top: 40,
      containLabel: true
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: dates,
      axisLabel: {
        rotate: 45,
        fontSize: 11
      }
    },
    yAxis: {
      type: 'value',
      name: '元/㎡',
      nameTextStyle: {
        fontSize: 11
      }
    },
    series: [
      {
        name: '房价',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 5,
        data: prices,
        lineStyle: {
          color: '#2563eb',
          width: 2
        },
        itemStyle: {
          color: '#2563eb'
        },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(37, 99, 235, 0.25)' },
            { offset: 1, color: 'rgba(37, 99, 235, 0.02)' }
          ])
        }
      }
    ]
  }
  myChart.setOption(option)
  const resizeObserver = new ResizeObserver(() => {
    myChart.resize()
  })
  resizeObserver.observe(chartDom)
  localTrendChartCleanup = () => {
    resizeObserver.disconnect()
    myChart.dispose()
  }
}

// 初始化两个图表的默认年月：优先取后端最新年月，接口异常时用下拉选项中的最大值兜底
const initDefaultYearMonth = async () => {
  let latest = null
  try {
    const res = await getLastYearMonth()
    latest = res.data.data
  } catch (error) {
    latest = null
  }
  if (latest && latest.year && latest.month) {
    selectedYear.value = latest.year
    selectedMonth.value = latest.month
    jgSelectedYear.value = latest.year
    jgSelectedMonth.value = latest.month
  } else {
    const fallbackYear = years.value.length ? Math.max(...years.value) : ''
    const fallbackMonth = months.value.length ? Math.max(...months.value) : ''
    selectedYear.value = fallbackYear
    selectedMonth.value = fallbackMonth
    jgSelectedYear.value = fallbackYear
    jgSelectedMonth.value = fallbackMonth
  }
}

onMounted(async () => {
  // 以下请求不依赖年月，并行先行
  fetchLocalTrend()
  fetchPredictCount()
  fetchPopularAreaData()
  loadJgProvinces()
  // 先加载年月下拉选项，再获取后端最新年月作为两个图表的默认值，最后查询图表数据
  await Promise.all([fetchYears(), fetchMonths()])
  await initDefaultYearMonth()
  fetchData()
  fetchJgqjzbData()
})

onUnmounted(() => {
  if (chartCleanup) {
    chartCleanup()
  }
  if (popularAreaChartCleanup) {
    popularAreaChartCleanup()
  }
  if (jgqjzbChartCleanup) {
    jgqjzbChartCleanup()
  }
  if (localTrendChartCleanup) {
    localTrendChartCleanup()
  }
})
</script>

<template>
  <div class="home-container">
    <!-- 数据总览 KPI -->
    <HomeDataStatistics />
    <div class="top-half">
      <div class="section top20-chart">
        <div class="section-title">房价最高地区top10</div>
        <div class="filter-container">
          <label for="year-select">年份</label>
          <select id="year-select" v-model="selectedYear" @change="handleYearChange">
            <option v-for="year in years" :key="year" :value="year">{{ year }}</option>
          </select>
          <label for="month-select">月份</label>
          <select id="month-select" v-model="selectedMonth" @change="handleMonthChange">
            <option v-for="month in months" :key="month" :value="month">{{ month }}</option>
          </select>
        </div>
        <div id="top20-chart"></div>
      </div>
      <div class="section price-range">
        <div class="section-title">价格区间占比</div>
        <div class="jg-filter-container">
          <div class="jg-filter-item">
            <label>省</label>
            <el-select v-model="jgProvince" placeholder="请选择省" clearable @change="handleJgProvinceChange"
              class="jg-select">
              <el-option v-for="item in jgProvinceOptions" :key="item" :label="item" :value="item" />
            </el-select>
          </div>
          <div class="jg-filter-item">
            <label>市</label>
            <el-select v-model="jgCity" placeholder="请选择市" clearable :disabled="!jgProvince"
              @change="handleJgCityChange" class="jg-select">
              <el-option v-for="item in jgCityOptions" :key="item" :label="item" :value="item" />
            </el-select>
          </div>
          <div class="jg-filter-item">
            <label>年份</label>
            <select v-model="jgSelectedYear" @change="handleJgYearChange">
              <option v-for="year in years" :key="year" :value="year">{{ year }}</option>
            </select>
          </div>
          <div class="jg-filter-item">
            <label>月份</label>
            <select v-model="jgSelectedMonth" @change="handleJgMonthChange">
              <option v-for="month in months" :key="month" :value="month">{{ month }}</option>
            </select>
          </div>
        </div>
        <div id="jgqjzb-chart"></div>
      </div>
    </div>
    <div class="bottom-half">
      <div class="section predict-stat">
        <div class="section-title">预测统计</div>
        <div class="stat-content">本系统共完成预测：<span class="stat-number">{{ predictCount }}</span>次</div>
        <div id="popular-area-chart"></div>
      </div>
      <div class="section local-trend-section">
        <div class="section-title">{{ localTrendTitle }}</div>
        <div class="local-trend-body">
          <div v-show="localTrendStatus === 'success'" id="local-trend-chart"></div>
          <div v-if="localTrendStatus === 'loading'" class="local-trend-tip">
            <el-icon class="is-loading"><Loading /></el-icon>
            <span>正在定位并加载房价走势…</span>
          </div>
          <div v-else-if="localTrendStatus !== 'success'" class="local-trend-tip">
            <span>{{ localTrendMessage }}</span>
          </div>
        </div>
      </div>
    </div>
    <!-- 底部 -->
    <el-footer class="bottom">
      <div class="contact-admin">联系管理员：3398000671</div>
      <div class="copyright">房价预测系统 ©2026 Created by HJL</div>
    </el-footer>
  </div>
</template>

<style scoped>
.home-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.home-header {
  margin-bottom: 10px;
}

.home-subtitle {
  margin: 0;
  font-size: 14px;
  color: #9aa3b2;
}

.top-half {
  height: 460px;
  display: flex;
  gap: 10px;
  margin-bottom: 10px;
}

.bottom-half {
  height: 400px;
  display: flex;
  gap: 10px;
}

.section {
  background: #fff;
  border: 1px solid #edf0f5;
  border-radius: 14px;
  box-shadow: 0 1px 2px rgba(31, 41, 55, 0.04), 0 6px 20px rgba(31, 41, 55, 0.05);
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 14px 16px 10px;
  overflow: hidden;
  animation: homeCardIn 0.35s ease;
}

@keyframes homeCardIn {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.section-title {
  position: relative;
  font-size: 15px;
  font-weight: 600;
  color: #1f2937;
  margin-bottom: 12px;
  padding-bottom: 8px;
  text-align: center;

  &::after {
    content: '';
    position: absolute;
    left: 50%;
    bottom: 0;
    transform: translateX(-50%);
    width: 32px;
    height: 3px;
    border-radius: 3px;
    background: linear-gradient(90deg, #4f94f7, #2563eb);
  }
}

.stat-content {
  text-align: center;
  font-size: 14px;
  color: #6b7280;
}

.stat-number {
  font-weight: 700;
  color: #2563eb;
  font-size: 17px;
  margin: 0 2px;
}

.section-content {
  padding: 0 10px;
  font-size: 14px;
  line-height: 1.6;
  color: #666;
}

.top20-chart {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.filter-container {
  display: flex;
  gap: 15px;
  padding: 0 10px 10px;
  align-items: center;
  justify-content: center;
}

.filter-container label {
  font-size: 14px;
  color: #666;
  font-weight: 500;
}

.filter-container select {
  padding: 7px 12px;
  border: 1px solid #dce2ea;
  border-radius: 8px;
  font-size: 14px;
  min-width: 100px;
  background-color: #fff;
  cursor: pointer;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.filter-container select:hover {
  border-color: #3b82f6;
}

.filter-container select:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.15);
}

#top20-chart {
  flex: 1;
  min-height: 0;
}

#popular-area-chart {
  flex: 1;
  min-height: 0;
}

.local-trend-body {
  flex: 1;
  position: relative;
  min-height: 0;
}

#local-trend-chart {
  width: 100%;
  height: 100%;
}

.local-trend-tip {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: #909399;
  font-size: 14px;
}

.bottom {
  height: auto;
  display: flex;
  align-items: center;
  position: sticky;
  bottom: 0;
  margin-top: 12px;
  padding: 8px 0;
  background-color: transparent;
  color: #6b7280;
}

.contact-admin {
  position: absolute;
  left: 20px;
  font-size: 14px;
}

.copyright {
  width: 100%;
  text-align: center;
}

.price-range {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.jg-filter-container {
  display: flex;
  flex-wrap: wrap;
  gap: 15px;
  align-items: center;
  justify-content: center;
  margin-bottom: 10px;
}

.jg-filter-item {
  display: flex;
  align-items: center;
  gap: 10px;
}

.jg-filter-item label {
  font-size: 14px;
  color: #666;
  font-weight: 500;
  white-space: nowrap;
}

.jg-filter-item select {
  padding: 7px 12px;
  border: 1px solid #dce2ea;
  border-radius: 8px;
  font-size: 14px;
  min-width: 100px;
  background-color: #fff;
  cursor: pointer;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.jg-filter-item select:hover {
  border-color: #3b82f6;
}

.jg-filter-item select:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.15);
}

.jg-select {
  min-width: 100px;
}

#jgqjzb-chart {
  flex: 1;
  min-height: 0;
}
</style>