import state from '../core/state.js';
import { MAX_UNDO_STEPS } from '../core/constants.js';

/**
 * 保存当前状态到撤销栈
 */
export function saveUndoState() {
  if (!state.lastProcessedData) return;
  const snap = {
    activeMap: state.lastProcessedData.activeMap.map(row => [...row]),
    gridColors: state.lastProcessedData.gridColors.map(row => [...row])
  };
  state.undoStack.push(snap);
  if (state.undoStack.length > MAX_UNDO_STEPS) {
    state.undoStack.shift();
  }
}

/**
 * 执行撤销操作
 * @param {Function} redrawCallback - 撤销后重绘的回调
 */
export function executeUndo(redrawCallback) {
  if (state.undoStack.length === 0 || !state.lastProcessedData) return false;
  const prevState = state.undoStack.pop();
  state.lastProcessedData.activeMap = prevState.activeMap;
  state.lastProcessedData.gridColors = prevState.gridColors;
  if (typeof redrawCallback === 'function') {
    redrawCallback();
  }
  return state.undoStack.length > 0;
}

/**
 * 清空撤销栈
 */
export function clearUndoStack() {
  state.undoStack = [];
}
