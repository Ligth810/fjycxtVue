<script setup>
import { ref } from 'vue';
import { ElMessage } from 'element-plus';
import { Delete, EditPen } from '@element-plus/icons-vue'
import router from '@/router';
import { useTokenStore } from '@/stores/token';
import { useUserInfoStore } from '@/stores/userinfo';


// 使用Store
const tokenStore = useTokenStore();
const userInfo = useUserInfoStore();
// 表单数据
const formData = ref({
    oldPassword: '',
    newPassword: '',
    confirmPassword: ''
})
// 表单校验
const formRef = ref(null)
const formRules = ref({
    oldPassword:[
        {required: true, message: '请输入密码', trigger: 'blur'},
        {min: 6, max: 32, message: '密码长度为6-32个字符'}
    ],
    newPassword:[
        {required: true, message: '请输入密码', trigger: 'blur'},
        {min: 6, max: 32, message: '密码长度为6-32个字符'}
    ],
    confirmPassword:[
        {required: true, message: '请输入密码', trigger: 'blur'},
        {min: 6, max: 32, message: '密码长度为6-32个字符'}
    ]
})

// 重置表单数据
const resetFormData = () => {
    formData.value = {
        oldPassword: '',
        newPassword: '',
        confirmPassword: ''
    }
}

// 提交表单数据
import { updataPasswordService } from '@/api/user/user';
const submitFormData = async () => {
    // 校验表单
    try{
        await formRef.value.validate()
    }catch(error){
        return;
    }
    // 新密码与确认密码不一致
    if(formData.value.newPassword !== formData.value.confirmPassword){
        ElMessage({
            message: '新密码与确认密码不一致',
            type: 'error'
        })
        return;
    }
    const result = await updataPasswordService(formData.value)
    ElMessage({
        message: result.msg?result.msg :'密码修改成功',
        type: 'success'
    })
    // 清楚用户信息
    tokenStore.removeToken();
    userInfo.removeUserInfo();
    // 清空表单数据
    resetFormData();
    // 跳转到登录页面
    router.push('/login')
}
</script>
<template>
    <el-card>
        <h1 class="h1_title">重置密码</h1>
        <hr>
        <el-form ref="formRef" :model="formData" :rules="formRules" label-width="120" class="passwordForm">
            <el-form-item label="旧密码" prop="oldPassword">
                <el-input 
                v-model="formData.oldPassword"
                placeholder="请输入旧密码"
                type="password"
                show-password
                clearable></el-input>
            </el-form-item>
            <el-form-item label="新密码" prop="newPassword">
                <el-input 
                v-model="formData.newPassword"
                placeholder="请输入新密码"
                type="password"
                show-password
                clearable></el-input>
            </el-form-item>
            <el-form-item label="确认密码" prop="confirmPassword">
                <el-input 
                v-model="formData.confirmPassword"
                placeholder="请输入确认密码"
                type="password"
                show-password
                clearable></el-input>
            </el-form-item>
            <el-form-item>
                <el-button type="info" size="large" :icon="Delete" @click="resetFormData">重新输入</el-button>
                <el-button type="success" size="large" :icon="EditPen" @click="submitFormData">确认修改</el-button>
            </el-form-item>
        </el-form>
    </el-card>
</template>
<style lang="scss" scoped>
.passwordForm {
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
}
</style>