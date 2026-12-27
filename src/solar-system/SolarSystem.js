import { Group, Vector3, MathUtils } from 'three';
import { Sun } from './Sun.js';
import { Earth } from './Earth.js';
import { Planet } from './Planet.js';
import { Moon } from './Moon.js';
import { Orbit } from './Orbit.js';
import { Trail } from './Trail.js';
import { AsteroidBelt } from './AsteroidBelt.js';
import { PLANET_DATA } from './planetData.js';
import { MOON_DATA } from './moons.js';
import { ELEMENTS } from './elements.js';
import { heliocentricPosition, orbitPoint, julianDay } from './ephemeris.js';
import { PLANET_INFO, SUN_INFO } from './planetInfo.js';

const EARTH_ORBIT_SECONDS = 90;
const MIN_RADIUS_PIXELS = 6.5;
const MAX_READABLE_SCALE = 6;
const DAYS_PER_SECOND = 365.25 / EARTH_ORBIT_SECONDS; // simulated days per real second at 1x

export class SolarSystem {
  constructor({ beltCount = 3000 } = {}) {
    this.group = new Group();
    this.sun = new Sun({ radius: 3 });
    this.group.add(this.sun.group);
    this.belt = new AsteroidBelt({ count: beltCount });
    this.group.add(this.belt.points);

    /** Simulation speed multiplier. Negative runs time backwards, 0 pauses. */
    this.timeScale = 1;
    this.startMs = Date.now();
    this.simDays = 0;
    this.orbitsVisible = true;
    this.trailsVisible = false;
    this.focusPlanet = null;
    this.scratch = new Vector3();

    // Everything the person can click. Moons are listed separately and link back to their planet.
    this.selectables = [{ info: SUN_INFO, object: this.sun.group, radius: this.sun.radius, moons: [] }];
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
      const selectable = { info, object: body.group, radius: data.radius, moons: [], getDistanceAU: () => entry.distanceAU };
      // Moons of tilted planets orbit in the planet's equatorial plane.
      const frame = data.key === 'earth' ? body.group : body.tilt;
      entry.moons = MOON_DATA.filter((moonData) => moonData.parent === data.key).map((moonData) => {
        const moon = new Moon(moonData);
        frame.add(moon.pivot);
        moon.pivot.visible = false; // moons only appear while their planet is in focus
        const moonSelectable = { info: moonData.info, object: moon.mesh, radius: moonData.radius, parent: selectable };
        selectable.moons.push(moonSelectable);
        this.moonSelectables.push(moonSelectable);
        return moon;
      });
      entry.selectable = selectable;
      this.selectables.push(selectable);
      return entry;
    });
    this.placePlanets();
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
    this.placePlanets();
    this.resetTrails();
  }

  placePlanets() {
    const jd = julianDay(this.startMs) + this.simDays;
    for (const entry of this.bodies) {
      heliocentricPosition(entry.el, jd, this.scratch);
      entry.distanceAU = this.scratch.length();
      entry.body.group.position.copy(this.scratch).multiplyScalar(entry.scale);
    }
  }

  resetTrails() {
    for (const entry of this.bodies) entry.trail.reset(entry.body.group.position);
  }

  setOrbitsVisible(visible) {
    this.orbitsVisible = visible;
    for (const entry of this.bodies) entry.orbit.line.visible = visible;
    this.showMoonOrbits(this.focusPlanet);
  }

  setTrailsVisible(visible) {
    this.trailsVisible = visible;
    if (visible) this.resetTrails();
    for (const entry of this.bodies) entry.trail.line.visible = visible;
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

  setBeltVisible(visible) {
    this.belt.points.visible = visible;
  }

  /**
   * Readability: planets are drawn larger than true scale when far away so none shrinks below a few
   * pixels, and settle back to their real size as the camera closes in.
   */
  updateView(camera, heightPixels, pixelRatio) {
    const unitsToPixels = heightPixels / (2 * Math.tan(MathUtils.degToRad(camera.fov) / 2));
    for (const entry of this.bodies) {
      const distance = camera.position.distanceTo(entry.body.group.position);
      const apparentRadius = (entry.radius * unitsToPixels) / distance;
      entry.body.group.scale.setScalar(MathUtils.clamp(MIN_RADIUS_PIXELS / apparentRadius, 1, MAX_READABLE_SCALE));
    }
    this.belt.setView(unitsToPixels, pixelRatio);
  }

  update(delta, elapsed) {
    const simDelta = delta * this.timeScale;
    this.simDays += simDelta * DAYS_PER_SECOND;
    this.sun.update(simDelta, elapsed);
    this.belt.setDays(julianDay(this.startMs) + this.simDays - 2451545);
    if (simDelta !== 0) this.placePlanets();
    for (const entry of this.bodies) {
      entry.body.update(simDelta);
      for (const moon of entry.moons) moon.update(simDelta);
      if (this.trailsVisible && simDelta !== 0) entry.trail.push(entry.body.group.position);
    }
  }
}
