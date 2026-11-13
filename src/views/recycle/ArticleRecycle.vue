<script setup>
import { ref, onMounted } from 'vue';
import { Document } from '@element-plus/icons-vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { getRecycleArticleUserPageList, recoverArticle, recoverArticleByIds, cdDeleteArticle, cdDeleteArticleByIds, getArticleById } from '@/api/user/article.js';

const searchForm = ref({
  title: ''
});

const pagination = ref({
  pageNum: 1,
  pageSize: 10,
  total: 0
});

const articleList = ref([]);
const selectedIds = ref([]);
const loading = ref(false);

// 多选变化
const handleSelectionChange = (selection) => {
  selectedIds.value = selection.map(item => item.id);
};
const detailDialogVisible = ref(false);
const articleDetail = ref({
  title: '',
  content: '',
  coverImg: '',
  name: '',
  uploadTime: ''
});

const fetchArticleList = async () => {
  loading.value = true;
  try {
    const params = {
      title: searchForm.value.title,
      pageNum: pagination.value.pageNum,
      pageSize: pagination.value.pageSize
    };
    const response = await getRecycleArticleUserPageList(params);
    articleList.value = response.data.data.records || [];
    pagination.value.total = response.data.data.total || 0;
  } catch (error) {
    articleList.value = [];
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  fetchArticleList();
});

const handleSearch = () => {
  pagination.value.pageNum = 1;
  fetchArticleList();
};

const handleReset = () => {
  searchForm.value.title = '';
  pagination.value.pageNum = 1;
  fetchArticleList();
};

const handleRecover = async (row) => {
  await ElMessageBox.confirm(`确定要恢复文章《${row.title}》吗？`, '恢复确认', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  });
  const res = await recoverArticle(row.id);
  ElMessage.success(res.data.msg || '恢复成功');
  fetchArticleList();
};

// 批量恢复文章
const handleBatchRecover = async () => {
  if (selectedIds.value.length === 0) {
    ElMessage.warning('请先选择要恢复的文章');
    return;
  }
  await ElMessageBox.confirm(`确定要恢复选中的 ${selectedIds.value.length} 篇文章吗？`, '批量恢复确认', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  });
  const res = await recoverArticleByIds(selectedIds.value);
  ElMessage.success(res.data.msg);
  // 如果当前页数据全部被恢复且不是第一页，则跳转到上一页
  if (articleList.value.length === selectedIds.value.length && pagination.value.pageNum > 1) {
    pagination.value.pageNum--;
  }
  fetchArticleList();
};

// 批量彻底删除文章
const handleBatchDelete = async () => {
  if (selectedIds.value.length === 0) {
    ElMessage.warning('请先选择要删除的文章');
    return;
  }
  await ElMessageBox.confirm(`确定要彻底删除选中的 ${selectedIds.value.length} 篇文章吗？删除后无法恢复！`, '批量删除确认', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'danger'
  });
  const res = await cdDeleteArticleByIds(selectedIds.value);
  ElMessage.success(res.data.msg);
  // 如果当前页数据全部被删除且不是第一页，则跳转到上一页
  if (articleList.value.length === selectedIds.value.length && pagination.value.pageNum > 1) {
    pagination.value.pageNum--;
  }
  fetchArticleList();
};

const handleDelete = async (row) => {
  await ElMessageBox.confirm(`确定要彻底删除文章《${row.title}》吗？删除后无法恢复！`, '删除确认', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'danger'
  });
  const res = await cdDeleteArticle(row.id);
  ElMessage.success(res.data.msg);
  if (articleList.value.length === 1 && pagination.value.pageNum > 1) {
    pagination.value.pageNum--;
  }
  fetchArticleList();
};

const handleViewDetail = async (id) => {
  const res = await getArticleById(id);
  let data = null;
  data = res.data.data;
  if (data) {
    articleDetail.value = {
      title: data.title,
      content: data.content,
      coverImg: data.coverImg,
      name: data.name,
      uploadTime: data.uploadTime
    };
    detailDialogVisible.value = true;
  }
};

const formatDate = (dateStr) => {
  if (!dateStr) return '-';
  const date = new Date(dateStr);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hour = String(date.getHours()).padStart(2, '0');
  const minute = String(date.getMinutes()).padStart(2, '0');
  const second = String(date.getSeconds()).padStart(2, '0');
  return `${year}-${month}-${day} ${hour}:${minute}:${second}`;
};

const handleSizeChange = (val) => {
  pagination.value.pageSize = val;
  pagination.value.pageNum = 1;
  fetchArticleList();
};

const handleCurrentChange = (val) => {
  pagination.value.pageNum = val;
  fetchArticleList();
};
</script>

<template>
  <el-card>
    <template #header>
      <div class="card-header">
        <el-icon class="header-icon"><Document /></el-icon>
        <span>文章回收</span>
      </div>
    </template>

    <el-form :model="searchForm" inline class="filter-form">
      <el-form-item label="标题">
        <el-input v-model="searchForm.title" placeholder="请输入标题" style="width: 200px;" clearable></el-input>
      </el-form-item>

      <el-form-item>
        <el-button type="primary" @click="handleSearch">搜索</el-button>
        <el-button @click="handleReset">重置</el-button>
        <el-button type="success" :disabled="selectedIds.length === 0" @click="handleBatchRecover">批量恢复</el-button>
        <el-button type="danger" :disabled="selectedIds.length === 0" @click="handleBatchDelete">批量删除</el-button>
      </el-form-item>
    </el-form>

    <el-table :data="articleList" border style="width: 100%; margin-top: 20px;" v-loading="loading"
      @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" />
      <el-table-column prop="title" label="标题" min-width="300">
        <template #default="scope">
          <a @click="handleViewDetail(scope.row.id)" style="color: #409eff; cursor: pointer;">
            {{ scope.row.title }}
          </a>
        </template>
      </el-table-column>
      <el-table-column prop="state" label="状态" width="120">
        <template #default="scope">
          <el-tag :type="scope.row.state === '已发布' ? 'success' : 'warning'">
            {{ scope.row.state }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="uploadTime" label="发布时间" width="200"></el-table-column>
      <el-table-column prop="updateTime" label="更新时间" width="200"></el-table-column>
      <el-table-column label="操作" width="200">
        <template #default="scope">
          <el-button size="small" type="primary" @click="handleRecover(scope.row)">恢复</el-button>
          <el-button size="small" type="danger" @click="handleDelete(scope.row)">删除</el-button>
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

  <el-dialog v-model="detailDialogVisible" title="文章详情" width="700px" :close-on-click-modal="false">
    <div class="article-detail">
      <div v-if="articleDetail.coverImg" class="article-cover">
        <img :src="articleDetail.coverImg" alt="封面" />
      </div>
      <h2 class="detail-title">{{ articleDetail.title }}</h2>
      <div class="detail-meta">
        <span class="detail-author">作者: {{ articleDetail.name || '未知' }}</span>
        <span class="detail-time">{{ formatDate(articleDetail.uploadTime) }}</span>
      </div>
      <div class="detail-content">{{ articleDetail.content }}</div>
    </div>
  </el-dialog>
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

.pagination-bar {
  margin-top: 20px;
  padding: 20px;
  background-color: #fff;
  border-radius: 4px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.05);
  text-align: right;
}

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

:deep(.el-button + .el-button) {
  margin-left: 8px;
}

:deep(.el-tag) {
  border-radius: 12px;
  padding: 0 12px;
  height: 28px;
  line-height: 26px;
}
</style>
