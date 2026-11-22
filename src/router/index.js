import { createRouter, createWebHistory } from 'vue-router'
import layout from '../views/system/Layout.vue'
import notFound from '../views/system/404.vue'

// 路由懒加载
const home = () => import('../views/home/Home.vue')
const login = () => import('../views/system/Login.vue')
const register = () => import('../views/system/Register.vue')
const userInfo = () => import('../views/user/UserInfo.vue')
const userDelete = () => import('../views/user/UserDelete.vue')
const resetPassword = () => import('../views/user/UserResetPassword.vue')
const emailResetPassword = () => import('../views/system/EmailAndPhoneResetPassword.vue')
const predictLog = () => import('../views/log/PredictLog.vue')
const loginLog = () => import('../views/log/LoginLog.vue')
const systemLog = () => import('../views/log/SystemLog.vue')
const housePriceDataManagement = () => import('../views/baseData/DataManagement.vue')
const housePriceHistory = () => import('../views/baseData/HistoryData.vue')
const predict = () => import('../views/model/Predict.vue')
const communication = () => import('../views/article/Chat.vue')
const chatDetail = () => import('../views/article/ChatDetail.vue')
const articleManagement = () => import('../views/article/Article.vue')
const myLikeArticle = () => import('../views/article/MyLikeArticle.vue')
const prizeExchange = () => import('../views/prize/PrizeExchange.vue')
const prizeManagement = () => import('../views/prize/PrizeManagement.vue')
const systemManagement = () => import('../views/user/System.vue')
const regionManagement = () => import('../views/baseData/RegionManagement.vue')
const crawler = () => import('../views/model/Crawler.vue')
const priceRatio = () => import('../views/baseData/PriceRatio.vue')
const priceCompare = () => import('../views/baseData/PriceCompare.vue')
const userRecycle = () => import('../views/recycle/UserRecycle.vue')
const housePriceRecycle = () => import('../views/recycle/HousePriceRecycle.vue')
const regionRecycle = () => import('../views/recycle/RegionRecycle.vue')
const articleRecycle = () => import('../views/recycle/ArticleRecycle.vue')

// 路由配置
const routes = [
  // 登录相关路由
  {
    path: '/login',
    name: 'Login',
    component: login,
    meta: {
      title: '登录',
      requiresAuth: false
    }
  },
  {
    path: '/register',
    name: 'Register',
    component: register,
    meta: {
      title: '注册',
      requiresAuth: false
    }
  },
  {
    path: '/emailPhoneResetPassword',
    name: 'EmailPhoneResetPassword',
    component: emailResetPassword,
    meta: {
      title: '邮箱手机号重置密码',
      requiresAuth: false
    }
  },

  // 主布局路由
  {
    path: '/',
    component: layout,
    redirect: '/home',
    meta: {
      requiresAuth: true
    },
    children: [
      {
        path: 'home',
        name: 'Home',
        component: home,
        meta: {
          title: '首页',
          requiresAuth: true
        }
      },
      {
        path: 'userInfo',
        name: 'UserInfo',
        component: userInfo,
        meta: {
          title: '个人中心',
          requiresAuth: true
        }
      },
      {
        path: 'resetPassword',
        name: 'ResetPassword',
        component: resetPassword,
        meta: {
          title: '重置密码',
          requiresAuth: true
        }
      },
      {
        path: 'userDelete',
        name: 'UserDelete',
        component: userDelete,
        meta: {
          title: '账号注销',
          requiresAuth: true
        }
      },
      {
        path: 'predictionLog',
        name: 'PredictionLog',
        component: predictLog,
        meta: {
          title: '预测日志',
          requiresAuth: true
        }
      },
      {
        path: 'loginLog',
        name: 'LoginLog',
        component: loginLog,
        meta: {
          title: '登录日志',
          requiresAuth: true
        }
      },
      {
        path: 'systemLog',
        name: 'SystemLog',
        component: systemLog,
        meta: {
          title: '系统日志',
          requiresAuth: true
        }
      },
      {
        path: 'housePriceDataManagement',
        name: 'HousePriceDataManagement',
        component: housePriceDataManagement,
        meta: {
          title: '房价数据管理',
          requiresAuth: true
        }
      },
      {
        path: 'housePriceHistory',
        name: 'HousePriceHistory',
        component: housePriceHistory,
        meta: {
          title: '历史房价数据',
          requiresAuth: true
        }
      },
      {
        path: 'communication',
        name: 'Communication',
        component: communication,
        meta: {
          title: '交流模块',
          requiresAuth: true
        }
      },
      {
        path: 'communication/article/:id',
        name: 'ChatDetail',
        component: chatDetail,
        meta: {
          title: '文章详情',
          requiresAuth: true
        }
      },
      {
        path: 'articleManagement',
        name: 'ArticleManagement',
        component: articleManagement,
        meta: {
          title: '文章管理',
          requiresAuth: true
        }
      },
      {
        path: 'myLikeArticle',
        name: 'MyLikeArticle',
        component: myLikeArticle,
        meta: {
          title: '我的喜欢',
          requiresAuth: true
        }
      },
      {
        path: 'prizeExchange',
        name: 'PrizeExchange',
        component: prizeExchange,
        meta: {
          title: '兑换奖品',
          requiresAuth: true
        }
      },
      {
        path: 'prizeManagement',
        name: 'PrizeManagement',
        component: prizeManagement,
        meta: {
          title: '奖品管理',
          requiresAuth: true,
          superAdmin: true
        }
      },
      {
        path: 'housePricePrediction',
        name: 'housePricePrediction',
        component: predict,
        meta: {
          title: '房价预测',
          requiresAuth: true
        }
      },
      {
        path: 'systemManagement',
        name: 'SystemManagement',
        component: systemManagement,
        meta: {
          title: '系统管理',
          requiresAuth: true
        }
      },
      {
        path: 'regionManagement',
        name: 'RegionManagement',
        component: regionManagement,
        meta: {
          title: '区域管理',
          requiresAuth: true
        }
      },
      {
        path: 'crawler',
        name: 'Crawler',
        component: crawler,
        meta: {
          title: '数据爬虫',
          requiresAuth: true
        }
      },
      {
        path: 'PriceRatio',
        name: 'PriceRatio',
        component: priceRatio,
        meta: {
          title: '环比可视化',
          requiresAuth: true
        }
      },
      {
        path: 'PriceCompare',
        name: 'PriceCompare',
        component: priceCompare,
        meta: {
          title: '房价对比',
          requiresAuth: true
        }
      },
      {
        path: 'userRecycle',
        name: 'UserRecycle',
        component: userRecycle,
        meta: {
          title: '用户数据回收',
          requiresAuth: true
        }
      },
      {
        path: 'housePriceRecycle',
        name: 'HousePriceRecycle',
        component: housePriceRecycle,
        meta: {
          title: '房价数据回收',
          requiresAuth: true
        }
      },
      {
        path: 'regionRecycle',
        name: 'RegionRecycle',
        component: regionRecycle,
        meta: {
          title: '区域数据回收',
          requiresAuth: true
        }
      },
      {
        path: 'articleRecycle',
        name: 'ArticleRecycle',
        component: articleRecycle,
        meta: {
          title: '文章回收',
          requiresAuth: true
        }
      }
    ]
  },

  // 404页面路由
  {
    path: '/404',
    name: 'NotFound',
    component: notFound,
    meta: {
      title: '页面不存在',
      requiresAuth: false
    }
  },
  // 捕获所有未匹配的路由
  {
    path: '/:pathMatch(.*)*',
    redirect: '/404'
  }
]

// 创建路由实例
const router = createRouter({
  history: createWebHistory(),
  routes
})

// 全局前置守卫
import { useTokenStore } from '@/stores/token'
import { useUserInfoStore } from '@/stores/userinfo'
router.beforeEach((to, from, next) => {
  // 设置页面标题
  document.title = to.meta.title ? `${to.meta.title} - 房价预测系统` : '房价预测系统'

  // 检查是否需要登录权限
  const tokenStore = useTokenStore()
  // 同时检查 tokenStore 和 localStorage 中的 token，确保能及时检测到登录状态
  const hasToken = tokenStore.token || localStorage.getItem('token')
  if (to.meta.requiresAuth && !hasToken) {
    next('/login')
  } else if (to.path === '/login' && hasToken) {
    // 如果已登录，访问登录页则重定向到首页
    next('/home')
  } else if (to.meta.superAdmin && Number(useUserInfoStore().info.userTypeDm) !== 3) {
    // 奖品管理等页面仅超级管理员可访问
    next('/404')
  } else {
    next()
  }
})

// 全局后置钩子
router.afterEach(() => {
  // 可以在这里添加页面加载完成后的逻辑，如关闭加载动画等
})

export default router