# Highlight Preview 高亮预览

> 一站式高亮与预览扩展 — TODO 高亮、符号匹配、颜色预览、URL 图片预览，以及更多

[English](README.md) | **中文**

## ✨ 功能特性

### 📋 TODO 高亮

- **多关键词高亮**：支持 TODO、FIXME、HACK、XXX、NOTE、BUG、WARN、PERF，每种关键词独立配色
- **行内装饰**：每个关键词都有醒目的背景色高亮
- **悬浮预览**：悬浮在 TODO 上即可看到关键词和描述
- **树形视图**：侧边栏按 关键词 → 文件 → 条目 层级展示，点击跳转
- **自定义配置**：在设置中自定义关键词和颜色

### 🔧 符号高亮与自动修复

- **括号匹配**：高亮匹配的括号对（圆括号、方括号、花括号）
- **未匹配检测**：未匹配闭括号用 🔴 红色标记（错误），未匹配开括号用 🟠 橙色标记（警告）
- **幽灵括号**：在行尾以幽灵文字显示缺失的闭合括号
- **当前对高亮**：光标所在括号对按类型用不同颜色高亮
- **自动修复**：快捷修复光标处符号问题（`Alt+Shift+F7`）或整个文档（`Alt+Shift+F8`）
- **17 种语言**：Go、Java、Python、JavaScript、TypeScript、JSX、TSX、HTML、CSS、SCSS、Less、Vue、JSON、JSONC、Rust、C、C++

### 🎨 颜色高亮

- **行内颜色框**：在每个颜色值前显示小色块（自动禁用 VSCode 原生颜色装饰器，避免重复）
- **悬浮预览**：悬浮查看颜色的其他格式（无冗余信息，只显示相关转换）
- **格式转换**：光标处拾取颜色（`Alt+Shift+C`），在不同格式间转换
- **颜色树**：侧边栏按 格式 → 文件 → 条目 管理所有颜色
- **命名颜色**：支持 148 种 CSS 命名颜色（aliceblue、coral 等）

### 🖼️ URL 图片预览

- **悬浮预览**：悬浮在图片 URL 上即可看到行内预览
- **本地路径**：也支持引号内的本地相对图片路径
- **可配置大小**：在设置中调整最大预览尺寸

### 🔍 正则预览

- **悬浮预览**：悬浮在正则字面量上查看模式分解
- **标志说明**：解释每个正则标志（g、i、m、s、u、y）
- **测试匹配**：显示常见测试输入及匹配结果
- **有效性验证**：显示正则是否有效或有错误

### 📊 日志级别高亮

- **6 个级别**：TRACE、DEBUG、INFO、WARN、ERROR、FATAL 各有独立配色
- **行内装饰**：每个日志级别关键词都有颜色编码的背景

### 📏 增强滚动条与代码缩略图

- **错误/警告标记**：🔴 红色标记未匹配闭括号（错误），🟠 橙色标记未匹配开括号（警告）——在滚动条和代码缩略图中均可见
- **信息标记**：TODO 和颜色值仅在滚动条窄条中显示（不在缩略图中，避免混乱）
- **缩略图宽度**：可配置 `proportional`（按比例）或 `fill`（填充）模式——`fill` 模式下缩略图更宽，标记更容易看到
- **可配置宽度**：在设置中调整滚动条装饰宽度

### 📈 仪表盘

- **统计面板**：TODO、颜色、符号问题的总览
- **柱状图**：按关键词、格式、问题类型的可视化分布
- **摘要卡片**：快速查看数量和百分比

## ⌨️ 快捷键

| 快捷键 | 命令 |
|---|---|
| `Alt+Shift+F7` | 修复光标处符号 |
| `Alt+Shift+F8` | 修复文档所有符号 |
| `Alt+Shift+C` | 拾取/转换光标处颜色 |
| `Alt+Shift+P` | 预览 URL 图片 |
| `Alt+Shift+R` | 测试光标处正则 |

## ⚙️ 配置

所有设置均在 `highlightPreview.*` 下：

| 设置项 | 默认值 | 描述 |
|---|---|---|
| `todo.enabled` | `true` | 启用 TODO 高亮 |
| `todo.keywords` | `["TODO","FIXME",...]` | 要高亮的关键词 |
| `todo.colors` | `{...}` | 每个关键词的背景色 |
| `symbol.enabled` | `true` | 启用符号高亮 |
| `symbol.highlightUnmatched` | `true` | 高亮未匹配符号 |
| `color.enabled` | `true` | 启用颜色高亮 |
| `color.showBox` | `true` | 显示行内颜色框 |
| `color.boxSize` | `14` | 颜色框大小（像素） |
| `urlPreview.enabled` | `true` | 启用 URL 图片预览 |
| `urlPreview.maxSize` | `400` | 最大预览图片尺寸 |
| `regex.enabled` | `true` | 启用正则预览 |
| `logLevel.enabled` | `true` | 启用日志级别高亮 |
| `scrollbar.enhanced` | `true` | 启用增强滚动条 |
| `scrollbar.width` | `4` | 滚动条装饰宽度 |
| `minimap.size` | `"fill"` | 缩略图尺寸：`proportional`（按比例）或 `fill`（填充，更宽更清晰） |

## 🏗️ 项目架构

```
highlight-preview/
├── src/
│   ├── extension.ts           # 插件入口
│   ├── core/
│   │   ├── types.ts           # 类型定义
│   │   ├── constants.ts       # 常量与正则
│   │   └── store.ts           # 中央状态存储
│   ├── utils/
│   │   ├── decorator.ts       # 装饰器工厂与工具
│   │   ├── color.ts           # 颜色解析与转换
│   │   ├── tree.ts            # 树节点工厂与 BaseTreeProvider
│   │   ├── scanner.ts         # 行扫描与文本工具
│   │   └── index.ts           # 统一导出
│   ├── features/
│   │   ├── todo/              # TODO 高亮
│   │   ├── symbol/            # 符号高亮与修复
│   │   ├── color/             # 颜色高亮与拾取
│   │   ├── url-preview/       # URL 图片预览
│   │   ├── regex/             # 正则预览
│   │   ├── log-level/         # 日志级别高亮
│   │   └── scrollbar/         # 增强滚动条
│   └── providers/
│       ├── todoTree.ts        # TODO 树视图
│       ├── colorTree.ts       # 颜色树视图
│       ├── symbolTree.ts      # 符号问题树视图
│       └── dashboard.ts       # 仪表盘 Webview
├── assets/
│   ├── icon.png               # 插件图标
│   └── icon.svg               # 侧边栏图标
├── package.json
├── tsconfig.json
├── webpack.config.js
├── .vscodeignore
├── LICENSE
├── README.md                  # 英文文档
└── README_ZH.md               # 中文文档
```

## 🚀 开发

```bash
# 安装依赖
npm install

# 编译
npm run compile

# 监听模式
npm run watch

# 打包 VSIX
npm run package
```

在 VSCode 中按 `F5` 启动扩展开发宿主。

## 📄 许可证

MIT
