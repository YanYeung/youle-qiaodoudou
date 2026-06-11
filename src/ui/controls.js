import state from '../core/state.js';
import { debounce, validateFileUpload, clampValue, safeGetStorage } from '../core/utils.js';
import { FILE_LIMITS, LIMITS, CANVAS_SCALE } from '../core/constants.js';
import { openCropModal } from '../image/crop-manager.js';
import { processImage } from '../image/image-processor.js';
import { drawPreviewAndStats, updateGridColorText } from '../renderer/canvas-renderer.js';
import { renderColorList } from './color-list.js';
import { saveUndoState } from '../editor/undo-manager.js';
import { handleCanvasPaint, setEditMode } from '../editor/paint-tools.js';

/**
 * 初始化所有控件事件绑定
 */
export function initControls() {
  // ---- 图片上传 ----
  const imageLoader = document.getElementById('image-loader');
  imageLoader?.addEventListener('change', (e) => {
    if (!e.target.files.length) return;
    const file = e.target.files[0];
    const validation = validateFileUpload(file, FILE_LIMITS);
    if (!validation.valid) {
      alert(validation.error);
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = function (event) {
      state.rawImageSrc = event.target.result;
      state.cropTarget = 'main';
      openCropModal(state.rawImageSrc);
    };
    reader.readAsDataURL(file);
  });

  // ---- Logo 上传 ----
  const logoLoader = document.getElementById('logo-loader');
  logoLoader?.addEventListener('change', (e) => {
    if (!e.target.files.length) return;
    const reader = new FileReader();
    reader.onload = function (event) {
      state.rawLogoSrc = event.target.result;
      state.cropTarget = 'logo';
      openCropModal(state.rawLogoSrc);
    };
    reader.readAsDataURL(e.target.files[0]);
  });

  // ---- 重新裁剪 ----
  const recropBtn = document.getElementById('recrop-btn');
  recropBtn?.addEventListener('click', () => {
    if (state.rawImageSrc) {
      state.cropTarget = 'main';
      openCropModal(state.rawImageSrc);
    }
  });

  const relogoBtn = document.getElementById('relogo-btn');
  relogoBtn?.addEventListener('click', () => {
    if (state.rawLogoSrc) {
      state.cropTarget = 'logo';
      openCropModal(state.rawLogoSrc);
    }
  });

  // ---- 防抖滑块 ----
  const debouncedRender = debounce(() => {
    if (state.croppedCanvasResult) render2DPreview();
  }, 250);

  const pixelSizeInput = document.getElementById('pixel-size');
  const gridWidthInput = document.getElementById('grid-width');
  const colorLimitInput = document.getElementById('color-count-limit');
  const colorToleranceInput = document.getElementById('color-tolerance');
  const bgToleranceInput = document.getElementById('bg-tolerance');

  pixelSizeInput?.addEventListener('input', debouncedRender);
  gridWidthInput?.addEventListener('input', debouncedRender);
  colorLimitInput?.addEventListener('input', debouncedRender);

  colorToleranceInput?.addEventListener('input', (e) => {
    const ctVal = document.getElementById('color-tolerance-val');
    if (ctVal) ctVal.innerText = e.target.value;
    debouncedRender();
  });

  bgToleranceInput?.addEventListener('input', (e) => {
    const btVal = document.getElementById('bg-tolerance-val');
    if (btVal) btVal.innerText = e.target.value;
    debouncedRender();
  });

  // ---- 背景模式切换 ----
  const keepBgSelect = document.getElementById('keep-background');
  keepBgSelect?.addEventListener('change', (e) => {
    const tw = document.getElementById('tolerance-wrapper');
    if (tw) tw.style.display = e.target.value === 'true' ? 'none' : 'flex';
    debouncedRender();
  });

  // ---- 手动刷新 ----
  const generateBtn = document.getElementById('generate-btn');
  generateBtn?.addEventListener('click', render2DPreview);

  // ---- 格栅颜色 ----
  const gridColorPicker = document.getElementById('grid-color-picker');
  gridColorPicker?.addEventListener('input', () => {
    updateGridColorText(gridColorPicker.value.toUpperCase());
    if (state.lastProcessedData) {
      const gridW = parseFloat(gridWidthInput?.value) || 1.0;
      const result = drawPreviewAndStats(
        document.getElementById('preview-canvas'),
        gridW,
        gridColorPicker.value.toUpperCase()
      );
      if (result) {
        renderColorList(gridColorPicker.value.toUpperCase(), result.effectiveCounts);
      }
    }
  });

  // ---- 键盘快捷键 ----
  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' && (e.target.type === 'text' || e.target.type === 'number')) return;
    const key = e.key.toLowerCase();
    if (key === 'q') setEditMode('brush');
    else if (key === 'w') setEditMode('eraser');
    else if (key === 'r') setEditMode('picker');
  });

  // ---- 全选/全不选 ----
  const toggleAllCb = document.getElementById('toggle-all-colors');
  toggleAllCb?.addEventListener('change', (e) => {
    const isChecked = e.target.checked;
    state.globalSortedColors.forEach(([origHex]) => {
      state.checkedColors[origHex] = isChecked;
    });
    const gridW = parseFloat(gridWidthInput?.value) || 1.0;
    const gridColor = gridColorPicker?.value.toUpperCase() || '#1E293B';
    const result = drawPreviewAndStats(document.getElementById('preview-canvas'), gridW, gridColor);
    if (result) {
      renderColorList(gridColor, result.effectiveCounts);
    }
  });
}

/**
 * 初始化 Canvas 绘制事件
 * @param {HTMLCanvasElement} pCanvas
 */
export function initCanvasPaintEvents(pCanvas) {
  const gridWidthInput = document.getElementById('grid-width');

  pCanvas.addEventListener('mousedown', (e) => {
    saveUndoState();
    state.isDrawing = true;
    const gridW = parseFloat(gridWidthInput?.value) || 1.0;
    handleCanvasPaint(e, pCanvas, gridW);
  });

  pCanvas.addEventListener('mousemove', (e) => {
    if (state.isDrawing) {
      const gridW = parseFloat(gridWidthInput?.value) || 1.0;
      handleCanvasPaint(e, pCanvas, gridW);
    }
  });

  window.addEventListener('mouseup', () => {
    if (state.isDrawing) {
      state.isDrawing = false;
      const gridW = parseFloat(gridWidthInput?.value) || 1.0;
      const gridColor = document.getElementById('grid-color-picker')?.value.toUpperCase() || '#1E293B';
      const result = drawPreviewAndStats(pCanvas, gridW, gridColor);
      if (result) {
        renderColorList(gridColor, result.effectiveCounts);
      }
      const undoBtn = document.getElementById('undo-btn');
      if (undoBtn) undoBtn.disabled = state.undoStack.length === 0;
    }
  });
}

/**
 * 执行完整渲染流程（Worker 图像处理 + Canvas 绘制 + 统计更新）
 */
export async function render2DPreview() {
  if (!state.croppedCanvasResult) return;

  const placeholder = document.getElementById('placeholder-text');
  const pCanvas = document.getElementById('preview-canvas');
  if (placeholder) placeholder.style.display = 'none';
  if (pCanvas) pCanvas.style.display = 'block';

  const config = {
    stlWidth: clampValue(parseFloat(document.getElementById('stl-width')?.value) || 120, LIMITS.STL_WIDTH_MIN, LIMITS.STL_WIDTH_MAX),
    stlHeight: clampValue(parseFloat(document.getElementById('stl-height')?.value) || 120, LIMITS.STL_HEIGHT_MIN, LIMITS.STL_HEIGHT_MAX),
    pSize: clampValue(parseFloat(document.getElementById('pixel-size')?.value) || 8, LIMITS.PIXEL_SIZE_MIN, LIMITS.PIXEL_SIZE_MAX),
    gridW: clampValue(parseFloat(document.getElementById('grid-width')?.value) || 1, LIMITS.GRID_WIDTH_MIN, LIMITS.GRID_WIDTH_MAX),
    colorLimit: clampValue(parseInt(document.getElementById('color-count-limit')?.value) || 0, LIMITS.COLOR_LIMIT_MIN, LIMITS.COLOR_LIMIT_MAX),
    colorTolerance: clampValue(parseInt(document.getElementById('color-tolerance')?.value) || 30, LIMITS.COLOR_TOLERANCE_MIN, LIMITS.COLOR_TOLERANCE_MAX),
    keepBackground: document.getElementById('keep-background')?.value === 'true',
    bgTolerance: clampValue(parseInt(document.getElementById('bg-tolerance')?.value) || 35, LIMITS.BG_TOLERANCE_MIN, LIMITS.BG_TOLERANCE_MAX),
  };

  try {
    const result = await processImage(state.croppedCanvasResult, config);
    state.lastProcessedData = result;
    state.undoStack = [];

    const undoBtn = document.getElementById('undo-btn');
    if (undoBtn) undoBtn.disabled = true;

    const gridColor = document.getElementById('grid-color-picker')?.value.toUpperCase() || '#1E293B';
    const drawResult = drawPreviewAndStats(pCanvas, config.gridW, gridColor);
    if (drawResult) {
      renderColorList(gridColor, drawResult.effectiveCounts);
    }
  } catch (err) {
    console.error('[Controls] 渲染失败:', err);
    alert('图像处理失败，请重试。');
  }
}
