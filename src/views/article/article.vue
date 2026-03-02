<template>
  <div class="article-management">
    <el-form :model="searchForm" inline class="filter-form">
      <el-form-item label="标题">
        <el-input v-model="searchForm.title" placeholder="请输入标题" style="width: 200px;" clearable></el-input>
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
      </el-form-item>
    </el-form>
    
    <el-table :data="articleList" border style="width: 100%; margin-top: 20px;" v-loading="loading">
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
          <el-button 
            size="small" 
            :type="scope.row.state === '草稿' ? 'success' : 'warning'"
            @click="handlePublish(scope.row)"
          >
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
      <el-pagination
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
        :current-page="pagination.pageNum"
        :page-sizes="[10, 20, 50, 100]"
        :page-size="pagination.pageSize"
        layout="total, sizes, prev, pager, next, jumper"
        :total="pagination.total"
      >
      </el-pagination>
    </div>
  </div>
  <!-- 文章详情对话框 -->
  <el-dialog
    v-model="detailDialogVisible"
    title="文章详情"
    width="700px"
    :close-on-click-modal="false"
  >
    <div class="article-detail">
      <div v-if="articleDetail.coverImg" class="article-cover">
        <img :src="articleDetail.coverImg" alt="封面" />
      </div>
      <h2 class="detail-title">{{ articleDetail.title }}</h2>
      <div class="detail-meta">
        <span class="detail-author">作者: {{ articleDetail.name || '未知' }}</span>
        <span class="detail-time">{{ formatDate(articleDetail.uploadTime) }}</span>
      </div>
      <div class="detail-content" v-html="articleDetail.content"></div>
    </div>
  </el-dialog>

  <!-- 新增/编辑文章对话框 -->
  <el-dialog
    v-model="addDialogVisible"
    :title="isEdit ? '编辑文章' : '新增文章'"
    width="800px"
    :close-on-click-modal="false"
    @closed="handleDialogClosed"
  >
    <el-form :model="addArticleForm" label-width="80px">
      <el-form-item label="标题">
        <el-input v-model="addArticleForm.title" placeholder="请输入文章标题" clearable></el-input>
      </el-form-item>
      <el-form-item label="封面">
        <div class="avatar-uploader">
          <el-upload
            :show-file-list="false"
            :before-upload="handleFileUpload"
            accept="image/*"
          >
            <img v-if="addArticleForm.coverImg" :src="addArticleForm.coverImg" class="avatar" />
            <el-icon v-else class="avatar-uploader-icon">+</el-icon>
          </el-upload>
        </div>
      </el-form-item>
      <el-form-item label="内容">
        <div style="width: 100%;">
          <QuillEditor 
            v-model:content="addArticleForm.content" 
            theme="snow" 
            placeholder="请输入文章内容"
            contentType="html"
            style="height: 150px;"
          />
        </div>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="addDialogVisible = false">取消</el-button>
      <el-button type="primary" @click="submitAddArticle">提交</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, onMounted, nextTick } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { getArticleUserPageList, deleteArticle, uploadArticle, cancelUploadArticle, getArticleById, addArticle, updateArticle } from '@/api/user/article.js';
import { uploadFile } from '@/api/user/upload.js';
import { QuillEditor } from '@vueup/vue-quill';
import '@vueup/vue-quill/dist/vue-quill.snow.css';

// Search form
const searchForm = ref({
  title: '',
  state: 'all'
});

// Pagination
const pagination = ref({
  pageNum: 1,
  pageSize: 10,
  total: 0
});

// Article list
const articleList = ref([]);
const loading = ref(false);

// Article detail
const detailDialogVisible = ref(false);
const articleDetail = ref({
  title: '',
  content: '',
  coverImg: '',
  name: '',
  uploadTime: ''
});

// Fetch article list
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
    articleList.value = response.data.records || [];
    pagination.value.total = response.data.total || 0;
  } catch (error) {
    console.error('获取文章列表失败:', error);
    ElMessage.error('获取文章列表失败');
    articleList.value = [];
  } finally {
    loading.value = false;
  }
};

// Initialize
onMounted(() => {
  fetchArticleList();
});

// Handle search
const handleSearch = () => {
  pagination.value.pageNum = 1;
  fetchArticleList();
};

// Handle reset
const handleReset = () => {
  searchForm.value.title = '';
  searchForm.value.state = 'all';
  pagination.value.pageNum = 1;
  fetchArticleList();
};

// Add/edit article dialog
const addDialogVisible = ref(false);
const addArticleForm = ref({
  id: '',
  title: '',
  content: '',
  coverImg: ''
});
const isEdit = ref(false);

// Handle add
const handleAdd = () => {
  isEdit.value = false;
  // 先清空表单再打开对话框
  addArticleForm.value = { id: '', title: '', content: '', coverImg: '' };
  // 使用 nextTick 确保表单清空后再打开对话框，避免 QuillEditor 显示旧内容
  nextTick(() => {
    addDialogVisible.value = true;
  });
};

// Handle dialog closed
const handleDialogClosed = () => {
  isEdit.value = false;
  // 清空表单数据
  addArticleForm.value = {
    id: '',
    title: '',
    content: '<p></p>',
    coverImg: ''
  };
};

// Handle file upload
const handleFileUpload = async (file) => {
  try {
    const formData = new FormData();
    formData.append('file', file);
    const response = await uploadFile(formData);
    addArticleForm.value.coverImg = response.data.data;
    ElMessage.success('封面上传成功');
  } catch (error) {
    console.error('封面上传失败:', error);
    ElMessage.error('封面上传失败');
  }
};

// Submit add/edit article
const submitAddArticle = async () => {
  if (!addArticleForm.value.title.trim()) {
    ElMessage.warning('请输入文章标题');
    return;
  }
  if (!addArticleForm.value.content.trim()) {
    ElMessage.warning('请输入文章内容');
    return;
  }
  try {
    if (isEdit.value) {
      console.log('修改文章参数:', addArticleForm.value);
      await updateArticle(addArticleForm.value);
      ElMessage.success('文章修改成功');
    } else {
      await addArticle(addArticleForm.value);
      ElMessage.success('文章新增成功');
    }
    addDialogVisible.value = false;
    fetchArticleList();
  } catch (error) {
    console.error('操作失败:', error);
    ElMessage.error(isEdit.value ? '文章修改失败' : '文章新增失败');
  }
};

// Handle edit
const handleEdit = async (row) => {
  try {
    const res = await getArticleById(row.id);
    let data = null;
    if (res.data && res.data.title) {
      data = res.data;
    } else if (res.title) {
      data = res;
    }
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
  } catch (error) {
    console.error('获取文章详情失败:', error);
    ElMessage.error('获取文章详情失败');
  }
};

// Handle view detail
const handleViewDetail = async (id) => {
  try {
    const res = await getArticleById(id);
    let data = null;
    if (res.data && res.data.title) {
      data = res.data;
    } else if (res.title) {
      data = res;
    }
    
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
  } catch (error) {
    console.error('获取文章详情失败:', error);
    ElMessage.error('获取文章详情失败');
  }
};

// Format date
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

// Handle delete
const handleDelete = async (row) => {
  try {
    // 添加确认对话框
    await ElMessageBox.confirm(`确定要删除文章《${row.title}》吗？`, '删除确认', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    });
    
    await deleteArticle(row.id);
    ElMessage.success('删除成功');
    // 如果当前页只有一条数据且不是第一页，则跳转到上一页
    if (articleList.value.length === 1 && pagination.value.pageNum > 1) {
      pagination.value.pageNum--;
    }
    fetchArticleList();
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除失败:', error);
      ElMessage.error('删除失败');
    }
  }
};

// Handle publish
const handlePublish = async (row) => {
  try {
    const action = row.state === '草稿' ? '发布' : '取消发布';
    
    // 添加确认对话框
    await ElMessageBox.confirm(`确定要${action}文章《${row.title}》吗？`, `${action}确认`, {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'info'
    });
    
    if (row.state === '草稿') {
      await uploadArticle(row.id);
      ElMessage.success('发布成功');
    } else {
      await cancelUploadArticle(row.id);
      ElMessage.success('取消发布成功');
    }
    fetchArticleList();
  } catch (error) {
    if (error !== 'cancel') {
      console.error('操作失败:', error);
      ElMessage.error('操作失败');
    }
  }
};

// Handle page size change
const handleSizeChange = (val) => {
  pagination.value.pageSize = val;
  pagination.value.pageNum = 1; // 切换每页条数时重置到第一页
  fetchArticleList();
};

// Handle current page change
const handleCurrentChange = (val) => {
  pagination.value.pageNum = val;
  fetchArticleList();
};
</script>

<style scoped>
.article-management {
  padding: 20px;
  background-color: #f5f7fa;
  min-height: calc(100vh - 60px);
}

.filter-form {
  margin-bottom: 20px;
  padding: 20px;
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
</style>
