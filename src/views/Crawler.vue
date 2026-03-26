<template>
  <div class="full-screen-container">
    <el-card class="full-card">
      <template #header>
        <div class="card-header">
          <span>房价数据爬虫</span>
        </div>
      </template>
      <el-form ref="crawlerFormRef" :rules="crawlerRules" :model="crawlerFormData">
        <el-row :gutter="20">
          <el-col :span="6">
            <el-form-item label="省" prop="province">
              <el-input
                v-model="crawlerFormData.province"
                placeholder="请输入省份"
                clearable
              />
            </el-form-item>
          </el-col>
          <el-col :span="6">
            <el-form-item label="市" prop="city">
              <el-input
                v-model="crawlerFormData.city"
                placeholder="请输入城市"
                clearable
              />
            </el-form-item>
          </el-col>
          <el-col :span="6">
            <el-form-item label="县" prop="county">
              <el-input
                v-model="crawlerFormData.county"
                placeholder="请输入县/区"
                clearable
              />
            </el-form-item>
          </el-col>
          <el-col :span="6">
            <el-form-item label="区域" prop="town">
              <el-input
                v-model="crawlerFormData.town"
                placeholder="请输入区域"
                clearable
              />
            </el-form-item>
          </el-col>
        </el-row>
      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="URL" prop="url">
            <el-input
              v-model="crawlerFormData.url"
              placeholder="请输入爬虫URL"
              clearable
            />
          </el-form-item>
        </el-col>
        <el-col :span="6">
          <el-form-item label="开始年月" prop="start_year">
            <el-date-picker
              v-model="crawlerFormData.start_year"
              type="month"
              placeholder="选择开始年月"
              format="YYYY-MM"
              value-format="YYYY-MM"
              clearable
            />
          </el-form-item>
        </el-col>
        <el-col :span="6">
          <el-form-item label="结束年月" prop="end_year">
            <el-date-picker
              v-model="crawlerFormData.end_year"
              type="month"
              placeholder="选择结束年月"
              format="YYYY-MM"
              value-format="YYYY-MM"
              clearable
            />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row :gutter="20">
          <el-col :span="24">
            <el-form-item>
              <el-button
                type="primary"
                @click="handleCrawler"
                :loading="loading"
              >
                开始爬虫
              </el-button>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>

      <!-- 爬虫结果展示 -->
      <div v-if="crawlerResult.length > 0" style="margin-top: 20px;">
        <div style="display: flex; align-items: center; margin-bottom: 15px;">
          <h3 style="margin-right: 20px;">爬虫结果</h3>
          <el-button type="success" @click="handleSaveToDatabase" :loading="saving">
            保存至数据库
          </el-button>
        </div>
        <el-table :data="crawlerResult" border style="width: 100%;" max-height="500">
          <el-table-column prop="province" label="省" width="120" />
          <el-table-column prop="city" label="市" width="120" />
          <el-table-column prop="county" label="县" width="120" />
          <el-table-column prop="town" label="区域" width="120" />
          <el-table-column prop="year" label="年份" width="100" />
          <el-table-column prop="month" label="月份" width="100" />
          <el-table-column prop="price" label="价格" width="120" />
          <el-table-column prop="change" label="涨幅" width="120">
            <template #default="{ row }">
              <span :style="{ color: row.change > 0 ? '#f56c6c' : row.change < 0 ? '#67c23a' : '#909399' }">
                {{ row.change ? (row.change > 0 ? '+' : '') + row.change + '%' : '-' }}
              </span>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { crawler } from '@/api/model/model'
import { batchSaveCrawlerData } from '@/api/admin/fj'

const crawlerFormRef = ref(null)
const loading = ref(false)
const saving = ref(false)
const crawlerResult = ref([])

const crawlerFormData = reactive({
  province: '',
  city: '',
  county: '',
  town: '',
  url: '',
  start_year: '',
  end_year: ''
})

const crawlerRules = {
  province: [
    { required: true, message: '请输入省份', trigger: 'blur' }
  ],
  city: [
    { required: true, message: '请输入城市', trigger: 'blur' }
  ],
  county: [
    { required: true, message: '请输入县/区', trigger: 'blur' }
  ],
  town: [
    { required: true, message: '请输入区域', trigger: 'blur' }
  ],
  url: [
    { required: true, message: '请输入爬虫URL', trigger: 'blur' }
  ],
  start_year: [
    { required: true, message: '请选择开始年月', trigger: 'blur' }
  ],
  end_year: [
    { required: true, message: '请选择结束年月', trigger: 'blur' }
  ]
}

const handleCrawler = async () => {
  if (!crawlerFormRef.value) return

  await crawlerFormRef.value.validate(async (valid) => {
    if (valid) {
      loading.value = true
      try {
        // 处理日期格式
        const startDate = crawlerFormData.start_year.split('-')
        const endDate = crawlerFormData.end_year.split('-')
        
        const requestData = {
          ...crawlerFormData,
          start_year: parseInt(startDate[0]),
          start_month: parseInt(startDate[1]),
          end_year: parseInt(endDate[0]),
          end_month: parseInt(endDate[1])
        }
        
        const response = await crawler(requestData)

        if (response.data.code === 0) {
          crawlerResult.value = response.data.data
          ElMessage.success('爬虫成功')
        } else {
          ElMessage.error(response.data.message)
        }
      } catch (error) {
        ElMessage.error('爬虫失败，请稍后重试')
      } finally {
        loading.value = false
      }
    }
  })
}

const handleSaveToDatabase = async () => {
  if (crawlerResult.value.length === 0) {
    ElMessage.warning('没有可保存的数据')
    return
  }

  ElMessageBox.confirm('确定要保存爬虫数据到数据库吗？', '保存确认', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    saving.value = true
    try {
      const response = await batchSaveCrawlerData(crawlerResult.value)
      if (response.data.code === 0) {
        ElMessage.success('保存成功')
      } else {
        ElMessage.error(response.data.message)
      }
    } catch (error) {
      ElMessage.error('保存失败，请稍后重试')
    } finally {
      saving.value = false
    }
  }).catch(() => {
    // 取消保存
  })
}
</script>

<style scoped>
.full-screen-container {
  width: 100%;
  height: 100%;
  box-sizing: border-box;
}

.full-card {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
}

.full-card :deep(.el-card__body) {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}

.card-header {
  font-size: 18px;
  font-weight: bold;
  color: #333;
}
</style>