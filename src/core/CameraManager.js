import { PerspectiveCamera, MathUtils, Vector3 } from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

const BASE_FOV = 50;
const HOME_POSITION = new Vector3(0, 95, 160);
const ORIGIN = new Vector3();
const DEFAULT_MIN_DISTANCE = 8;

export class CameraManager {
  constructor(domElement) {
    this.camera = new PerspectiveCamera(BASE_FOV, 1, 0.1, 2000);
    this.homePosition = HOME_POSITION.clone();
    this.hasSized = false;
    this.camera.position.copy(this.homePosition);
    this.controls = new OrbitControls(this.camera, domElement);
    Object.assign(this.controls, {
      enableDamping: true, dampingFactor: 0.06, enablePan: false,
      minDistance: DEFAULT_MIN_DISTANCE, maxDistance: 320, rotateSpeed: 0.7, zoomSpeed: 0.8,
    });
    this.controls.target.set(0, 0, 0);
    // The person taking control cancels any automatic camera motion.
    this.controls.addEventListener('start', () => { this.settleTime = 0; this.returnTime = 0; });

    this.width = 1;
    this.height = 1;
    this.following = null;
    this.focusDistance = 0;
    this.settleTime = 0;
    this.returnTime = 0;
    this.shift = { x: 0, y: 0 };
    this.shiftTarget = { x: 0, y: 0 };
    this.desired = new Vector3();
    this.move = new Vector3();
    this.offset = new Vector3();
    this.litSide = new Vector3();
  }

  /** Widens the vertical field of view on portrait screens so the orbit stays in frame. */
  resize(width, height) {
    this.width = width;
    this.height = height;
    const aspect = width / height;
    if (!this.hasSized) {
      this.hasSized = true;
      // Portrait screens start further back so the outer orbits fit.
      if (aspect < 1) { this.homePosition.multiplyScalar(1.5); this.camera.position.copy(this.homePosition); }
    }
    this.camera.aspect = aspect;
    this.camera.fov = aspect >= 1 ? BASE_FOV
      : Math.min(80, MathUtils.radToDeg(2 * Math.atan(Math.tan(MathUtils.degToRad(BASE_FOV / 2)) / aspect)));
    this.applyViewOffset();
  }

  /** Shifts the picture on screen (pixels) so the focused body clears the info panel. */
  setScreenOffset(x, y) {
    this.shiftTarget.x = x;
    this.shiftTarget.y = y;
  }

  applyViewOffset() {
    const { camera, width, height, shift } = this;
    if (Math.abs(shift.x) < 0.5 && Math.abs(shift.y) < 0.5) camera.clearViewOffset();
    else camera.setViewOffset(width, height, shift.x, shift.y, width, height);
    camera.updateProjectionMatrix();
  }

  focusOn(object, radius, distance = radius * 5 + 3) {
    this.following = object;
    this.settleTime = 1.6;
    this.returnTime = 0;
    this.focusDistance = distance;
    this.controls.minDistance = Math.max(radius * 1.8, 1.2);
  }

  release() {
    this.following = null;
    this.settleTime = 0;
    this.returnTime = 2.2;
    this.controls.minDistance = DEFAULT_MIN_DISTANCE;
  }

  update(delta = 0) {
    const { controls, camera, shift, shiftTarget, desired, move, offset } = this;
    const k = 1 - Math.exp(-delta * 5);

    const before = shift.x + shift.y;
    for (const axis of ['x', 'y']) {
      shift[axis] += (shiftTarget[axis] - shift[axis]) * k;
      if (Math.abs(shiftTarget[axis] - shift[axis]) < 0.25) shift[axis] = shiftTarget[axis];
    }
    if (shift.x + shift.y !== before) this.applyViewOffset();

    if (this.following) {
      this.following.getWorldPosition(desired);
      if (this.settleTime > 0) {
        this.settleTime -= delta;
        move.copy(desired).sub(controls.target).multiplyScalar(k);
        controls.target.add(move);
        camera.position.add(move);
        offset.copy(camera.position).sub(controls.target);
        const length = offset.length();
        offset.normalize();
        // Swing round to the side facing the Sun so the body arrives lit, not in shadow.
        if (desired.lengthSq() > 1) {
          this.litSide.copy(desired).negate().normalize().multiplyScalar(0.85);
          this.litSide.y += 0.5;
          offset.lerp(this.litSide.normalize(), k).normalize();
        }
        offset.multiplyScalar(length + (this.focusDistance - length) * k);
        camera.position.copy(controls.target).add(offset);
      } else {
        // Locked on: keep the same viewing offset while the body travels along its orbit.
        move.copy(desired).sub(controls.target);
        controls.target.add(move);
        camera.position.add(move);
      }
    } else if (this.returnTime > 0) {
      this.returnTime -= delta;
      controls.target.lerp(ORIGIN, k);
      camera.position.lerp(this.homePosition, k);
    }
    controls.update();
  }

  dispose() {
    this.controls.dispose();
  }
}
