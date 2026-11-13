<script setup>
import { ref, onMounted, nextTick, computed, watch } from 'vue';
import { Document, Clock, Close, Delete } from '@element-plus/icons-vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { getArticleUserPageList, deleteArticle, deleteArticleByIds, uploadArticle, cancelUploadArticle, getArticleById, addArticle, updateArticle } from '@/api/user/article.js';
import { getMySearchList, deleteSearch, deleteSearchByIds } from '@/api/user/search.js';
import { uploadFile } from '@/api/user/upload.js';

// 所有表单
const searchForm = ref({
  title: '',
  state: 'all'
});

// 搜索记录
const searchHistory = ref([]);
const historyVisible = ref(false);
// 当前页面对应的菜单标识
const menu = 'article';

// 根据当前输入框内容过滤搜索记录
const filteredHistory = computed(() => {
  const keyword = searchForm.value.title.trim().toLowerCase();
  if (!keyword) return searchHistory.value;
  return searchHistory.value.filter(item => item.keyword.toLowerCase().includes(keyword));
});

// 获取搜索记录
const fetchSearchHistory = async () => {
  try {
    const res = await getMySearchList(menu);
    searchHistory.value = res.data.data || [];
  } catch (error) {
    searchHistory.value = [];
  }
};

// 点击搜索记录，填充关键字并搜索
const handleHistoryClick = (item) => {
  searchForm.value.title = item.keyword;
  historyVisible.value = false;
  pagination.value.pageNum = 1;
  fetchArticleList();
};

// 删除单条搜索记录
const handleDeleteHistory = async (item) => {
  const res = await deleteSearch(item.id);
  ElMessage.success(res.data.msg);
  fetchSearchHistory();
};

// 清空全部搜索记录
const handleClearHistory = async () => {
  await ElMessageBox.confirm('确定要清空全部搜索记录吗？', '清空确认', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  });
  const res = await deleteSearchByIds(menu);
  ElMessage.success(res.data.msg);
  searchHistory.value = [];
};

// 弹层打开时刷新搜索记录
watch(historyVisible, (val) => {
  if (val) {
    fetchSearchHistory();
  }
});

// 分页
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

// 获取文章列表
const fetchArticleList = async () => {
  loading.value = true;
  try {
    // 构建请求参数
    const params = {
      title: searchForm.value.title,
      pageNum: pagination.value.pageNum,
      pageSize: pagination.value.pageSize
    };
    // 只有当 state 不是 'all' 且不为空时才传递 state 参数
    if (searchForm.value.state && searchForm.value.state !== 'all') {
      params.state = searchForm.value.state;
    }
    const response = await getArticleUserPageList(params);
    articleList.value = response.data.data.records || [];
    pagination.value.total = response.data.data.total || 0;
  } catch (error) {
    articleList.value = [];
  } finally {
    loading.value = false;
  }
};

// 初始化文章列表
onMounted(() => {
  fetchArticleList();
  fetchSearchHistory();
});

// 搜索所有文章
const handleSearch = () => {
  pagination.value.pageNum = 1;
  fetchArticleList();
  // 有关键字时搜索后刷新搜索记录（后端在搜索时记录关键字）
  if (searchForm.value.title.trim()) {
    fetchSearchHistory();
  }
};

// 重置搜索条件
const handleReset = () => {
  searchForm.value.title = '';
  searchForm.value.state = 'all';
  pagination.value.pageNum = 1;
  fetchArticleList();
};

// 新增/编辑文章对话框
const addDialogVisible = ref(false);
const addArticleForm = ref({
  id: '',
  title: '',
  content: '',
  coverImg: ''
});
const isEdit = ref(false);
const handleAdd = () => {
  isEdit.value = false;
  // 先清空表单再打开对话框
  addArticleForm.value = { id: '', title: '', content: '', coverImg: '' };
  // 使用 nextTick 确保表单清空后再打开对话框，避免 QuillEditor 显示旧内容
  nextTick(() => {
    addDialogVisible.value = true;
  });
};

// 关闭对话框
const handleDialogClosed = () => {
  isEdit.value = false;
  // 清空表单数据
  addArticleForm.value = {
    id: '',
    title: '',
    content: '',
    coverImg: ''
  };
};

// 上传封面
const handleFileUpload = async (file) => {
  const formData = new FormData();
  formData.append('file', file);
  const response = await uploadFile(formData);
  addArticleForm.value.coverImg = response.data.msg;
  ElMessage.success('封面上传成功');
};

// 提交新增/编辑文章
const submitAddArticle = async () => {
  if (!addArticleForm.value.title.trim()) {
    ElMessage.warning('请输入文章标题');
    return;
  }
  if (!addArticleForm.value.content.trim()) {
    ElMessage.warning('请输入文章内容');
    return;
  }
  if (isEdit.value) {
    const res = await updateArticle(addArticleForm.value);
    ElMessage.success(res.data.msg);
  } else {
    const res = await addArticle(addArticleForm.value);
    ElMessage.success(res.data.msg);
  }
  addDialogVisible.value = false;
  fetchArticleList();
};

// 编辑文章
const handleEdit = async (row) => {
  if (row.state === '已发布') {
    ElMessage.warning('该文章已发布，无法进行修改');
    return;
  }
  const res = await getArticleById(row.id);
  let data = null;
  data = res.data.data;
  if (data) {
    addArticleForm.value = {
      id: row.id,
      title: data.title,
      content: data.content,
      coverImg: data.coverImg
    };
    isEdit.value = true;
    addDialogVisible.value = true;
  }
};

// 查看文章详情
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

// 格式化日期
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

// 删除文章
const handleDelete = async (row) => {
  // 添加确认对话框
  await ElMessageBox.confirm(`确定要删除文章《${row.title}》吗？`, '删除确认', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  });
  const res = await deleteArticle(row.id);
  ElMessage.success(res.data.msg);
  // 如果当前页只有一条数据且不是第一页，则跳转到上一页
  if (articleList.value.length === 1 && pagination.value.pageNum > 1) {
    pagination.value.pageNum--;
  }
  fetchArticleList();
};

// 批量删除文章
const handleBatchDelete = async () => {
  if (selectedIds.value.length === 0) {
    ElMessage.warning('请先选择要删除的文章');
    return;
  }
  await ElMessageBox.confirm(`确定要删除选中的 ${selectedIds.value.length} 篇文章吗？`, '批量删除确认', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  });
  const res = await deleteArticleByIds(selectedIds.value);
  ElMessage.success(res.data.msg);
  // 如果当前页数据全部被删除且不是第一页，则跳转到上一页
  if (articleList.value.length === selectedIds.value.length && pagination.value.pageNum > 1) {
    pagination.value.pageNum--;
  }
  fetchArticleList();
};

// 发布文章
const handlePublish = async (row) => {
  const action = row.state === '草稿' ? '发布' : '取消发布';
  // 添加确认对话框
  await ElMessageBox.confirm(`确定要${action}文章《${row.title}》吗？`, `${action}确认`, {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'info'
  });
  if (row.state === '草稿') {
    const res = await uploadArticle(row.id);
    ElMessage.success(res.data.msg);
  } else {
    const res = await cancelUploadArticle(row.id);
    ElMessage.success(res.data.msg);
  }
  fetchArticleList();
};

// 分页大小改变
const handleSizeChange = (val) => {
  pagination.value.pageSize = val;
  pagination.value.pageNum = 1;
  fetchArticleList();
};

// 当前页改变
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
        <span>文章管理</span>
      </div>
    </template>

    <el-form :model="searchForm" inline class="filter-form">
      <el-form-item label="标题">
        <el-popover v-model:visible="historyVisible" placement="bottom-start" :width="200" trigger="click"
          popper-class="search-history-popper">
          <template #reference>
            <el-input v-model="searchForm.title" placeholder="请输入标题" style="width: 200px;" clearable
              @keyup.enter="handleSearch"></el-input>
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

      <el-form-item label="状态">
        <el-select v-model="searchForm.state" placeholder="请选择状态" style="width: 150px;" clearable>
          <el-option label="全部" value="all"></el-option>
          <el-option label="草稿" value="草稿"></el-option>
          <el-option label="已发布" value="已发布"></el-option>
        </el-select>
      </el-form-item>

      <el-form-item>
        <el-button type="primary" @click="handleSearch">搜索</el-button>
        <el-button @click="handleReset">重置</el-button>
        <el-button type="success" @click="handleAdd">新增</el-button>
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
      <el-table-column label="是否发布" width="180">
        <template #default="scope">
          <el-button size="small" :type="scope.row.state === '草稿' ? 'success' : 'warning'"
            @click="handlePublish(scope.row)">
            {{ scope.row.state === '草稿' ? '发布' : '取消发布' }}
          </el-button>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="200">
        <template #default="scope">
          <el-button size="small" type="primary" @click="handleEdit(scope.row)">编辑</el-button>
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
  <!-- 文章详情对话框 -->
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

  <!-- 新增/编辑文章对话框 -->
  <el-dialog v-model="addDialogVisible" :title="isEdit ? '编辑文章' : '新增文章'" width="800px" :close-on-click-modal="false"
    @closed="handleDialogClosed">
    <el-form :model="addArticleForm" label-width="80px">
      <el-form-item label="标题">
        <el-input v-model="addArticleForm.title" placeholder="请输入文章标题" clearable></el-input>
      </el-form-item>
      <el-form-item label="封面">
        <div class="avatar-uploader">
          <el-upload :show-file-list="false" :before-upload="handleFileUpload" accept="image/*">
            <img v-if="addArticleForm.coverImg" :src="addArticleForm.coverImg" class="avatar" />
            <el-icon v-else class="avatar-uploader-icon">+</el-icon>
          </el-upload>
        </div>
      </el-form-item>
      <el-form-item label="内容">
        <el-input v-model="addArticleForm.content" type="textarea" :rows="10" placeholder="请输入文章内容"
          style="width: 100%;"></el-input>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="addDialogVisible = false">取消</el-button>
      <el-button type="primary" @click="submitAddArticle">提交</el-button>
    </template>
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

/* 按钮间距优化 */
:deep(.el-button + .el-button) {
  margin-left: 8px;
}

/* 标签样式优化 */
:deep(.el-tag) {
  border-radius: 12px;
  padding: 0 12px;
  height: 28px;
  line-height: 26px;
}

/* 封面上传样式 */
.avatar-uploader {
  :deep() {

    /* 图片预览样式 */
    .avatar {
      width: 178px;
      height: 178px;
      display: block;
    }

    /* 上传区域样式 */
    .el-upload {
      border: 1px dashed var(--el-border-color);
      border-radius: 6px;
      cursor: pointer;
      position: relative;
      overflow: hidden;
      transition: var(--el-transition-duration-fast);
    }

    /* 鼠标悬停效果 */
    .el-upload:hover {
      border-color: var(--el-color-primary);
    }

    /* 加号图标样式 */
    .el-icon.avatar-uploader-icon {
      font-size: 28px;
      color: #8c939d;
      width: 178px;
      height: 178px;
      text-align: center;
    }
  }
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
