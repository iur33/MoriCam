// Keep model allocation and segmentation out of the normal camera path.
import { FilesetResolver, ImageSegmenter } from './vendor/vision_bundle.mjs';
import { background } from './standby.js';

function surface(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas.getContext('2d');
}

export async function createBackdrop(w, h) {
  const input = surface(256, 144);
  const matte = surface(256, 144);
  const alpha = matte.createImageData(256, 144);
  const layer = surface(w, h);
  const blue = layer.createLinearGradient(0, 0, w, h);
  blue.addColorStop(0, '#1f3552');
  blue.addColorStop(1, '#567695');
  const wasm = await FilesetResolver.forVisionTasks('/vendor/wasm');
  const model = await ImageSegmenter.createFromOptions(wasm, {
    baseOptions: { modelAssetPath: '/vendor/selfie.tflite', delegate: 'CPU' },
    runningMode: 'VIDEO',
    outputCategoryMask: false,
    outputConfidenceMasks: true,
  });
  return {
    close: () => model.close(),
    paint(frame, now, choice) {
      input.drawImage(frame, 0, 0, 256, 144);
      let valid = false;
      // The returned mask is only valid during this synchronous callback.
      model.segmentForVideo(input.canvas, now, ({ confidenceMasks }) => {
        const mask = confidenceMasks?.[0];
        if (mask?.width !== 256 || mask.height !== 144) return;
        const values = mask.getAsFloat32Array();
        let solid = 0;
        for (let i = 0; i < values.length; i++) {
          const v = values[i];
          if (v > 0.8) solid++;
          alpha.data[4 * i + 3] = (v - 0.55) * 850;
        }
        valid = solid > 0 && solid < values.length && values.length * 4 === alpha.data.length;
      });
      if (!valid) return null;
      matte.putImageData(alpha, 0, 0);
      layer.globalCompositeOperation = 'copy';
      layer.drawImage(matte.canvas, 0, 0, w, h);
      layer.globalCompositeOperation = 'source-in';
      layer.drawImage(frame, 0, 0);
      layer.globalCompositeOperation = 'destination-over';
      if (choice === 'mint') background(layer);
      else {
        layer.fillStyle = blue;
        layer.fillRect(0, 0, w, h);
      }
      layer.globalCompositeOperation = 'source-over';
      return layer.canvas;
    },
  };
}
