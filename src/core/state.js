/**
 * 全局应用状态
 * 所有模块通过导入此对象来共享状态，避免全局变量污染
 */
const state = {
  // ---- 图像相关 ----
  rawImageSrc: null,            // 原始上传图片 Data URL
  rawLogoSrc: null,             // 原始 Logo Data URL
  croppedCanvasResult: null,    // 裁剪后的主图 Canvas
  logoDataUrl: null,            // 裁剪后的 Logo Data URL
  logoAspectRatio: 1.0,        // Logo 宽高比

  // ---- 裁剪状态 ----
  cropper: null,                // Cropper.js 实例
  cropTarget: 'main',           // 'main' | 'logo'

  // ---- 图像处理结果 ----
  lastProcessedData: null,      // { cols, rows, pSize, activeMap, gridColors }

  // ---- 颜色管理 ----
  paletteOverrides: {},         // { origHex: overrideHex }
  checkedColors: {},            // { hex: boolean }
  globalSortedColors: [],       // [[hex, count], ...]

  // ---- 编辑状态 ----
  isDrawing: false,             // 是否正在画笔绘制

  // ---- 撤销栈 ----
  undoStack: [],

  // ---- 色板库状态 ----
  isPaletteEditMode: false,
  currentPaletteColors: [],
};

export default state;
