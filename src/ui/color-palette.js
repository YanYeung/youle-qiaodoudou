import state from '../core/state.js';
import { DEFAULT_PALETTE_COLORS, STORAGE_KEYS } from '../core/constants.js';
import { safeGetStorage, safeSetStorage } from '../core/utils.js';

/**
 * 初始化色板数据
 */
export function initPalette() {
  state.currentPaletteColors = safeGetStorage(STORAGE_KEYS.PALETTE) || [...DEFAULT_PALETTE_COLORS];
  renderShortcutPaletteUI();
}

/**
 * 渲染快捷色板 UI
 */
export function renderShortcutPaletteUI() {
  const container = document.getElementById('shortcut-palette');
  if (!container) return;

  container.innerHTML = '';

  state.currentPaletteColors.forEach((color, idx) => {
    const swatch = document.createElement('div');
    swatch.className = 'palette-swatch';
    swatch.style.backgroundColor = color;
    swatch.title = state.isPaletteEditMode
      ? `点击重设此格子颜色 (当前: ${color})`
      : `点击激活颜色: ${color}`;

    if (state.isPaletteEditMode) {
      swatch.style.outline = '2px dashed #ef4444';
      swatch.style.outlineOffset = '1px';

      // 删除按钮
      const delBtn = document.createElement('span');
      delBtn.innerText = '×';
      delBtn.style = 'position:absolute; top:-6px; right:-6px; width:14px; height:14px; background:#ef4444; color:#fff; border-radius:50%; text-align:center; font-size:11px; line-height:12px; font-weight:bold; cursor:pointer; z-index:10; box-shadow: 0 1px 3px rgba(0,0,0,0.3); border: 1px solid #fff;';
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        state.currentPaletteColors.splice(idx, 1);
        safeSetStorage(STORAGE_KEYS.PALETTE, state.currentPaletteColors);
        renderShortcutPaletteUI();
      });
      swatch.appendChild(delBtn);
    }

    // 隐藏选色器
    const hiddenPicker = document.createElement('input');
    hiddenPicker.type = 'color';
    hiddenPicker.value = color;
    hiddenPicker.style.cssText = 'position:absolute; opacity:0; inset:0; width:100%; height:100%; cursor:pointer;';
    hiddenPicker.style.pointerEvents = state.isPaletteEditMode ? 'auto' : 'none';

    hiddenPicker.addEventListener('input', (e) => {
      const newColor = e.target.value.toUpperCase();
      swatch.style.backgroundColor = newColor;
      state.currentPaletteColors[idx] = newColor;
      safeSetStorage(STORAGE_KEYS.PALETTE, state.currentPaletteColors);

      const brushPicker = document.getElementById('brush-color-picker');
      const editMode = document.getElementById('edit-mode');
      if (brushPicker) brushPicker.value = newColor;
      if (editMode) editMode.value = 'brush';
    });

    swatch.addEventListener('click', () => {
      if (!state.isPaletteEditMode) {
        const brushPicker = document.getElementById('brush-color-picker');
        const editMode = document.getElementById('edit-mode');
        if (brushPicker) brushPicker.value = color;
        if (editMode) editMode.value = 'brush';
      }
    });

    swatch.appendChild(hiddenPicker);
    container.appendChild(swatch);
  });
}

/**
 * 绑定色板事件
 */
export function bindPaletteEvents() {
  const addBtn = document.getElementById('add-palette-color');
  const toggleBtn = document.getElementById('toggle-palette-edit');
  const paletteNewPicker = document.getElementById('palette-new-color-picker');
  const editTip = document.getElementById('palette-edit-tip');
  const normalTip = document.getElementById('palette-normal-tip');

  if (addBtn) {
    addBtn.addEventListener('click', () => {
      const activeColor = paletteNewPicker ? paletteNewPicker.value.toUpperCase() : '#38BDF8';
      state.currentPaletteColors.push(activeColor);
      safeSetStorage(STORAGE_KEYS.PALETTE, state.currentPaletteColors);
      renderShortcutPaletteUI();
    });
  }

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      state.isPaletteEditMode = !state.isPaletteEditMode;
      if (state.isPaletteEditMode) {
        toggleBtn.innerText = '✔️ 完成';
        toggleBtn.style.backgroundColor = '#10b981';
        if (editTip) editTip.style.display = 'block';
        if (normalTip) normalTip.style.display = 'none';
      } else {
        toggleBtn.innerText = '⚙️ 修改';
        toggleBtn.style.backgroundColor = '#64748b';
        if (editTip) editTip.style.display = 'none';
        if (normalTip) normalTip.style.display = 'block';
      }
      renderShortcutPaletteUI();
    });
  }
}
