import { Group, Mesh, SphereGeometry, MeshStandardMaterial, MathUtils } from 'three';
import { Orbit } from './Orbit.js';
import { createSurfaceTexture } from './Planet.js';
import { applyRealTexture } from './textures.js';

export class Moon {
  constructor(data) {
    this.data = data;
    // The pivot tilts the orbit plane; a 157° inclination makes Triton run backwards.
    this.pivot = new Group();
    this.pivot.rotation.x = MathUtils.degToRad(data.inclination ?? 0);
    this.orbit = new Orbit({ radius: data.orbitRadius, segments: 96, color: 0x9db4e8, opacity: 0.4 });
    this.orbit.line.visible = false;
    this.mesh = new Mesh(
      new SphereGeometry(data.radius, 24, 16),
      new MeshStandardMaterial({ map: createSurfaceTexture({ key: data.key, type: 'rocky', palette: data.palette }), roughness: 0.95, metalness: 0 }),
    );
    this.pivot.add(this.orbit.line, this.mesh);
    this.texturesReady = applyRealTexture(this.mesh.material, data.key);
    this.angle = data.start;
    this.angularSpeed = (Math.PI * 2) / data.seconds;
    this.place();
  }

  place() {
    this.orbit.pointAt(this.angle, this.mesh.position);
    this.mesh.rotation.y = this.angle; // tidally locked: the same face always points at the planet
  }

  update(delta) {
    this.angle += delta * this.angularSpeed;
    this.place();
  }

  setOrbitVisible(visible) {
    this.orbit.line.visible = visible;
  }
}
