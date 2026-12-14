#!/bin/bash
set -e

echo "================================"
echo "  FlowCraft 启动脚本"
echo "================================"
echo ""

if ! command -v node &> /dev/null; then
    echo "❌ 未检测到 Node.js，请先安装 Node.js 20+"
    echo "   下载地址: https://nodejs.org/"
    exit 1
fi

NODE_VER=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VER" -lt 20 ]; then
    echo "❌ Node.js 版本过低（当前 $(node -v)），请升级到 20+"
    exit 1
fi

echo "✅ Node.js $(node -v)"
echo ""

echo "📦 安装依赖（首次运行需要几分钟）..."
npm run install:all

echo ""
echo "🔨 构建前端..."
cd client && npm run build && cd ..

echo ""
echo "🔨 构建后端..."
cd server && npm run build && cd ..

echo ""
echo "================================"
echo "  🚀 启动服务..."
echo "  打开浏览器访问: http://localhost:3001"
echo "================================"
echo ""

npm start
