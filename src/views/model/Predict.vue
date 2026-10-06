<script setup>
import { ref, computed, onMounted, watch, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import { InfoFilled, MagicStick, TrendCharts, Loading, Location } from '@element-plus/icons-vue'
import { getFjPageList } from '@/api/admin/fj.js'
import { predictFastApi, getMonthsXl, getModelMetrics, getModelDetails } from '@/api/model/model.js'
import { chatStream } from '@/api/model/deepseek.js'
import * as echarts from 'echarts'
import { getDropdownData, getRegionInfo } from '@/api/user/baseRegion.js'

const predictForm = ref({
  province: '',
  city: '',
  county: '',
  town: '',
  months: ''
})

const provinceOptions = ref([])
const cityOptions = ref([])
const countyOptions = ref([])
const townOptions = ref([])
const monthOptions = ref([])
const predictResult = ref([])
const historyData = ref([])
const chartRef = ref(null)
let chartInstance = null
const aiAnalysisLoading = ref(false)
const aiAnalysisResult = ref('')
const aiReasoningResult = ref('')
// 思考过程折叠面板
const reasoningCollapse = ref(['reasoning'])
// 预测结果弹窗（默认不可打开，预测完成后按钮才可点击）
const resultDialogVisible = ref(false)
// 模型详情弹窗
const modelDialogVisible = ref(false)
const modelLoading = ref(false)
// 区域数据信息（数据范围、数据点数）
const regionInfo = ref(null)
// 模型指标（RMSE/MSE/MAE/MAPE/R2、模型类型）
const modelMetrics = ref(null)
// 模型预测明细
const modelDetails = ref([])
// 模型详情弹窗中的实际值/预测值对比图
const detailChartRef = ref(null)
let detailChartInstance = null
// 预测地区展示：四级地区中的“全部”不显示
const predictRegionText = computed(() => {
  const { province, city, county, town } = predictForm.value
  return [province, city, county, town].filter(item => item && item !== '全部').join('-')
})

// 数值格式化：空值显示 -，最多保留 4 位小数并去掉末尾多余的 0
const fmtNum = (val) => {
  if (val === null || val === undefined || val === '') return '-'
  const num = Number(val)
  return Number.isNaN(num) ? '-' : String(Number(num.toFixed(4)))
}

// 年月格式化：2011, 11 -> 2011-11
const formatYm = (year, month) => {
  if (year === null || year === undefined || !month) return '-'
  return `${year}-${String(month).padStart(2, '0')}`
}

// 打开模型详情：并行请求区域信息、模型指标、预测明细三个接口
const openModelDetail = async () => {
  const params = {
    province: predictForm.value.province,
    city: predictForm.value.city,
    county: predictForm.value.county,
    town: predictForm.value.town
  }
  modelDialogVisible.value = true
  modelLoading.value = true
  regionInfo.value = null
  modelMetrics.value = null
  modelDetails.value = []
  try {
    const [infoRes, metricsRes, detailsRes] = await Promise.all([
      getRegionInfo(params),
      getModelMetrics(params),
      getModelDetails(params)
    ])
    regionInfo.value = infoRes.data.data
    modelMetrics.value = metricsRes.data.data
    modelDetails.value = detailsRes.data.data || []
    // 数据到位后在弹窗中绘制实际值/预测值对比图
    nextTick(() => {
      renderDetailChart()
    })
  } catch (error) {
    ElMessage.error('模型详情获取失败，请稍后重试')
  } finally {
    modelLoading.value = false
  }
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
  if (!predictForm.value.province) return
  const res = await getDropdownData(predictForm.value.province, '', '')
  let data = null
  data = res.data.data
  if (data) {
    cityOptions.value = data
  }
}

const loadCounties = async () => {
  if (!predictForm.value.province || !predictForm.value.city) return
  const res = await getDropdownData(predictForm.value.province, predictForm.value.city, '')
  let data = null
  data = res.data.data
  if (data) {
    countyOptions.value = data
  }
}

const loadTowns = async () => {
  if (!predictForm.value.province || !predictForm.value.city || !predictForm.value.county) return
  const res = await getDropdownData(predictForm.value.province, predictForm.value.city, predictForm.value.county)
  let data = null
  data = res.data.data
  if (data) {
    townOptions.value = data
  }
}

const loadMonths = async () => {
  const res = await getMonthsXl()
  let data = null
  if (Array.isArray(res)) {
    data = res
  } else if (res.data && Array.isArray(res.data)) {
    data = res.data
  } else if (res.data && res.data.data && Array.isArray(res.data.data)) {
    data = res.data.data
  }
  if (data) {
    monthOptions.value = data
  }
}

const handleProvinceChange = () => {
  predictForm.value.city = ''
  predictForm.value.county = ''
  predictForm.value.town = ''
  cityOptions.value = []
  countyOptions.value = []
  townOptions.value = []
  // 清除图表数据
  historyData.value = []
  predictResult.value = []
  aiAnalysisResult.value = ''
  aiReasoningResult.value = ''
  // 清除图表内容
  if (chartInstance) {
    chartInstance.clear()
  }
  if (predictForm.value.province) {
    loadCities()
  }
}

const handleCityChange = () => {
  predictForm.value.county = ''
  predictForm.value.town = ''
  countyOptions.value = []
  townOptions.value = []
  // 清除图表数据
  historyData.value = []
  predictResult.value = []
  aiAnalysisResult.value = ''
  aiReasoningResult.value = ''
  // 清除图表内容
  if (chartInstance) {
    chartInstance.clear()
  }
  if (predictForm.value.city) {
    loadCounties()
  }
}

const handleCountyChange = () => {
  predictForm.value.town = ''
  townOptions.value = []
  // 清除图表数据
  historyData.value = []
  predictResult.value = []
  aiAnalysisResult.value = ''
  aiReasoningResult.value = ''
  // 清除图表内容
  if (chartInstance) {
    chartInstance.clear()
  }
  if (predictForm.value.county) {
    loadTowns()
  }
}

onMounted(() => {
  loadProvinces()
  loadMonths()
  nextTick(() => {
    initChart()
  })
})

const handleTownChange = () => {
  // 清除预测结果和分析结果
  predictResult.value = []
  aiAnalysisResult.value = ''
  aiReasoningResult.value = ''
}

// 获取历史数据
const loadHistoryData = async () => {
  if (!predictForm.value.province || !predictForm.value.city || !predictForm.value.county || !predictForm.value.town) {
    return
  }
  const res = await getFjPageList({
    province: predictForm.value.province,
    city: predictForm.value.city,
    county: predictForm.value.county,
    town: predictForm.value.town,
    pageNum: 1,
    pageSize: 1000
  })
  let data = null
  data = res.data.data.records
  if (data && data.length > 0) {
    historyData.value = data.sort((a, b) => {
      const dateA = new Date(a.year, a.month - 1)
      const dateB = new Date(b.year, b.month - 1)
      return dateA - dateB
    })
    nextTick(() => {
      renderChart()
    })
  } else {
    ElMessage.warning('该地区暂无历史数据')
  }
}

// 预测房价
const handlePredict = async () => {
  if (!predictForm.value.province || !predictForm.value.city || !predictForm.value.county || !predictForm.value.town || !predictForm.value.months) {
    ElMessage.warning('请填写完整信息')
    return
  }
  const res = await predictFastApi(predictForm.value)
  let data = null
  data = res.data.data
  if (data) {
    predictResult.value = data
    nextTick(() => {
      renderChart()
    })
  }
}

// 初始化图表
const initChart = () => {
  chartInstance = echarts.init(chartRef.value)
  window.addEventListener('resize', () => {
    chartInstance && chartInstance.resize()
  })
}

// 渲染图表
const renderChart = () => {
  if (!chartInstance) {
    initChart()
    if (!chartInstance) {
      setTimeout(() => renderChart(), 100)
    }
    return
  }
  const historyDates = historyData.value.map(item => `${item.year}-${String(item.month).padStart(2, '0')}`)
  const historyPrices = historyData.value.map(item => item.price)
  const predictDates = predictResult.value.map(item => {
    if (item.year && item.month) {
      return `${item.year}-${String(item.month).padStart(2, '0')}`
    }
    return item.month
  })
  const predictPrices = predictResult.value.map(item => item.price)
  const allDates = [...historyDates, ...predictDates]
  const locationInfo = `${predictForm.value.province}-${predictForm.value.city}-${predictForm.value.county}-${predictForm.value.town}`
  const option = {
    title: {
      text: `${locationInfo} 房价走势与预测`,
      left: 'center',
      top: 5
    },
    tooltip: {
      trigger: 'axis'
    },
    toolbox: {
      feature: {
        saveAsImage: {
          title: '下载图片',
          type: 'png',
          name: `${predictForm.value.province}-${predictForm.value.city}-${predictForm.value.county}-${predictForm.value.town}-房价预测`
        }
      },
      right: 10,
      top: 10
    },
    legend: {
      data: ['历史数据', '预测数据'],
      top: 30
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      top: 80,
      containLabel: true
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: allDates,
      axisLabel: {
        rotate: 45
      }
    },
    yAxis: {
      type: 'value',
      name: '价格(元/㎡)'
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
    series: []
  }
  if (historyData.value.length > 0) {
    option.series.push({
      name: '历史数据',
      type: 'line',
      smooth: true,
      data: [...historyPrices, ...new Array(predictPrices.length).fill(null)],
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
    })
  }
  if (predictResult.value.length > 0) {
    option.series.push({
      name: '预测数据',
      type: 'line',
      smooth: true,
      data: [...new Array(historyPrices.length).fill(null), ...predictPrices],
      areaStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: 'rgba(245, 108, 108, 0.3)' },
          { offset: 1, color: 'rgba(245, 108, 108, 0.05)' }
        ])
      },
      lineStyle: {
        color: '#f56c6c',
        width: 2
      },
      itemStyle: {
        color: '#f56c6c'
      }
    })
  }
  chartInstance.setOption(option, true)
}

// 弹窗对比图随窗口缩放
const handleDetailChartResize = () => {
  detailChartInstance && detailChartInstance.resize()
}

// 渲染模型详情弹窗中的实际值/预测值双折线图
const renderDetailChart = () => {
  if (!detailChartRef.value) return
  // 弹窗动画期间容器宽高可能为 0，延迟一帧再初始化
  if (detailChartRef.value.clientWidth === 0) {
    setTimeout(renderDetailChart, 100)
    return
  }
  if (!detailChartInstance) {
    detailChartInstance = echarts.init(detailChartRef.value)
    window.addEventListener('resize', handleDetailChartResize)
  }
  const dates = modelDetails.value.map(item => item.date)
  const realPrices = modelDetails.value.map(item =>
    item.realPrice === null || item.realPrice === undefined ? null : Number(item.realPrice)
  )
  const predictPrices = modelDetails.value.map(item =>
    item.predictPrice === null || item.predictPrice === undefined ? null : Number(item.predictPrice)
  )
  const option = {
    title: {
      text: '实际值与预测值对比',
      left: 'center',
      top: 5,
      textStyle: { fontSize: 14 }
    },
    tooltip: {
      trigger: 'axis'
    },
    legend: {
      data: ['实际值', '预测值'],
      top: 30
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '14%',
      top: 70,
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
      name: '价格(元/㎡)'
    },
    dataZoom: [
      { type: 'slider', start: 0, end: 100 },
      { type: 'inside', start: 0, end: 100 }
    ],
    series: [
      {
        name: '实际值',
        type: 'line',
        smooth: true,
        data: realPrices,
        lineStyle: { color: '#409eff', width: 2 },
        itemStyle: { color: '#409eff' }
      },
      {
        name: '预测值',
        type: 'line',
        smooth: true,
        data: predictPrices,
        lineStyle: { color: '#f97316', width: 2, type: 'dashed' },
        itemStyle: { color: '#f97316' }
      }
    ]
  }
  detailChartInstance.setOption(option, true)
}

// 销毁模型详情对比图（关闭弹窗时调用）
const disposeDetailChart = () => {
  if (detailChartInstance) {
    window.removeEventListener('resize', handleDetailChartResize)
    detailChartInstance.dispose()
    detailChartInstance = null
  }
}

watch([() => predictForm.value.province, () => predictForm.value.city, () => predictForm.value.county, () => predictForm.value.town], () => {
  if (predictForm.value.province && predictForm.value.city && predictForm.value.county && predictForm.value.town) {
    loadHistoryData()
  }
})

watch(() => predictResult.value, () => {
  if (predictResult.value.length > 0) {
    nextTick(() => {
      renderChart()
    })
  } else {
    // 结果被清空时同步关闭结果弹窗和模型详情弹窗
    resultDialogVisible.value = false
    modelDialogVisible.value = false
  }
}, { deep: true })

// 模型详情弹窗关闭后销毁图表实例，避免重复初始化和内存泄漏
watch(modelDialogVisible, (visible) => {
  if (!visible) {
    disposeDetailChart()
  }
})

// AI 分析房价预测结果
const handleAiAnalysis = async () => {
  if (predictResult.value.length === 0) {
    ElMessage.warning('请先完成房价预测')
    return
  }
  if (historyData.value.length === 0) {
    ElMessage.warning('缺少历史数据，无法进行分析')
    return
  }
  aiAnalysisLoading.value = true
  aiAnalysisResult.value = ''
  aiReasoningResult.value = ''
  reasoningCollapse.value = ['reasoning']
  try {
    const locationInfo = `${predictForm.value.province} ${predictForm.value.city} ${predictForm.value.county} ${predictForm.value.town}`
    const historyDataText = historyData.value.map(item =>
      `${item.year}年${item.month}月: ${item.price}元/㎡`
    ).join('\n')
    const predictDataText = predictResult.value.map(item =>
      `${item.year || ''}年${item.month}月: ${item.price}元/㎡ (涨幅: ${item.changeRate || 0}%)`
    ).join('\n')
    const prompt = `请分析以下房价预测的合理性：

【分析地点】
${locationInfo}

【历史数据】（按时间顺序）
${historyDataText}

【预测数据】
${predictDataText}`

    const onChunk = (content) => {
      // 正式回答开始后，自动收起思考过程
      if (!aiAnalysisResult.value && reasoningCollapse.value.includes('reasoning')) {
        reasoningCollapse.value = []
      }
      aiAnalysisResult.value += content
    }
    const onReasoning = (content) => {
      aiReasoningResult.value += content
    }
    await chatStream(prompt, onChunk, onReasoning)
    ElMessage.success('AI分析完成')
  } catch (error) {
    ElMessage.error('AI分析失败，请稍后重试')
  } finally {
    aiAnalysisLoading.value = false
  }
}

// 下载 AI 分析结果为 Markdown 文件
const downloadAiAnalysis = () => {
  if (!aiAnalysisResult.value) {
    ElMessage.warning('没有可下载的分析内容')
    return
  }
  const locationInfo = `${predictForm.value.province} ${predictForm.value.city} ${predictForm.value.county} ${predictForm.value.town}`.replace(/\s+/g, '_')
  const date = new Date().toISOString().split('T')[0]
  const filename = `房价分析报告_${locationInfo || '未知地区'}_${date}.md`
  // 创建 Markdown 内容
  const markdownContent = `# 房价分析报告

## 分析地点
${predictForm.value.province} ${predictForm.value.city} ${predictForm.value.county} ${predictForm.value.town}

## 分析时间
${new Date().toLocaleString('zh-CN')}

## 分析内容
${aiAnalysisResult.value}
`
  // 创建 Blob 对象
  const blob = new Blob([markdownContent], { type: 'text/markdown' })
  const url = URL.createObjectURL(blob)
  // 创建下载链接
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  // 触发下载
  a.click()
  // 清理资源
  setTimeout(() => {
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }, 100)
  ElMessage.success('分析报告已下载')
}
</script>

<template>
  <el-card>
    <template #header>
      <div class="card-header">
        <el-icon class="header-icon"><TrendCharts /></el-icon>
        <span>房价预测</span>
      </div>
    </template>

    <el-form :model="predictForm" class="predict-form">
      <el-row :gutter="20">
        <el-col :span="6">
          <el-form-item label="省">
            <el-select v-model="predictForm.province" placeholder="请选择省" clearable @change="handleProvinceChange">
              <el-option v-for="item in provinceOptions" :key="item" :label="item" :value="item" />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="6">
          <el-form-item label="市">
            <el-select v-model="predictForm.city" placeholder="请选择市" clearable :disabled="!predictForm.province"
              @change="handleCityChange">
              <el-option v-for="item in cityOptions" :key="item" :label="item" :value="item" />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="6">
          <el-form-item label="县">
            <el-select v-model="predictForm.county" placeholder="请选择县" clearable
              :disabled="!predictForm.province || !predictForm.city" @change="handleCountyChange">
              <el-option v-for="item in countyOptions" :key="item" :label="item" :value="item" />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="6">
          <el-form-item label="区域">
            <el-select v-model="predictForm.town" placeholder="请选择区域" clearable
              :disabled="!predictForm.province || !predictForm.city || !predictForm.county" @change="handleTownChange">
              <el-option v-for="item in townOptions" :key="item" :label="item" :value="item" />
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>
      <el-row :gutter="20">
        <el-col :span="6">
          <el-form-item label="预测期限">
            <el-select v-model="predictForm.months" placeholder="请选择预测期限" clearable>
              <el-option v-for="item in monthOptions" :key="item.months" :label="item.name" :value="item.months" />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="18">
          <el-form-item>
            <div class="action-row">
              <div class="action-row__left">
                <el-button type="primary" @click="handlePredict">开始预测</el-button>
                <el-button type="success" :loading="aiAnalysisLoading" @click="handleAiAnalysis">AI分析</el-button>
              </div>
              <div class="action-row__right">
                <el-button type="warning" plain :disabled="predictResult.length === 0"
                  @click="resultDialogVisible = true">预测结果</el-button>
                <el-button type="warning" plain :loading="modelLoading" :disabled="predictResult.length === 0"
                  @click="openModelDetail">模型详情</el-button>
              </div>
            </div>
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>

    <div style="margin-top: 20px;">
      <div ref="chartRef" style="width: 100%; height: 400px;"></div>
    </div>

    <!-- 预测结果表格（点击"预测结果"按钮后弹窗展示） -->
    <el-dialog v-model="resultDialogVisible" title="预测结果" width="560px" append-to-body>
      <div class="result-region">
        <el-icon><Location /></el-icon>
        <span>预测地区：{{ predictRegionText }}</span>
      </div>
      <el-table :data="predictResult" border max-height="420" style="width: 100%;">
        <el-table-column prop="year" label="年份" width="100" />
        <el-table-column prop="month" label="月份" width="100" />
        <el-table-column prop="price" label="预测价格" width="150" />
        <el-table-column prop="changeRate" label="涨幅" width="120">
          <template #default="scope">
            <span
              :style="{ color: scope.row.changeRate > 0 ? '#f56c6c' : scope.row.changeRate < 0 ? '#67c23a' : '#909399' }">
              {{ scope.row.changeRate ? (scope.row.changeRate > 0 ? '+' : '') + scope.row.changeRate + '%' : '-' }}
            </span>
          </template>
        </el-table-column>
      </el-table>
      <template #footer>
        <el-button @click="resultDialogVisible = false">关 闭</el-button>
      </template>
    </el-dialog>

    <!-- 模型详情弹窗（区域数据信息 + 模型指标 + 预测明细） -->
    <el-dialog v-model="modelDialogVisible" title="模型详情" width="780px" append-to-body>
      <div v-loading="modelLoading">
        <div class="result-region">
          <el-icon><Location /></el-icon>
          <span>地区：{{ predictRegionText }}</span>
        </div>

        <!-- 区域数据信息 -->
        <div v-if="regionInfo" class="detail-block">
          <div class="detail-block__title">区域数据信息</div>
          <div class="info-grid">
            <div class="info-item">
              <span class="info-item__label">数据范围</span>
              <span class="info-item__value">
                {{ formatYm(regionInfo.minYear, regionInfo.minMonth) }} 到 {{ formatYm(regionInfo.maxYear, regionInfo.maxMonth) }}
              </span>
            </div>
            <div class="info-item">
              <span class="info-item__label">数据点数</span>
              <span class="info-item__value">{{ regionInfo.dataCount ?? '-' }} 个月</span>
            </div>
          </div>
        </div>

        <!-- 模型指标 -->
        <div v-if="modelMetrics" class="detail-block">
          <div class="detail-block__title">模型指标</div>
          <div class="metric-model">
            <span class="info-item__label">模型类型</span>
            <el-tag type="warning" effect="dark" round>{{ modelMetrics.modelType || '-' }}</el-tag>
          </div>
          <div class="metric-grid">
            <div class="metric-card">
              <div class="metric-card__name">RMSE</div>
              <div class="metric-card__value">{{ fmtNum(modelMetrics.rmse) }}</div>
            </div>
            <div class="metric-card">
              <div class="metric-card__name">MSE</div>
              <div class="metric-card__value">{{ fmtNum(modelMetrics.mse) }}</div>
            </div>
            <div class="metric-card">
              <div class="metric-card__name">MAE</div>
              <div class="metric-card__value">{{ fmtNum(modelMetrics.mae) }}</div>
            </div>
            <div class="metric-card">
              <div class="metric-card__name">MAPE</div>
              <div class="metric-card__value">{{ fmtNum(modelMetrics.mape) }}</div>
            </div>
            <div class="metric-card">
              <div class="metric-card__name">R²</div>
              <div class="metric-card__value">{{ fmtNum(modelMetrics.r2) }}</div>
            </div>
          </div>
        </div>

        <!-- 模型预测明细 -->
        <div class="detail-block">
          <div class="detail-block__title">模型预测明细</div>
          <el-table :data="modelDetails" border max-height="320" style="width: 100%;">
            <el-table-column prop="date" label="日期" min-width="110" />
            <el-table-column prop="realPrice" label="实际值（元/㎡）" min-width="130">
              <template #default="scope">{{ fmtNum(scope.row.realPrice) }}</template>
            </el-table-column>
            <el-table-column prop="predictPrice" label="预测值（元/㎡）" min-width="130">
              <template #default="scope">{{ fmtNum(scope.row.predictPrice) }}</template>
            </el-table-column>
            <el-table-column prop="error" label="误差" min-width="100">
              <template #default="scope">{{ fmtNum(scope.row.error) }}</template>
            </el-table-column>
            <el-table-column prop="errorPercent" label="误差百分比" min-width="110">
              <template #default="scope">
                {{ scope.row.errorPercent === null || scope.row.errorPercent === undefined ? '-' : fmtNum(scope.row.errorPercent) + '%' }}
              </template>
            </el-table-column>
          </el-table>
        </div>

        <!-- 实际值与预测值双折线对比图 -->
        <div class="detail-block">
          <div ref="detailChartRef" class="detail-chart"></div>
        </div>
      </div>
      <template #footer>
        <el-button @click="modelDialogVisible = false">关 闭</el-button>
      </template>
    </el-dialog>

    <div v-if="aiAnalysisLoading || aiReasoningResult || aiAnalysisResult" style="margin-top: 20px;">
      <el-card>
        <template #header>
          <div class="card-header"
            style="font-size: 16px; font-weight: bold; display: flex; justify-content: space-between; align-items: center;">
            <div style="display: flex; align-items: center;">
              <el-icon style="margin-right: 8px; color: #409eff;">
                <MagicStick />
              </el-icon>
              AI智能分析报告
            </div>
            <el-button type="primary" size="small" :disabled="!aiAnalysisResult" @click="downloadAiAnalysis">
              下载报告
            </el-button>
          </div>
        </template>

        <!-- 推理模型的思考过程 -->
        <el-collapse v-if="aiReasoningResult" v-model="reasoningCollapse" class="reasoning-collapse">
          <el-collapse-item name="reasoning">
            <template #title>
              <span class="reasoning-title">
                <el-icon v-if="aiAnalysisLoading && !aiAnalysisResult" class="is-loading reasoning-spin">
                  <Loading />
                </el-icon>
                {{ aiAnalysisResult ? '思考过程' : 'AI 正在思考分析…' }}
              </span>
            </template>
            <div class="reasoning-content">
              {{ aiReasoningResult }}<span v-if="aiAnalysisLoading && !aiAnalysisResult" class="stream-cursor"></span>
            </div>
          </el-collapse-item>
        </el-collapse>

        <!-- 正式分析结论 -->
        <div class="ai-analysis-content" style="white-space: pre-wrap; line-height: 1.8; color: #333;">
          <template v-if="aiAnalysisResult">
            {{ aiAnalysisResult }}<span v-if="aiAnalysisLoading" class="stream-cursor"></span>
          </template>
          <div v-else class="analysis-waiting">
            <el-icon class="is-loading"><Loading /></el-icon>
            <span>{{ aiReasoningResult ? '思考完成后将在此输出分析结论，请稍候…' : '正在连接 AI 分析服务，请稍候…' }}</span>
          </div>
        </div>
      </el-card>
    </div>

    <div class="tips" style="margin-top: 5px; text-align: center; color: #f56c6c; font-size: 14px;">
      <el-icon style="margin-right: 5px; vertical-align: middle;"><Info-Filled /></el-icon>
      请依次选择省、市、县、区域、预测期限即可进行预测
    </div>
  </el-card>
</template>

<style scoped>
.card-header {
  font-size: 18px;
  font-weight: bold;
}

.predict-form {
  margin-bottom: 20px;
}

/* 操作按钮行：左侧预测/AI分析，右侧预测结果/模型详情 */
.action-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;

  &__left,
  &__right {
    display: flex;
    align-items: center;
    gap: 10px;
  }
}

/* 预测结果弹窗中的地区信息条 */
.result-region {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 14px;
  padding: 9px 13px;
  background: #fdf6ec;
  border: 1px solid #faecd8;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  color: #b88230;

  .el-icon {
    color: #e6a23c;
  }
}

/* 模型详情弹窗各信息区块 */
.detail-block {
  margin-bottom: 18px;

  &:last-child {
    margin-bottom: 0;
  }

  &__title {
    position: relative;
    margin-bottom: 10px;
    padding-left: 9px;
    font-size: 14px;
    font-weight: 700;
    color: #303133;

    &::before {
      content: '';
      position: absolute;
      left: 0;
      top: 50%;
      transform: translateY(-50%);
      width: 3px;
      height: 13px;
      background: #f97316;
      border-radius: 2px;
    }
  }
}

/* 弹窗内实际值/预测值对比图容器 */
.detail-chart {
  width: 100%;
  height: 340px;
}

/* 区域数据信息 */
.info-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.info-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  background: #f7f8fa;
  border-radius: 8px;

  &__label {
    flex-shrink: 0;
    font-size: 13px;
    color: #909399;
  }

  &__value {
    font-size: 14px;
    font-weight: 600;
    color: #303133;
  }
}

/* 模型类型行 */
.metric-model {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}

/* 模型指标卡片 */
.metric-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 10px;
}

@media (max-width: 640px) {
  .metric-grid {
    grid-template-columns: repeat(3, 1fr);
  }

  .info-grid {
    grid-template-columns: 1fr;
  }
}

.metric-card {
  padding: 12px 6px;
  text-align: center;
  background: linear-gradient(180deg, #fff8f1 0%, #fff3e6 100%);
  border: 1px solid #fbe3cc;
  border-radius: 10px;

  &__name {
    margin-bottom: 6px;
    font-size: 12px;
    color: #b88230;
    font-weight: 600;
  }

  &__value {
    font-size: 17px;
    font-weight: 700;
    color: #ea6c0a;
    line-height: 1.2;
  }
}

/* AI 思考过程面板 */
.reasoning-collapse {
  margin-bottom: 12px;
  border: none;

  :deep(.el-collapse-item__header) {
    border-bottom: none;
    background: #f4f7fb;
    border-radius: 8px;
    padding: 0 12px;
    font-weight: 600;
    color: #606266;
  }

  :deep(.el-collapse-item__wrap) {
    border-bottom: none;
  }

  :deep(.el-collapse-item__content) {
    padding-bottom: 0;
  }
}

.reasoning-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.reasoning-spin {
  color: #409eff;
}

.reasoning-content {
  max-height: 240px;
  overflow-y: auto;
  margin-top: 8px;
  padding: 12px;
  background: #fafbfc;
  border-radius: 8px;
  color: #909399;
  font-size: 13px;
  line-height: 1.7;
  white-space: pre-wrap;
}

/* 等待分析结论的提示 */
.analysis-waiting {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #909399;
  font-size: 14px;
  padding: 8px 0;
}

/* 流式输出光标 */
.stream-cursor {
  display: inline-block;
  width: 2px;
  height: 1em;
  margin-left: 2px;
  vertical-align: text-bottom;
  background: #409eff;
  animation: blink 1s steps(2, start) infinite;
}

@keyframes blink {
  to {
    visibility: hidden;
  }
}
</style>
