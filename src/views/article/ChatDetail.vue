<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ArrowLeft } from '@element-plus/icons-vue'
import { getArticleAndComment } from '@/api/user/article.js'
import { addComment, deleteComment } from '@/api/user/comment.js'
import { getUserInfoByUsername } from '@/api/user/user.js'
import { useUserInfoStore } from '@/stores/userinfo.js'

const route = useRoute()
const router = useRouter()
const userInfo = useUserInfoStore()

const loading = ref(false)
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

const getAuthorName = (name) => {
  return name || '未知'
}

const isOwnComment = (commentUserId, articleUserId) => {
  return userInfo.info.id === commentUserId || userInfo.info.id === articleUserId
}

const fetchDetail = async (id) => {
  loading.value = true
  try {
    currentArticleId.value = id
    const res = await getArticleAndComment(id)
    const data = res.data.data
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
      newComment.value = ''
    }
  } finally {
    loading.value = false
  }
}

// 返回交流页面
const handleBack = () => {
  router.push('/communication')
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
  await fetchDetail(currentArticleId.value)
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
  await fetchDetail(currentArticleId.value)
}

onMounted(() => {
  const id = route.params.id
  if (id) {
    fetchDetail(id)
  } else {
    ElMessage.error('缺少文章ID')
    handleBack()
  }
})
</script>

<template>
  <el-card v-loading="loading">
    <template #header>
      <div class="card-header">
        <el-button type="primary" :icon="ArrowLeft" @click="handleBack" plain>
          返回
        </el-button>
        <span class="header-title">文章详情</span>
      </div>
    </template>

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
  display: flex;
  align-items: center;
  gap: 20px;
  font-size: 18px;
  font-weight: bold;
}

.header-title {
  font-size: 18px;
  font-weight: bold;
}

.article-detail {
  padding: 10px 20px;
}

.article-cover {
  margin-bottom: 20px;
  text-align: center;
}

.article-cover img {
  max-width: 100%;
  max-height: 400px;
  border-radius: 8px;
}

.detail-title {
  font-size: 26px;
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
  font-size: 16px;
  line-height: 2;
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
  gap: 10px;
}

.comment-author {
  font-size: 14px;
  font-weight: bold;
  color: #409eff;
}

.comment-time {
  font-size: 12px;
  color: #909399;
  flex: 1;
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
