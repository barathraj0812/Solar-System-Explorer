import { Vector3 } from 'three';
import { projectToScreen, projectedRadius } from '../utils/screen.js';

const CLICK_MAX_MOVE = 8;
const CLICK_MAX_MS = 500;

/** Screen-space picking: planets are tiny, so the nearest body within a forgiving radius wins. */
export class SelectionSystem {
  constructor({ domElement, camera, getCandidates, onSelect }) {
    this.domElement = domElement;
    this.camera = camera;
    this.getCandidates = getCandidates;
    this.onSelect = onSelect;
    this.down = null;
    this.world = new Vector3();
    this.point = { x: 0, y: 0, visible: false };

    this.onPointerDown = (event) => { this.down = { x: event.clientX, y: event.clientY, time: performance.now(), id: event.pointerId }; };
    this.onPointerUp = (event) => {
      const down = this.down;
      this.down = null;
      if (!down || down.id !== event.pointerId) return;
      const moved = Math.hypot(event.clientX - down.x, event.clientY - down.y);
      if (moved <= CLICK_MAX_MOVE && performance.now() - down.time <= CLICK_MAX_MS) {
        this.onSelect(this.pick(event.clientX, event.clientY, event.pointerType));
      }
    };
    this.onPointerMove = (event) => {
      if (event.pointerType !== 'mouse' || event.buttons) return;
      this.domElement.style.cursor = this.pick(event.clientX, event.clientY, 'mouse') ? 'pointer' : '';
    };

    domElement.addEventListener('pointerdown', this.onPointerDown);
    domElement.addEventListener('pointerup', this.onPointerUp);
    domElement.addEventListener('pointermove', this.onPointerMove);
  }

  pick(clientX, clientY, pointerType) {
    const rect = this.domElement.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const minimum = pointerType === 'touch' ? 30 : 18;
    let best = null;
    let bestDistance = Infinity;

    for (const item of this.getCandidates()) {
      if (item.hidden) continue;
      item.object.getWorldPosition(this.world);
      projectToScreen(this.world, this.camera, rect.width, rect.height, this.point);
      if (!this.point.visible) continue;
      const reach = Math.max(projectedRadius(this.world, item.radius * item.object.scale.x, this.camera, rect.width, rect.height, this.point) + 6, minimum);
      const distance = Math.hypot(this.point.x - x, this.point.y - y);
      if (distance <= reach && distance < bestDistance) { best = item; bestDistance = distance; }
    }
    return best;
  }

  dispose() {
    this.domElement.removeEventListener('pointerdown', this.onPointerDown);
    this.domElement.removeEventListener('pointerup', this.onPointerUp);
    this.domElement.removeEventListener('pointermove', this.onPointerMove);
  }
}
