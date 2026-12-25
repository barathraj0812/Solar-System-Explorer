import { Group } from 'three';
import { Sun } from './Sun.js';
import { Earth } from './Earth.js';
import { Planet } from './Planet.js';
import { Moon } from './Moon.js';
import { Orbit } from './Orbit.js';
import { PLANET_DATA } from './planetData.js';
import { MOON_DATA } from './moons.js';
import { PLANET_INFO, SUN_INFO } from './planetInfo.js';

const EARTH_ORBIT_RADIUS = 22;
const EARTH_ORBIT_SECONDS = 90;
const DAYS_PER_SECOND = 365.25 / EARTH_ORBIT_SECONDS; // simulated days per second at 1x

export class SolarSystem {
  constructor() {
    this.group = new Group();
    this.sun = new Sun({ radius: 3 });
    this.group.add(this.sun.group);

    /** Simulation speed multiplier. Negative runs time backwards, 0 pauses. */
    this.timeScale = 1;
    /** Simulated days elapsed since the scene started. */
    this.simDays = 0;

    // Everything the person can click. Moons are listed separately and link back to their planet.
    this.selectables = [{ info: SUN_INFO, object: this.sun.group, radius: this.sun.radius, moons: [] }];
    this.moonSelectables = [];

    this.bodies = PLANET_DATA.map((data) => {
      const body = data.key === 'earth' ? new Earth({ radius: data.radius }) : new Planet(data);
      const orbit = new Orbit({ radius: data.orbitRadius, opacity: 0.28 });
      // Kepler's third law, scaled so Earth takes EARTH_ORBIT_SECONDS: period grows with radius^1.5.
      const seconds = EARTH_ORBIT_SECONDS * Math.pow(data.orbitRadius / EARTH_ORBIT_RADIUS, 1.5);
      const entry = { body, orbit, angle: data.startAngle, angularSpeed: (Math.PI * 2) / seconds };
      orbit.pointAt(entry.angle, body.group.position);
      this.group.add(orbit.line, body.group);

      const selectable = { info: PLANET_INFO[data.key], object: body.group, radius: data.radius, moons: [] };
      // Moons of tilted planets orbit in the planet's equatorial plane.
      const frame = data.key === 'earth' ? body.group : body.tilt;
      entry.moons = MOON_DATA.filter((moonData) => moonData.parent === data.key).map((moonData) => {
        const moon = new Moon(moonData);
        frame.add(moon.pivot);
        const moonSelectable = { info: moonData.info, object: moon.mesh, radius: moonData.radius, parent: selectable };
        selectable.moons.push(moonSelectable);
        this.moonSelectables.push(moonSelectable);
        return moon;
      });
      entry.selectable = selectable;
      this.selectables.push(selectable);
      return entry;
    });
  }

  /** Shows the moon orbit rings for one planet only, so the overview stays clean. */
  showMoonOrbits(planetSelectable) {
    for (const entry of this.bodies) {
      for (const moon of entry.moons) moon.setOrbitVisible(entry.selectable === planetSelectable);
    }
  }

  update(delta, elapsed) {
    const simDelta = delta * this.timeScale;
    this.simDays += simDelta * DAYS_PER_SECOND;
    this.sun.update(simDelta, elapsed);
    for (const entry of this.bodies) {
      entry.angle += simDelta * entry.angularSpeed;
      entry.orbit.pointAt(entry.angle, entry.body.group.position);
      entry.body.update(simDelta);
      for (const moon of entry.moons) moon.update(simDelta);
    }
  }
}
