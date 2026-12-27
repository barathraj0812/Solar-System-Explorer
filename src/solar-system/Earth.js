import { TextureLoader, SRGBColorSpace, Group, Mesh, SphereGeometry, MeshStandardMaterial, MeshBasicMaterial, BackSide, AdditiveBlending, MathUtils } from 'three';
import earthMapLarge from '../assets/earth_4k.jpg';
import earthMapSmall from '../assets/earth_2k.jpg';
import { createCanvasTexture, mulberry32, drawWrapped } from '../utils/procedural.js';

function drawBlob(ctx, width, cx, cy, radius, rand, fill) {
  const points = 16;
  const shape = Array.from({ length: points }, () => 0.55 + rand() * 0.7);
  ctx.fillStyle = fill;
  drawWrapped(width, cx, (x) => {
    ctx.beginPath();
    shape.forEach((r, i) => {
      const angle = (i / points) * Math.PI * 2;
      const px = x + Math.cos(angle) * radius * r * 1.3, py = cy + Math.sin(angle) * radius * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fill();
  });
}

function createSurfaceTexture() {
  return createCanvasTexture(1024, 512, (ctx, w, h) => {
    const rand = mulberry32(11);
    const ocean = ctx.createLinearGradient(0, 0, 0, h);
    ocean.addColorStop(0, '#0b2a6b'); ocean.addColorStop(0.5, '#1859bd'); ocean.addColorStop(1, '#0b2a6b');
    ctx.fillStyle = ocean;
    ctx.fillRect(0, 0, w, h);
    const continents = [[.2, .35, .1], [.28, .64, .07], [.5, .3, .08], [.55, .56, .09], [.7, .3, .12], [.82, .68, .06], [.12, .55, .05]];
    for (const [cx, cy, r] of continents) {
      drawBlob(ctx, w, cx * w, cy * h, r * w, rand, '#3a8a55');
      drawBlob(ctx, w, cx * w, cy * h, r * w * 0.45, rand, '#b6a76a');
    }
    ctx.fillStyle = 'rgba(245,250,255,.9)';
    ctx.fillRect(0, 0, w, h * 0.06);
    ctx.fillRect(0, h * 0.94, w, h * 0.06);
  });
}

function createCloudTexture() {
  return createCanvasTexture(1024, 512, (ctx, w, h) => {
    const rand = mulberry32(23);
    for (let i = 0; i < 260; i++) {
      const y = rand() * h, radius = 6 + rand() * 24;
      ctx.fillStyle = `rgba(255,255,255,${0.1 + rand() * 0.2})`;
      drawWrapped(w, rand() * w, (x) => { ctx.beginPath(); ctx.ellipse(x, y, radius * 1.8, radius * 0.7, 0, 0, Math.PI * 2); ctx.fill(); });
    }
  });
}

export class Earth {
  constructor({ radius = 0.9, axialTiltDegrees = 23.4 } = {}) {
    this.group = new Group();
    this.tilt = new Group();
    this.tilt.rotation.z = MathUtils.degToRad(axialTiltDegrees);

    this.body = new Mesh(new SphereGeometry(radius, 48, 32), new MeshStandardMaterial({ map: createSurfaceTexture(), roughness: 0.85, metalness: 0 }));
    this.clouds = new Mesh(new SphereGeometry(radius * 1.015, 48, 32), new MeshStandardMaterial({ map: createCloudTexture(), transparent: true, depthWrite: false, roughness: 1 }));
    const atmosphere = new Mesh(new SphereGeometry(radius * 1.09, 32, 24), new MeshBasicMaterial({ color: 0x4aa3ff, transparent: true, opacity: 0.18, side: BackSide, blending: AdditiveBlending, depthWrite: false }));

    this.tilt.add(this.body, this.clouds, atmosphere);
    this.group.add(this.tilt);
    /** Resolves when the real Earth imagery is on the globe (or the fallback is kept). Never rejects. */
    this.ready = this.loadRealTexture();
  }

  /** NASA Blue Marble. Phones get the 2048 px version to save memory. */
  async loadRealTexture() {
    const url = window.matchMedia('(pointer: coarse)').matches ? earthMapSmall : earthMapLarge;
    try {
      const texture = await new TextureLoader().loadAsync(url);
      texture.colorSpace = SRGBColorSpace;
      texture.anisotropy = 4;
      const previous = this.body.material.map;
      this.body.material.map = texture;
      this.body.material.needsUpdate = true;
      previous?.dispose();
      this.clouds.visible = false; // the procedural clouds belong to the fallback only
    } catch (error) {
      console.warn('Earth imagery failed to load, keeping the procedural fallback.', error);
    }
  }

  update(delta) {
    this.body.rotation.y += delta * 0.6;
    this.clouds.rotation.y += delta * 0.7;
  }
}
