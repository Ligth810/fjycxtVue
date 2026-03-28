<script setup>
import { ref, onMounted, nextTick, onUnmounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getMostChangeRateArea, getLowChangeRateTown } from '@/api/admin/fj.js'
import { getAllYears, getAllMonths } from '@/api/home/home.js'
import * as echarts from 'echarts'

const searchForm = ref({
  year: 2025,
  month: 12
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

const fetchYears = async () => {
  try {
    const res = await getAllYears()
    years.value = res.data.data || []
  } catch (error) {
    console.error('获取年份数据失败:', error)
  }
}

const fetchMonths = async () => {
  try {
    const res = await getAllMonths()
    months.value = res.data.data || []
  } catch (error) {
    console.error('获取月份数据失败:', error)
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
  } catch (error) {
    ElMessage.error('获取数据失败')
    console.error('搜索接口报错：', error)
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

const initCharts = () => {
  initMostChangeRateChart()
  initLowChangeRateChart()
}

const initMostChangeRateChart = () => {
  const chartDom = document.getElementById('most-change-rate-chart')
  if (!chartDom) return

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
      formatter: function(params) {
        return `${params.name}<br/>涨幅: ${params.value}%`
      }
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
        fontSize: 10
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
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#ff7875' },
            { offset: 1, color: '#f56c6c' }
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

const initLowChangeRateChart = () => {
  const chartDom = document.getElementById('low-change-rate-chart')
  if (!chartDom) return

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
      formatter: function(params) {
        return `${params.name}<br/>跌幅: ${params.value}%`
      }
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
        fontSize: 10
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
      axisLine: {
        show: true,
        lineStyle: {
          color: '#ccc'
        }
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
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#95de64' },
            { offset: 1, color: '#67c23a' }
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

onMounted(() => {
  fetchYears()
  fetchMonths()
  handleSearch()
})

onUnmounted(() => {
  if (chartCleanup1) {
    chartCleanup1()
  }
  if (chartCleanup2) {
    chartCleanup2()
  }
})
</script>

<template>
    <el-card>
    <template #header>
      <div class="card-header">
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
  flex: 1;
  display: flex;
  gap: 20px;
  min-height: 0;
  height: 500px; /* 给图表容器固定高度 */
}

.chart-item {
  flex: 1;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  padding: 10px;
  display: flex;
  flex-direction: column;
  height: 100%;
}

/* 关键修复：给图表设置固定高度 */
.chart-box {
  flex: 1;
  width: 100%;
  height: 100%;
  min-height: 300px;
}
</style>