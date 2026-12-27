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
  let E = meanAnomaly + e * Math.sin(meanAnomaly);
  for (let i = 0; i < 8; i++) E -= (E - e * Math.sin(E) - meanAnomaly) / (1 - e * Math.cos(E));
  return E;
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

  let M = ((meanLongitude - perihelionLongitude) % 360) * DEG;
  if (M > Math.PI) M -= 2 * Math.PI; else if (M < -Math.PI) M += 2 * Math.PI;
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
