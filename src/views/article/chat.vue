<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getArticleTotalPageList, getArticleAndComment } from '@/api/user/article.js'
import { addComment, deleteComment } from '@/api/user/comment.js'
import { getUserInfoByUsername } from '@/api/user/user.js'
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
  userId: '',
  username: ''
})
const commentList = ref([])
const newComment = ref('')
const currentArticleId = ref('')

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
      userId: data.article.userId,
      username: data.article.username
    }
    commentList.value = data.commentList || []
    detailDialogVisible.value = true
    newComment.value = ''
  }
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
  if (sex === 2) return '未知'
}

const handleAddComment = async () => {
  if (!newComment.value.trim()) {
    ElMessage.warning('请输入评论内容')
    return
  }
  await addComment({
    content: newComment.value,
    articleId: currentArticleId.value
  })
  ElMessage.success('评论成功')
  // 刷新评论列表
  await handleViewDetail(currentArticleId.value)
}

const handleDeleteComment = async (id) => {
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
        <el-input v-model="searchForm.keyword" placeholder="请输入关键字" clearable style="width: 300px" />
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
          作者: <a href="javascript:void(0)" class="author-link" @click.stop="handleShowUserInfo(item.username)">{{ getAuthorName(item.name) }}</a>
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
        <span class="detail-author">作者: <a href="javascript:void(0)" class="author-link" @click.stop="handleShowUserInfo(articleDetail.username)">{{ getAuthorName(articleDetail.name) }}</a></span>
        <span class="detail-time">{{ formatDate(articleDetail.uploadTime) }}</span>
      </div>
      <div class="detail-content">
        <pre>{{ articleDetail.content }}</pre>
      </div>

      <el-divider content-position="left">评论</el-divider>

      <div class="comment-list">
        <div v-for="comment in commentList" :key="comment.id" class="comment-item">
          <div class="comment-header">
            <span class="comment-author"><a href="javascript:void(0)" class="author-link" @click.stop="handleShowUserInfo(comment.username)">{{ getAuthorName(comment.name) }}</a></span>
            <span class="comment-time">{{ formatDate(comment.uploadTime) }}</span>
            <el-button v-if="isOwnComment(comment.userId, articleDetail.userId)" type="danger" size="small"
              @click="handleDeleteComment(comment.id)">删除</el-button>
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
</style>
