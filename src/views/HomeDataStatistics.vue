<script setup>
import { ref, onMounted } from 'vue'
import { getDataTotal, getProvinceTotal, getCityTotal, getCountyTotal, getTownTotal, getYearSpan } from '@/api/home/home.js'

const dataTotal = ref(0)
const yearSpanData = ref({ startYear: 0, endYear: 0, span: 0 })
const provinceTotal = ref(0)
const cityTotal = ref(0)
const countyTotal = ref(0)
const townTotal = ref(0)

const fetchData = async () => {
  try {
    const [dataRes, provinceRes, cityRes, countyRes, townRes, yearRes] = await Promise.all([
      getDataTotal(),
      getProvinceTotal(),
      getCityTotal(),
      getCountyTotal(),
      getTownTotal(),
      getYearSpan()
    ])
    
    dataTotal.value = dataRes.data ? dataRes.data : dataRes
    provinceTotal.value = provinceRes.data ? provinceRes.data[0] : provinceRes[0]
    cityTotal.value = cityRes.data ? cityRes.data[0] : cityRes[0]
    countyTotal.value = countyRes.data ? countyRes.data[0] : countyRes[0]
    townTotal.value = townRes.data ? townRes.data[0] : townRes[0]
    
    if (yearRes.data) {
      yearSpanData.value = yearRes.data
    } else {
      yearSpanData.value = yearRes
    }
  } catch (error) {
    console.error('获取统计数据失败:', error)
  }
}

onMounted(() => {
  fetchData()
})
</script>

<template>
  <div class="data-statistics-container">
    <div class="stat-item">
      <span class="stat-label">本系统房价数据来源于安居客全国历史房价，共收集数据</span>
      <span class="stat-number">{{ dataTotal }}</span>
      <span class="stat-label">条</span>
    </div>
    <div class="stat-item">
      <span class="stat-label">年份跨度为</span>
      <span class="stat-number">{{ yearSpanData.startYear }}</span>
      <span class="stat-label">年到</span>
      <span class="stat-number">{{ yearSpanData.endYear }}</span>
      <span class="stat-label">年，总跨度</span>
      <span class="stat-number">{{ yearSpanData.span }}</span>
      <span class="stat-label">年</span>
    </div>
    <div class="stat-item">
      <span class="stat-label">包含</span>
      <span class="stat-number">{{ provinceTotal }}</span>
      <span class="stat-label">个省，</span>
      <span class="stat-number">{{ cityTotal }}</span>
      <span class="stat-label">个市，</span>
      <span class="stat-number">{{ countyTotal }}</span>
      <span class="stat-label">个县，</span>
      <span class="stat-number">{{ townTotal }}</span>
      <span class="stat-label">个区域</span>
    </div>
  </div>
</template>

<style scoped>
.data-statistics-container {
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.stat-item {
  font-size: 15px;
  line-height: 1.8;
  color: #333;
}

.stat-label {
  color: #666;
}

.stat-number {
  font-weight: bold;
  color: #409eff;
  font-size: 18px;
  margin: 0 4px;
}
</style>
