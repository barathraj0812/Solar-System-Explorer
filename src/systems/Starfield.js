import { BufferGeometry, BufferAttribute, Points, PointsMaterial, Color } from 'three';
import { mulberry32 } from '../utils/procedural.js';

export class Starfield {
  constructor({ count = 2500, radius = 600 } = {}) {
    const rand = mulberry32(2024);
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const tint = new Color();

    for (let i = 0; i < count; i++) {
      // Uniform direction on a sphere.
      const theta = rand() * Math.PI * 2;
      const z = rand() * 2 - 1;
      const ring = Math.sqrt(1 - z * z);
      const distance = radius * (0.85 + rand() * 0.3);
      positions.set([ring * Math.cos(theta) * distance, z * distance, ring * Math.sin(theta) * distance], i * 3);

      // Cool blue-white to warm white, with varied brightness.
      tint.setHSL(0.58 + (rand() - 0.5) * 0.14, 0.35 * rand(), 0.55 + rand() * 0.4);
      colors.set([tint.r, tint.g, tint.b], i * 3);
    }

    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(positions, 3));
    geometry.setAttribute('color', new BufferAttribute(colors, 3));
    const material = new PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false });

    this.points = new Points(geometry, material);
    this.points.frustumCulled = false;
    this.total = count;
  }

  setFraction(fraction) {
    this.points.geometry.setDrawRange(0, Math.round(this.total * fraction));
  }
}
