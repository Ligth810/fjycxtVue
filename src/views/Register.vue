<script setup>
import { ref } from 'vue';
import { ElMessage } from 'element-plus';
import { EditPen, Refresh } from '@element-plus/icons-vue'
import { registerService } from '@/api/user';

// 表单数据
const registerFormData = ref({
    username: '',
    password: '',
    confirmPassword: '',
})
// 表单校验
const registerFormRef = ref(null)
const registerFormRules = ref({
    username:[
        {required: true, message: '请输入用户名', trigger: 'blur'},
        {min: 5, max: 20, message: '用户名长度为5-20个字符'}
    ],
    password:[
        {required: true, message: '请输入密码', trigger: 'blur'},
        {min: 6, max: 32, message: '密码长度为6-32个字符'}
    ],
    confirmPassword:[
        {required: true, message: '请输入确认密码', trigger: 'blur'},
        {min: 6, max: 32, message: '确认密码长度为6-32个字符'}
    ],
    userType:[
        {required: true, message: '请选择用户类型', trigger: 'change'}
    ]
})

// 提交表单
const submitFormData = async () => {
    // 校验表单
    try {
        await registerFormRef.value.validate()
    } catch (error) {
        return
    }
    if (registerFormData.value.password !== registerFormData.value.confirmPassword) {
        ElMessage.error('两次输入密码不一致')
        return
    }
    const result = await registerService(registerFormData.value)
    ElMessage({
        message: result.msg ? result.msg : '注册成功',
        type: 'success'
    })
    // 清空表单
    resetFormData()
}

// 清空表单
const resetFormData = () => {
    // 清空校验
    registerFormRef.value.resetFields()
    registerFormData.value = {
        username: '',
        password: '',
        confirmPassword: '',
        userType: '2'
    }
}

</script>
<template>
    <el-card>
        <h1 class="h1_title">用户注册</h1>
        <hr>
        <el-form :model="registerFormData" :rules="registerFormRules" ref="registerFormRef" label-width="120" class="registerForm">
            <el-form-item label="用户名" prop="username">
                <el-input
                v-model="registerFormData.username" 
                placeholder="请输入用户名" 
                clearable></el-input>
            </el-form-item>
            <el-form-item label="密码" prop="password">
                <el-input 
                v-model="registerFormData.password" 
                placeholder="请输入密码" 
                type="password" 
                clearable
                show-password></el-input>
            </el-form-item>
            <el-form-item label="确认密码" prop="confirmPassword">
                <el-input 
                v-model="registerFormData.confirmPassword" 
                placeholder="请输入确认密码" 
                type="password" 
                clearable
                show-password></el-input>
            </el-form-item>
            <el-form-item>
                <el-button type="info" @click="resetFormData" :icon="Refresh" size="large">清空输入</el-button>
                <el-button type="success" @click="submitFormData" :icon="EditPen" size="large">注册用户</el-button>
            </el-form-item>
        </el-form>
    </el-card>
</template>
<style lang="scss" scoped>
.registerForm {
    margin-top: 3%;
    .el-input {
        width: 30%;
    }
    .el-form-item {
        margin-bottom: 3%;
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
    .el-radio-group{
        :deep(.el-radio__inner){
            width: 20px;
            height: 20px;
        }
        :deep(.el-radio__label){
            font-size: larger;
        }
    }
}
</style>