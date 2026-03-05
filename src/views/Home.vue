<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import { getMostHeightFjArea } from '@/api/home/home.js'
import * as echarts from 'echarts'

const chartData = ref([])

const fetchData = async () => {
  try {
    const res = await getMostHeightFjArea('2024', '12')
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

const initChart = () => {
  const chartDom = document.getElementById('top20-chart')
  if (!chartDom) {
    console.error('图表容器未找到')
    return
  }
  
  // 确保容器有明确的尺寸
  chartDom.style.width = '100%'
  chartDom.style.height = '100%'
  
  console.log('图表容器尺寸:', chartDom.offsetWidth, chartDom.offsetHeight)
  
  // 如果容器尺寸为0，设置默认尺寸
  if (chartDom.offsetWidth === 0 || chartDom.offsetHeight === 0) {
    console.warn('图表容器尺寸为0，设置默认尺寸')
    chartDom.style.width = '100%'
    chartDom.style.height = '400px'
    console.log('设置默认尺寸后:', chartDom.offsetWidth, chartDom.offsetHeight)
  }
  
  const myChart = echarts.init(chartDom)
  
  console.log('图表数据:', chartData.value)
  
  const yAxisData = chartData.value.map(item => {
    // 处理长地区名称，只显示城市和县区
    return item.city + (item.county ? '-' + item.county : '')
  })
  
  const seriesData = chartData.value.map(item => item.price)
  
  console.log('Y轴数据:', yAxisData)
  console.log('系列数据:', seriesData)
  
  const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'shadow'
      }
    },
    grid: {
      left: '15%',
      right: '10%',
      bottom: '10%',
      top: '10%',
      containLabel: true
    },
    xAxis: {
      type: 'value',
      axisLabel: {
        formatter: '{value} 元'
      }
    },
    yAxis: {
      type: 'category',
      data: yAxisData,
      axisLabel: {
        interval: 0,
        rotate: 30,
        fontSize: 12,
        align: 'right',
        margin: 80
      }
    },
    series: [
      {
        name: '房价',
        type: 'bar',
        data: seriesData,
        label: {
          show: true,
          position: 'right',
          formatter: '{c} 元'
        }
      }
    ]
  }
  
  myChart.setOption(option)
  
  const resizeObserver = new ResizeObserver(() => {
    console.log('容器大小变化，重新调整图表尺寸')
    myChart.resize()
  })
  resizeObserver.observe(chartDom)
  
  chartCleanup = () => {
    resizeObserver.disconnect()
    myChart.dispose()
  }
}

let chartCleanup = null

onMounted(() => {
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
  height: 100%;
}

#top20-chart {
  flex: 1;
  width: 100%;
  min-height: 400px;
  height: 100%;
}
</style>