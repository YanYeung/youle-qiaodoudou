/**
 * 项目存档读写模块
 * 支持 JSON 格式的完整项目状态导出和恢复
 */
import state from '../core/state.js';
import { canvasToDataUrl, loadCanvasFromDataUrl } from '../core/utils.js';
import { STORAGE_KEYS } from '../core/constants.js';

/**
 * 获取当前项目设置
 * @returns {object}
 */
export function getProjectSettings() {
  return {
    imageName: document.getElementById('image-name')?.value || '',
    stlWidth: document.getElementById('stl-width')?.value || '120',
    stlHeight: document.getElementById('stl-height')?.value || '120',
    pixelSize: document.getElementById('pixel-size')?.value || '8',
    gridWidth: document.getElementById('grid-width')?.value || '1',
    colorCountLimit: document.getElementById('color-count-limit')?.value || '0',
    colorTolerance: document.getElementById('color-tolerance')?.value || '30',
    keepBackground: document.getElementById('keep-background')?.value || 'false',
    bgTolerance: document.getElementById('bg-tolerance')?.value || '35',
    gridColor: document.getElementById('grid-color-picker')?.value || '#1E293B',
    brushColor: document.getElementById('brush-color-picker')?.value || '#FF0000',
    editMode: document.getElementById('edit-mode')?.value || 'brush',
    themeMode: document.getElementById('theme-mode')?.value || 'light',
  };
}

/**
 * 应用项目设置
 * @param {object} settings
 */
export function applyProjectSettings(settings) {
  if (!settings) return;
  const setVal = (id, val, fallback) => {
    const el = document.getElementById(id);
    if (el && val !== undefined) el.value = val;
    else if (el && fallback !== undefined) el.value = fallback;
  };
  setVal('image-name', settings.imageName, '');
  setVal('stl-width', settings.stlWidth, '120');
  setVal('stl-height', settings.stlHeight, '120');
  setVal('pixel-size', settings.pixelSize, '8');
  setVal('grid-width', settings.gridWidth, '1');
  setVal('color-count-limit', settings.colorCountLimit, '0');
  setVal('color-tolerance', settings.colorTolerance, '30');
  setVal('keep-background', settings.keepBackground, 'false');
  setVal('bg-tolerance', settings.bgTolerance, '35');
  setVal('grid-color-picker', settings.gridColor, '#1E293B');
  setVal('brush-color-picker', settings.brushColor, '#FF0000');
  setVal('edit-mode', settings.editMode, 'brush');
  setVal('theme-mode', settings.themeMode, 'light');

  // 色差显示同步
  const ctVal = document.getElementById('color-tolerance-val');
  if (ctVal) ctVal.innerText = settings.colorTolerance || '30';
  const btVal = document.getElementById('bg-tolerance-val');
  if (btVal) btVal.innerText = settings.bgTolerance || '35';

  // 背景模式联动
  const tw = document.getElementById('tolerance-wrapper');
  if (tw) tw.style.display = settings.keepBackground === 'true' ? 'none' : 'flex';
}

const SAVE_SCHEMA_VERSION = 1;

/**
 * 保存项目文件
 */
export function saveProjectFile() {
  try {
    const project = {
      version: SAVE_SCHEMA_VERSION,
      savedAt: new Date().toISOString(),
      settings: getProjectSettings(),
      rawImageSrc: state.rawImageSrc,
      rawLogoSrc: state.rawLogoSrc,
      croppedImage: canvasToDataUrl(state.croppedCanvasResult),
      logoDataUrl: state.logoDataUrl,
      logoAspectRatio: state.logoAspectRatio,
      paletteOverrides: state.paletteOverrides,
      checkedColors: state.checkedColors,
      lastProcessedData: state.lastProcessedData,
      currentPaletteColors: state.currentPaletteColors,
    };

    const blob = new Blob([JSON.stringify(project)], { type: 'application/json' });
    const link = document.createElement('a');
    const safeName = (project.settings.imageName || '敲豆豆项目').replace(/[\\/:*?"<>|]/g, '_');
    link.href = URL.createObjectURL(blob);
    link.download = `${safeName}_保存文件.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(link.href);
  } catch (err) {
    console.error('[ProjectIO] 保存失败:', err);
    alert('保存文件失败，请重试。');
  }
}

/**
 * 加载项目文件
 * @param {File} file
 * @param {Function} onLoadSuccess - 加载成功后的回调
 */
export async function loadProjectFile(file, onLoadSuccess) {
  if (!file) return;

  try {
    const text = await file.text();
    const project = JSON.parse(text);

    // Schema 校验
    if (!project || typeof project.version !== 'number') {
      throw new Error('无效的项目文件格式');
    }

    applyProjectSettings(project.settings);
    state.rawImageSrc = project.rawImageSrc || null;
    state.rawLogoSrc = project.rawLogoSrc || null;
    state.logoDataUrl = project.logoDataUrl || null;
    state.logoAspectRatio = project.logoAspectRatio || 1.0;
    state.paletteOverrides = project.paletteOverrides || {};
    state.checkedColors = project.checkedColors || {};
    state.lastProcessedData = project.lastProcessedData || null;
    state.croppedCanvasResult = await loadCanvasFromDataUrl(project.croppedImage);

    // 恢复色板
    if (project.currentPaletteColors) {
      state.currentPaletteColors = project.currentPaletteColors;
      localStorage.setItem(STORAGE_KEYS.PALETTE, JSON.stringify(state.currentPaletteColors));
    }

    // UI 恢复
    const cropPreviewImg = document.getElementById('crop-preview-img');
    if (state.croppedCanvasResult && cropPreviewImg) {
      cropPreviewImg.src = project.croppedImage;
    }

    // Logo UI
    const logoPreviewImg = document.getElementById('logo-preview-img');
    const relogoBtn = document.getElementById('relogo-btn');
    if (state.logoDataUrl) {
      if (logoPreviewImg) { logoPreviewImg.src = state.logoDataUrl; logoPreviewImg.style.display = 'block'; }
      if (relogoBtn) relogoBtn.style.display = 'inline-block';
    } else {
      if (logoPreviewImg) logoPreviewImg.style.display = 'none';
      if (relogoBtn) relogoBtn.style.display = 'none';
    }

    // 清理撤销栈
    state.undoStack = [];

    // 执行回调
    if (typeof onLoadSuccess === 'function') {
      onLoadSuccess();
    }
  } catch (err) {
    console.error('[ProjectIO] 加载失败:', err);
    alert('读取保存文件失败，请确认文件格式正确。');
  }
}
