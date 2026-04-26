# 心理学天地 — 系统架构设计文档

## 1. 项目概述

**项目名称**：心理学天地（Psychology Site）

**项目定位**：一个开放的心理学知识共享与讨论平台，面向所有对心理学感兴趣的用户。平台包含两大核心模块：
1. **心理学典籍**：汇集古今中外心理学经典著作，支持分类浏览、搜索、阅读。
2. **话题讨论**：开放的话题讨论平台，支持发表观点、评论互动、共同编辑。

**技术选型原则**：
- 使用流行、成熟的技术栈，降低开发和维护成本
- 前后端分离，便于独立开发和部署
- 数据库设计兼容多种关系型数据库，便于后期迁移
- 架构具备良好的扩展性，支持未来功能迭代

---

## 2. 总体架构

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              客户端层 (Client Layer)                          │
├─────────────────────────────┬───────────────────────────────────────────────┤
│      用户端 (Frontend)       │           管理端 (Admin Panel)                │
│   React + TypeScript + Vite  │      React + TypeScript + Vite               │
│     Tailwind CSS + Lucide    │      Tailwind CSS + Lucide / Ant Design       │
│         React Router         │            React Router                       │
├─────────────────────────────┴───────────────────────────────────────────────┤
│                           网关层 (Gateway Layer)                              │
│                     Nginx / CDN (静态资源 + 反向代理)                          │
├─────────────────────────────────────────────────────────────────────────────┤
│                           API 层 (API Layer)                                  │
│                    Node.js + Express + TypeScript                             │
│         JWT 认证 / 请求校验 / 限流 / 日志 / 错误处理                            │
├─────────────────────────────────────────────────────────────────────────────┤
│                         服务层 (Service Layer)                                │
│  用户服务 │ 书籍服务 │ 话题服务 │ 评论服务 │ 搜索服务 │ 文件服务 │ 通知服务       │
├─────────────────────────────────────────────────────────────────────────────┤
│                         数据层 (Data Layer)                                   │
│    SQLite (开发/演示)  ←→  PostgreSQL / MySQL (生产环境)                      │
│    Redis (缓存 + 会话 + 限流)                                                  │
├─────────────────────────────────────────────────────────────────────────────┤
│                         存储层 (Storage Layer)                                │
│              本地文件系统 / 对象存储 OSS / S3 (电子书文件、图片)                 │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. 前端架构

### 3.1 技术栈

| 技术 | 版本 | 用途 |
|------|------|------|
| React | ^19.2.5 | UI 框架 |
| TypeScript | ~6.0.2 | 类型安全 |
| Vite | ^8.0.10 | 构建工具 |
| Tailwind CSS | ^3.4.19 | 原子化 CSS |
| React Router | ^7.14.2 | 前端路由 |
| Lucide React | ^1.11.0 | 图标库 |

### 3.2 项目结构

```
psychology-site/
├── public/                    # 静态资源
│   ├── favicon.svg
│   └── icons.svg
├── src/
│   ├── assets/                # 图片、字体等资源
│   ├── components/            # 公共组件
│   │   ├── Layout.tsx         # 页面布局（Header + Footer）
│   │   ├── Navbar.tsx         # 导航栏
│   │   ├── Footer.tsx         # 页脚
│   │   ├── BookCard.tsx       # 书籍卡片
│   │   ├── TopicCard.tsx      # 话题卡片
│   │   ├── CommentItem.tsx    # 评论组件
│   │   ├── SearchBar.tsx      # 搜索栏
│   │   ├── Pagination.tsx     # 分页组件
│   │   └── Loading.tsx        # 加载状态
│   ├── pages/                 # 页面组件
│   │   ├── HomePage.tsx       # 首页
│   │   ├── BooksPage.tsx      # 书籍列表
│   │   ├── BookDetailPage.tsx # 书籍详情
│   │   ├── TopicsPage.tsx     # 话题列表
│   │   ├── TopicDetailPage.tsx# 话题详情
│   │   ├── LoginPage.tsx      # 登录
│   │   ├── RegisterPage.tsx   # 注册
│   │   ├── ProfilePage.tsx    # 个人中心
│   │   ├── ReadingHistoryPage.tsx # 阅读历史
│   │   ├── BrowsingHistoryPage.tsx# 浏览记录
│   │   └── SettingsPage.tsx   # 账号设置
│   ├── hooks/                 # 自定义 Hooks
│   │   ├── useAuth.ts         # 认证状态
│   │   ├── useApi.ts          # API 请求
│   │   └── useLocalStorage.ts # 本地存储
│   ├── services/              # API 服务层
│   │   ├── api.ts             # Axios 实例配置
│   │   ├── authService.ts     # 认证相关 API
│   │   ├── bookService.ts     # 书籍相关 API
│   │   ├── topicService.ts    # 话题相关 API
│   │   ├── commentService.ts  # 评论相关 API
│   │   └── userService.ts     # 用户相关 API
│   ├── types/                 # TypeScript 类型定义
│   │   ├── user.ts
│   │   ├── book.ts
│   │   ├── topic.ts
│   │   └── comment.ts
│   ├── utils/                 # 工具函数
│   │   ├── format.ts          # 格式化
│   │   ├── validate.ts        # 校验
│   │   └── constants.ts       # 常量
│   ├── context/               # React Context
│   │   └── AuthContext.tsx    # 认证上下文
│   ├── store/                 # 状态管理 (如需要 Zustand/Redux)
│   ├── App.tsx                # 根组件
│   ├── main.tsx               # 入口文件
│   └── index.css              # 全局样式
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.js
└── postcss.config.js
```

### 3.3 路由设计

| 路由 | 页面 | 权限 |
|------|------|------|
| `/` | 首页 | 公开 |
| `/books` | 书籍列表 | 公开 |
| `/books/:id` | 书籍详情 | 公开 |
| `/topics` | 话题列表 | 公开 |
| `/topics/:id` | 话题详情 | 公开 |
| `/login` | 登录 | 公开 |
| `/register` | 注册 | 公开 |
| `/profile` | 个人中心 | 需登录 |
| `/profile/reading-history` | 阅读历史 | 需登录 |
| `/profile/browsing-history`| 浏览记录 | 需登录 |
| `/profile/settings` | 账号设置 | 需登录 |
| `/topics/create` | 创建话题 | 需登录 |
| `/topics/:id/edit` | 编辑话题 | 需登录 + 权限 |

### 3.4 数据流设计

```
用户操作 → React Component → Custom Hook → Service API → Backend API
                                    ↓
                              AuthContext (全局状态)
                                    ↓
                              LocalStorage (持久化)
```

### 3.5 状态管理策略

- **认证状态**：使用 React Context + `useReducer` 管理登录用户信息
- **服务端状态**：使用 `useEffect` + `useState` 直接请求（后期可引入 React Query / SWR）
- **本地缓存**：使用 `localStorage` 存储 JWT Token、浏览记录（未登录时）

---

## 4. 后端架构

### 4.1 技术栈

| 技术 | 版本 | 用途 |
|------|------|------|
| Node.js | >= 18 | 运行时 |
| Express | ^4.18 | Web 框架 |
| TypeScript | ^5.0 | 类型安全 |
| SQLite3 | ^5.1 | 开发/演示数据库 |
| better-sqlite3 | ^9.0 | 高性能 SQLite 驱动 |
| bcryptjs | ^2.4 | 密码加密 |
| jsonwebtoken | ^9.0 | JWT 认证 |
| multer | ^1.4 | 文件上传 |
| helmet | ^7.0 | 安全头 |
| cors | ^2.8 | 跨域处理 |
| express-rate-limit | ^7.0 | 限流 |
| morgan | ^1.10 | 请求日志 |
| winston | ^3.10 | 应用日志 |
| joi | ^17.9 | 参数校验 |
| dotenv | ^16.3 | 环境变量 |

### 4.2 项目结构

```
psychology-api/
├── src/
│   ├── config/                # 配置
│   │   ├── database.ts        # 数据库连接配置
│   │   ├── env.ts             # 环境变量
│   │   └── constants.ts       # 常量配置
│   ├── controllers/           # 控制器（处理 HTTP 请求）
│   │   ├── authController.ts
│   │   ├── userController.ts
│   │   ├── bookController.ts
│   │   ├── topicController.ts
│   │   ├── commentController.ts
│   │   ├── historyController.ts
│   │   └── adminController.ts
│   ├── services/              # 服务层（业务逻辑）
│   │   ├── authService.ts
│   │   ├── userService.ts
│   │   ├── bookService.ts
│   │   ├── topicService.ts
│   │   ├── commentService.ts
│   │   ├── historyService.ts
│   │   └── fileService.ts
│   ├── models/                # 数据模型 / DAO
│   │   ├── userModel.ts
│   │   ├── bookModel.ts
│   │   ├── topicModel.ts
│   │   ├── commentModel.ts
│   │   └── historyModel.ts
│   ├── routes/                # 路由定义
│   │   ├── index.ts           # 路由聚合
│   │   ├── authRoutes.ts
│   │   ├── userRoutes.ts
│   │   ├── bookRoutes.ts
│   │   ├── topicRoutes.ts
│   │   ├── commentRoutes.ts
│   │   ├── historyRoutes.ts
│   │   └── adminRoutes.ts
│   ├── middleware/            # 中间件
│   │   ├── auth.ts            # JWT 认证
│   │   ├── errorHandler.ts    # 全局错误处理
│   │   ├── validator.ts       # 请求校验
│   │   ├── rateLimiter.ts     # 限流
│   │   └── upload.ts          # 文件上传
│   ├── utils/                 # 工具函数
│   │   ├── password.ts        # 密码工具
│   │   ├── token.ts           # JWT 工具
│   │   ├── response.ts        # 统一响应格式
│   │   └── logger.ts          # 日志工具
│   ├── types/                 # TypeScript 类型
│   │   ├── express.d.ts       # Express 扩展类型
│   │   └── index.ts           # 通用类型
│   ├── database/              # 数据库相关
│   │   ├── init.ts            # 数据库初始化
│   │   ├── migrations/        # 迁移脚本
│   │   └── seeds/             # 种子数据
│   ├── app.ts                 # Express 应用配置
│   └── server.ts              # 服务入口
├── uploads/                   # 上传文件存储
├── logs/                      # 日志文件
├── .env                       # 环境变量
├── .env.example               # 环境变量示例
├── package.json
├── tsconfig.json
└── nodemon.json
```

### 4.3 分层架构

```
HTTP Request
     ↓
┌─────────────┐
│   Routes    │  ← 路由分发，定义 URL 和 HTTP 方法
├─────────────┤
│ Middleware  │  ← 认证、校验、限流、日志
├─────────────┤
│ Controllers │  ← 解析请求参数，调用 Service，返回响应
├─────────────┤
│  Services   │  ← 业务逻辑处理，事务管理
├─────────────┤
│   Models    │  ← 数据访问，SQL 执行
├─────────────┤
│  Database   │  ← SQLite / PostgreSQL / MySQL
└─────────────┘
```

### 4.4 中间件管道

```
Request
  → Helmet (安全头)
  → CORS (跨域)
  → Morgan (请求日志)
  → Rate Limit (限流)
  → Body Parser (JSON/URL编码)
  → JWT Auth (认证，部分路由)
  → Validator (参数校验)
  → Route Handler
  → Error Handler (错误处理)
  → Response
```

---

## 5. 数据库架构

### 5.1 数据库选型

- **开发/演示环境**：SQLite
  - 零配置，单文件存储
  - 便于快速开发和演示
- **生产环境**：PostgreSQL 或 MySQL
  - 高并发支持
  - 完善的权限管理和备份机制
  - 丰富的运维工具

### 5.2 数据库连接层设计

使用统一的 DAO 模式封装数据库操作，通过配置文件切换数据库驱动：

```typescript
// config/database.ts
import Database from 'better-sqlite3';
// 生产环境可切换为 pg 或 mysql2

const db = new Database(process.env.DB_PATH || './data/psychology.db');
db.pragma('journal_mode = WAL'); // 提升并发性能

export default db;
```

---

## 6. 部署架构

### 6.1 开发环境

```
┌─────────────┐     ┌─────────────┐
│  Vite Dev   │────→│  Express    │
│   Server    │     │   Server    │
│  (Port 5173)│     │  (Port 3001)│
└─────────────┘     └──────┬──────┘
                           │
                    ┌──────┴──────┐
                    │   SQLite    │
                    │   (File)    │
                    └─────────────┘
```

### 6.2 生产环境（单服务器）

```
┌─────────────┐
│    Nginx    │  ← 反向代理 + 静态资源 + HTTPS + Gzip
│   (Port 80/443)
└──────┬──────┘
       │
   ┌───┴───┐
   ↓       ↓
┌──────┐ ┌─────────────┐
│Static│ │   Express   │  ← PM2 进程管理
│Files │ │   Server    │
└──────┘ │  (Port 3001)│
         └──────┬──────┘
                │
         ┌──────┴──────┐
         │ PostgreSQL  │
         │  (Port 5432)│
         └─────────────┘
```

### 6.3 生产环境（容器化 / 云原生）

```
┌─────────────────────────────────────────┐
│              Kubernetes / Docker         │
│  ┌─────────┐  ┌─────────┐  ┌─────────┐ │
│  │Frontend │  │ Backend │  │  Admin  │ │
│  │  Pod    │  │  Pod    │  │  Pod    │ │
│  │  x3     │  │  x3     │  │  x2     │ │
│  └────┬────┘  └────┬────┘  └────┬────┘ │
│       └─────────────┴─────────────┘     │
│              Load Balancer (Nginx/ALB)   │
│       ┌─────────────┬─────────────┐     │
│       ↓             ↓             ↓     │
│  ┌─────────┐  ┌─────────┐  ┌─────────┐ │
│  │PostgreSQL│  │  Redis  │  │   OSS   │ │
│  │  Stateful│  │  Cache  │  │ Storage │ │
│  └─────────┘  └─────────┘  └─────────┘ │
└─────────────────────────────────────────┘
```

---

## 7. 安全设计

### 7.1 认证与授权

- **JWT Token**：Access Token (15分钟) + Refresh Token (7天)
- **密码安全**：bcrypt 哈希，salt rounds = 12
- **HTTPS**：生产环境强制 HTTPS
- **CORS**：白名单限制，禁止通配符

### 7.2 防护措施

| 威胁 | 防护措施 |
|------|----------|
| SQL 注入 | 使用参数化查询，禁止字符串拼接 SQL |
| XSS | Helmet 安全头，输出转义 |
| CSRF | JWT 存储在 httpOnly cookie 或 Authorization Header |
| 暴力破解 | express-rate-limit 限流，登录失败次数限制 |
| 文件上传 | 限制文件类型、大小，存储在非 Web 目录 |
| 敏感信息泄露 | .env 隔离，日志脱敏，错误信息不暴露堆栈 |

---

## 8. 性能优化

### 8.1 前端优化

- **代码分割**：React.lazy + Suspense 按路由懒加载
- **资源压缩**：Vite 生产构建自动压缩 JS/CSS
- **图片优化**：使用 WebP 格式，懒加载
- **缓存策略**：静态资源长期缓存，API 响应合理设置 Cache-Control

### 8.2 后端优化

- **数据库索引**：高频查询字段建立索引
- **连接池**：数据库连接复用
- **分页查询**：所有列表接口强制分页，限制最大页大小
- **Nginx 缓存**：静态资源和部分 API 响应缓存

### 8.3 数据库优化

- **WAL 模式**：SQLite 启用 WAL 提升并发
- **索引策略**：外键、搜索字段、排序字段建立索引
- **查询优化**：避免 N+1 查询，使用 JOIN 合并查询

---

## 9. 监控与日志

### 9.1 日志分级

| 级别 | 用途 |
|------|------|
| ERROR | 系统错误、异常 |
| WARN | 潜在问题、异常请求 |
| INFO | 正常业务流程 |
| DEBUG | 开发调试信息 |

### 9.2 日志内容

- 请求日志：IP、URL、Method、Status、耗时、User-Agent
- 业务日志：用户操作、关键业务节点
- 错误日志：堆栈信息、上下文数据

### 9.3 监控指标

- API 响应时间 (P50, P95, P99)
- 错误率
- 数据库查询耗时
- 活跃用户数
- 服务器资源使用率

---

## 10. 扩展性设计

### 10.1 水平扩展

- 后端服务无状态化，支持多实例部署
- 数据库读写分离（生产环境）
- 引入 Redis 缓存热点数据

### 10.2 功能扩展

- **搜索服务**：后期可接入 Elasticsearch 实现全文搜索
- **消息通知**：接入 WebSocket 实现实时通知
- **推荐系统**：基于用户行为的个性化推荐
- **内容审核**：接入 AI 审核服务过滤违规内容

---

## 11. 技术债务与演进路线

### 第一阶段（MVP）
- [x] 前端基础页面（首页、书籍、话题）
- [ ] 用户系统（注册、登录、个人中心）
- [ ] 后端 API 基础框架
- [ ] SQLite 数据库 + 基础 CRUD
- [ ] 后台管理基础功能

### 第二阶段（功能完善）
- [ ] 评论系统（嵌套回复、划词评论）
- [ ] 阅读历史和浏览记录
- [ ] 书籍文件上传和在线阅读
- [ ] 话题共同编辑
- [ ] 搜索功能优化

### 第三阶段（性能与扩展）
- [ ] 数据库迁移至 PostgreSQL
- [ ] 引入 Redis 缓存
- [ ] 引入 Elasticsearch 全文搜索
- [ ] 容器化部署
- [ ] CDN 加速
