# 心理学天地 — 数据库Schema设计文档

## 1. 设计原则

1. **兼容性优先**：Schema 设计同时兼容 SQLite、PostgreSQL、MySQL，便于从演示环境迁移到生产环境
2. **命名规范**：表名使用小写下划线，字段名使用小写下划线，主键统一为 `id`
3. **时间戳**：所有表包含 `created_at` 和 `updated_at` 字段
4. **软删除**：关键业务表使用 `deleted_at` 实现软删除，保留数据可追溯性
5. **外键约束**：使用外键保证数据完整性，同时建立索引提升查询性能
6. **字符集**：统一使用 UTF-8，支持中文和特殊符号

---

## 2. 实体关系图 (ER Diagram)

```
┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│     users       │       │  reading_history│       │browsing_history │
├─────────────────┤       ├─────────────────┤       ├─────────────────┤
│ id (PK)         │◄──────│ user_id (FK)    │       │ user_id (FK)    │◄────┐
│ username        │       │ book_id (FK)    │──────►│ book_id (FK)    │     │
│ email           │       │ read_at         │       │ topic_id (FK)   │─────┘
│ password_hash   │       │ progress        │       │ visited_at      │
│ avatar          │       │ duration        │       │ page_type       │
│ role            │       │ created_at      │       │ created_at      │
│ status          │       └─────────────────┘       └─────────────────┘
│ created_at      │
│ updated_at      │
└────────┬────────┘
         │
         │ 1:N
         ▼
┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│     topics      │       │  topic_revisions│       │    comments     │
├─────────────────┤       ├─────────────────┤       ├─────────────────┤
│ id (PK)         │◄──────│ topic_id (FK)   │       │ topic_id (FK)   │◄────┐
│ author_id (FK)  │       │ editor_id (FK)  │◄──────│ parent_id (FK)  │─────┤
│ title           │       │ content         │       │ author_id (FK)  │◄────┘
│ summary         │       │ edit_summary    │       │ content         │
│ content         │       │ version         │       │ highlight_text  │
│ status          │       │ created_at      │       │ likes_count     │
│ views_count     │       └─────────────────┘       │ created_at      │
│ likes_count     │                                 └─────────────────┘
│ comments_count  │
│ is_collaborative│
│ created_at      │
│ updated_at      │
└────────┬────────┘
         │
         │ N:M (通过 topic_tags)
         ▼
┌─────────────────┐
│      tags       │
├─────────────────┤
│ id (PK)         │
│ name            │
│ category        │
│ usage_count     │
│ created_at      │
└─────────────────┘

┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│  book_categories│       │     books       │       │  book_files     │
├─────────────────┤       ├─────────────────┤       ├─────────────────┤
│ id (PK)         │◄──────│ category_id (FK)│◄──────│ book_id (FK)    │
│ name            │       │ title           │       │ file_name       │
│ description     │       │ author          │       │ file_path       │
│ icon            │       │ era             │       │ file_size       │
│ sort_order      │       │ description     │       │ file_type       │
│ created_at      │       │ content         │       │ upload_time     │
└─────────────────┘       │ cover_image     │       │ created_at      │
                          │ tags            │       └─────────────────┘
                          │ status          │
                          │ views_count     │
                          │ created_at      │
                          │ updated_at      │
                          └─────────────────┘

┌─────────────────┐
│    admins       │
├─────────────────┤
│ id (PK)         │
│ user_id (FK)    │◄──── 与 users 表关联
│ permissions     │
│ last_login      │
│ login_ip        │
│ created_at      │
│ updated_at      │
└─────────────────┘

┌─────────────────┐
│  topic_collaborators  │
├─────────────────┤
│ id (PK)         │
│ topic_id (FK)   │◄──── 与 topics 表关联
│ user_id (FK)    │◄──── 与 users 表关联
│ role            │      (editor / viewer)
│ joined_at       │
│ created_at      │
└─────────────────┘

┌─────────────────┐
│  user_favorites │
├─────────────────┤
│ id (PK)         │
│ user_id (FK)    │◄──── 与 users 表关联
│ target_type     │      (book / topic)
│ target_id       │
│ created_at      │
└─────────────────┘
```

---

## 3. 数据表详细设计

### 3.1 用户表 (users)

存储平台注册用户的基本信息。

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | 用户唯一标识 |
| username | VARCHAR(50) | NOT NULL, UNIQUE | 用户名 |
| email | VARCHAR(100) | NOT NULL, UNIQUE | 邮箱地址 |
| password_hash | VARCHAR(255) | NOT NULL | bcrypt 加密后的密码 |
| avatar | VARCHAR(255) | DEFAULT NULL | 头像 URL |
| bio | TEXT | DEFAULT NULL | 个人简介 |
| role | VARCHAR(20) | NOT NULL DEFAULT 'user' | 角色：user / moderator / admin |
| status | VARCHAR(20) | NOT NULL DEFAULT 'active' | 状态：active / banned / inactive |
| email_verified | BOOLEAN | NOT NULL DEFAULT 0 | 邮箱是否验证 |
| last_login_at | DATETIME | DEFAULT NULL | 最后登录时间 |
| created_at | DATETIME | NOT NULL DEFAULT CURRENT_TIMESTAMP | 创建时间 |
| updated_at | DATETIME | NOT NULL DEFAULT CURRENT_TIMESTAMP | 更新时间 |

**索引**：
- `idx_users_username` (username)
- `idx_users_email` (email)
- `idx_users_role` (role)
- `idx_users_status` (status)

---

### 3.2 管理员表 (admins)

存储管理员专属信息和权限配置。

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | 管理员唯一标识 |
| user_id | INTEGER | NOT NULL, UNIQUE, FOREIGN KEY → users.id | 关联用户 |
| permissions | JSON / TEXT | NOT NULL DEFAULT '{}' | 权限配置 JSON |
| is_super | BOOLEAN | NOT NULL DEFAULT 0 | 是否超级管理员 |
| last_login_at | DATETIME | DEFAULT NULL | 最后登录时间 |
| last_login_ip | VARCHAR(45) | DEFAULT NULL | 最后登录 IP |
| login_count | INTEGER | NOT NULL DEFAULT 0 | 登录次数 |
| created_at | DATETIME | NOT NULL DEFAULT CURRENT_TIMESTAMP | 创建时间 |
| updated_at | DATETIME | NOT NULL DEFAULT CURRENT_TIMESTAMP | 更新时间 |

**索引**：
- `idx_admins_user_id` (user_id)

**权限配置示例 (JSON)**：
```json
{
  "books": ["create", "edit", "delete", "upload"],
  "topics": ["manage", "delete", "pin"],
  "users": ["view", "ban", "delete"],
  "system": ["settings", "logs"]
}
```

---

### 3.3 书籍分类表 (book_categories)

存储心理学书籍的分类信息。

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | 分类唯一标识 |
| name | VARCHAR(100) | NOT NULL | 分类名称 |
| description | TEXT | DEFAULT NULL | 分类描述 |
| icon | VARCHAR(50) | DEFAULT NULL | 图标标识 |
| sort_order | INTEGER | NOT NULL DEFAULT 0 | 排序顺序 |
| status | VARCHAR(20) | NOT NULL DEFAULT 'active' | 状态：active / hidden |
| created_at | DATETIME | NOT NULL DEFAULT CURRENT_TIMESTAMP | 创建时间 |
| updated_at | DATETIME | NOT NULL DEFAULT CURRENT_TIMESTAMP | 更新时间 |

**索引**：
- `idx_book_categories_sort` (sort_order)
- `idx_book_categories_status` (status)

---

### 3.4 书籍表 (books)

存储心理学典籍的详细信息。

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | 书籍唯一标识 |
| category_id | INTEGER | NOT NULL, FOREIGN KEY → book_categories.id | 所属分类 |
| title | VARCHAR(255) | NOT NULL | 书名 |
| author | VARCHAR(100) | NOT NULL | 作者 |
| era | VARCHAR(50) | DEFAULT NULL | 时代/年代 |
| description | TEXT | DEFAULT NULL | 书籍简介 |
| content | TEXT | DEFAULT NULL | 内容导读/摘要 |
| cover_image | VARCHAR(255) | DEFAULT NULL | 封面图片 URL |
| tags | JSON / TEXT | DEFAULT '[]' | 标签数组 JSON |
| status | VARCHAR(20) | NOT NULL DEFAULT 'published' | 状态：draft / published / archived |
| views_count | INTEGER | NOT NULL DEFAULT 0 | 浏览次数 |
| created_by | INTEGER | FOREIGN KEY → users.id | 创建者（管理员） |
| created_at | DATETIME | NOT NULL DEFAULT CURRENT_TIMESTAMP | 创建时间 |
| updated_at | DATETIME | NOT NULL DEFAULT CURRENT_TIMESTAMP | 更新时间 |

**索引**：
- `idx_books_category_id` (category_id)
- `idx_books_status` (status)
- `idx_books_title` (title) —— 全文搜索索引
- `idx_books_author` (author)
- `idx_books_created_at` (created_at)

---

### 3.5 书籍文件表 (book_files)

存储上传的电子书文件信息。

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | 文件唯一标识 |
| book_id | INTEGER | NOT NULL, FOREIGN KEY → books.id | 关联书籍 |
| file_name | VARCHAR(255) | NOT NULL | 原始文件名 |
| file_path | VARCHAR(500) | NOT NULL | 存储路径 |
| file_size | BIGINT | NOT NULL | 文件大小（字节） |
| file_type | VARCHAR(50) | NOT NULL | 文件类型：pdf / epub / mobi |
| mime_type | VARCHAR(100) | NOT NULL | MIME 类型 |
| download_count | INTEGER | NOT NULL DEFAULT 0 | 下载次数 |
| uploaded_by | INTEGER | NOT NULL, FOREIGN KEY → users.id | 上传者 |
| created_at | DATETIME | NOT NULL DEFAULT CURRENT_TIMESTAMP | 创建时间 |

**索引**：
- `idx_book_files_book_id` (book_id)

---

### 3.6 话题表 (topics)

存储用户发起的话题讨论。

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | 话题唯一标识 |
| author_id | INTEGER | NOT NULL, FOREIGN KEY → users.id | 发起者 |
| title | VARCHAR(255) | NOT NULL | 话题标题 |
| summary | TEXT | DEFAULT NULL | 话题摘要 |
| content | TEXT | NOT NULL | 话题内容 |
| status | VARCHAR(20) | NOT NULL DEFAULT 'open' | 状态：open / closed / pinned / deleted |
| views_count | INTEGER | NOT NULL DEFAULT 0 | 浏览次数 |
| likes_count | INTEGER | NOT NULL DEFAULT 0 | 点赞次数 |
| comments_count | INTEGER | NOT NULL DEFAULT 0 | 评论数 |
| is_collaborative | BOOLEAN | NOT NULL DEFAULT 0 | 是否允许共同编辑 |
| last_comment_at | DATETIME | DEFAULT NULL | 最后评论时间 |
| created_at | DATETIME | NOT NULL DEFAULT CURRENT_TIMESTAMP | 创建时间 |
| updated_at | DATETIME | NOT NULL DEFAULT CURRENT_TIMESTAMP | 更新时间 |
| deleted_at | DATETIME | DEFAULT NULL | 软删除时间 |

**索引**：
- `idx_topics_author_id` (author_id)
- `idx_topics_status` (status)
- `idx_topics_created_at` (created_at)
- `idx_topics_last_comment` (last_comment_at)
- `idx_topics_title` (title) —— 全文搜索索引

---

### 3.7 话题标签关联表 (topic_tags)

话题与标签的多对多关联表。

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | 唯一标识 |
| topic_id | INTEGER | NOT NULL, FOREIGN KEY → topics.id | 话题 ID |
| tag_id | INTEGER | NOT NULL, FOREIGN KEY → tags.id | 标签 ID |
| created_at | DATETIME | NOT NULL DEFAULT CURRENT_TIMESTAMP | 创建时间 |

**索引**：
- `idx_topic_tags_topic_id` (topic_id)
- `idx_topic_tags_tag_id` (tag_id)
- UNIQUE(topic_id, tag_id)

---

### 3.8 标签表 (tags)

存储话题标签信息。

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | 标签唯一标识 |
| name | VARCHAR(50) | NOT NULL, UNIQUE | 标签名称 |
| category | VARCHAR(50) | DEFAULT NULL | 标签分类 |
| usage_count | INTEGER | NOT NULL DEFAULT 0 | 使用次数 |
| created_at | DATETIME | NOT NULL DEFAULT CURRENT_TIMESTAMP | 创建时间 |

**索引**：
- `idx_tags_name` (name)
- `idx_tags_category` (category)

---

### 3.9 话题协作者表 (topic_collaborators)

存储话题的共同编辑者信息。

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | 唯一标识 |
| topic_id | INTEGER | NOT NULL, FOREIGN KEY → topics.id | 话题 ID |
| user_id | INTEGER | NOT NULL, FOREIGN KEY → users.id | 用户 ID |
| role | VARCHAR(20) | NOT NULL DEFAULT 'editor' | 角色：editor / viewer |
| joined_at | DATETIME | NOT NULL DEFAULT CURRENT_TIMESTAMP | 加入时间 |
| created_at | DATETIME | NOT NULL DEFAULT CURRENT_TIMESTAMP | 创建时间 |

**索引**：
- `idx_topic_collaborators_topic_id` (topic_id)
- `idx_topic_collaborators_user_id` (user_id)
- UNIQUE(topic_id, user_id)

---

### 3.10 话题版本表 (topic_revisions)

存储话题的共同编辑历史版本。

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | 版本唯一标识 |
| topic_id | INTEGER | NOT NULL, FOREIGN KEY → topics.id | 关联话题 |
| editor_id | INTEGER | NOT NULL, FOREIGN KEY → users.id | 编辑者 |
| content | TEXT | NOT NULL | 编辑后的内容 |
| edit_summary | VARCHAR(255) | DEFAULT NULL | 编辑摘要 |
| version | INTEGER | NOT NULL | 版本号 |
| created_at | DATETIME | NOT NULL DEFAULT CURRENT_TIMESTAMP | 创建时间 |

**索引**：
- `idx_topic_revisions_topic_id` (topic_id)
- `idx_topic_revisions_version` (topic_id, version)

---

### 3.11 评论表 (comments)

存储话题的评论和回复，支持嵌套结构。

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | 评论唯一标识 |
| topic_id | INTEGER | NOT NULL, FOREIGN KEY → topics.id | 所属话题 |
| parent_id | INTEGER | DEFAULT NULL, FOREIGN KEY → comments.id | 父评论 ID（嵌套回复） |
| author_id | INTEGER | NOT NULL, FOREIGN KEY → users.id | 评论作者 |
| content | TEXT | NOT NULL | 评论内容 |
| highlight_text | VARCHAR(500) | DEFAULT NULL | 划词评论引用的原文 |
| likes_count | INTEGER | NOT NULL DEFAULT 0 | 点赞数 |
| status | VARCHAR(20) | NOT NULL DEFAULT 'active' | 状态：active / hidden / deleted |
| created_at | DATETIME | NOT NULL DEFAULT CURRENT_TIMESTAMP | 创建时间 |
| updated_at | DATETIME | NOT NULL DEFAULT CURRENT_TIMESTAMP | 更新时间 |
| deleted_at | DATETIME | DEFAULT NULL | 软删除时间 |

**索引**：
- `idx_comments_topic_id` (topic_id)
- `idx_comments_parent_id` (parent_id)
- `idx_comments_author_id` (author_id)
- `idx_comments_created_at` (created_at)

---

### 3.12 阅读历史表 (reading_history)

记录用户的阅读历史。

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | 唯一标识 |
| user_id | INTEGER | NOT NULL, FOREIGN KEY → users.id | 用户 ID |
| book_id | INTEGER | NOT NULL, FOREIGN KEY → books.id | 书籍 ID |
| progress | INTEGER | NOT NULL DEFAULT 0 | 阅读进度（百分比 0-100） |
| duration | INTEGER | NOT NULL DEFAULT 0 | 阅读时长（秒） |
| last_position | VARCHAR(255) | DEFAULT NULL | 最后阅读位置 |
| read_at | DATETIME | NOT NULL DEFAULT CURRENT_TIMESTAMP | 阅读时间 |
| created_at | DATETIME | NOT NULL DEFAULT CURRENT_TIMESTAMP | 创建时间 |
| updated_at | DATETIME | NOT NULL DEFAULT CURRENT_TIMESTAMP | 更新时间 |

**索引**：
- `idx_reading_history_user_id` (user_id)
- `idx_reading_history_book_id` (book_id)
- `idx_reading_history_read_at` (read_at)
- UNIQUE(user_id, book_id)

---

### 3.13 浏览记录表 (browsing_history)

记录用户的浏览行为。

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | 唯一标识 |
| user_id | INTEGER | NOT NULL, FOREIGN KEY → users.id | 用户 ID |
| target_type | VARCHAR(20) | NOT NULL | 类型：book / topic |
| target_id | INTEGER | NOT NULL | 目标 ID |
| page_type | VARCHAR(50) | NOT NULL | 页面类型 |
| title | VARCHAR(255) | DEFAULT NULL | 页面标题 |
| url | VARCHAR(500) | DEFAULT NULL | 访问 URL |
| ip_address | VARCHAR(45) | DEFAULT NULL | IP 地址 |
| user_agent | VARCHAR(500) | DEFAULT NULL | User-Agent |
| visited_at | DATETIME | NOT NULL DEFAULT CURRENT_TIMESTAMP | 访问时间 |
| created_at | DATETIME | NOT NULL DEFAULT CURRENT_TIMESTAMP | 创建时间 |

**索引**：
- `idx_browsing_history_user_id` (user_id)
- `idx_browsing_history_target` (target_type, target_id)
- `idx_browsing_history_visited_at` (visited_at)

---

### 3.14 用户收藏表 (user_favorites)

记录用户收藏的书籍和话题。

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | 唯一标识 |
| user_id | INTEGER | NOT NULL, FOREIGN KEY → users.id | 用户 ID |
| target_type | VARCHAR(20) | NOT NULL | 类型：book / topic |
| target_id | INTEGER | NOT NULL | 目标 ID |
| created_at | DATETIME | NOT NULL DEFAULT CURRENT_TIMESTAMP | 创建时间 |

**索引**：
- `idx_user_favorites_user_id` (user_id)
- `idx_user_favorites_target` (target_type, target_id)
- UNIQUE(user_id, target_type, target_id)

---

### 3.15 系统配置表 (system_settings)

存储系统级别的配置项。

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | 唯一标识 |
| key | VARCHAR(100) | NOT NULL, UNIQUE | 配置键 |
| value | TEXT | DEFAULT NULL | 配置值 |
| description | VARCHAR(255) | DEFAULT NULL | 配置说明 |
| created_at | DATETIME | NOT NULL DEFAULT CURRENT_TIMESTAMP | 创建时间 |
| updated_at | DATETIME | NOT NULL DEFAULT CURRENT_TIMESTAMP | 更新时间 |

**索引**：
- `idx_system_settings_key` (key)

---

## 4. SQL 建表语句（SQLite 兼容版）

```sql
-- 用户表
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    avatar VARCHAR(255) DEFAULT NULL,
    bio TEXT DEFAULT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'user',
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    email_verified BOOLEAN NOT NULL DEFAULT 0,
    last_login_at DATETIME DEFAULT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_status ON users(status);

-- 管理员表
CREATE TABLE admins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL UNIQUE,
    permissions TEXT NOT NULL DEFAULT '{}',
    is_super BOOLEAN NOT NULL DEFAULT 0,
    last_login_at DATETIME DEFAULT NULL,
    last_login_ip VARCHAR(45) DEFAULT NULL,
    login_count INTEGER NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_admins_user_id ON admins(user_id);

-- 书籍分类表
CREATE TABLE book_categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR(100) NOT NULL,
    description TEXT DEFAULT NULL,
    icon VARCHAR(50) DEFAULT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_book_categories_sort ON book_categories(sort_order);
CREATE INDEX idx_book_categories_status ON book_categories(status);

-- 书籍表
CREATE TABLE books (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category_id INTEGER NOT NULL,
    title VARCHAR(255) NOT NULL,
    author VARCHAR(100) NOT NULL,
    era VARCHAR(50) DEFAULT NULL,
    description TEXT DEFAULT NULL,
    content TEXT DEFAULT NULL,
    cover_image VARCHAR(255) DEFAULT NULL,
    tags TEXT DEFAULT '[]',
    status VARCHAR(20) NOT NULL DEFAULT 'published',
    views_count INTEGER NOT NULL DEFAULT 0,
    created_by INTEGER DEFAULT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES book_categories(id) ON DELETE RESTRICT,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX idx_books_category_id ON books(category_id);
CREATE INDEX idx_books_status ON books(status);
CREATE INDEX idx_books_author ON books(author);
CREATE INDEX idx_books_created_at ON books(created_at);

-- 书籍文件表
CREATE TABLE book_files (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    book_id INTEGER NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    file_size BIGINT NOT NULL,
    file_type VARCHAR(50) NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    download_count INTEGER NOT NULL DEFAULT 0,
    uploaded_by INTEGER NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE,
    FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE RESTRICT
);

CREATE INDEX idx_book_files_book_id ON book_files(book_id);

-- 话题表
CREATE TABLE topics (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    author_id INTEGER NOT NULL,
    title VARCHAR(255) NOT NULL,
    summary TEXT DEFAULT NULL,
    content TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'open',
    views_count INTEGER NOT NULL DEFAULT 0,
    likes_count INTEGER NOT NULL DEFAULT 0,
    comments_count INTEGER NOT NULL DEFAULT 0,
    is_collaborative BOOLEAN NOT NULL DEFAULT 0,
    last_comment_at DATETIME DEFAULT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at DATETIME DEFAULT NULL,
    FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE RESTRICT
);

CREATE INDEX idx_topics_author_id ON topics(author_id);
CREATE INDEX idx_topics_status ON topics(status);
CREATE INDEX idx_topics_created_at ON topics(created_at);
CREATE INDEX idx_topics_last_comment ON topics(last_comment_at);

-- 标签表
CREATE TABLE tags (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR(50) NOT NULL UNIQUE,
    category VARCHAR(50) DEFAULT NULL,
    usage_count INTEGER NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_tags_name ON tags(name);
CREATE INDEX idx_tags_category ON tags(category);

-- 话题标签关联表
CREATE TABLE topic_tags (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    topic_id INTEGER NOT NULL,
    tag_id INTEGER NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (topic_id) REFERENCES topics(id) ON DELETE CASCADE,
    FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE,
    UNIQUE(topic_id, tag_id)
);

CREATE INDEX idx_topic_tags_topic_id ON topic_tags(topic_id);
CREATE INDEX idx_topic_tags_tag_id ON topic_tags(tag_id);

-- 话题协作者表
CREATE TABLE topic_collaborators (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    topic_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'editor',
    joined_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (topic_id) REFERENCES topics(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE(topic_id, user_id)
);

CREATE INDEX idx_topic_collaborators_topic_id ON topic_collaborators(topic_id);
CREATE INDEX idx_topic_collaborators_user_id ON topic_collaborators(user_id);

-- 话题版本表
CREATE TABLE topic_revisions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    topic_id INTEGER NOT NULL,
    editor_id INTEGER NOT NULL,
    content TEXT NOT NULL,
    edit_summary VARCHAR(255) DEFAULT NULL,
    version INTEGER NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (topic_id) REFERENCES topics(id) ON DELETE CASCADE,
    FOREIGN KEY (editor_id) REFERENCES users(id) ON DELETE RESTRICT
);

CREATE INDEX idx_topic_revisions_topic_id ON topic_revisions(topic_id);
CREATE INDEX idx_topic_revisions_version ON topic_revisions(topic_id, version);

-- 评论表
CREATE TABLE comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    topic_id INTEGER NOT NULL,
    parent_id INTEGER DEFAULT NULL,
    author_id INTEGER NOT NULL,
    content TEXT NOT NULL,
    highlight_text VARCHAR(500) DEFAULT NULL,
    likes_count INTEGER NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at DATETIME DEFAULT NULL,
    FOREIGN KEY (topic_id) REFERENCES topics(id) ON DELETE CASCADE,
    FOREIGN KEY (parent_id) REFERENCES comments(id) ON DELETE CASCADE,
    FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE RESTRICT
);

CREATE INDEX idx_comments_topic_id ON comments(topic_id);
CREATE INDEX idx_comments_parent_id ON comments(parent_id);
CREATE INDEX idx_comments_author_id ON comments(author_id);
CREATE INDEX idx_comments_created_at ON comments(created_at);

-- 阅读历史表
CREATE TABLE reading_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    book_id INTEGER NOT NULL,
    progress INTEGER NOT NULL DEFAULT 0,
    duration INTEGER NOT NULL DEFAULT 0,
    last_position VARCHAR(255) DEFAULT NULL,
    read_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE,
    UNIQUE(user_id, book_id)
);

CREATE INDEX idx_reading_history_user_id ON reading_history(user_id);
CREATE INDEX idx_reading_history_book_id ON reading_history(book_id);
CREATE INDEX idx_reading_history_read_at ON reading_history(read_at);

-- 浏览记录表
CREATE TABLE browsing_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    target_type VARCHAR(20) NOT NULL,
    target_id INTEGER NOT NULL,
    page_type VARCHAR(50) NOT NULL,
    title VARCHAR(255) DEFAULT NULL,
    url VARCHAR(500) DEFAULT NULL,
    ip_address VARCHAR(45) DEFAULT NULL,
    user_agent VARCHAR(500) DEFAULT NULL,
    visited_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_browsing_history_user_id ON browsing_history(user_id);
CREATE INDEX idx_browsing_history_target ON browsing_history(target_type, target_id);
CREATE INDEX idx_browsing_history_visited_at ON browsing_history(visited_at);

-- 用户收藏表
CREATE TABLE user_favorites (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    target_type VARCHAR(20) NOT NULL,
    target_id INTEGER NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE(user_id, target_type, target_id)
);

CREATE INDEX idx_user_favorites_user_id ON user_favorites(user_id);
CREATE INDEX idx_user_favorites_target ON user_favorites(target_type, target_id);

-- 系统配置表
CREATE TABLE system_settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    key VARCHAR(100) NOT NULL UNIQUE,
    value TEXT DEFAULT NULL,
    description VARCHAR(255) DEFAULT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_system_settings_key ON system_settings(key);
```

---

## 5. 数据流说明

### 5.1 用户注册/登录流程

```
用户填写表单 → 前端校验 → API 请求 → 后端校验 → 密码哈希 → 写入 users 表
                                    ↓
                              生成 JWT Token → 返回前端 → 存储 localStorage
```

### 5.2 浏览书籍流程

```
用户访问 /books/:id → 前端请求 API → 后端查询 books 表 + book_categories 表
                                    ↓
                              写入 browsing_history 表（异步）
                                    ↓
                              返回书籍详情 → 前端渲染
```

### 5.3 阅读书籍流程

```
用户阅读书籍内容 → 前端定时上报进度 → 后端更新/插入 reading_history 表
                                    ↓
                              记录阅读时长和进度
```

### 5.4 创建话题流程

```
用户填写话题表单 → 前端校验 → API 请求 → 后端校验 → 写入 topics 表
                                    ↓
                              解析标签 → 写入/更新 tags 表
                                    ↓
                              写入 topic_tags 关联表
```

### 5.5 评论互动流程

```
用户发表评论 → 前端校验 → API 请求 → 后端校验 → 写入 comments 表
                                    ↓
                              更新 topics.comments_count
                                    ↓
                              更新 topics.last_comment_at
```

### 5.6 共同编辑话题流程

```
用户编辑话题 → 前端校验 → API 请求 → 后端校验权限（author 或 collaborator）
                                    ↓
                              当前内容写入 topic_revisions 表（备份）
                                    ↓
                              更新 topics.content 和 updated_at
```

---

## 6. 数据库迁移策略

### 6.1 从 SQLite 迁移到 PostgreSQL/MySQL

由于 Schema 设计时已考虑兼容性，迁移步骤如下：

1. **数据导出**：使用 SQLite 导出工具将数据导出为 SQL 或 CSV
2. **Schema 适配**：
   - 将 `AUTOINCREMENT` 改为 `SERIAL` (PostgreSQL) 或 `AUTO_INCREMENT` (MySQL)
   - 将 `BOOLEAN` 改为对应数据库的布尔类型
   - 将 `TEXT` 类型的 JSON 字段改为 `JSONB` (PostgreSQL) 或保持 `TEXT` (MySQL 5.7+)
3. **数据导入**：使用数据库导入工具将数据导入新数据库
4. **连接切换**：修改后端数据库连接配置

### 6.2 版本管理

使用迁移脚本管理数据库版本：

```
migrations/
├── 001_init_schema.sql      # 初始建表
├── 002_add_indexes.sql      # 添加索引优化
├── 003_add_soft_delete.sql  # 添加软删除
└── 004_add_book_files.sql   # 添加书籍文件表
```

---

## 7. 性能优化建议

### 7.1 索引策略

- 所有外键字段建立索引
- 高频查询字段建立索引（status、created_at 等）
- 搜索字段建立全文索引（PostgreSQL 使用 GIN 索引）

### 7.2 分页策略

- 所有列表查询使用游标分页或偏移分页
- 限制最大返回条数（如每页最多 50 条）
- 大数据量时优先使用游标分页

### 7.3 数据归档

- 定期归档 6 个月前的 browsing_history 数据
- 评论删除使用软删除，保留数据完整性
- 话题版本表定期清理旧版本（保留最近 50 个版本）
