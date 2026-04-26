# 书籍上传与阅读功能设计文档

## 1. 功能概述

实现完善的书籍上传和查阅功能：
- 上传书籍文件到后端专门的目录
- 将书籍相关信息存储到数据库
- 上传时自动处理与转换文件格式
- 保留转换后的文件用于前端渲染显示

## 2. 后端实现

### 2.1 文件上传接口 (`upload.ts`)

**存储路径：**
- 原始文件：`uploads/books/{uuid}.{ext}`
- 转换后的 EPUB：`uploads/epub/{uuid}.epub`
- 图片文件：`uploads/images/{uuid}.{ext}`

**TXT 自动转 EPUB：**
- 使用 `epubConverter.ts` 中的 `convertTextToEpub()` 函数
- 基于 JSZip 生成 EPUB 3.0 格式文件
- 包含书名、作者、章节结构

**接口返回数据：**
```json
{
  "filename": "uuid.txt",
  "originalName": "test-book.txt",
  "url": "/uploads/books/uuid.txt",
  "convertedUrl": "/uploads/epub/uuid.epub",
  "convertedType": "epub"
}
```

### 2.2 书籍管理接口 (`books.ts`, `admin.ts`)

**数据库字段：**
- `file_path`: 文件访问路径（如 `/uploads/epub/uuid.epub`）
- `file_type`: 文件类型（如 `epub`, `pdf`）

**创建/更新书籍时支持传入：**
- `filePath`: 上传后返回的文件 URL
- `fileType`: 文件类型

## 3. 前端实现

### 3.1 管理后台 (`AdminPage.tsx`)

**BookForm 组件增强：**
- 文件上传输入框（支持 PDF, EPUB, MOBI, TXT, DOC, DOCX）
- 上传状态显示（上传中、已上传）
- 转换状态显示（TXT 自动转 EPUB 提示）
- 文件信息展示（文件名、大小、类型）
- 移除文件按钮

**上传流程：**
1. 选择文件
2. 调用 `api.uploadFile()` 上传
3. 后端返回文件信息（含转换后的 EPUB 路径）
4. 优先使用 `convertedUrl` 作为 `filePath`
5. 保存书籍时一并提交 `filePath` 和 `fileType`

### 3.2 阅读器 (`BookReader.tsx`)

**阅读模式优先级：**
1. 如果 `file_path` 存在且为 PDF → PDF 模式
2. 如果 `file_path` 存在且为 EPUB → EPUB 模式
3. 否则 → 文本模式（显示数据库中的 content）

**PDF 阅读：**
- 使用 PDF.js CDN 动态加载
- 支持翻页、缩放、键盘导航

**EPUB 阅读：**
- 使用 EPUB.js CDN 动态加载
- 支持章节导航、翻页

**文本阅读：**
- 分页显示内容
- 支持字体大小调整
- 支持夜间模式

## 4. 测试验证

### 4.1 文件上传测试
```bash
curl -X POST http://localhost:3001/api/upload/books \
  -H "Authorization: Bearer {token}" \
  -F "file=@test-book.txt"
```

**预期结果：**
- 文件保存到 `uploads/books/`
- TXT 文件自动转换为 EPUB 保存到 `uploads/epub/`
- 返回包含 `convertedUrl` 的 JSON

### 4.2 书籍创建测试
```bash
curl -X POST http://localhost:3001/api/admin/books \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "测试书籍",
    "author": "测试作者",
    "categoryId": "...",
    "content": "书籍内容",
    "filePath": "/uploads/epub/uuid.epub",
    "fileType": "epub"
  }'
```

### 4.3 文件访问测试
```bash
curl http://localhost:3001/uploads/epub/uuid.epub
```

**预期结果：** HTTP 200，返回 EPUB 文件内容

## 5. 目录结构

```
psychology-api/
  uploads/
    books/          # 原始上传文件
    epub/           # 转换后的 EPUB 文件
    images/         # 上传的图片
    general/        # 其他文件
```

## 6. 数据库表结构

```sql
CREATE TABLE books (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  author TEXT NOT NULL,
  file_path TEXT,          -- 文件路径
  file_type TEXT,          -- 文件类型
  content TEXT NOT NULL,   -- 文本内容（备用）
  ...
);
```

## 7. 注意事项

1. **文件大小限制**：50MB
2. **支持的格式**：PDF, EPUB, MOBI, TXT, DOC, DOCX
3. **TXT 自动转换**：仅 TXT 文件会自动转换为 EPUB
4. **优先加载文件**：阅读器优先加载上传的文件，没有文件时显示文本内容
5. **静态文件服务**：`uploads` 目录通过 Express 静态文件中间件提供服务
