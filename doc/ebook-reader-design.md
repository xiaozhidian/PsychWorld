# 电子书阅读系统设计与实现文档

## 一、方案选择

### 1.1 需求分析

网站需要支持多种电子书格式的在线阅读：
- **PDF** - 扫描版或排版版电子书籍
- **EPUB** - 标准电子书格式
- **TXT** - 纯文本格式
- **MOBI** - Kindle格式（可选）

### 1.2 方案对比

| 方案 | 优点 | 缺点 | 适用场景 |
|------|------|------|---------|
| 统一转EPUB | 阅读体验一致，自适应屏幕 | 转换可能丢失格式 | 文字版PDF、TXT |
| 保留原格式 | 格式完整保留 | 需要多个阅读器 | 扫描版PDF |
| 纯文本渲染 | 最简单快速 | 无排版功能 | TXT文件 |

### 1.3 最终方案（混合策略）

**采用"智能路由"方案，根据文件类型选择最佳渲染方式：**

```
用户上传文件
    ↓
后端识别文件类型
    ↓
    ├─ TXT → 自动转换为EPUB → 前端用EPUB阅读器
    ├─ EPUB → 直接存储 → 前端用EPUB阅读器
    ├─ PDF → 直接存储 → 前端用PDF.js渲染
    └─ MOBI → 提示下载 → 暂不支持在线阅读
```

**选择理由：**
1. **TXT转EPUB**：TXT是纯文本，转换为EPUB后可以获得自适应排版、字体调整等阅读功能
2. **PDF保留原格式**：PDF是固定版式，转换会丢失排版，直接用PDF.js渲染最佳
3. **开发效率高**：只需维护EPUB和PDF两种阅读器，降低维护成本
4. **用户体验好**：每种格式都用最适合的方式呈现

---

## 二、系统架构

### 2.1 整体架构

```
┌─────────────────────────────────────────────────────────────┐
│                        前端 (React)                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ BookReader   │  │  EPUB模式    │  │  PDF模式     │      │
│  │  (阅读器组件) │  │  (文本渲染)  │  │  (PDF.js)   │      │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘      │
│         │                 │                  │              │
│         └─────────────────┴──────────────────┘              │
│                           │                                 │
│                    ┌──────┴──────┐                         │
│                    │ BookDetail  │  (书籍详情页)            │
│                    └──────┬──────┘                         │
└───────────────────────────┼─────────────────────────────────┘
                            │ HTTP/JSON + 文件下载
┌───────────────────────────┼─────────────────────────────────┐
│                      后端 (Express)                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ /api/upload  │  │ epubConverter│  │ /uploads     │      │
│  │  文件上传    │  │  EPUB转换器  │  │  静态文件    │      │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘      │
│         │                 │                  │              │
│         └─────────────────┴──────────────────┘              │
│                           │                                 │
│                    ┌──────┴──────┐                         │
│                    │ SQLite/MySQL│  (数据库)                │
│                    └─────────────┘                         │
└─────────────────────────────────────────────────────────────┘
```

### 2.2 数据流

**上传流程：**
```
管理员上传TXT文件
    ↓
POST /api/upload/books
    ↓
后端保存原始文件到 /uploads/books/
    ↓
检测到是TXT格式 → 调用 convertTextToEpub()
    ↓
生成EPUB文件到 /uploads/epub/
    ↓
返回 { url: "/uploads/books/xxx.txt", convertedUrl: "/uploads/epub/xxx.epub" }
    ↓
前端保存 file_path 和 file_type 到数据库
```

**阅读流程：**
```
用户点击"开始阅读"
    ↓
BookReader组件根据 file_type 选择渲染模式
    ↓
    ├─ EPUB/TXT → 文本渲染模式（字体大小可调、夜间模式）
    └─ PDF → PDF.js渲染模式（分页浏览）
```

---

## 三、后端实现

### 3.1 EPUB转换器

**文件**：`psychology-api/src/utils/epubConverter.ts`

**核心功能**：
- `convertTextToEpub(title, author, content, outputPath)` - 将纯文本转换为EPUB
- `generateEpubFromBook(bookId, title, author, content, uploadDir)` - 从数据库书籍生成EPUB

**实现原理**：
1. 使用 `JSZip` 创建ZIP压缩包（EPUB本质是ZIP）
2. 按照EPUB规范创建必要文件：
   - `mimetype` - 声明文件类型
   - `META-INF/container.xml` - 容器文件
   - `OEBPS/content.opf` - 包清单
   - `OEBPS/toc.ncx` - 目录导航
   - `OEBPS/page1.xhtml` - 内容页面
3. 自动检测标题格式（一、二、三...）并生成HTML标题标签
4. 生成符合EPUB 3.0标准的文件

**代码示例**：
```typescript
const zip = new JSZip();
zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' });
// ... 添加其他文件
const buffer = await zip.generateAsync({ type: 'nodebuffer' });
fs.writeFileSync(outputPath, buffer);
```

### 3.2 上传接口增强

**文件**：`psychology-api/src/routes/upload.ts`

**修改内容**：
- 上传TXT文件时自动调用转换器生成EPUB
- 返回 `convertedUrl` 和 `convertedType` 字段
- 转换失败时仍返回原始文件

```typescript
if (ext === '.txt') {
  const txtContent = fs.readFileSync(req.file.path, 'utf-8');
  await convertTextToEpub(title, author, txtContent, epubPath);
  convertedUrl = `/uploads/epub/${epubFileName}`;
  convertedType = 'epub';
}
```

---

## 四、前端实现

### 4.1 阅读器组件

**文件**：`psychology-site/src/components/BookReader.tsx`

**功能特性**：

| 功能 | 说明 |
|------|------|
| 智能模式切换 | 根据文件类型自动选择PDF/EPUB/文本模式 |
| 字体大小调节 | 12px-32px 范围调节 |
| 夜间模式 | 黑底白字，保护眼睛 |
| PDF翻页 | 支持上一页/下一页，键盘左右键 |
| 文本分页 | 长文本自动分页显示 |
| 全屏阅读 | 沉浸式阅读体验 |

**三种渲染模式**：

1. **PDF模式**
   - 使用 `pdfjs-dist` 库
   - Canvas渲染PDF页面
   - 支持缩放和翻页

2. **EPUB模式**
   - 提供EPUB下载链接
   - 同时显示文本内容预览
   - 支持内容导读

3. **文本模式**（默认）
   - 直接渲染书籍 `content` 字段
   - 自动识别标题格式
   - 支持字体大小和主题切换

### 4.2 书籍详情页

**文件**：`psychology-site/src/pages/BookDetailPage.tsx`

**新增功能**：
- "开始阅读"按钮 - 打开BookReader组件
- "下载文件"按钮 - 下载原始文件
- 文件类型标签显示（PDF/EPUB/TXT）

---

## 五、数据库设计

### 5.1 books表字段

| 字段名 | 类型 | 说明 |
|--------|------|------|
| id | VARCHAR(36) | 主键 |
| title | VARCHAR(255) | 书名 |
| author | VARCHAR(100) | 作者 |
| content | TEXT | 书籍内容（文本） |
| file_path | TEXT | 上传文件路径 |
| file_type | TEXT | 文件类型（pdf/epub/txt） |
| category_id | VARCHAR(36) | 分类ID |

### 5.2 文件存储结构

```
psychology-api/uploads/
├── books/           # 原始上传文件
│   ├── xxx.pdf
│   ├── xxx.txt
│   └── xxx.epub
├── epub/            # 转换后的EPUB
│   ├── xxx.epub
│   └── yyy.epub
├── images/          # 上传的图片
│   └── xxx.jpg
└── general/         # 其他文件
    └── xxx.pdf
```

---

## 六、API接口

### 6.1 文件上传

```
POST /api/upload/books

请求头：
  Authorization: Bearer <JWT_TOKEN>
  Content-Type: multipart/form-data

请求体：
  file: <文件>
  title: <书名（可选）>
  author: <作者（可选）>

响应：
{
  "success": true,
  "data": {
    "filename": "xxx.txt",
    "originalName": "book.txt",
    "url": "/uploads/books/xxx.txt",
    "convertedUrl": "/uploads/epub/xxx.epub",  // TXT转换后
    "convertedType": "epub"
  }
}
```

### 6.2 获取书籍详情

```
GET /api/books/:id

响应：
{
  "success": true,
  "data": {
    "id": "xxx",
    "title": "书名",
    "author": "作者",
    "content": "内容...",
    "file_path": "/uploads/books/xxx.pdf",
    "file_type": "pdf",
    "category_name": "分类名",
    "view_count": 100
  }
}
```

---

## 七、使用说明

### 7.1 管理员上传书籍

1. 登录后台管理 `/admin`
2. 进入"书籍管理" → "添加书籍"
3. 填写书名、作者、选择分类
4. 上传文件（支持PDF/EPUB/TXT）
5. 系统自动处理：
   - TXT → 转换为EPUB
   - PDF/EPUB → 直接保存
6. 保存书籍信息

### 7.2 用户阅读书籍

1. 访问"心理学典籍"页面
2. 点击感兴趣的书籍
3. 在书籍详情页点击"开始阅读"
4. 根据文件类型自动选择阅读模式：
   - **PDF**：分页浏览，支持键盘翻页
   - **EPUB/TXT**：文本渲染，支持字体调节和夜间模式

### 7.3 阅读器操作

| 操作 | 说明 |
|------|------|
 字体+ | 增大字体 |
| 字体- | 减小字体 |
| 夜间模式 | 切换黑底白字 |
| 上一页/下一页 | PDF翻页 |
| ESC | 关闭阅读器 |

---

## 八、技术栈

### 8.1 后端

| 技术 | 用途 |
|------|------|
| Node.js + Express | API服务 |
| Multer | 文件上传 |
| JSZip | EPUB生成 |
| better-sqlite3 | 数据库 |

### 8.2 前端

| 技术 | 用途 |
|------|------|
| React + TypeScript | UI框架 |
| epubjs | EPUB渲染（预留） |
| pdfjs-dist | PDF渲染 |
| Tailwind CSS | 样式 |
| Lucide React | 图标 |

---

## 九、文件清单

### 9.1 新增文件

| 文件 | 说明 |
|------|------|
| `psychology-api/src/utils/epubConverter.ts` | EPUB转换工具 |
| `psychology-site/src/components/BookReader.tsx` | 阅读器组件 |

### 9.2 修改文件

| 文件 | 修改内容 |
|------|---------|
| `psychology-api/src/routes/upload.ts` | 上传时自动转换TXT为EPUB |
| `psychology-site/src/pages/BookDetailPage.tsx` | 添加阅读器入口和下载按钮 |

---

## 十、测试验证

### 10.1 EPUB转换测试

```bash
# 测试EPUB生成
node -e "
const { convertTextToEpub } = require('./dist/utils/epubConverter');
convertTextToEpub('测试', '作者', '内容', 'test.epub');
"
# 输出：✅ EPUB生成成功，文件大小：3227 字节
```

### 10.2 上传接口测试

```bash
# 上传TXT文件
curl -X POST http://localhost:3001/api/upload/books \
  -H "Authorization: Bearer <token>" \
  -F "file=@test.txt" \
  -F "title=测试书籍"

# 响应包含 convertedUrl 字段
```

### 10.3 阅读器测试

1. 访问书籍详情页
2. 点击"开始阅读"
3. 验证：
   - PDF文件 → 显示PDF渲染器
   - TXT/EPUB → 显示文本阅读器
   - 字体调节正常
   - 夜间模式切换正常

---

## 十一、未来扩展

### 11.1 可扩展功能

1. **阅读进度同步**：记录用户阅读位置，换设备继续阅读
2. **书签功能**：用户可添加书签
3. **笔记功能**：高亮文本并添加笔记
4. **全文搜索**：在书籍内容中搜索关键词
5. **目录导航**：EPUB目录自动解析

### 11.2 性能优化

1. **PDF分片加载**：大PDF文件分页加载
2. **EPUB缓存**：已转换的EPUB文件缓存
3. **图片懒加载**：书籍中的图片延迟加载

---

## 十二、总结

本方案采用"智能路由"策略，根据文件类型选择最佳渲染方式：

- **TXT → EPUB**：自动转换，获得自适应排版
- **PDF → PDF.js**：保留原格式，分页浏览
- **EPUB → 文本渲染**：直接显示内容

优势：
1. 实现简单，维护成本低
2. 用户体验好，每种格式都有最佳呈现
3. 扩展性强，未来可添加更多格式支持
