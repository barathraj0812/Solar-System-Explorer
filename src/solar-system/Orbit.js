import { BufferGeometry, BufferAttribute, LineLoop, LineBasicMaterial, Vector3 } from 'three';

export class Orbit {
  constructor({ radius, segments = 256, color = 0x6f95e6, opacity = 0.35 }) {
    this.radius = radius;
    const positions = new Float32Array(segments * 3);
    for (let i = 0; i < segments; i++) {
      const angle = (i / segments) * Math.PI * 2;
      positions.set([Math.cos(angle) * radius, 0, Math.sin(angle) * radius], i * 3);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(positions, 3));
    this.line = new LineLoop(geometry, new LineBasicMaterial({ color, transparent: true, opacity }));
  }

  pointAt(angle, target = new Vector3()) {
    return target.set(Math.cos(angle) * this.radius, 0, Math.sin(angle) * this.radius);
  }
}
