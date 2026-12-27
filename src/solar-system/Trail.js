import { BufferGeometry, BufferAttribute, Line, LineBasicMaterial, AdditiveBlending, Color } from 'three';

/** A fading ribbon of a body's recent positions. New samples are added only after it has moved `spacing`. */
export class Trail {
  constructor({ color, length = 150, spacing = 0.2 }) {
    this.length = length;
    this.spacingSquared = spacing * spacing;
    this.positions = new Float32Array(length * 3);
    const colors = new Float32Array(length * 3);
    const base = new Color(color);
    for (let i = 0; i < length; i++) {
      const fade = Math.pow(1 - i / (length - 1), 2) * 0.9;
      colors.set([base.r * fade, base.g * fade, base.b * fade], i * 3);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(this.positions, 3));
    geometry.setAttribute('color', new BufferAttribute(colors, 3));
    this.line = new Line(geometry, new LineBasicMaterial({ vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false }));
    this.line.frustumCulled = false;
    this.line.visible = false;
  }

  reset(position) {
    for (let i = 0; i < this.length; i++) this.positions.set([position.x, position.y, position.z], i * 3);
    this.line.geometry.attributes.position.needsUpdate = true;
  }

  push(position) {
    const p = this.positions;
    const dx = position.x - p[0], dy = position.y - p[1], dz = position.z - p[2];
    if (dx * dx + dy * dy + dz * dz < this.spacingSquared) return;
    p.copyWithin(3, 0, (this.length - 1) * 3);
    p[0] = position.x; p[1] = position.y; p[2] = position.z;
    this.line.geometry.attributes.position.needsUpdate = true;
  }
}
