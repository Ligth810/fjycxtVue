<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ArrowLeft, Star, StarFilled, ChatDotRound } from '@element-plus/icons-vue'
import { getArticleAndComment } from '@/api/user/article.js'
import { upvoteArticle, cancelUpvoteArticle, collectArticle, cancelCollectArticle } from '@/api/user/articleLike.js'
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
  username: '',
  upvoteCount: 0,
  collectCount: 0,
  commentCount: 0
})
// 当前用户对文章的点赞/收藏状态：0 未操作，1 已操作
const likeStatus = ref({
  isUpvote: 0,
  isCollect: 0
})
const isUpvoted = computed(() => Number(likeStatus.value.isUpvote) === 1)
const isCollected = computed(() => Number(likeStatus.value.isCollect) === 1)
// 点赞/收藏操作进行中标记，防止重复点击
const upvoteLoading = ref(false)
const collectLoading = ref(false)

// 点赞 / 取消点赞
const handleToggleUpvote = async () => {
  if (upvoteLoading.value) return
  upvoteLoading.value = true
  try {
    if (isUpvoted.value) {
      const res = await cancelUpvoteArticle(currentArticleId.value)
      likeStatus.value.isUpvote = 0
      articleDetail.value.upvoteCount = Math.max(0, articleDetail.value.upvoteCount - 1)
      ElMessage.success(res.data.msg)
    } else {
      const res = await upvoteArticle(currentArticleId.value)
      likeStatus.value.isUpvote = 1
      articleDetail.value.upvoteCount += 1
      ElMessage.success(res.data.msg)
    }
  } catch (error) {
    // 请求失败保持原状态
  } finally {
    upvoteLoading.value = false
  }
}

// 收藏 / 取消收藏
const handleToggleCollect = async () => {
  if (collectLoading.value) return
  collectLoading.value = true
  try {
    if (isCollected.value) {
      const res = await cancelCollectArticle(currentArticleId.value)
      likeStatus.value.isCollect = 0
      articleDetail.value.collectCount = Math.max(0, articleDetail.value.collectCount - 1)
      ElMessage.success(res.data.msg)
    } else {
      const res = await collectArticle(currentArticleId.value)
      likeStatus.value.isCollect = 1
      articleDetail.value.collectCount += 1
      ElMessage.success(res.data.msg)
    }
  } catch (error) {
    // 请求失败保持原状态
  } finally {
    collectLoading.value = false
  }
}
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
        username: data.article.username,
        upvoteCount: data.article.upvoteCount || 0,
        collectCount: data.article.collectCount || 0,
        commentCount: data.article.commentCount || 0
      }
      likeStatus.value = data.articleLikeToXQVo || {
        isUpvote: 0,
        isCollect: 0
      }
      commentList.value = data.commentList || []
      newComment.value = ''
    }
  } finally {
    loading.value = false
  }
}

// 返回上一页面：从“我的喜欢”进入时返回我的喜欢，否则返回用户交流
const handleBack = () => {
  if (route.query.from === 'myLikeArticle') {
    router.push('/myLikeArticle')
  } else {
    router.push('/communication')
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
  if (sex === 2) return '保密'
}

const handleAddComment = async () => {
  if (!newComment.value.trim()) {
    ElMessage.warning('请输入评论内容')
    return
  }
  const res = await addComment({
    content: newComment.value,
    articleId: currentArticleId.value
  })
  ElMessage.success(res.data.msg)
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
  const res = await deleteComment(id)
  ElMessage.success(res.data.msg)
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
        <div class="detail-meta-right">
          <span class="detail-time">{{ formatDate(articleDetail.uploadTime) }}</span>
          <span class="detail-stats">
            <span class="stat-item heart clickable" :class="{ active: isUpvoted }" title="点赞数"
              :style="{ opacity: upvoteLoading ? 0.6 : 1 }" @click="handleToggleUpvote">
              <svg class="stat-svg" viewBox="0 0 24 24" :fill="isUpvoted ? 'currentColor' : 'none'" stroke="currentColor"
                stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path
                  d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>{{ articleDetail.upvoteCount }}
            </span>
            <span class="stat-item collect clickable" :class="{ active: isCollected }" title="收藏数"
              :style="{ opacity: collectLoading ? 0.6 : 1 }" @click="handleToggleCollect">
              <el-icon>
                <StarFilled v-if="isCollected" />
                <Star v-else />
              </el-icon>{{ articleDetail.collectCount }}
            </span>
            <span class="stat-item" title="评论数">
              <el-icon><ChatDotRound /></el-icon>{{ articleDetail.commentCount }}
            </span>
          </span>
        </div>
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

.detail-meta-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
}

.detail-stats {
  display: flex;
  align-items: center;
  gap: 16px;
  font-size: 12px;
  color: #909399;
}

.stat-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: #909399;
  transition: color 0.3s, opacity 0.2s;
}

/* 点赞/收藏可点击 */
.stat-item.clickable {
  cursor: pointer;
  user-select: none;
}

.stat-item.clickable:hover {
  color: #409eff;
}

.stat-item.heart.clickable:hover {
  color: #f56c6c;
}

.stat-item.collect.clickable:hover {
  color: #e6a23c;
}

.stat-item .el-icon {
  font-size: 14px;
}

.stat-svg {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
}

/* 已点赞：心形填充并变红 */
.stat-item.heart.active {
  color: #f56c6c;
}

/* 已收藏：星形填充并变琥珀色 */
.stat-item.collect.active {
  color: #e6a23c;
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
