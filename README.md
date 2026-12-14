# FlowCraft · 用一段话生成业务流程图

用自然语言描述一个业务流程，AI 会分三步带你补全信息，最后生成一张可以拿去做需求评审的流程图。

![FlowCraft 演示](docs/demo.png)

1. **说流程**：写一段话，AI 整理出流程骨架
2. **补分支**：AI 反过来问你 2～3 个容易漏的分支，比如“没登录怎么办”
3. **补界面**：给每一步写上界面说明，也可以粘贴截图

生成后可以导出 PNG 和 HTML。

## 先玩一下：演示版（不需要 API Key）

先安装 [Node.js](https://nodejs.org/) 20.19 或以上的 LTS 版本，然后在项目文件夹里打开终端，运行：

```bash
npm run demo
```

看到 `Local: http://localhost:5173/` 后，用浏览器打开这个地址。

演示版里的 AI 回答是预先录好的，改描述不会改变结果，适合先看看它能做什么。

## 正式使用：接上自己的 API Key

需要一个 [DeepSeek API Key](https://platform.deepseek.com/)，调用费用由你自己的账号承担。

macOS / Linux：

```bash
./start.sh
```

Windows：双击 `start.bat`。

脚本会自动安装依赖、构建并启动。完成后打开 http://localhost:3001 ，按提示：

1. 设置一个应用密码，填入 DeepSeek API Key
2. 填一个昵称
3. 点「新建项目」，开始描述你的流程

也可以用 Docker：

```bash
docker compose up --build
```

## 数据存在哪里

- 项目、密码和 API Key 都存在你自己电脑的 `server/data/` 里，API Key 加密保存。
- 你写的流程描述会发给 DeepSeek 处理。**公司内部资料，先确认能不能发给外部 AI。**
- `server/data/` 已经写进 `.gitignore`，不要上传，也不要发给别人。

## 想让同一个局域网的同事也能用

默认只有你自己的电脑能访问。要开放给局域网：

```bash
HOST=0.0.0.0 npm start
```

这样做之前请知道：大家共用一个密码和你的 API Key；昵称只用来分开项目列表，不是真正的权限隔离。请只在信任的网络里使用，不要直接放到公网。

## 常见问题

**`better-sqlite3` 安装报错**
它有时需要本机编译工具。macOS 运行 `xcode-select --install`；Windows 安装 [Visual Studio Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/)。只想看效果的话，用演示版就行，不需要它。

**提示端口 3001 被占用**
换一个端口：`PORT=3002 npm start`。

**想换 API Key**
点右上角的设置图标。

## 想自己改

| 想改什么 | 看哪里 |
|---|---|
| AI 怎么提问、怎么生成 | `server/src/prompts/` |
| 流程图长什么样 | `client/src/components/FlowCanvas.tsx`、`client/src/styles/flowchart.css` |
| 三个步骤的界面 | `client/src/components/phases/` |
| 演示版的例子 | `client/src/demo/scenarios.ts` |
| 换成别的模型 | `server/src/services/deepseek.ts` |

技术栈：React + Vite + TypeScript，Express + SQLite。

这是一个不写代码的产品经理用 AI 编程工具做出来的项目，欢迎拿去改成你自己的工具。

## 许可证

[MIT](LICENSE)：可以自由使用、修改和分享，保留版权声明即可。
