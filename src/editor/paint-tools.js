import state from '../core/state.js';
import { CANVAS_SCALE } from '../core/constants.js';

/**
 * 处理 Canvas 绘制事件（mousedown/mousemove）
 * @param {MouseEvent} e
 * @param {HTMLCanvasElement} pCanvas
 * @param {number} gridW - 格栅壁厚
 */
export function handleCanvasPaint(e, pCanvas, gridW) {
  if (!state.lastProcessedData) return;

  const { cols, rows, pSize, activeMap, gridColors } = state.lastProcessedData;
  const S = pSize + gridW;

  const rect = pCanvas.getBoundingClientRect();
  const cssX = e.clientX - rect.left;
  const cssY = e.clientY - rect.top;
  const internalX = (cssX / rect.width) * pCanvas.width;
  const internalY = (cssY / rect.height) * pCanvas.height;

  let c = Math.floor((internalX / CANVAS_SCALE) / S);
  let r = Math.floor((internalY / CANVAS_SCALE) / S);

  if (c >= cols) c = cols - 1;
  if (c < 0) c = 0;
  if (r >= rows) r = rows - 1;
  if (r < 0) r = 0;

  if (c >= 0 && c < cols && r >= 0 && r < rows) {
    const mode = getEditMode();
    const activeColor = getBrushColor();

    if (mode === 'brush') {
      activeMap[r][c] = true;
      gridColors[r][c] = activeColor;
      if (state.checkedColors[activeColor] === undefined) {
        state.checkedColors[activeColor] = true;
      }
      return { type: 'draw', c, r, color: activeColor };
    } else if (mode === 'eraser') {
      activeMap[r][c] = false;
      return { type: 'erase', c, r };
    } else if (mode === 'picker' && activeMap[r][c]) {
      const colorHex = state.paletteOverrides[gridColors[r][c]] || gridColors[r][c];
      return { type: 'picker', color: colorHex };
    }
  }
  return null;
}

/**
 * 获取当前编辑模式
 * @returns {string} 'brush' | 'eraser' | 'picker'
 */
export function getEditMode() {
  const select = document.getElementById('edit-mode');
  return select ? select.value : 'brush';
}

/**
 * 设置编辑模式
 * @param {string} mode
 */
export function setEditMode(mode) {
  const select = document.getElementById('edit-mode');
  if (select) select.value = mode;
}

/**
 * 获取当前画笔颜色
 * @returns {string} hex 颜色
 */
export function getBrushColor() {
  const picker = document.getElementById('brush-color-picker');
  return picker ? picker.value.toUpperCase() : '#FF0000';
}

/**
 * 设置画笔颜色
 * @param {string} hex
 */
export function setBrushColor(hex) {
  const picker = document.getElementById('brush-color-picker');
  if (picker) picker.value = hex;
}
