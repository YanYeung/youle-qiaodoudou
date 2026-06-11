import state from '../core/state.js';
import { getContrastTextColor } from '../core/utils.js';
import { setBrushColor, setEditMode } from '../editor/paint-tools.js';

/**
 * 渲染颜色统计列表
 * @param {string} userGridColor - 格栅颜色
 * @param {object} effectiveCounts - 有效颜色计数
 */
export function renderColorList(userGridColor, effectiveCounts) {
  const colorListDiv = document.getElementById('color-list');
  if (!colorListDiv) return;

  colorListDiv.innerHTML = '';

  state.globalSortedColors.forEach(([origHex, baseCount]) => {
    const currentDisplayHex = state.paletteOverrides[origHex] || origHex;
    const isChecked = state.checkedColors[origHex] !== false;
    const liveCount = effectiveCounts[currentDisplayHex] || 0;

    const item = document.createElement('div');
    item.className = 'color-rank';
    if (!isChecked) item.style.opacity = '0.35';

    item.innerHTML = `
      <input type="checkbox" class="color-checkbox" ${isChecked ? 'checked' : ''}>
      <div class="left-color-shell" style="background-color: ${userGridColor}; padding: 2px; border: 1px solid #cbd5e1;">
        <div class="color-swatch" style="background-color: ${currentDisplayHex};"></div>
      </div>
      <span class="color-value-control">
        <span class="color-hex-label" style="background-color:${currentDisplayHex}; color:${getContrastTextColor(currentDisplayHex)};">${currentDisplayHex}</span>
        <input type="color" value="${currentDisplayHex}">
      </span>
      ${currentDisplayHex !== origHex ? `<span style="color:#94a3b8; font-size:10px; margin-left:4px;">(原:${origHex})</span>` : ''}
      <span class="color-count">${liveCount} 个</span>
    `;

    // 复选框事件
    const cb = item.querySelector('.color-checkbox');
    cb.addEventListener('change', (e) => {
      state.checkedColors[origHex] = e.target.checked;
      // 触发重绘（由外部回调处理）
      item.dispatchEvent(new CustomEvent('color-toggle', { bubbles: true }));
    });

    // 颜色覆盖选择器
    const picker = item.querySelector('.color-value-control input[type="color"]');
    picker.addEventListener('input', (e) => {
      state.paletteOverrides[origHex] = e.target.value.toUpperCase();
      item.dispatchEvent(new CustomEvent('color-toggle', { bubbles: true }));
    });

    // 点击色块快速选色
    const shell = item.querySelector('.left-color-shell');
    shell.style.cursor = 'pointer';
    shell.addEventListener('click', (e) => {
      if (e.target === picker) return;
      setBrushColor(currentDisplayHex);
      setEditMode('brush');
    });

    colorListDiv.appendChild(item);
  });

  // 监听颜色切换事件触发重绘
  colorListDiv.addEventListener('color-toggle', () => {
    // 将由 main.js 中的 drawPreviewAndStats 处理
  });
}
