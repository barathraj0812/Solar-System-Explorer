import { Vector3 } from 'three';
import { ELEMENTS } from './elements.js';
import { heliocentricPosition, julianDay } from './ephemeris.js';

const DEG = Math.PI / 180;
const TAU = Math.PI * 2;
const SAMPLE_DAYS = 30; // spacing of the coasting leg

export const jdOf = (isoDate) => julianDay(Date.parse(`${isoDate}T12:00:00Z`));
const smooth = (u) => u * u * (3 - 2 * u);
const wrap = (angle) => ((angle % TAU) + TAU) % TAU;

/** Unit vector in scene axes from an ecliptic longitude and latitude (degrees). */
export function headingVector(longitude, latitude, out) {
  const cosB = Math.cos(latitude * DEG);
  return out.set(cosB * Math.cos(longitude * DEG), Math.sin(latitude * DEG), -cosB * Math.sin(longitude * DEG));
}

/**
 * Between two flybys a spacecraft follows a transfer arc around the Sun. This draws a plausible one: the distance
 * changes smoothly, and the angle advances faster when close in, as conserved angular momentum requires.
 * It is a drawing aid, not a navigation solution.
 */
function arc(from, to, push) {
  const r0 = Math.hypot(from.p.x, from.p.z), r1 = Math.hypot(to.p.x, to.p.z);
  const a0 = Math.atan2(-from.p.z, from.p.x);
  const sweep = wrap(Math.atan2(-to.p.z, to.p.x) - a0); // spacecraft travel the same way the planets do
  const grid = 400, cumulative = new Float64Array(grid + 1);
  for (let j = 1; j <= grid; j++) {
    const u = (j - 0.5) / grid, r = r0 + (r1 - r0) * smooth(u);
    cumulative[j] = cumulative[j - 1] + 1 / (r * r);
  }
  const total = cumulative[grid];
  const days = to.jd - from.jd, steps = Math.max(6, Math.ceil(days / 12));
  for (let k = 0; k < steps; k++) {
    const u = k / steps, g = u * grid, j = Math.floor(g);
    const fraction = (cumulative[j] + (cumulative[Math.min(j + 1, grid)] - cumulative[j]) * (g - j)) / total;
    const r = r0 + (r1 - r0) * smooth(u), angle = a0 + sweep * fraction;
    push(from.jd + days * u, r * Math.cos(angle), from.p.y + (to.p.y - from.p.y) * smooth(u), -r * Math.sin(angle));
  }
}

/** Builds sampled positions (AU, scene axes) from launch to `endJD`, plus the outward speed that resulted. */
export function buildTrajectory(def, endJD) {
  const stops = [{ jd: jdOf(def.launch), key: 'earth' }, ...def.waypoints.map((w) => ({ jd: jdOf(w.date), key: w.body }))];
  const points = stops.map((stop) => ({ jd: stop.jd, p: heliocentricPosition(ELEMENTS[stop.key], stop.jd, new Vector3()) }));
  const jds = [], coords = [];
  const push = (jd, x, y, z) => { jds.push(jd); coords.push(x, y, z); };

  for (let i = 0; i < points.length - 1; i++) arc(points[i], points[i + 1], push);

  const last = points[points.length - 1];
  const { refDate, distanceAU, heading } = def.outbound;
  const refJD = jdOf(refDate), elapsed = refJD - last.jd;
  const refPosition = new Vector3(), direction = new Vector3();
  if (heading.mode === 'position') {
    refPosition.copy(headingVector(heading.longitude, heading.latitude, direction)).multiplyScalar(distanceAU);
  } else {
    // Radially away from the Sun at the flyby longitude, climbing at the given angle; the path length is whatever reaches the reference distance.
    const flybyLongitude = Math.atan2(-last.p.z, last.p.x) / DEG;
    headingVector(flybyLongitude, heading.latitude, direction);
    const along = last.p.dot(direction);
    const length = -along + Math.sqrt(along * along - last.p.lengthSq() + distanceAU * distanceAU);
    refPosition.copy(last.p).addScaledVector(direction, length);
  }
  const velocity = refPosition.clone().sub(last.p).divideScalar(elapsed); // AU per day
  for (let jd = last.jd; jd <= endJD; jd += SAMPLE_DAYS) {
    push(jd, last.p.x + velocity.x * (jd - last.jd), last.p.y + velocity.y * (jd - last.jd), last.p.z + velocity.z * (jd - last.jd));
  }
  return { jds: Float64Array.from(jds), coords: Float64Array.from(coords), launchJD: points[0].jd, endJD, speedAUPerYear: velocity.length() * 365.25 };
}
