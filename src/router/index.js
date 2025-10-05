import { createRouter, createWebHistory } from 'vue-router';
import layout from '@/views/Layout.vue';
import home from '@/views/Home.vue'; // 首页组件
import register from '@/views/Register.vue' // 用户注册组件
import login from '@/views/Login.vue' // 登录组件
import notFound from '@/views/404.vue' // 404组件
import userInfo from '@/views/user/UserInfo.vue' // 个人中心组件
import resetPassword from '@/views/user/UserResetPassword.vue' // 重置密码组件

const router = createRouter({
  history: createWebHistory(),
  routes: [
        {path: '/login',name: 'login',component: login},
        {
        path: '/', 
        component: layout,
        redirect: '/home',
        children: [
            {path: '/home', name: 'home', component: home},
            {path: '/layout', name: 'layout', component: layout},
            {path: '/register', name: 'register', component: register},
            {path: '/userInfo', name: 'userInfo', component: userInfo},
            {path: '/resetPassword', name: 'resetPassword', component: resetPassword},
        ]
    },
    // 404
    {
        path: '/404F',
        name: 'notFound',
        component: notFound
    },
    {
        path: '/:pathMatch(.*)*',
        name: 'notFound',
        component: notFound
    }
  ]
})

export default router;
