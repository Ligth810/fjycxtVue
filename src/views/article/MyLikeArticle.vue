<script setup>
import { ref, onMounted } from 'vue'
import { Star, StarFilled, ChatDotRound } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { useRouter } from 'vue-router'
import {
  getLikeArticlePageList,
  upvoteArticle,
  cancelUpvoteArticle,
  collectArticle,
  cancelCollectArticle
} from '@/api/user/articleLike.js'

const router = useRouter()

// 查询条件
const searchForm = ref({
  keyword: ''
})

// 分页
const pagination = ref({
  pageNum: 1,
  pageSize: 10,
  total: 0
})

const likeList = ref([])
const loading = ref(false)

// 点赞/收藏操作中的文章 id，防止重复点击
const upvoteLoadingId = ref(null)
const collectLoadingId = ref(null)

// 获取个人喜欢的文章列表
const fetchLikeList = async () => {
  loading.value = true
  try {
    const res = await getLikeArticlePageList({
      keyword: searchForm.value.keyword,
      pageNum: pagination.value.pageNum,
      pageSize: pagination.value.pageSize
    })
    likeList.value = res.data.data.records || []
    pagination.value.total = res.data.data.total || 0
  } catch (error) {
    likeList.value = []
    pagination.value.total = 0
  } finally {
    loading.value = false
  }
}

// 搜索
const handleSearch = () => {
  pagination.value.pageNum = 1
  fetchLikeList()
}

// 重置
const handleReset = () => {
  searchForm.value.keyword = ''
  pagination.value.pageNum = 1
  fetchLikeList()
}

// 点赞 / 取消点赞
const handleToggleUpvote = async (row) => {
  if (upvoteLoadingId.value === row.id) return
  upvoteLoadingId.value = row.id
  try {
    if (Number(row.isUpvote) === 1) {
      const res = await cancelUpvoteArticle(row.id)
      row.isUpvote = 0
      row.upvoteCount = Math.max(0, Number(row.upvoteCount || 0) - 1)
      ElMessage.success(res.data.msg)
    } else {
      const res = await upvoteArticle(row.id)
      row.isUpvote = 1
      row.upvoteCount = Number(row.upvoteCount || 0) + 1
      ElMessage.success(res.data.msg)
    }
    handleRemoveIfUnliked(row)
  } catch (error) {
    // 请求失败保持原状态
  } finally {
    upvoteLoadingId.value = null
  }
}

// 收藏 / 取消收藏
const handleToggleCollect = async (row) => {
  if (collectLoadingId.value === row.id) return
  collectLoadingId.value = row.id
  try {
    if (Number(row.isCollect) === 1) {
      const res = await cancelCollectArticle(row.id)
      row.isCollect = 0
      row.collectCount = Math.max(0, Number(row.collectCount || 0) - 1)
      ElMessage.success(res.data.msg)
    } else {
      const res = await collectArticle(row.id)
      row.isCollect = 1
      row.collectCount = Number(row.collectCount || 0) + 1
      ElMessage.success(res.data.msg)
    }
    handleRemoveIfUnliked(row)
  } catch (error) {
    // 请求失败保持原状态
  } finally {
    collectLoadingId.value = null
  }
}

// 既未点赞也未收藏时，从“我的喜欢”列表中移除
const handleRemoveIfUnliked = (row) => {
  if (Number(row.isUpvote) === 1 || Number(row.isCollect) === 1) return
  likeList.value = likeList.value.filter(item => item.id !== row.id)
  pagination.value.total = Math.max(0, pagination.value.total - 1)
  ElMessage.info('已从我的喜欢中移除')
  // 当前页被清空时，回退或重新拉取数据，避免出现空页
  if (likeList.value.length === 0 && pagination.value.total > 0) {
    if (pagination.value.pageNum > 1) {
      pagination.value.pageNum -= 1
    }
    fetchLikeList()
  }
}

// 分页大小改变
const handleSizeChange = (val) => {
  pagination.value.pageSize = val
  pagination.value.pageNum = 1
  fetchLikeList()
}

// 当前页改变
const handleCurrentChange = (val) => {
  pagination.value.pageNum = val
  fetchLikeList()
}

// 跳转文章详情页（与用户交流的文章详情一致），携带来源标记用于详情页返回
const handleViewDetail = (id) => {
  router.push({
    path: `/communication/article/${id}`,
    query: { from: 'myLikeArticle' }
  })
}

// 格式化日期
const formatDate = (dateStr) => {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  if (Number.isNaN(date.getTime())) return dateStr
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hour = String(date.getHours()).padStart(2, '0')
  const minute = String(date.getMinutes()).padStart(2, '0')
  const second = String(date.getSeconds()).padStart(2, '0')
  return `${year}-${month}-${day} ${hour}:${minute}:${second}`
}

onMounted(() => {
  fetchLikeList()
})
</script>

<template>
  <el-card>
    <template #header>
      <div class="card-header">
        <el-icon class="header-icon"><Star /></el-icon>
        <span>我的喜欢</span>
      </div>
    </template>

    <el-form :model="searchForm" inline class="filter-form">
      <el-form-item label="关键字">
        <el-input v-model="searchForm.keyword" placeholder="请输入标题、内容或作者" style="width: 260px;" clearable
          @keyup.enter="handleSearch"></el-input>
      </el-form-item>

      <el-form-item>
        <el-button type="primary" @click="handleSearch">搜索</el-button>
        <el-button @click="handleReset">重置</el-button>
      </el-form-item>
    </el-form>

    <el-table :data="likeList" border style="width: 100%; margin-top: 20px;" v-loading="loading"
      empty-text="暂无喜欢的文章">
      <el-table-column prop="title" label="标题" min-width="300">
        <template #default="scope">
          <a href="javascript:void(0)" class="article-link" @click="handleViewDetail(scope.row.id)">
            {{ scope.row.title }}
          </a>
        </template>
      </el-table-column>
      <el-table-column prop="name" label="作者" width="150">
        <template #default="scope">
          {{ scope.row.name || '未知' }}
        </template>
      </el-table-column>
      <el-table-column prop="uploadTime" label="发布时间" width="200">
        <template #default="scope">
          {{ formatDate(scope.row.uploadTime) }}
        </template>
      </el-table-column>
      <el-table-column label="点赞数" width="110" align="center">
        <template #default="scope">
          <span class="stat-action heart" :class="{
            active: Number(scope.row.isUpvote) === 1,
            loading: upvoteLoadingId === scope.row.id
          }" title="点击点赞/取消点赞" @click="handleToggleUpvote(scope.row)">
            <svg class="stat-svg" viewBox="0 0 24 24"
              :fill="Number(scope.row.isUpvote) === 1 ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="2"
              stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path
                d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
            {{ scope.row.upvoteCount || 0 }}
          </span>
        </template>
      </el-table-column>
      <el-table-column label="收藏数" width="110" align="center">
        <template #default="scope">
          <span class="stat-action collect" :class="{
            active: Number(scope.row.isCollect) === 1,
            loading: collectLoadingId === scope.row.id
          }" title="点击收藏/取消收藏" @click="handleToggleCollect(scope.row)">
            <el-icon class="stat-icon">
              <StarFilled v-if="Number(scope.row.isCollect) === 1" />
              <Star v-else />
            </el-icon>
            {{ scope.row.collectCount || 0 }}
          </span>
        </template>
      </el-table-column>
      <el-table-column label="评论数" width="110" align="center">
        <template #default="scope">
          <span class="stat-item" title="评论数">
            <el-icon class="stat-icon"><ChatDotRound /></el-icon>
            {{ scope.row.commentCount || 0 }}
          </span>
        </template>
      </el-table-column>
    </el-table>

    <div class="pagination-bar">
      <el-pagination @size-change="handleSizeChange" @current-change="handleCurrentChange"
        :current-page="pagination.pageNum" :page-sizes="[10, 20, 50, 100]" :page-size="pagination.pageSize"
        layout="total, sizes, prev, pager, next, jumper" :total="pagination.total">
      </el-pagination>
    </div>
  </el-card>
</template>

<style scoped>
.card-header {
  font-size: 18px;
  font-weight: bold;
}

.filter-form {
  margin-bottom: 20px;
  background-color: #fff;
  border-radius: 4px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.05);
}

.filter-form .el-form-item {
  margin-right: 20px;
  margin-bottom: 0;
}

.filter-form .el-button {
  margin-right: 5px;
}

.article-link {
  color: #409eff;
  text-decoration: none;
  cursor: pointer;
  transition: color 0.3s;
}

.article-link:hover {
  color: #66b1ff;
  text-decoration: underline;
}

/* 点赞/收藏/评论统计 */
.stat-item,
.stat-action {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: #909399;
}

.stat-action {
  cursor: pointer;
  user-select: none;
  padding: 4px 8px;
  border-radius: 6px;
  transition: color 0.3s, background-color 0.3s, opacity 0.2s;
}

.stat-action:hover {
  background-color: #f5f7fa;
}

.stat-action.heart:hover,
.stat-action.heart.active {
  color: #f56c6c;
}

.stat-action.collect:hover,
.stat-action.collect.active {
  color: #e6a23c;
}

.stat-action.loading {
  opacity: 0.6;
  pointer-events: none;
}

.stat-svg {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
}

.stat-icon {
  font-size: 14px;
}

.pagination-bar {
  margin-top: 20px;
  padding: 20px;
  background-color: #fff;
  border-radius: 4px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.05);
  text-align: right;
}

/* 表格样式优化 */
:deep(.el-table) {
  border-radius: 4px;
  overflow: hidden;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.05);
}

:deep(.el-table th) {
  background-color: #f5f7fa;
  color: #606266;
  font-weight: 600;
}
</style>
