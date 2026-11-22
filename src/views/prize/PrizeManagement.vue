<script setup>
import { ref, onMounted } from 'vue'
import { Present, Plus, Refresh, Search, Tickets } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { uploadFile } from '@/api/user/upload'
import {
  getAdminPrizePage,
  getAdminOrderPage,
  distributeOrder,
  addPrize,
  cancelPublish,
  reschedulePublish,
  startNow,
  endNow
} from '@/api/prize/prize'

const list = ref([])
const total = ref(0)
const pageNum = ref(1)
const pageSize = ref(10)
const loading = ref(false)
const keyword = ref('')
const statusFilter = ref(null)

const statusOptions = [
  { label: '待发布', value: 0 },
  { label: '抢购中', value: 1 },
  { label: '已售罄', value: 2 },
  { label: '已结束', value: 3 }
]

const pad = (val) => String(val).padStart(2, '0')

const formatDateTime = (val) => {
  if (val === null || val === undefined || val === '' || val === 0) return '-'
  const date = val instanceof Date
    ? val
    : new Date(typeof val === 'number' ? val : String(val).replace(' ', 'T'))
  if (Number.isNaN(date.getTime())) return String(val)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

const toPickerValue = (val) => {
  if (val === null || val === undefined || val === '') return ''
  const date = val instanceof Date
    ? val
    : new Date(typeof val === 'number' ? val : String(val).replace(' ', 'T'))
  if (Number.isNaN(date.getTime())) return ''
  return formatDateTime(date)
}

const statusText = (status) => {
  const value = Number(status)
  const item = statusOptions.find((option) => option.value === value)
  return item ? item.label : '未知'
}

const statusTagType = (status) => {
  const value = Number(status)
  if (value === 0) return 'warning'
  if (value === 1) return 'success'
  if (value === 2) return 'danger'
  return 'info'
}

const publishTypeText = (type) => (Number(type) === 2 ? '定时发布' : '立即发布')

const fetchList = async () => {
  loading.value = true
  try {
    const res = await getAdminPrizePage({
      keyword: keyword.value,
      status: statusFilter.value,
      pageNum: pageNum.value,
      pageSize: pageSize.value
    })
    const data = res.data.data || {}
    list.value = data.records || []
    total.value = Number(data.total || 0)
  } catch (error) {
    list.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pageNum.value = 1
  fetchList()
}

const handleReset = () => {
  keyword.value = ''
  statusFilter.value = null
  pageNum.value = 1
  fetchList()
}

const handlePageChange = (val) => {
  pageNum.value = val
  fetchList()
}

const handleSizeChange = (val) => {
  pageSize.value = val
  pageNum.value = 1
  fetchList()
}

// 发布奖品
const publishVisible = ref(false)
const publishing = ref(false)
const coverUploading = ref(false)
const publishForm = ref({
  name: '',
  description: '',
  coverImg: '',
  price: 100,
  personLimit: 1,
  stock: 10,
  publishType: 1,
  publishTime: '',
  endTime: ''
})

const resetPublishForm = () => {
  publishForm.value = {
    name: '',
    description: '',
    coverImg: '',
    price: 100,
    personLimit: 1,
    stock: 10,
    publishType: 1,
    publishTime: '',
    endTime: ''
  }
}

const openPublish = () => {
  resetPublishForm()
  publishVisible.value = true
}

const handlePublishTypeChange = (val) => {
  if (Number(val) === 1) {
    publishForm.value.publishTime = ''
  }
}

const handleCoverBeforeUpload = async (file) => {
  if (!file.type || !file.type.startsWith('image/')) {
    ElMessage.warning('只能上传图片文件')
    return false
  }
  if (file.size / 1024 / 1024 > 3) {
    ElMessage.warning('图片大小不能超过 3MB')
    return false
  }
  const formData = new FormData()
  formData.append('file', file)
  coverUploading.value = true
  try {
    const res = await uploadFile(formData)
    publishForm.value.coverImg = res.data.msg
    ElMessage.success('封面上传成功')
  } catch (error) {
    // 错误提示由请求拦截器统一处理
  } finally {
    coverUploading.value = false
  }
  return false
}

const validatePublishForm = () => {
  const form = publishForm.value
  if (!form.name.trim()) {
    ElMessage.warning('请输入奖品名称')
    return false
  }
  if (!form.coverImg) {
    ElMessage.warning('请上传奖品封面')
    return false
  }
  if (form.price === null || form.price === undefined || Number(form.price) < 0) {
    ElMessage.warning('请输入正确的积分价格')
    return false
  }
  if (!form.personLimit || Number(form.personLimit) < 1) {
    ElMessage.warning('每人限购数量至少为 1')
    return false
  }
  if (!form.stock || Number(form.stock) < 1) {
    ElMessage.warning('库存至少为 1')
    return false
  }
  if (Number(form.personLimit) > Number(form.stock)) {
    ElMessage.warning('每人限购数量不能大于库存')
    return false
  }
  if (!form.endTime) {
    ElMessage.warning('请选择抢购结束时间')
    return false
  }
  if (Number(form.publishType) === 2) {
    if (!form.publishTime) {
      ElMessage.warning('定时发布请选择开抢时间')
      return false
    }
    if (new Date(form.publishTime.replace(' ', 'T')).getTime() <= Date.now()) {
      ElMessage.warning('开抢时间必须晚于当前时间')
      return false
    }
    if (new Date(form.endTime.replace(' ', 'T')).getTime() <= new Date(form.publishTime.replace(' ', 'T')).getTime()) {
      ElMessage.warning('结束时间必须晚于开抢时间')
      return false
    }
  } else if (new Date(form.endTime.replace(' ', 'T')).getTime() <= Date.now()) {
    ElMessage.warning('结束时间必须晚于当前时间')
    return false
  }
  return true
}

const handlePublishSubmit = async () => {
  if (!validatePublishForm()) return
  publishing.value = true
  try {
    const payload = {
      name: publishForm.value.name.trim(),
      description: publishForm.value.description,
      coverImg: publishForm.value.coverImg,
      price: Number(publishForm.value.price),
      personLimit: Number(publishForm.value.personLimit),
      stock: Number(publishForm.value.stock),
      publishType: Number(publishForm.value.publishType),
      publishTime: Number(publishForm.value.publishType) === 2 ? publishForm.value.publishTime : null,
      endTime: publishForm.value.endTime
    }
    const res = await addPrize(payload)
    ElMessage.success(res.data.msg || '发布成功')
    publishVisible.value = false
    pageNum.value = 1
    fetchList()
  } catch (error) {
    // 错误提示由请求拦截器统一处理
  } finally {
    publishing.value = false
  }
}

// 改期
const rescheduleVisible = ref(false)
const rescheduling = ref(false)
const rescheduleForm = ref({
  id: null,
  publishTime: '',
  endTime: ''
})

const openReschedule = (row) => {
  rescheduleForm.value = {
    id: row.id,
    publishTime: toPickerValue(row.publishTime),
    endTime: toPickerValue(row.endTime)
  }
  rescheduleVisible.value = true
}

const handleRescheduleSubmit = async () => {
  const form = rescheduleForm.value
  if (!form.publishTime) {
    ElMessage.warning('请选择开抢时间')
    return
  }
  if (!form.endTime) {
    ElMessage.warning('请选择结束时间')
    return
  }
  if (new Date(form.publishTime.replace(' ', 'T')).getTime() <= Date.now()) {
    ElMessage.warning('开抢时间必须晚于当前时间')
    return
  }
  if (new Date(form.endTime.replace(' ', 'T')).getTime() <= new Date(form.publishTime.replace(' ', 'T')).getTime()) {
    ElMessage.warning('结束时间必须晚于开抢时间')
    return
  }
  rescheduling.value = true
  try {
    const res = await reschedulePublish({
      id: form.id,
      publishTime: form.publishTime,
      endTime: form.endTime
    })
    ElMessage.success(res.data.msg || '改期成功')
    rescheduleVisible.value = false
    fetchList()
  } catch (error) {
    // 错误提示由请求拦截器统一处理
  } finally {
    rescheduling.value = false
  }
}

const handleCancelPublish = async (row) => {
  try {
    await ElMessageBox.confirm(`确定取消待发布的奖品「${row.name}」吗？`, '取消发布', {
      confirmButtonText: '确定取消',
      cancelButtonText: '再想想',
      type: 'warning'
    })
  } catch (error) {
    return
  }
  try {
    const res = await cancelPublish(row.id)
    ElMessage.success(res.data.msg || '取消成功')
    fetchList()
  } catch (error) {
    // 错误提示由请求拦截器统一处理
  }
}

const handleStartNow = async (row) => {
  try {
    await ElMessageBox.confirm(`确定让「${row.name}」立即开抢吗？`, '立即开抢', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'info'
    })
  } catch (error) {
    return
  }
  try {
    const res = await startNow(row.id)
    ElMessage.success(res.data.msg)
    fetchList()
  } catch (error) {
    // 错误提示由请求拦截器统一处理
  }
}

// 奖品发放
const distributeVisible = ref(false)
const orderList = ref([])
const orderTotal = ref(0)
const orderPageNum = ref(1)
const orderPageSize = ref(10)
const orderLoading = ref(false)
const distributingId = ref(null)
const orderStatusFilter = ref(null)
const orderTimeRange = ref([])
const orderStatusOptions = [
  { label: '待发放', value: 0 },
  { label: '已发放', value: 2 },
  { label: '已取消', value: 1 }
]

const orderStatusText = (status) => {
  const value = Number(status)
  if (value === 0) return '待发放'
  if (value === 1) return '已取消'
  if (value === 2) return '已发放'
  return '未知'
}

const orderStatusType = (status) => {
  const value = Number(status)
  if (value === 0) return 'warning'
  if (value === 1) return 'info'
  return 'success'
}

const fetchOrders = async () => {
  orderLoading.value = true
  const params = {
    pageNum: orderPageNum.value,
    pageSize: orderPageSize.value
  }
  if (orderStatusFilter.value !== null && orderStatusFilter.value !== undefined && orderStatusFilter.value !== '') {
    params.status = orderStatusFilter.value
  }
  if (orderTimeRange.value && orderTimeRange.value.length === 2) {
    params.startTime = orderTimeRange.value[0]
    params.endTime = orderTimeRange.value[1]
  }
  try {
    const res = await getAdminOrderPage(params)
    const data = res.data.data || {}
    orderList.value = data.records || []
    orderTotal.value = Number(data.total || 0)
  } catch (error) {
    orderList.value = []
    orderTotal.value = 0
  } finally {
    orderLoading.value = false
  }
}

const openDistribute = () => {
  distributeVisible.value = true
  orderPageNum.value = 1
  orderStatusFilter.value = null
  orderTimeRange.value = []
  fetchOrders()
}

const handleOrderSearch = () => {
  orderPageNum.value = 1
  fetchOrders()
}

const handleOrderReset = () => {
  orderStatusFilter.value = null
  orderTimeRange.value = []
  orderPageNum.value = 1
  fetchOrders()
}

const handleOrderPageChange = (val) => {
  orderPageNum.value = val
  fetchOrders()
}

const handleOrderSizeChange = (val) => {
  orderPageSize.value = val
  orderPageNum.value = 1
  fetchOrders()
}

const handleDistribute = async (row) => {
  try {
    await ElMessageBox.confirm(`确定为「${row.prizeName || '该奖品'}」的兑换订单发放奖品吗？`, '奖品发放', {
      confirmButtonText: '确定发放',
      cancelButtonText: '取消',
      type: 'warning'
    })
  } catch (error) {
    return
  }
  distributingId.value = row.id
  try {
    const res = await distributeOrder(row.id)
    ElMessage.success(res.data.msg || '发放成功')
    fetchOrders()
  } catch (error) {
    // 错误提示由请求拦截器统一处理
  } finally {
    distributingId.value = null
  }
}

const handleEndNow = async (row) => {
  try {
    await ElMessageBox.confirm(`确定结束「${row.name}」的抢购吗？结束后用户将无法继续兑换。`, '结束抢购', {
      confirmButtonText: '确定结束',
      cancelButtonText: '取消',
      type: 'warning'
    })
  } catch (error) {
    return
  }
  try {
    const res = await endNow(row.id)
    ElMessage.success(res.data.msg || '已结束抢购')
    fetchList()
  } catch (error) {
    // 错误提示由请求拦截器统一处理
  }
}

onMounted(() => {
  fetchList()
})
</script>

<template>
  <el-card>
    <template #header>
      <div class="card-header">
        <el-icon class="header-icon"><Present /></el-icon>
        <span>奖品管理</span>
      </div>
    </template>

    <el-form inline class="filter-form">
      <el-form-item label="奖品名称">
        <el-input v-model="keyword" placeholder="请输入奖品名称" clearable style="width: 220px"
          @keyup.enter="handleSearch" />
      </el-form-item>
      <el-form-item label="状态">
        <el-select v-model="statusFilter" placeholder="全部状态" clearable style="width: 150px">
          <el-option v-for="item in statusOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" :icon="Search" @click="handleSearch">搜索</el-button>
        <el-button @click="handleReset">重置</el-button>
        <el-button type="success" :icon="Plus" @click="openPublish">发布奖品</el-button>
        <el-button type="warning" :icon="Tickets" @click="openDistribute">奖品发放</el-button>
        <el-button :icon="Refresh" @click="fetchList">刷新</el-button>
      </el-form-item>
    </el-form>

    <el-table :data="list" v-loading="loading" stripe border>
      <el-table-column label="封面" width="86">
        <template #default="{ row }">
          <div class="table-cover">
            <img v-if="row.coverImg" :src="row.coverImg" :alt="row.name" />
            <div v-else class="cover-placeholder"><el-icon><Present /></el-icon></div>
          </div>
        </template>
      </el-table-column>
      <el-table-column prop="name" label="奖品名称" min-width="160" show-overflow-tooltip />
      <el-table-column prop="price" label="积分价格" width="100" />
      <el-table-column prop="personLimit" label="每人限购" width="100" />
      <el-table-column label="库存 / 已售" width="120">
        <template #default="{ row }">{{ row.stock }} / {{ row.soldCount }}</template>
      </el-table-column>
      <el-table-column label="发布方式" width="110">
        <template #default="{ row }">
          <el-tag size="small" :type="Number(row.publishType) === 2 ? 'warning' : 'success'" effect="plain">
            {{ publishTypeText(row.publishType) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="开抢时间" width="170">
        <template #default="{ row }">{{ formatDateTime(row.publishTime) }}</template>
      </el-table-column>
      <el-table-column label="结束时间" width="170">
        <template #default="{ row }">{{ formatDateTime(row.endTime) }}</template>
      </el-table-column>
      <el-table-column label="状态" width="100">
        <template #default="{ row }">
          <el-tag size="small" :type="statusTagType(row.status)">{{ statusText(row.status) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="230" fixed="right">
        <template #default="{ row }">
          <template v-if="Number(row.status) === 0">
            <el-button type="primary" link size="small" @click="openReschedule(row)">改期</el-button>
            <el-button type="success" link size="small" @click="handleStartNow(row)">立即开抢</el-button>
            <el-button type="danger" link size="small" @click="handleCancelPublish(row)">取消</el-button>
          </template>
          <template v-else-if="Number(row.status) === 1">
            <el-button type="danger" link size="small" @click="handleEndNow(row)">结束抢购</el-button>
          </template>
          <span v-else class="no-action">-</span>
        </template>
      </el-table-column>
    </el-table>

    <el-pagination v-model:current-page="pageNum" v-model:page-size="pageSize" :page-sizes="[10, 20, 50]"
      :total="total" layout="total, sizes, prev, pager, next, jumper" @size-change="handleSizeChange"
      @current-change="handlePageChange" style="margin-top: 20px; justify-content: flex-end;" />
  </el-card>

  <!-- 发布奖品 -->
  <el-dialog v-model="publishVisible" title="发布奖品" width="680px" :close-on-click-modal="false">
    <el-form :model="publishForm" label-width="110px">
      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="奖品名称" required>
            <el-input v-model="publishForm.name" placeholder="请输入奖品名称" clearable maxlength="50" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="积分价格" required>
            <el-input-number v-model="publishForm.price" :min="0" :step="10" :precision="0" style="width: 100%" />
          </el-form-item>
        </el-col>
      </el-row>
      <el-form-item label="奖品描述">
        <el-input v-model="publishForm.description" type="textarea" :rows="2" placeholder="请输入奖品描述"
          maxlength="200" show-word-limit />
      </el-form-item>
      <el-form-item label="奖品封面" required>
        <el-upload class="cover-uploader" :show-file-list="false" :before-upload="handleCoverBeforeUpload"
          accept="image/*">
          <div v-loading="coverUploading" class="cover-uploader-box">
            <img v-if="publishForm.coverImg" :src="publishForm.coverImg" class="cover-preview" alt="奖品封面" />
            <div v-else class="cover-uploader-placeholder">
              <el-icon><Plus /></el-icon>
              <span>上传封面</span>
            </div>
          </div>
        </el-upload>
        <div class="form-tip">建议尺寸 800×800，大小不超过 3MB</div>
      </el-form-item>
      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="每人限购" required>
            <el-input-number v-model="publishForm.personLimit" :min="1" :step="1" :precision="0" style="width: 100%" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="库存数量" required>
            <el-input-number v-model="publishForm.stock" :min="1" :step="1" :precision="0" style="width: 100%" />
          </el-form-item>
        </el-col>
      </el-row>
      <el-form-item label="发布方式" required>
        <el-radio-group v-model="publishForm.publishType" @change="handlePublishTypeChange">
          <el-radio :value="1">立即发布</el-radio>
          <el-radio :value="2">定时发布</el-radio>
        </el-radio-group>
      </el-form-item>
      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="开抢时间" :required="Number(publishForm.publishType) === 2">
            <el-date-picker v-model="publishForm.publishTime" type="datetime" placeholder="选择开抢时间"
              value-format="YYYY-MM-DD HH:mm:ss" style="width: 100%"
              :disabled="Number(publishForm.publishType) !== 2" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="结束时间" required>
            <el-date-picker v-model="publishForm.endTime" type="datetime" placeholder="选择结束时间"
              value-format="YYYY-MM-DD HH:mm:ss" style="width: 100%" />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
    <template #footer>
      <el-button @click="publishVisible = false">取消</el-button>
      <el-button type="primary" :loading="publishing" @click="handlePublishSubmit">确定发布</el-button>
    </template>
  </el-dialog>

  <!-- 改期 -->
  <el-dialog v-model="rescheduleVisible" title="调整开抢时间" width="520px" :close-on-click-modal="false">
    <el-form :model="rescheduleForm" label-width="100px">
      <el-form-item label="开抢时间" required>
        <el-date-picker v-model="rescheduleForm.publishTime" type="datetime" placeholder="选择开抢时间"
          value-format="YYYY-MM-DD HH:mm:ss" style="width: 100%" />
      </el-form-item>
      <el-form-item label="结束时间" required>
        <el-date-picker v-model="rescheduleForm.endTime" type="datetime" placeholder="选择结束时间"
          value-format="YYYY-MM-DD HH:mm:ss" style="width: 100%" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="rescheduleVisible = false">取消</el-button>
      <el-button type="primary" :loading="rescheduling" @click="handleRescheduleSubmit">确定</el-button>
    </template>
  </el-dialog>

  <!-- 奖品发放 -->
  <el-dialog v-model="distributeVisible" title="奖品发放" width="960px" :close-on-click-modal="false">
    <div class="order-filter">
      <el-select v-model="orderStatusFilter" placeholder="全部状态" clearable style="width: 140px"
        @change="handleOrderSearch">
        <el-option v-for="item in orderStatusOptions" :key="item.value" :label="item.label" :value="item.value" />
      </el-select>
      <el-date-picker v-model="orderTimeRange" type="datetimerange" value-format="YYYY-MM-DD HH:mm:ss"
        start-placeholder="开始时间" end-placeholder="结束时间" style="width: 380px" />
      <el-button type="primary" :icon="Search" @click="handleOrderSearch">查询</el-button>
      <el-button @click="handleOrderReset">重置</el-button>
    </div>

    <el-table :data="orderList" v-loading="orderLoading" stripe border>
      <el-table-column prop="orderNo" label="订单号" min-width="220" show-overflow-tooltip />
      <el-table-column label="奖品" min-width="190" show-overflow-tooltip>
        <template #default="{ row }">
          <div class="order-prize">
            <div class="order-cover">
              <img v-if="row.coverImg" :src="row.coverImg" :alt="row.prizeName" />
              <div v-else class="cover-placeholder"><el-icon><Present /></el-icon></div>
            </div>
            <span>{{ row.prizeName || '奖品已下架' }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="兑换用户" min-width="140" show-overflow-tooltip>
        <template #default="{ row }">{{ row.userName || row.username || '-' }}</template>
      </el-table-column>
      <el-table-column prop="points" label="消耗积分" width="100" />
      <el-table-column label="状态" width="100">
        <template #default="{ row }">
          <el-tag size="small" :type="orderStatusType(row.status)">{{ orderStatusText(row.status) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="兑换时间" width="170">
        <template #default="{ row }">{{ formatDateTime(row.createTime) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="100" fixed="right">
        <template #default="{ row }">
          <el-button v-if="Number(row.status) === 0" type="success" link size="small"
            :loading="distributingId === row.id" @click="handleDistribute(row)">发放</el-button>
          <span v-else class="no-action">-</span>
        </template>
      </el-table-column>
    </el-table>

    <el-pagination v-model:current-page="orderPageNum" v-model:page-size="orderPageSize" :page-sizes="[10, 20, 50]"
      :total="orderTotal" layout="total, sizes, prev, pager, next, jumper" @size-change="handleOrderSizeChange"
      @current-change="handleOrderPageChange" style="margin-top: 16px; justify-content: flex-end;" />

    <template #footer>
      <el-button @click="distributeVisible = false">关闭</el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 18px;
  font-weight: bold;
}

.header-icon {
  color: #2563eb;
}

.header-tag {
  margin-left: 4px;
}

.filter-form {
  margin-bottom: 4px;
}

.table-cover {
  width: 56px;
  height: 56px;
  border-radius: 6px;
  overflow: hidden;
  background: #eef4ff;
}

.table-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.cover-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
  color: #a9bbdc;
}

.no-action {
  color: #b0b8c6;
}

.order-filter {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}

.order-prize {
  display: flex;
  align-items: center;
  gap: 8px;
}

.order-cover {
  width: 40px;
  height: 40px;
  flex-shrink: 0;
  border-radius: 6px;
  overflow: hidden;
  background: #eef4ff;
}

.order-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.cover-uploader-box {
  width: 110px;
  height: 110px;
  border: 1px dashed #cbd5e1;
  border-radius: 10px;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  background: #fafbfe;
  transition: border-color 0.2s;

  &:hover {
    border-color: #2563eb;
  }
}

.cover-preview {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.cover-uploader-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #8a94a6;
}

.cover-uploader-placeholder .el-icon {
  font-size: 24px;
}

.form-tip {
  margin-top: 6px;
  font-size: 12px;
  color: #9aa3b2;
}
</style>
