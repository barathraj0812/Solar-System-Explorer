import { Group, Points, BufferGeometry, BufferAttribute, ShaderMaterial } from 'three';
import { mulberry32 } from '../utils/procedural.js';
import { ELEMENTS } from './elements.js';
import { ANCHOR_AU, ANCHOR_SCENE } from './ephemeris.js';

const TAU = Math.PI * 2;


const VERTEX = `
attribute vec3 aP;       // orbit plane x axis (scene space)
attribute vec3 aQ;       // orbit plane y axis
attribute vec4 aOrbit;   // semi-major axis (AU), eccentricity, mean anomaly at J2000, mean motion (rad/day)
attribute vec4 aLook;    // diameter (scene units), spin rate (rad/s), shape seed, spin phase
attribute vec3 aColor;
uniform float uDays;
uniform float uSpin;
uniform float uScale;
uniform float uMinSize;
uniform float uMaxSize;
uniform float uAU[9];
uniform float uDisp[9];
varying vec3 vColor;
varying vec4 vLook;      // fade, shape seed, spin angle, elongation
varying vec2 vSunDir;

float mapRadius(float au) {
  if (au <= uAU[0]) return au / uAU[0] * uDisp[0];
  for (int i = 1; i < 9; i++) {
    if (au <= uAU[i]) return mix(uDisp[i - 1], uDisp[i], (au - uAU[i - 1]) / (uAU[i] - uAU[i - 1]));
  }
  return uDisp[8] + (au - uAU[8]) * 0.9;
}

void main() {
  float e = aOrbit.y;
  float M = aOrbit.z + uDays * aOrbit.w;
  float E = M + e * sin(M);
  for (int i = 0; i < 5; i++) E -= (E - e * sin(E) - M) / (1.0 - e * cos(E));
  vec3 pos = aP * (aOrbit.x * (cos(E) - e)) + aQ * (aOrbit.x * sqrt(1.0 - e * e) * sin(E));
  float r = max(length(pos), 0.0001);
  pos *= mapRadius(r) / r;

  vec4 view = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * view;
  float raw = aLook.x * uScale / -view.z;
  gl_PointSize = clamp(raw, uMinSize, uMaxSize);

  vec4 sunView = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  vSunDir = normalize(sunView.xy - view.xy + vec2(0.00001));
  vColor = aColor;
  vLook = vec4(clamp(raw / uMinSize, 0.3, 1.0), aLook.z, aLook.w + uSpin * aLook.y, 0.72 + 0.56 * fract(aLook.z * 7.13));
}`;

const FRAGMENT = `
precision highp float;
varying vec3 vColor;
varying vec4 vLook;
varying vec2 vSunDir;
void main() {
  vec2 c = vec2(gl_PointCoord.x - 0.5, 0.5 - gl_PointCoord.y) * 2.0;
  float s = sin(vLook.z);
  float k = cos(vLook.z);
  vec2 r = vec2(k * c.x + s * c.y, -s * c.x + k * c.y); // tumbling: the silhouette turns
  r.x /= vLook.w;
  r.y *= vLook.w;
  float lump = 1.0 + 0.17 * sin(3.0 * atan(r.y, r.x) + vLook.y * 6.2832) + 0.09 * sin(5.0 * atan(r.y, r.x) + vLook.y * 17.0);
  float dist = length(r) / lump;
  if (dist > 1.0) discard;
  vec3 normal = vec3(c, sqrt(max(0.0, 1.0 - dot(c, c))));
  float lit = clamp(dot(normal, normalize(vec3(vSunDir * 0.8, 0.55))), 0.0, 1.0);
  float speckle = 0.9 + 0.1 * sin(r.x * 9.0 + vLook.y * 31.0) * sin(r.y * 8.0 + vLook.y * 11.0);
  gl_FragColor = vec4(vColor * (0.42 + 0.68 * lit) * speckle, vLook.x * smoothstep(1.0, 0.78, dist));
}`;

function rayleigh(rand, sigma, cap) {
  return Math.min(cap, sigma * Math.sqrt(-2 * Math.log(1 - rand())));
}

/** Orbit-plane axes as scene-space unit vectors, from the angles that define the orbit's orientation. */
function planeAxes(omega, node, inclination) {
  const cw = Math.cos(omega), sw = Math.sin(omega), cn = Math.cos(node), sn = Math.sin(node);
  const ci = Math.cos(inclination), si = Math.sin(inclination);
  // ecliptic (x, y, z) becomes scene (x, z, -y)
  return [
    [cw * cn - sw * sn * ci, sw * si, -(cw * sn + sw * cn * ci)],
    [-sw * cn - cw * sn * ci, cw * si, -(-sw * sn + cw * cn * ci)],
  ];
}

const meanMotion = (au) => TAU / (365.25 * Math.pow(au, 1.5)); // radians per day

function pick(rand, table) {
  let roll = rand();
  for (const [share, colour] of table) { if (roll < share) return colour; roll -= share; }
  return table[table.length - 1][1];
}

const MAIN_BELT_COLOURS = [[0.74, [0.62, 0.56, 0.5]], [0.18, [0.9, 0.66, 0.46]], [0.08, [0.74, 0.74, 0.78]]]; // dark carbon, rusty silicate, metallic
const TROJAN_COLOURS = [[1, [0.66, 0.46, 0.38]]];
const NEO_COLOURS = [[0.8, [0.95, 0.74, 0.54]], [0.2, [0.78, 0.78, 0.82]]];
const KUIPER_COLOURS = [[0.65, [0.66, 0.42, 0.32]], [0.35, [0.58, 0.64, 0.74]]];

/** Main belt: a bell-shaped spread with real gaps where Jupiter's gravity clears orbits (Kirkwood gaps). */
const KIRKWOOD_GAPS = [2.065, 2.5, 2.82, 2.958, 3.279];
function mainBeltRock(rand) {
  for (;;) {
    const a = 2.0 + 1.4 * rand();
    let density = 0.25 + 0.75 * Math.exp(-Math.pow((a - 2.75) / 0.5, 2));
    for (const gap of KIRKWOOD_GAPS) density *= 1 - 0.92 * Math.exp(-Math.pow((a - gap) / 0.025, 2));
    if (rand() > density) continue;
    const e = rayleigh(rand, 0.09, 0.32);
    if (a * (1 - e) < 1.7 || a * (1 + e) > 4.4) continue;
    return { a, e, inc: rayleigh(rand, 0.1, 0.5), size: 0.12 + Math.pow(rand(), 4) * 0.5, rgb: pick(rand, MAIN_BELT_COLOURS), rate: meanMotion(a), mean: rand() * TAU };
  }
}

/** Near-Earth asteroids: small, tilted, very eccentric orbits that swing in close to the Sun. */
function nearEarthRock(rand) {
  for (;;) {
    const a = 0.9 + 1.8 * rand();
    const e = 0.15 + 0.6 * rand();
    const perihelion = a * (1 - e);
    if (perihelion > 1.3 || perihelion < 0.15 || a * (1 + e) > 4) continue;
    return { a, e, inc: rayleigh(rand, 0.18, 0.6), size: 0.3 + rand() * 0.35, rgb: pick(rand, NEO_COLOURS), rate: meanMotion(a), mean: rand() * TAU };
  }
}

/** Kuiper belt: a thick, tilted ring beyond Neptune, plus Pluto-like objects locked in 3:2 resonance with it. */
function kuiperRock(rand) {
  const resonant = rand() < 0.3;
  const a = resonant ? 39.4 + (rand() - 0.5) * 0.6 : 42 + 5.5 * rand();
  return {
    a, e: resonant ? 0.1 + 0.2 * rand() : rayleigh(rand, 0.05, 0.15),
    inc: rayleigh(rand, resonant ? 0.15 : 0.12, 0.45), size: 0.25 + Math.pow(rand(), 2) * 0.6,
    rgb: pick(rand, KUIPER_COLOURS), rate: meanMotion(a), mean: rand() * TAU,
  };
}

/** Jupiter's Trojans: two swarms 60 degrees ahead of and behind Jupiter, sharing its orbital period. */
const JUPITER = ELEMENTS.jupiter;
const JUPITER_MOTION = (JUPITER[7] * Math.PI) / 180 / 36525; // radians per day
function trojanFactory(rand) {
  return () => {
    const leading = rand() < 0.55;
    const swing = (rand() + rand() + rand() - 1.5) * 0.35; // libration around the Lagrange point
    return { a: 5.203 + (rand() - 0.5) * 0.3, e: rayleigh(rand, 0.05, 0.15), inc: rayleigh(rand, 0.2, 0.6), size: 0.14 + Math.pow(rand(), 4) * 0.4,
      rgb: pick(rand, TROJAN_COLOURS), rate: JUPITER_MOTION, longitude: (JUPITER[6] * Math.PI) / 180 + (leading ? 1 : -1) * (Math.PI / 3) + swing };
  };
}

function buildPopulation(count, makeRock, rand) {
  const axisP = new Float32Array(count * 3), axisQ = new Float32Array(count * 3);
  const orbit = new Float32Array(count * 4), look = new Float32Array(count * 4), colour = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const rock = makeRock(rand);
    const node = rand() * TAU, omega = rand() * TAU;
    const [p, q] = planeAxes(omega, node, rock.inc);
    // Trojans are placed by longitude, so their mean anomaly depends on the orientation just chosen.
    const mean = rock.longitude !== undefined ? rock.longitude - node - omega : rock.mean;
    axisP.set(p, i * 3); axisQ.set(q, i * 3);
    orbit.set([rock.a, rock.e, mean, rock.rate], i * 4);
    look.set([rock.size, 0.08 + rand() * 0.8, rand(), rand() * TAU], i * 4);
    const brightness = 0.75 + rand() * 0.35;
    colour.set(rock.rgb.map((channel) => channel * brightness), i * 3);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3)); // unused, sets the draw count
  geometry.setAttribute('aP', new BufferAttribute(axisP, 3));
  geometry.setAttribute('aQ', new BufferAttribute(axisQ, 3));
  geometry.setAttribute('aOrbit', new BufferAttribute(orbit, 4));
  geometry.setAttribute('aLook', new BufferAttribute(look, 4));
  geometry.setAttribute('aColor', new BufferAttribute(colour, 3));
  return geometry;
}

/**
 * Main belt, Jupiter Trojans, near-Earth asteroids and the Kuiper belt. Every rock has its own tilted,
 * eccentric orbit solved on the GPU, so they cross and overtake each other instead of marching in a ring.
 */
export class SmallBodies {
  constructor({ density = 1 } = {}) {
    const rand = mulberry32(4242);
    this.material = new ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uDays: { value: 0 }, uSpin: { value: 0 }, uScale: { value: 800 }, uMinSize: { value: 2 }, uMaxSize: { value: 7 },
        uAU: { value: ANCHOR_AU }, uDisp: { value: ANCHOR_SCENE },
      },
    });
    this.populations = [];
    const make = (count, factory) => {
      const geometry = buildPopulation(Math.round(count * density), factory, rand);
      this.populations.push({ geometry, total: geometry.getAttribute('position').count });
      const points = new Points(geometry, this.material);
      points.frustumCulled = false; // positions are computed on the GPU
      return points;
    };
    this.asteroids = new Group();
    this.asteroids.add(make(1300, mainBeltRock), make(450, trojanFactory(rand)), make(110, nearEarthRock));
    this.kuiper = new Group();
    this.kuiper.add(make(650, kuiperRock));
    this.group = new Group();
    this.group.add(this.asteroids, this.kuiper);
  }

  /** Draws only a fraction of each population. The rocks are in random order, so any slice is representative. */
  setDensity(fraction) {
    for (const { geometry, total } of this.populations) geometry.setDrawRange(0, Math.round(total * fraction));
  }

  /** `days` = days since J2000, `spin` = tumbling clock. */
  setTime(days, spin) {
    this.material.uniforms.uDays.value = days;
    this.material.uniforms.uSpin.value = spin;
  }

  /** `unitsToPixels` = on-screen pixels per world unit at distance 1. Keeps rocks readable but never huge. */
  setView(unitsToPixels, pixelRatio) {
    const { uniforms } = this.material;
    uniforms.uScale.value = unitsToPixels * pixelRatio;
    uniforms.uMinSize.value = 2 * pixelRatio;
    uniforms.uMaxSize.value = 7 * pixelRatio;
  }
}
