/**
 * 有乐敲豆豆生成器 - 主入口
 * 负责模块初始化和全局事件绑定
 */
import './styles/main.css';
import './styles/dark-mode.css';

import state from './core/state.js';
import { updateGridColorText, drawPreviewAndStats } from './renderer/canvas-renderer.js';
import { initCropEvents } from './image/crop-manager.js';
import { executeUndo } from './editor/undo-manager.js';
import { getBrushColor, setEditMode } from './editor/paint-tools.js';
import { fastExportGridSTL } from './export/stl-exporter.js';
import { exportToA4PDF } from './export/pdf-exporter.js';
import { saveProjectFile, loadProjectFile } from './io/project-io.js';
import { initPalette, renderShortcutPaletteUI } from './ui/color-palette.js';
import { renderColorList } from './ui/color-list.js';
import { initTheme } from './ui/theme.js';
import { initControls, initCanvasPaintEvents, render2DPreview } from './ui/controls.js';

// ---- 初始化 ----
function initApp() {
  // 1. 主题
  initTheme();

  // 2. 裁切事件
  initCropEvents();

  // 3. 控件事件（图片上传、滑块防抖、键盘快捷键等）
  initControls();

  // 4. 色板库
  initPalette();

  // 5. Canvas 绘制事件
  const pCanvas = document.getElementById('preview-canvas');
  if (pCanvas) {
    initCanvasPaintEvents(pCanvas);
  }

  // 6. 格栅颜色文字初始化
  updateGridColorText('#1E293B');

  // 7. 导出按钮
  const exportBtn = document.getElementById('export-btn');
  exportBtn?.addEventListener('click', fastExportGridSTL);

  const exportPdfBtn = document.getElementById('export-pdf-btn');
  exportPdfBtn?.addEventListener('click', exportToA4PDF);

  // 8. 项目存档
  const saveBtn = document.getElementById('save-project-btn');
  saveBtn?.addEventListener('click', saveProjectFile);

  const loadBtn = document.getElementById('load-project-btn');
  const loadInput = document.getElementById('load-project-input');
  loadBtn?.addEventListener('click', () => loadInput?.click());
  loadInput?.addEventListener('change', (e) => {
    if (e.target.files.length) {
      loadProjectFile(e.target.files[0], () => {
        // 加载成功后的回调
        const pCanvasEl = document.getElementById('preview-canvas');
        const placeholder = document.getElementById('placeholder-text');
        const generateBtn = document.getElementById('generate-btn');
        const recropBtn = document.getElementById('recrop-btn');

        if (state.croppedCanvasResult) {
          if (generateBtn) generateBtn.disabled = false;
          if (recropBtn && state.rawImageSrc) recropBtn.disabled = false;
          if (placeholder) placeholder.style.display = 'none';
          if (pCanvasEl) pCanvasEl.style.display = 'block';
        }
        if (state.lastProcessedData) {
          if (placeholder) placeholder.style.display = 'none';
          if (pCanvasEl) pCanvasEl.style.display = 'block';
        }

        // 恢复色板 UI
        renderShortcutPaletteUI();

        // 重绘预览
        if (state.lastProcessedData) {
          const gridW = parseFloat(document.getElementById('grid-width')?.value) || 1.0;
          const gridColor = document.getElementById('grid-color-picker')?.value.toUpperCase() || '#1E293B';
          const result = drawPreviewAndStats(pCanvasEl, gridW, gridColor);
          if (result) {
            renderColorList(gridColor, result.effectiveCounts);
          }
          const undoBtn = document.getElementById('undo-btn');
          if (undoBtn) undoBtn.disabled = true;
        } else if (state.croppedCanvasResult) {
          render2DPreview();
        }

        // 清空 file input
        e.target.value = '';
      });
    }
  });

  // 9. 撤销按钮
  const undoBtn = document.getElementById('undo-btn');
  undoBtn?.addEventListener('click', () => {
    const success = executeUndo(() => {
      const gridW = parseFloat(document.getElementById('grid-width')?.value) || 1.0;
      const gridColor = document.getElementById('grid-color-picker')?.value.toUpperCase() || '#1E293B';
      const result = drawPreviewAndStats(pCanvas, gridW, gridColor);
      if (result) {
        renderColorList(gridColor, result.effectiveCounts);
      }
    });
    if (!success && undoBtn) undoBtn.disabled = true;
  });

  // 10. 键盘 Ctrl+Z 撤销
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      undoBtn?.click();
    }
  });

  // 11. 颜色列表的切换监听（代理事件）
  const colorListDiv = document.getElementById('color-list');
  colorListDiv?.addEventListener('color-toggle', () => {
    const gridW = parseFloat(document.getElementById('grid-width')?.value) || 1.0;
    const gridColor = document.getElementById('grid-color-picker')?.value.toUpperCase() || '#1E293B';
    const result = drawPreviewAndStats(pCanvas, gridW, gridColor);
    if (result) {
      renderColorList(gridColor, result.effectiveCounts);
    }
  });
}

// 启动应用
document.addEventListener('DOMContentLoaded', initApp);
