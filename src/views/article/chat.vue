<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { ChatLineRound, ChatDotRound, Star, Clock, Close, Delete } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useRouter } from 'vue-router'
import { getArticleTotalPageList } from '@/api/user/article.js'
import { getUserInfoByUsername } from '@/api/user/user.js'
import { getMySearchList, deleteSearch, deleteSearchByIds } from '@/api/user/search.js'
import { useUserInfoStore } from '@/stores/userinfo.js'
const router = useRouter()
const userInfo = useUserInfoStore()
const dataList = ref([])
const loading = ref(false)
const total = ref(0)
const pageNum = ref(1)
const pageSize = ref(10)

// 用户信息弹窗
const userDialogVisible = ref(false)
const userInfoDetail = ref({
  name: '',
  sex: null,
  phone: '',
  address: '',
  email: '',
  userPic: '',
  birthday: '',
  presentation: ''
})

const searchForm = ref({
  keyword: ''
})

// 搜索记录
const searchHistory = ref([])
const historyVisible = ref(false)
// 当前页面对应的菜单标识
const menu = 'chat'

// 根据当前输入框内容过滤搜索记录
const filteredHistory = computed(() => {
  const keyword = searchForm.value.keyword.trim().toLowerCase()
  if (!keyword) return searchHistory.value
  return searchHistory.value.filter(item => item.keyword.toLowerCase().includes(keyword))
})

// 获取搜索记录
const fetchSearchHistory = async () => {
  try {
    const res = await getMySearchList(menu)
    searchHistory.value = res.data.data || []
  } catch (error) {
    searchHistory.value = []
  }
}

// 点击搜索记录，填充关键字并搜索
const handleHistoryClick = (item) => {
  searchForm.value.keyword = item.keyword
  historyVisible.value = false
  pageNum.value = 1
  fetchDataList()
}

// 删除单条搜索记录
const handleDeleteHistory = async (item) => {
  const res = await deleteSearch(item.id)
  ElMessage.success(res.data.msg)
  fetchSearchHistory()
}

// 清空全部搜索记录
const handleClearHistory = async () => {
  await ElMessageBox.confirm('确定要清空全部搜索记录吗？', '清空确认', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  })
  const res = await deleteSearchByIds(menu)
  ElMessage.success(res.data.msg)
  searchHistory.value = []
}

// 弹层打开时刷新搜索记录
watch(historyVisible, (val) => {
  if (val) {
    fetchSearchHistory()
  }
})

const fetchDataList = async () => {
  loading.value = true
  try {
    const res = await getArticleTotalPageList({
      keyword: searchForm.value.keyword,
      pageNum: pageNum.value,
      pageSize: pageSize.value
    })
    dataList.value = res.data.data.records
    total.value = res.data.data.total || 0
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pageNum.value = 1
  fetchDataList()
  // 有关键字时搜索后刷新搜索记录（后端在搜索时记录关键字）
  if (searchForm.value.keyword.trim()) {
    fetchSearchHistory()
  }
}

const handleReset = () => {
  searchForm.value.keyword = ''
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

const formatDate = (dateStr) => {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hour = String(date.getHours()).padStart(2, '0')
  const minute = String(date.getMinutes()).padStart(2, '0')
  const second = String(date.getSeconds()).padStart(2, '0')
  return `${year}-${month}-${day} ${hour}:${minute}:${second}`
}

const isOwnArticle = (username, name) => {
  return username === userInfo.info.username || name === userInfo.info.username
}

const getAuthorName = (name) => {
  return name || '未知'
}

// 跳转文章详情页
const handleViewDetail = (id) => {
  router.push(`/communication/article/${id}`)
}

// 点击作者名字，展示用户信息
const handleShowUserInfo = async (username) => {
    const res = await getUserInfoByUsername(username)
      userInfoDetail.value = res.data.data
      userDialogVisible.value = true
}

// 性别格式化
const formatSex = (sex) => {
  if (sex === 0) return '女'
  if (sex === 1) return '男'
  if (sex === 2) return '保密'
}

onMounted(() => {
  fetchDataList()
  fetchSearchHistory()
})
</script>

<template>
  <el-card>
    <template #header>
      <div class="card-header">
        <el-icon class="header-icon"><ChatLineRound /></el-icon>
        <span>用户交流</span>
      </div>
    </template>

    <el-form :model="searchForm" inline>
      <el-form-item label="关键字">
        <el-popover v-model:visible="historyVisible" placement="bottom-start" :width="300" trigger="click"
          popper-class="search-history-popper">
          <template #reference>
            <el-input v-model="searchForm.keyword" placeholder="请输入关键字" clearable style="width: 300px"
              @keyup.enter="handleSearch" />
          </template>
          <div class="history-panel">
            <div class="history-panel-header">
              <span class="history-panel-title">搜索记录</span>
              <el-button v-if="searchHistory.length" link type="danger" size="small" @click="handleClearHistory">
                <el-icon><Delete /></el-icon>清空
              </el-button>
            </div>
            <div v-if="filteredHistory.length" class="history-panel-list">
              <div v-for="item in filteredHistory" :key="item.id" class="history-item"
                @click="handleHistoryClick(item)">
                <el-icon class="history-item-icon"><Clock /></el-icon>
                <span class="history-item-keyword" :title="item.keyword">{{ item.keyword }}</span>
                <el-icon class="history-item-close" title="删除" @click.stop="handleDeleteHistory(item)">
                  <Close />
                </el-icon>
              </div>
            </div>
            <el-empty v-else description="暂无搜索记录" :image-size="48" />
          </div>
        </el-popover>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="handleSearch">搜索</el-button>
        <el-button @click="handleReset">重置</el-button>
      </el-form-item>
    </el-form>

    <div class="article-list">
      <div v-for="item in dataList" :key="item.id" class="article-item"
        :class="{ 'own-article': isOwnArticle(item.username, item.name) }">
        <div class="article-time">{{ formatDate(item.uploadTime) }}</div>
        <div class="article-title">
          <a href="javascript:void(0)" @click="handleViewDetail(item.id)">{{ item.title }}</a>
        </div>
        <div class="article-content">{{ item.content }}</div>
        <div class="article-author">
          <span class="author-info">
            作者: <a href="javascript:void(0)" class="author-link" @click.stop="handleShowUserInfo(item.username)">{{ getAuthorName(item.name) }}</a>
          </span>
          <span class="article-stats">
            <span class="stat-item" title="点赞数">
              <svg class="heart-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path
                  d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>{{ item.upvoteCount || 0 }}
            </span>
            <span class="stat-item" title="收藏数">
              <el-icon><Star /></el-icon>{{ item.collectCount || 0 }}
            </span>
            <span class="stat-item" title="评论数">
              <el-icon><ChatDotRound /></el-icon>{{ item.commentCount || 0 }}
            </span>
          </span>
        </div>
      </div>
    </div>

    <el-pagination v-model:current-page="pageNum" v-model:page-size="pageSize" :page-sizes="[5, 10, 20, 50]"
      :total="total" layout="total, sizes, prev, pager, next, jumper" @size-change="handleSizeChange"
      @current-change="handlePageChange" style="margin-top: 20px; justify-content: flex-end;" v-loading="loading" />
  </el-card>

  <!-- 用户信息弹窗 -->
  <el-dialog v-model="userDialogVisible" title="用户信息" width="500px">
    <div class="user-info-container">
      <div class="user-avatar-section">
        <el-avatar :size="100" :src="userInfoDetail.userPic">
          {{ userInfoDetail.name ? userInfoDetail.name.charAt(0) : 'U' }}
        </el-avatar>
        <div class="user-name" style="margin-top: 15px; font-size: 18px; font-weight: bold;">
          {{ userInfoDetail.name || '未知用户' }}
        </div>
      </div>
      <el-descriptions :column="1" border style="margin-top: 20px;">
        <el-descriptions-item label="昵称">
          {{ userInfoDetail.name || '-' }}
        </el-descriptions-item>
        <el-descriptions-item label="性别">
          {{ formatSex(userInfoDetail.sex) }}
        </el-descriptions-item>
        <el-descriptions-item label="手机号">
          {{ userInfoDetail.phone || '-' }}
        </el-descriptions-item>
        <el-descriptions-item label="邮箱">
          {{ userInfoDetail.email || '-' }}
        </el-descriptions-item>
        <el-descriptions-item label="生日">
          {{ userInfoDetail.birthday || '-' }}
        </el-descriptions-item>
        <el-descriptions-item label="地址">
          {{ userInfoDetail.address || '-' }}
        </el-descriptions-item>
        <el-descriptions-item label="个人介绍">
          {{ userInfoDetail.presentation || '-' }}
        </el-descriptions-item>
      </el-descriptions>
    </div>
  </el-dialog>
</template>

<style scoped>
.card-header {
  font-size: 18px;
  font-weight: bold;
}

.article-list {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.article-item {
  padding: 20px;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  background-color: #fff;
  transition: all 0.3s;
}

.article-item:hover {
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
}

.article-item.own-article {
  background-color: #f0f9eb;
  border-color: #c2e7b0;
}

.article-time {
  font-size: 12px;
  color: #909399;
  margin-bottom: 8px;
}

.article-title {
  font-size: 16px;
  font-weight: bold;
  color: #303133;
  margin-bottom: 10px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.article-title a {
  color: #409eff;
  text-decoration: none;
  transition: color 0.3s;
}

.article-title a:hover {
  color: #66b1ff;
  text-decoration: underline;
}

.article-content {
  font-size: 14px;
  color: #606266;
  line-height: 1.6;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.article-author {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  color: #909399;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid #ebeef5;
}

.article-stats {
  display: flex;
  align-items: center;
  gap: 16px;
}

.stat-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: #909399;
  transition: color 0.3s;
}

.stat-item .el-icon {
  font-size: 14px;
}

.heart-icon {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
}

/* 点赞心形图标悬停变红 */
.stat-item:has(.heart-icon):hover {
  color: #f56c6c;
}

.stat-item:hover {
  color: #409eff;
}

.author-link {
  color: #409eff;
  text-decoration: none;
  cursor: pointer;
  transition: color 0.3s;
}

.author-link:hover {
  color: #66b1ff;
  text-decoration: underline;
}

.user-info-container {
  text-align: center;
  padding: 10px 0;
}

.user-avatar-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-bottom: 20px;
}

/* 搜索记录弹层 */
.history-panel {
  margin: -4px 0;
}

.history-panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 4px 8px;
  border-bottom: 1px solid #ebeef5;
}

.history-panel-title {
  font-size: 13px;
  font-weight: bold;
  color: #606266;
}

.history-panel-list {
  max-height: 260px;
  overflow-y: auto;
  padding-top: 4px;
}

.history-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 8px;
  border-radius: 6px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.history-item:hover {
  background-color: #f5f7fa;
}

.history-item-icon {
  flex-shrink: 0;
  font-size: 14px;
  color: #909399;
}

.history-item-keyword {
  flex: 1;
  font-size: 14px;
  color: #303133;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.history-item-close {
  flex-shrink: 0;
  font-size: 14px;
  color: #c0c4cc;
  opacity: 0;
  transition: all 0.2s;
}

.history-item:hover .history-item-close {
  opacity: 1;
}

.history-item-close:hover {
  color: #f56c6c;
}
</style>
