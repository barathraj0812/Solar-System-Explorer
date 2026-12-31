import { Group, Vector3, MathUtils, Object3D } from 'three';
import { Sun } from './Sun.js';
import { Earth } from './Earth.js';
import { Planet } from './Planet.js';
import { Moon } from './Moon.js';
import { Orbit } from './Orbit.js';
import { Trail } from './Trail.js';
import { SmallBodies } from './SmallBodies.js';
import { MinorBody } from './MinorBody.js';
import { Spacecraft } from './Spacecraft.js';
import { SPACECRAFT } from './spacecraftData.js';
import { PLANET_DATA } from './planetData.js';
import { MOON_DATA } from './moons.js';
import { MINOR_BODIES } from './minorBodies.js';
import { ELEMENTS } from './elements.js';
import { heliocentricPosition, keplerPosition, orbitPoint, orbitPointE, compress, julianDay } from './ephemeris.js';
import { PLANET_INFO, SUN_INFO } from './planetInfo.js';

const EARTH_ORBIT_SECONDS = 90;
const MIN_RADIUS_PIXELS = 6.5;
const MAX_READABLE_SCALE = 6;
const MAX_MINOR_SCALE = 14;
const DAYS_PER_SECOND = 365.25 / EARTH_ORBIT_SECONDS; // simulated days per real second at 1x

export class SolarSystem {
  constructor({ density = 1 } = {}) {
    this.group = new Group();
    this.sun = new Sun({ radius: 3 });
    this.group.add(this.sun.group);
    this.smallBodies = new SmallBodies({ density });
    this.group.add(this.smallBodies.group);
    this.spinTime = 0; // drives asteroid tumbling; follows the simulation direction but not its extreme speeds

    /** Simulation speed multiplier. Negative runs time backwards, 0 pauses. */
    this.timeScale = 1;
    this.startMs = Date.now();
    this.simDays = 0;
    this.orbitsVisible = true;
    this.trailsVisible = false;
    this.minorVisible = true;
    this.probesVisible = true;
    this.focusPlanet = null;
    this.scratch = new Vector3();
    this.scratchB = new Vector3();

    // Everything the person can click. Moons are listed separately and link back to their planet.
    this.selectables = [{ info: SUN_INFO, group: 'star', object: this.sun.group, radius: this.sun.radius, moons: [] }];
    this.moonSelectables = [];

    this.bodies = PLANET_DATA.map((data) => {
      const el = ELEMENTS[data.key];
      // Real directions and eccentricities, with distances compressed so every orbit fits on screen.
      const scale = data.orbitRadius / el[0];
      const body = data.key === 'earth' ? new Earth({ radius: data.radius }) : new Planet(data);
      const orbit = new Orbit({
        color: 0x86a6ee,
        opacity: 0.42,
        shape: (angle, target) => orbitPoint(el, angle, target).multiplyScalar(scale),
      });
      const info = PLANET_INFO[data.key];
      const trail = new Trail({ color: info.accent, spacing: data.orbitRadius * 0.012 });
      this.group.add(orbit.line, body.group, trail.line);

      const entry = { body, orbit, el, scale, trail, radius: data.radius, distanceAU: el[0], moons: [] };
      const selectable = { info, group: 'planet', object: body.group, radius: data.radius, moons: [], getDistanceAU: () => entry.distanceAU };
      // Moons of tilted planets orbit in the planet's equatorial plane.
      const frame = data.key === 'earth' ? body.group : body.tilt;
      entry.moons = MOON_DATA.filter((moonData) => moonData.parent === data.key).map((moonData) => {
        const moon = new Moon(moonData);
        frame.add(moon.pivot);
        moon.pivot.visible = false; // moons only appear while their planet is in focus
        const moonSelectable = { info: moonData.info, group: 'moon', object: moon.mesh, radius: moonData.radius, parent: selectable };
        selectable.moons.push(moonSelectable);
        this.moonSelectables.push(moonSelectable);
        return moon;
      });
      entry.selectable = selectable;
      this.selectables.push(selectable);
      return entry;
    });

    // Dwarf planets and comets. Their distances are compressed point by point, so eccentric orbits stay true to shape.
    this.minor = MINOR_BODIES.map((def) => {
      const body = new MinorBody(def);
      const isComet = def.kind === 'comet';
      const shape = def.table
        ? (angle, target) => compress(orbitPoint(ELEMENTS[def.table], angle, target))
        : (angle, target) => compress(orbitPointE(def.orbit, angle, target));
      const orbit = new Orbit({ shape, segments: isComet ? 360 : 256, color: isComet ? 0x6fd0c4 : 0xc4b08c, opacity: 0.38 });
      this.group.add(orbit.line, body.group);
      if (body.tail) this.group.add(body.tail.group);
      const entry = { def, body, orbit, radius: def.radius, distanceAU: 1, maxScale: MAX_MINOR_SCALE };
      entry.selectable = { info: def.info, group: def.kind, hidden: false, object: body.group, radius: def.radius, moons: [], getDistanceAU: () => entry.distanceAU };
      this.selectables.push(entry.selectable);
      return entry;
    });

    // Spacecraft, each on a path through its real flyby dates.
    this.probes = SPACECRAFT.map((def) => {
      const craft = new Spacecraft(def);
      this.group.add(craft.group, craft.paths);
      const entry = { craft, body: { group: craft.group }, radius: def.radius, maxScale: 700 };
      entry.selectable = { info: def.info, group: 'probe', hidden: true, viewDistance: 1.1, object: craft.group, radius: def.radius, moons: [], getDistanceAU: () => craft.distanceAU, getLiveText: () => craft.liveText() };
      this.selectables.push(entry.selectable);
      return entry;
    });

    // Invisible markers the guided tour can fly the camera to.
    this.anchors = { belt: new Object3D(), kuiper: new Object3D() };
    this.anchors.belt.position.set(0, 0, 36);
    this.anchors.kuiper.position.set(0, 0, 97);
    this.group.add(this.anchors.belt, this.anchors.kuiper);

    this.jupiterEntry = this.bodies.find((entry) => entry.selectable.info.key === 'jupiter');
    this.earthEntry = this.bodies.find((entry) => entry.selectable.info.key === 'earth');
    this.placeBodies();
    this.resetTrails();
    /** Resolves when textures that load over the network are ready. Never rejects. */
    this.ready = Promise.all(this.bodies.map((entry) => entry.body.ready ?? Promise.resolve()));
  }

  get date() {
    return new Date(this.startMs + this.simDays * 86400000);
  }

  /** Jumps the simulation to a date; planets move to where they really were (or will be). */
  setDate(date) {
    this.startMs = date.getTime();
    this.simDays = 0;
    this.placeBodies();
    this.resetTrails();
  }

  placeBodies() {
    const jd = julianDay(this.startMs) + this.simDays;
    for (const entry of this.bodies) {
      heliocentricPosition(entry.el, jd, this.scratch);
      entry.distanceAU = this.scratch.length();
      entry.body.group.position.copy(this.scratch).multiplyScalar(entry.scale);
    }
    for (const entry of this.minor) {
      const { def, body } = entry;
      const at = (when, target) => (def.table ? heliocentricPosition(ELEMENTS[def.table], when, target) : keplerPosition(def.orbit, when, target));
      at(jd, this.scratch);
      entry.distanceAU = this.scratch.length();
      compress(this.scratch);
      body.group.position.copy(this.scratch);
      if (body.tail) {
        at(jd + 0.25, this.scratchB);
        compress(this.scratchB).sub(this.scratch); // direction of travel, for the curved dust tail
        body.tail.update(body.group.position, this.scratchB, entry.distanceAU);
      }
    }
    for (const entry of this.probes) {
      entry.craft.update(jd, this.earthEntry.body.group.position);
      entry.selectable.hidden = !(this.probesVisible && entry.craft.active);
    }
  }

  resetTrails() {
    for (const entry of this.bodies) entry.trail.reset(entry.body.group.position);
  }

  setOrbitsVisible(visible) {
    this.orbitsVisible = visible;
    for (const entry of this.bodies) entry.orbit.line.visible = visible;
    for (const entry of this.minor) entry.orbit.line.visible = visible && this.minorVisible;
    this.showMoonOrbits(this.focusPlanet);
  }

  setTrailsVisible(visible) {
    this.trailsVisible = visible;
    if (visible) this.resetTrails();
    for (const entry of this.bodies) entry.trail.line.visible = visible;
  }

  /** Dwarf planets and comets on or off together. */
  setMinorVisible(visible) {
    this.minorVisible = visible;
    for (const entry of this.minor) {
      entry.body.group.visible = visible;
      entry.selectable.hidden = !visible;
      entry.orbit.line.visible = visible && this.orbitsVisible;
      entry.body.tail?.setEnabled(visible);
    }
  }

  setProbesVisible(visible) {
    this.probesVisible = visible;
    for (const entry of this.probes) {
      entry.craft.setEnabled(visible);
      entry.selectable.hidden = !(visible && entry.craft.active);
    }
  }

  setAsteroidsVisible(visible) {
    this.smallBodies.asteroids.visible = visible;
  }

  setKuiperVisible(visible) {
    this.smallBodies.kuiper.visible = visible;
  }

  /** Jupiter's L4 (sign +1, ahead) or L5 (sign -1, behind) point, for labelling the Trojans. */
  lagrangePoint(sign, out) {
    const p = this.jupiterEntry.body.group.position;
    const c = Math.cos(sign * Math.PI / 3), s = Math.sin(sign * Math.PI / 3);
    return out.set(p.x * c + p.z * s, p.y, -p.x * s + p.z * c);
  }

  /** Shows the moon orbit rings for one planet only, so the overview stays clean. */
  showMoonOrbits(planetSelectable) {
    this.focusPlanet = planetSelectable;
    for (const entry of this.bodies) {
      const inFocus = entry.selectable === planetSelectable;
      for (const moon of entry.moons) {
        moon.pivot.visible = inFocus;
        moon.setOrbitVisible(this.orbitsVisible && inFocus);
      }
    }
  }

  /**
   * Readability: bodies are drawn larger than true scale when far away so none shrinks below a few
   * pixels, and settle back to their real size as the camera closes in.
   */
  updateView(camera, heightPixels, pixelRatio) {
    const unitsToPixels = heightPixels / (2 * Math.tan(MathUtils.degToRad(camera.fov) / 2));
    for (const entry of [...this.bodies, ...this.minor, ...this.probes]) {
      const distance = camera.position.distanceTo(entry.body.group.position);
      const apparentRadius = (entry.radius * unitsToPixels) / distance;
      entry.body.group.scale.setScalar(MathUtils.clamp(MIN_RADIUS_PIXELS / apparentRadius, 1, entry.maxScale ?? MAX_READABLE_SCALE));
    }
    this.smallBodies.setView(unitsToPixels, pixelRatio);
  }

  update(delta, elapsed) {
    const simDelta = delta * this.timeScale;
    this.simDays += simDelta * DAYS_PER_SECOND;
    this.sun.update(simDelta, elapsed);
    this.spinTime += delta * MathUtils.clamp(this.timeScale, -3, 3);
    this.smallBodies.setTime(julianDay(this.startMs) + this.simDays - 2451545, this.spinTime);
    if (simDelta !== 0) this.placeBodies();
    for (const entry of this.bodies) {
      entry.body.update(simDelta);
      for (const moon of entry.moons) moon.update(simDelta);
      if (this.trailsVisible && simDelta !== 0) entry.trail.push(entry.body.group.position);
    }
    for (const entry of this.minor) entry.body.update(simDelta);
  }
}
