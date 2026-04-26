# 生产环境部署指南

## 1. 系统要求

### 服务器配置建议
- **CPU**: 2核及以上
- **内存**: 4GB及以上
- **硬盘**: 50GB SSD及以上
- **操作系统**: Ubuntu 22.04 LTS / CentOS 8 / Windows Server 2019
- **网络**: 公网IP，带宽5Mbps及以上

### 软件环境
- Node.js 18+
- MySQL 8.0+
- Nginx (推荐)
- PM2 (Node.js进程管理)

---

## 2. MySQL 数据库安装与配置

### 2.1 Ubuntu/Debian 安装

```bash
# 更新系统
sudo apt update && sudo apt upgrade -y

# 安装 MySQL Server
sudo apt install mysql-server -y

# 启动并设置开机自启
sudo systemctl start mysql
sudo systemctl enable mysql

# 检查状态
sudo systemctl status mysql
```

### 2.2 CentOS/RHEL 安装

```bash
# 安装 MySQL
sudo yum install mysql-server -y

# 启动服务
sudo systemctl start mysqld
sudo systemctl enable mysqld
```

### 2.3 Windows 安装

1. 下载 MySQL Installer: https://dev.mysql.com/downloads/installer/
2. 运行安装程序，选择 "Server only" 或 "Full" 安装
3. 配置 root 密码为 `root123`
4. 完成安装并启动服务

### 2.4 配置 root 账号和密码

```bash
# 登录 MySQL
sudo mysql -u root

# 设置 root 密码
ALTER USER 'root'@'localhost' IDENTIFIED WITH mysql_native_password BY 'root123';

# 创建远程访问 root 用户
CREATE USER 'root'@'%' IDENTIFIED WITH mysql_native_password BY 'root123';
GRANT ALL PRIVILEGES ON *.* TO 'root'@'%' WITH GRANT OPTION;

# 刷新权限
FLUSH PRIVILEGES;

# 退出
EXIT;
```

### 2.5 允许远程连接

```bash
# 编辑 MySQL 配置文件
sudo nano /etc/mysql/mysql.conf.d/mysqld.cnf
# 或 sudo nano /etc/my.cnf

# 找到并修改以下行
bind-address = 0.0.0.0

# 重启 MySQL
sudo systemctl restart mysql
```

### 2.6 创建项目数据库

```bash
mysql -u root -p
# 输入密码: root123

# 创建数据库
CREATE DATABASE psychology CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

# 验证
SHOW DATABASES;
EXIT;
```

---

## 3. SSH 配置（允许 root 登录）

### 3.1 修改 SSH 配置

```bash
# 编辑 SSH 配置文件
sudo nano /etc/ssh/sshd_config

# 修改以下配置项
PermitRootLogin yes
PasswordAuthentication yes

# 保存并退出 (Ctrl+O, Enter, Ctrl+X)

# 重启 SSH 服务
sudo systemctl restart sshd
# 或 sudo service ssh restart
```

### 3.2 设置 root 密码

```bash
sudo passwd root
# 输入新密码: root123
# 确认密码: root123
```

### 3.3 验证 SSH 连接

```bash
# 从另一台机器测试
ssh root@your-server-ip
# 密码: root123
```

### 3.4 安全建议（可选）

生产环境建议配置 SSH 密钥登录：

```bash
# 在本地生成密钥对
ssh-keygen -t rsa -b 4096

# 复制公钥到服务器
ssh-copy-id root@your-server-ip

# 然后禁用密码登录
sudo nano /etc/ssh/sshd_config
PasswordAuthentication no
PermitRootLogin prohibit-password

sudo systemctl restart sshd
```

---

## 4. 后端服务部署

### 4.1 安装 Node.js

```bash
# 使用 NodeSource 安装 Node.js 18
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# 验证安装
node -v
npm -v
```

### 4.2 安装 PM2

```bash
sudo npm install -g pm2
```

### 4.3 部署后端代码

```bash
# 创建应用目录
sudo mkdir -p /opt/psychology
sudo chown $USER:$USER /opt/psychology

# 复制项目文件到服务器
cd /opt/psychology
# 使用 git clone 或 scp 上传代码

# 安装依赖
cd psychology-api
npm install

# 安装 MySQL 驱动
npm install mysql2

# 创建生产环境配置
cp .env.production .env
```

### 4.4 配置生产环境变量

编辑 `.env` 文件：

```env
PORT=3001
NODE_ENV=production

# JWT 配置（生产环境务必修改）
JWT_SECRET=your-strong-secret-key-here-min-32-chars
JWT_REFRESH_SECRET=your-strong-refresh-secret-key-here
JWT_EXPIRES_IN=24h
JWT_REFRESH_EXPIRES_IN=7d

# MySQL 数据库配置
DB_TYPE=mysql
DB_HOST=localhost
DB_PORT=3306
DB_NAME=psychology
DB_USER=root
DB_PASSWORD=root123

# 文件上传
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=52428800

# 限流配置
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# 管理员默认账号
ADMIN_DEFAULT_USERNAME=admin
ADMIN_DEFAULT_PASSWORD=admin123456
```

### 4.5 初始化数据库

```bash
# 构建项目
npm run build

# 初始化 MySQL 数据库表
node dist/database/mysql-init.js

# 导入种子数据
node dist/database/seed.js
```

### 4.6 使用 PM2 启动服务

```bash
# 创建 PM2 配置文件
cat > ecosystem.config.js << 'EOF'
module.exports = {
  apps: [{
    name: 'psychology-api',
    script: './dist/index.js',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 3001
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    merge_logs: true,
    max_memory_restart: '500M',
    restart_delay: 3000,
    max_restarts: 5,
    min_uptime: '10s'
  }]
};
EOF

# 创建日志目录
mkdir -p logs

# 启动服务
pm2 start ecosystem.config.js

# 保存 PM2 配置
pm2 save

# 设置开机自启
pm2 startup
```

### 4.7 PM2 常用命令

```bash
# 查看状态
pm2 status

# 查看日志
pm2 logs psychology-api

# 重启服务
pm2 restart psychology-api

# 停止服务
pm2 stop psychology-api

# 删除服务
pm2 delete psychology-api
```

---

## 5. 前端部署

### 5.1 构建前端

```bash
cd /opt/psychology/psychology-site

# 安装依赖
npm install

# 构建生产版本
npm run build

# 构建输出在 dist/ 目录
```

### 5.2 配置 Nginx

```bash
# 安装 Nginx
sudo apt install nginx -y

# 创建站点配置
sudo nano /etc/nginx/sites-available/psychology
```

添加以下内容：

```nginx
server {
    listen 80;
    server_name your-domain.com;
    
    # 前端静态文件
    location / {
        root /opt/psychology/psychology-site/dist;
        index index.html;
        try_files $uri $uri/ /index.html;
    }
    
    # API 代理
    location /api/ {
        proxy_pass http://localhost:3001/api/;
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
        alias /opt/psychology/psychology-api/uploads/;
    }
    
    # Gzip 压缩
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;
}
```

启用站点：

```bash
sudo ln -s /etc/nginx/sites-available/psychology /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### 5.3 配置 HTTPS（可选但推荐）

```bash
# 安装 Certbot
sudo apt install certbot python3-certbot-nginx -y

# 申请 SSL 证书
sudo certbot --nginx -d your-domain.com

# 自动续期
sudo certbot renew --dry-run
```

---

## 6. 防火墙配置

```bash
# 安装 UFW
sudo apt install ufw -y

# 默认策略
sudo ufw default deny incoming
sudo ufw default allow outgoing

# 允许 SSH
sudo ufw allow 22/tcp

# 允许 HTTP/HTTPS
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# 允许 MySQL（如果需要远程访问，建议限制IP）
sudo ufw allow from 192.168.1.0/24 to any port 3306

# 启用防火墙
sudo ufw enable

# 查看状态
sudo ufw status
```

---

## 7. 数据库备份策略

### 7.1 创建备份脚本

```bash
sudo nano /opt/psychology/backup.sh
```

添加以下内容：

```bash
#!/bin/bash

# 配置
DB_NAME="psychology"
DB_USER="root"
DB_PASS="root123"
BACKUP_DIR="/opt/psychology/backups"
DATE=$(date +%Y%m%d_%H%M%S)
RETENTION_DAYS=30

# 创建备份目录
mkdir -p $BACKUP_DIR

# 备份数据库
mysqldump -u$DB_USER -p$DB_PASS --single-transaction --routines --triggers $DB_NAME | gzip > $BACKUP_DIR/psychology_$DATE.sql.gz

# 删除过期备份
find $BACKUP_DIR -name "psychology_*.sql.gz" -mtime +$RETENTION_DAYS -delete

# 记录日志
echo "[$(date)] Backup completed: psychology_$DATE.sql.gz" >> $BACKUP_DIR/backup.log
```

### 7.2 设置定时任务

```bash
chmod +x /opt/psychology/backup.sh

# 编辑 crontab
crontab -e

# 每天凌晨3点备份
0 3 * * * /opt/psychology/backup.sh
```

---

## 8. 监控与日志

### 8.1 查看应用日志

```bash
# PM2 日志
pm2 logs psychology-api

# Nginx 访问日志
sudo tail -f /var/log/nginx/access.log

# Nginx 错误日志
sudo tail -f /var/log/nginx/error.log

# MySQL 错误日志
sudo tail -f /var/log/mysql/error.log
```

### 8.2 系统监控

```bash
# 安装 htop
sudo apt install htop -y

# 查看系统资源
htop

# 查看磁盘使用
df -h

# 查看内存使用
free -h
```

---

## 9. 故障排查

### 9.1 服务无法启动

```bash
# 检查端口占用
sudo netstat -tlnp | grep 3001

# 检查 Node.js 进程
ps aux | grep node

# 查看详细错误
pm2 logs psychology-api --lines 100
```

### 9.2 数据库连接失败

```bash
# 测试 MySQL 连接
mysql -u root -p -h localhost -P 3306

# 检查 MySQL 状态
sudo systemctl status mysql

# 查看 MySQL 错误日志
sudo tail -f /var/log/mysql/error.log
```

### 9.3 前端无法访问

```bash
# 检查 Nginx 配置
sudo nginx -t

# 检查 Nginx 状态
sudo systemctl status nginx

# 检查前端构建文件
ls -la /opt/psychology/psychology-site/dist/
```

---

## 10. 更新部署

```bash
cd /opt/psychology

# 拉取最新代码
git pull origin main

# 更新后端
cd psychology-api
npm install
npm run build
pm2 restart psychology-api

# 更新前端
cd ../psychology-site
npm install
npm run build

# 重启 Nginx
sudo systemctl restart nginx
```

---

## 11. 安全加固

### 11.1 MySQL 安全

```sql
-- 删除匿名用户
DELETE FROM mysql.user WHERE User='';

-- 删除测试数据库
DROP DATABASE IF EXISTS test;

-- 刷新权限
FLUSH PRIVILEGES;
```

### 11.2 文件权限

```bash
# 设置正确的文件权限
sudo chown -R www-data:www-data /opt/psychology/psychology-site/dist
sudo chmod -R 755 /opt/psychology/psychology-site/dist

sudo chown -R $USER:$USER /opt/psychology/psychology-api/uploads
sudo chmod -R 755 /opt/psychology/psychology-api/uploads
```

---

## 12. 快速启动脚本

创建一键部署脚本：

```bash
sudo nano /opt/psychology/deploy.sh
```

```bash
#!/bin/bash
set -e

echo "🚀 开始部署心理学天地..."

# 更新代码
cd /opt/psychology
git pull origin main 2>/dev/null || echo "跳过代码更新"

# 部署后端
echo "📦 部署后端服务..."
cd psychology-api
npm install
npm run build

# 检查是否需要初始化数据库
if [ ! -f ".db_initialized" ]; then
    echo "🗄️ 初始化数据库..."
    node dist/database/mysql-init.js
    node dist/database/seed.js
    touch .db_initialized
fi

pm2 restart psychology-api || pm2 start ecosystem.config.js

# 部署前端
echo "🎨 部署前端..."
cd ../psychology-site
npm install
npm run build

# 重启 Nginx
echo "🌐 重启 Nginx..."
sudo nginx -t && sudo systemctl restart nginx

echo "✅ 部署完成！"
echo "🌐 访问地址: http://your-domain.com"
echo "📚 API地址: http://your-domain.com/api/health"
```

```bash
chmod +x /opt/psychology/deploy.sh
```

---

## 13. 联系与支持

如有问题，请检查：
1. 日志文件获取详细错误信息
2. 确保所有服务正常运行
3. 检查防火墙和网络配置
4. 验证数据库连接配置
