---
name: qiaodoudou-refactor-production
overview: 将 1447 行的单文件 HTML 应用重构为 Vite + ES Module 模块化项目，加固安全（SRI + CSP + 输入校验），优化性能（Web Worker 处理图像 + 防抖 + 按需加载 jsPDF），适配纯静态托管部署。
todos:
  - id: init-project
    content: 初始化 Vite 项目：创建 package.json、vite.config.js、index.html，安装 cropperjs 和 jspdf 依赖，配置静态资源目录
    status: completed
  - id: extract-core
    content: 提取核心模块：创建 src/core/state.js（全局状态）、constants.js（常量）、utils.js（工具函数），将原 HTML 中的全局变量和工具函数迁移到对应模块
    status: completed
    dependencies:
      - init-project
  - id: extract-styles
    content: 拆分样式文件：将原
    status: completed
    dependencies:
      - init-project
---

## 项目概述

将「有乐敲豆豆生成器」从单文件 1447 行 HTML 重构为基于 Vite + ES Module 的模块化前端项目，适配纯静态托管部署，解决安全、性能和可维护性问题。

## 核心功能（保持不变）

- 上传图片，经裁剪后自动进行颜色量化与背景移除，生成像素网格预览
- 支持画笔/橡皮擦/吸管三种手工编辑模式，Ctrl+Z 撤销
- 导出 ASCII STL 3D 网格模型文件
- 导出 A4 PDF 物料清单图纸（含 Logo、色块统计）
- 自定义快捷色板库（localStorage 持久化）
- JSON 格式项目存档读写
- 亮色/暗色主题切换
- 所有图像处理保持纯客户端运行，无后端依赖

## 技术选型

- **构建工具**：Vite 5.x（ES Module + 极速 HMR + 生产级 Rollup 打包）
- **模块系统**：ES Module（原生浏览器支持 + Vite 编译）
- **外部依赖**：Cropper.js 1.5.x、jsPDF 2.5.x（均通过 npm 安装，构建时打包，不再依赖 CDN）
- **部署目标**：纯静态文件，输出 `dist/` 目录，可直接部署到 Nginx / EdgeOne Pages / CDN

## 实现方案

### 模块化架构设计

采用分层架构将单体代码拆分为六大模块层：**入口层 → UI层 → 编辑器层 → 图像处理层 → 渲染层 → 导出层**，各层通过 `core/state.js` 共享状态，避免循环依赖。

```mermaid
graph TB
    A[main.js 入口] --> B[UI层 - controls/theme/palette/color-list]
    A --> C[编辑层 - paint-tools/undo-manager]
    A --> D[图像处理层 - image-processor/crop-manager]
    A --> E[渲染层 - canvas-renderer/preview-manager]
    A --> F[导出层 - stl-exporter/pdf-exporter]
    
    B --> G[core/state.js 全局状态]
    C --> G
    D --> G
    E --> G
    F --> G
    
    D -.-> H[workers/image-worker.js Web Worker]
    F -.-> I[按需动态 import jsPDF]
    
    style G fill:#0284c7,color:#fff
    style H fill:#16a34a,color:#fff
    style I fill:#ea580c,color:#fff
```

### 关键性能优化

| 问题 | 方案 | 效果 |
| --- | --- | --- |
| 图像处理主线程阻塞 | Web Worker 执行颜色聚类、泛洪填充、像素映射 | 大图不卡 UI，处理期间显示 loading |
| STL 字符串拼接 | 使用数组 `push()` + `join()` 替代 `+=` | 内存效率提升约 3-5 倍 |
| Slider 无防抖 | `debounce(250ms)` 包裹 render2DPreview | 拖拽滑块时仅最后一次触发渲染 |
| jsPDF 首屏加载 | 动态 `import()` 按需加载 | 首屏 JS 体积减少 ~300KB |
| 全量 Canvas 重绘 | 增量更新：编辑时仅重绘变更的单个 cell | 绘制调用量降低 99% |
| 颜色聚类 O(n²) | 已实现贪心聚类，本次改为 Worker 内执行 | 不阻塞主线程 |


### 安全加固

| 问题 | 方案 |
| --- | --- |
| CDN 无 SRI | npm 安装依赖，Vite 打包为本地资源，彻底消除 CDN 风险 |
| 无 CSP | index.html 添加 `<meta http-equiv="Content-Security-Policy">` 限制脚本来源 |
| localStorage 无校验 | 读写时添加 try-catch + Schema 校验 + 版本号 |
| 文件上传无限制 | 前端校验类型（image/*）、大小（≤50MB）、像素尺寸（≤4096x4096） |
| JSON parse 无保护 | 所有 parse 包裹 try-catch，失败时提示用户并回退默认值 |
| 用户输入无边界 | numeric input 设置 min/max/step 属性 + JS 二次校验 |


### 实施注意事项

1. **向后兼容**：JSON 项目存档格式保持 `version: 1`，读取时兼容旧格式
2. **增量迁移**：逐模块拆分，每完成一个模块即可独立验证
3. **Canvas 上下文**：preview-canvas 和 hidden-canvas 的 2D context 保持获取方式不变
4. **日志**：生产模式移除 console.log，保留 console.error 用于异常追踪
5. **Blast Radius**：本次仅重组代码结构，不修改任何算法逻辑和 UI 布局

## 目录结构

```
youle-qiaodoudou/
├── index.html                        # [NEW] 入口 HTML，仅含挂载节点和 CSP
├── package.json                      # [NEW] 项目配置，依赖声明
├── vite.config.js                    # [NEW] Vite 构建配置（含 worker 插件）
├── public/
│   └── favicon.ico                   # [NEW] 网站图标
├── src/
│   ├── main.js                       # [NEW] 应用入口，初始化各模块
│   ├── styles/
│   │   ├── main.css                  # [NEW] 全局样式（从原 HTML style 标签提取）
│   │   └── dark-mode.css             # [NEW] 暗色模式覆盖样式
│   ├── core/
│   │   ├── state.js                  # [NEW] 全局状态对象（原所有 let 变量集中管理）
│   │   ├── constants.js              # [NEW] 常量（默认色板、网格参数默认值等）
│   │   └── utils.js                  # [NEW] 工具函数（rgbToHex, hexToRgb, getContrastTextColor 等）
│   ├── renderer/
│   │   ├── canvas-renderer.js        # [NEW] Canvas 渲染（drawPreviewAndStats, drawSingleCellVisual 等）
│   │   └── preview-manager.js        # [NEW] 预览流程管理（render2DPreview, 防抖调度）
│   ├── image/
│   │   ├── image-processor.js        # [NEW] 图像处理入口，调用 Worker
│   │   └── crop-manager.js           # [NEW] 裁剪功能（openCropModal, 确认/取消裁剪）
│   ├── editor/
│   │   ├── paint-tools.js            # [NEW] 画笔/橡皮擦/吸管交互（handleCanvasPaint）
│   │   └── undo-manager.js           # [NEW] 撤销管理（saveUndoState, executeUndo）
│   ├── export/
│   │   ├── stl-exporter.js           # [NEW] STL 导出（fastExportGridSTL，数组拼接优化）
│   │   └── pdf-exporter.js           # [NEW] PDF 导出（exportToA4PDF，动态 import jsPDF）
│   ├── ui/
│   │   ├── color-palette.js          # [NEW] 快捷色板库 UI（renderShortcutPaletteUI, 增删改）
│   │   ├── color-list.js             # [NEW] 色彩统计列表（renderColorList）
│   │   ├── controls.js               # [NEW] 参数面板（事件绑定、防抖、输入校验）
│   │   └── theme.js                  # [NEW] 主题切换逻辑
│   └── io/
│       └── project-io.js             # [NEW] 项目存档（saveProjectFile, loadProjectFile, Schema 校验）
└── workers/
    └── image-worker.js               # [NEW] Web Worker（颜色聚类、泛洪填充、像素映射）
```