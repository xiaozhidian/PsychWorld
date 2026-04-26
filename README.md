# 心理学天地 - Psychology Site

一个开放的心理学知识共享平台，支持心理学典籍浏览、话题讨论、共同编辑等功能。

## 功能特性

- **心理学典籍**: 浏览古今中外心理学经典著作
- **话题讨论**: 发表话题，多人协作编辑，评论互动
- **用户系统**: 注册登录、个人中心、阅读历史、浏览记录
- **权限管理**: 话题创建者可设置协作者权限（查看/编辑/删除）
- **版本历史**: 话题编辑自动保存历史版本
- **后台管理**: 管理员可管理书籍、话题、用户和系统设置

## 技术栈

- **前端**: React 18 + TypeScript + Tailwind CSS + Vite
- **后端**: Node.js + Express + TypeScript
- **数据库**: SQLite (better-sqlite3)
- **认证**: JWT Token

## 快速开始

### Windows

```bash
# 双击运行 setup.bat，或命令行执行:
setup.bat
```

### Linux / macOS

```bash
# 赋予执行权限并运行
chmod +x setup.sh
./setup.sh
```

### 手动安装

```bash
# 1. 安装所有依赖
npm run install:all

# 2. 初始化数据库
cd psychology-api
npm run db:init
npm run db:seed

# 3. 启动开发服务器
npm run dev
```

## 启动项目

```bash
# 同时启动前后端（推荐）
npm run dev

# 只启动后端 API
npm run dev:api

# 只启动前端
npm run dev:frontend
```

访问地址:
- 前端: http://localhost:5173
- 后端 API: http://localhost:3001

## 默认账号

| 角色 | 用户名 | 密码 |
|------|--------|------|
| 管理员 | admin | admin123456 |
| 演示用户 | demo | demo123456 |

## 项目结构

```
Psychology/
├── psychology-site/          # 前端项目
│   ├── src/
│   │   ├── components/       # 组件
│   │   ├── pages/            # 页面
│   │   ├── services/         # API 服务
│   │   ├── context/          # React Context
│   │   └── data/             # 静态数据
│   └── package.json
├── psychology-api/           # 后端项目
│   ├── src/
│   │   ├── routes/           # API 路由
│   │   ├── middleware/       # 中间件
│   │   ├── database/         # 数据库
│   │   └── utils/            # 工具函数
│   └── package.json
├── doc/                      # 文档
│   ├── architecture.md       # 架构设计
│   ├── database-schema.md    # 数据库设计
│   ├── api-design.md         # API 设计
│   └── backend-structure.md  # 后端架构
├── setup.bat                 # Windows 一键安装
├── setup.sh                  # Linux/macOS 一键安装
└── package.json              # 根项目配置
```

## API 文档

启动后端服务后访问: http://localhost:3001/api/health

主要 API 端点:

- `POST /api/auth/register` - 注册
- `POST /api/auth/login` - 登录
- `GET /api/books` - 获取书籍列表
- `GET /api/topics` - 获取话题列表
- `POST /api/topics` - 创建话题
- `GET /api/admin/dashboard` - 管理仪表盘

## 跨平台部署

### Windows

```bash
# 开发模式
npm run dev

# 生产构建
npm run build
npm start
```

### Linux / macOS

```bash
# 与 Windows 相同命令
npm run dev
npm run build
npm start
```

### Docker (可选)

```bash
# 构建镜像
docker build -t psychology-site .

# 运行容器
docker run -p 3001:3001 -p 5173:5173 psychology-site
```

## 数据库迁移

SQLite 数据库文件位于 `psychology-api/data/psychology.db`，可直接复制迁移。

```bash
# 备份数据库
cp psychology-api/data/psychology.db backup.db

# 重置数据库
rm psychology-api/data/psychology.db
npm run db:init
npm run db:seed
```

## 开发规范

- 使用 TypeScript 严格模式
- 接口命名使用 PascalCase
- 函数和变量使用 camelCase
- Git 提交遵循 conventional commits

## 许可证

MIT License
