/**
 * Web Worker：执行图像颜色量化、背景移除和像素映射
 * 接收 ImageData + 配置参数，返回处理后的网格数据
 */

import { rgbToHex, hexToRgb } from '../src/core/utils.js';

self.onmessage = function (e) {
  const { imgData, cols, rows, colorLimit, colorTolerance, keepBackground, bgTolerance } = e.data;

  try {
    // ---- 1. 背景移除（泛洪填充）----
    const isExternalBackground = Array.from({ length: rows }, () => new Array(cols).fill(false));

    if (!keepBackground) {
      // 从四角采样参考色
      const corners = [[0, 0], [cols - 1, 0], [0, rows - 1], [cols - 1, rows - 1]];
      let refR = 0, refG = 0, refB = 0;
      corners.forEach(([cx, cy]) => {
        let idx = (cy * cols + cx) * 4;
        refR += imgData[idx];
        refG += imgData[idx + 1];
        refB += imgData[idx + 2];
      });
      refR /= 4;
      refG /= 4;
      refB /= 4;

      const queue = [];
      function testAndPush(c, r) {
        if (c < 0 || c >= cols || r < 0 || r >= rows || isExternalBackground[r][c]) return;
        const idx = (r * cols + c) * 4;
        const dist = Math.sqrt(
          Math.pow(imgData[idx] - refR, 2) +
          Math.pow(imgData[idx + 1] - refG, 2) +
          Math.pow(imgData[idx + 2] - refB, 2)
        );
        if (dist < bgTolerance) {
          isExternalBackground[r][c] = true;
          queue.push([c, r]);
        }
      }

      for (let c = 0; c < cols; c++) { testAndPush(c, 0); testAndPush(c, rows - 1); }
      for (let r = 1; r < rows - 1; r++) { testAndPush(0, r); testAndPush(cols - 1, r); }

      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      while (queue.length > 0) {
        const [cx, cy] = queue.shift();
        for (let i = 0; i < dirs.length; i++) {
          testAndPush(cx + dirs[i][0], cy + dirs[i][1]);
        }
      }
    }

    // ---- 2. 颜色计数与聚类 ----
    let rawCounts = {};
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (!isExternalBackground[r][c]) {
          let idx = (r * cols + c) * 4;
          let hex = rgbToHex(imgData[idx], imgData[idx + 1], imgData[idx + 2]);
          rawCounts[hex] = (rawCounts[hex] || 0) + 1;
        }
      }
    }

    let sortedRawColors = Object.keys(rawCounts).sort((a, b) => rawCounts[b] - rawCounts[a]);
    let clusterCenters = [];
    let colorClusterMap = {};

    sortedRawColors.forEach(rawHex => {
      let [r, g, b] = hexToRgb(rawHex);
      let minDist = Infinity;
      let bestCenter = null;
      for (let center of clusterCenters) {
        let d = Math.sqrt(Math.pow(r - center[0], 2) + Math.pow(g - center[1], 2) + Math.pow(b - center[2], 2));
        if (d <= colorTolerance && d < minDist) {
          minDist = d;
          bestCenter = center;
        }
      }
      if (bestCenter) {
        colorClusterMap[rawHex] = bestCenter[3];
      } else {
        clusterCenters.push([r, g, b, rawHex]);
        colorClusterMap[rawHex] = rawHex;
      }
    });

    // ---- 3. 按频次排序，应用 colorLimit ----
    let clusteredCounts = {};
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (!isExternalBackground[r][c]) {
          let idx = (r * cols + c) * 4;
          let cHex = colorClusterMap[rgbToHex(imgData[idx], imgData[idx + 1], imgData[idx + 2])];
          clusteredCounts[cHex] = (clusteredCounts[cHex] || 0) + 1;
        }
      }
    }

    let finalAllowedColors = Object.keys(clusteredCounts).sort((a, b) => clusteredCounts[b] - clusteredCounts[a]);
    let topK = (colorLimit > 0 && finalAllowedColors.length > colorLimit)
      ? finalAllowedColors.slice(0, colorLimit)
      : null;

    // ---- 4. 像素映射到网格 ----
    const activeMap = [];
    const gridColors = [];

    for (let r = 0; r < rows; r++) {
      activeMap[r] = [];
      gridColors[r] = [];
      for (let c = 0; c < cols; c++) {
        activeMap[r][c] = !isExternalBackground[r][c];
        if (activeMap[r][c]) {
          let idx = (r * cols + c) * 4;
          let finalHex = colorClusterMap[rgbToHex(imgData[idx], imgData[idx + 1], imgData[idx + 2])];
          if (topK && !topK.includes(finalHex)) {
            let minDist = Infinity;
            let closestHex = topK[0] || "#FFFFFF";
            let [fR, fG, fB] = hexToRgb(finalHex);
            topK.forEach(tHex => {
              let [tR, tG, tB] = hexToRgb(tHex);
              let d = Math.sqrt(Math.pow(fR - tR, 2) + Math.pow(fG - tG, 2) + Math.pow(fB - tB, 2));
              if (d < minDist) { minDist = d; closestHex = tHex; }
            });
            finalHex = closestHex;
          }
          gridColors[r][c] = finalHex;
        } else {
          gridColors[r][c] = '#000000';
        }
      }
    }

    self.postMessage({ cols, rows, pSize: e.data.pSize, activeMap, gridColors });
  } catch (err) {
    self.postMessage({ error: err.message });
  }
};
