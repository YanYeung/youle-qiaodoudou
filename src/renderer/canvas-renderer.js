import state from '../core/state.js';
import { CANVAS_SCALE } from '../core/constants.js';
import { getContrastTextColor, rgbToHex, hexToRgb } from '../core/utils.js';

/**
 * 计算有效网格颜色（应用覆盖、启用/禁用色）
 * @returns {{ effectiveColors: string[][], effectiveCounts: object, activeBaseColors: Set<string> }}
 */
export function computeEffectiveGrid() {
  if (!state.lastProcessedData) return null;
  const { cols, rows, activeMap, gridColors } = state.lastProcessedData;

  // 收集所有活跃的基础颜色
  let activeBaseColors = new Set();
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (activeMap[r][c]) activeBaseColors.add(gridColors[r][c]);
    }
  }

  // 确保新颜色默认选中
  activeBaseColors.forEach(hex => {
    if (state.checkedColors[hex] === undefined) state.checkedColors[hex] = true;
  });

  // 收集启用的基础颜色
  let enabledBaseColors = [];
  activeBaseColors.forEach(hex => {
    if (state.checkedColors[hex] !== false) enabledBaseColors.push(hex);
  });

  let effectiveColors = Array.from({ length: rows }, () => new Array(cols));
  let effectiveCounts = {};

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!activeMap[r][c]) {
        effectiveColors[r][c] = '#000000';
        continue;
      }

      let rawHex = gridColors[r][c];
      let currentTargetHex = rawHex;

      // 如果该颜色被禁用，找到最近的启用颜色
      if (state.checkedColors[rawHex] === false && enabledBaseColors.length > 0) {
        let minDist = Infinity;
        let closestHex = enabledBaseColors[0];
        let [r1, g1, b1] = hexToRgb(state.paletteOverrides[rawHex] || rawHex);

        enabledBaseColors.forEach(ebHex => {
          let [r2, g2, b2] = hexToRgb(state.paletteOverrides[ebHex] || ebHex);
          let d = Math.sqrt(Math.pow(r1 - r2, 2) + Math.pow(g1 - g2, 2) + Math.pow(b1 - b2, 2));
          if (d < minDist) {
            minDist = d;
            closestHex = ebHex;
          }
        });
        currentTargetHex = closestHex;
      }

      let finalDisplayHex = state.paletteOverrides[currentTargetHex] || currentTargetHex;
      effectiveColors[r][c] = finalDisplayHex;
      effectiveCounts[finalDisplayHex] = (effectiveCounts[finalDisplayHex] || 0) + 1;
    }
  }

  return { effectiveColors, effectiveCounts, activeBaseColors };
}

/**
 * 绘制完整的预览和统计信息
 * @param {HTMLCanvasElement} pCanvas
 * @param {number} gridW - 格栅壁厚
 * @param {string} userGridColor - 格栅颜色
 */
export function drawPreviewAndStats(pCanvas, gridW, userGridColor) {
  if (!state.lastProcessedData) return;

  const { cols, rows, pSize, activeMap } = state.lastProcessedData;
  const computed = computeEffectiveGrid();
  if (!computed) return;
  const { effectiveColors, effectiveCounts } = computed;

  const S = pSize + gridW;
  const pCtx = pCanvas.getContext('2d');

  pCanvas.width = (cols * S + gridW) * CANVAS_SCALE;
  pCanvas.height = (rows * S + gridW) * CANVAS_SCALE;
  pCanvas.style.aspectRatio = `${pCanvas.width} / ${pCanvas.height}`;

  pCtx.clearRect(0, 0, pCanvas.width, pCanvas.height);

  // 绘制所有活跃格子
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!activeMap[r][c]) continue;

      pCtx.fillStyle = userGridColor;

      // 上边框
      if (r === 0 || !activeMap[r - 1][c]) {
        pCtx.fillRect(c * S * CANVAS_SCALE, r * S * CANVAS_SCALE, (pSize + 2 * gridW) * CANVAS_SCALE, gridW * CANVAS_SCALE);
      }
      // 下边框
      pCtx.fillRect(c * S * CANVAS_SCALE, (r * S + gridW + pSize) * CANVAS_SCALE, (pSize + 2 * gridW) * CANVAS_SCALE, gridW * CANVAS_SCALE);
      // 左边框
      if (c === 0 || !activeMap[r][c - 1]) {
        pCtx.fillRect(c * S * CANVAS_SCALE, r * S * CANVAS_SCALE, gridW * CANVAS_SCALE, (pSize + 2 * gridW) * CANVAS_SCALE);
      }
      // 右边框
      pCtx.fillRect((c * S + gridW + pSize) * CANVAS_SCALE, r * S * CANVAS_SCALE, gridW * CANVAS_SCALE, (pSize + 2 * gridW) * CANVAS_SCALE);

      // 填充颜色
      pCtx.fillStyle = effectiveColors[r][c];
      pCtx.fillRect((c * S + gridW) * CANVAS_SCALE, (r * S + gridW) * CANVAS_SCALE, pSize * CANVAS_SCALE, pSize * CANVAS_SCALE);
    }
  }

  // --- 更新统计信息 ---
  let baseCounts = {};
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (activeMap[r][c]) {
        let bHex = state.lastProcessedData.gridColors[r][c];
        baseCounts[bHex] = (baseCounts[bHex] || 0) + 1;
      }
    }
  }
  state.globalSortedColors = Object.entries(baseCounts).sort((a, b) => b[1] - a[1]);

  let totalActive = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) if (activeMap[r][c]) totalActive++;
  }

  const outerWidth = cols * S + gridW;
  const outerHeight = rows * S + gridW;

  const pixelInfo = document.getElementById('pixel-info');
  if (pixelInfo) {
    pixelInfo.innerHTML = `
      网格解析度: ${cols}列 × ${rows}行 | 有效格子总数: <strong>${totalActive}</strong> 个<br>
      外廓总尺寸: <strong style="color:#0284c7;">${outerWidth.toFixed(1)} × ${outerHeight.toFixed(1)} mm</strong> (含外部壁厚)<br>
      单格开孔内径: <strong>${pSize.toFixed(1)} × ${pSize.toFixed(1)} mm</strong> | 当前格栅壁厚: <strong>${gridW.toFixed(1)} mm</strong>
    `;
  }

  // 全选框状态
  const allChecked = state.globalSortedColors.every(([origHex]) => state.checkedColors[origHex] !== false);
  const noneChecked = state.globalSortedColors.every(([origHex]) => state.checkedColors[origHex] === false);
  const toggleAllCb = document.getElementById('toggle-all-colors');
  if (toggleAllCb) {
    toggleAllCb.checked = allChecked;
    toggleAllCb.indeterminate = (!allChecked && !noneChecked);
  }

  // 导出按钮状态
  const exportBtn = document.getElementById('export-btn');
  const exportPdfBtn = document.getElementById('export-pdf-btn');
  if (exportBtn) exportBtn.disabled = totalActive === 0;
  if (exportPdfBtn) exportPdfBtn.disabled = totalActive === 0;

  return { effectiveColors, effectiveCounts, totalActive, outerWidth, outerHeight };
}

/**
 * 绘制单个格子（增量更新）
 * @param {number} c - 列索引
 * @param {number} r - 行索引
 * @param {HTMLCanvasElement} pCanvas
 * @param {number} gridW - 格栅壁厚
 * @param {string} userGridColor - 格栅颜色
 */
export function drawSingleCellVisual(c, r, pCanvas, gridW, userGridColor) {
  if (!state.lastProcessedData) return;

  const { cols, rows, pSize, activeMap } = state.lastProcessedData;
  if (c < 0 || c >= cols || r < 0 || r >= rows) return;

  const computed = computeEffectiveGrid();
  if (!computed) return;
  const { effectiveColors } = computed;

  const S = pSize + gridW;
  const pCtx = pCanvas.getContext('2d');

  // 清除该格子区域
  pCtx.clearRect(c * S * CANVAS_SCALE, r * S * CANVAS_SCALE, (S + gridW) * CANVAS_SCALE, (S + gridW) * CANVAS_SCALE);

  if (activeMap[r][c]) {
    pCtx.fillStyle = userGridColor;

    if (r === 0 || !activeMap[r - 1][c]) {
      pCtx.fillRect(c * S * CANVAS_SCALE, r * S * CANVAS_SCALE, (pSize + 2 * gridW) * CANVAS_SCALE, gridW * CANVAS_SCALE);
    }
    pCtx.fillRect(c * S * CANVAS_SCALE, (r * S + gridW + pSize) * CANVAS_SCALE, (pSize + 2 * gridW) * CANVAS_SCALE, gridW * CANVAS_SCALE);

    if (c === 0 || !activeMap[r][c - 1]) {
      pCtx.fillRect(c * S * CANVAS_SCALE, r * S * CANVAS_SCALE, gridW * CANVAS_SCALE, (pSize + 2 * gridW) * CANVAS_SCALE);
    }
    pCtx.fillRect((c * S + gridW + pSize) * CANVAS_SCALE, r * S * CANVAS_SCALE, gridW * CANVAS_SCALE, (pSize + 2 * gridW) * CANVAS_SCALE);

    pCtx.fillStyle = effectiveColors[r][c];
    pCtx.fillRect((c * S + gridW) * CANVAS_SCALE, (r * S + gridW) * CANVAS_SCALE, pSize * CANVAS_SCALE, pSize * CANVAS_SCALE);
  }
}

/**
 * 更新格栅颜色文字
 * @param {string} colorHex
 */
export function updateGridColorText(colorHex) {
  const textEl = document.getElementById('grid-color-text');
  if (textEl) {
    textEl.innerText = colorHex;
    textEl.style.backgroundColor = colorHex;
    textEl.style.color = getContrastTextColor(colorHex);
  }
}
