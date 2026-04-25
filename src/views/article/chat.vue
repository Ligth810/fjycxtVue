<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getArticleTotalPageList, getArticleAndComment } from '@/api/user/article.js'
import { addComment, deleteComment } from '@/api/user/comment.js'
import { useUserInfoStore } from '@/stores/userinfo.js'

const userInfo = useUserInfoStore()

const dataList = ref([])
const loading = ref(false)
const total = ref(0)
const pageNum = ref(1)
const pageSize = ref(10)
const detailDialogVisible = ref(false)
const articleDetail = ref({
  title: '',
  content: '',
  coverImg: '',
  name: '',
  uploadTime: '',
  userId: ''
})
const commentList = ref([])
const newComment = ref('')
const currentArticleId = ref('')

const searchForm = ref({
  keyword: ''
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
  } catch (error) {
    ElMessage.error('获取文章列表失败')
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pageNum.value = 1
  fetchDataList()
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

const isOwnComment = (commentUserId, articleUserId) => {
  return userInfo.info.id === commentUserId || userInfo.info.id === articleUserId
}

const handleViewDetail = async (id) => {
  currentArticleId.value = id
  const res = await getArticleAndComment(id)
  let data = null
  data = res.data.data
  if (data) {
    articleDetail.value = {
      title: data.article.title,
      content: data.article.content,
      coverImg: data.article.coverImg,
      name: data.article.name,
      uploadTime: data.article.uploadTime,
      userId: data.article.userId
    }
    commentList.value = data.commentList || []
    detailDialogVisible.value = true
    newComment.value = ''
  }
}

const handleAddComment = async () => {
  if (!newComment.value.trim()) {
    ElMessage.warning('请输入评论内容')
    return
  }
  try {
    await addComment({
      content: newComment.value,
      articleId: currentArticleId.value
    })
    ElMessage.success('评论成功')
    // 刷新评论列表
    await handleViewDetail(currentArticleId.value)
  } catch (error) {
    ElMessage.error('评论失败')
  }
}

const handleDeleteComment = async (id) => {
  try {
    await ElMessageBox.confirm(
      '您确定要删除这条评论吗？',
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    await deleteComment(id)
    ElMessage.success('删除成功')
    // 刷新评论列表
    await handleViewDetail(currentArticleId.value)
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败')
    }
  }
}

onMounted(() => {
  fetchDataList()
})
</script>

<template>
  <el-card>
    <template #header>
      <div class="card-header">
        <span>用户交流</span>
      </div>
    </template>

    <el-form :model="searchForm" inline>
      <el-form-item label="关键字">
        <el-input v-model="searchForm.keyword" placeholder="请输入关键字" clearable style="width: 300px"/>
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
          作者: {{ getAuthorName(item.name) }}
        </div>
      </div>
    </div>

    <el-pagination v-model:current-page="pageNum" v-model:page-size="pageSize" :page-sizes="[5, 10, 20, 50]"
      :total="total" layout="total, sizes, prev, pager, next, jumper" @size-change="handleSizeChange"
      @current-change="handlePageChange" style="margin-top: 20px; justify-content: flex-end;" v-loading="loading" />
  </el-card>

  <el-dialog v-model="detailDialogVisible" title="文章详情" width="700px">
    <div class="article-detail">
      <div v-if="articleDetail.coverImg" class="article-cover">
        <img :src="articleDetail.coverImg" alt="封面" />
      </div>
      <h2 class="detail-title">{{ articleDetail.title }}</h2>
      <div class="detail-meta">
        <span class="detail-author">作者: {{ getAuthorName(articleDetail.name) }}</span>
        <span class="detail-time">{{ formatDate(articleDetail.uploadTime) }}</span>
      </div>
      <div class="detail-content">
        <pre>{{ articleDetail.content }}</pre>
      </div>
      
      <el-divider content-position="left">评论</el-divider>
      
      <div class="comment-list">
        <div v-for="comment in commentList" :key="comment.id" class="comment-item">
        <div class="comment-header">
          <span class="comment-author">{{ getAuthorName(comment.name) }}</span>
          <span class="comment-time">{{ formatDate(comment.uploadTime) }}</span>
          <el-button v-if="isOwnComment(comment.userId, articleDetail.userId)" type="danger" size="small" @click="handleDeleteComment(comment.id)">删除</el-button>
        </div>
        <div class="comment-content">{{ comment.content }}</div>
      </div>
      <div v-if="commentList.length === 0" class="no-comment">暂无评论</div>
    </div>
      
      <div class="comment-input-area">
        <el-input v-model="newComment" type="textarea" :rows="3" placeholder="请输入评论内容..." />
        <el-button type="primary" @click="handleAddComment" style="margin-top: 10px;">发送</el-button>
      </div>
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
  font-size: 12px;
  color: #909399;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid #ebeef5;
}

.article-detail {
  padding: 10px 0;
}

.article-cover {
  margin-bottom: 20px;
  text-align: center;
}

.article-cover img {
  max-width: 100%;
  max-height: 300px;
  border-radius: 8px;
}

.detail-title {
  font-size: 22px;
  font-weight: bold;
  color: #303133;
  margin-bottom: 15px;
  line-height: 1.4;
}

.detail-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 15px;
  border-bottom: 1px solid #ebeef5;
  margin-bottom: 20px;
}

.detail-author {
  font-size: 14px;
  color: #606266;
}

.detail-time {
  font-size: 14px;
  color: #909399;
}

.detail-content {
  font-size: 15px;
  line-height: 1.8;
  color: #303133;
}

.detail-content pre {
  white-space: pre-wrap;
  word-wrap: break-word;
  margin: 0;
  font-family: inherit;
}

.comment-list {
  margin-top: 10px;
}

.comment-item {
  padding: 15px;
  border-bottom: 1px solid #ebeef5;
}

.comment-item:last-child {
  border-bottom: none;
}

.comment-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.comment-author {
  font-size: 14px;
  font-weight: bold;
  color: #409eff;
}

.comment-time {
  font-size: 12px;
  color: #909399;
}

.comment-content {
  font-size: 14px;
  color: #606266;
  line-height: 1.6;
}

.no-comment {
  text-align: center;
  color: #909399;
  padding: 20px;
}

.comment-input-area {
  margin-top: 20px;
  padding-top: 20px;
  border-top: 1px solid #ebeef5;
}
</style>
