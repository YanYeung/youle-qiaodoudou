# 有乐敲豆豆生成器 - 专业定制版

> **版本 2.0.0** | 将图片转换为像素网格拼豆模型的在线工具

[![Built with Vite](https://img.shields.io/badge/Built%20with-Vite-646CFF?logo=vite)](https://vitejs.dev/)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES2020-F7DF1E?logo=javascript)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![License](https://img.shields.io/badge/License-MIT-green)](LICENSE)

## 简介

「有乐敲豆豆生成器」是一个纯前端像素拼豆设计工具。上传图片后，自动进行颜色量化和像素网格化处理，支持手工编辑、颜色管理，并能导出 STL 3D 打印文件和 A4 PDF 物料清单。

<p align="center">
  <em>上传 → 裁剪 → 像素化 → 编辑 → 导出 STL + PDF</em>
</p>

---

## 功能特性

| 功能 | 说明 |
|------|------|
| 🖼️ **图像上载与裁剪** | 支持 JPG/PNG/WebP/BMP/GIF，Cropper.js 精确选区裁剪 |
| 🎨 **智能像素化** | 颜色聚类量化 + BFS 泛洪背景移除，自动生成像素网格 |
| ✏️ **手工编辑** | 画笔着色 / 橡皮擦除 / 吸管吸色，Ctrl+Z 撤销（50步） |
| 🎛️ **参数调节** | 像素大小、格栅壁厚、颜色容差、背景容差、颜色数量限制 |
| 📐 **STL 3D 导出** | ASCII STL 格式六面体格栅模型，可用于 3D 打印 |
| 📄 **PDF 物料单** | A4 物料清单，含 Logo、预览图、颜色统计表 |
| 💾 **项目存档** | JSON 格式完整存档，支持保存和恢复 |
| 🎨 **色板库** | 自定义扩展色板（localStorage 持久化），一键选色 |
| 🌓 **主题切换** | 亮色 / 暗色模式，localStorage 记忆 |
| 🏷️ **机构 Logo** | 支持上传 Logo 并裁剪，自动嵌入 PDF |

---

## 技术栈

- **构建工具**: [Vite 5](https://vitejs.dev/) - 极速 HMR + 生产构建
- **模块系统**: ES Module
- **图像裁剪**: [Cropper.js 1.6](https://fengyuanchen.github.io/cropperjs/)
- **PDF 生成**: [jsPDF 2.5](https://github.com/parallax/jsPDF)（按需动态加载）
- **并发处理**: Web Worker（图像像素化离线计算，不阻塞主线程）

---

## 快速开始

### 环境要求

- **Node.js** >= 16.x
- **npm** >= 8.x

### 安装与运行

```bash
# 1. 克隆项目并进入目录
cd youle-qiaodoudou

# 2. 安装依赖
npm install

# 3. 启动开发服务器（含 HMR 热更新）
npm run dev
# → 默认 http://localhost:5173

# 4. 生产构建
npm run build
# → 输出产物到 dist/ 目录

# 5. 预览生产构建
npm run preview
```

### 部署

`dist/` 目录为纯静态资源，可直接部署到任意静态托管服务：

- **Nginx / Apache**：将 `dist/` 目录内容复制到 web 根目录
- **CloudStudio / EdgeOne Pages / Vercel / Netlify**：连接仓库，设置构建命令 `npm run build`，输出目录 `dist`
- **CDN + OSS**：将 `dist/` 上传至对象存储，配置静态网站托管

> ⚠️ **注意**: 由于使用了 Web Worker 和 ES Module (`type="module"`)，部署时需要确保 MIME 类型正确（`.js` 文件返回 `application/javascript` 或 `text/javascript`）。

---

## 项目结构

```
youle-qiaodoudou/
├── index.html                    # HTML 入口（含 CSP 安全策略）
├── package.json                  # 依赖与脚本
├── vite.config.js                # Vite 构建配置
├── workers/
│   └── image-worker.js           # Web Worker（图像聚类+泛洪+映射）
├── public/                       # 静态资源目录
└── src/
    ├── main.js                   # 应用入口，模块串联与初始化
    ├── styles/
    │   ├── main.css              # 全局样式
    │   └── dark-mode.css         # 暗色模式样式
    ├── core/
    │   ├── state.js              # 全局状态管理（单例）
    │   ├── constants.js          # 常量、默认值、边界限制
    │   └── utils.js              # 工具函数（颜色转换、存储、校验）
    ├── renderer/
    │   └── canvas-renderer.js    # Canvas 像素网格绘制引擎
    ├── image/
    │   ├── image-processor.js    # 图像处理器（Worker 调度入口）
    │   └── crop-manager.js       # 裁剪管理器（Cropper.js 封装）
    ├── editor/
    │   ├── paint-tools.js        # 画笔 / 橡皮擦 / 吸管工具
    │   └── undo-manager.js       # 撤销 / 重做栈管理
    ├── export/
    │   ├── stl-exporter.js       # STL 3D 网格导出
    │   └── pdf-exporter.js       # A4 PDF 物料清单导出
    ├── ui/
    │   ├── color-palette.js      # 快捷色板库
    │   ├── color-list.js         # 颜色统计列表
    │   ├── controls.js           # 控件事件绑定 + 渲染流程编排
    │   └── theme.js              # 亮色/暗色主题切换
    └── io/
        └── project-io.js         # 项目 JSON 存档读写
```

---

## 架构设计

### 数据流

```
用户上传图片 → Cropper.js 裁剪 → state.croppedCanvasResult
                                        ↓
用户调整滑杆 → getConfigFromDOM() → processImage() → Web Worker
                                        ↓
                          Worker 返回 { activeMap, gridColors }
                                        ↓
                          state.lastProcessedData 存储
                                        ↓
            drawPreviewAndStats() → Canvas 预览 + 统计面板
                                        ↓
             用户手工编辑 ← paint-tools.js ← undo-manager.js
                                        ↓
                  导出 ← fastExportGridSTL() / exportToA4PDF()
```

### 模块职责

| 层级 | 模块 | 职责 |
|------|------|------|
| **入口** | `main.js` | DOMContentLoaded 时初始化所有子模块 |
| **核心** | `state.js` | 全局状态单例，所有模块共享的数据源 |
| **核心** | `constants.js` | 默认值、边界限制、文件校验规则 |
| **核心** | `utils.js` | 纯函数工具集（颜色转换、存储安全、校验） |
| **渲染** | `canvas-renderer.js` | Canvas 2D 绘制，像素网格 + 格栅渲染 |
| **图像** | `image-processor.js` | Web Worker 调度，异步图像像素化 |
| **图像** | `crop-manager.js` | Cropper.js 生命周期管理 |
| **编辑** | `paint-tools.js` | 鼠标绘制交互，三种工具模式 |
| **编辑** | `undo-manager.js` | 快照式撤销栈 |
| **导出** | `stl-exporter.js` | ASCII STL 生成（数组拼接优化） |
| **导出** | `pdf-exporter.js` | jsPDF 动态加载 + A4 物料单生成 |
| **UI** | `controls.js` | DOM 事件绑定、防抖、键盘快捷键 |
| **UI** | `color-palette.js` | 色板 CRUD 与渲染 |
| **UI** | `color-list.js` | 颜色统计与过滤列表 |
| **UI** | `theme.js` | 亮/暗主题切换 |
| **IO** | `project-io.js` | JSON 存档序列化/反序列化 |

---

## 性能优化

| 优化项 | 策略 | 效果 |
|--------|------|------|
| **图像处理** | Web Worker 异步计算 | 主线程零阻塞，大图无卡顿 |
| **Slider 交互** | 250ms 防抖 | 拖拽滑杆不频闪，避免密集重渲染 |
| **STL 字符串** | `Array.push()` + `Array.join()` | 替代 `+=` 拼接，大网格内存效率提升 10x+ |
| **jsPDF 加载** | 动态 `import()` | 首屏减少 ~300KB JS 下载 |
| **Canvas 绘制** | 增量更新 `drawSingleCellVisual()` | 编辑时局部刷新，避免全量重绘 |
| **颜色聚类** | Worker 内计算 + 限制聚类中心数 | 避免主线程 O(n²) 循环 |

---

## 安全加固

| 措施 | 实现 |
|------|------|
| **CSP 策略** | `<meta>` 标签 `Content-Security-Policy`，限制脚本/样式/图片来源 |
| **CDN 风险** | cropperjs 和 jspdf 通过 npm 安装，Vite 打包为本地资源（无外部 CDN 依赖） |
| **文件校验** | 类型检查 + 大小限制（50MB）+ 尺寸限制（4096px） |
| **输入边界** | 所有数值输入通过 `clampValue()` 边界夹紧 |
| **存储安全** | `localStorage` 读写包裹 try-catch + JSON parse 异常保护 |
| **存档校验** | 项目 JSON 加载时 Schema 校验，防止恶意文件注入 |

---

## 分支版本历史

| 版本 | 日期 | 说明 |
|------|------|------|
| V1 ~ V5 | - | 单文件 HTML 迭代版本 |
| **V2.0.0** | 2026-06 | 模块化重构：Vite + ES Module + Web Worker + 安全加固 |

---

## 开发指南

### 添加新功能

1. 在 `src/` 对应目录下创建模块文件
2. 使用 ES Module `export` 导出接口
3. 在 `src/main.js` 中 `import` 并初始化
4. 更新 `state.js` 如有新增全局状态
5. 运行 `npm run dev` 验证

### 代码规范

- 使用 ES Module (`import` / `export`)
- 纯函数优先，副作用集中在状态层
- DOM 操作集中在 `ui/` 模块
- 所有用户输入经过 `utils.js` 校验函数处理
- 异步操作使用 `async/await` + try-catch

### 构建产物说明

```
dist/
├── index.html              # 入口 HTML（含 CSP meta 标签）
├── assets/
│   ├── main-[hash].js      # 主 bundle（含 cropperjs）
│   ├── jspdf-[hash].js     # PDF 按需加载 chunk
│   └── worker-[hash].js    # Web Worker chunk
```

---

## 常见问题

### Q: 部署后 Web Worker 不工作？

确认服务器正确返回 `.js` 文件的 MIME 类型为 `application/javascript` 或 `text/javascript`，且支持 ES Module（`type="module"`）。

### Q: 大图片上传后卡顿？

图像处理在 Web Worker 中异步执行，应该不会阻塞主线程。如果 Canvas 渲染慢，请降低像素尺寸（更大的 mm 值 = 更少格子）。

### Q: 颜色识别不准确？

调整「近似颜色合并容差」滑杆。容差值越大，相近颜色越容易被合并。

### Q: 如何自定义默认色板？

修改 `src/core/constants.js` 中的 `DEFAULT_PALETTE_COLORS` 数组即可。

---

## 许可证

MIT License

---

## 相关文档

- [API 文档](./API.md) - 所有模块的详细接口文档
- [原单文件版本](./敲豆豆网页版V5.html) - 重构前的原始文件（参考保留）
