/** Counts frames and reports a smoothed rate every half second. */
export class FpsMeter {
  constructor(element, onSample) {
    this.element = element;
    this.onSample = onSample;
    this.frames = 0;
    this.time = 0;
    this.visible = false;
  }

  setVisible(visible) {
    this.visible = visible;
    this.element.hidden = !visible;
  }

  update(delta) {
    this.frames += 1;
    this.time += delta;
    if (this.time < 0.5) return;
    const fps = this.frames / this.time;
    this.frames = 0;
    this.time = 0;
    if (this.visible) this.element.textContent = `${Math.round(fps)} FPS`;
    this.onSample(fps);
  }
}
