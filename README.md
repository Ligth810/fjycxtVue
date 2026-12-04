# 房价预测系统（前端）

基于 **Vue 3 + Vite** 的房价预测与数据分析平台前端。系统围绕房价数据的采集、管理、可视化与智能预测展开，提供 IP 定位、历史走势、环比分析、区域对比、AI 智能分析、社区交流（点赞 / 收藏 / 评论）、积分与奖品兑换（预测产出积分、秒杀兑换、订单管理）、分页搜索记录等功能，并配有完善的日志审计与数据回收站机制。

> 本仓库为纯前端工程，后端接口需另行启动（默认代理到 `https://172.20.10.5:8083`，见下文「快速开始」）。

---

## 一、技术栈

| 类别 | 技术 | 说明 |
| --- | --- | --- |
| 核心框架 | Vue 3（`<script setup>` 组合式 API） | 渐进式前端框架 |
| 构建工具 | Vite 7 | 开发服务器 + 生产构建 |
| 路由 | Vue Router 4 | History 模式，懒加载 + 登录守卫 |
| 状态管理 | Pinia 3 + pinia-plugin-persistedstate | Token / 用户信息，本地持久化 |
| UI 组件库 | Element Plus 2（中文语言包） | 表单、表格、弹窗等全套组件 |
| 图表 | ECharts 6 | 折线图、柱状图、环比 / 对比可视化 |
| HTTP | Axios + Fetch | 统一实例、请求 / 响应拦截器；AI 流式接口使用 `fetch` |
| 富文本 | Vue-Quill / Quill | 文章发布与详情展示 |
| 验证码 | vue3-slide-verify | 发送短信 / 邮件验证码前的滑块校验 |
| 样式 | Sass（SCSS） | 嵌套语法、变量与分栏页面样式 |
| 运行环境 | Node.js `^20.19.0` 或 `>=22.12.0` | 见 `package.json` engines |

---

## 二、功能模块

| 模块 | 路由 | 说明 |
| --- | --- | --- |
| 登录 | `/login` | 账号密码 / 手机短信两种登录方式，图形验证码 + 滑块验证 |
| 注册 | `/register` | 用户名注册，密码强度提示，表单校验 |
| 找回密码 | `/emailPhoneResetPassword` | 邮箱或手机号验证码重置密码 |
| 首页 | `/home` | 数据统计卡片、预测统计图表；调用 IP 定位接口展示**当前地区房价走势**折线图 |
| 房价预测 | `/housePricePrediction` | 条件预测房价，并接入大模型流式输出（`/deepseek/chatStream`）的 **AI 分析**，支持思维链过程展示与报告下载 |
| 历史房价数据 | `/housePriceHistory` | 多条件（省 / 市 / 县 / 区域 / 年月）查询历史房价与走势图 |
| 房价数据管理 | `/housePriceDataManagement` | 房价数据的增删改查与批量管理 |
| 环比可视化 | `/PriceRatio` | 房价环比指标的图表化分析 |
| 房价对比 | `/PriceCompare` | 多地区 / 多时段房价对比 |
| 区域管理 | `/regionManagement` | 省市区镇四级区域维护，支持区域树查看 |
| 数据爬虫 | `/crawler` | 触发后端爬虫采集房价数据，支持导出 |
| 交流模块 | `/communication` | 文章列表、发布（富文本）、评论互动、文章详情 |
| 文章详情 | `/communication/article/:id` | 文章展示与评论，支持**点赞 / 收藏 / 评论统计**及一键点赞、收藏 |
| 我的喜欢 | `/myLikeArticle` | 展示当前用户点过赞的文章列表 |
| 文章管理 | `/articleManagement` | 管理员对文章的管理 |
| 兑换奖品 | `/prizeExchange` | 奖品兑换（秒杀），展示积分规则、余额与我的订单，支持取消订单回退积分 |
| 奖品管理 | `/prizeManagement` | 超管维护奖品、上下架 / 定时开抢，并按订单状态与时间筛选发货 |
| 系统管理 | `/systemManagement` | 用户与系统配置管理，支持**用户列表导出** |
| 日志中心 | `/predictionLog`、`/loginLog`、`/systemLog` | 预测日志、登录日志、系统操作日志 |
| 数据回收站 | `/userRecycle`、`/housePriceRecycle`、`/regionRecycle`、`/articleRecycle` | 用户 / 房价 / 区域 / 文章四类数据的逻辑删除回收 |
| 个人中心 | `/userInfo`、`/resetPassword`、`/userDelete` | 资料维护、修改密码、账号注销 |
| 404 | `/404` | 未匹配路由统一重定向 |

> 列表查询类页面（交流、文章管理、系统管理、日志、回收站、历史数据等）均内置**分页搜索记录**：搜索关键字自动记录，输入框聚焦时展示历史记录，支持点击回填、单条删除与一键清空。

---

## 三、目录结构

```
fjycxtVue/
├── certs/                  # 本地 HTTPS 自签名证书（含局域网 IP 的 SAN）
├── public/                 # 静态资源（favicon 等）
├── src/
│   ├── api/                # 后端接口封装（按业务域划分）
│   │   ├── admin/          #   管理、房价相关接口
│   │   ├── auth/           #   登录、短信验证码
│   │   ├── home/           #   首页统计
│   │   ├── model/          #   预测模型、DeepSeek AI 流式接口
│   │   ├── prize/          #   积分、奖品、秒杀兑换与订单
│   │   └── user/           #   用户、区域、文章、评论、邮件、上传、日志、
│   │                       #   点赞收藏（articleLike）、搜索记录（search）等
│   ├── assets/             # 图片、全局样式（base.css / main.css）
│   ├── router/index.js     # 路由表 + 全局登录守卫
│   ├── stores/             # Pinia：token、userinfo（本地持久化）
│   ├── utils/request.js    # Axios 实例与拦截器
│   ├── views/              # 页面（按模块分目录）
│   │   ├── home/           #   首页与数据统计
│   │   ├── model/          #   房价预测、爬虫
│   │   ├── baseData/       #   数据管理、历史数据、环比、对比、区域
│   │   ├── article/        #   交流、文章、详情、我的喜欢
│   │   ├── prize/          #   兑换奖品、奖品管理
│   │   ├── user/           #   个人中心、系统管理
│   │   ├── log/            #   三类日志
│   │   ├── recycle/        #   四类回收站
│   │   └── system/         #   登录 / 注册 / 找回密码 / 主布局 / 404
│   ├── App.vue
│   └── main.js             # 应用入口
├── index.html
├── vite.config.js          # Vite 配置（@ 别名、HTTPS、/api 代理）
├── jsconfig.json
└── package.json
```

---

## 四、快速开始

### 1. 环境准备

- Node.js `^20.19.0` 或 `>=22.12.0`
- 后端服务运行在 `https://172.20.10.5:8083`（地址或端口不一致时修改 `vite.config.js` 中的代理 `target`）

### 2. 安装依赖

```bash
npm install
```

### 3. 启动开发服务器

```bash
npm run dev
```

启动后浏览器访问终端输出的本地地址（默认 `https://localhost:5173`，端口被占用时自动递增）。开发服务器监听 `0.0.0.0`，同一局域网内其他设备可通过本机 IP 访问。

> 开发服务器启用 **HTTPS**，证书为 `certs/` 下的自签名证书，首次访问浏览器会提示证书不受信任，手动信任即可。

开发环境通过 Vite 代理转发接口，避免跨域：

```js
// vite.config.js
server: {
  host: '0.0.0.0', // 监听所有 IP，便于局域网访问
  https: {
    key: fs.readFileSync(fileURLToPath(new URL('./certs/local.key', import.meta.url))),
    cert: fs.readFileSync(fileURLToPath(new URL('./certs/local.crt', import.meta.url))),
  },
  proxy: {
    '/api': {
      target: 'https://172.20.10.5:8083',
      changeOrigin: true,
      secure: false, // 后端为自签名 HTTPS 证书时跳过证书校验
      rewrite: (path) => path.replace(/^\/api/, '') // 转发时去掉 /api 前缀
    }
  }
}
```

即前端请求 `/api/fj/ipdw` 实际转发到 `https://172.20.10.5:8083/fj/ipdw`。

### 4. 生产构建与本地预览

```bash
npm run build     # 产物输出到 dist/
npm run preview   # 本地预览构建产物
```

> 使用 History 路由模式，部署到 Nginx 等服务器时需配置回退到 `index.html`：
>
> ```nginx
> location / {
>   try_files $uri $uri/ /index.html;
> }
> ```

---

## 五、接口与鉴权约定

- **统一前缀**：所有接口经 Axios 实例以 `/api` 为 baseURL 发起，由开发代理转发到后端。
- **鉴权方式**：登录成功后 Token 由 Pinia（`stores/token.js`）管理并持久化到 `localStorage`，请求拦截器自动写入请求头：

  ```http
  Authorization: <token>
  ```

- **统一响应结构**：后端业务数据以 `Result` 对象包装，响应拦截器依据 `code` 判断：
  - `code === 0`：成功，返回响应；
  - 其他：弹出 `msg` 错误提示并 reject。
- **状态码处理**：
  - `401` 未登录 / 登录失效 → 清除 Token 并跳转登录页；
  - `403` 无权限 → 跳转 404；
  - `405` 账号在异地登录 → 清除 Token 并跳转登录页。
- **路由守卫**：`router/index.js` 中全局前置守卫校验登录状态；未登录访问受保护页面跳转 `/login`，已登录访问登录页跳转 `/home`。
- **AI 流式分析**：接口 `POST /deepseek/chatStream`，请求体使用 `application/x-www-form-urlencoded` 并携带 `prompt` 参数，通过 `fetch` 读取 SSE 流，思维链（`reasoning_content`）与正式回答（`content`）分片解析后流式渲染。
- **IP 定位**：前端定位统一调用后端 `/fj/ipdw`，不使用浏览器原生定位。
- **点赞 / 收藏**：`/articleLike/upvoteArticle`、`/articleLike/cancelUpvoteArticle`、`/articleLike/collectArticle`、`/articleLike/cancelCollectArticle` 完成文章的点赞 / 收藏切换，`/articleLike/getLikeArticlePageList` 分页获取「我的喜欢」列表。
- **积分与奖品兑换**：`/userPoints/getUserPoints` 查询积分余额，`/prize/getPointRule` 获取积分规则，`/prize/seckill` 秒杀兑换，`/prize/getMyOrders` 与 `/prize/cancelOrder` 管理兑换订单；奖品管理端使用 `/prize/getAdminOrderPage`、`/prize/distributeOrder` 完成发货。
- **搜索记录**：`/search/getMySearchList`（按菜单标识 `menu` 获取当前页面搜索历史）、`/search/deleteSearch`（删除单条）、`/search/deleteSearchByIds`（清空当前菜单全部记录）。

---

## 六、说明

- 登录、注册、找回密码三个页面采用统一的左右分栏设计骨架，并分别使用蓝 / 青绿 / 琥珀三套主题色加以区分，且均适配移动端单栏布局。
- 页面中的图表基于 ECharts 封装，窗口尺寸变化时自动 resize。
- 文章详情页的点赞、收藏、评论统计由后端字段（`upvoteCount` / `collectCount` / `commentCount`）驱动，点赞 / 收藏操作带防重复点击标记并即时更新前端计数。

## 七、许可证

本项目仅用于毕业设计学习用途，许可证见 [LICENSE](./LICENSE)。
