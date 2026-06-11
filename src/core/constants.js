// 默认快捷色板（10 色）
export const DEFAULT_PALETTE_COLORS = [
  '#FF0000', '#FF7F00', '#FFFF00', '#00FF00', '#00FFFF',
  '#0000FF', '#8B00FF', '#FFC0CB', '#FFFFFF', '#000000'
];

// 网格参数默认值
export const DEFAULT_PIXEL_SIZE = 8;
export const DEFAULT_GRID_WIDTH = 1;
export const DEFAULT_STL_WIDTH = 120;
export const DEFAULT_STL_HEIGHT = 120;
export const DEFAULT_COLOR_LIMIT = 0;
export const DEFAULT_COLOR_TOLERANCE = 30;
export const DEFAULT_BG_TOLERANCE = 35;

// 边界限制
export const LIMITS = {
  PIXEL_SIZE_MIN: 2,
  PIXEL_SIZE_MAX: 50,
  GRID_WIDTH_MIN: 0.2,
  GRID_WIDTH_MAX: 10,
  STL_WIDTH_MIN: 10,
  STL_WIDTH_MAX: 1000,
  STL_HEIGHT_MIN: 10,
  STL_HEIGHT_MAX: 1000,
  COLOR_LIMIT_MIN: 0,
  COLOR_LIMIT_MAX: 256,
  COLOR_TOLERANCE_MIN: 0,
  COLOR_TOLERANCE_MAX: 150,
  BG_TOLERANCE_MIN: 5,
  BG_TOLERANCE_MAX: 150,
};

// 文件上传限制
export const FILE_LIMITS = {
  MAX_SIZE_MB: 50,
  MAX_SIZE_BYTES: 50 * 1024 * 1024,
  MAX_PIXEL_DIMENSION: 4096,
  ACCEPTED_TYPES: ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/bmp'],
};

// 撤销栈最大深度
export const MAX_UNDO_STEPS = 50;

// Canvas 渲染缩放因子
export const CANVAS_SCALE = 8;

// localStorage 键名
export const STORAGE_KEYS = {
  THEME: 'theme-mode',
  PALETTE: 'custom-shortcut-palette-v5',
};
