# MySQL 数据库安装部署指南

## 1. MySQL 安装

### Windows

```bash
# 下载 MySQL Installer
# https://dev.mysql.com/downloads/installer/

# 或使用 Chocolatey
choco install mysql

# 或使用 Scoop
scoop install mysql
```

### Linux (Ubuntu/Debian)

```bash
# 更新包列表
sudo apt update

# 安装 MySQL Server
sudo apt install mysql-server -y

# 启动 MySQL 服务
sudo systemctl start mysql
sudo systemctl enable mysql

# 检查状态
sudo systemctl status mysql
```

### Linux (CentOS/RHEL)

```bash
# 安装 MySQL
sudo yum install mysql-server -y

# 启动服务
sudo systemctl start mysqld
sudo systemctl enable mysqld
```

### macOS

```bash
# 使用 Homebrew
brew install mysql

# 启动服务
brew services start mysql
```

## 2. MySQL 配置

### 设置 root 密码

```bash
# Linux
sudo mysql_secure_installation

# 或手动设置
sudo mysql -u root

# 在 MySQL 命令行中
ALTER USER 'root'@'localhost' IDENTIFIED WITH mysql_native_password BY 'root123';
FLUSH PRIVILEGES;
EXIT;
```

### 允许远程连接

```bash
# 编辑 MySQL 配置文件
# Linux: /etc/mysql/mysql.conf.d/mysqld.cnf
# Windows: C:\ProgramData\MySQL\MySQL Server 8.0\my.ini

# 找到 bind-address 并注释掉或修改为
bind-address = 0.0.0.0

# 重启 MySQL
sudo systemctl restart mysql
```

### 创建数据库和用户

```bash
mysql -u root -p

# 输入密码: root123

# 创建数据库
CREATE DATABASE psychology CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

# 创建用户并授权
CREATE USER 'root'@'%' IDENTIFIED BY 'root123';
GRANT ALL PRIVILEGES ON psychology.* TO 'root'@'%';
FLUSH PRIVILEGES;

# 验证
SHOW DATABASES;
EXIT;
```

## 3. SSH 配置（允许 root 登录）

### Linux

```bash
# 编辑 SSH 配置文件
sudo nano /etc/ssh/sshd_config

# 修改以下配置
PermitRootLogin yes
PasswordAuthentication yes

# 重启 SSH 服务
sudo systemctl restart sshd

# 设置 root 密码
sudo passwd root
# 输入密码: root123
```

### 验证 SSH 连接

```bash
# 从另一台机器测试
ssh root@your-server-ip
# 密码: root123
```

## 4. 项目数据库迁移

### 安装 MySQL 依赖

```bash
cd psychology-api
npm install mysql2
```

### 修改数据库连接配置

编辑 `.env` 文件：

```env
DB_TYPE=mysql
DB_HOST=localhost
DB_PORT=3306
DB_NAME=psychology
DB_USER=root
DB_PASSWORD=root123
```

### 运行数据库迁移

```bash
# 初始化数据库表
npm run db:init

# 导入种子数据
npm run db:seed
```

## 5. 数据库表结构

### 用户表 (users)

```sql
CREATE TABLE users (
  id VARCHAR(36) PRIMARY KEY,
  username VARCHAR(20) UNIQUE NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  nickname VARCHAR(50),
  avatar VARCHAR(255),
  bio TEXT,
  role ENUM('user', 'admin') DEFAULT 'user',
  status ENUM('active', 'inactive', 'banned') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  last_login_at TIMESTAMP NULL,
  INDEX idx_username (username),
  INDEX idx_email (email),
  INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 书籍分类表 (book_categories)

```sql
CREATE TABLE book_categories (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  icon VARCHAR(50) DEFAULT 'BookOpen',
  sort_order INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_sort_order (sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 书籍表 (books)

```sql
CREATE TABLE books (
  id VARCHAR(36) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  author VARCHAR(100) NOT NULL,
  era VARCHAR(50),
  category_id VARCHAR(36) NOT NULL,
  description TEXT,
  cover VARCHAR(255),
  content LONGTEXT,
  file_path VARCHAR(255),
  file_type VARCHAR(50),
  tags VARCHAR(500),
  status ENUM('published', 'draft', 'archived') DEFAULT 'published',
  view_count INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  created_by VARCHAR(36),
  FOREIGN KEY (category_id) REFERENCES book_categories(id) ON DELETE CASCADE,
  INDEX idx_category (category_id),
  INDEX idx_status (status),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 话题表 (topics)

```sql
CREATE TABLE topics (
  id VARCHAR(36) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  author_id VARCHAR(36) NOT NULL,
  summary TEXT,
  content LONGTEXT NOT NULL,
  tags VARCHAR(500),
  status ENUM('open', 'closed', 'archived') DEFAULT 'open',
  view_count INT DEFAULT 0,
  like_count INT DEFAULT 0,
  comment_count INT DEFAULT 0,
  is_editable TINYINT DEFAULT 1,
  visibility ENUM('public', 'private', 'collaborators') DEFAULT 'public',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_author (author_id),
  INDEX idx_status (status),
  INDEX idx_visibility (visibility),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 话题版本历史表 (topic_versions)

```sql
CREATE TABLE topic_versions (
  id VARCHAR(36) PRIMARY KEY,
  topic_id VARCHAR(36) NOT NULL,
  editor_id VARCHAR(36) NOT NULL,
  title VARCHAR(255),
  content LONGTEXT,
  summary TEXT,
  tags VARCHAR(500),
  change_note VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (topic_id) REFERENCES topics(id) ON DELETE CASCADE,
  FOREIGN KEY (editor_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_topic (topic_id),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 评论表 (comments)

```sql
CREATE TABLE comments (
  id VARCHAR(36) PRIMARY KEY,
  topic_id VARCHAR(36) NOT NULL,
  parent_id VARCHAR(36),
  author_id VARCHAR(36) NOT NULL,
  content TEXT NOT NULL,
  highlight_text VARCHAR(500),
  like_count INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (topic_id) REFERENCES topics(id) ON DELETE CASCADE,
  FOREIGN KEY (parent_id) REFERENCES comments(id) ON DELETE CASCADE,
  FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_topic (topic_id),
  INDEX idx_parent (parent_id),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 阅读历史表 (reading_history)

```sql
CREATE TABLE reading_history (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  book_id VARCHAR(36) NOT NULL,
  progress DECIMAL(5,2) DEFAULT 0,
  last_position INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE,
  UNIQUE KEY unique_user_book (user_id, book_id),
  INDEX idx_user (user_id),
  INDEX idx_updated_at (updated_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 浏览记录表 (browsing_history)

```sql
CREATE TABLE browsing_history (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  item_type ENUM('book', 'topic') NOT NULL,
  item_id VARCHAR(36) NOT NULL,
  action ENUM('view', 'search', 'like', 'comment') NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user (user_id),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 话题协作者表 (topic_collaborators)

```sql
CREATE TABLE topic_collaborators (
  id VARCHAR(36) PRIMARY KEY,
  topic_id VARCHAR(36) NOT NULL,
  user_id VARCHAR(36) NOT NULL,
  can_edit TINYINT DEFAULT 1,
  can_delete TINYINT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (topic_id) REFERENCES topics(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY unique_topic_user (topic_id, user_id),
  INDEX idx_topic (topic_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 管理员操作日志表 (admin_logs)

```sql
CREATE TABLE admin_logs (
  id VARCHAR(36) PRIMARY KEY,
  admin_id VARCHAR(36) NOT NULL,
  action VARCHAR(100) NOT NULL,
  target_type VARCHAR(50) NOT NULL,
  target_id VARCHAR(36),
  details TEXT,
  ip_address VARCHAR(45),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (admin_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_admin (admin_id),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 系统设置表 (system_settings)

```sql
CREATE TABLE system_settings (
  id VARCHAR(36) PRIMARY KEY,
  key VARCHAR(100) UNIQUE NOT NULL,
  value TEXT,
  description VARCHAR(255),
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  updated_by VARCHAR(36),
  INDEX idx_key (key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

## 6. 性能优化

### MySQL 配置优化

编辑 `/etc/mysql/mysql.conf.d/mysqld.cnf`：

```ini
[mysqld]
# 字符集
character-set-server = utf8mb4
collation-server = utf8mb4_unicode_ci

# 缓冲区设置
innodb_buffer_pool_size = 1G
innodb_log_file_size = 256M
innodb_flush_log_at_trx_commit = 2

# 连接设置
max_connections = 200
wait_timeout = 600
interactive_timeout = 600

# 查询缓存
query_cache_type = 1
query_cache_size = 64M

# 临时表
tmp_table_size = 64M
max_heap_table_size = 64M
```

### 重启 MySQL

```bash
sudo systemctl restart mysql
```

## 7. 备份与恢复

### 备份数据库

```bash
# 使用 mysqldump
mysqldump -u root -p psychology > psychology_backup.sql

# 压缩备份
mysqldump -u root -p psychology | gzip > psychology_backup.sql.gz
```

### 恢复数据库

```bash
# 恢复数据
mysql -u root -p psychology < psychology_backup.sql

# 解压并恢复
gunzip < psychology_backup.sql.gz | mysql -u root -p psychology
```

## 8. 监控与维护

### 查看数据库状态

```sql
-- 查看连接数
SHOW STATUS LIKE 'Threads_connected';

-- 查看慢查询
SHOW GLOBAL STATUS LIKE 'Slow_queries';

-- 查看表状态
SHOW TABLE STATUS FROM psychology;

-- 查看索引使用情况
SHOW STATUS LIKE 'Handler_read%';
```

### 定期维护

```bash
# 优化表
mysqlcheck -u root -p --optimize psychology

# 修复表
mysqlcheck -u root -p --repair psychology

# 分析表
mysqlcheck -u root -p --analyze psychology
```

## 9. 安全配置

### 防火墙设置

```bash
# 允许 MySQL 端口
sudo ufw allow 3306/tcp

# 或仅允许特定 IP
sudo ufw allow from 192.168.1.0/24 to any port 3306
```

### SSL 连接

```bash
# 生成 SSL 证书
sudo mysql_ssl_rsa_setup --uid=mysql

# 在 my.cnf 中启用
[mysqld]
require_secure_transport = ON
ssl-ca = /var/lib/mysql/ca.pem
ssl-cert = /var/lib/mysql/server-cert.pem
ssl-key = /var/lib/mysql/server-key.pem
```

## 10. 故障排查

### 常见问题

```bash
# 查看错误日志
sudo tail -f /var/log/mysql/error.log

# 查看慢查询日志
sudo tail -f /var/log/mysql/slow.log

# 检查表是否损坏
mysqlcheck -u root -p --check psychology

# 修复损坏的表
mysqlcheck -u root -p --repair psychology
```

### 连接问题

```bash
# 测试连接
mysql -u root -p -h localhost -P 3306

# 检查端口
sudo netstat -tlnp | grep 3306

# 检查进程
ps aux | grep mysql
```
