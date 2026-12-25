import { CanvasTexture, SRGBColorSpace } from 'three';

/** Small deterministic PRNG so procedural textures look identical on every load. */
export function mulberry32(seed) {
  return function next() {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createCanvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas is unavailable, so procedural textures cannot be generated.');
  draw(ctx, width, height);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** Draws a shape at x and also one canvas-width to each side so equirectangular seams wrap. */
export function drawWrapped(width, x, drawAt) {
  for (const dx of [-width, 0, width]) drawAt(x + dx);
}
