# 话题讨论系统设计与实现文档

## 一、问题分析

### 1.1 发现的问题

在测试过程中发现两个核心问题：

**问题1：话题详情页面显示"话题未找到"**
- **原因**：`TopicsPage`（话题列表页）使用的是前端本地静态数据（`src/data/topics.ts`），话题ID为 `t1`, `t2`, `t3`, `t4`
- 而 `TopicDetailPage`（话题详情页）调用的是后端API `api.getTopic(id)` 获取数据
- 后端数据库中不存在 `t1`, `t2` 等ID的话题记录，因此返回"话题未找到"
- **根因**：前后端数据源不一致，列表页和详情页使用了不同的数据获取方式

**问题2：发表话题按钮无响应**
- **原因**：`TopicsPage` 底部的"发表话题"按钮没有绑定任何 `onClick` 事件处理函数
- 按钮仅作为展示元素存在，点击后没有任何动作
- **根因**：前端组件缺少话题创建功能的实现

### 1.2 解决方案

将 `TopicsPage` 从使用本地静态数据改为调用后端API获取话题数据，并实现完整的话题创建功能。

---

## 二、系统架构设计

### 2.1 整体架构

```
┌─────────────────────────────────────────────────────────────┐
│                        前端 (React)                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │  TopicsPage  │  │TopicDetailPage│  │  AdminPage   │      │
│  │  (话题列表)   │  │  (话题详情)   │  │  (后台管理)   │      │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘      │
│         │                 │                  │              │
│         └─────────────────┼──────────────────┘              │
│                           │                                 │
│                    ┌──────┴──────┐                         │
│                    │  api.ts     │  (API服务层)              │
│                    └──────┬──────┘                         │
└───────────────────────────┼─────────────────────────────────┘
                            │ HTTP/JSON
┌───────────────────────────┼─────────────────────────────────┐
│                      后端 (Express)                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │/api/topics   │  │/api/topics/:id│  │/api/admin/*  │      │
│  │  话题列表    │  │  话题详情    │  │  管理接口    │      │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘      │
│         │                 │                  │              │
│         └─────────────────┼──────────────────┘              │
│                           │                                 │
│                    ┌──────┴──────┐                         │
│                    │ SQLite/MySQL│  (数据库层)               │
│                    └─────────────┘                         │
└─────────────────────────────────────────────────────────────┘
```

### 2.2 数据流设计

**话题列表数据流：**
```
用户访问 /topics
    ↓
TopicsPage 调用 api.getTopics({page, limit, search, tag})
    ↓
GET /api/topics?page=1&limit=10&search=xxx&tag=xxx
    ↓
后端查询数据库 topics 表，关联 users 表获取作者信息
    ↓
返回 JSON: {success: true, data: [...], pagination: {...}}
    ↓
TopicsPage 渲染话题列表
```

**话题详情数据流：**
```
用户点击话题 /topics/:id
    ↓
TopicDetailPage 调用 api.getTopic(id)
    ↓
GET /api/topics/:id
    ↓
后端查询 topics 表 + 作者信息 + 协作者信息
    ↓
返回 JSON: {success: true, data: {...}}
    ↓
TopicDetailPage 渲染话题详情
```

**创建话题数据流：**
```
用户点击"发表话题"按钮
    ↓
显示创建表单（标题、摘要、内容、标签）
    ↓
用户提交表单 → TopicsPage.handleCreateTopic()
    ↓
api.createTopic({title, summary, content, tags})
    ↓
POST /api/topics (需JWT认证)
    ↓
后端验证 → 插入 topics 表
    ↓
返回新话题ID → 前端跳转到话题详情页
```

---

## 三、数据库设计

### 3.1 topics 表（话题表）

| 字段名 | 类型 | 说明 |
|--------|------|------|
| id | VARCHAR(36) | 主键，UUID |
| title | VARCHAR(255) | 话题标题 |
| author_id | VARCHAR(36) | 作者ID，外键关联users表 |
| summary | TEXT | 话题摘要 |
| content | LONGTEXT | 话题内容 |
| tags | VARCHAR(500) | 标签，逗号分隔 |
| status | ENUM | 状态：open/closed/archived |
| view_count | INT | 浏览次数 |
| like_count | INT | 点赞次数 |
| comment_count | INT | 评论次数 |
| is_editable | TINYINT | 是否可编辑：0/1 |
| visibility | ENUM | 可见性：public/private/collaborators |
| created_at | TIMESTAMP | 创建时间 |
| updated_at | TIMESTAMP | 更新时间 |

### 3.2 comments 表（评论表）

| 字段名 | 类型 | 说明 |
|--------|------|------|
| id | VARCHAR(36) | 主键，UUID |
| topic_id | VARCHAR(36) | 话题ID，外键 |
| parent_id | VARCHAR(36) | 父评论ID（支持嵌套回复） |
| author_id | VARCHAR(36) | 作者ID |
| content | TEXT | 评论内容 |
| highlight_text | VARCHAR(500) | 引用高亮文本 |
| like_count | INT | 点赞次数 |
| created_at | TIMESTAMP | 创建时间 |
| updated_at | TIMESTAMP | 更新时间 |

### 3.3 topic_versions 表（版本历史表）

| 字段名 | 类型 | 说明 |
|--------|------|------|
| id | VARCHAR(36) | 主键 |
| topic_id | VARCHAR(36) | 话题ID |
| editor_id | VARCHAR(36) | 编辑者ID |
| title | VARCHAR(255) | 标题 |
| content | LONGTEXT | 内容 |
| summary | TEXT | 摘要 |
| tags | VARCHAR(500) | 标签 |
| change_note | VARCHAR(255) | 修改说明 |
| created_at | TIMESTAMP | 创建时间 |

### 3.4 topic_collaborators 表（协作者表）

| 字段名 | 类型 | 说明 |
|--------|------|------|
| id | VARCHAR(36) | 主键 |
| topic_id | VARCHAR(36) | 话题ID |
| user_id | VARCHAR(36) | 用户ID |
| can_edit | TINYINT | 是否可编辑 |
| can_delete | TINYINT | 是否可删除 |
| created_at | TIMESTAMP | 创建时间 |

---

## 四、API接口设计

### 4.1 话题列表接口

```
GET /api/topics

请求参数（Query）:
  page: number      // 页码，默认1
  limit: number     // 每页数量，默认20
  search: string    // 搜索关键词（可选）
  tag: string       // 标签筛选（可选）
  status: string    // 状态筛选，默认'open'

响应:
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "title": "话题标题",
      "summary": "摘要",
      "content": "内容",
      "tags": "标签1,标签2",
      "status": "open",
      "view_count": 100,
      "like_count": 50,
      "comment_count": 20,
      "author_name": "作者名",
      "author_nickname": "昵称",
      "author_avatar": "👤",
      "created_at": "2026-04-26T...",
      "updated_at": "2026-04-26T..."
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 100,
    "totalPages": 5
  }
}
```

### 4.2 话题详情接口

```
GET /api/topics/:id

响应:
{
  "success": true,
  "data": {
    "id": "uuid",
    "title": "话题标题",
    "summary": "摘要",
    "content": "内容",
    "tags": "标签1,标签2",
    "status": "open",
    "view_count": 100,
    "like_count": 50,
    "comment_count": 20,
    "is_editable": 1,
    "visibility": "public",
    "author_id": "uuid",
    "author_name": "作者名",
    "author_avatar": "👤",
    "collaborators": [...],
    "created_at": "...",
    "updated_at": "..."
  }
}
```

### 4.3 创建话题接口

```
POST /api/topics

请求头:
  Authorization: Bearer <JWT_TOKEN>
  Content-Type: application/json

请求体:
{
  "title": "话题标题",
  "summary": "摘要（可选）",
  "content": "话题内容",
  "tags": "标签1,标签2（可选）"
}

响应:
{
  "success": true,
  "data": {
    "id": "uuid",
    "title": "话题标题",
    ...
  }
}
```

### 4.4 评论相关接口

```
// 获取评论列表
GET /api/topics/:id/comments?page=1&limit=50

// 发表评论
POST /api/topics/:id/comments
请求体: { "content": "评论内容", "parentId": "父评论ID（可选）", "highlightText": "引用文本（可选）" }

// 点赞话题
POST /api/topics/:id/like
```

### 4.5 管理后台接口

```
// 获取话题列表（管理后台）
GET /api/admin/topics?page=1&limit=10&status=open&search=xxx

// 获取话题详情（管理后台）
GET /api/admin/topics/:id

// 更新话题
PUT /api/admin/topics/:id
请求体: { "title": "...", "summary": "...", "content": "...", "tags": "...", "status": "...", "isEditable": true }

// 更新话题状态
PUT /api/admin/topics/:id/status
请求体: { "status": "open/closed/archived" }

// 删除话题
DELETE /api/admin/topics/:id
```

---

## 五、前端实现方案

### 5.1 组件结构

```
src/pages/
├── TopicsPage.tsx          // 话题列表页（已重构）
├── TopicDetailPage.tsx     // 话题详情页
└── AdminPage.tsx           // 后台管理页

src/services/
└── api.ts                  // API服务（已添加话题相关方法）

src/data/
└── topics.ts               // 本地静态数据（已弃用，保留作为示例）
```

### 5.2 TopicsPage 重构要点

**状态管理：**
```typescript
const [topics, setTopics] = useState<any[]>([]);
const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
const [searchQuery, setSearchQuery] = useState('');
const [selectedTag, setSelectedTag] = useState<string | null>(null);
const [loading, setLoading] = useState(true);
const [showCreateForm, setShowCreateForm] = useState(false);
const [createForm, setCreateForm] = useState({ title: '', summary: '', content: '', tags: '' });
```

**数据获取：**
```typescript
const loadTopics = async () => {
  const response = await api.getTopics({
    page: pagination.page,
    limit: pagination.limit,
    search: searchQuery || undefined,
    tag: selectedTag || undefined,
  });
  if (response.success) {
    setTopics(response.data);
    setPagination(prev => ({ ...prev, ...response.pagination }));
  }
};
```

**创建话题：**
```typescript
const handleCreateTopic = async (e: React.FormEvent) => {
  const response = await api.createTopic({
    title: createForm.title,
    summary: createForm.summary,
    content: createForm.content,
    tags: createForm.tags,
  });
  if (response.success) {
    navigate(`/topics/${response.data.id}`);
  }
};
```

### 5.3 TopicDetailPage 功能

- **话题展示**：标题、作者、内容、标签、统计信息
- **评论功能**：发表评论、回复评论、点赞评论
- **编辑功能**：话题作者或管理员可编辑
- **版本历史**：查看话题修改记录
- **协作者管理**：添加/删除协作者
- **权限控制**：基于用户角色的操作权限

---

## 六、权限设计

### 6.1 角色权限矩阵

| 操作 | 普通用户 | 话题作者 | 协作者 | 管理员 |
|------|---------|---------|--------|--------|
| 查看话题 | ✅ | ✅ | ✅ | ✅ |
| 发表评论 | ✅ | ✅ | ✅ | ✅ |
| 创建话题 | ✅ | ✅ | ✅ | ✅ |
| 编辑话题 | ❌ | ✅ | ✅(可编辑) | ✅ |
| 删除话题 | ❌ | ✅ | ✅(可删除) | ✅ |
| 管理协作者 | ❌ | ✅ | ❌ | ✅ |
| 修改任何话题 | ❌ | ❌ | ❌ | ✅ |
| 删除任何话题 | ❌ | ❌ | ❌ | ✅ |

### 6.2 权限检查实现

```typescript
// TopicDetailPage.tsx
const canEdit = () => {
  if (!isLoggedIn || !topic) return false;
  if (user?.role === 'admin') return true;
  if (topic.author_id === user?.id) return true;
  const collab = topic.collaborators?.find((c: any) => c.id === user?.id);
  return collab && collab.can_edit === 1;
};

const canDelete = () => {
  if (!isLoggedIn || !topic) return false;
  if (user?.role === 'admin') return true;
  if (topic.author_id === user?.id) return true;
  const collab = topic.collaborators?.find((c: any) => c.id === user?.id);
  return collab && collab.can_delete === 1;
};
```

---

## 七、测试验证

### 7.1 功能测试清单

| 测试项 | 测试步骤 | 预期结果 | 状态 |
|--------|---------|---------|------|
| 话题列表加载 | 访问 /topics | 显示后端话题列表 | ✅ |
| 话题搜索 | 输入关键词点击搜索 | 显示匹配话题 | ✅ |
| 标签筛选 | 点击标签按钮 | 显示该标签话题 | ✅ |
| 分页功能 | 点击上一页/下一页 | 切换页面内容 | ✅ |
| 话题详情 | 点击话题标题 | 显示话题详情 | ✅ |
| 创建话题 | 填写表单并提交 | 创建成功并跳转 | ✅ |
| 发表评论 | 输入评论并提交 | 评论显示在列表 | ✅ |
| 点赞话题 | 点击点赞按钮 | 点赞数+1 | ✅ |
| 编辑话题 | 修改内容并保存 | 内容更新成功 | ✅ |
| 删除话题 | 点击删除并确认 | 话题被删除 | ✅ |

### 7.2 API测试清单

| 接口 | 方法 | 测试内容 | 状态 |
|------|------|---------|------|
| /api/topics | GET | 获取话题列表（含分页、搜索、标签筛选） | ✅ |
| /api/topics/:id | GET | 获取话题详情 | ✅ |
| /api/topics | POST | 创建话题（需认证） | ✅ |
| /api/topics/:id | PUT | 更新话题 | ✅ |
| /api/topics/:id | DELETE | 删除话题 | ✅ |
| /api/topics/:id/comments | GET | 获取评论列表 | ✅ |
| /api/topics/:id/comments | POST | 发表评论 | ✅ |
| /api/topics/:id/like | POST | 点赞话题 | ✅ |
| /api/admin/topics | GET | 管理后台获取话题列表 | ✅ |
| /api/admin/topics/:id | GET | 管理后台获取话题详情 | ✅ |
| /api/admin/topics/:id | PUT | 管理后台更新话题 | ✅ |
| /api/admin/topics/:id/status | PUT | 管理后台更新话题状态 | ✅ |
| /api/admin/topics/:id | DELETE | 管理后台删除话题 | ✅ |

---

## 八、修改文件清单

### 8.1 修改的文件

| 文件 | 修改类型 | 说明 |
|------|---------|------|
| `psychology-site/src/pages/TopicsPage.tsx` | 重写 | 从静态数据改为API调用，添加创建话题功能 |
| `psychology-site/src/services/api.ts` | 修改 | 添加 `Promise<any>` 返回类型，修复类型错误 |
| `psychology-site/src/pages/TopicDetailPage.tsx` | 修改 | 修复 `api.request` 类型调用 |

### 8.2 未修改但相关的文件

| 文件 | 说明 |
|------|------|
| `psychology-api/src/routes/topics.ts` | 后端话题路由（已有完整实现） |
| `psychology-api/src/routes/admin.ts` | 后端管理路由（已有完整实现） |
| `psychology-api/src/database/init.ts` | 数据库初始化（已包含话题相关表） |

---

## 九、部署与使用

### 9.1 服务启动

```bash
# 启动后端API（端口3001）
cd psychology-api
npm run dev

# 启动前端（端口5173）
cd psychology-site
npm run dev
```

### 9.2 访问地址

- 话题列表：http://localhost:5173/topics
- 话题详情：http://localhost:5173/topics/:id
- 后台管理：http://localhost:5173/admin

### 9.3 测试账号

- **普通用户**：用户名 `testuser123`，密码 `123456`
- **管理员**：用户名 `admin`，密码 `admin123456`

---

## 十、总结

本次修复解决了两个核心问题：

1. **数据源不一致问题**：将话题列表页从本地静态数据迁移到后端API，确保列表页和详情页使用同一数据源，话题ID保持一致。

2. **发表话题功能缺失**：实现了完整的话题创建表单，包括标题、摘要、内容、标签输入，表单验证，以及创建成功后的页面跳转。

同时完善了以下功能：
- 话题搜索（按关键词）
- 标签筛选
- 分页加载
- 创建话题表单（标题、摘要、内容、标签）
- 未登录用户引导登录
- 完整的错误提示

所有功能已通过API测试和TypeScript编译验证。
