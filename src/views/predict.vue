<script setup>
import { ref, onMounted, watch, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import { getDropdownData, getFjPageList } from '@/api/admin/fj.js'
import { predictFastApi, getMonthsXl } from '@/api/model/model.js'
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
  if (predictForm.value.province) {
    loadCities()
  }
}

const handleCityChange = () => {
  predictForm.value.county = ''
  predictForm.value.town = ''
  countyOptions.value = []
  townOptions.value = []
  if (predictForm.value.city) {
    loadCounties()
  }
}

const handleCountyChange = () => {
  predictForm.value.town = ''
  townOptions.value = []
  if (predictForm.value.county) {
    loadTowns()
  }
}

const handleAiAnalysis = () => {
  if (predictResult.value.length === 0) {
    ElMessage.warning('请先完成房价预测')
    return
  }
  ElMessage.info('AI分析功能即将上线')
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
  
  const predictDates = predictResult.value.map(item => item.month)
  const predictPrices = predictResult.value.map(item => item.price)
  
  const allDates = [...historyDates, ...predictDates]
  
  const option = {
    title: {
      text: '房价走势与预测',
      left: 'center',
      top: 5
    },
    tooltip: {
      trigger: 'axis'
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
  <el-card class="predict-card">
    <template #header>
      <div class="card-header">
        <span>房价预测模块</span>
      </div>
    </template>
    
    <el-form :model="predictForm" class="predict-form">
      <el-row :gutter="20">
        <el-col :span="6">
          <el-form-item label="省">
            <el-select 
              v-model="predictForm.province" 
              placeholder="请选择省" 
              clearable
              @change="handleProvinceChange"
            >
              <el-option 
                v-for="item in provinceOptions" 
                :key="item" 
                :label="item" 
                :value="item"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="6">
          <el-form-item label="市">
            <el-select 
              v-model="predictForm.city" 
              placeholder="请选择市" 
              clearable
              :disabled="!predictForm.province"
              @change="handleCityChange"
            >
              <el-option 
                v-for="item in cityOptions" 
                :key="item" 
                :label="item" 
                :value="item"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="6">
          <el-form-item label="县">
            <el-select 
              v-model="predictForm.county" 
              placeholder="请选择县" 
              clearable
              :disabled="!predictForm.province || !predictForm.city"
              @change="handleCountyChange"
            >
              <el-option 
                v-for="item in countyOptions" 
                :key="item" 
                :label="item" 
                :value="item"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="6">
          <el-form-item label="区域">
            <el-select 
              v-model="predictForm.town" 
              placeholder="请选择区域" 
              clearable
              :disabled="!predictForm.province || !predictForm.city || !predictForm.county"
            >
              <el-option 
                v-for="item in townOptions" 
                :key="item" 
                :label="item" 
                :value="item"
              />
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>
      <el-row :gutter="20">
        <el-col :span="6">
          <el-form-item label="预测期限">
            <el-select 
              v-model="predictForm.months" 
              placeholder="请选择预测期限" 
              clearable
            >
              <el-option 
                v-for="item in monthOptions" 
                :key="item.months" 
                :label="item.name" 
                :value="item.months"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="18">
          <el-form-item>
            <el-button type="primary" @click="handlePredict">开始预测</el-button>
            <el-button type="success" @click="handleAiAnalysis">AI分析</el-button>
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
        <el-table-column prop="month" label="月份" width="120" />
        <el-table-column prop="price" label="预测价格" width="150" />
        <el-table-column prop="changeRate" label="涨幅" width="120">
          <template #default="scope">
            <span :style="{ color: scope.row.changeRate > 0 ? '#f56c6c' : scope.row.changeRate < 0 ? '#67c23a' : '#909399' }">
              {{ scope.row.changeRate ? (scope.row.changeRate > 0 ? '+' : '') + scope.row.changeRate + '%' : '-' }}
            </span>
          </template>
        </el-table-column>
      </el-table>
    </div>
    
    <div class="tips" style="margin-top: 30px; text-align: center; color: #f56c6c; font-size: 14px;">
      <el-icon style="margin-right: 5px; vertical-align: middle;"><Info-Filled /></el-icon>
      请依次选择省、市、县、区域、预测期限即可进行预测
    </div>
  </el-card>
</template>

<style scoped>
.predict-card {
  margin: 20px;
}

.card-header {
  font-size: 18px;
  font-weight: bold;
}

.predict-form {
  margin-bottom: 20px;
}
</style>
