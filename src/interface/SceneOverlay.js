import { Vector3 } from 'three';
import { projectToScreen, projectedRadius } from '../utils/screen.js';

/** Name tags beside every body, plus a targeting reticle on the selected one. */
export class SceneOverlay {
  constructor(root, selectables) {
    this.selected = null;
    this.focus = null;
    this.world = new Vector3();
    this.point = { x: 0, y: 0, visible: false };
    this.sunPoint = { x: 0, y: 0, visible: false };
    this.lastSize = 0;

    this.entries = selectables.map((item) => {
      const tag = document.createElement('span');
      tag.className = 'tag';
      tag.textContent = item.info.name;
      root.appendChild(tag);
      return { item, tag };
    });

    this.reticle = document.createElement('div');
    this.reticle.className = 'reticle';
    this.reticle.hidden = true;
    this.reticle.innerHTML = '<i class="reticle__ring"></i><b></b><b></b><b></b><b></b><span class="reticle__name"></span>';
    this.reticleName = this.reticle.querySelector('.reticle__name');
    root.appendChild(this.reticle);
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
    const { world, point, sunPoint } = this;
    this.entries[0].item.object.getWorldPosition(world);
    projectToScreen(world, camera, width, height, sunPoint);

    this.entries.forEach(({ item, tag }, index) => {
      item.object.getWorldPosition(world);
      projectToScreen(world, camera, width, height, point);
      // Hide tags that would pile up on the Sun, and the selected body's own tag.
      const isMoon = Boolean(item.parent);
      const crowded = !isMoon && index > 0 && Math.hypot(point.x - sunPoint.x, point.y - sunPoint.y) < 24;
      const hidden = !point.visible || crowded || item === this.selected || (isMoon && item.parent !== this.focus);
      tag.classList.toggle('is-hidden', hidden);
      if (!hidden) tag.style.transform = `translate3d(${point.x.toFixed(1)}px, ${point.y.toFixed(1)}px, 0)`;

      if (item === this.selected && point.visible) {
        const size = Math.max(52, projectedRadius(world, item.radius, camera, width, height, point) * 2 + 30);
        if (Math.abs(size - this.lastSize) > 0.5) { this.reticle.style.setProperty('--size', `${size.toFixed(1)}px`); this.lastSize = size; }
        this.reticle.style.transform = `translate3d(${point.x.toFixed(1)}px, ${point.y.toFixed(1)}px, 0)`;
      }
    });
  }
}
