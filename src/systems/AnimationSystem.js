/** One requestAnimationFrame loop shared by everything. Pauses while the tab is hidden. */
export class AnimationSystem {
  constructor() {
    this.callbacks = new Set();
    this.frameId = 0;
    this.running = false;
    this.last = 0;
    this.elapsed = 0;
    this.onError = null;
    this.tick = this.tick.bind(this);
    this.onVisibilityChange = this.onVisibilityChange.bind(this);
  }

  add(callback) {
    this.callbacks.add(callback);
    return () => this.callbacks.delete(callback);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    this.frameId = requestAnimationFrame(this.tick);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.frameId);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
  }

  onVisibilityChange() {
    cancelAnimationFrame(this.frameId);
    if (!document.hidden && this.running) {
      this.last = performance.now();
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  tick(now) {
    const delta = Math.min((now - this.last) / 1000, 0.1);
    this.last = now;
    this.elapsed += delta;
    try {
      for (const callback of this.callbacks) callback(delta, this.elapsed);
    } catch (error) {
      this.stop();
      if (this.onError) this.onError(error); else throw error;
      return;
    }
    this.frameId = requestAnimationFrame(this.tick);
  }
}
