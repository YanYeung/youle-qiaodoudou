import state from '../core/state.js';
import { computeEffectiveGrid } from '../renderer/canvas-renderer.js';

/**
 * 导出 A4 PDF 物料清单
 * jsPDF 通过动态 import 按需加载
 */
export async function exportToA4PDF() {
  if (!state.lastProcessedData) return;

  // 动态加载 jsPDF（仅首次导出时加载）
  const { jsPDF: JsPDF } = await import('jspdf');

  const { cols, rows, pSize } = state.lastProcessedData;
  const gridW = parseFloat(document.getElementById('grid-width')?.value) || 1.0;
  const S = pSize + gridW;

  const pdfCanvas = document.createElement('canvas');
  pdfCanvas.width = 1240;
  pdfCanvas.height = 1754;
  const ctx = pdfCanvas.getContext('2d');

  // 白色背景
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, pdfCanvas.width, pdfCanvas.height);

  // 顶部色条
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(80, 70, 1080, 8);

  const projName = (document.getElementById('image-name')?.value || '物料规格统计单').trim();

  // 项目标题
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 38px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Microsoft YaHei", sans-serif';
  ctx.fillText(projName, 80, 135);

  // Logo
  if (state.logoDataUrl) {
    await new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const maxW = 240;
        const maxH = 80;
        let w = maxW;
        let h = w / state.logoAspectRatio;
        if (h > maxH) { h = maxH; w = h * state.logoAspectRatio; }
        ctx.drawImage(img, 1160 - w, 85, w, h);
        resolve();
      };
      img.src = state.logoDataUrl;
    });
  }

  // 分隔线
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(80, 190); ctx.lineTo(1160, 190); ctx.stroke();

  // 统计信息
  let totalCells = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (state.lastProcessedData.activeMap[r][c]) totalCells++;
    }
  }
  const outerWidth = cols * S + gridW;
  const outerHeight = rows * S + gridW;

  ctx.fillStyle = '#1e293b';
  ctx.font = '24px -apple-system, BlinkMacSystemFont, "Microsoft YaHei", sans-serif';
  ctx.fillText(`网格分辨率：${cols} 列 × ${rows} 行`, 80, 240);
  ctx.fillText(`外廓总尺寸：${outerWidth.toFixed(1)} mm × ${outerHeight.toFixed(1)} mm`, 80, 280);
  ctx.fillText(`单格内径尺寸：${pSize.toFixed(1)} mm (格栅壁厚 ${gridW.toFixed(1)}mm)`, 630, 240);
  ctx.fillText(`有效工作格子：${totalCells} 个`, 630, 280);

  ctx.beginPath(); ctx.moveTo(80, 320); ctx.lineTo(1160, 320); ctx.stroke();

  // 预览图
  const pCanvas = document.getElementById('preview-canvas');
  if (pCanvas) {
    await new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const maxW = 1080;
        const maxH = 850;
        let w = maxW;
        let h = (img.height / img.width) * w;
        if (h > maxH) { h = maxH; w = (img.width / img.height) * h; }
        const x = 80 + (maxW - w) / 2;
        const y = 350 + (maxH - h) / 2;

        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2;
        ctx.strokeRect(x - 2, y - 2, w + 4, h + 4);
        ctx.drawImage(img, x, y, w, h);
        resolve();
      };
      img.src = pCanvas.toDataURL('image/png');
    });
  }

  // 物料清单标题
  ctx.fillStyle = '#0284c7';
  ctx.font = 'bold 28px -apple-system, BlinkMacSystemFont, "Microsoft YaHei", sans-serif';
  ctx.fillText('物料分配清单 (实际启用色彩统计)', 80, 1260);

  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(80, 1285); ctx.lineTo(1160, 1285); ctx.stroke();

  // 颜色清单
  const { effectiveCounts } = computeEffectiveGrid();
  let pdfSortedColors = Object.entries(effectiveCounts).sort((a, b) => b[1] - a[1]);

  const startX = 80;
  const startY = 1320;
  const colW = 270;
  const rowH = 50;
  const colsCount = 4;

  pdfSortedColors.forEach(([finalHex, count], index) => {
    if (count <= 0) return;
    let cIdx = index % colsCount;
    let rIdx = Math.floor(index / colsCount);
    let x = startX + cIdx * colW;
    let y = startY + rIdx * rowH;

    if (y < 1680) {
      const gridColor = document.getElementById('grid-color-picker')?.value || '#1e293b';
      ctx.fillStyle = gridColor;
      ctx.fillRect(x, y, 32, 32);
      ctx.fillStyle = finalHex;
      ctx.fillRect(x + 2, y + 2, 28, 28);

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 20px monospace';
      ctx.fillText(finalHex, x + 42, y + 23);
      ctx.fillStyle = '#475569';
      ctx.font = '20px -apple-system, "Microsoft YaHei", sans-serif';
      ctx.fillText(`: ${count}个`, x + 135, y + 23);
    }
  });

  // 底部
  ctx.fillStyle = '#94a3b8';
  ctx.font = '18px -apple-system, "Microsoft YaHei", sans-serif';
  ctx.fillText('生产导出时间：' + new Date().toLocaleString(), 80, 1715);

  // 生成 PDF
  const doc = new JsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageData = pdfCanvas.toDataURL('image/png');
  doc.addImage(pageData, 'PNG', 0, 0, 210, 297, undefined, 'FAST');
  doc.save(`${projName}_物料图纸_${cols}x${rows}.pdf`);
}
