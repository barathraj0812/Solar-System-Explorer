import { WebGLRenderer } from 'three';

export const MAX_PIXEL_RATIO = 2;

export function isWebGLAvailable() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')));
  } catch {
    return false;
  }
}

export class Renderer {
  constructor(container) {
    if (!isWebGLAvailable()) throw new Error('WebGL is not available in this browser.');
    this.instance = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.domElement = this.instance.domElement;
    this.domElement.classList.add('viewport');
    this.domElement.addEventListener('webglcontextlost', (event) => event.preventDefault());
    container.appendChild(this.domElement);
  }

  resize(width, height) {
    this.instance.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
    this.instance.setSize(width, height, false);
  }

  render(scene, camera) {
    this.instance.render(scene, camera);
  }

  dispose() {
    this.instance.dispose();
    this.domElement.remove();
  }
}
