@echo off
chcp 65001 >nul
echo ==========================================
echo    心理学天地 - 一键安装部署脚本
echo ==========================================
echo.

REM Check Node.js
node --version >nul 2>&1
if errorlevel 1 (
    echo [错误] 未检测到 Node.js，请先安装 Node.js 18+
    echo 下载地址: https://nodejs.org/
    pause
    exit /b 1
)

echo [1/6] 检测到 Node.js 版本:
node --version
echo.

REM Install root dependencies
echo [2/6] 安装项目依赖...
call npm install
echo.

REM Install API dependencies
echo [3/6] 安装后端 API 依赖...
cd psychology-api
call npm install
cd ..
echo.

REM Install frontend dependencies
echo [4/6] 安装前端依赖...
cd psychology-site
call npm install
cd ..
echo.

REM Initialize database
echo [5/6] 初始化数据库...
cd psychology-api
call npm run db:init
call npm run db:seed
cd ..
echo.

echo [6/6] 安装完成！
echo.
echo ==========================================
echo    启动项目:
echo    npm run dev       - 同时启动前后端
echo    npm run dev:api   - 只启动后端
echo    npm run dev:frontend - 只启动前端
echo.
echo    默认账号:
echo    管理员: admin / admin123456
echo    演示用户: demo / demo123456
echo ==========================================
echo.
pause
