<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { Present, Coin, Clock, Refresh, Search, Tickets, WarningFilled } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  getPrizePage,
  getPrizeDetail,
  getUserPoints,
  getPointsLog,
  getPointsLogToday,
  getPointRule,
  getUserPointsPage,
  seckill,
  getMyOrders,
  cancelOrder
} from '@/api/prize/prize'
import { useUserInfoStore } from '@/stores/userinfo.js'

const userInfoStore = useUserInfoStore()
// 仅超级管理员（userTypeDm=3）可查看用户积分
const isSuperAdmin = computed(() => Number(userInfoStore.info.userTypeDm) === 3)

const list = ref([])
const total = ref(0)
const pageNum = ref(1)
const pageSize = ref(12)
const keyword = ref('')
const loading = ref(false)
const myPoints = ref(0)
const exchangingId = ref(null)

// 积分详情
const pointsDetailVisible = ref(false)
const pointsDetail = ref({ totalPoints: 0, todayPoints: 0, usedPoints: 0, balancePoints: 0 })
const pointRule = ref({ everyPredictPoint: 0, dailyMaxPoint: 0 })

// 服务端时间校准，避免客户端本地时间偏差影响倒计时
const serverOffset = ref(0)
const nowTick = ref(Date.now())
const lastStatus = new Map()
let ticker = null
let refreshTimer = null

const currentServerMs = () => nowTick.value + serverOffset.value

const pad = (val) => String(val).padStart(2, '0')

const formatRemain = (ms) => {
  if (!ms || ms <= 0) return '00:00:00'
  const totalSec = Math.floor(ms / 1000)
  const days = Math.floor(totalSec / 86400)
  const hours = Math.floor((totalSec % 86400) / 3600)
  const minutes = Math.floor((totalSec % 3600) / 60)
  const seconds = totalSec % 60
  const dayPart = days > 0 ? `${days}天 ` : ''
  return `${dayPart}${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
}

const formatDateTime = (val) => {
  if (val === null || val === undefined || val === '' || val === 0) return '-'
  const date = val instanceof Date
    ? val
    : new Date(typeof val === 'number' ? val : String(val).replace(' ', 'T'))
  if (Number.isNaN(date.getTime())) return String(val)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

// 与后端一致的有效状态：3-已结束 > 2-已售罄 > 3-已结束 > 1-抢购中 > 0-待发布
const statusOf = (item) => {
  if (!item) return 3
  const now = currentServerMs()
  const status = Number(item.status)
  const stock = item.stock === null || item.stock === undefined ? null : Number(item.stock)
  if (status === 3) return 3
  if (stock !== null && stock <= 0) return 2
  if (item.endTimeMs && now >= Number(item.endTimeMs)) return 3
  if (status === 1 || (item.publishTimeMs && now >= Number(item.publishTimeMs))) return 1
  return 0
}

const statusText = (item) => {
  const status = statusOf(item)
  if (status === 0) return '即将开抢'
  if (status === 1) return '抢购中'
  if (status === 2) return '已售罄'
  return '已结束'
}

const statusClass = (item) => `status-${statusOf(item)}`

const countdownText = (item) => {
  const status = statusOf(item)
  const now = currentServerMs()
  if (status === 0 && item.publishTimeMs) {
    return `距开抢 ${formatRemain(Number(item.publishTimeMs) - now)}`
  }
  if (status === 1 && item.endTimeMs) {
    return `距结束 ${formatRemain(Number(item.endTimeMs) - now)}`
  }
  return ''
}

const stockPercent = (item) => {
  const stock = Number(item.stock || 0)
  const sold = Number(item.soldCount || 0)
  const sum = stock + sold
  if (sum <= 0) return 0
  return Math.min(100, Math.round((sold / sum) * 100))
}

const canBuy = (item) => {
  if (statusOf(item) !== 1) return false
  if (item.stock !== null && item.stock !== undefined && Number(item.stock) <= 0) return false
  if (Number(item.boughtCount || 0) >= Number(item.personLimit || 1)) return false
  return myPoints.value >= Number(item.price || 0)
}

const actionText = (item) => {
  const status = statusOf(item)
  if (status === 0) return '即将开抢'
  if (status === 2) return '已售罄'
  if (status === 3) return '已结束'
  if (Number(item.boughtCount || 0) >= Number(item.personLimit || 1)) return '已达限购'
  if (myPoints.value < Number(item.price || 0)) return '积分不足'
  return '立即兑换'
}

const isSoldOut = computed(() => total.value === 0 && !loading.value)

const recordStatuses = () => {
  lastStatus.clear()
  list.value.forEach((item) => lastStatus.set(item.id, statusOf(item)))
}

const fetchList = async () => {
  loading.value = true
  try {
    const res = await getPrizePage({
      keyword: keyword.value,
      pageNum: pageNum.value,
      pageSize: pageSize.value
    })
    const data = res.data.data || {}
    list.value = data.records || []
    total.value = Number(data.total || 0)
    const first = (data.records || [])[0]
    if (first && first.serverTimeMs) {
      serverOffset.value = Number(first.serverTimeMs) - Date.now()
      nowTick.value = Date.now()
    }
    recordStatuses()
  } catch (error) {
    list.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

const fetchPoints = async () => {
  try {
    const res = await getUserPoints()
    const data = res.data.data || {}
    const balance = Number(data.balancePoints ?? data.totalPoints ?? 0)
    myPoints.value = balance
    pointsDetail.value = {
      totalPoints: Number(data.totalPoints ?? 0),
      todayPoints: Number(data.todayPoints ?? 0),
      usedPoints: Number(data.usedPoints ?? 0),
      balancePoints: balance
    }
  } catch (error) {
    myPoints.value = 0
  }
}

const fetchPointRule = async () => {
  try {
    const res = await getPointRule()
    const data = res.data.data || {}
    pointRule.value = {
      everyPredictPoint: Number(data.everyPredictPoint ?? 0),
      dailyMaxPoint: Number(data.dailyMaxPoint ?? 0)
    }
  } catch (error) {
    // 保持默认值
  }
}

const openPointsDetail = () => {
  pointsDetailVisible.value = true
  fetchPoints()
  fetchPointRule()
}

// 用户积分列表弹窗（仅超级管理员）
const userPointsVisible = ref(false)
const userPointsKeyword = ref('')
const userPointsList = ref([])
const userPointsTotal = ref(0)
const userPointsPageNum = ref(1)
const userPointsPageSize = ref(10)
const userPointsLoading = ref(false)

const fetchUserPoints = async () => {
  userPointsLoading.value = true
  try {
    const res = await getUserPointsPage({
      keyword: userPointsKeyword.value,
      pageNum: userPointsPageNum.value,
      pageSize: userPointsPageSize.value
    })
    const data = res.data.data || {}
    userPointsList.value = data.records || []
    userPointsTotal.value = Number(data.total || 0)
  } catch (error) {
    userPointsList.value = []
    userPointsTotal.value = 0
  } finally {
    userPointsLoading.value = false
  }
}

const openUserPoints = () => {
  userPointsVisible.value = true
  userPointsKeyword.value = ''
  userPointsPageNum.value = 1
  fetchUserPoints()
}

const handleUserPointsSearch = () => {
  userPointsPageNum.value = 1
  fetchUserPoints()
}

const handleUserPointsPageChange = (val) => {
  userPointsPageNum.value = val
  fetchUserPoints()
}

const handleUserPointsSizeChange = (val) => {
  userPointsPageSize.value = val
  userPointsPageNum.value = 1
  fetchUserPoints()
}

// 积分明细列表弹窗：total-累计获得 today-今日获得 used-累计使用
const detailListVisible = ref(false)
const detailListTitle = ref('')
const detailListColumns = ref([])
const detailListData = ref([])
const detailListLoading = ref(false)

const openDetailList = async (type) => {
  detailListTitle.value = type === 'used' ? '累计使用明细' : type === 'today' ? '今日获得明细' : '累计获得明细'
  detailListColumns.value = type === 'used'
    ? [
        { prop: 'prizeName', label: '奖品名称', minWidth: 180, align: 'left' },
        { prop: 'points', label: '消耗积分', minWidth: 90, align: 'center' },
        { prop: 'time', label: '时间', minWidth: 170, align: 'center' }
      ]
    : [
        { prop: 'predictRegion', label: '预测地区', minWidth: 140, align: 'left' },
        { prop: 'points', label: '获得积分', minWidth: 90, align: 'center' },
        { prop: 'time', label: '时间', minWidth: 170, align: 'center' }
      ]
  detailListVisible.value = true
  detailListLoading.value = true
  detailListData.value = []
  try {
    let records = []
    if (type === 'used') {
      const res = await getMyOrders({ pageNum: 1, pageSize: 100 })
      records = res.data.data.records || []
    } else {
      const res = type === 'today' ? await getPointsLogToday() : await getPointsLog()
      records = res.data.data || []
    }
    detailListData.value = records.map((item) => ({
      ...item,
      time: formatDateTime(item.predictTime || item.createTime)
    }))
  } catch (error) {
    detailListData.value = []
  } finally {
    detailListLoading.value = false
  }
}

// 倒计时归零导致状态变化时，延迟拉取一次最新数据
const scheduleRefresh = () => {
  if (refreshTimer) return
  refreshTimer = setTimeout(() => {
    refreshTimer = null
    fetchList()
    fetchPoints()
    if (ordersVisible.value) fetchOrders()
  }, 800)
}

const tick = () => {
  nowTick.value = Date.now()
  let changed = false
  list.value.forEach((item) => {
    const status = statusOf(item)
    const prev = lastStatus.get(item.id)
    if (prev !== undefined && prev !== status) changed = true
    lastStatus.set(item.id, status)
  })
  if (changed) scheduleRefresh()
}

const handleSearch = () => {
  pageNum.value = 1
  fetchList()
}

const handleReset = () => {
  keyword.value = ''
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

// 详情
const detailVisible = ref(false)
const detail = ref(null)
const openDetail = async (item) => {
  try {
    const res = await getPrizeDetail(item.id)
    detail.value = res.data.data
    if (detail.value && detail.value.serverTimeMs) {
      serverOffset.value = Number(detail.value.serverTimeMs) - Date.now()
      nowTick.value = Date.now()
    }
    detailVisible.value = true
  } catch (error) {
    // 错误提示由请求拦截器统一处理
  }
}

// 兑换
const handleExchange = async (item) => {
  if (!canBuy(item)) {
    ElMessage.warning(actionText(item))
    return
  }
  try {
    await ElMessageBox.confirm(
      `确定使用 ${item.price} 积分兑换「${item.name}」吗？`,
      '兑换确认',
      { confirmButtonText: '确认兑换', cancelButtonText: '再想想', type: 'warning' }
    )
  } catch (error) {
    return
  }
  exchangingId.value = item.id
  try {
    const requestId = `${item.id}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    const res = await seckill({ prizeId: item.id, requestId })
    ElMessage.success(res.data.msg || '兑换成功')
    detailVisible.value = false
    await Promise.all([fetchList(), fetchPoints()])
    if (ordersVisible.value) fetchOrders()
  } catch (error) {
    // 错误提示由请求拦截器统一处理
  } finally {
    exchangingId.value = null
  }
}

// 我的兑换记录
const ordersVisible = ref(false)
const orders = ref([])
const ordersTotal = ref(0)
const ordersPageNum = ref(1)
const ordersPageSize = ref(5)
const ordersLoading = ref(false)

const fetchOrders = async () => {
  ordersLoading.value = true
  try {
    const res = await getMyOrders({
      pageNum: ordersPageNum.value,
      pageSize: ordersPageSize.value
    })
    const data = res.data.data || {}
    orders.value = data.records || []
    ordersTotal.value = Number(data.total || 0)
  } catch (error) {
    orders.value = []
    ordersTotal.value = 0
  } finally {
    ordersLoading.value = false
  }
}

const openOrders = () => {
  ordersVisible.value = true
  ordersPageNum.value = 1
  fetchOrders()
}

const handleOrdersPageChange = (val) => {
  ordersPageNum.value = val
  fetchOrders()
}

const handleCancelOrder = async (order) => {
  try {
    await ElMessageBox.confirm(
      `确定取消「${order.prizeName || '该奖品'}」的兑换订单吗？积分和库存将退还。`,
      '取消订单',
      { confirmButtonText: '确定取消', cancelButtonText: '再想想', type: 'warning' }
    )
  } catch (error) {
    return
  }
  try {
    const res = await cancelOrder({ orderId: order.id })
    ElMessage.success(res.data.msg || '取消成功')
    fetchOrders()
    fetchList()
    fetchPoints()
  } catch (error) {
    // 错误提示由请求拦截器统一处理
  }
}

const orderStatusText = (status) => {
  const value = Number(status)
  if (value === 0) return '已兑换'
  if (value === 1) return '已取消'
  if (value === 2) return '已发放'
  return '未知'
}

const orderStatusType = (status) => {
  const value = Number(status)
  if (value === 0) return 'success'
  if (value === 1) return 'info'
  return 'warning'
}

onMounted(() => {
  fetchPoints()
  fetchList()
  ticker = setInterval(tick, 1000)
})

onBeforeUnmount(() => {
  if (ticker) clearInterval(ticker)
  if (refreshTimer) clearTimeout(refreshTimer)
})
</script>

<template>
  <div class="exchange-page">
    <!-- 顶部积分横幅 -->
    <div class="points-banner">
      <div class="banner-left">
        <div class="banner-title">
          <el-icon><Present /></el-icon>
          <span>积分兑换奖品</span>
        </div>
        <div class="banner-sub">用积分换取心仪好物，先到先得</div>
      </div>
      <div class="banner-right">
        <div class="points-card" @click="openPointsDetail">
          <el-icon class="points-icon"><Coin /></el-icon>
          <div class="points-info">
            <span class="points-label">我的积分</span>
            <span class="points-value">{{ myPoints }}</span>
          </div>
        </div>
        <el-button class="banner-btn" round @click="openOrders">
          <el-icon><Tickets /></el-icon>
          我的兑换记录
        </el-button>
      </div>
    </div>

    <!-- 搜索栏 -->
    <div class="filter-bar">
      <el-input v-model="keyword" class="search-input" placeholder="搜索奖品名称" clearable @keyup.enter="handleSearch">
        <template #prefix>
          <el-icon><Search /></el-icon>
        </template>
      </el-input>
      <el-button @click="handleReset">重置</el-button>
      <el-button type="primary" @click="handleSearch">搜索</el-button>
      <el-button text :icon="Refresh" @click="fetchList">刷新</el-button>
    </div>

    <!-- 奖品网格 -->
    <div v-loading="loading" class="prize-grid-wrap">
      <div v-if="list.length" class="prize-grid">
        <div v-for="item in list" :key="item.id" class="prize-card">
          <div class="prize-cover">
            <img v-if="item.coverImg" :src="item.coverImg" :alt="item.name" />
            <div v-else class="cover-placeholder">
              <el-icon><Present /></el-icon>
            </div>
            <span class="status-tag" :class="statusClass(item)">{{ statusText(item) }}</span>
          </div>
          <div class="prize-body">
            <h3 class="prize-name" :title="item.name">{{ item.name }}</h3>
            <p class="prize-desc">{{ item.description || '暂无描述' }}</p>

            <div class="prize-meta">
              <span class="prize-price">{{ item.price }}<small>积分</small></span>
              <span class="prize-limit">每人限 {{ item.personLimit }} 件</span>
            </div>

            <div v-if="item.stock !== null && item.stock !== undefined" class="prize-stock">
              <el-progress :percentage="stockPercent(item)" :stroke-width="6" :show-text="false" />
              <span class="stock-text">剩余 {{ item.stock }} 件</span>
            </div>
            <div v-else class="prize-stock stock-pending">
              <span class="stock-text">开抢后公布库存</span>
            </div>

            <div class="prize-countdown" :class="{ 'countdown-active': statusOf(item) === 1 }">
              <template v-if="countdownText(item)">
                <el-icon><Clock /></el-icon>
                <span>{{ countdownText(item) }}</span>
              </template>
              <span v-else class="countdown-empty">{{ statusText(item) }}</span>
            </div>

            <div class="prize-actions">
              <el-button text @click="openDetail(item)">详情</el-button>
              <el-button type="primary" :disabled="!canBuy(item)" :loading="exchangingId === item.id"
                @click="handleExchange(item)">
                {{ actionText(item) }}
              </el-button>
            </div>
          </div>
        </div>
      </div>
      <el-empty v-else-if="isSoldOut" description="暂无可兑换的奖品" :image-size="120" />
    </div>

    <div v-if="total > 0" class="pagination-wrap">
      <el-pagination v-model:current-page="pageNum" v-model:page-size="pageSize" :page-sizes="[12, 24, 48]"
        :total="total" layout="total, sizes, prev, pager, next" @size-change="handleSizeChange"
        @current-change="handlePageChange" />
    </div>

    <!-- 奖品详情 -->
    <el-dialog v-model="detailVisible" title="奖品详情" width="560px" :close-on-click-modal="false">
      <div v-if="detail" class="detail-wrap">
        <div class="detail-cover">
          <img v-if="detail.coverImg" :src="detail.coverImg" :alt="detail.name" />
          <div v-else class="cover-placeholder">
            <el-icon><Present /></el-icon>
          </div>
        </div>
        <div class="detail-info">
          <div class="detail-title-row">
            <h3>{{ detail.name }}</h3>
            <el-tag :type="statusOf(detail) === 1 ? 'success' : statusOf(detail) === 0 ? 'warning' : 'info'">
              {{ statusText(detail) }}
            </el-tag>
          </div>
          <p class="detail-desc">{{ detail.description || '暂无描述' }}</p>
          <div class="detail-line"><span>兑换价格</span><strong>{{ detail.price }} 积分</strong></div>
          <div class="detail-line"><span>每人限购</span><strong>{{ detail.personLimit }} 件</strong></div>
          <div class="detail-line">
            <span>剩余库存</span>
            <strong>{{ detail.stock === null || detail.stock === undefined ? '开抢后公布' : detail.stock + ' 件' }}</strong>
          </div>
          <div class="detail-line">
            <span>开抢时间</span><strong>{{ formatDateTime(detail.publishTimeMs) }}</strong>
          </div>
          <div class="detail-line"><span>结束时间</span><strong>{{ formatDateTime(detail.endTimeMs) }}</strong></div>
          <div class="detail-line">
            <span>我的已兑</span>
            <strong>{{ detail.boughtCount || 0 }} 件</strong>
          </div>
          <div v-if="countdownText(detail)" class="detail-countdown">{{ countdownText(detail) }}</div>
        </div>
      </div>
      <template #footer>
        <el-button @click="detailVisible = false">关闭</el-button>
        <el-button type="primary" :disabled="!detail || !canBuy(detail)" :loading="detail && exchangingId === detail.id"
          @click="handleExchange(detail)">
          {{ detail ? actionText(detail) : '立即兑换' }}
        </el-button>
      </template>
    </el-dialog>

    <!-- 积分详情 -->
    <el-dialog v-model="pointsDetailVisible" width="440px" :close-on-click-modal="false">
      <template #header>
        <div class="points-dialog-header">
          <div class="points-dialog-header-left">
            <span>积分详情</span>
            <el-tooltip placement="top" effect="dark">
              <template #content>
                每次预测可获得 {{ pointRule.everyPredictPoint }} 积分，每日最多可获得 {{ pointRule.dailyMaxPoint }} 积分
              </template>
              <el-icon class="points-tip"><WarningFilled /></el-icon>
            </el-tooltip>
          </div>
          <el-button v-if="isSuperAdmin" type="primary" size="small" round @click="openUserPoints">查看用户积分
          </el-button>
        </div>
      </template>
      <div class="points-detail-grid">
        <div class="points-detail-item clickable" @click="openDetailList('total')">
          <span class="pd-label">累计获得</span>
          <span class="pd-value">{{ pointsDetail.totalPoints }}</span>
        </div>
        <div class="points-detail-item today clickable" @click="openDetailList('today')">
          <span class="pd-label">今日获得</span>
          <span class="pd-value">{{ pointsDetail.todayPoints }}</span>
        </div>
        <div class="points-detail-item used clickable" @click="openDetailList('used')">
          <span class="pd-label">累计使用</span>
          <span class="pd-value">{{ pointsDetail.usedPoints }}</span>
        </div>
        <div class="points-detail-item balance">
          <span class="pd-label">剩余</span>
          <span class="pd-value">{{ pointsDetail.balancePoints }}</span>
        </div>
      </div>
      <template #footer>
        <el-button type="primary" @click="pointsDetailVisible = false">我知道了</el-button>
      </template>
    </el-dialog>

    <!-- 用户积分列表 -->
    <el-dialog v-model="userPointsVisible" title="用户积分列表" width="760px" :close-on-click-modal="false">
      <div class="user-points-filter">
        <el-input v-model="userPointsKeyword" class="user-points-search" placeholder="搜索用户账号/昵称" clearable
          @keyup.enter="handleUserPointsSearch">
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
        <el-button type="primary" @click="handleUserPointsSearch">搜索</el-button>
      </div>
      <el-table v-loading="userPointsLoading" :data="userPointsList" max-height="420">
        <el-table-column prop="name" label="用户昵称" min-width="120" show-overflow-tooltip />
        <el-table-column prop="todayPoints" label="今日积分" min-width="90" align="center" />
        <el-table-column prop="totalPoints" label="累计积分" min-width="90" align="center" />
        <el-table-column prop="usedPoints" label="累计使用" min-width="90" align="center" />
        <el-table-column prop="balancePoints" label="积分余额" min-width="90" align="center" />
        <el-table-column prop="lastClaimTime" label="最后领取时间" min-width="120" align="center">
          <template #default="{ row }">{{ row.lastClaimTime || '-' }}</template>
        </el-table-column>
      </el-table>
      <div v-if="userPointsTotal > 0" class="user-points-pagination">
        <el-pagination v-model:current-page="userPointsPageNum" v-model:page-size="userPointsPageSize"
          :page-sizes="[10, 20, 50]" :total="userPointsTotal" layout="total, sizes, prev, pager, next"
          @size-change="handleUserPointsSizeChange" @current-change="handleUserPointsPageChange" />
      </div>
    </el-dialog>

    <!-- 积分明细列表 -->
    <el-dialog v-model="detailListVisible" :title="detailListTitle" width="560px" :close-on-click-modal="false">
      <el-table v-loading="detailListLoading" :data="detailListData" max-height="420">
        <el-table-column v-for="col in detailListColumns" :key="col.prop" :prop="col.prop" :label="col.label"
          :min-width="col.minWidth" :align="col.align" show-overflow-tooltip />
      </el-table>
    </el-dialog>

    <!-- 我的兑换记录 -->
    <el-drawer v-model="ordersVisible" title="我的兑换记录" size="480px">
      <div v-loading="ordersLoading" class="orders-wrap">
        <div v-if="orders.length" class="order-list">
          <div v-for="order in orders" :key="order.id" class="order-item">
            <div class="order-cover">
              <img v-if="order.coverImg" :src="order.coverImg" :alt="order.prizeName" />
              <div v-else class="cover-placeholder small">
                <el-icon><Present /></el-icon>
              </div>
            </div>
            <div class="order-info">
              <div class="order-name">{{ order.prizeName || '奖品已下架' }}</div>
              <div class="order-meta">
                <span>{{ order.points }} 积分</span>
                <span>{{ formatDateTime(order.createTime) }}</span>
              </div>
              <div class="order-no">订单号：{{ order.orderNo }}</div>
            </div>
            <div class="order-right">
              <el-tag :type="orderStatusType(order.status)" size="small">{{ orderStatusText(order.status) }}</el-tag>
              <el-button v-if="Number(order.status) === 0" type="danger" link size="small"
                @click="handleCancelOrder(order)">取消订单</el-button>
            </div>
          </div>
        </div>
        <el-empty v-else-if="!ordersLoading" description="还没有兑换记录" :image-size="100" />
      </div>
      <div v-if="ordersTotal > 0" class="orders-pagination">
        <el-pagination v-model:current-page="ordersPageNum" :page-size="ordersPageSize" :total="ordersTotal"
          layout="prev, pager, next" small @current-change="handleOrdersPageChange" />
      </div>
    </el-drawer>
  </div>
</template>

<style scoped>
.exchange-page {
  padding: 4px 8px 24px;
}

.points-banner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding: 22px 26px;
  margin-bottom: 16px;
  border-radius: 16px;
  color: #fff;
  background: linear-gradient(120deg, #4f94f7 0%, #2563eb 55%, #6d5efc 100%);
  box-shadow: 0 10px 24px rgba(37, 99, 235, 0.25);
}

.banner-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 22px;
  font-weight: 700;
  letter-spacing: 1px;
}

.banner-sub {
  margin-top: 6px;
  font-size: 13px;
  opacity: 0.85;
}

.banner-right {
  display: flex;
  align-items: center;
  gap: 14px;
}

.points-card {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 18px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.16);
  backdrop-filter: blur(6px);
  cursor: pointer;
  transition: background 0.2s ease;
}

.points-card:hover {
  background: rgba(255, 255, 255, 0.26);
}

.points-icon {
  font-size: 26px;
  color: #ffe08a;
}

.points-info {
  display: flex;
  flex-direction: column;
  line-height: 1.2;
}

.points-label {
  font-size: 12px;
  opacity: 0.85;
}

.points-value {
  font-size: 24px;
  font-weight: 700;
}

.banner-btn {
  color: #2563eb;
  font-weight: 600;
}

.points-dialog-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 16px;
  font-weight: 600;
  color: #1f2937;
}

.points-dialog-header-left {
  display: flex;
  align-items: center;
  gap: 6px;
}

.points-tip {
  font-size: 16px;
  color: #f59e0b;
  cursor: help;
}

.points-detail-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

.points-detail-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 16px;
  border-radius: 12px;
  background: #f4f7ff;
}

.points-detail-item.today {
  background: #f0fdf4;
}

.points-detail-item.used {
  background: #fff7ed;
}

.points-detail-item.balance {
  background: #f5f3ff;
}

.points-detail-item.clickable {
  cursor: pointer;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.points-detail-item.clickable:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 14px rgba(37, 99, 235, 0.12);
}

.pd-label {
  font-size: 13px;
  color: #8a94a6;
}

.pd-value {
  font-size: 24px;
  font-weight: 700;
  color: #2563eb;
}

.points-detail-item.today .pd-value {
  color: #16a34a;
}

.points-detail-item.used .pd-value {
  color: #ea580c;
}

.points-detail-item.balance .pd-value {
  color: #7c3aed;
}

.filter-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
}

.user-points-filter {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
}

.user-points-search {
  width: 260px;
}

.user-points-pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: 14px;
}

.search-input {
  width: 260px;
}

.prize-grid-wrap {
  min-height: 200px;
}

.prize-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 16px;
}

.prize-card {
  display: flex;
  flex-direction: column;
  background: #fff;
  border-radius: 14px;
  overflow: hidden;
  border: 1px solid #edf0f5;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.prize-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 12px 26px rgba(31, 41, 55, 0.1);
}

.prize-cover {
  position: relative;
  height: 168px;
  background: linear-gradient(135deg, #eef4ff 0%, #e4ecff 100%);
}

.prize-cover img {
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
  font-size: 46px;
  color: #a9bbdc;
}

.cover-placeholder.small {
  font-size: 22px;
  border-radius: 8px;
}

.status-tag {
  position: absolute;
  top: 10px;
  left: 10px;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  color: #fff;
  background: rgba(31, 41, 55, 0.65);
}

.status-0 {
  background: #f59e0b;
}

.status-1 {
  background: #16a34a;
}

.status-2 {
  background: #ef4444;
}

.status-3 {
  background: #94a3b8;
}

.prize-body {
  display: flex;
  flex-direction: column;
  flex: 1;
  padding: 14px 16px 16px;
}

.prize-name {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  color: #1f2937;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.prize-desc {
  margin: 6px 0 12px;
  font-size: 13px;
  color: #8a94a6;
  height: 36px;
  line-height: 18px;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.prize-meta {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: 10px;
}

.prize-price {
  font-size: 22px;
  font-weight: 700;
  color: #ef4444;
}

.prize-price small {
  margin-left: 3px;
  font-size: 12px;
  font-weight: 400;
  color: #8a94a6;
}

.prize-limit {
  font-size: 12px;
  color: #8a94a6;
}

.prize-stock {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
}

.prize-stock :deep(.el-progress) {
  flex: 1;
}

.stock-text {
  font-size: 12px;
  color: #8a94a6;
  white-space: nowrap;
}

.stock-pending .stock-text {
  color: #b0b8c6;
}

.prize-countdown {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 20px;
  margin-bottom: 12px;
  font-size: 13px;
  color: #64748b;
}

.prize-countdown.countdown-active {
  color: #2563eb;
  font-weight: 600;
}

.countdown-empty {
  color: #b0b8c6;
}

.prize-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: auto;
}

.pagination-wrap {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}

.detail-wrap {
  display: flex;
  gap: 18px;
}

.detail-cover {
  width: 200px;
  height: 200px;
  flex-shrink: 0;
  border-radius: 12px;
  overflow: hidden;
  background: linear-gradient(135deg, #eef4ff 0%, #e4ecff 100%);
}

.detail-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.detail-info {
  flex: 1;
  min-width: 0;
}

.detail-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.detail-title-row h3 {
  margin: 0;
  font-size: 18px;
  color: #1f2937;
}

.detail-desc {
  margin: 8px 0 14px;
  font-size: 13px;
  color: #8a94a6;
  line-height: 20px;
}

.detail-line {
  display: flex;
  justify-content: space-between;
  padding: 5px 0;
  font-size: 13px;
  color: #64748b;
}

.detail-line strong {
  color: #1f2937;
}

.detail-countdown {
  margin-top: 10px;
  padding: 8px 12px;
  border-radius: 8px;
  background: #eef4ff;
  color: #2563eb;
  font-size: 13px;
  font-weight: 600;
}

.orders-wrap {
  min-height: 200px;
}

.order-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.order-item {
  display: flex;
  gap: 12px;
  padding: 12px;
  border: 1px solid #edf0f5;
  border-radius: 12px;
}

.order-cover {
  width: 64px;
  height: 64px;
  flex-shrink: 0;
  border-radius: 8px;
  overflow: hidden;
  background: #eef4ff;
}

.order-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.order-info {
  flex: 1;
  min-width: 0;
}

.order-name {
  font-size: 14px;
  font-weight: 600;
  color: #1f2937;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.order-meta {
  display: flex;
  gap: 12px;
  margin: 5px 0;
  font-size: 12px;
  color: #8a94a6;
}

.order-no {
  font-size: 11px;
  color: #b0b8c6;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.order-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
}

.orders-pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}

@media (max-width: 768px) {
  .points-banner {
    flex-direction: column;
    align-items: flex-start;
  }

  .banner-right {
    width: 100%;
    justify-content: space-between;
  }

  .search-input {
    width: 100%;
  }

  .filter-bar {
    flex-wrap: wrap;
  }

  .detail-wrap {
    flex-direction: column;
  }

  .detail-cover {
    width: 100%;
    height: 180px;
  }
}
</style>
