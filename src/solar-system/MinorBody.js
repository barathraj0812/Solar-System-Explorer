import { Group, Mesh, Sprite, SpriteMaterial, SphereGeometry, CylinderGeometry, MeshStandardMaterial, MeshBasicMaterial, BufferAttribute, AdditiveBlending, DoubleSide, MathUtils, Vector3 } from 'three';
import { createSurfaceTexture } from './Planet.js';
import { applyRealTexture } from './textures.js';
import { createCanvasTexture } from '../utils/procedural.js';

const DOWN = new Vector3(0, -1, 0);
const sunward = new Vector3();
const trail = new Vector3();
const dustDirection = new Vector3();

/** A cone that is bright at its narrow tip (the nucleus) and fades to black at the wide end. */
function makeTailCone(color, opacity) {
  const geometry = new CylinderGeometry(0, 1, 1, 18, 1, true);
  const positions = geometry.attributes.position;
  const colours = new Float32Array(positions.count * 3);
  for (let i = 0; i < positions.count; i++) colours.fill(positions.getY(i) > 0 ? 1 : 0, i * 3, i * 3 + 3);
  geometry.setAttribute('color', new BufferAttribute(colours, 3));
  const material = new MeshBasicMaterial({ color, vertexColors: true, transparent: true, opacity, blending: AdditiveBlending, depthWrite: false, side: DoubleSide });
  return new Mesh(geometry, material);
}

/** Four nested cones: stacked, they brighten toward the axis instead of ending in a hard edge. */
function makeTail(color, opacity) {
  const tail = new Group();
  for (const factor of [1, 0.7, 0.45, 0.22]) {
    const cone = makeTailCone(color, opacity);
    cone.scale.set(factor, 1, factor);
    tail.add(cone);
  }
  return tail;
}

function aim(cone, origin, direction, length, width) {
  cone.quaternion.setFromUnitVectors(DOWN, direction); // the wide end points along `direction`
  cone.position.copy(origin).addScaledVector(direction, length / 2);
  cone.scale.set(width, length, width);
}

/** Coma and two tails. The straight blue ion tail points straight away from the Sun; the yellow dust tail curves behind the orbit. */
class CometTail {
  constructor() {
    this.group = new Group();
    this.enabled = true;
    this.ion = makeTail(0x6fb7ff, 0.14);
    this.dust = makeTail(0xffe0a8, 0.11);
    const glow = createCanvasTexture(128, 128, (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(235,248,255,1)'); g.addColorStop(0.25, 'rgba(160,210,255,.5)'); g.addColorStop(1, 'rgba(120,180,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    });
    this.coma = new Sprite(new SpriteMaterial({ map: glow, blending: AdditiveBlending, transparent: true, depthWrite: false }));
    this.group.add(this.ion, this.dust, this.coma);
  }

  /** Activity grows as the comet nears the Sun: none beyond about 3.5 AU, full inside 0.5 AU. */
  update(position, velocity, distanceAU) {
    const activity = MathUtils.clamp((3.5 - distanceAU) / 3, 0, 1);
    const strength = activity * activity;
    const showTail = this.enabled && strength > 0.02;
    this.ion.visible = showTail;
    this.dust.visible = showTail;
    this.coma.visible = this.enabled;
    this.coma.position.copy(position);
    this.coma.scale.setScalar(0.6 + 2.2 * activity);
    if (!showTail) return;
    sunward.copy(position).normalize();
    const ionLength = 3 + 15 * strength;
    aim(this.ion, position, sunward, ionLength, ionLength * 0.04);
    trail.copy(velocity).normalize();
    dustDirection.copy(sunward).addScaledVector(trail, -0.4).normalize();
    const dustLength = 2.5 + 9 * strength;
    aim(this.dust, position, dustDirection, dustLength, dustLength * 0.1);
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    this.coma.visible = enabled;
    if (!enabled) { this.ion.visible = false; this.dust.visible = false; }
  }
}

/** A dwarf planet or comet nucleus. Comets also own a tail, which lives outside the (readability-scaled) group. */
export class MinorBody {
  constructor(def) {
    this.def = def;
    this.group = new Group();
    this.body = new Mesh(
      new SphereGeometry(def.radius, 28, 20),
      new MeshStandardMaterial({ map: createSurfaceTexture({ key: def.key, type: 'rocky', palette: def.palette }), roughness: 0.95, metalness: 0 }),
    );
    if (def.stretch) this.body.scale.set(...def.stretch);
    this.group.add(this.body);
    this.texturesReady = applyRealTexture(this.body.material, def.key); // Pluto has a NASA map; the rest stay generated
    this.tail = def.kind === 'comet' ? new CometTail() : null;
  }

  update(delta) {
    this.body.rotation.y += delta * 0.3;
  }
}
