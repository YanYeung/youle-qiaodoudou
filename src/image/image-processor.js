import state from '../core/state.js';
import { debounce, clampValue } from '../core/utils.js';
import { LIMITS, CANVAS_SCALE } from '../core/constants.js';

/**
 * 从 DOM 读取当前配置参数（带校验）
 * @returns {{ stlWidth: number, stlHeight: number, pSize: number, gridW: number, colorLimit: number, colorTolerance: number, keepBackground: boolean, bgTolerance: number }}
 */
export function getConfigFromDOM() {
  return {
    stlWidth: clampValue(parseFloat(document.getElementById('stl-width')?.value) || 120, LIMITS.STL_WIDTH_MIN, LIMITS.STL_WIDTH_MAX),
    stlHeight: clampValue(parseFloat(document.getElementById('stl-height')?.value) || 120, LIMITS.STL_HEIGHT_MIN, LIMITS.STL_HEIGHT_MAX),
    pSize: clampValue(parseFloat(document.getElementById('pixel-size')?.value) || 8, LIMITS.PIXEL_SIZE_MIN, LIMITS.PIXEL_SIZE_MAX),
    gridW: clampValue(parseFloat(document.getElementById('grid-width')?.value) || 1, LIMITS.GRID_WIDTH_MIN, LIMITS.GRID_WIDTH_MAX),
    colorLimit: clampValue(parseInt(document.getElementById('color-count-limit')?.value) || 0, LIMITS.COLOR_LIMIT_MIN, LIMITS.COLOR_LIMIT_MAX),
    colorTolerance: clampValue(parseInt(document.getElementById('color-tolerance')?.value) || 30, LIMITS.COLOR_TOLERANCE_MIN, LIMITS.COLOR_TOLERANCE_MAX),
    keepBackground: document.getElementById('keep-background')?.value === 'true',
    bgTolerance: clampValue(parseInt(document.getElementById('bg-tolerance')?.value) || 35, LIMITS.BG_TOLERANCE_MIN, LIMITS.BG_TOLERANCE_MAX),
  };
}

/**
 * 主图像处理函数（在 Worker 中执行核心算法）
 * @param {HTMLCanvasElement} croppedCanvas
 * @param {object} config - getConfigFromDOM 的输出
 * @returns {Promise<object>} 处理结果 { cols, rows, pSize, activeMap, gridColors }
 */
export async function processImage(croppedCanvas, config) {
  const { stlWidth, stlHeight, pSize, gridW } = config;
  const S = pSize + gridW;

  const cols = Math.round(stlWidth / S) || 1;
  const rows = Math.round(stlHeight / S) || 1;

  // 使用 Worker 处理图像
  const ImageWorkerModule = await import('../../workers/image-worker.js?worker');
  const worker = new ImageWorkerModule.default();

  return new Promise((resolve, reject) => {
    worker.onmessage = (e) => {
      worker.terminate();
      if (e.data.error) {
        reject(new Error(e.data.error));
      } else {
        resolve(e.data);
      }
    };
    worker.onerror = (err) => {
      worker.terminate();
      reject(err);
    };

    // 将 Canvas 转为 ImageData 发送给 Worker
    const offCanvas = document.createElement('canvas');
    offCanvas.width = cols;
    offCanvas.height = rows;
    const offCtx = offCanvas.getContext('2d');
    offCtx.drawImage(croppedCanvas, 0, 0, cols, rows);
    const imgData = offCtx.getImageData(0, 0, cols, rows);

    worker.postMessage({
      imgData: imgData.data,
      cols,
      rows,
      pSize,
      gridW: config.gridW,
      colorLimit: config.colorLimit,
      colorTolerance: config.colorTolerance,
      keepBackground: config.keepBackground,
      bgTolerance: config.bgTolerance,
    }, [imgData.data.buffer]); // 转移所有权，避免拷贝
  });
}
