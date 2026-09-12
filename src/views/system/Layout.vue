<script setup>
import { UserFilled, HomeFilled, Avatar, EditPen, SwitchButton, InfoFilled, ChatLineRound, DataLine, TrendCharts, Document, Setting, Clock, User, Delete, Histogram, View, HelpFilled, Location } from '@element-plus/icons-vue'
import { useUserInfoStore } from "@/stores/userinfo.js"; // 引入userInfo的pinia
import { useTokenStore } from "@/stores/token.js"; // 引入token的pinia
import router from '@/router';
import { ElMessage, ElMessageBox } from 'element-plus';
const userInfo = useUserInfoStore();
const tokenStore = useTokenStore();

// 获取用户信息
import { getUserInfoService } from '@/api/user/user';
const getUserInfo = async () => {
    // 获取用户信息
    const result = await getUserInfoService();
    // 检查响应结构
    userInfo.setUserInfo(result.data.data);
}
// 调用获取用户信息函数
getUserInfo();

// 注销登录
import { logoutService } from '@/api/user/user'; // 引用注销登录接口
const logout = async () => {
    try {
        await logoutService(); // 调用注销登录接口
    } finally {
        userInfo.removeUserInfo();
        tokenStore.removeToken();
        // 清除可能存在的其他存储
        localStorage.removeItem('userInfo');
        // 立即跳转到登录页面
        router.push('/login');
    }
}
const handleCommand = (command) => {
    switch (command) {
        case 'info':
            router.push('/userInfo');
            break;
        case 'resetPassword':
            router.push('/resetPassword');
            break;
        case 'delete':
            router.push('/userDelete');
            break;
        case 'logout':
            ElMessageBox.confirm('您确定要退出登录吗？', '提示', {
                confirmButtonText: '确定',
                cancelButtonText: '取消',
                type: 'warning'
            }).then(async () => {
                await logout();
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
                <h1 class="header-h1">房价预测系统</h1>
                <div class="name-div">
                    <!--下拉框-->
                    <el-dropdown placement="bottom-end" @command="handleCommand">
                        <div class="user-avatar-container">
                            <el-avatar :size="40"
                                :src="userInfo.info.userPic || userInfo.info.avatar || 'https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png'" />
                        </div>
                        <template #dropdown>
                            <el-dropdown-menu>
                                <el-dropdown-item command="info" :icon="InfoFilled">个人信息</el-dropdown-item>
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

                    <el-menu-item index="/housePricePrediction">
                        <el-icon>
                            <TrendCharts />
                        </el-icon>房价预测
                    </el-menu-item>

                    <el-menu-item index="/communication">
                        <el-icon>
                            <ChatLineRound />
                        </el-icon>用户交流
                    </el-menu-item>

                    <el-menu-item index="/housePriceHistory">
                        <el-icon>
                            <DataLine />
                        </el-icon>历史数据
                    </el-menu-item>

                    <el-menu-item index="/PriceCompare">
                        <el-icon>
                            <Histogram />
                        </el-icon>房价对比
                    </el-menu-item>

                    <el-menu-item index="/PriceRatio">
                        <el-icon>
                            <View />
                        </el-icon>环比可视化
                    </el-menu-item>

                    <el-menu-item index="/articleManagement">
                        <el-icon>
                            <Document />
                        </el-icon>文章管理
                    </el-menu-item>

                    <el-menu-item index="/systemManagement" v-if="userInfo.info.userTypeDm != '1'">
                        <el-icon>
                            <Setting />
                        </el-icon>系统管理
                    </el-menu-item>

                    <el-menu-item index="/crawler" v-if="userInfo.info.userTypeDm == 3">
                        <el-icon>
                            <HelpFilled />
                        </el-icon>数据爬虫
                    </el-menu-item>

                    <el-menu-item index="/regionManagement" v-if="userInfo.info.userTypeDm == 3">
                        <el-icon>
                            <Location />
                        </el-icon>区域管理
                    </el-menu-item>

                    <el-menu-item index="/housePriceDataManagement" v-if="userInfo.info.userTypeDm == 3">
                        <el-icon>
                            <DataLine />
                        </el-icon>房价数据管理
                    </el-menu-item>

                    <el-sub-menu index="recycle">
                        <template #title>
                            <el-icon>
                                <Delete />
                            </el-icon>
                            <span style="font-size: larger;font-family: '宋体', 'SimSun', serif;">回收站</span>
                        </template>
                        <div class="sub-menu-div">
                            <el-menu-item index="/articleRecycle">
                                <el-icon>
                                    <Document />
                                </el-icon>
                                文章回收
                            </el-menu-item>
                            <el-menu-item index="/userRecycle" v-if="userInfo.info.userTypeDm == 3">
                                <el-icon>
                                    <UserFilled />
                                </el-icon>
                                用户数据回收
                            </el-menu-item>
                            <el-menu-item index="/regionRecycle" v-if="userInfo.info.userTypeDm == 3">
                                <el-icon>
                                    <Location />
                                </el-icon>
                                区域数据回收
                            </el-menu-item>
                            <el-menu-item index="/housePriceRecycle" v-if="userInfo.info.userTypeDm == 3">
                                <el-icon>
                                    <DataLine />
                                </el-icon>
                                房价数据回收
                            </el-menu-item>
                        </div>
                    </el-sub-menu>

                    <el-sub-menu index="logManagement">
                        <template #title>
                            <el-icon>
                                <Clock />
                            </el-icon>
                            <span style="font-size: larger;font-family: '宋体', 'SimSun', serif;">日志管理</span>
                        </template>
                        <div class="sub-menu-div">
                            <el-menu-item index="/predictionLog">
                                <el-icon>
                                    <TrendCharts />
                                </el-icon>
                                预测日志
                            </el-menu-item>
                            <el-menu-item index="/loginLog">
                                <el-icon>
                                    <UserFilled />
                                </el-icon>
                                登录日志
                            </el-menu-item>
                            <el-menu-item index="/systemLog">
                                <el-icon>
                                    <Setting />
                                </el-icon>
                                系统日志
                            </el-menu-item>
                        </div>
                    </el-sub-menu>

                    <el-sub-menu index="profile">
                        <template #title>
                            <el-icon>
                                <User />
                            </el-icon>
                            <span style="font-size: larger;font-family: '宋体', 'SimSun', serif;">基本资料</span>
                        </template>
                        <div class="sub-menu-div">
                            <el-menu-item index="/userInfo">
                                <el-icon>
                                    <InfoFilled />
                                </el-icon>
                                个人信息
                            </el-menu-item>
                            <el-menu-item index="/resetPassword">
                                <el-icon>
                                    <EditPen />
                                </el-icon>
                                重置密码
                            </el-menu-item>
                            <el-menu-item index="/userDelete" style="color: #f56c6c;">
                                <el-icon>
                                    <Delete />
                                </el-icon>
                                账号注销
                            </el-menu-item>
                        </div>
                    </el-sub-menu>
                </el-menu>
            </el-aside>
            <!-- 内容展示区 -->
            <el-main>
                <router-view></router-view>
            </el-main>
        </div>
    </el-container>
</template>
<style scoped lang="scss">
// 容器布局
.container-outside {
    display: flex;
    flex-direction: column;
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
}

.main-div {
    display: flex;
    justify-content: space-between;
    min-height: calc(100vh - 8vh);

    .el-main {
        flex: 1;
        display: flex;
        flex-direction: column;
    }
}

// 头部区域
.header {
    background-color: #f0f8ff;
    height: 8vh;
    position: sticky;
    top: 0;
    z-index: 200;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);

    .header-div {
        display: flex;
        justify-content: space-between;
        align-items: center;
        height: 100%;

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

// 用户头像容器样式
.user-avatar-container {
    cursor: pointer;
    padding: 4px;
    border-radius: 4px;
    transition: background-color 0.3s ease;

    &:hover {
        background-color: #f5f5f5;
    }

    .el-avatar {
        cursor: pointer;
    }
}

// 用户名文字样式（保留兼容）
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
    position: sticky;
    top: 8vh;
    height: calc(100vh - 8vh);
    overflow-y: auto;
    overflow-x: hidden;
    z-index: 100;

    .el-menu {
        height: auto;
        min-height: calc(100vh - 8vh);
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
</style>