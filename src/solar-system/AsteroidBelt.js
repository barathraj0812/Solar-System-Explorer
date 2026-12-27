import { Points, BufferGeometry, BufferAttribute, ShaderMaterial, Color } from 'three';
import { mulberry32 } from '../utils/procedural.js';

// Main belt between Mars (30) and Jupiter (44) in scene units. Real belt: about 2.1 to 3.3 AU.
const INNER_RADIUS = 34;
const OUTER_RADIUS = 40.5;
const INNER_AU = 2.1;
const OUTER_AU = 3.3;

const VERTEX = `
attribute float aRadius;
attribute float aPhase;
attribute float aRate;
attribute float aHeight;
attribute float aSize;
attribute float aShade;
uniform float uDays;
uniform float uScale;
uniform float uMinSize;
uniform float uMaxSize;
varying float vShade;
void main() {
  float theta = aPhase + uDays * aRate;
  vec4 viewPosition = modelViewMatrix * vec4(cos(theta) * aRadius, aHeight, -sin(theta) * aRadius, 1.0);
  gl_Position = projectionMatrix * viewPosition;
  gl_PointSize = clamp(aSize * uScale / -viewPosition.z, uMinSize, uMaxSize);
  vShade = aShade;
}`;

const FRAGMENT = `
precision mediump float;
uniform vec3 uColor;
varying float vShade;
void main() {
  vec2 centre = gl_PointCoord - 0.5;
  if (dot(centre, centre) > 0.25) discard;
  gl_FragColor = vec4(uColor * vShade, 1.0);
}`;

/** Thousands of rocks, each on its own orbit speed (period grows with distance). One cheap point shader. */
export class AsteroidBelt {
  constructor({ count = 3000 } = {}) {
    const rand = mulberry32(4242);
    const radius = new Float32Array(count);
    const phase = new Float32Array(count);
    const rate = new Float32Array(count);
    const height = new Float32Array(count);
    const size = new Float32Array(count);
    const shade = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const t = (rand() + rand()) / 2; // denser toward the middle of the belt
      radius[i] = INNER_RADIUS + (OUTER_RADIUS - INNER_RADIUS) * t;
      const au = INNER_AU + (OUTER_AU - INNER_AU) * t;
      phase[i] = rand() * Math.PI * 2;
      rate[i] = (Math.PI * 2) / (365.25 * Math.pow(au, 1.5)); // radians per day, Kepler's third law
      height[i] = (rand() + rand() + rand() - 1.5) * 1.1;
      size[i] = 0.12 + Math.pow(rand(), 3) * 0.45;
      shade[i] = 0.55 + rand() * 0.45;
    }

    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3)); // unused, sets the draw count
    geometry.setAttribute('aRadius', new BufferAttribute(radius, 1));
    geometry.setAttribute('aPhase', new BufferAttribute(phase, 1));
    geometry.setAttribute('aRate', new BufferAttribute(rate, 1));
    geometry.setAttribute('aHeight', new BufferAttribute(height, 1));
    geometry.setAttribute('aSize', new BufferAttribute(size, 1));
    geometry.setAttribute('aShade', new BufferAttribute(shade, 1));

    this.material = new ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: {
        uDays: { value: 0 }, uScale: { value: 800 }, uMinSize: { value: 2 }, uMaxSize: { value: 8 },
        uColor: { value: new Color('#c4b4a0') },
      },
    });
    this.points = new Points(geometry, this.material);
    this.points.frustumCulled = false; // positions are computed on the GPU
  }

  /** Days since J2000, so every rock sits where its own orbital period puts it for the simulated date. */
  setDays(days) {
    this.material.uniforms.uDays.value = days;
  }

  /** `unitsToPixels` = on-screen pixels per world unit at distance 1. Keeps rocks readable but never huge. */
  setView(unitsToPixels, pixelRatio) {
    const { uniforms } = this.material;
    uniforms.uScale.value = unitsToPixels * pixelRatio;
    uniforms.uMinSize.value = 2.2 * pixelRatio;
    uniforms.uMaxSize.value = 5 * pixelRatio;
  }
}
