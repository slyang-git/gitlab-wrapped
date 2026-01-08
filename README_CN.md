# GitLab Wrapped

[English Version](./README.md)

一个现代、美观、类似“Spotify Wrapped”的年度代码贡献统计工具，**专门为企业私有化部署的 GitLab 实例（Internal GitLab）设计**，兼容各种老旧版本。建议运行在公司内网环境，保证能访问公司自托管的 GitLab 服务。

> [!IMPORTANT]
> 本项目是在非常老旧的 **GitLab v8.0.1** 版本上开发并完成测试的。目前 GitLab 官方版本已更新至 **v18.7+**。我们非常欢迎使用新版本 GitLab 的用户进行测试并**贡献兼容性修复或代码**。我们的目标是实现 **GitLab 全版本支持**。

![仪表盘预览](file:///Users/abakus/.gemini/antigravity/brain/32c38202-45ed-45ba-ae92-c3ea1381c481/uploaded_image_1767513351659.png)

## 💡 灵感来源

本项目灵感来源于开发者社区中非常火爆的 [git-wrapped.com](https://git-wrapped.com/)。虽然该工具在展示 GitHub 公开数据方面非常出色，但现实情况是，开发者绝大部分的日常代码提交都发生在**企业私有化部署的 GitLab 内部环境**中。

我们开发这款工具，是为了让那些在公司内网环境下辛勤工作的开发者们，也能回顾和庆祝自己在私有项目中的年度成就。

## ✨ 功能特性

- 📊 **年度统计概览**: 总提交数、活跃项目、合并请求统计以及详细的用户画像。
- 🕒 **高峰贡献时段**: 可视化展示你全天最活跃的时间段，支持配置时区偏移（如 UTC+8 等）。
- 📉 **月度趋势分析**: 详细的柱状图展示全年每月的提交活动分布。
- 🔥 **贡献热力图**: 全宽显示、52周横向排布的贡献矩阵（灵感来自 GitHub）。
- ⚡ **SQLite 本地缓存**: 使用快速的本地数据库层，实现二次访问秒开。
- 🧪 **历史数据优化**: 智能扫描逻辑，自动跳过无关项目并对历史年份（如 2014 年）进行提前终止扫描。
- 📧 **多身份支持**: 支持从多个邮箱地址匹配提交记录，汇总到一个报告中。
- 🏆 **成就系统**: 解锁“代码机器”、“持之以恒”等多种趣味勋章。
- 🎨 **主题风格**: 支持多种主题样式，突出科技感。

## 🚀 技术栈

- **前端**: React + Vite + Tailwind CSS
- **图表**: Chart.js + react-chartjs-2
- **后端 (缓存)**: Node.js + Express + SQLite3
- **GitLab 集成**: 兼容 GitLab API v3/v4（针对老旧的 8.x 版本进行了特别优化）

## 📦 快速开始

### 前提条件

- Node.js (v16+)
- 你的 GitLab 实例生成的 Personal Access Token

### 安装步骤

1. **克隆仓库**
   ```bash
   git clone https://github.com/slyang-git/gitlab-wrapped.git
   cd gitlab-wrapped
   ```

2. **安装依赖**
   ```bash
   npm install
   ```

3. **配置环境**
   在根目录创建 `.env` 文件（参考 `.env.example`）：
   ```env
   VITE_GITLAB_BASE_URL=https://your-gitlab.com/api/v4
   VITE_GITLAB_SECONDARY_EMAILS=email1@example.com,email2@example.com
   VITE_GITLAB_TIMEZONE_OFFSET=8
   ```

### 本地运行

为了启用本地缓存层，你需要同时运行前端和缓存服务器：

```bash
# 同时启动前端和后端
npm run dev:full
```

或者分开启动：
- 前端: `npm run dev` (默认端口 5173)
- 缓存服务器: `node server.js` (默认端口 3001)

## 🛡️ 隐私与安全

- **私有令牌 (Private Token)**: 你的 GitLab Token 仅用于当前会话，绝不会存储在服务器或数据库中。
- **本地数据**: 可选的 SQLite 缓存完全存储在你的本地机器上 (`gitlab-wrapped.db`)。

## 🛠️ 进阶配置

- **分页**: 应用支持从 0 开始的分页索引，以兼容旧版 GitLab v3。
- **时区**: 在 `.env` 中调整 `VITE_GITLAB_TIMEZONE_OFFSET` 以匹配你所在的时区。

## 📄 许可证

MIT License
