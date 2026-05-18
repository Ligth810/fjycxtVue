<script setup>
import { ref, onMounted, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import { getFjPageList, getDropdownData, exportFjList } from '@/api/admin/fj.js'
import * as echarts from 'echarts'

const dataList = ref([])
const loading = ref(false)
const total = ref(0)
const pageNum = ref(1)
const pageSize = ref(10)
const chartDialogVisible = ref(false)
const chartInstance = ref(null)
const chartData = ref([])

const searchForm = ref({
  province: '',
  city: '',
  county: '',
  town: '',
  startTime: '',
  endTime: ''
})

const provinceOptions = ref([])
const cityOptions = ref([])
const countyOptions = ref([])
const townOptions = ref([])

const loadProvinces = async () => {
  try {
    const res = await getDropdownData('', '', '')
    let data = null
    data = res.data.data
    if (data) {
      provinceOptions.value = data
    }
  } catch (error) {
    console.error('获取省份列表失败:', error)
  }
}

const loadCities = async () => {
  if (!searchForm.value.province) return

  try {
    const res = await getDropdownData(searchForm.value.province, '', '')
    let data = null
    data = res.data.data
    if (data) {
      cityOptions.value = data
    }
  } catch (error) {
    console.error('获取城市列表失败:', error)
  }
}

const loadCounties = async () => {
  if (!searchForm.value.province || !searchForm.value.city) return
  const res = await getDropdownData(searchForm.value.province, searchForm.value.city, '')
  let data = null
  data = res.data.data
  if (data) {
    countyOptions.value = data
  }
}

const loadTowns = async () => {
  if (!searchForm.value.province || !searchForm.value.city || !searchForm.value.county) return
  const res = await getDropdownData(searchForm.value.province, searchForm.value.city, searchForm.value.county)
  let data = null
  data = res.data.data
  if (data) {
    townOptions.value = data
  }
}

const handleProvinceChange = () => {
  searchForm.value.city = ''
  searchForm.value.county = ''
  searchForm.value.town = ''
  cityOptions.value = []
  countyOptions.value = []
  townOptions.value = []
  if (searchForm.value.province) {
    loadCities()
  }
  pageNum.value = 1
  fetchDataList()
}

const handleCityChange = () => {
  searchForm.value.county = ''
  searchForm.value.town = ''
  countyOptions.value = []
  townOptions.value = []
  if (searchForm.value.city) {
    loadCounties()
  }
  pageNum.value = 1
  fetchDataList()
}

const handleCountyChange = () => {
  searchForm.value.town = ''
  townOptions.value = []
  if (searchForm.value.county) {
    loadTowns()
  }
  pageNum.value = 1
  fetchDataList()
}

const handleTownChange = () => {
  pageNum.value = 1
  fetchDataList()
}

// 获取历史房价数据
const fetchDataList = async () => {
  loading.value = true
  try {
    const reqData = {
      pageNum: pageNum.value,
      pageSize: pageSize.value
    }

    if (searchForm.value.province) {
      reqData.province = searchForm.value.province
    }
    if (searchForm.value.city) {
      reqData.city = searchForm.value.city
    }
    if (searchForm.value.county) {
      reqData.county = searchForm.value.county
    }
    if (searchForm.value.town) {
      reqData.town = searchForm.value.town
    }
    if (searchForm.value.startTime) {
      reqData.startTime = searchForm.value.startTime
    }
    if (searchForm.value.endTime) {
      reqData.endTime = searchForm.value.endTime
    }
    const res = await getFjPageList(reqData)
    let data = null
    data = res.data.data
    if (data && data.records) {
      dataList.value = data.records
      total.value = data.total
    } else {
      dataList.value = []
      total.value = 0
    }
  } catch (error) {
    ElMessage.error('获取历史房价数据失败')
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pageNum.value = 1
  fetchDataList()
}

const handleReset = () => {
  searchForm.value = {
    province: '',
    city: '',
    county: '',
    town: '',
    startTime: '',
    endTime: ''
  }
  cityOptions.value = []
  countyOptions.value = []
  townOptions.value = []
  pageNum.value = 1
  fetchDataList()
}

const handlePageChange = (val) => {
  pageNum.value = val
  fetchDataList()
}

const handleSizeChange = (val) => {
  pageSize.value = val
  pageNum.value = 1
  fetchDataList()
}

// 获取图表数据
const handleDrawChart = async () => {
  if (!searchForm.value.province || !searchForm.value.city || !searchForm.value.county || !searchForm.value.town) {
    ElMessage.warning('请先选择省、市、县、区域')
    return
  }
  try {
    const reqData = {
      province: searchForm.value.province,
      city: searchForm.value.city,
      county: searchForm.value.county,
      town: searchForm.value.town,
      pageNum: 1,
      pageSize: 1000
    }
    if (searchForm.value.startTime) {
      reqData.startTime = searchForm.value.startTime
    }
    if (searchForm.value.endTime) {
      reqData.endTime = searchForm.value.endTime
    }
    const res = await getFjPageList(reqData)
    let data = null
    data = res.data.data.records
    if (data.length === 0) {
      ElMessage.warning('暂无数据可绘制')
      return
    }
    chartData.value = data.sort((a, b) => {
      if (a.year !== b.year) {
        return a.year - b.year
      }
      return a.month - b.month
    })
    chartDialogVisible.value = true
    await nextTick()
    initChart()
  } catch (error) {
    ElMessage.error('获取图表数据失败')
  }
}

// 导出数据
const handleExportData = async () => {
  try {
    const reqData = {
      province: searchForm.value.province,
      city: searchForm.value.city,
      county: searchForm.value.county,
      town: searchForm.value.town
    }
    if (searchForm.value.startTime) {
      reqData.startTime = searchForm.value.startTime
    }
    if (searchForm.value.endTime) {
      reqData.endTime = searchForm.value.endTime
    }
    const res = await exportFjList(reqData)
    // 处理下载
    const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    // 解析后端返回的文件名
    const contentDisposition = res.headers['content-disposition']
    let filename = '房价数据.csv'
    if (contentDisposition) {
      // 匹配 filename*=utf-8'' 格式
      const utf8FilenameMatch = contentDisposition.match(/filename\*=utf-8''([^;]+)/)
      filename = decodeURIComponent(utf8FilenameMatch[1])
    }
    link.download = filename
    link.click()
    window.URL.revokeObjectURL(url)
    ElMessage.success('导出成功')
  } catch (error) {
    ElMessage.error('导出数据失败')
  }
}

// 绘制折线图
const initChart = () => {
  const chartDom = document.getElementById('chart-container')
  if (!chartDom) return
  if (chartInstance.value) {
    chartInstance.value.dispose()
  }
  chartInstance.value = echarts.init(chartDom)
  const dates = chartData.value.map(item => `${item.year}-${item.month}`)
  const prices = chartData.value.map(item => item.price)
  const option = {
    title: {
      text: `${searchForm.value.province}-${searchForm.value.city}-${searchForm.value.county}-${searchForm.value.town} 房价走势`,
      left: 'center'
    },
    tooltip: {
      trigger: 'axis'
    },
    toolbox: {
      feature: {
        saveAsImage: {
          title: '下载图片',
          type: 'png',
          name: `${searchForm.value.province}-${searchForm.value.city}-${searchForm.value.county}-${searchForm.value.town}-房价走势`
        }
      },
      right: 10,
      top: 10
    },
    xAxis: {
      type: 'category',
      data: dates,
      axisLabel: {
        rotate: 45
      },
      boundaryGap: false
    },
    yAxis: {
      type: 'value',
      name: '价格(元/㎡)'
    },
    series: [
      {
        name: '房价',
        type: 'line',
        data: prices
      }
    ]
  }

  chartInstance.value.setOption(option)

  window.addEventListener('resize', () => {
    chartInstance.value && chartInstance.value.resize()
  })
}
// 定位功能
// const loadMap = () => {
//   const key = 'JXXBZ-AGOC3-4OK3J-RMWNP-3ZSPH-26BS4'
//   const url = `https://apis.map.qq.com/tools/geolocation/min?key=${key}&referer=location&callback=initMap`
//   const jsapi = document.createElement('script')
//   jsapi.charset = 'utf-8'
//   jsapi.src = url
//   document.head.appendChild(jsapi)
// }

// window.initMap = () => {
//   const key = 'JXXBZ-AGOC3-4OK3J-RMWNP-3ZSPH-26BS4'
//   const geolocation = new window.qq.maps.Geolocation(key)
//   geolocation.getLocation(
//     (position) => {
//       // 定位成功，显示位置信息
//       const locationInfo = `
//         经度: ${position.lng}
//         纬度: ${position.lat}
//         国家: ${position.nation}
//         省: ${position.province}
//         城市: ${position.city}
//         区县: ${position.district}
//         行政区划代码: ${position.adcode}
//       `
//       ElMessage.success(`定位成功！\n${locationInfo}`)
//       // 自动填入搜索表单
//       // 处理省份
//       let province = position.province
//       if (province.includes('广西壮族自治区')) {
//         province = '广西'
//       } else if (province.includes('广东省')) {
//         province = '广东'
//       }
//       searchForm.value.province = province

//       // 处理城市：去掉末尾的"市"字
//       let city = position.city
//       if (city && city.length > 1) {
//         city = city.slice(0, -1)
//       }
//       searchForm.value.city = city

//       // 处理区县：去掉末尾的"区"或"县"字
//       let district = position.district
//       if (district && district.length > 1) {
//         district = district.slice(0, -1)
//       }
//       searchForm.value.county = district
//       // 区域默认选全部（这里需要根据实际情况处理）
//       searchForm.value.town = '全部'
//       // 自动执行搜索
//       handleSearch()
//     },
//     (result) => {
//       // 定位失败
//       console.error('获取定位失败', JSON.stringify(result))
//       ElMessage.error('定位失败，请检查网络或位置权限')
//     },
//     {
//       timeout: 15000,
//       failTipFlag: true
//     }
//   )
// }

// 工具函数：JSONP请求（解决跨域）
const jsonp = (url) => {
  return new Promise((resolve, reject) => {
    // 生成唯一回调名，避免冲突
    const cbName = `jsonp_${Date.now()}_${Math.random().toString(36).slice(2)}`
    window[cbName] = (data) => {
      resolve(data)
      delete window[cbName]
      document.body.removeChild(script)
    }
    const script = document.createElement('script')
    script.src = `${url}&callback=${cbName}`
    script.onerror = () => {
      reject(new Error('JSONP请求失败'))
      delete window[cbName]
      document.body.removeChild(script)
    }
    document.body.appendChild(script)
  })
}

// 定位功能（纯IP接口）
const loadMap = async () => {
  const key = 'JXXBZ-AGOC3-4OK3J-RMWNP-3ZSPH-26BS4'
  // 官方IP定位接口，必须加output=jsonp
  const url = `https://apis.map.qq.com/ws/location/v1/ip?key=${key}&output=jsonp`
  try {
    const res = await jsonp(url)
    if (res.status !== 0) {
      ElMessage.error(`IP定位失败：${res.message}`)
      return
    }
    // 适配IP接口返回结构
    const { location, ad_info } = res.result
    const locationInfo = `
      经度: ${location.lng}
      纬度: ${location.lat}
      国家: ${ad_info.nation}
      省: ${ad_info.province}
      城市: ${ad_info.city}
      区县: ${ad_info.district}
      行政区划代码: ${ad_info.adcode}
    `
    ElMessage.success(`IP定位成功！\n${locationInfo}`)
    // 填充表单（和你原来逻辑一致，适配ad_info）
    let province = ad_info.province
    if (province.includes('广西壮族自治区')) province = '广西'
    else if (province.includes('广东省')) province = '广东'
    searchForm.value.province = province

    let city = ad_info.city
    if (city && city.endsWith('市')) city = city.slice(0, -1)
    searchForm.value.city = city

    let district = ad_info.district
    if (district && (district.endsWith('区') || district.endsWith('县'))) {
      district = district.slice(0, -1)
    }
    searchForm.value.county = district
    searchForm.value.town = '全部'
    handleSearch()
  } catch (err) {
    console.error('IP定位请求失败', err)
    ElMessage.error('IP定位失败，请检查网络')
  }
}

onMounted(() => {
  loadProvinces()
  fetchDataList()
})
</script>

<template>
  <el-card>
    <template #header>
      <div class="card-header">
        <span>历史数据</span>
      </div>
    </template>

    <el-form :model="searchForm">
      <el-row :gutter="20">
        <el-col :span="6">
          <el-form-item label="省">
            <el-select v-model="searchForm.province" placeholder="请选择省" clearable @change="handleProvinceChange">
              <el-option v-for="item in provinceOptions" :key="item" :label="item" :value="item" />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="6">
          <el-form-item label="市">
            <el-select v-model="searchForm.city" placeholder="请选择市" clearable :disabled="!searchForm.province"
              @change="handleCityChange">
              <el-option v-for="item in cityOptions" :key="item" :label="item" :value="item" />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="6">
          <el-form-item label="县">
            <el-select v-model="searchForm.county" placeholder="请选择县" clearable
              :disabled="!searchForm.province || !searchForm.city" @change="handleCountyChange">
              <el-option v-for="item in countyOptions" :key="item" :label="item" :value="item" />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="6">
          <el-form-item label="区域">
            <el-select v-model="searchForm.town" placeholder="请选择区域" clearable
              :disabled="!searchForm.province || !searchForm.city || !searchForm.county" @change="handleTownChange">
              <el-option v-for="item in townOptions" :key="item" :label="item" :value="item" />
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>
      <el-row :gutter="20">
        <el-col :span="6">
          <el-form-item label="开始时间">
            <el-date-picker v-model="searchForm.startTime" type="month" placeholder="选择开始时间" value-format="YYYY-MM"
              :clearable="true" />
          </el-form-item>
        </el-col>
        <el-col :span="6">
          <el-form-item label="结束时间">
            <el-date-picker v-model="searchForm.endTime" type="month" placeholder="选择结束时间" value-format="YYYY-MM"
              :clearable="true" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item>
            <el-button type="primary" @click="handleSearch">搜索</el-button>
            <el-button @click="handleReset">重置</el-button>
            <el-button type="primary" @click="loadMap">定位当前位置</el-button>
            <el-button type="success" @click="handleDrawChart">绘制折线图</el-button>
            <el-button type="warning" @click="handleExportData">导出数据</el-button>
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>

    <el-table :data="dataList" v-loading="loading" stripe border>
      <el-table-column prop="province" label="省" width="120" />
      <el-table-column prop="city" label="市" width="120" />
      <el-table-column prop="county" label="县" width="120" />
      <el-table-column prop="town" label="区域" width="120" />
      <el-table-column prop="year" label="年份" width="100" />
      <el-table-column prop="month" label="月份" width="100" />
      <el-table-column prop="price" label="价格" width="120" />
      <el-table-column prop="changeRate" label="涨幅" width="120">
        <template #default="{ row }">
          <span :style="{ color: row.changeRate > 0 ? '#f56c6c' : row.changeRate < 0 ? '#67c23a' : '#909399' }">
            {{ row.changeRate ? (row.changeRate > 0 ? '+' : '') + row.changeRate + '%' : '-' }}
          </span>
        </template>
      </el-table-column>
    </el-table>

    <el-pagination v-model:current-page="pageNum" v-model:page-size="pageSize" :page-sizes="[10, 20, 50, 100]"
      :total="total" layout="total, sizes, prev, pager, next, jumper" @size-change="handleSizeChange"
      @current-change="handlePageChange" style="margin-top: 20px; justify-content: flex-end;" />
  </el-card>

  <el-dialog v-model="chartDialogVisible" title="房价走势折线图" width="80%" :close-on-click-modal="false">
    <div id="chart-container" style="width: 100%; height: 500px;"></div>
  </el-dialog>
</template>

<style scoped>
.card-header {
  font-size: 18px;
  font-weight: bold;
}
</style>
