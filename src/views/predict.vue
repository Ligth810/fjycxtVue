<script setup>
import { ref, onMounted, watch, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import { InfoFilled, MagicStick } from '@element-plus/icons-vue'
import { getDropdownData, getFjPageList } from '@/api/admin/fj.js'
import { predictFastApi, getMonthsXl, analyzeWithDeepSeek } from '@/api/model/model.js'
import * as echarts from 'echarts'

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

const loadProvinces = async () => {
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
      provinceOptions.value = data
    }
  } catch (error) {
    console.error('获取省份列表失败:', error)
  }
}

const loadCities = async () => {
  if (!predictForm.value.province) return

  try {
    const res = await getDropdownData(predictForm.value.province, '', '')
    let data = null
    if (Array.isArray(res)) {
      data = res
    } else if (res.data && Array.isArray(res.data)) {
      data = res.data
    } else if (res.data && res.data.data && Array.isArray(res.data.data)) {
      data = res.data.data
    }

    if (data) {
      cityOptions.value = data
    }
  } catch (error) {
    console.error('获取城市列表失败:', error)
  }
}

const loadCounties = async () => {
  if (!predictForm.value.province || !predictForm.value.city) return

  try {
    const res = await getDropdownData(predictForm.value.province, predictForm.value.city, '')
    let data = null
    if (Array.isArray(res)) {
      data = res
    } else if (res.data && Array.isArray(res.data)) {
      data = res.data
    } else if (res.data && res.data.data && Array.isArray(res.data.data)) {
      data = res.data.data
    }

    if (data) {
      countyOptions.value = data
    }
  } catch (error) {
    console.error('获取区县列表失败:', error)
  }
}

const loadTowns = async () => {
  if (!predictForm.value.province || !predictForm.value.city || !predictForm.value.county) return

  try {
    const res = await getDropdownData(predictForm.value.province, predictForm.value.city, predictForm.value.county)
    let data = null
    if (Array.isArray(res)) {
      data = res
    } else if (res.data && Array.isArray(res.data)) {
      data = res.data
    } else if (res.data && res.data.data && Array.isArray(res.data.data)) {
      data = res.data.data
    }

    if (data) {
      townOptions.value = data
    }
  } catch (error) {
    console.error('获取区域列表失败:', error)
  }
}

const loadMonths = async () => {
  try {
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
  } catch (error) {
    console.error('获取预测期限失败:', error)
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
  // 清除图表内容
  if (chartInstance) {
    chartInstance.clear()
  }
  if (predictForm.value.county) {
    loadTowns()
  }
}

const handleTownChange = () => {
  // 清除预测结果和分析结果
  predictResult.value = []
  aiAnalysisResult.value = ''
}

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

  try {
    const locationInfo = `${predictForm.value.province} ${predictForm.value.city} ${predictForm.value.county} ${predictForm.value.town}`

    const historyDataText = historyData.value.map(item =>
      `${item.year}年${item.month}月: ${item.price}元/㎡`
    ).join('\n')

    const predictDataText = predictResult.value.map(item =>
      `${item.year || ''}年${item.month}月: ${item.price}元/㎡ (涨幅: ${item.changeRate || 0}%)`
    ).join('\n')

    const messages = [
      {
        role: 'system',
        content: '你是一位专业的房地产市场分析师。请基于用户提供的历史房价数据和预测数据，结合当前中国房地产政策、市场规律和经济形势，对预测结果进行分析评估。'
      },
      {
        role: 'user',
        content: `请分析以下房价预测的合理性：

【分析地点】
${locationInfo}

【历史数据】（按时间顺序）
${historyDataText}

【预测数据】
${predictDataText}

【分析要求】
1. 请结合当前（2026年）中国房地产政策和经济形势
2. 参考历史价格波动规律，评估预测趋势是否合理
3. 判断预测涨幅是否符合市场预期
4. 给出风险提示和投资建议
5. 请根据分析结果，给出本次房价预测的准确率（单位：%）
6. 请用自然语言，分点清晰地阐述你的分析观点`
      }
    ]

    const onChunk = (content) => {
      aiAnalysisResult.value += content
    }

    await analyzeWithDeepSeek(messages, onChunk)
    ElMessage.success('AI分析完成')
  } catch (error) {
    console.error('AI分析失败:', error)

    let errorMsg = 'AI分析失败，请稍后重试'
    if (error.response) {
      switch (error.response.status) {
        case 401:
          errorMsg = 'API认证失败，请检查API Key'
          break
        case 402:
          errorMsg = 'API余额不足，请充值'
          break
        case 429:
          errorMsg = '请求过于频繁，请稍后再试'
          break
        case 500:
        case 503:
          errorMsg = 'AI服务暂时不可用，请稍后重试'
          break
      }
    }
    ElMessage.error(errorMsg)
  } finally {
    aiAnalysisLoading.value = false
  }
}

const handlePredict = async () => {
  if (!predictForm.value.province || !predictForm.value.city || !predictForm.value.county || !predictForm.value.town || !predictForm.value.months) {
    ElMessage.warning('请填写完整信息')
    return
  }

  try {
    const res = await predictFastApi(predictForm.value)
    let data = null
    if (Array.isArray(res)) {
      data = res
    } else if (res.data && Array.isArray(res.data)) {
      data = res.data
    } else if (res.data && res.data.data && Array.isArray(res.data.data)) {
      data = res.data.data
    }

    if (data) {
      predictResult.value = data
      nextTick(() => {
        renderChart()
      })
    }
  } catch (error) {
    console.error('预测失败:', error)
    ElMessage.error('预测失败')
  }
}

const loadHistoryData = async () => {
  if (!predictForm.value.province || !predictForm.value.city || !predictForm.value.county || !predictForm.value.town) {
    return
  }

  try {
    console.log('开始获取历史数据...')
    const res = await getFjPageList({
      province: predictForm.value.province,
      city: predictForm.value.city,
      county: predictForm.value.county,
      town: predictForm.value.town,
      pageNum: 1,
      pageSize: 1000
    })

    console.log('历史数据响应:', res)

    let data = null
    if (res.data && res.data.records) {
      data = res.data.records
    } else if (res.data && res.data.data && res.data.data.records) {
      data = res.data.data.records
    } else if (res.records) {
      data = res.records
    }

    console.log('解析后的数据:', data)

    if (data && data.length > 0) {
      historyData.value = data.sort((a, b) => {
        const dateA = new Date(a.year, a.month - 1)
        const dateB = new Date(b.year, b.month - 1)
        return dateA - dateB
      })
      console.log('排序后的数据:', historyData.value)
      nextTick(() => {
        renderChart()
      })
    } else {
      console.log('没有找到历史数据')
      ElMessage.warning('该地区暂无历史数据')
    }
  } catch (error) {
    console.error('获取历史数据失败:', error)
    ElMessage.error('获取历史数据失败')
  }
}

const initChart = () => {
  if (!chartRef.value) {
    console.log('图表容器未找到')
    return
  }
  chartInstance = echarts.init(chartRef.value)
  console.log('图表初始化成功')

  window.addEventListener('resize', () => {
    chartInstance && chartInstance.resize()
  })
}

const renderChart = () => {
  console.log('renderChart 被调用', chartInstance, historyData.value.length, predictResult.value.length)
  if (!chartInstance) {
    console.log('图表实例不存在，尝试重新初始化')
    initChart()
    if (!chartInstance) {
      setTimeout(() => renderChart(), 100)
    }
    return
  }

  if (historyData.value.length === 0 && predictResult.value.length === 0) {
    console.log('没有数据')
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
      name: '价格'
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
  }
}, { deep: true })

onMounted(() => {
  loadProvinces()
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
            <el-button type="primary" @click="handlePredict">开始预测</el-button>
            <el-button type="success" :loading="aiAnalysisLoading" @click="handleAiAnalysis">AI分析</el-button>
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>

    <div style="margin-top: 20px;">
      <div ref="chartRef" style="width: 100%; height: 400px;"></div>
    </div>

    <div v-if="predictResult.length > 0" style="margin-top: 20px;">
      <h3 style="margin-bottom: 15px;">预测结果</h3>
      <el-table :data="predictResult" border style="width: 100%;">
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
    </div>

    <div v-if="aiAnalysisResult" style="margin-top: 20px;">
      <el-card>
        <template #header>
          <div class="card-header" style="font-size: 16px; font-weight: bold; display: flex; justify-content: space-between; align-items: center;">
            <div style="display: flex; align-items: center;">
              <el-icon style="margin-right: 8px; color: #409eff;">
                <MagicStick />
              </el-icon>
              AI智能分析报告
            </div>
            <el-button type="primary" size="small" @click="downloadAiAnalysis">
              下载报告
            </el-button>
          </div>
        </template>
        <div class="ai-analysis-content" style="white-space: pre-wrap; line-height: 1.8; color: #333;">
          {{ aiAnalysisResult }}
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
</style>
