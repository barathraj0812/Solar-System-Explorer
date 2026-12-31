const DEG = Math.PI / 180;
const J2000 = 2451545.0;

export function julianDay(milliseconds) {
  return milliseconds / 86400000 + 2440587.5;
}

/** Rotates a point in the orbital plane into the ecliptic, then into scene axes (x, y up, z toward the viewer). */
function toScene(xp, yp, omega, node, inclination, out) {
  const cw = Math.cos(omega), sw = Math.sin(omega);
  const cn = Math.cos(node), sn = Math.sin(node);
  const ci = Math.cos(inclination), si = Math.sin(inclination);
  const x = (cw * cn - sw * sn * ci) * xp + (-sw * cn - cw * sn * ci) * yp;
  const y = (cw * sn + sw * cn * ci) * xp + (-sw * sn + cw * cn * ci) * yp;
  const z = (sw * si) * xp + (cw * si) * yp;
  return out.set(x, z, -y); // ecliptic north becomes scene up, so orbits run counter-clockwise from above
}

function solveKepler(meanAnomaly, e) {
  // Starting guess that also converges for comets (eccentricity close to 1).
  let E = meanAnomaly + 0.85 * e * Math.sign(Math.sin(meanAnomaly) || 1);
  for (let i = 0; i < 60; i++) {
    const step = (E - e * Math.sin(E) - meanAnomaly) / (1 - e * Math.cos(E));
    E -= step;
    if (Math.abs(step) < 1e-11) break;
  }
  return E;
}

const TAU = Math.PI * 2;
function wrapAngle(angle) {
  const wrapped = angle % TAU;
  return wrapped > Math.PI ? wrapped - TAU : wrapped < -Math.PI ? wrapped + TAU : wrapped;
}

// Real distance (AU) to scene distance. These match the planets' compressed orbits so everything lines up.
export const ANCHOR_AU = [0.387, 0.723, 1.0, 1.524, 5.203, 9.537, 19.19, 30.07, 50];
export const ANCHOR_SCENE = [9, 14, 22, 30, 44, 58, 71, 83, 104];

export function mapAU(au) {
  if (au <= ANCHOR_AU[0]) return (au / ANCHOR_AU[0]) * ANCHOR_SCENE[0];
  for (let i = 1; i < ANCHOR_AU.length; i++) {
    if (au <= ANCHOR_AU[i]) {
      const t = (au - ANCHOR_AU[i - 1]) / (ANCHOR_AU[i] - ANCHOR_AU[i - 1]);
      return ANCHOR_SCENE[i - 1] + (ANCHOR_SCENE[i] - ANCHOR_SCENE[i - 1]) * t;
    }
  }
  return ANCHOR_SCENE[ANCHOR_SCENE.length - 1] + (au - ANCHOR_AU[ANCHOR_AU.length - 1]) * 0.9;
}

/** Squeezes a heliocentric position (AU) radially into scene units, keeping its direction. */
export function compress(out) {
  const r = out.length();
  if (r > 1e-9) out.multiplyScalar(mapAU(r) / r);
  return out;
}

/** Orbit described by osculating elements (degrees in, radians stored). `epoch` is a Julian day. */
export function osculating({ a, e, i, node, omega, M = 0, epoch }) {
  return { a, e, inclination: i * DEG, node: node * DEG, omega: omega * DEG, meanAnomaly: M * DEG, epoch, period: 365.25 * Math.pow(a, 1.5) };
}

/** Position in AU, scene axes, for a body from `osculating()`. */
export function keplerPosition(body, jd, out) {
  const M = wrapAngle(body.meanAnomaly + (TAU / body.period) * (jd - body.epoch));
  const E = solveKepler(M, body.e);
  return toScene(body.a * (Math.cos(E) - body.e), body.a * Math.sqrt(1 - body.e * body.e) * Math.sin(E), body.omega, body.node, body.inclination, out);
}

/** A point on a `osculating()` orbit at eccentric anomaly E, evenly spread even for very long ellipses. */
export function orbitPointE(body, E, out) {
  return toScene(body.a * (Math.cos(E) - body.e), body.a * Math.sqrt(1 - body.e * body.e) * Math.sin(E), body.omega, body.node, body.inclination, out);
}

/** Heliocentric position in AU, in scene axes, written to `out`. */
export function heliocentricPosition(el, jd, out) {
  const T = (jd - J2000) / 36525;
  const a = el[0] + el[1] * T;
  const e = el[2] + el[3] * T;
  const inclination = (el[4] + el[5] * T) * DEG;
  const meanLongitude = el[6] + el[7] * T;
  const perihelionLongitude = el[8] + el[9] * T;
  const node = (el[10] + el[11] * T) * DEG;

  const M = wrapAngle(((meanLongitude - perihelionLongitude) % 360) * DEG);
  const E = solveKepler(M, e);
  const xp = a * (Math.cos(E) - e);
  const yp = a * Math.sqrt(1 - e * e) * Math.sin(E);
  return toScene(xp, yp, perihelionLongitude * DEG - node, node, inclination, out);
}

/** A point on the orbit ellipse (AU, scene axes) at true anomaly `nu`, using the J2000 elements. */
export function orbitPoint(el, nu, out) {
  const [a, , e, , I, , , , perihelionLongitude, , node] = el;
  const r = (a * (1 - e * e)) / (1 + e * Math.cos(nu));
  return toScene(r * Math.cos(nu), r * Math.sin(nu), (perihelionLongitude - node) * DEG, node * DEG, I * DEG, out);
}
