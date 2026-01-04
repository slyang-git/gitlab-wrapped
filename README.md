# GitLab Wrapped

一个类似 GitHub Wrapped 的年度代码贡献统计工具，专门为自托管 GitLab 平台设计。

## 功能特性

- 📊 **年度统计概览**: 总提交数、参与项目数、合并请求统计
- 📈 **月度趋势图**: 可视化展示每月提交活动
- 🔥 **提交热力图**: 类似 GitHub 的贡献热力图
- 🏆 **成就系统**: 根据贡献获得不同的成就徽章
- 📱 **响应式设计**: 支持桌面和移动设备

## 技术栈

- React + Vite
- Tailwind CSS
- Chart.js + react-chartjs-2
- date-fns

## 快速开始

### 开发环境

1. 安装依赖
```bash
npm install
```

2. 启动开发服务器
```bash
npm run dev
```

3. 在浏览器中访问 `http://localhost:5173`

### 使用方法

1. 在 GitLab 中生成 Private Token
   - 进入 GitLab 用户设置
   - 选择 "Access Tokens"
   - 创建一个新的 personal access token

2. 在应用中输入:
   - GitLab API URL (e.g., `https://your-gitlab.com/api/v4`)
   - Private Token
   - 要统计的年份

3. 点击 "查看我的 GitLab Wrapped" 查看统计结果

## 支持的 GitLab 版本

- GitLab 8.0.1 (API v3)
- 理论上支持其他支持 API v3 的 GitLab 版本

## 统计指标

### 基础统计
- 年度总提交数
- 参与的项目数量
- 创建的合并请求数
- 代码活跃天数

### 详细分析
- 最活跃的月份
- 最活跃的星期几
- 最活跃的项目
- 每日提交分布

### 成就系统
- 🤖 代码机器: 年度提交超过1000次
- ⚔️ 代码战士: 年度提交超过500次
- 💻 代码爱好者: 年度提交超过100次
- 🌟 多面手: 参与了10个以上项目
- 🎯 项目参与者: 参与了5个以上项目
- 🤝 协作专家: 创建了50个以上合并请求
- 🔥 坚持不懈: 超过200天有代码提交

## 注意事项

- Private Token 仅用于当前会话，不会被保存
- 由于 GitLab 8.0.1 是较老版本，某些现代 API 可能不可用
- 大量数据获取可能需要一些时间，请耐心等待

## 部署

构建生产版本:
```bash
npm run build
```

预览生产版本:
```bash
npm run preview
```

## 许可证

MIT License
