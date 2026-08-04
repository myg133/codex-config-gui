# Codex Config — 可视化配置工具

> 为 [Codex CLI](https://learn.chatgpt.com/docs/config-file/config-reference) 的 `config.toml` 提供可视化编辑界面

## 技术栈

| 层 | 技术 |
|---|---|
| 桌面框架 | Tauri 2 |
| 前端 | Svelte 5 (Runes) + TypeScript + Vite |
| 后端 | Rust |
| 配置格式 | TOML (serde/toml crate) |

## 快速开始

```bash
# 安装前端依赖
cd frontend && npm install && cd ..

# 开发模式 (自动打开应用窗口 + 热重载)
cargo tauri dev

# 构建发布版
cargo tauri build
```

## 功能

- **配置概览** — 一页总览所有配置模块的状态
- **全局配置** — 可视化编辑 mode (auto/agent/live)、model、auto-approve
- **审批规则** — 增删改查 approve rules，支持 command/fs_write/fs_read/max_cost 等类型
- **环境变量** — 键值对编辑器
- **MCP 服务器** — 配置 stdio/SSE/WebSocket 传输的 MCP 服务器
- **Hook 命令** — pre-run/post-run/error 生命周期钩子
- **系统提示词** — 自定义 system prompt
- **实时 TOML 预览** — 侧边栏实时显示生成的 TOML 内容
- **实时验证** — 自动检测配置问题并高亮错误

## 配置文件路径

默认读取/写入 `~/.codex/config.toml`
