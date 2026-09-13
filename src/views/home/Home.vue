<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import { getMostHeightFjArea, getAllYears, getAllMonths, getPredictCount, getMostPopularArea } from '@/api/home/home.js'
import { getArticleTotalPageList, getArticleById } from '@/api/user/article.js'
import { getJgqjzb } from '@/api/admin/fj.js'
import { getDropdownData } from '@/api/user/baseRegion.js'
import * as echarts from 'echarts'
import HomeDataStatistics from './HomeDataStatistics.vue'

const chartData = ref([])
const years = ref([])
const months = ref([])
const selectedYear = ref(2025)
const selectedMonth = ref(12)
const predictCount = ref(0)
const popularAreaData = ref([])
const jgqjzbData = ref([])
const jgProvince = ref('')
const jgCity = ref('')
const jgProvinceOptions = ref([])
const jgCityOptions = ref([])
const jgSelectedYear = ref(2025)
const jgSelectedMonth = ref(12)
const articleList = ref([])
const detailDialogVisible = ref(false)

const articleDetail = ref({
  title: '',
  content: '',
  coverImg: '',
  name: '',
  uploadTime: ''
})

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
  // 确保容器有足够高度
  chartDom.style.height = '300px'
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

const fetchArticleList = async () => {
  const res = await getArticleTotalPageList({
    pageNum: 1,
    pageSize: 10
  })
  articleList.value = res.data.data.records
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

const formatDate = (dateStr) => {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hour = String(date.getHours()).padStart(2, '0')
  const minute = String(date.getMinutes()).padStart(2, '0')
  const second = String(date.getSeconds()).padStart(2, '0')
  return `${year}-${month}-${day} ${hour}:${minute}:${second}`
}

const getAuthorName = (name) => {
  return name || '未知'
}

const handleViewArticleDetail = async (id) => {
  const res = await getArticleById(id)
  let data = null
  data = res.data.data
  if (data) {
    articleDetail.value = {
      title: data.title,
      content: data.content,
      coverImg: data.coverImg,
      name: data.name,
      uploadTime: data.uploadTime
    }
    detailDialogVisible.value = true
  }
}

onMounted(() => {
  fetchYears()
  fetchMonths()
  fetchData()
  fetchArticleList()
  fetchPredictCount()
  fetchPopularAreaData()
  loadJgProvinces()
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
      <div class="section article-list-section">
        <div class="section-title">文章</div>
        <div class="article-list-container">
          <div v-for="item in articleList" :key="item.id" class="article-item">
            <div class="article-title">
              <a href="javascript:void(0)" @click="handleViewArticleDetail(item.id)">{{ item.title }}</a>
            </div>
          </div>
        </div>
      </div>
    </div>
    <!-- 底部 -->
    <el-footer class="bottom">
      <div class="contact-admin">联系管理员：15078314216</div>
      <div class="copyright">房价预测系统 ©2026 Created by HJL</div>
    </el-footer>
  </div>

  <el-dialog v-model="detailDialogVisible" title="文章详情" width="700px">
    <div class="article-detail">
      <div v-if="articleDetail.coverImg" class="article-cover">
        <img :src="articleDetail.coverImg" alt="封面" />
      </div>
      <h2 class="detail-title">{{ articleDetail.title }}</h2>
      <div class="detail-meta">
        <span class="detail-author">作者: {{ getAuthorName(articleDetail.name) }}</span>
        <span class="detail-time">{{ formatDate(articleDetail.uploadTime) }}</span>
      </div>
      <div class="detail-content">
        <pre>{{ articleDetail.content }}</pre>
      </div>
    </div>
  </el-dialog>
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
  height: 340px;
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
  height: 300px;
  min-height: 300px;
  top: -20px;
}

.article-list-section {
  height: 340px;
}

.predict-stat {
  height: 340px;
  display: flex;
  flex-direction: column;
  padding: 10px;
}



.article-list-container {
  flex: 1;
  overflow-y: auto;
  padding: 0 10px 10px;
}

.article-item {
  padding: 11px 10px;
  border-bottom: 1px solid #f0f2f6;
  border-radius: 8px;
  transition: background-color 0.2s;
}

.article-item:hover {
  background: #f8fafc;
}

.article-item:last-child {
  border-bottom: none;
}

.article-title {
  font-size: 14px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.article-title a {
  color: #3b82f6;
  text-decoration: none;
  transition: color 0.2s;
}

.article-title a:hover {
  color: #2563eb;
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

<style>
.article-detail {
  padding: 10px 0;
}

.article-cover {
  margin-bottom: 20px;
  text-align: center;
}

.article-cover img {
  max-width: 100%;
  max-height: 300px;
  border-radius: 8px;
}

.detail-title {
  font-size: 22px;
  font-weight: bold;
  color: #303133;
  margin-bottom: 15px;
  line-height: 1.4;
}

.detail-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 15px;
  border-bottom: 1px solid #ebeef5;
  margin-bottom: 20px;
}

.detail-author {
  font-size: 14px;
  color: #606266;
}

.detail-time {
  font-size: 14px;
  color: #909399;
}

.detail-content {
  font-size: 15px;
  line-height: 1.8;
  color: #303133;
}

.detail-content pre {
  white-space: pre-wrap;
  word-wrap: break-word;
  margin: 0;
  font-family: inherit;
}
</style>