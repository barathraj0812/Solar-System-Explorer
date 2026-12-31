import { Scene, Color, AmbientLight } from 'three';
import { Renderer } from './Renderer.js';
import { CameraManager } from './CameraManager.js';

function disposeMaterial(material) {
  for (const value of Object.values(material)) if (value && value.isTexture) value.dispose();
  material.dispose();
}

export class SceneManager {
  constructor(container) {
    this.container = container;
    this.scene = new Scene();
    this.scene.background = new Color(0x02040c);
    this.scene.add(new AmbientLight(0x24305c, 1.1));

    this.renderer = new Renderer(container);
    this.cameraManager = new CameraManager(this.renderer.domElement);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.resize();
  }

  add(...objects) {
    this.scene.add(...objects);
  }

  resize() {
    const { clientWidth: width, clientHeight: height } = this.container;
    if (!width || !height) return;
    this.renderer.resize(width, height);
    this.cameraManager.resize(width, height);
  }

  setMaxPixelRatio(value) {
    this.renderer.setMaxPixelRatio(value);
  }

  render(delta = 0) {
    this.cameraManager.update(delta);
    this.renderer.render(this.scene, this.cameraManager.camera);
  }

  dispose() {
    this.resizeObserver.disconnect();
    this.scene.traverse((object) => {
      if (object.geometry) object.geometry.dispose();
      if (object.material) [].concat(object.material).forEach(disposeMaterial);
    });
    this.cameraManager.dispose();
    this.renderer.dispose();
  }
}
