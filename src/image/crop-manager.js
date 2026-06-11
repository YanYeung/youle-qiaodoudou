import state from '../core/state.js';
import Cropper from 'cropperjs';

/**
 * 打开裁剪模态框
 * @param {string} src - 图片 Data URL
 */
export function openCropModal(src) {
  const cropModal = document.getElementById('crop-modal');
  if (!cropModal) return;

  cropModal.style.display = 'flex';

  if (state.cropper) {
    state.cropper.destroy();
    state.cropper = null;
  }

  const wrapper = document.getElementById('crop-wrapper-node');
  if (!wrapper) return;
  wrapper.innerHTML = '';

  const newImg = document.createElement('img');
  wrapper.appendChild(newImg);

  newImg.onload = function () {
    state.cropper = new Cropper(newImg, {
      viewMode: 1,
      movable: true,
      zoomable: true,
      rotatable: false,
      scalable: false
    });
  };
  newImg.src = src;
}

/**
 * 初始化裁剪事件
 */
export function initCropEvents() {
  const cropCancelBtn = document.getElementById('crop-cancel-btn');
  const cropConfirmBtn = document.getElementById('crop-confirm-btn');
  const cropModal = document.getElementById('crop-modal');
  const imageLoader = document.getElementById('image-loader');
  const logoLoader = document.getElementById('logo-loader');

  // 取消裁剪
  if (cropCancelBtn) {
    cropCancelBtn.onclick = function () {
      if (cropModal) cropModal.style.display = 'none';
      if (state.cropTarget === 'main' && imageLoader) imageLoader.value = '';
      else if (state.cropTarget === 'logo' && logoLoader) logoLoader.value = '';
    };
  }

  // 确认裁剪
  if (cropConfirmBtn) {
    cropConfirmBtn.onclick = function () {
      try {
        if (!state.cropper) return;
        const canvas = state.cropper.getCroppedCanvas({
          imageSmoothingEnabled: true,
          imageSmoothingQuality: 'high'
        });
        if (!canvas) return;

        if (state.cropTarget === 'main') {
          state.croppedCanvasResult = canvas;
          const cropPreviewImg = document.getElementById('crop-preview-img');
          if (cropPreviewImg) cropPreviewImg.src = canvas.toDataURL();

          const generateBtn = document.getElementById('generate-btn');
          const recropBtn = document.getElementById('recrop-btn');
          if (generateBtn) generateBtn.disabled = false;
          if (recropBtn) recropBtn.disabled = false;
          state.checkedColors = {};
        } else if (state.cropTarget === 'logo') {
          state.logoDataUrl = canvas.toDataURL('image/png');
          state.logoAspectRatio = canvas.width / canvas.height;

          const logoPreviewImg = document.getElementById('logo-preview-img');
          const relogoBtn = document.getElementById('relogo-btn');
          if (logoPreviewImg) {
            logoPreviewImg.src = state.logoDataUrl;
            logoPreviewImg.style.display = 'block';
          }
          if (relogoBtn) relogoBtn.style.display = 'inline-block';
        }

        if (cropModal) cropModal.style.display = 'none';
      } catch (err) {
        console.error('[Crop] 裁剪确认失败:', err);
      }
    };
  }
}
