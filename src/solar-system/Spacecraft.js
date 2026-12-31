import { Group, Mesh, Line, BoxGeometry, ConeGeometry, CylinderGeometry, MeshStandardMaterial, LineBasicMaterial, BufferGeometry, BufferAttribute, DoubleSide, Vector3 } from 'three';
import { buildTrajectory, jdOf } from './trajectory.js';
import { compress } from './ephemeris.js';

const END_DATE = '2050-01-01';
const LIGHT_HOURS_PER_AU = 499.005 / 3600;
const raw = new Vector3();
const next = new Vector3();

/** A probe: a small model that always points its dish at Earth, and its path (flown so far bright, still to come faint). */
export class Spacecraft {
  constructor(def) {
    this.def = def;
    this.trajectory = buildTrajectory(def, jdOf(END_DATE));
    this.signalLostJD = def.signalLost ? jdOf(def.signalLost) : Infinity;
    this.enabled = true;
    this.active = false;
    this.distanceAU = 0;
    this.lastJD = 0;

    const { jds, coords } = this.trajectory;
    this.count = jds.length;
    const display = new Float32Array(this.count * 3);
    for (let i = 0; i < this.count; i++) {
      compress(raw.fromArray(coords, i * 3));
      raw.toArray(display, i * 3);
    }
    const attribute = new BufferAttribute(display, 3);
    const pastGeometry = new BufferGeometry().setAttribute('position', attribute);
    const futureGeometry = new BufferGeometry().setAttribute('position', attribute); // same points, different slice
    this.past = new Line(pastGeometry, new LineBasicMaterial({ color: def.color, transparent: true, opacity: 0.8 }));
    this.future = new Line(futureGeometry, new LineBasicMaterial({ color: def.color, transparent: true, opacity: 0.2 }));
    this.past.frustumCulled = false;
    this.future.frustumCulled = false;
    this.paths = new Group();
    this.paths.add(this.past, this.future);

    // Model: foil-wrapped body, white dish and a boom. Its +z axis points at Earth.
    this.group = new Group();
    this.model = new Group();
    const foil = new MeshStandardMaterial({ color: def.color, metalness: 0.6, roughness: 0.45 });
    const white = new MeshStandardMaterial({ color: '#c9d1dc', roughness: 0.7, side: DoubleSide });
    const body = new Mesh(new BoxGeometry(0.5, 0.3, 0.5), foil);
    const dish = new Mesh(new ConeGeometry(0.55, 0.22, 24, 1, true).rotateX(-Math.PI / 2), white);
    dish.position.z = 0.22;
    const boom = new Mesh(new CylinderGeometry(0.03, 0.03, 1, 6).rotateX(Math.PI / 2), foil);
    boom.position.z = -0.7;
    this.model.add(body, dish, boom);
    this.model.scale.setScalar(0.1); // the parts above are drawn at ten times this size for readability of the code
    this.group.add(this.model);
    this.group.visible = false;
    this.paths.visible = false;
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    this.refreshVisibility();
  }

  refreshVisibility() {
    this.group.visible = this.enabled && this.active;
    this.paths.visible = this.enabled && this.active;
  }

  /** Places the probe for Julian day `jd`. `earthPosition` is in scene units, for aiming the dish. */
  update(jd, earthPosition) {
    const { jds, coords, launchJD } = this.trajectory;
    this.lastJD = jd;
    this.active = jd >= launchJD;
    this.refreshVisibility();
    if (!this.active) return;

    // Find the pair of samples around this date, then blend between them.
    let low = 0, high = this.count - 1;
    while (high - low > 1) {
      const mid = (low + high) >> 1;
      if (jds[mid] <= jd) low = mid; else high = mid;
    }
    const f = Math.min(1, Math.max(0, (jd - jds[low]) / (jds[high] - jds[low])));
    raw.fromArray(coords, low * 3);
    next.fromArray(coords, high * 3);
    raw.lerp(next, f);
    this.distanceAU = raw.length();
    compress(raw);
    this.group.position.copy(raw);
    this.model.lookAt(earthPosition);
    this.past.geometry.setDrawRange(0, low + 1);
    this.future.geometry.setDrawRange(low, this.count - low);
  }

  /** One line for the info panel: distance and how long a radio signal takes to arrive. */
  liveText() {
    if (!this.active) return 'Not launched yet';
    const hours = this.distanceAU * LIGHT_HOURS_PER_AU;
    const estimated = this.lastJD > this.signalLostJD ? ' (estimated)' : '';
    return `${this.distanceAU.toFixed(1)} AU · ${hours.toFixed(1)} h light${estimated}`;
  }
}
