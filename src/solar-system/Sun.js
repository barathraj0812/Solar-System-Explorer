import { Group, Mesh, SphereGeometry, MeshBasicMaterial, Sprite, SpriteMaterial, AdditiveBlending, PointLight } from 'three';
import { createCanvasTexture, mulberry32, drawWrapped } from '../utils/procedural.js';

function createSurfaceTexture() {
  return createCanvasTexture(512, 256, (ctx, w, h) => {
    const rand = mulberry32(7);
    const base = ctx.createLinearGradient(0, 0, 0, h);
    base.addColorStop(0, '#ff9a2e'); base.addColorStop(0.5, '#ffcb52'); base.addColorStop(1, '#ff9a2e');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      const y = rand() * h, radius = 4 + rand() * 26;
      ctx.fillStyle = rand() > 0.5 ? `rgba(255,238,170,${0.05 + rand() * 0.1})` : `rgba(210,80,10,${0.05 + rand() * 0.1})`;
      drawWrapped(w, rand() * w, (x) => { ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill(); });
    }
  });
}

function createGlowTexture() {
  return createCanvasTexture(256, 256, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,225,160,1)'); g.addColorStop(0.15, 'rgba(255,172,72,.55)');
    g.addColorStop(0.4, 'rgba(255,120,40,.15)'); g.addColorStop(1, 'rgba(255,100,30,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

export class Sun {
  constructor({ radius = 3 } = {}) {
    this.radius = radius;
    this.group = new Group();

    this.body = new Mesh(new SphereGeometry(radius, 48, 32), new MeshBasicMaterial({ map: createSurfaceTexture() }));
    this.glow = new Sprite(new SpriteMaterial({ map: createGlowTexture(), blending: AdditiveBlending, transparent: true, depthWrite: false }));
    this.glow.scale.setScalar(radius * 7);
    // Decay 0 keeps the whole system evenly lit regardless of the compressed scale.
    this.light = new PointLight(0xfff0d6, 4, 0, 0);

    this.group.add(this.body, this.glow, this.light);
  }

  update(delta, elapsed) {
    this.body.rotation.y += delta * 0.05;
    this.glow.scale.setScalar(this.radius * 7 * (1 + Math.sin(elapsed * 0.8) * 0.03));
  }
}
