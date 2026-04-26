# 心理学天地 - 部署指南

## 项目概述

心理学天地是一个全栈心理学知识共享平台，包含：
- **前端**: React 19 + Vite + Tailwind CSS + TypeScript
- **后端**: Express + TypeScript + SQLite(开发) / MySQL(生产)
- **功能**: 心理学典籍、话题讨论、用户系统、后台管理

---

## 环境要求

- Node.js >= 18.0.0
- npm >= 9.0.0
- MySQL 8.0+ (生产环境可选)

---

## 一、开发环境部署

### 1. 克隆代码

```bash
git clone https://gitee.com/xiaozhidian/Psychology.git
cd Psychology
```

### 2. 安装依赖

```bash
# 安装后端依赖
cd psychology-api
npm install

# 安装前端依赖
cd ../psychology-site
npm install
```

### 3. 配置环境变量

#### 后端配置 (psychology-api/.env)

```env
# 服务器配置
PORT=3001
NODE_ENV=development

# JWT 密钥（开发环境可使用任意字符串，生产环境必须生成强密钥）
JWT_SECRET=your-jwt-secret-key
JWT_REFRESH_SECRET=your-jwt-refresh-secret
JWT_EXPIRES_IN=24h
JWT_REFRESH_EXPIRES_IN=7d

# 数据库配置（开发环境使用 SQLite）
DB_TYPE=sqlite
DB_PATH=./data/psychology.db

# 上传配置
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=52428800

# 管理员默认账户
ADMIN_DEFAULT_USERNAME=admin
ADMIN_DEFAULT_PASSWORD=admin123456

# CORS 配置（可选，默认允许 localhost）
CORS_ORIGIN=http://localhost:5173,http://localhost:5174
```

#### 前端配置 (psychology-site/.env)

```env
VITE_API_URL=http://localhost:3001/api
```

### 4. 启动服务

```bash
# 终端 1：启动后端
cd psychology-api
npm run dev

# 终端 2：启动前端
cd psychology-site
npm run dev
```

### 5. 访问应用

- 前端: http://localhost:5173
- 后端 API: http://localhost:3001
- 健康检查: http://localhost:3001/api/health

---

## 二、生产环境部署

### 1. 生成强密钥

```bash
# 生成 JWT 密钥
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### 2. 后端生产配置 (psychology-api/.env.production)

```env
PORT=3001
NODE_ENV=production

# 必须使用强密钥
JWT_SECRET=your-64-char-hex-secret
JWT_REFRESH_SECRET=your-64-char-hex-refresh-secret
JWT_EXPIRES_IN=24h
JWT_REFRESH_EXPIRES_IN=7d

# 生产环境使用 MySQL
DB_TYPE=mysql
DB_HOST=localhost
DB_PORT=3306
DB_USER=psychology_user
DB_PASSWORD=your-strong-password
DB_NAME=psychology

# 上传配置
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=52428800

# CORS 配置（只允许特定域名）
CORS_ORIGIN=https://your-domain.com
```

### 3. 构建前端

```bash
cd psychology-site
npm run build
```

构建产物位于 `psychology-site/dist/` 目录。

### 4. 使用 PM2 启动后端

```bash
npm install -g pm2

cd psychology-api
npm run build

# 启动服务
pm2 start dist/index.js --name psychology-api

# 查看状态
pm2 status

# 重启
pm2 restart psychology-api
```

### 5. Nginx 配置示例

```nginx
server {
    listen 80;
    server_name your-domain.com;

    # 前端静态文件
    location / {
        root /path/to/psychology-site/dist;
        try_files $uri $uri/ /index.html;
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
        proxy_cache_bypass $http_upgrade;
    }

    # 上传文件代理
    location /uploads/ {
        proxy_pass http://localhost:3001;
    }
}
```

### 6. HTTPS 配置 (Let's Encrypt)

```bash
# 安装 certbot
sudo apt install certbot python3-certbot-nginx

# 申请证书
sudo certbot --nginx -d your-domain.com

# 自动续期
sudo certbot renew --dry-run
```

---

## 三、Docker 部署

### Dockerfile (后端)

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npm run build

EXPOSE 3001

CMD ["node", "dist/index.js"]
```

### docker-compose.yml

```yaml
version: '3.8'

services:
  api:
    build: ./psychology-api
    ports:
      - "3001:3001"
    environment:
      - NODE_ENV=production
      - JWT_SECRET=${JWT_SECRET}
      - DB_TYPE=mysql
      - DB_HOST=mysql
      - DB_USER=psychology
      - DB_PASSWORD=${DB_PASSWORD}
    volumes:
      - ./uploads:/app/uploads
    depends_on:
      - mysql

  mysql:
    image: mysql:8.0
    environment:
      - MYSQL_ROOT_PASSWORD=${DB_ROOT_PASSWORD}
      - MYSQL_DATABASE=psychology
      - MYSQL_USER=psychology
      - MYSQL_PASSWORD=${DB_PASSWORD}
    volumes:
      - mysql_data:/var/lib/mysql

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./psychology-site/dist:/usr/share/nginx/html
      - ./nginx.conf:/etc/nginx/conf.d/default.conf
    depends_on:
      - api

volumes:
  mysql_data:
```

---

## 四、跨平台迁移注意事项

### 1. 数据库迁移

**SQLite → MySQL**

```bash
# 导出 SQLite 数据
sqlite3 data/psychology.db .dump > backup.sql

# 修改 SQL 语句适配 MySQL
# - 替换 AUTOINCREMENT 为 AUTO_INCREMENT
# - 替换 INTEGER 为 INT
# - 去掉 SQLite 特有的语法

# 导入 MySQL
mysql -u psychology_user -p psychology < backup.sql
```

### 2. 文件路径

- Windows: 使用 `\\` 或 `/`
- Linux/macOS: 使用 `/`
- 代码中使用 `path.join()` 自动处理

### 3. 环境变量

- Windows: `set VARIABLE=value`
- Linux/macOS: `export VARIABLE=value`

---

## 五、常见问题

### Q1: 前端无法连接后端

检查：
1. 后端服务是否启动 (`npm run dev`)
2. CORS 配置是否包含前端地址
3. 前端 `.env` 中的 `VITE_API_URL` 是否正确

### Q2: 样式丢失/页面乱码

解决：
```bash
cd psychology-site
rm -rf node_modules dist
npm install
npm run dev
```

### Q3: 上传文件失败

检查：
1. `uploads` 目录是否存在且有写入权限
2. `MAX_FILE_SIZE` 是否足够大
3. Nginx 的 `client_max_body_size` 配置

### Q4: JWT 验证失败

检查：
1. `JWT_SECRET` 是否设置
2. Token 是否过期
3. 前端是否正确携带 Authorization Header

---

## 六、安全建议

1. **生产环境必须修改默认密码**
2. **使用强 JWT 密钥**（至少 64 位随机字符）
3. **配置 HTTPS**（Let's Encrypt 免费证书）
4. **限制 CORS 域名**（不要设置为 `*`）
5. **定期备份数据库**
6. **使用非 root 账户运行 Node.js**

---

## 七、项目结构

```
Psychology/
├── psychology-api/          # 后端
│   ├── src/
│   │   ├── config/          # 配置
│   │   ├── database/        # 数据库
│   │   ├── middleware/      # 中间件
│   │   ├── routes/          # 路由
│   │   ├── utils/           # 工具
│   │   └── index.ts         # 入口
│   ├── uploads/             # 上传文件
│   ├── .env                 # 环境变量
│   └── package.json
├── psychology-site/         # 前端
│   ├── src/
│   │   ├── components/      # 组件
│   │   ├── pages/           # 页面
│   │   ├── services/        # API 服务
│   │   ├── context/         # 状态管理
│   │   └── App.tsx          # 路由
│   ├── dist/                # 构建产物
│   ├── .env                 # 环境变量
│   └── package.json
└── doc/                     # 文档
```

---

## 八、联系方式

- 仓库: https://gitee.com/xiaozhidian/Psychology
- GitHub: https://github.com/xiaozhidian/PsychWorld
