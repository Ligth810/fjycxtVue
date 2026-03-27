<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import { getMostHeightFjArea, getAllYears, getAllMonths, getPredictCount, getMostPopularArea } from '@/api/home/home.js'
import { getArticleTotalPageList, getArticleById } from '@/api/user/article.js'
import { getJgqjzb, getDropdownData } from '@/api/admin/fj.js'
import { ElMessage } from 'element-plus'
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
const articleDetail = ref({
  title: '',
  content: '',
  coverImg: '',
  name: '',
  uploadTime: ''
})
const detailDialogVisible = ref(false)

const fetchData = async () => {
  try {
    const res = await getMostHeightFjArea(selectedYear.value, selectedMonth.value)
    console.log('房价最高地区数据:', res.data)
    chartData.value = res.data
    // 确保DOM更新完成后再初始化图表
    nextTick(() => {
      initChart()
    })
  } catch (error) {
    console.error('获取房价最高地区数据失败:', error)
  }
}

// 通用选项获取函数，减少代码重复
const fetchOptions = async (apiCall, defaultOptions = []) => {
  try {
    const res = await apiCall()
    console.log('响应数据:', res)
    // 处理不同的响应格式
    if (res.data && Array.isArray(res.data)) {
      return res.data
    } else if (Array.isArray(res)) {
      return res
    } else {
      return []
    }
  } catch (error) {
    console.error('获取数据失败:', error)
    return defaultOptions
  }
}

const fetchYears = async () => {
  years.value = await fetchOptions(getAllYears)
  console.log('处理后的年份数据:', years.value)
}

const fetchMonths = async () => {
  months.value = await fetchOptions(getAllMonths)
  console.log('处理后的月份数据:', months.value)
}

const initChart = () => {
  const chartDom = document.getElementById('top20-chart')
  if (!chartDom) {
    console.error('图表容器未找到')
    return
  }

  // 确保容器有足够高度
  if (chartDom.offsetHeight === 0) {
    chartDom.style.height = '400px'
    console.log('设置图表容器高度为400px')
  }

  console.log('图表容器尺寸:', chartDom.offsetWidth, chartDom.offsetHeight)

  const myChart = echarts.init(chartDom)

  console.log('图表数据:', chartData.value)

  const xAxisData = chartData.value.map(item => {
    // 处理长地区名称，显示市县镇
    let result = ''
    if (item.city) result += item.city
    if (item.county) result += '-' + item.county
    if (item.town) result += '-' + item.town
    return result
  })

  const seriesData = chartData.value.map(item => item.price)

  console.log('X轴数据:', xAxisData)
  console.log('系列数据:', seriesData)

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
        fontSize: 10,
      }
    },
    yAxis: {
      type: 'value',
      axisLabel: {
        formatter: '{value} 元'
      }
    },
    series: [
      {
        name: '房价',
        type: 'bar',
        data: seriesData,
        label: {
          show: false
        },
        // 调整柱子宽度
        barWidth: '60%'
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

const initPopularAreaChart = () => {
  const chartDom = document.getElementById('popular-area-chart')
  if (!chartDom) {
    console.error('热门区域图表容器未找到')
    return
  }

  // 确保容器有足够高度
  chartDom.style.height = '280px'
  console.log('设置热门区域图表容器高度为280px')

  console.log('热门区域图表容器尺寸:', chartDom.offsetWidth, chartDom.offsetHeight)

  const myChart = echarts.init(chartDom)

  console.log('热门区域图表数据:', popularAreaData.value)

  // 确保数据不为空
  if (popularAreaData.value.length === 0) {
    console.log('热门区域数据为空，显示提示')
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

  console.log('热门区域X轴数据:', xAxisData)
  console.log('热门区域系列数据:', seriesData)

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
        fontSize: 10,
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
        barWidth: '60%'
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

const loadJgProvinces = async () => {
  try {
    const res = await getDropdownData('', '', '')
    let data = null
    if (Array.isArray(res)) {
      data = res
    } else if (res.data && Array.isArray(res.data)) {
      data = res.data
    } else if (res.data && res.data.data && Array.isArray(res.data.data)) {
      data = res.data.data
    }
    if (data) {
      jgProvinceOptions.value = data
    }
  } catch (error) {
    console.error('获取省份列表失败:', error)
  }
}

const loadJgCities = async () => {
  if (!jgProvince.value) return
  try {
    const res = await getDropdownData(jgProvince.value, '', '')
    let data = null
    if (Array.isArray(res)) {
      data = res
    } else if (res.data && Array.isArray(res.data)) {
      data = res.data
    } else if (res.data && res.data.data && Array.isArray(res.data.data)) {
      data = res.data.data
    }
    if (data) {
      jgCityOptions.value = data
    }
  } catch (error) {
    console.error('获取城市列表失败:', error)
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
    console.log('价格区间占比响应数据:', res)
    if (Array.isArray(res)) {
      data = res
    } else if (res.data && Array.isArray(res.data)) {
      data = res.data
    } else if (res.data && res.data.data && Array.isArray(res.data.data)) {
      data = res.data.data
    }
    console.log('处理后的价格区间占比数据:', data)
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
    console.error('获取价格区间占比数据失败:', error)
    jgqjzbData.value = []
    nextTick(() => {
      initJgqjzbChart()
    })
  }
}

const initJgqjzbChart = () => {
  const chartDom = document.getElementById('jgqjzb-chart')
  if (!chartDom) {
    console.error('价格区间占比图表容器未找到')
    return
  }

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
  try {
    const res = await getArticleTotalPageList({
      pageNum: 1,
      pageSize: 10
    })
    console.log('获取文章列表响应:', res)

    if (res.data && res.data.records) {
      articleList.value = res.data.records
    } else if (res.records) {
      articleList.value = res.records
    }
  } catch (error) {
    console.error('获取文章列表失败:', error)
  }
}

const fetchPredictCount = async () => {
  try {
    const res = await getPredictCount()
    console.log('获取预测次数响应:', res)

    // 后端直接返回数字，没有code和data包装
    let count = 0
    if (res.data !== undefined) {
      // 如果是axios响应格式，数据在res.data中
      count = res.data
    } else {
      // 如果是直接返回的数据
      count = res
    }

    // 确保是数字类型
    if (typeof count === 'number') {
      predictCount.value = count
      console.log('预测次数处理完成:', predictCount.value)
    } else {
      console.error('预测次数不是数字类型:', count)
      predictCount.value = 0
    }
  } catch (error) {
    console.error('获取预测次数失败:', error)
    console.log('错误详情:', error.response || error)
  }
}

const fetchPopularAreaData = async () => {
  try {
    const res = await getMostPopularArea()
    console.log('获取热门区域数据响应:', res)

    // 后端直接返回List<MostPopularAreaVO>，没有code和data包装
    let data = []
    if (res.data !== undefined) {
      // 如果是axios响应格式，数据在res.data中
      data = res.data
    } else {
      // 如果是直接返回的数据
      data = res
    }

    // 确保是数组类型
    if (Array.isArray(data)) {
      popularAreaData.value = data
      console.log('热门区域数据处理完成:', popularAreaData.value)
      console.log('热门区域数据长度:', popularAreaData.value.length)
      // 确保DOM更新完成后再初始化图表
      nextTick(() => {
        initPopularAreaChart()
      })
    } else {
      console.error('热门区域数据不是数组类型:', data)
      popularAreaData.value = []
    }
  } catch (error) {
    console.error('获取热门区域数据失败:', error)
    console.log('错误详情:', error.response || error)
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
  try {
    const res = await getArticleById(id)
    console.log('获取文章详情响应:', res)

    let data = null
    if (res.data && res.data.title) {
      data = res.data
    } else if (res.title) {
      data = res
    }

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
  } catch (error) {
    console.error('获取文章详情失败:', error)
    ElMessage.error('获取文章详情失败')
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
    <div class="top-half">
      <div class="section top20-chart">
        <div class="section-title">房价最高地区top20</div>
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
            <el-select v-model="jgProvince" placeholder="请选择省" clearable @change="handleJgProvinceChange" class="jg-select">
              <el-option v-for="item in jgProvinceOptions" :key="item" :label="item" :value="item" />
            </el-select>
          </div>
          <div class="jg-filter-item">
            <label>市</label>
            <el-select v-model="jgCity" placeholder="请选择市" clearable :disabled="!jgProvince" @change="handleJgCityChange" class="jg-select">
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
      <div class="section data-stat">
        <div class="section-title">房价数据统计</div>
        <HomeDataStatistics />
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
  height: 100vh;
  display: flex;
  flex-direction: column;
}

.top-half {
  height: 500px;
  display: flex;
  gap: 10px;
  margin-bottom: 10px;
}

.bottom-half {
  height: 300px;
  display: flex;
  gap: 10px;
}

.section {
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  flex: 1;
  display: flex;
  flex-direction: column;
  padding-top: 10px;
}

.section-title {
  font-size: 16px;
  font-weight: bold;
  color: #333;
  margin-bottom: 10px;
  text-align: center;
}

.stat-content {
  text-align: center;
  font-size: 14px;
  color: #666;
  margin-bottom: 20px;
}

.stat-number {
  font-weight: bold;
  color: #333;
  font-size: 16px;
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

#top20-chart {
  flex: 1;
  min-height: 0;
}

#popular-area-chart {
  flex: 1;
  min-height: 0;
  min-height: 230px;
  top: -20px;
}

.article-list-section {
  height: 280px;
}

.data-stat {
  height: 280px;
}

.predict-stat {
  height: 280px;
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
  padding: 12px 0;
  border-bottom: 1px solid #e4e7ed;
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
  color: #409eff;
  text-decoration: none;
  transition: color 0.3s;
}

.article-title a:hover {
  color: #66b1ff;
  text-decoration: underline;
}

.bottom {
  height: 10vh;
  display: flex;
  align-items: center;
  position: sticky;
  bottom: 0;
  background-color: #f0f8ff;
}

.contact-admin {
  position: absolute;
  left: 20px;
  font-size: 14px;
  font-family: "宋体", "SimSun", serif;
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
  padding: 6px 10px;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  font-size: 14px;
  min-width: 100px;
  background-color: #fff;
  cursor: pointer;
}

.jg-filter-item select:hover {
  border-color: #1890ff;
}

.jg-filter-item select:focus {
  outline: none;
  border-color: #1890ff;
  box-shadow: 0 0 0 2px rgba(24, 144, 255, 0.2);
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