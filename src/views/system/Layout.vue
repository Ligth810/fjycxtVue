<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { UserFilled, HomeFilled, EditPen, SwitchButton, InfoFilled, ChatLineRound, DataLine, TrendCharts, Document, Setting, Clock, User, Delete, Histogram, View, HelpFilled, Location, ArrowDown, Star, Present, Goods } from '@element-plus/icons-vue'
import { useUserInfoStore } from "@/stores/userinfo.js"; // 引入userInfo的pinia
import { useTokenStore } from "@/stores/token.js"; // 引入token的pinia
import router from '@/router';
import { ElMessage, ElMessageBox } from 'element-plus';
const userInfo = useUserInfoStore();
const tokenStore = useTokenStore();
const route = useRoute()

// 当前路由路径，用于侧边栏菜单高亮
const activeMenu = computed(() => route.path)
// 头部展示的用户名称
const displayName = computed(() => userInfo.info.name)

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
                <div class="brand">
                    <div class="brand-logo">
                        <el-icon>
                            <TrendCharts />
                        </el-icon>
                    </div>
                    <div class="brand-text">
                        <span class="brand-name">房价预测系统</span>
                        <span class="brand-sub">House Price Forecast</span>
                    </div>
                </div>
                <div class="name-div">
                    <!--下拉框-->
                    <el-dropdown placement="bottom-end" @command="handleCommand">
                        <div class="user-info">
                            <el-avatar :size="34"
                                :src="userInfo.info.userPic || userInfo.info.avatar || 'https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png'" />
                            <span class="user-name">{{ displayName }}</span>
                            <el-icon class="user-arrow">
                                <ArrowDown />
                            </el-icon>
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
                <el-menu router :default-active="activeMenu">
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

                    <el-menu-item index="/myLikeArticle">
                        <el-icon>
                            <Star />
                        </el-icon>我的喜欢
                    </el-menu-item>

                    <el-menu-item index="/prizeExchange">
                        <el-icon>
                            <Present />
                        </el-icon>兑换奖品
                    </el-menu-item>

                    <el-menu-item index="/prizeManagement" v-if="userInfo.info.userTypeDm == 3">
                        <el-icon>
                            <Goods />
                        </el-icon>奖品管理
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
                            <span>回收站</span>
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
                            <span>日志管理</span>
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
                            <span>基本资料</span>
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
                            <el-menu-item index="/userDelete" class="logout-danger">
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
    position: relative;
    width: 100%;
    min-height: 100vh;
    background: #f5f7fb;
}

.main-div {
    display: flex;
    align-items: stretch;
    flex: 1;
    min-height: calc(100vh - 60px);

    :deep(.el-main) {
        flex: 1;
        display: flex;
        flex-direction: column;
        padding: 5px 5px;
        background: #f5f7fb;
        overflow-x: hidden;
    }
}

// 头部区域
.header {
    height: 60px;
    padding: 0 22px;
    background: rgba(255, 255, 255, 0.92);
    backdrop-filter: saturate(180%) blur(10px);
    border-bottom: 1px solid #edf0f5;
    position: sticky;
    top: 0;
    z-index: 200;

    .header-div {
        display: flex;
        justify-content: space-between;
        align-items: center;
        height: 100%;
    }
}

// 品牌区
.brand {
    display: flex;
    align-items: center;
    gap: 11px;

    .brand-logo {
        width: 38px;
        height: 38px;
        border-radius: 11px;
        background: linear-gradient(135deg, #4f94f7 0%, #2563eb 100%);
        color: #fff;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 21px;
        box-shadow: 0 4px 12px rgba(59, 130, 246, 0.35);
    }

    .brand-text {
        display: flex;
        flex-direction: column;
        line-height: 1.25;

        .brand-name {
            font-size: 17px;
            font-weight: 700;
            color: #1f2937;
            letter-spacing: 0.5px;
        }

        .brand-sub {
            font-size: 10px;
            color: #9aa3b2;
            letter-spacing: 1.5px;
        }
    }
}

// 头部用户区
.name-div {
    display: flex;
    align-items: center;
}

.user-info {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 10px 6px 8px;
    border-radius: 10px;
    cursor: pointer;
    transition: background-color 0.2s ease;

    &:hover {
        background-color: #f3f6fb;
    }

    .user-name {
        font-size: 14px;
        font-weight: 600;
        color: #374151;
        max-width: 120px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .user-arrow {
        font-size: 12px;
        color: #9aa3b2;
    }

    .el-avatar {
        cursor: pointer;
    }
}

// 侧边栏
.left-aside {
    width: 200px;
    flex-shrink: 0;
    position: sticky;
    top: 60px;
    height: calc(100vh - 60px);
    overflow-y: auto;
    overflow-x: hidden;
    background: #ffffff;
    border-right: 1px solid #edf0f5;
    z-index: 100;

    // 仅根菜单保留内边距，避免展开的子菜单容器（.el-menu--inline）继承导致标题与子项之间出现大空隙
    > :deep(.el-menu) {
        border-right: none;
        background: transparent;
        padding: 10px 10px 16px;
    }

    :deep(.el-menu) {
        --el-menu-hover-bg-color: #f3f6fb;
        --el-menu-active-color: #3b82f6;
    }

    // 子菜单容器不设内边距，使主菜单↔子菜单、主菜单↔主菜单间距一致（均为 2px 外边距）
    :deep(.el-menu--inline) {
        padding: 0;
    }

    :deep(.el-menu-item),
    :deep(.el-sub-menu__title) {
        height: 44px;
        line-height: 44px;
        margin: 2px 0;
        border-radius: 10px;
        color: #4b5563;
        font-size: 16px;
        font-weight: 500;
        transition: background-color 0.2s, color 0.2s;

        .el-icon {
            color: #8a94a6;
            transition: color 0.2s;
        }

        &:hover {
            background: #f3f6fb;
            color: #1f2937;

            .el-icon {
                color: #3b82f6;
            }
        }
    }

    :deep(.el-menu-item.is-active) {
        background: linear-gradient(90deg, #eef4ff 0%, #e8f0ff 100%);
        color: #2563eb;
        font-weight: 600;

        .el-icon {
            color: #2563eb;
        }
    }

    :deep(.el-sub-menu.is-active > .el-sub-menu__title) {
        color: #2563eb;

        .el-icon {
            color: #2563eb;
        }
    }

    // 子菜单缩进
    :deep(.el-menu--inline .el-menu-item) {
        height: 40px;
        line-height: 40px;
        min-width: auto;
        padding-left: 40px !important;
        font-size: 16px;
        font-weight: 400;
    }

    :deep(.sub-menu-div) {
        background: transparent;
    }

    :deep(.el-menu-item.logout-danger) {
        color: #ef4444;

        .el-icon {
            color: #ef4444;
        }

        &:hover {
            background: #fef2f2;
            color: #dc2626;

            .el-icon {
                color: #dc2626;
            }
        }
    }
}
</style>