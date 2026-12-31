import { Vector3 } from 'three';
import { projectToScreen, projectedRadius } from '../utils/screen.js';

// Who keeps their label when labels would collide. Lower number wins.
const PRIORITY = { sun: 0, earth: 1, jupiter: 2, saturn: 3, mars: 4, venus: 5, neptune: 6, uranus: 7, mercury: 8 };
const LABEL_HEIGHT = 16;

/** Name tags beside every body (without overlapping), plus a targeting reticle on the selected one. */
export class SceneOverlay {
  /** `extras` = [{ name, position: Vector3, priority, visible }] for labels that aren't bodies, like the asteroid belt. */
  constructor(root, selectables, extras = []) {
    this.selected = null;
    this.focus = null;
    this.labelsVisible = true;
    this.world = new Vector3();
    this.point = { x: 0, y: 0, visible: false };
    this.lastSize = 0;
    this.placed = [];

    const makeTag = (name) => {
      const tag = document.createElement('span');
      tag.className = 'tag';
      tag.textContent = name;
      root.appendChild(tag);
      return tag;
    };
    this.entries = [
      ...selectables.map((item) => ({ item, tag: makeTag(item.info.name), priority: item.parent ? 0.5 : (PRIORITY[item.info.key] ?? ({ dwarf: 7.5, comet: 8.5, probe: 9.2 }[item.group] ?? 5)) })),
      ...extras.map((extra) => ({ extra, tag: makeTag(extra.name), priority: extra.priority ?? 9 })),
    ];
    for (const entry of this.entries) {
      Object.assign(entry, { width: entry.tag.offsetWidth + 8, hidden: false, candidate: false, x: 0, y: 0, radiusPixels: 0 });
    }
    this.order = [...this.entries].sort((a, b) => a.priority - b.priority);

    this.reticle = document.createElement('div');
    this.reticle.className = 'reticle';
    this.reticle.hidden = true;
    this.reticle.innerHTML = '<i class="reticle__ring"></i><b></b><b></b><b></b><b></b><span class="reticle__name"></span>';
    this.reticleName = this.reticle.querySelector('.reticle__name');
    root.appendChild(this.reticle);
  }

  setLabelsVisible(visible) {
    this.labelsVisible = visible;
  }

  setSelected(item) {
    this.selected = item;
    this.focus = item ? (item.parent || item) : null;
    this.reticle.hidden = !item;
    if (item) {
      this.reticle.style.setProperty('--accent', item.info.accent);
      this.reticleName.textContent = item.info.name;
    }
  }

  update(camera, width, height) {
    const { world, point } = this;

    for (const entry of this.entries) {
      const { item, extra } = entry;
      let candidate = this.labelsVisible;
      if (extra) {
        world.copy(extra.position);
        candidate = candidate && extra.visible;
      } else {
        item.object.getWorldPosition(world);
        // The selected body has the reticle; moons only label while their planet is in focus.
        candidate = candidate && !item.hidden && item !== this.selected && !(item.parent && item.parent !== this.focus);
      }
      projectToScreen(world, camera, width, height, point);
      entry.candidate = candidate && point.visible;
      entry.x = point.x;
      entry.y = point.y;
      entry.radiusPixels = item ? projectedRadius(world, item.radius * item.object.scale.x, camera, width, height, point) : 0;

      if (item && item === this.selected && point.visible) {
        const size = Math.max(52, entry.radiusPixels * 2 + 30);
        if (Math.abs(size - this.lastSize) > 0.5) { this.reticle.style.setProperty('--size', `${size.toFixed(1)}px`); this.lastSize = size; }
        this.reticle.style.transform = `translate3d(${point.x.toFixed(1)}px, ${point.y.toFixed(1)}px, 0)`;
      }
    }

    // Greedy placement: important labels first, anything that would overlap one already placed is hidden.
    this.placed.length = 0;
    for (const entry of this.order) {
      let show = entry.candidate;
      const left = entry.x + entry.radiusPixels + 8;
      const top = entry.y - LABEL_HEIGHT / 2;
      if (show) {
        for (const box of this.placed) {
          if (left < box.right && left + entry.width > box.left && top < box.bottom && top + LABEL_HEIGHT > box.top) { show = false; break; }
        }
        if (show) this.placed.push({ left, right: left + entry.width, top, bottom: top + LABEL_HEIGHT });
      }
      if (show === entry.hidden) { entry.hidden = !show; entry.tag.classList.toggle('is-hidden', entry.hidden); }
      if (show) entry.tag.style.transform = `translate3d(${left.toFixed(1)}px, ${top.toFixed(1)}px, 0)`;
    }
  }
}
