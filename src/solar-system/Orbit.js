import { BufferGeometry, BufferAttribute, LineLoop, LineBasicMaterial, Vector3 } from 'three';

export class Orbit {
  /** `shape(angle, target)` replaces the default circle, e.g. with a real eccentric planet orbit. */
  constructor({ radius = 1, segments = 256, color = 0x6f95e6, opacity = 0.35, shape = null }) {
    this.radius = radius;
    this.shape = shape;
    const positions = new Float32Array(segments * 3);
    const point = new Vector3();
    for (let i = 0; i < segments; i++) {
      this.pointAt((i / segments) * Math.PI * 2, point);
      positions.set([point.x, point.y, point.z], i * 3);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(positions, 3));
    this.line = new LineLoop(geometry, new LineBasicMaterial({ color, transparent: true, opacity }));
  }

  pointAt(angle, target = new Vector3()) {
    if (this.shape) return this.shape(angle, target);
    return target.set(Math.cos(angle) * this.radius, 0, -Math.sin(angle) * this.radius);
  }
}
