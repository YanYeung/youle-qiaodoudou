# 有乐敲豆豆生成器 - API 文档

> 版本 2.0.0 | 最后更新 2026-06-11

## 目录

- [架构概览](#架构概览)
- [核心模块 (core/)](#核心模块-core)
  - [state.js - 全局状态管理](#statejs---全局状态管理)
  - [constants.js - 常量定义](#constantsjs---常量定义)
  - [utils.js - 工具函数](#utilsjs---工具函数)
- [渲染模块 (renderer/)](#渲染模块-renderer)
  - [canvas-renderer.js - Canvas 渲染引擎](#canvas-rendererjs---canvas-渲染引擎)
- [图像处理 (image/)](#图像处理-image)
  - [image-processor.js - 图像处理器](#image-processorjs---图像处理器)
  - [crop-manager.js - 裁剪管理器](#crop-managerjs---裁剪管理器)
- [编辑模块 (editor/)](#编辑模块-editor)
  - [paint-tools.js - 绘制工具](#paint-toolsjs---绘制工具)
  - [undo-manager.js - 撤销管理器](#undo-managerjs---撤销管理器)
- [导出模块 (export/)](#导出模块-export)
  - [stl-exporter.js - STL 3D 导出](#stl-exporterjs---stl-3d-导出)
  - [pdf-exporter.js - PDF 物料清单导出](#pdf-exporterjs---pdf-物料清单导出)
- [UI 模块 (ui/)](#ui-模块-ui)
  - [color-palette.js - 快捷色板](#color-palettejs---快捷色板)
  - [color-list.js - 颜色统计列表](#color-listjs---颜色统计列表)
  - [controls.js - 控件管理](#controlsjs---控件管理)
  - [theme.js - 主题管理](#themejs---主题管理)
- [IO 模块 (io/)](#io-模块-io)
  - [project-io.js - 项目存档](#project-iojs---项目存档)
- [Web Worker](#web-worker)
  - [image-worker.js - 图像处理 Worker](#image-workerjs---图像处理-worker)

---

## 架构概览

```mermaid
graph TD
    main[main.js 入口] --> state[state.js 状态]
    main --> controls[controls.js 控件]
    controls --> imageProcessor[image-processor.js]
    controls --> canvasRenderer[canvas-renderer.js]
    imageProcessor --> worker[image-worker.js Web Worker]
    controls --> paintTools[paint-tools.js]
    controls --> undomanager[undo-manager.js]
    main --> crop[crop-manager.js]
    main --> palette[color-palette.js]
    main --> colorList[color-list.js]
    main --> theme[theme.js]
    main --> stl[stl-exporter.js]
    main --> pdf[pdf-exporter.js]
    main --> projectIO[project-io.js]
```

所有模块通过 ES Module `import/export` 连接。全局状态存储在 `state.js` 的单例对象中，各模块通过 `import state from '../core/state.js'` 共享状态。

---

## 核心模块 (core/)

### state.js - 全局状态管理

应用全局状态单例对象。

```js
import state from '../core/state.js';
```

#### 状态字段

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `rawImageSrc` | `string \| null` | `null` | 原始图片 Data URL |
| `croppedCanvasResult` | `HTMLCanvasElement \| null` | `null` | 裁剪后的 Canvas |
| `logoDataUrl` | `string \| null` | `null` | Logo 图片 Data URL |
| `cropper` | `Cropper \| null` | `null` | Cropper.js 实例引用 |
| `cropTarget` | `'main' \| 'logo' \| null` | `null` | 当前裁剪目标类型 |
| `projName` | `string` | `''` | 项目名称 |
| `previewCanvasEl` | `HTMLCanvasElement \| null` | `null` | 预览 Canvas DOM 引用 |
| `lastProcessedData` | `object \| null` | `null` | 最近一次图像处理结果 |
| `paletteOverrides` | `object` | `{}` | 颜色覆盖映射 `{ originalHex: overrideHex }` |
| `globalSortedColors` | `string[]` | `[]` | 排序后的颜色列表 |
| `checkedColors` | `object` | `{}` | 颜色启用/禁用状态 `{ hex: boolean }` |
| `undoStack` | `object[]` | `[]` | 撤销栈（最多 50 层） |
| `isDrawing` | `boolean` | `false` | 是否正在鼠标绘制 |
| `isPaletteEditMode` | `boolean` | `false` | 色板是否处于编辑模式 |
| `currentPaletteColors` | `string[]` | `[...DEFAULT_PALETTE_COLORS]` | 当前色板颜色列表 |
| `activeMap` | `boolean[][]` | `[]` | 活跃像素网格 `[row][col]` |
| `gridColors` | `string[][]` | `[]` | 网格颜色矩阵 `[row][col]` |

```js
// 用法示例
state.projName = '我的作品';
state.croppedCanvasResult = someCanvas;
state.paletteOverrides['#FF0000'] = '#CC0000';
```

---

### constants.js - 常量定义

```js
import { DEFAULT_PIXEL_SIZE, LIMITS, FILE_LIMITS, ... } from '../core/constants.js';
```

#### 默认值常量

| 常量 | 类型 | 值 | 说明 |
|------|------|-----|------|
| `DEFAULT_PALETTE_COLORS` | `string[]` | 10 种颜色 | 默认快捷色板 |
| `DEFAULT_PIXEL_SIZE` | `number` | `8` | 默认像素尺寸 (mm) |
| `DEFAULT_GRID_WIDTH` | `number` | `1` | 默认格栅壁厚 (mm) |
| `DEFAULT_STL_WIDTH` | `number` | `120` | 默认 STL 宽度 (mm) |
| `DEFAULT_STL_HEIGHT` | `number` | `120` | 默认 STL 高度 (mm) |
| `DEFAULT_COLOR_LIMIT` | `number` | `0` | 默认颜色数量限制（0=不限制） |
| `DEFAULT_COLOR_TOLERANCE` | `number` | `30` | 默认颜色合并容差 |
| `DEFAULT_BG_TOLERANCE` | `number` | `35` | 默认背景边缘容差 |

#### 边界限制

```js
LIMITS = {
  pixelSize:  { min: 2,  max: 50  },
  gridWidth:  { min: 0.2, max: 10  },
  stlWidth:   { min: 10, max: 1000 },
  stlHeight:  { min: 10, max: 1000 },
  colorLimit: { min: 0,  max: 256 },
  tolerance:  { min: 0,  max: 150 },
  bgTolerance:{ min: 5,  max: 150 },
}
```

#### 文件上传限制

```js
FILE_LIMITS = {
  maxSize: 50 * 1024 * 1024,  // 50MB
  maxDimension: 4096,         // 4096px
  allowedTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/bmp'],
}
```

#### 其他常量

| 常量 | 类型 | 值 | 说明 |
|------|------|-----|------|
| `MAX_UNDO_STEPS` | `number` | `50` | 撤销栈最大深度 |
| `CANVAS_SCALE` | `number` | `8` | Canvas 像素缩放因子（后期放大倍数） |
| `STORAGE_KEYS` | `object` | `{ THEME, PALETTE }` | localStorage 键名 |

---

### utils.js - 工具函数

```js
import { rgbToHex, hexToRgb, debounce, ... } from '../core/utils.js';
```

#### 颜色转换

##### `rgbToHex(r, g, b)`

RGB 数组转十六进制颜色字符串。

```js
rgbToHex(255, 0, 0); // → "#FF0000"
```

| 参数 | 类型 | 说明 |
|------|------|------|
| `r` | `number` | 红色通道 0-255 |
| `g` | `number` | 绿色通道 0-255 |
| `b` | `number` | 蓝色通道 0-255 |

**返回值**: `string` - 大写十六进制颜色，如 `"#FF0000"`

---

##### `hexToRgb(hex)`

十六进制颜色转 `[r, g, b]` 数组。

```js
hexToRgb('#FF0000'); // → [255, 0, 0]
hexToRgb('#f00');    // → [255, 0, 0]  支持简写格式
```

| 参数 | 类型 | 说明 |
|------|------|------|
| `hex` | `string` | 十六进制颜色字符串 |

**返回值**: `number[]` - `[r, g, b]` 数组

---

##### `getContrastTextColor(hex)`

根据背景色计算最佳对比文字颜色。

```js
getContrastTextColor('#000000'); // → "#FFFFFF" (白色文字)
getContrastTextColor('#FFFFFF'); // → "#000000" (黑色文字)
```

| 参数 | 类型 | 说明 |
|------|------|------|
| `hex` | `string` | 背景色十六进制 |

**返回值**: `string` - `"#FFFFFF"` 或 `"#000000"`

---

#### Canvas 操作

##### `canvasToDataUrl(canvas)`

Canvas 转 Data URL。

```js
const dataUrl = canvasToDataUrl(myCanvas); // → "data:image/png;base64,..."
```

| 参数 | 类型 | 说明 |
|------|------|------|
| `canvas` | `HTMLCanvasElement \| null` | Canvas 元素 |

**返回值**: `string | null` - PNG 格式的 Data URL，或 null

---

##### `loadCanvasFromDataUrl(dataUrl)`

从 Data URL 异步加载为 Canvas。

```js
const canvas = await loadCanvasFromDataUrl(dataUrl);
```

| 参数 | 类型 | 说明 |
|------|------|------|
| `dataUrl` | `string \| null` | Data URL 字符串 |

**返回值**: `Promise<HTMLCanvasElement | null>` - 加载完成后的 Canvas

---

#### 工具函数

##### `debounce(fn, delay)`

防抖函数。

```js
const debouncedRender = debounce(() => render2DPreview(), 250);
slider.addEventListener('input', debouncedRender);
```

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `fn` | `Function` | 必填 | 需要防抖的函数 |
| `delay` | `number` | `250` | 防抖延迟 (ms) |

**返回值**: `Function` - 包装后的防抖函数

---

#### 安全存储

##### `safeGetStorage(key, fallback)`

安全读取 localStorage（含 JSON 解析和异常保护）。

```js
const palette = safeGetStorage('youle_palette', DEFAULT_PALETTE_COLORS);
```

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `key` | `string` | 必填 | localStorage 键名 |
| `fallback` | `any` | `null` | 解析失败时的回退值 |

**返回值**: `any` - 解析后的值或回退值

---

##### `safeSetStorage(key, value)`

安全写入 localStorage（含 JSON 序列化和异常保护）。

```js
safeSetStorage('youle_theme', 'dark');
```

| 参数 | 类型 | 说明 |
|------|------|------|
| `key` | `string` | localStorage 键名 |
| `value` | `any` | 需要存储的值 |

---

#### 输入校验

##### `validateFileUpload(file, limits)`

校验文件上传合法性。

```js
const result = validateFileUpload(file, FILE_LIMITS);
if (!result.valid) {
  alert(result.error); // "文件大小不能超过 50MB"
}
```

| 参数 | 类型 | 说明 |
|------|------|------|
| `file` | `File` | 上传的文件对象 |
| `limits` | `object` | 限制配置 `{ maxSize, maxDimension, allowedTypes }` |

**返回值**: `{ valid: boolean, error?: string }` - 校验结果

---

##### `clampValue(value, min, max)`

数值边界夹紧。

```js
clampValue(150, 0, 100); // → 100
clampValue(-5, 0, 100);  // → 0
```

| 参数 | 类型 | 说明 |
|------|------|------|
| `value` | `number` | 待夹紧的值 |
| `min` | `number` | 最小值 |
| `max` | `number` | 最大值 |

**返回值**: `number` - 夹紧后的值

---

## 渲染模块 (renderer/)

### canvas-renderer.js - Canvas 渲染引擎

```js
import { computeEffectiveGrid, drawPreviewAndStats } from '../renderer/canvas-renderer.js';
```

#### `computeEffectiveGrid()`

计算有效网格颜色：应用用户颜色覆盖、将禁用颜色映射到最接近的启用颜色。

**返回值**: `{ effectiveColors, effectiveCounts, activeBaseColors } | null`

```js
{
  effectiveColors: string[][],  // 有效颜色矩阵 [row][col]
  effectiveCounts: {            // 每种颜色的格子计数
    '#FF0000': 42,
    '#00FF00': 18,
    ...
  },
  activeBaseColors: Set<string> // 当前启用的基础颜色集合
}
```

---

#### `drawPreviewAndStats(pCanvas, gridW, userGridColor)`

绘制完整预览图并更新统计信息面板。

| 参数 | 类型 | 说明 |
|------|------|------|
| `pCanvas` | `HTMLCanvasElement` | 预览 Canvas 元素 |
| `gridW` | `number` | 格栅壁厚 (mm) |
| `userGridColor` | `string` | 格栅颜色 (hex) |

**返回值**: `{ effectiveColors, effectiveCounts, totalActive, outerWidth, outerHeight } | undefined`

---

#### `drawSingleCellVisual(c, r, pCanvas, gridW, userGridColor)`

增量绘制单个格子（局部刷新，用于画笔编辑时）。

| 参数 | 类型 | 说明 |
|------|------|------|
| `c` | `number` | 列索引 |
| `r` | `number` | 行索引 |
| `pCanvas` | `HTMLCanvasElement` | 预览 Canvas |
| `gridW` | `number` | 格栅壁厚 |
| `userGridColor` | `string` | 格栅颜色 |

---

#### `updateGridColorText(colorHex)`

更新格栅颜色指示器文字和背景。

| 参数 | 类型 | 说明 |
|------|------|------|
| `colorHex` | `string` | 格栅颜色十六进制值 |

---

## 图像处理 (image/)

### image-processor.js - 图像处理器

```js
import { getConfigFromDOM, processImage } from '../image/image-processor.js';
```

#### `getConfigFromDOM()`

从 DOM 控件读取并校验当前配置参数。

**返回值**: `object`

```js
{
  stlWidth: 120,         // STL 区域宽 (mm)
  stlHeight: 120,        // STL 区域高 (mm)
  pSize: 8,              // 像素大小 (mm)
  gridW: 1,              // 格栅壁厚 (mm)
  colorLimit: 0,         // 颜色数量限制
  colorTolerance: 30,    // 颜色合并容差
  keepBackground: false, // 是否保留背景
  bgTolerance: 35,       // 背景边缘容差
}
```

---

#### `processImage(croppedCanvas, config)`

主图像处理函数，通过 Web Worker 异步执行像素化算法。这是整个应用的核心计算流程。

```js
const config = getConfigFromDOM();
const result = await processImage(state.croppedCanvasResult, config);
// result: { cols, rows, pSize, activeMap, gridColors }
```

| 参数 | 类型 | 说明 |
|------|------|------|
| `croppedCanvas` | `HTMLCanvasElement` | 裁剪后的源 Canvas |
| `config` | `object` | `getConfigFromDOM()` 返回的配置对象 |

**返回值**: `Promise<object>`

```js
{
  cols: number,         // 网格列数
  rows: number,         // 网格行数
  pSize: number,        // 像素尺寸 (mm)
  activeMap: boolean[][], // 各格子活跃状态 [row][col]
  gridColors: string[][]  // 各格子颜色 [row][col]
}
```

**错误处理**: 当 Worker 处理失败时会 reject Promise，调用方需使用 try-catch。

---

### crop-manager.js - 裁剪管理器

```js
import { openCropModal, initCropEvents } from '../image/crop-manager.js';
```

#### `openCropModal(src)`

打开裁剪模态框，初始化 Cropper.js 实例。

```js
openCropModal('data:image/jpeg;base64,...');
```

| 参数 | 类型 | 说明 |
|------|------|------|
| `src` | `string` | 图片 Data URL |

**副作用**: 更新 `state.cropper`、`state.cropTarget`，显示裁剪模态框。

---

#### `initCropEvents()`

初始化「确认裁剪」和「取消裁剪」按钮的点击事件。处理裁剪结果（支持主图和 Logo 两种目标），更新 `state.croppedCanvasResult` 或 `state.logoDataUrl`，并刷新 UI。

---

## 编辑模块 (editor/)

### paint-tools.js - 绘制工具

```js
import { handleCanvasPaint, getEditMode, setEditMode, getBrushColor, setBrushColor } from '../editor/paint-tools.js';
```

#### `handleCanvasPaint(e, pCanvas, gridW)`

处理 Canvas 鼠标绘制事件。根据当前编辑模式执行不同操作：
- **画笔模式**: 将点击格子设为目标颜色
- **橡皮擦模式**: 将点击格子设为非活跃
- **吸管模式**: 提取点击格子的颜色并设为当前画笔颜色

| 参数 | 类型 | 说明 |
|------|------|------|
| `e` | `MouseEvent` | 鼠标事件 |
| `pCanvas` | `HTMLCanvasElement` | 预览 Canvas |
| `gridW` | `number` | 格栅壁厚 |

**返回值**: `{ type, c, r, color? } | null` - 操作信息，无操作时返回 null

---

#### `getEditMode()`

获取当前编辑模式。

**返回值**: `'brush' | 'eraser' | 'picker'`

---

#### `setEditMode(mode)`

设置编辑模式。

| 参数 | 类型 | 说明 |
|------|------|------|
| `mode` | `string` | `'brush'`, `'eraser'`, `'picker'` |

---

#### `getBrushColor()`

获取当前画笔颜色。

**返回值**: `string` - 十六进制颜色，如 `"#FF0000"`

---

#### `setBrushColor(hex)`

设置画笔颜色。

| 参数 | 类型 | 说明 |
|------|------|------|
| `hex` | `string` | 十六进制颜色 |

---

### undo-manager.js - 撤销管理器

```js
import { saveUndoState, executeUndo, clearUndoStack } from '../editor/undo-manager.js';
```

#### `saveUndoState()`

保存当前 `activeMap` 和 `gridColors` 快照到撤销栈。栈深度限制为 `MAX_UNDO_STEPS` (50)，超出时自动移除最早记录。

**调用时机**: 在用户画笔/橡皮擦操作开始前调用。

---

#### `executeUndo(redrawCallback)`

执行撤销：弹出栈顶快照恢复 `state.activeMap` 和 `state.gridColors`，执行回调重绘 UI。

| 参数 | 类型 | 说明 |
|------|------|------|
| `redrawCallback` | `Function` | 撤销后的重绘回调函数 |

**返回值**: `boolean` - 是否还有更多可撤销状态

---

#### `clearUndoStack()`

清空撤销栈。通常在加载新图像时调用。

---

## 导出模块 (export/)

### stl-exporter.js - STL 3D 导出

```js
import { fastExportGridSTL } from '../export/stl-exporter.js';
```

#### `fastExportGridSTL()`

导出 ASCII STL 3D 网格模型文件。

生成逻辑：
1. 遍历所有活跃格子
2. 为每个格子的四条边生成竖线/横线格栅六面体
3. 按格子颜色分组，使用 `Array.push()` + `Array.join()` 拼接（替代 `+=` 字符串拼接，大幅优化内存和性能）
4. 触发浏览器下载 `.stl` 文件

**文件名**: `{项目名称}_grid.stl`

**格式**: ASCII STL

---

### pdf-exporter.js - PDF 物料清单导出

```js
import { exportToA4PDF } from '../export/pdf-exporter.js';
```

#### `exportToA4PDF()`

导出 A4 PDF 物料清单。

**异步加载**: 动态 `import('jspdf')`，仅在使用时才加载 ~300KB 的 jsPDF 库，减少首屏体积。

PDF 内容：
- 项目名称和 Logo
- 网格参数（像素尺寸、格栅壁厚、行列数）
- 网格预览缩略图
- 颜色物料统计表（色块 + 颜色值 + 数量）
- 总计行

**文件名**: `{项目名称}_物料清单_A4.pdf`

---

## UI 模块 (ui/)

### color-palette.js - 快捷色板

```js
import { initPalette, renderShortcutPaletteUI, bindPaletteEvents } from '../ui/color-palette.js';
```

#### `initPalette()`

初始化色板数据。从 `localStorage` 恢复之前的色板配置，若无则使用 `DEFAULT_PALETTE_COLORS`，然后调用 `renderShortcutPaletteUI()` 渲染 UI。

---

#### `renderShortcutPaletteUI()`

渲染快捷色板 UI：
- 生成色块 DOM（带颜色预览）
- 编辑模式下提供删除按钮（×）和换色功能
- 点击色块可将颜色设为当前画笔颜色

---

#### `bindPaletteEvents()`

绑定色板编辑/添加按钮事件：
- 「添加」按钮：将选定的颜色加入色板
- 「修改」按钮：切换编辑模式，显示/隐藏删除按钮

---

### color-list.js - 颜色统计列表

```js
import { renderColorList } from '../ui/color-list.js';
```

#### `renderColorList(userGridColor, effectiveCounts)`

渲染颜色统计列表。

| 参数 | 类型 | 说明 |
|------|------|------|
| `userGridColor` | `string` | 当前格栅颜色（用于复选框勾选色） |
| `effectiveCounts` | `object` | 颜色计数映射 `{ '#FF0000': 42, ... }` |

每行内容：
- 复选框（启用/禁用该颜色）
- 色块预览
- 十六进制颜色值
- 颜色覆盖选择器
- 格子计数

---

### controls.js - 控件管理

```js
import { initControls, initCanvasPaintEvents, render2DPreview } from '../ui/controls.js';
```

#### `initControls()`

初始化所有控件事件绑定：
- 图片/Logo 上传处理
- 裁剪触发
- 防抖滑块（`pixel-size`、`color-tolerance`、`bg-tolerance` 使用 250ms 防抖）
- 背景模式切换
- 手动刷新按钮
- 格栅颜色监听
- 键盘快捷键：`Q` - 画笔、`W` - 橡皮擦、`R` - 吸管
- 全选/全不选颜色
- 撤销按钮（Ctrl+Z 事件）
- STL 导出 / PDF 导出 / 项目存档按钮

---

#### `initCanvasPaintEvents(pCanvas)`

初始化 Canvas 鼠标绘制事件（mousedown / mousemove / mouseup）。集成撤销栈保存和增量重绘。

| 参数 | 类型 | 说明 |
|------|------|------|
| `pCanvas` | `HTMLCanvasElement` | 预览 Canvas 元素 |

---

#### `render2DPreview()`

执行完整渲染流程：

1. 调用 `getConfigFromDOM()` 读取配置
2. 调用 `processImage()` → Web Worker 异步图像处理
3. 调用 `drawPreviewAndStats()` → Canvas 绘制 + 统计更新
4. 调用 `renderColorList()` → 颜色列表 UI 更新
5. 更新导出按钮启用状态

**返回值**: `Promise<void>`

---

### theme.js - 主题管理

```js
import { initTheme, applyTheme } from '../ui/theme.js';
```

#### `initTheme()`

初始化主题：从 `localStorage` 恢复之前选择的主题模式（默认为 `'light'`），绑定主题选择器 `change` 事件。

---

#### `applyTheme(mode)`

应用主题：

```js
applyTheme('dark');
applyTheme('light');
```

| 参数 | 类型 | 说明 |
|------|------|------|
| `mode` | `string` | `'light'` 或 `'dark'` |

**效果**: 切换 `body` 的 `dark-mode` CSS 类，修正右侧面板文字颜色以确保在暗色模式下可读。

---

## IO 模块 (io/)

### project-io.js - 项目存档

```js
import { getProjectSettings, applyProjectSettings, saveProjectFile, loadProjectFile } from '../io/project-io.js';
```

#### `getProjectSettings()`

从 DOM 读取当前所有项目设置。

**返回值**: `object`

```js
{
  projName: string,         // 项目名称
  stlWidth: number,         // STL 宽度
  stlHeight: number,        // STL 高度
  pixelSize: number,        // 像素尺寸
  gridWidth: number,        // 格栅壁厚
  colorLimit: number,       // 颜色限制
  colorTolerance: number,   // 颜色容差
  keepBackground: boolean,  // 是否保留背景
  bgTolerance: number,      // 背景容差
  gridColor: string,        // 格栅颜色
  themeMode: string,        // 主题模式
}
```

---

#### `applyProjectSettings(settings)`

将设置对象回写到 DOM 控件。

| 参数 | 类型 | 说明 |
|------|------|------|
| `settings` | `object` | `getProjectSettings()` 返回的设置对象 |

---

#### `saveProjectFile()`

保存完整项目为 JSON 文件。

JSON 内容包含：
- 项目设置（settings）
- 原始图片 Data URL（`rawImageSrc`）
- 裁剪后图片 Data URL（`croppedImageSrc`）
- Logo Data URL
- 颜色覆盖映射
- 处理结果数据（`cols`, `rows`, `pSize`, `activeMap`, `gridColors`）
- 色板颜色列表

触发浏览器下载 `.youle-grid.json` 文件。

---

#### `loadProjectFile(file, onLoadSuccess)`

加载 JSON 项目文件。

```js
loadProjectFile(file, async () => {
  await render2DPreview();
});
```

| 参数 | 类型 | 说明 |
|------|------|------|
| `file` | `File` | 用户选择的 `.json` 文件 |
| `onLoadSuccess` | `Function` | 加载完成后的回调（通常用于触发重渲染） |

**过程**:
1. 读取文件内容
2. 解析 JSON（含 try-catch 错误保护）
3. Schema 校验（检查必要字段是否存在）
4. 恢复所有 state 字段
5. 恢复 DOM 控件值
6. 恢复色板 UI
7. 执行回调

---

## Web Worker

### image-worker.js - 图像处理 Worker

```js
// 由 image-processor.js 自动创建和管理
new Worker(new URL('../../workers/image-worker.js', import.meta.url), { type: 'module' });
```

#### 消息协议

**接收消息** (主线程 → Worker):

```js
{
  type: 'process',
  imageData: ImageData,  // 图像的原始像素数据
  config: {
    cols: number,        // 目标列数
    rows: number,        // 目标行数
    pSize: number,       // 像素尺寸
    colorLimit: number,  // 颜色限制
    colorTolerance: number, // 颜色容差
    keepBackground: boolean, // 是否保留背景
    bgTolerance: number, // 背景容差
  }
}
```

**发送消息** (Worker → 主线程):

```js
{
  type: 'result',
  payload: {
    activeMap: boolean[][],  // 活跃像素矩阵
    gridColors: string[][]    // 颜色矩阵
  }
}
```

```js
{
  type: 'error',
  error: string  // 错误描述
}
```

#### 处理流程

1. **下采样**：将源图像像素映射到目标网格
2. **颜色量化**：使用颜色聚类算法，将每个格子区域的颜色归并到有限颜色集
3. **背景移除**（可选）：BFS 泛洪填充，从边角出发移除背景区域
4. **结果输出**：生成 `activeMap` 和 `gridColors` 发回主线程

---

## 数据流图

```
用户上传图片 → Cropper.js 裁剪 → state.croppedCanvasResult
                                            ↓
用户调整参数 → getConfigFromDOM() → processImage() → Web Worker
                                            ↓
                              Worker 返回 { activeMap, gridColors }
                                            ↓
                              state.lastProcessedData 存储结果
                                            ↓
              用户编辑 ← paint-tools.js ← drawPreviewAndStats()
                     ↓
              saveUndoState() / executeUndo()
                                            ↓
  最终导出 ← fastExportGridSTL() / exportToA4PDF()
```
