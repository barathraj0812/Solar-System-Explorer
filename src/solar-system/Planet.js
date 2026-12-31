import { applyRealTexture } from './textures.js';
import { Group, Mesh, SphereGeometry, RingGeometry, MeshStandardMaterial, DoubleSide, MathUtils } from 'three';
import { createCanvasTexture, mulberry32, drawWrapped } from '../utils/procedural.js';

function hashSeed(text) {
  let hash = 17;
  for (const char of text) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return hash;
}

export function createSurfaceTexture({ key, type, palette, polarCaps, spot }) {
  return createCanvasTexture(512, 256, (ctx, w, h) => {
    const rand = mulberry32(hashSeed(key));
    if (type === 'gas') {
      const bands = ctx.createLinearGradient(0, 0, 0, h);
      const stops = 16;
      for (let i = 0; i <= stops; i++) bands.addColorStop(i / stops, palette[Math.floor(rand() * palette.length)]);
      ctx.fillStyle = bands;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 180; i++) {
        ctx.fillStyle = rand() > 0.5 ? `rgba(255,255,255,${rand() * 0.05})` : `rgba(0,0,0,${rand() * 0.05})`;
        const y = rand() * h, length = 30 + rand() * 90;
        drawWrapped(w, rand() * w, (x) => { ctx.beginPath(); ctx.ellipse(x, y, length, 1 + rand() * 3, 0, 0, Math.PI * 2); ctx.fill(); });
      }
      if (spot) {
        ctx.fillStyle = 'rgba(176,70,46,.75)';
        ctx.beginPath(); ctx.ellipse(w * 0.62, h * 0.62, 26, 14, 0, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      ctx.fillStyle = palette[0];
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 700; i++) {
        const y = rand() * h, radius = 2 + rand() * 14;
        ctx.fillStyle = rand() > 0.5 ? palette[1] : palette[2];
        ctx.globalAlpha = 0.12 + rand() * 0.2;
        drawWrapped(w, rand() * w, (x) => { ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill(); });
      }
      ctx.globalAlpha = 1;
      if (polarCaps) {
        ctx.fillStyle = 'rgba(245,248,255,.85)';
        ctx.fillRect(0, 0, w, h * 0.05);
        ctx.fillRect(0, h * 0.95, w, h * 0.05);
      }
    }
  });
}

/** Concentric bands on a square canvas. RingGeometry maps its UVs to the same square. */
function createRingTexture(innerRatio) {
  return createCanvasTexture(512, 512, (ctx, w, h) => {
    const rand = mulberry32(99);
    ctx.translate(w / 2, h / 2);
    const outer = w / 2;
    for (let r = outer * innerRatio; r < outer; r += 2) {
      const gap = r > outer * 0.62 && r < outer * 0.68;
      ctx.strokeStyle = `rgba(222,205,165,${gap ? 0.03 : 0.25 + rand() * 0.5})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    }
  });
}

export class Planet {
  constructor(data) {
    this.group = new Group();
    this.tilt = new Group();
    this.tilt.rotation.z = MathUtils.degToRad(data.tilt);
    this.spin = data.spin;

    this.body = new Mesh(new SphereGeometry(data.radius, 40, 28), new MeshStandardMaterial({ map: createSurfaceTexture(data), roughness: 0.9, metalness: 0 }));
    this.tilt.add(this.body);
    this.texturesReady = applyRealTexture(this.body.material, data.key);

    // Venus is wrapped in cloud, so the NASA radar map of its surface sits under a hazy veil.
    if (data.veil) {
      this.veil = new Mesh(new SphereGeometry(data.radius * 1.012, 40, 28), new MeshStandardMaterial({ color: data.veil.color, transparent: true, opacity: data.veil.opacity, roughness: 1, depthWrite: false }));
      this.tilt.add(this.veil);
    }

    if (data.rings) {
      const outer = data.radius * data.rings.outer;
      const ring = new Mesh(
        new RingGeometry(data.radius * data.rings.inner, outer, 96),
        new MeshStandardMaterial({ map: createRingTexture(data.rings.inner / data.rings.outer), side: DoubleSide, transparent: true, depthWrite: false, roughness: 1 }),
      );
      ring.rotation.x = -Math.PI / 2;
      this.tilt.add(ring);
    }
    this.group.add(this.tilt);
  }

  update(delta) {
    this.body.rotation.y += delta * this.spin;
    if (this.veil) this.veil.rotation.y += delta * this.spin * 6; // Venus's upper clouds circle the planet in about four days
  }
}
