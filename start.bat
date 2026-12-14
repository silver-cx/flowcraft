@echo off
chcp 65001 >nul 2>&1
echo ================================
echo   FlowCraft 启动脚本
echo ================================
echo.

where node >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ 未检测到 Node.js，请先安装 Node.js 20+
    echo    下载地址: https://nodejs.org/
    pause
    exit /b 1
)

for /f "tokens=1 delims=." %%a in ('node -v') do set NODE_VER=%%a
echo ✅ Node.js version detected
echo.

echo 📦 安装依赖（首次运行需要几分钟）...
call npm run install:all
if %errorlevel% neq 0 (
    echo ❌ 依赖安装失败
    pause
    exit /b 1
)

echo.
echo 🔨 构建前端...
cd client
call npm run build
cd ..

echo.
echo 🔨 构建后端...
cd server
call npm run build
cd ..

echo.
echo ================================
echo   🚀 启动服务...
echo   打开浏览器访问: http://localhost:3001
echo ================================
echo.

call npm start
pause
