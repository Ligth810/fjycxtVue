<script setup>
import { ref } from 'vue';
import { Edit } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { useUserInfoStore } from '@/stores/userinfo';
import { getUserInfoService, updateUserInfoService } from '@/api/user/user';

// 使用userInfo Pinia
const userInfo = useUserInfoStore();

const userFormData = ref(userInfo.info)
// 将userFormData.gender转为字符串
if(userFormData.value.gender){
    userFormData.value.gender = userFormData.value.gender.toString();
}
// 更新用户信息
const updateUserInfo = async () => {
    const result = await updateUserInfoService(userFormData.value)
    // 刷新用户信息
    const userInfoResult = await getUserInfoService();
    userInfo.setUserInfo(userInfoResult.data)
    ElMessage({
        message: result.msg ? result.msg : '更新成功',
        type: 'success'
    })
}
</script>
<template>
    <el-card>
        <h1 class="h1_title">基本信息</h1>
        <hr>
        <el-form :model="userFormData" label-width="100" class="userInfoForm">
            <el-form-item label="用户名">
                <el-input v-model="userFormData.username" disabled></el-input>
            </el-form-item>
            <el-form-item label="姓名">
                <el-input v-model="userFormData.name" clearable></el-input>
            </el-form-item>
            <el-form-item label="性别">
                <el-select v-model="userFormData.gender" placeholder="请选择性别">
                    <el-option label="暂不选择" value=null></el-option>
                    <el-option label="男" value="1"></el-option>
                    <el-option label="女" value="2"></el-option>
                </el-select>
            </el-form-item>
            <el-form-item label="年龄">
                <el-input v-model="userFormData.age" clearable></el-input>
            </el-form-item>
            <el-form-item label="电话">
                <el-input v-model="userFormData.phone" clearable></el-input>
            </el-form-item>
            <el-form-item label="邮箱">
                <el-input v-model="userFormData.email" clearable></el-input>
            </el-form-item>
            <el-form-item>
                <el-button type="primary" @click="updateUserInfo" :icon="Edit" size="large">更新信息</el-button>
            </el-form-item>
        </el-form>
    </el-card>
</template>
<style lang="scss" scoped>
.userInfoForm {
    margin-top: 3%;
    .el-input {
        width: 30%;
    }
    :deep(.el-input__inner) {
        height: 5vh;
    }
    :deep(.el-input__clear) {
        font-size: 20px;    
    }
    :deep(.el-form-item__label) {
        font-size: 20px;
    }
    .el-select {
        width: 30%;
    }
    :deep(.el-select__wrapper) {
        height: 5vh;
    }
}
</style>