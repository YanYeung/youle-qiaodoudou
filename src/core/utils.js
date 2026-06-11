/**
 * RGB 数组转十六进制颜色字符串
 * @param {number} r - 红色通道 0-255
 * @param {number} g - 绿色通道 0-255
 * @param {number} b - 蓝色通道 0-255
 * @returns {string} 十六进制颜色，如 "#FF0000"
 */
export function rgbToHex(r, g, b) {
  return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase();
}

/**
 * 十六进制颜色字符串转 RGB 数组
 * @param {string} hex - 十六进制颜色，如 "#FF0000"
 * @returns {number[]} [r, g, b]
 */
export function hexToRgb(hex) {
  let num = parseInt(hex.slice(1), 16);
  return [num >> 16, (num >> 8) & 255, num & 255];
}

/**
 * 根据背景色计算最佳对比文字颜色（黑 or 白）
 * @param {string} hex - 十六进制背景色
 * @returns {string} "#000000" 或 "#FFFFFF"
 */
export function getContrastTextColor(hex) {
  const [r, g, b] = hexToRgb(hex);
  const brightness = (r * 299 + g * 587 + b * 114) / 1000;
  return brightness > 128 ? "#000000" : "#FFFFFF";
}

/**
 * Canvas 转 Data URL
 * @param {HTMLCanvasElement|null} canvas
 * @returns {string|null}
 */
export function canvasToDataUrl(canvas) {
  return canvas ? canvas.toDataURL('image/png') : null;
}

/**
 * 从 Data URL 加载 Canvas
 * @param {string|null} dataUrl
 * @returns {Promise<HTMLCanvasElement|null>}
 */
export function loadCanvasFromDataUrl(dataUrl) {
  return new Promise((resolve, reject) => {
    if (!dataUrl) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      canvas.getContext('2d').drawImage(img, 0, 0);
      resolve(canvas);
    };
    img.onerror = reject;
    img.src = dataUrl;
  });
}

/**
 * 防抖函数
 * @param {Function} fn - 目标函数
 * @param {number} delay - 延迟时间（毫秒）
 * @returns {Function}
 */
export function debounce(fn, delay = 250) {
  let timer = null;
  return function (...args) {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}

/**
 * 安全读取 localStorage
 * @param {string} key
 * @param {*} fallback - 默认值
 * @returns {*}
 */
export function safeGetStorage(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null || raw === undefined) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

/**
 * 安全写入 localStorage
 * @param {string} key
 * @param {*} value
 */
export function safeSetStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    console.error(`[Storage] 无法写入 ${key}`);
  }
}

/**
 * 校验文件上传合法性
 * @param {File} file
 * @param {object} limits - FILE_LIMITS 常量
 * @returns {{ valid: boolean, error?: string }}
 */
export function validateFileUpload(file, limits) {
  if (!file) return { valid: false, error: '未选择文件' };
  if (!limits.ACCEPTED_TYPES.includes(file.type)) {
    return { valid: false, error: `不支持的文件类型: ${file.type}，请上传 JPG/PNG/GIF/WebP 格式` };
  }
  if (file.size > limits.MAX_SIZE_BYTES) {
    return { valid: false, error: `文件过大（${(file.size / 1024 / 1024).toFixed(1)}MB），最大支持 ${limits.MAX_SIZE_MB}MB` };
  }
  return { valid: true };
}

/**
 * 校验数值输入合法性
 * @param {number} value
 * @param {number} min
 * @param {number} max
 * @returns {number} 合法的值
 */
export function clampValue(value, min, max) {
  return Math.max(min, Math.min(max, Number(value) || min));
}
