<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import { getMostHeightFjArea, getAllYears, getAllMonths } from '@/api/home/home.js'
import * as echarts from 'echarts'

const chartData = ref([])
const years = ref([])
const months = ref([])
const selectedYear = ref(2025)
const selectedMonth = ref(12)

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

let chartCleanup = null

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

onMounted(() => {
  fetchYears()
  fetchMonths()
  fetchData()
})

onUnmounted(() => {
  if (chartCleanup) {
    chartCleanup()
  }
})
</script>

<template>
  <div class="home-container">
    <div class="top-half">
      <div class="section system-intro">
        <div class="section-title">系统介绍</div>
        <div class="section-content">
          本系统在理论层面，通过将前沿的XGBoost算法与DeepSeek技术相结合，应用于城市房价这一复杂经济系统的预测问题，有助于探索机器学习模型在社会科学领域的表现边界，为特征重要性分析和模型可解释性研究提供有价值的实证案例。在应用层面，能够为政府调控房地产市场、金融机构进行信贷风险评估、开发商制定投资策略以及居民做出购房选择提供科学、量化的数据支持，对促进房地产市场的健康稳定发展、提升相关决策的智能化与科学化水平具有积极的推动作用。
        </div>
      </div>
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
    </div>
    <div class="bottom-half">
      <div class="section predict-stat">
        <div class="section-title">预测统计</div>
      </div>
      <div class="section data-stat">
        <div class="section-title">房价数据统计</div>
      </div>
      <div class="section article-list">
        <div class="section-title">文章</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.home-container {
  height: 100vh;
  display: flex;
  flex-direction: column;
}

.top-half,
.bottom-half {
  flex: 1;
  display: flex;
  padding: 10px;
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
</style>