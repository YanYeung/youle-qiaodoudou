import { STORAGE_KEYS } from '../core/constants.js';

/**
 * 初始化主题切换
 */
export function initTheme() {
  const themeMode = document.getElementById('theme-mode');
  if (!themeMode) return;

  const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME) || 'light';
  themeMode.value = savedTheme;
  applyTheme(savedTheme);

  themeMode.addEventListener('change', (e) => {
    const mode = e.target.value;
    localStorage.setItem(STORAGE_KEYS.THEME, mode);
    applyTheme(mode);
  });
}

/**
 * 应用主题
 * @param {string} mode - 'light' | 'dark'
 */
export function applyTheme(mode) {
  document.body.classList.toggle('dark-mode', mode === 'dark');

  // 暗色模式下修正右侧面板文字颜色
  if (mode === 'dark') {
    requestAnimationFrame(() => {
      document.querySelectorAll('#right-panel label, #right-panel span, #right-panel div').forEach(el => {
        if (el.id !== 'grid-color-text') {
          el.style.color = '#FFFFFF';
        }
      });
    });
  } else {
    document.querySelectorAll('#right-panel label, #right-panel span, #right-panel div').forEach(el => {
      if (el.id !== 'grid-color-text') {
        el.style.color = '#000000';
      }
    });
  }
}
