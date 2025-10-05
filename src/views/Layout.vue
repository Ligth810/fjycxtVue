<script setup>
import { List, User, UserFilled, HomeFilled, Avatar, Crop, EditPen, SwitchButton, Plus, InfoFilled } from '@element-plus/icons-vue'
import { useUserInfoStore } from "@/stores/userinfo.js"; // 引入userInfo的pinia
import { useTokenStore } from "@/stores/token.js"; // 引入token的pinia
import router from '@/router';
import { ElMessage, ElMessageBox } from 'element-plus';

const userInfo = useUserInfoStore();
const tokenStore = useTokenStore();

// 获取用户信息
import { getUserInfoService } from '@/api/user';
const getUserInfo = async () => {
    // 获取用户信息
    const result = await getUserInfoService();
    userInfo.setUserInfo(result.data);
}
// 调用获取用户信息函数
getUserInfo();

// 注销登录
import { logoutService } from '@/api/user'; // 引用注销登录接口
const logout = async () => {
    await logoutService(); // 调用注销登录接口
    userInfo.removeUserInfo();
    tokenStore.removeToken();
}
const handleCommand = (command) => {
    switch (command) {
        case 'info':
            router.push('/userInfo');
            break;
        case 'resetPassword':
            router.push('/resetPassword');
            break;
        case 'logout':
            ElMessageBox.confirm('确定要退出登录吗？', '提示', {
                confirmButtonText: '确定',
                cancelButtonText: '取消',
                type: 'warning'
            }).then(() => {
                logout();
                router.push('/login');
                ElMessage({
                    message: '退出登录成功',
                    type: 'success'
                })
            }).catch((error) => {
                ElMessage({
                    message: error.message ? error.message : '退出登录已取消',
                    type: 'info'
                })
            })
            break;
    }
}
</script>
<template>
    <el-container class="container-outside">
        <!-- 头部 -->
        <el-header class="header">
            <div class="header-div">
                <h1 class="header-h1">用户管理系统</h1>
                <div class="name-div">
                    <!--下拉框-->
                    <el-dropdown placement="bottom-end" @command="handleCommand">
                        <span class="username-text">用户：{{ userInfo.info.name }}</span>
                        <template #dropdown>
                            <el-dropdown-menu>
                                <el-dropdown-item command="info" :icon="InfoFilled">基本资料</el-dropdown-item>
                                <el-dropdown-item command="resetPassword" :icon="EditPen">重置密码</el-dropdown-item>
                                <el-dropdown-item command="logout" :icon="SwitchButton">退出登录</el-dropdown-item>
                            </el-dropdown-menu>
                        </template>
                    </el-dropdown>
                </div>
            </div>
        </el-header>
        <!-- 主内容 -->
        <div class="main-div">
            <!-- 侧边栏 -->
            <el-aside class="left-aside">
                <el-menu router>
                    <el-menu-item index="/home">
                        <el-icon>
                            <HomeFilled />
                        </el-icon>首页
                    </el-menu-item>
                    <el-sub-menu index="1" v-if="userInfo.info.userType === 1">
                        <template #title>
                            <el-icon>
                                <UserFilled />
                            </el-icon>
                            <span style="font-size: larger;font-family: '宋体', 'SimSun', serif;">用户管理</span>
                        </template>
                        <div class="sub-menu-div">
                            <el-menu-item index="/userList">
                                <el-icon>
                                    <UserFilled />
                                </el-icon>
                                用户列表
                            </el-menu-item>
                            <el-menu-item index="/register">
                                <el-icon>
                                    <Plus />
                                </el-icon>
                                用户注册
                            </el-menu-item>
                        </div>
                    </el-sub-menu>
                    <el-sub-menu index="2">
                        <template #title>
                            <el-icon>
                                <User />
                            </el-icon>
                            <span style="font-size: larger;font-family: '宋体', 'SimSun', serif;">个人中心</span>
                        </template>
                        <div class="sub-menu-div">
                            <el-menu-item index="/userInfo">
                                <el-icon>
                                    <InfoFilled />
                                </el-icon>
                                基本资料
                            </el-menu-item>
                            <el-menu-item index="/resetPassword">
                                <el-icon>
                                    <EditPen />
                                </el-icon>
                                重置密码
                            </el-menu-item>
                        </div>
                    </el-sub-menu>
                </el-menu>
            </el-aside>
            <!-- 内容展示区 -->
            <el-main>
                <router-view></router-view>
                <!-- 底部 -->
                <el-footer class="bottom">用户管理系统 ©2025.10 Created by HJL</el-footer>
            </el-main>
        </div>
    </el-container>
</template>
<style scoped lang="scss">
// 容器布局
.container-outside {
    display: flex;
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
}

.main-div {
    display: flex;
    justify-content: space-between;

    .el-main {
        height: 87vh;
    }
}

// 头部区域
.header {
    background-color: #f0f8ff;
    height: 8vh;

    // 头部div
    .header-div {
        display: flex;
        justify-content: space-between;
        align-items: center;
        height: 100%;

        // 头部div的h1
        .header-h1 {
            display: flex;
            align-items: center;
            font-size: xx-large;
            font-family: 'STXingkai', '华文行楷', serif;
            font-weight: normal;
        }

        .name-div {
            display: flex;
            align-items: center;
            justify-content: flex-end;
            width: 15%;
        }
    }
}

// 用户名文字样式
.username-text {
    font-size: 16px;
    font-weight: 600;
    color: #333;
    cursor: pointer;
    padding: 8px 12px;
    border-radius: 4px;
    transition: background-color 0.3s ease;
    
    &:hover {
        background-color: #f5f5f5;
    }
}

// 侧边栏
.left-aside {
    width: 15%;

    .el-menu {
        height: 92vh;
        background-color: #b0c4de;

        .el-menu-item {
            border-bottom: 1px solid #ede4e4ff;
            font-size: large;
            font-family: "宋体", "SimSun", serif;
        }

        .el-sub-menu {
            border-bottom: 1px solid #ede4e4ff;

            .sub-menu-div {
                background-color: rgba(54, 77, 69, 0.64);
            }
        }

    }
}

// 底部
.bottom {
    height: 10vh;
    display: flex;
    justify-content: center;
    align-items: center;
}
</style>