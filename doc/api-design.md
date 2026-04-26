# 心理学天地 — REST API 设计文档

## 1. 设计规范

### 1.1 基础规范

- **协议**：HTTPS（生产环境）/ HTTP（开发环境）
- **数据格式**：JSON
- **字符编码**：UTF-8
- **Content-Type**：`application/json`
- **时间格式**：ISO 8601（`2026-04-26T10:30:00Z`）

### 1.2 URL 设计规范

- 使用小写字母，单词间用连字符 `-` 分隔
- 资源使用名词复数形式
- 不使用动词，HTTP 方法表示操作类型
- 嵌套资源使用路径参数

```
GET    /api/books              # 获取书籍列表
GET    /api/books/:id          # 获取单本书籍
POST   /api/books              # 创建书籍（管理员）
PUT    /api/books/:id          # 更新书籍（管理员）
DELETE /api/books/:id          # 删除书籍（管理员）
GET    /api/books/:id/files    # 获取书籍文件列表
POST   /api/books/:id/files    # 上传书籍文件（管理员）
```

### 1.3 HTTP 状态码

| 状态码 | 含义 | 使用场景 |
|--------|------|----------|
| 200 | OK | 请求成功 |
| 201 | Created | 资源创建成功 |
| 204 | No Content | 删除成功，无返回内容 |
| 400 | Bad Request | 请求参数错误 |
| 401 | Unauthorized | 未认证或 Token 过期 |
| 403 | Forbidden | 无权限访问 |
| 404 | Not Found | 资源不存在 |
| 409 | Conflict | 资源冲突（如重复创建） |
| 422 | Unprocessable Entity | 业务逻辑校验失败 |
| 429 | Too Many Requests | 请求过于频繁 |
| 500 | Internal Server Error | 服务器内部错误 |

### 1.4 统一响应格式

```json
{
  "success": true,
  "code": 200,
  "message": "操作成功",
  "data": {},
  "timestamp": "2026-04-26T10:30:00Z"
}
```

错误响应格式：

```json
{
  "success": false,
  "code": 400,
  "message": "请求参数错误",
  "errors": [
    { "field": "email", "message": "邮箱格式不正确" }
  ],
  "timestamp": "2026-04-26T10:30:00Z"
}
```

### 1.5 认证方式

使用 JWT (JSON Web Token) 认证：

- **Access Token**：有效期 15 分钟，存储在 `Authorization: Bearer <token>` Header 中
- **Refresh Token**：有效期 7 天，存储在 httpOnly Cookie 中
- **Token 刷新**：Access Token 过期时，使用 Refresh Token 换取新的 Access Token

---

## 2. 认证相关 API

### 2.1 用户注册

```http
POST /api/auth/register
```

**请求体**：
```json
{
  "username": "psychology_lover",
  "email": "user@example.com",
  "password": "SecurePass123!",
  "confirmPassword": "SecurePass123!"
}
```

**校验规则**：
- username: 3-50 字符，只允许字母、数字、下划线
- email: 有效邮箱格式
- password: 8-128 字符，至少包含字母和数字

**响应 (201)**：
```json
{
  "success": true,
  "code": 201,
  "message": "注册成功",
  "data": {
    "user": {
      "id": 1,
      "username": "psychology_lover",
      "email": "user@example.com",
      "avatar": null,
      "role": "user",
      "createdAt": "2026-04-26T10:30:00Z"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "expiresIn": 900
  }
}
```

**错误响应**：
- 409：用户名或邮箱已存在
- 400：参数校验失败

---

### 2.2 用户登录

```http
POST /api/auth/login
```

**请求体**：
```json
{
  "account": "user@example.com",
  "password": "SecurePass123!"
}
```

> account 字段支持邮箱或用户名登录

**响应 (200)**：
```json
{
  "success": true,
  "code": 200,
  "message": "登录成功",
  "data": {
    "user": {
      "id": 1,
      "username": "psychology_lover",
      "email": "user@example.com",
      "avatar": null,
      "role": "user",
      "lastLoginAt": "2026-04-26T10:30:00Z"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "expiresIn": 900
  }
}
```

**Cookie**：设置 `refreshToken` (httpOnly, Secure, SameSite=Strict)

**错误响应**：
- 401：账号或密码错误
- 403：账号已被禁用

---

### 2.3 刷新 Token

```http
POST /api/auth/refresh
```

**Cookie**：`refreshToken=xxx`

**响应 (200)**：
```json
{
  "success": true,
  "code": 200,
  "message": "刷新成功",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "expiresIn": 900
  }
}
```

---

### 2.4 退出登录

```http
POST /api/auth/logout
```

**请求头**：`Authorization: Bearer <accessToken>`

**响应 (200)**：
```json
{
  "success": true,
  "code": 200,
  "message": "退出成功",
  "data": null
}
```

**副作用**：清除 refreshToken Cookie，将 Token 加入黑名单

---

### 2.5 获取当前用户信息

```http
GET /api/auth/me
```

**请求头**：`Authorization: Bearer <accessToken>`

**响应 (200)**：
```json
{
  "success": true,
  "code": 200,
  "message": "获取成功",
  "data": {
    "id": 1,
    "username": "psychology_lover",
    "email": "user@example.com",
    "avatar": "https://example.com/avatar.jpg",
    "bio": "热爱心理学，喜欢阅读和思考",
    "role": "user",
    "status": "active",
    "emailVerified": true,
    "createdAt": "2026-04-01T00:00:00Z",
    "lastLoginAt": "2026-04-26T10:30:00Z"
  }
}
```

---

### 2.6 修改密码

```http
PUT /api/auth/password
```

**请求头**：`Authorization: Bearer <accessToken>`

**请求体**：
```json
{
  "currentPassword": "OldPass123!",
  "newPassword": "NewPass456!",
  "confirmPassword": "NewPass456!"
}
```

**响应 (200)**：
```json
{
  "success": true,
  "code": 200,
  "message": "密码修改成功，请重新登录",
  "data": null
}
```

---

## 3. 用户相关 API

### 3.1 获取用户资料

```http
GET /api/users/:id
```

**响应 (200)**：
```json
{
  "success": true,
  "code": 200,
  "message": "获取成功",
  "data": {
    "id": 1,
    "username": "psychology_lover",
    "avatar": "https://example.com/avatar.jpg",
    "bio": "热爱心理学，喜欢阅读和思考",
    "role": "user",
    "createdAt": "2026-04-01T00:00:00Z",
    "stats": {
      "topicsCount": 12,
      "commentsCount": 45,
      "booksRead": 8
    }
  }
}
```

---

### 3.2 更新用户资料

```http
PUT /api/users/profile
```

**请求头**：`Authorization: Bearer <accessToken>`

**请求体**：
```json
{
  "username": "new_username",
  "avatar": "https://example.com/new-avatar.jpg",
  "bio": "更新后的个人简介"
}
```

**响应 (200)**：
```json
{
  "success": true,
  "code": 200,
  "message": "更新成功",
  "data": {
    "id": 1,
    "username": "new_username",
    "avatar": "https://example.com/new-avatar.jpg",
    "bio": "更新后的个人简介",
    "updatedAt": "2026-04-26T11:00:00Z"
  }
}
```

---

### 3.3 上传头像

```http
POST /api/users/avatar
Content-Type: multipart/form-data
```

**请求头**：`Authorization: Bearer <accessToken>`

**请求体**：
- `avatar`: File (图片文件，最大 5MB，支持 jpg/png/webp)

**响应 (200)**：
```json
{
  "success": true,
  "code": 200,
  "message": "上传成功",
  "data": {
    "avatarUrl": "https://example.com/uploads/avatar/1_1714123456.jpg"
  }
}
```

---

## 4. 书籍相关 API

### 4.1 获取书籍分类列表

```http
GET /api/book-categories
```

**响应 (200)**：
```json
{
  "success": true,
  "code": 200,
  "message": "获取成功",
  "data": [
    {
      "id": 1,
      "name": "古典心理学",
      "description": "古代哲学与心理学思想的萌芽",
      "icon": "Scroll",
      "sortOrder": 1,
      "bookCount": 15
    },
    {
      "id": 2,
      "name": "现代心理学",
      "description": "科学心理学的建立与发展",
      "icon": "Brain",
      "sortOrder": 2,
      "bookCount": 23
    }
  ]
}
```

---

### 4.2 获取书籍列表

```http
GET /api/books
```

**查询参数**：

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| categoryId | integer | 否 | 分类 ID |
| search | string | 否 | 搜索关键词（标题、作者、标签） |
| page | integer | 否 | 页码，默认 1 |
| pageSize | integer | 否 | 每页条数，默认 20，最大 50 |
| sortBy | string | 否 | 排序字段：createdAt / viewsCount / title |
| sortOrder | string | 否 | 排序方向：asc / desc，默认 desc |

**响应 (200)**：
```json
{
  "success": true,
  "code": 200,
  "message": "获取成功",
  "data": {
    "list": [
      {
        "id": 1,
        "title": "梦的解析",
        "author": "西格蒙德·弗洛伊德",
        "era": "1900年",
        "description": "精神分析学派的奠基之作",
        "coverImage": null,
        "tags": ["精神分析", "释梦", "潜意识"],
        "category": {
          "id": 2,
          "name": "现代心理学"
        },
        "viewsCount": 1250,
        "createdAt": "2026-04-01T00:00:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "pageSize": 20,
      "total": 50,
      "totalPages": 3,
      "hasNext": true,
      "hasPrev": false
    }
  }
}
```

---

### 4.3 获取书籍详情

```http
GET /api/books/:id
```

**响应 (200)**：
```json
{
  "success": true,
  "code": 200,
  "message": "获取成功",
  "data": {
    "id": 1,
    "title": "梦的解析",
    "author": "西格蒙德·弗洛伊德",
    "era": "1900年",
    "category": {
      "id": 2,
      "name": "现代心理学"
    },
    "description": "精神分析学派的奠基之作",
    "content": "《梦的解析》是弗洛伊德最著名的著作...",
    "coverImage": null,
    "tags": ["精神分析", "释梦", "潜意识"],
    "status": "published",
    "viewsCount": 1250,
    "files": [
      {
        "id": 1,
        "fileName": "梦的解析.pdf",
        "fileType": "pdf",
        "fileSize": 5242880,
        "downloadCount": 156
      }
    ],
    "relatedBooks": [
      {
        "id": 2,
        "title": "精神分析引论",
        "author": "西格蒙德·弗洛伊德"
      }
    ],
    "createdAt": "2026-04-01T00:00:00Z",
    "updatedAt": "2026-04-20T00:00:00Z"
  }
}
```

**副作用**：记录浏览历史（已登录用户）

---

### 4.4 创建书籍（管理员）

```http
POST /api/books
```

**请求头**：`Authorization: Bearer <accessToken>`

**请求体**：
```json
{
  "categoryId": 2,
  "title": "新书籍标题",
  "author": "作者名",
  "era": "2026年",
  "description": "书籍简介",
  "content": "内容导读",
  "tags": ["标签1", "标签2"]
}
```

**响应 (201)**：
```json
{
  "success": true,
  "code": 201,
  "message": "创建成功",
  "data": {
    "id": 51,
    "title": "新书籍标题",
    "createdAt": "2026-04-26T11:00:00Z"
  }
}
```

---

### 4.5 更新书籍（管理员）

```http
PUT /api/books/:id
```

**请求头**：`Authorization: Bearer <accessToken>`

**请求体**：同创建书籍

**响应 (200)**：
```json
{
  "success": true,
  "code": 200,
  "message": "更新成功",
  "data": {
    "id": 51,
    "updatedAt": "2026-04-26T11:30:00Z"
  }
}
```

---

### 4.6 删除书籍（管理员）

```http
DELETE /api/books/:id
```

**请求头**：`Authorization: Bearer <accessToken>`

**响应 (204)**：无内容

---

### 4.7 上传书籍文件（管理员）

```http
POST /api/books/:id/files
Content-Type: multipart/form-data
```

**请求头**：`Authorization: Bearer <accessToken>`

**请求体**：
- `file`: File (PDF/EPUB/MOBI，最大 100MB)

**响应 (201)**：
```json
{
  "success": true,
  "code": 201,
  "message": "上传成功",
  "data": {
    "id": 1,
    "fileName": "梦的解析.pdf",
    "fileType": "pdf",
    "fileSize": 5242880,
    "downloadUrl": "/api/books/1/files/1/download"
  }
}
```

---

### 4.8 下载书籍文件

```http
GET /api/books/:id/files/:fileId/download
```

**响应**：文件流 (Content-Disposition: attachment)

---

## 5. 话题相关 API

### 5.1 获取话题列表

```http
GET /api/topics
```

**查询参数**：

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| tag | string | 否 | 标签筛选 |
| search | string | 否 | 搜索关键词 |
| sortBy | string | 否 | 排序：latest / hottest / mostComments，默认 latest |
| page | integer | 否 | 页码，默认 1 |
| pageSize | integer | 否 | 每页条数，默认 20 |

**响应 (200)**：
```json
{
  "success": true,
  "code": 200,
  "message": "获取成功",
  "data": {
    "list": [
      {
        "id": 1,
        "title": "AI时代的人类心理：机遇与挑战",
        "summary": "探讨人工智能快速发展对人类心理健康的影响",
        "author": {
          "id": 1,
          "username": "心理探索者",
          "avatar": "🧑‍🔬"
        },
        "tags": ["AI", "科技心理", "未来趋势"],
        "viewsCount": 2341,
        "likesCount": 186,
        "commentsCount": 12,
        "isCollaborative": true,
        "collaboratorsCount": 3,
        "lastCommentAt": "2026-04-22T10:00:00Z",
        "createdAt": "2026-04-20T00:00:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "pageSize": 20,
      "total": 200,
      "totalPages": 10
    }
  }
}
```

---

### 5.2 获取话题详情

```http
GET /api/topics/:id
```

**响应 (200)**：
```json
{
  "success": true,
  "code": 200,
  "message": "获取成功",
  "data": {
    "id": 1,
    "title": "AI时代的人类心理：机遇与挑战",
    "summary": "探讨人工智能快速发展对人类心理健康的影响",
    "content": "随着ChatGPT等大语言模型的爆发式发展...",
    "author": {
      "id": 1,
      "username": "心理探索者",
      "avatar": "🧑‍🔬"
    },
    "tags": ["AI", "科技心理", "未来趋势"],
    "status": "open",
    "viewsCount": 2341,
    "likesCount": 186,
    "commentsCount": 12,
    "isCollaborative": true,
    "collaborators": [
      { "id": 1, "username": "心理探索者", "role": "owner" },
      { "id": 2, "username": "科技观察者", "role": "editor" }
    ],
    "createdAt": "2026-04-20T00:00:00Z",
    "updatedAt": "2026-04-22T10:00:00Z"
  }
}
```

---

### 5.3 创建话题

```http
POST /api/topics
```

**请求头**：`Authorization: Bearer <accessToken>`

**请求体**：
```json
{
  "title": "新话题标题",
  "summary": "话题摘要",
  "content": "话题详细内容...",
  "tags": ["标签1", "标签2"],
  "isCollaborative": true
}
```

**响应 (201)**：
```json
{
  "success": true,
  "code": 201,
  "message": "创建成功",
  "data": {
    "id": 101,
    "title": "新话题标题",
    "createdAt": "2026-04-26T11:00:00Z"
  }
}
```

---

### 5.4 更新话题

```http
PUT /api/topics/:id
```

**请求头**：`Authorization: Bearer <accessToken>`

**请求体**：
```json
{
  "title": "更新后的标题",
  "summary": "更新后的摘要",
  "content": "更新后的内容...",
  "tags": ["新标签1", "新标签2"],
  "editSummary": "修正了部分数据，补充了新的观点"
}
```

**权限**：话题作者或协作者

**响应 (200)**：
```json
{
  "success": true,
  "code": 200,
  "message": "更新成功",
  "data": {
    "id": 101,
    "version": 2,
    "updatedAt": "2026-04-26T11:30:00Z"
  }
}
```

---

### 5.5 删除话题

```http
DELETE /api/topics/:id
```

**请求头**：`Authorization: Bearer <accessToken>`

**权限**：话题作者或管理员

**响应 (204)**：无内容

---

### 5.6 点赞/取消点赞话题

```http
POST /api/topics/:id/like
```

**请求头**：`Authorization: Bearer <accessToken>`

**响应 (200)**：
```json
{
  "success": true,
  "code": 200,
  "message": "点赞成功",
  "data": {
    "liked": true,
    "likesCount": 187
  }
}
```

再次调用取消点赞，`liked` 返回 `false`。

---

### 5.7 获取话题版本历史

```http
GET /api/topics/:id/revisions
```

**响应 (200)**：
```json
{
  "success": true,
  "code": 200,
  "message": "获取成功",
  "data": [
    {
      "id": 1,
      "editor": {
        "id": 1,
        "username": "心理探索者"
      },
      "editSummary": "初始版本",
      "version": 1,
      "createdAt": "2026-04-20T00:00:00Z"
    },
    {
      "id": 2,
      "editor": {
        "id": 2,
        "username": "科技观察者"
      },
      "editSummary": "补充了认知外包的相关研究",
      "version": 2,
      "createdAt": "2026-04-21T10:00:00Z"
    }
  ]
}
```

---

### 5.8 邀请协作者

```http
POST /api/topics/:id/collaborators
```

**请求头**：`Authorization: Bearer <accessToken>`

**请求体**：
```json
{
  "userId": 3,
  "role": "editor"
}
```

**权限**：话题作者

**响应 (201)**：
```json
{
  "success": true,
  "code": 201,
  "message": "邀请成功",
  "data": {
    "userId": 3,
    "username": "新协作者",
    "role": "editor",
    "joinedAt": "2026-04-26T11:00:00Z"
  }
}
```

---

## 6. 评论相关 API

### 6.1 获取评论列表

```http
GET /api/topics/:id/comments
```

**查询参数**：

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| page | integer | 否 | 页码，默认 1 |
| pageSize | integer | 否 | 每页条数，默认 20 |
| sortBy | string | 否 | 排序：oldest / newest / popular，默认 oldest |

**响应 (200)**：
```json
{
  "success": true,
  "code": 200,
  "message": "获取成功",
  "data": {
    "list": [
      {
        "id": 1,
        "author": {
          "id": 2,
          "username": "科技观察者",
          "avatar": "👩‍💻"
        },
        "content": "非常深刻的分析！",
        "highlightText": null,
        "likesCount": 45,
        "replies": [
          {
            "id": 2,
            "author": {
              "id": 1,
              "username": "心理探索者",
              "avatar": "🧑‍🔬"
            },
            "content": "说得好！",
            "parentId": 1,
            "likesCount": 12,
            "createdAt": "2026-04-21T11:00:00Z"
          }
        ],
        "createdAt": "2026-04-21T10:00:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "pageSize": 20,
      "total": 12
    }
  }
}
```

---

### 6.2 发表评论

```http
POST /api/topics/:id/comments
```

**请求头**：`Authorization: Bearer <accessToken>`

**请求体**：
```json
{
  "content": "这是一条评论",
  "parentId": null,
  "highlightText": null
}
```

**响应 (201)**：
```json
{
  "success": true,
  "code": 201,
  "message": "评论成功",
  "data": {
    "id": 13,
    "content": "这是一条评论",
    "author": {
      "id": 1,
      "username": "psychology_lover"
    },
    "createdAt": "2026-04-26T11:00:00Z"
  }
}
```

---

### 6.3 删除评论

```http
DELETE /api/comments/:id
```

**请求头**：`Authorization: Bearer <accessToken>`

**权限**：评论作者或管理员

**响应 (204)**：无内容

---

### 6.4 点赞/取消点赞评论

```http
POST /api/comments/:id/like
```

**请求头**：`Authorization: Bearer <accessToken>`

**响应 (200)**：
```json
{
  "success": true,
  "code": 200,
  "message": "点赞成功",
  "data": {
    "liked": true,
    "likesCount": 46
  }
}
```

---

## 7. 历史记录相关 API

### 7.1 获取阅读历史

```http
GET /api/users/reading-history
```

**请求头**：`Authorization: Bearer <accessToken>`

**查询参数**：

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| page | integer | 否 | 页码，默认 1 |
| pageSize | integer | 否 | 每页条数，默认 20 |

**响应 (200)**：
```json
{
  "success": true,
  "code": 200,
  "message": "获取成功",
  "data": {
    "list": [
      {
        "id": 1,
        "book": {
          "id": 1,
          "title": "梦的解析",
          "author": "西格蒙德·弗洛伊德",
          "coverImage": null
        },
        "progress": 65,
        "duration": 3600,
        "lastPosition": "第三章",
        "readAt": "2026-04-25T20:00:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "pageSize": 20,
      "total": 8
    }
  }
}
```

---

### 7.2 记录阅读进度

```http
POST /api/users/reading-history
```

**请求头**：`Authorization: Bearer <accessToken>`

**请求体**：
```json
{
  "bookId": 1,
  "progress": 65,
  "duration": 300,
  "lastPosition": "第三章"
}
```

**响应 (200)**：
```json
{
  "success": true,
  "code": 200,
  "message": "记录成功",
  "data": {
    "id": 1,
    "progress": 65,
    "updatedAt": "2026-04-26T11:00:00Z"
  }
}
```

---

### 7.3 获取浏览记录

```http
GET /api/users/browsing-history
```

**请求头**：`Authorization: Bearer <accessToken>`

**查询参数**：

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| page | integer | 否 | 页码，默认 1 |
| pageSize | integer | 否 | 每页条数，默认 20 |

**响应 (200)**：
```json
{
  "success": true,
  "code": 200,
  "message": "获取成功",
  "data": {
    "list": [
      {
        "id": 1,
        "targetType": "book",
        "targetId": 1,
        "title": "梦的解析",
        "pageType": "book_detail",
        "visitedAt": "2026-04-25T20:00:00Z"
      },
      {
        "id": 2,
        "targetType": "topic",
        "targetId": 1,
        "title": "AI时代的人类心理",
        "pageType": "topic_detail",
        "visitedAt": "2026-04-25T19:30:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "pageSize": 20,
      "total": 50
    }
  }
}
```

---

### 7.4 清除浏览记录

```http
DELETE /api/users/browsing-history
```

**请求头**：`Authorization: Bearer <accessToken>`

**响应 (204)**：无内容

---

## 8. 收藏相关 API

### 8.1 获取收藏列表

```http
GET /api/users/favorites
```

**请求头**：`Authorization: Bearer <accessToken>`

**查询参数**：

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| targetType | string | 否 | 筛选类型：book / topic |
| page | integer | 否 | 页码，默认 1 |
| pageSize | integer | 否 | 每页条数，默认 20 |

**响应 (200)**：
```json
{
  "success": true,
  "code": 200,
  "message": "获取成功",
  "data": {
    "list": [
      {
        "id": 1,
        "targetType": "book",
        "targetId": 1,
        "title": "梦的解析",
        "author": "西格蒙德·弗洛伊德",
        "createdAt": "2026-04-20T10:00:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "pageSize": 20,
      "total": 10
    }
  }
}
```

---

### 8.2 添加收藏

```http
POST /api/users/favorites
```

**请求头**：`Authorization: Bearer <accessToken>`

**请求体**：
```json
{
  "targetType": "book",
  "targetId": 1
}
```

**响应 (201)**：
```json
{
  "success": true,
  "code": 201,
  "message": "收藏成功",
  "data": {
    "id": 11,
    "targetType": "book",
    "targetId": 1,
    "createdAt": "2026-04-26T11:00:00Z"
  }
}
```

---

### 8.3 取消收藏

```http
DELETE /api/users/favorites/:id
```

**请求头**：`Authorization: Bearer <accessToken>`

**响应 (204)**：无内容

---

## 9. 管理员相关 API

### 9.1 获取仪表盘数据

```http
GET /api/admin/dashboard
```

**请求头**：`Authorization: Bearer <accessToken>`

**权限**：管理员

**响应 (200)**：
```json
{
  "success": true,
  "code": 200,
  "message": "获取成功",
  "data": {
    "stats": {
      "totalUsers": 1250,
      "totalBooks": 50,
      "totalTopics": 200,
      "totalComments": 1500,
      "todayNewUsers": 12,
      "todayActiveUsers": 156
    },
    "recentActivities": [
      {
        "type": "topic_created",
        "user": "心理探索者",
        "target": "AI时代的人类心理",
        "createdAt": "2026-04-26T10:00:00Z"
      }
    ]
  }
}
```

---

### 9.2 获取用户列表（管理员）

```http
GET /api/admin/users
```

**请求头**：`Authorization: Bearer <accessToken>`

**权限**：管理员

**查询参数**：

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| search | string | 否 | 搜索用户名/邮箱 |
| role | string | 否 | 筛选角色 |
| status | string | 否 | 筛选状态 |
| page | integer | 否 | 页码，默认 1 |
| pageSize | integer | 否 | 每页条数，默认 20 |

**响应 (200)**：
```json
{
  "success": true,
  "code": 200,
  "message": "获取成功",
  "data": {
    "list": [
      {
        "id": 1,
        "username": "psychology_lover",
        "email": "user@example.com",
        "role": "user",
        "status": "active",
        "createdAt": "2026-04-01T00:00:00Z",
        "lastLoginAt": "2026-04-26T10:00:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "pageSize": 20,
      "total": 1250
    }
  }
}
```

---

### 9.3 更新用户状态（管理员）

```http
PUT /api/admin/users/:id/status
```

**请求头**：`Authorization: Bearer <accessToken>`

**权限**：管理员

**请求体**：
```json
{
  "status": "banned",
  "reason": "发布违规内容"
}
```

**响应 (200)**：
```json
{
  "success": true,
  "code": 200,
  "message": "更新成功",
  "data": {
    "id": 1,
    "status": "banned",
    "updatedAt": "2026-04-26T11:00:00Z"
  }
}
```

---

### 9.4 获取话题列表（管理员）

```http
GET /api/admin/topics
```

**请求头**：`Authorization: Bearer <accessToken>`

**权限**：管理员

**查询参数**：

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| status | string | 否 | 筛选状态 |
| search | string | 否 | 搜索标题 |
| page | integer | 否 | 页码，默认 1 |
| pageSize | integer | 否 | 每页条数，默认 20 |

**响应 (200)**：同普通话题列表，但包含更多字段

---

### 9.5 管理话题状态（管理员）

```http
PUT /api/admin/topics/:id/status
```

**请求头**：`Authorization: Bearer <accessToken>`

**权限**：管理员

**请求体**：
```json
{
  "status": "closed",
  "reason": "话题已解决"
}
```

**响应 (200)**：
```json
{
  "success": true,
  "code": 200,
  "message": "更新成功",
  "data": {
    "id": 1,
    "status": "closed",
    "updatedAt": "2026-04-26T11:00:00Z"
  }
}
```

---

### 9.6 获取系统设置

```http
GET /api/admin/settings
```

**请求头**：`Authorization: Bearer <accessToken>`

**权限**：管理员

**响应 (200)**：
```json
{
  "success": true,
  "code": 200,
  "message": "获取成功",
  "data": {
    "siteName": "心理学天地",
    "siteDescription": "探索心灵的世界",
    "allowRegistration": true,
    "allowTopicCreation": true,
    "allowComments": true,
    "maxUploadSize": 104857600,
    "allowedFileTypes": ["pdf", "epub", "mobi"]
  }
}
```

---

### 9.7 更新系统设置

```http
PUT /api/admin/settings
```

**请求头**：`Authorization: Bearer <accessToken>`

**权限**：管理员

**请求体**：
```json
{
  "siteName": "心理学天地",
  "allowTopicCreation": true,
  "allowComments": true
}
```

**响应 (200)**：
```json
{
  "success": true,
  "code": 200,
  "message": "更新成功",
  "data": {
    "updatedAt": "2026-04-26T11:00:00Z"
  }
}
```

---

## 10. 错误码汇总

| 错误码 | 说明 | HTTP 状态码 |
|--------|------|-------------|
| 400001 | 请求参数错误 | 400 |
| 400002 | 参数校验失败 | 400 |
| 401001 | 未提供认证信息 | 401 |
| 401002 | Token 已过期 | 401 |
| 401003 | Token 无效 | 401 |
| 403001 | 无权限访问 | 403 |
| 403002 | 账号已被禁用 | 403 |
| 404001 | 用户不存在 | 404 |
| 404002 | 书籍不存在 | 404 |
| 404003 | 话题不存在 | 404 |
| 404004 | 评论不存在 | 404 |
| 409001 | 用户名已存在 | 409 |
| 409002 | 邮箱已存在 | 409 |
| 409003 | 已收藏该内容 | 409 |
| 422001 | 密码错误 | 422 |
| 422002 | 旧密码不正确 | 422 |
| 429001 | 请求过于频繁 | 429 |
| 500001 | 服务器内部错误 | 500 |
| 500002 | 数据库错误 | 500 |

---

## 11. 限流策略

| 接口 | 限流规则 |
|------|----------|
| POST /api/auth/login | 同一 IP 每分钟 5 次 |
| POST /api/auth/register | 同一 IP 每小时 10 次 |
| POST /api/auth/refresh | 同一 IP 每分钟 20 次 |
| 其他 API | 同一 IP 每分钟 100 次 |
| 已认证用户 | 每分钟 200 次 |

---

## 12. 版本控制

API 版本通过 URL 前缀控制：

```
/api/v1/books      # 当前版本
/api/v2/books      # 未来版本
```

当前所有 API 默认使用 v1 版本，即 `/api/` 前缀。
