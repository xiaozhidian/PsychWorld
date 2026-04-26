# 心理学天地 — 后端服务架构与代码组织文档

## 1. 架构概述

后端服务采用 **Node.js + Express + TypeScript** 技术栈，遵循 **分层架构** 设计原则，将业务逻辑、数据访问和 HTTP 处理分离，确保代码的可维护性、可测试性和可扩展性。

### 1.1 核心设计原则

1. **单一职责**：每个模块只负责一项功能
2. **依赖倒置**：上层依赖抽象接口，不依赖具体实现
3. **开闭原则**：对扩展开放，对修改关闭
4. **DRY 原则**：避免重复代码
5. **防御式编程**：参数校验、错误处理、边界条件检查

---

## 2. 项目目录结构

```
psychology-api/
├── src/
│   ├── config/                    # 配置文件
│   │   ├── database.ts            # 数据库连接与配置
│   │   ├── env.ts                 # 环境变量解析与校验
│   │   └── constants.ts           # 业务常量定义
│   │
│   ├── controllers/               # 控制器层（HTTP 请求处理）
│   │   ├── authController.ts      # 认证相关接口
│   │   ├── userController.ts      # 用户相关接口
│   │   ├── bookController.ts      # 书籍相关接口
│   │   ├── topicController.ts     # 话题相关接口
│   │   ├── commentController.ts   # 评论相关接口
│   │   ├── historyController.ts   # 历史记录接口
│   │   └── adminController.ts     # 管理员接口
│   │
│   ├── services/                  # 服务层（业务逻辑）
│   │   ├── authService.ts         # 认证业务逻辑
│   │   ├── userService.ts         # 用户业务逻辑
│   │   ├── bookService.ts         # 书籍业务逻辑
│   │   ├── topicService.ts        # 话题业务逻辑
│   │   ├── commentService.ts      # 评论业务逻辑
│   │   ├── historyService.ts      # 历史记录业务逻辑
│   │   └── fileService.ts         # 文件处理业务逻辑
│   │
│   ├── models/                    # 数据模型层（DAO）
│   │   ├── userModel.ts           # 用户数据访问
│   │   ├── bookModel.ts           # 书籍数据访问
│   │   ├── topicModel.ts          # 话题数据访问
│   │   ├── commentModel.ts        # 评论数据访问
│   │   └── historyModel.ts        # 历史记录数据访问
│   │
│   ├── routes/                    # 路由定义
│   │   ├── index.ts               # 路由聚合与前缀配置
│   │   ├── authRoutes.ts          # 认证路由
│   │   ├── userRoutes.ts          # 用户路由
│   │   ├── bookRoutes.ts          # 书籍路由
│   │   ├── topicRoutes.ts         # 话题路由
│   │   ├── commentRoutes.ts       # 评论路由
│   │   ├── historyRoutes.ts       # 历史记录路由
│   │   └── adminRoutes.ts         # 管理员路由
│   │
│   ├── middleware/                # 中间件
│   │   ├── auth.ts                # JWT 认证中间件
│   │   ├── errorHandler.ts        # 全局错误处理中间件
│   │   ├── validator.ts           # 请求参数校验中间件
│   │   ├── rateLimiter.ts         # 限流中间件
│   │   ├── upload.ts              # 文件上传中间件
│   │   └── logger.ts              # 请求日志中间件
│   │
│   ├── utils/                     # 工具函数
│   │   ├── password.ts            # 密码哈希与校验
│   │   ├── token.ts               # JWT 生成与校验
│   │   ├── response.ts            # 统一响应封装
│   │   ├── logger.ts              # 日志工具（Winston）
│   │   ├── pagination.ts          # 分页工具
│   │   └── validate.ts            # 通用校验函数
│   │
│   ├── types/                     # TypeScript 类型定义
│   │   ├── express.d.ts           # Express 扩展类型声明
│   │   ├── user.ts                # 用户相关类型
│   │   ├── book.ts                # 书籍相关类型
│   │   ├── topic.ts               # 话题相关类型
│   │   ├── comment.ts             # 评论相关类型
│   │   └── index.ts               # 通用类型导出
│   │
│   ├── database/                  # 数据库相关
│   │   ├── init.ts                # 数据库初始化脚本
│   │   ├── connection.ts          # 数据库连接管理
│   │   ├── migrations/            # 数据库迁移脚本
│   │   │   ├── 001_init.sql
│   │   │   ├── 002_add_indexes.sql
│   │   │   └── 003_add_triggers.sql
│   │   └── seeds/                 # 种子数据
│   │       ├── users.sql
│   │       ├── categories.sql
│   │       └── books.sql
│   │
│   ├── app.ts                     # Express 应用配置
│   └── server.ts                  # 服务入口文件
│
├── uploads/                       # 上传文件存储目录
│   ├── books/                     # 书籍文件
│   └── avatars/                   # 用户头像
│
├── logs/                          # 日志文件目录
│   ├── access.log                 # 访问日志
│   ├── error.log                  # 错误日志
│   └── app.log                    # 应用日志
│
├── tests/                         # 测试文件
│   ├── unit/                      # 单元测试
│   ├── integration/               # 集成测试
│   └── setup.ts                   # 测试环境配置
│
├── .env                           # 环境变量（不提交到版本控制）
├── .env.example                   # 环境变量示例
├── .eslintrc.js                   # ESLint 配置
├── .prettierrc                    # Prettier 配置
├── jest.config.js                 # Jest 测试配置
├── nodemon.json                   # Nodemon 配置
├── package.json
├── tsconfig.json
└── README.md
```

---

## 3. 分层架构详解

### 3.1 分层架构图

```
┌─────────────────────────────────────────────────────────────┐
│                        HTTP Request                          │
└───────────────────────────┬─────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│  Routes Layer（路由层）                                       │
│  - 定义 URL 路径和 HTTP 方法                                   │
│  - 将请求分发到对应的 Controller                              │
│  - 不处理业务逻辑                                              │
└───────────────────────────┬─────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│  Middleware Layer（中间件层）                                  │
│  - Auth: JWT 认证校验                                         │
│  - Validator: 请求参数格式校验                                 │
│  - RateLimiter: 请求频率限制                                   │
│  - Logger: 请求日志记录                                        │
│  - ErrorHandler: 全局错误捕获                                  │
└───────────────────────────┬─────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│  Controller Layer（控制器层）                                  │
│  - 解析 HTTP 请求参数（query / body / params）                 │
│  - 调用 Service 层处理业务逻辑                                  │
│  - 封装响应数据，返回 HTTP Response                            │
│  - 不直接操作数据库                                            │
└───────────────────────────┬─────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│  Service Layer（服务层）                                       │
│  - 核心业务逻辑处理                                            │
│  - 数据校验与转换                                              │
│  - 事务管理（多个数据库操作的原子性）                           │
│  - 调用 Model 层进行数据持久化                                  │
│  - 不直接处理 HTTP 请求/响应                                   │
└───────────────────────────┬─────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│  Model Layer（模型层 / DAO 层）                                │
│  - 执行 SQL 查询                                              │
│  - 数据映射与转换                                              │
│  - 封装数据库操作细节                                          │
│  - 不处理业务逻辑                                              │
└───────────────────────────┬─────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│  Database Layer（数据库层）                                    │
│  - SQLite / PostgreSQL / MySQL                               │
└─────────────────────────────────────────────────────────────┘
```

### 3.2 各层职责说明

#### 路由层 (Routes)

```typescript
// routes/bookRoutes.ts
import { Router } from 'express';
import { getBooks, getBookById, createBook } from '../controllers/bookController';
import { authenticate, requireAdmin } from '../middleware/auth';
import { validateCreateBook } from '../middleware/validator';

const router = Router();

router.get('/', getBooks);
router.get('/:id', getBookById);
router.post('/', authenticate, requireAdmin, validateCreateBook, createBook);

export default router;
```

**职责**：
- 定义 API 端点
- 配置中间件管道
- 将请求映射到控制器方法

---

#### 中间件层 (Middleware)

```typescript
// middleware/auth.ts
import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../utils/token';

export const authenticate = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, code: 401001, message: '未提供认证信息' });
  }
  
  const token = authHeader.substring(7);
  
  try {
    const decoded = verifyToken(token);
    req.user = decoded;  // 将用户信息附加到请求对象
    next();
  } catch (error) {
    return res.status(401).json({ success: false, code: 401002, message: 'Token 已过期或无效' });
  }
};

export const requireAdmin = (req: Request, res: Response, next: NextFunction) => {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ success: false, code: 403001, message: '无权限访问' });
  }
  next();
};
```

**职责**：
- 认证与授权校验
- 请求参数校验
- 限流控制
- 日志记录
- 错误捕获

---

#### 控制器层 (Controller)

```typescript
// controllers/bookController.ts
import { Request, Response, NextFunction } from 'express';
import * as bookService from '../services/bookService';
import { successResponse, errorResponse } from '../utils/response';

export const getBooks = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { categoryId, search, page = '1', pageSize = '20', sortBy, sortOrder } = req.query;
    
    const result = await bookService.getBooks({
      categoryId: categoryId ? parseInt(categoryId as string) : undefined,
      search: search as string,
      page: parseInt(page as string),
      pageSize: parseInt(pageSize as string),
      sortBy: sortBy as string,
      sortOrder: sortOrder as 'asc' | 'desc'
    });
    
    res.json(successResponse(result, '获取成功'));
  } catch (error) {
    next(error);
  }
};

export const getBookById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;  // 可能为 undefined（未登录用户）
    
    const book = await bookService.getBookById(parseInt(id), userId);
    
    if (!book) {
      return res.status(404).json(errorResponse(404002, '书籍不存在'));
    }
    
    res.json(successResponse(book, '获取成功'));
  } catch (error) {
    next(error);
  }
};
```

**职责**：
- 解析请求参数
- 调用 Service 层
- 处理 HTTP 响应
- 错误传递给全局错误处理中间件

---

#### 服务层 (Service)

```typescript
// services/bookService.ts
import * as bookModel from '../models/bookModel';
import * as historyModel from '../models/historyModel';
import { BookListParams, BookListResult, BookDetail } from '../types/book';

export const getBooks = async (params: BookListParams): Promise<BookListResult> => {
  const { list, total } = await bookModel.findBooks(params);
  
  const totalPages = Math.ceil(total / params.pageSize);
  
  return {
    list,
    pagination: {
      page: params.page,
      pageSize: params.pageSize,
      total,
      totalPages,
      hasNext: params.page < totalPages,
      hasPrev: params.page > 1
    }
  };
};

export const getBookById = async (id: number, userId?: number): Promise<BookDetail | null> => {
  const book = await bookModel.findBookById(id);
  
  if (!book) {
    return null;
  }
  
  // 异步记录浏览历史（不阻塞主流程）
  if (userId) {
    historyModel.recordBrowsing({
      userId,
      targetType: 'book',
      targetId: id,
      pageType: 'book_detail',
      title: book.title
    }).catch(err => {
      logger.warn('记录浏览历史失败', { error: err.message, userId, bookId: id });
    });
  }
  
  // 增加浏览计数
  bookModel.incrementViews(id).catch(() => {});
  
  return book;
};
```

**职责**：
- 核心业务逻辑
- 数据校验与转换
- 多模型事务协调
- 调用 Model 层进行数据操作

---

#### 模型层 (Model)

```typescript
// models/bookModel.ts
import db from '../config/database';
import { Book, BookListParams, BookDetail } from '../types/book';

export const findBooks = async (params: BookListParams): Promise<{ list: Book[]; total: number }> => {
  const { categoryId, search, page, pageSize, sortBy = 'created_at', sortOrder = 'desc' } = params;
  
  const conditions: string[] = ['b.status = ?'];
  const values: any[] = ['published'];
  
  if (categoryId) {
    conditions.push('b.category_id = ?');
    values.push(categoryId);
  }
  
  if (search) {
    conditions.push('(b.title LIKE ? OR b.author LIKE ? OR b.tags LIKE ?)');
    const searchPattern = `%${search}%`;
    values.push(searchPattern, searchPattern, searchPattern);
  }
  
  const whereClause = conditions.join(' AND ');
  
  // 查询总数
  const countStmt = db.prepare(`
    SELECT COUNT(*) as total FROM books b WHERE ${whereClause}
  `);
  const { total } = countStmt.get(...values) as { total: number };
  
  // 查询列表
  const offset = (page - 1) * pageSize;
  const sortColumn = ['created_at', 'views_count', 'title'].includes(sortBy) ? sortBy : 'created_at';
  const order = sortOrder === 'asc' ? 'ASC' : 'DESC';
  
  const listStmt = db.prepare(`
    SELECT 
      b.id, b.title, b.author, b.era, b.description, 
      b.cover_image, b.tags, b.views_count, b.created_at,
      c.id as category_id, c.name as category_name
    FROM books b
    LEFT JOIN book_categories c ON b.category_id = c.id
    WHERE ${whereClause}
    ORDER BY b.${sortColumn} ${order}
    LIMIT ? OFFSET ?
  `);
  
  const list = listStmt.all(...values, pageSize, offset) as Book[];
  
  return { list, total };
};

export const findBookById = async (id: number): Promise<BookDetail | null> => {
  const stmt = db.prepare(`
    SELECT 
      b.*,
      c.id as category_id, c.name as category_name
    FROM books b
    LEFT JOIN book_categories c ON b.category_id = c.id
    WHERE b.id = ? AND b.status = 'published'
  `);
  
  const book = stmt.get(id) as BookDetail | undefined;
  return book || null;
};

export const incrementViews = async (id: number): Promise<void> => {
  const stmt = db.prepare('UPDATE books SET views_count = views_count + 1 WHERE id = ?');
  stmt.run(id);
};
```

**职责**：
- 执行 SQL 查询
- 参数绑定（防止 SQL 注入）
- 数据映射
- 封装数据库操作细节

---

## 4. 核心模块设计

### 4.1 认证模块

```
authController.ts
    ↓
authService.ts
    ↓
userModel.ts
    ↓
users 表
```

**认证流程**：

```
注册请求
  → 校验参数格式
  → 检查用户名/邮箱是否已存在
  → bcrypt 哈希密码
  → 写入 users 表
  → 生成 JWT Token
  → 返回 Token + 用户信息

登录请求
  → 校验参数格式
  → 查询用户（按邮箱或用户名）
  → bcrypt 校验密码
  → 检查账号状态
  → 生成 JWT Token + Refresh Token
  → 更新 last_login_at
  → 返回 Token + 用户信息

Token 刷新
  → 校验 Refresh Token
  → 生成新的 Access Token
  → 返回新 Token
```

---

### 4.2 书籍模块

```
bookController.ts
    ↓
bookService.ts
    ↓
bookModel.ts + bookCategoryModel.ts + fileModel.ts
    ↓
books 表 + book_categories 表 + book_files 表
```

**核心功能**：
- 书籍列表查询（支持分类筛选、搜索、排序、分页）
- 书籍详情查询（关联分类、文件、相关书籍）
- 书籍 CRUD（管理员）
- 文件上传/下载

---

### 4.3 话题模块

```
topicController.ts
    ↓
topicService.ts
    ↓
topicModel.ts + tagModel.ts + collaboratorModel.ts + revisionModel.ts
    ↓
topics 表 + tags 表 + topic_tags 表 + topic_collaborators 表 + topic_revisions 表
```

**核心功能**：
- 话题列表查询（支持标签筛选、搜索、多种排序）
- 话题详情查询
- 话题 CRUD
- 标签管理（自动创建/关联）
- 协作者管理
- 版本历史记录
- 点赞功能

---

### 4.4 评论模块

```
commentController.ts
    ↓
commentService.ts
    ↓
commentModel.ts + topicModel.ts
    ↓
comments 表 + topics 表
```

**核心功能**：
- 评论列表查询（支持嵌套回复）
- 发表评论（支持划词评论）
- 删除评论
- 点赞功能
- 自动更新话题评论数

---

### 4.5 历史记录模块

```
historyController.ts
    ↓
historyService.ts
    ↓
historyModel.ts
    ↓
reading_history 表 + browsing_history 表
```

**核心功能**：
- 阅读历史记录与查询
- 浏览历史记录与查询
- 阅读进度更新
- 历史数据清理

---

## 5. 数据库连接管理

### 5.1 连接配置

```typescript
// config/database.ts
import Database from 'better-sqlite3';
import path from 'path';

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '../../data/psychology.db');

const db = new Database(DB_PATH);

// 启用 WAL 模式，提升并发性能
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// 生产环境可配置连接池
export default db;
```

### 5.2 数据库初始化

```typescript
// database/init.ts
import fs from 'fs';
import path from 'path';
import db from '../config/database';

export const initDatabase = () => {
  const schemaPath = path.join(__dirname, 'migrations/001_init.sql');
  const schema = fs.readFileSync(schemaPath, 'utf-8');
  
  // 按分号分割并执行每个 SQL 语句
  const statements = schema.split(';').filter(s => s.trim());
  
  db.transaction(() => {
    for (const statement of statements) {
      db.exec(statement);
    }
  })();
  
  console.log('数据库初始化完成');
};

export const seedDatabase = () => {
  const seedsDir = path.join(__dirname, 'seeds');
  const seedFiles = fs.readdirSync(seedsDir).sort();
  
  db.transaction(() => {
    for (const file of seedFiles) {
      const sql = fs.readFileSync(path.join(seedsDir, file), 'utf-8');
      db.exec(sql);
    }
  })();
  
  console.log('种子数据导入完成');
};
```

---

## 6. 错误处理机制

### 6.1 自定义错误类

```typescript
// utils/errors.ts
export class AppError extends Error {
  public code: number;
  public statusCode: number;
  public errors?: Array<{ field: string; message: string }>;
  
  constructor(message: string, statusCode: number, code: number, errors?: Array<{ field: string; message: string }>) {
    super(message);
    this.code = code;
    this.statusCode = statusCode;
    this.errors = errors;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(errors: Array<{ field: string; message: string }>) {
    super('参数校验失败', 400, 400002, errors);
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string) {
    super(`${resource}不存在`, 404, 404001);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = '未认证') {
    super(message, 401, 401001);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = '无权限') {
    super(message, 403, 403001);
  }
}
```

### 6.2 全局错误处理中间件

```typescript
// middleware/errorHandler.ts
import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/errors';
import logger from '../utils/logger';

export const errorHandler = (err: Error, req: Request, res: Response, next: NextFunction) => {
  if (err instanceof AppError) {
    logger.warn('业务错误', {
      code: err.code,
      message: err.message,
      path: req.path,
      method: req.method
    });
    
    return res.status(err.statusCode).json({
      success: false,
      code: err.code,
      message: err.message,
      errors: err.errors,
      timestamp: new Date().toISOString()
    });
  }
  
  // 未知错误
  logger.error('服务器错误', {
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method
  });
  
  res.status(500).json({
    success: false,
    code: 500001,
    message: '服务器内部错误',
    timestamp: new Date().toISOString()
  });
};
```

---

## 7. 日志系统

### 7.1 Winston 配置

```typescript
// utils/logger.ts
import winston from 'winston';
import path from 'path';

const logDir = path.join(__dirname, '../../logs');

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'psychology-api' },
  transports: [
    // 错误日志
    new winston.transports.File({
      filename: path.join(logDir, 'error.log'),
      level: 'error'
    }),
    // 应用日志
    new winston.transports.File({
      filename: path.join(logDir, 'app.log')
    })
  ]
});

// 开发环境输出到控制台
if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.combine(
      winston.format.colorize(),
      winston.format.simple()
    )
  }));
}

export default logger;
```

### 7.2 日志分级

| 级别 | 用途 | 示例 |
|------|------|------|
| ERROR | 系统错误、异常 | 数据库连接失败、未捕获异常 |
| WARN | 潜在问题 | 参数校验失败、频繁请求 |
| INFO | 正常业务流程 | 用户登录、资源创建 |
| DEBUG | 开发调试 | SQL 查询详情、变量值 |

---

## 8. 安全设计

### 8.1 密码安全

```typescript
// utils/password.ts
import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 12;

export const hashPassword = async (password: string): Promise<string> => {
  return bcrypt.hash(password, SALT_ROUNDS);
};

export const comparePassword = async (password: string, hash: string): Promise<boolean> => {
  return bcrypt.compare(password, hash);
};
```

### 8.2 JWT 管理

```typescript
// utils/token.ts
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
const JWT_EXPIRES_IN = '15m';
const REFRESH_EXPIRES_IN = '7d';

export interface TokenPayload {
  userId: number;
  username: string;
  role: string;
}

export const generateToken = (payload: TokenPayload): string => {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
};

export const generateRefreshToken = (payload: TokenPayload): string => {
  return jwt.sign({ userId: payload.userId }, JWT_SECRET, { expiresIn: REFRESH_EXPIRES_IN });
};

export const verifyToken = (token: string): TokenPayload => {
  return jwt.verify(token, JWT_SECRET) as TokenPayload;
};
```

### 8.3 请求限流

```typescript
// middleware/rateLimiter.ts
import rateLimit from 'express-rate-limit';

export const loginLimiter = rateLimit({
  windowMs: 60 * 1000,  // 1 分钟
  max: 5,               // 最多 5 次
  message: { success: false, code: 429001, message: '请求过于频繁，请稍后再试' },
  standardHeaders: true,
  legacyHeaders: false
});

export const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  message: { success: false, code: 429001, message: '请求过于频繁' }
});
```

---

## 9. 文件上传

### 9.1 Multer 配置

```typescript
// middleware/upload.ts
import multer from 'multer';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, '../../uploads/books');
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

const fileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowedTypes = ['application/pdf', 'application/epub+zip'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('不支持的文件类型'));
  }
};

export const uploadBookFile = multer({
  storage,
  fileFilter,
  limits: { fileSize: 100 * 1024 * 1024 }  // 100MB
});
```

---

## 10. 启动流程

```typescript
// server.ts
import app from './app';
import { initDatabase } from './database/init';
import logger from './utils/logger';

const PORT = process.env.PORT || 3001;

// 初始化数据库
initDatabase();

// 启动服务
app.listen(PORT, () => {
  logger.info(`服务器启动成功，监听端口 ${PORT}`);
  console.log(`🚀 服务器运行在 http://localhost:${PORT}`);
});
```

```typescript
// app.ts
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import routes from './routes';
import { errorHandler } from './middleware/errorHandler';

const app = express();

// 安全中间件
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));

// 日志中间件
app.use(morgan('combined'));

// 解析中间件
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// 静态文件
app.use('/uploads', express.static('uploads'));

// API 路由
app.use('/api', routes);

// 健康检查
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 全局错误处理
app.use(errorHandler);

export default app;
```

---

## 11. 测试策略

### 11.1 测试目录结构

```
tests/
├── unit/                          # 单元测试
│   ├── services/
│   │   ├── authService.test.ts
│   │   └── bookService.test.ts
│   ├── utils/
│   │   ├── password.test.ts
│   │   └── token.test.ts
│   └── models/
│       └── userModel.test.ts
├── integration/                   # 集成测试
│   ├── auth.test.ts
│   ├── books.test.ts
│   └── topics.test.ts
├── fixtures/                      # 测试数据
│   ├── users.json
│   └── books.json
└── setup.ts                       # 测试环境配置
```

### 11.2 测试示例

```typescript
// tests/unit/services/authService.test.ts
import { register } from '../../../src/services/authService';
import * as userModel from '../../../src/models/userModel';

jest.mock('../../../src/models/userModel');

describe('authService.register', () => {
  it('应该成功注册新用户', async () => {
    const mockCreateUser = jest.spyOn(userModel, 'createUser').mockResolvedValue({
      id: 1,
      username: 'testuser',
      email: 'test@example.com'
    } as any);
    
    const result = await register({
      username: 'testuser',
      email: 'test@example.com',
      password: 'TestPass123!'
    });
    
    expect(result.user).toBeDefined();
    expect(result.accessToken).toBeDefined();
    expect(mockCreateUser).toHaveBeenCalled();
  });
});
```

---

## 12. 部署配置

### 12.1 PM2 配置

```javascript
// ecosystem.config.js
module.exports = {
  apps: [{
    name: 'psychology-api',
    script: './dist/server.js',
    instances: 'max',  // 根据 CPU 核心数启动多个实例
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 3001
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss',
    merge_logs: true,
    max_memory_restart: '500M'
  }]
};
```

### 12.2 Nginx 配置

```nginx
server {
    listen 80;
    server_name psychology.example.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name psychology.example.com;

    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;

    # 静态资源（前端构建产物）
    location / {
        root /var/www/psychology-site/dist;
        try_files $uri $uri/ /index.html;
        expires 30d;
    }

    # API 代理
    location /api/ {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # 上传文件
    location /uploads/ {
        alias /var/www/psychology-api/uploads/;
        expires 30d;
    }

    # Gzip 压缩
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml;
}
```

---

## 13. 开发规范

### 13.1 代码风格

- 使用 TypeScript 严格模式
- 接口命名使用 PascalCase
- 函数和变量使用 camelCase
- 常量使用 UPPER_SNAKE_CASE
- 文件命名使用 camelCase

### 13.2 Git 提交规范

```
feat: 新功能
fix: 修复 bug
docs: 文档更新
style: 代码格式调整
refactor: 重构
test: 测试相关
chore: 构建/工具相关
```

### 13.3 API 版本管理

- 当前版本：v1
- URL 前缀：`/api/`
- 未来版本：`/api/v2/`

---

## 14. 性能优化建议

### 14.1 数据库优化

- 高频查询字段建立索引
- 使用参数化查询防止 SQL 注入
- 大表分页查询避免 OFFSET 过大
- 定期分析和优化查询计划

### 14.2 应用优化

- 启用 Gzip 压缩
- 使用 CDN 加速静态资源
- 合理设置缓存策略
- 数据库连接复用

### 14.3 监控指标

- API 响应时间 (P50, P95, P99)
- 数据库查询耗时
- 错误率
- 并发连接数
- 内存使用率

---

## 15. 附录

### 15.1 环境变量清单

| 变量名 | 必填 | 默认值 | 说明 |
|--------|------|--------|------|
| NODE_ENV | 是 | development | 运行环境 |
| PORT | 否 | 3001 | 服务端口 |
| DB_PATH | 否 | ./data/psychology.db | SQLite 数据库路径 |
| JWT_SECRET | 是 | - | JWT 密钥 |
| JWT_EXPIRES_IN | 否 | 15m | Access Token 有效期 |
| REFRESH_EXPIRES_IN | 否 | 7d | Refresh Token 有效期 |
| FRONTEND_URL | 否 | http://localhost:5173 | 前端地址 |
| LOG_LEVEL | 否 | info | 日志级别 |
| MAX_UPLOAD_SIZE | 否 | 104857600 | 最大上传文件大小（字节） |

### 15.2 依赖清单

```json
{
  "dependencies": {
    "express": "^4.18.2",
    "better-sqlite3": "^9.0.0",
    "bcryptjs": "^2.4.3",
    "jsonwebtoken": "^9.0.2",
    "multer": "^1.4.5-lts.1",
    "helmet": "^7.1.0",
    "cors": "^2.8.5",
    "morgan": "^1.10.0",
    "winston": "^3.11.0",
    "express-rate-limit": "^7.1.0",
    "joi": "^17.11.0",
    "dotenv": "^16.3.1",
    "uuid": "^9.0.0"
  },
  "devDependencies": {
    "@types/express": "^4.17.21",
    "@types/bcryptjs": "^2.4.6",
    "@types/jsonwebtoken": "^9.0.5",
    "@types/multer": "^1.4.11",
    "@types/morgan": "^1.9.9",
    "@types/uuid": "^9.0.7",
    "@types/node": "^20.10.0",
    "typescript": "^5.3.0",
    "ts-node": "^10.9.0",
    "nodemon": "^3.0.0",
    "jest": "^29.7.0",
    "@types/jest": "^29.5.0",
    "ts-jest": "^29.1.0",
    "eslint": "^8.54.0",
    "@typescript-eslint/eslint-plugin": "^6.12.0",
    "@typescript-eslint/parser": "^6.12.0"
  }
}
```

### 15.3 数据库迁移命令

```bash
# 初始化数据库
npm run db:init

# 运行迁移
npm run db:migrate

# 导入种子数据
npm run db:seed

# 重置数据库
npm run db:reset
```

### 15.4 常用脚本

```bash
# 开发模式
npm run dev

# 构建
npm run build

# 生产模式
npm run start

# 运行测试
npm run test

# 运行测试（带覆盖率）
npm run test:coverage

# 代码检查
npm run lint

# 代码格式化
npm run format
```