const DWELL_SECONDS = 11;
const pad = (n) => String(n).padStart(2, '0');

/** Guided tour: a caption card that steps through the stops, advancing by itself unless paused. */
export class TourGuide {
  constructor({ root, stops, onEnter, onExit }) {
    this.root = root;
    this.stops = stops;
    this.onEnter = onEnter;
    this.onExit = onExit;
    this.isActive = false;
    this.autoplay = true;
    this.index = 0;
    this.elapsed = 0;
    this.hideTimer = 0;
    root.innerHTML = `
      <div class="tour__top"><span data-count></span><button class="tour__close" type="button" data-exit aria-label="Exit tour">×</button></div>
      <h2 class="tour__title" data-title></h2>
      <p class="tour__text" data-text></p>
      <div class="tour__bar"><i data-bar></i></div>
      <div class="tour__nav"><button type="button" data-prev>Back</button><button type="button" data-play>Pause</button><button type="button" data-next>Next</button></div>`;
    const q = (name) => root.querySelector(`[data-${name}]`);
    this.parts = { count: q('count'), title: q('title'), text: q('text'), bar: q('bar'), prev: q('prev'), play: q('play'), next: q('next') };
    q('exit').addEventListener('click', () => this.stop());
    this.parts.prev.addEventListener('click', () => this.previous());
    this.parts.next.addEventListener('click', () => this.next());
    this.parts.play.addEventListener('click', () => { this.autoplay = !this.autoplay; this.renderControls(); });
  }

  get active() {
    return this.isActive;
  }

  get bounds() {
    return this.root.getBoundingClientRect();
  }

  start() {
    if (this.isActive) return;
    this.isActive = true;
    this.autoplay = true;
    window.clearTimeout(this.hideTimer);
    document.body.classList.add('is-touring');
    this.root.hidden = false;
    this.root.classList.remove('is-open');
    void this.root.offsetWidth; // restart the entrance animation
    this.root.classList.add('is-open');
    this.go(0);
  }

  stop() {
    if (!this.isActive) return;
    this.isActive = false;
    document.body.classList.remove('is-touring');
    this.root.classList.remove('is-open');
    this.hideTimer = window.setTimeout(() => { this.root.hidden = true; }, 400);
    this.onExit();
  }

  go(index) {
    this.index = index;
    this.elapsed = 0;
    const stop = this.stops[index];
    this.parts.count.textContent = `Tour ${pad(index + 1)} / ${pad(this.stops.length)}`;
    this.parts.title.textContent = stop.title;
    this.parts.text.textContent = stop.text;
    this.parts.bar.style.width = '0%';
    this.renderControls();
    this.onEnter(stop, index);
  }

  next() {
    if (this.index >= this.stops.length - 1) this.stop(); else this.go(this.index + 1);
  }

  previous() {
    if (this.index > 0) this.go(this.index - 1);
  }

  renderControls() {
    const last = this.index >= this.stops.length - 1;
    this.parts.prev.disabled = this.index === 0;
    this.parts.next.textContent = last ? 'Finish' : 'Next';
    this.parts.play.textContent = this.autoplay ? 'Pause' : 'Play';
  }

  update(delta) {
    if (!this.isActive || !this.autoplay) return;
    this.elapsed += delta;
    this.parts.bar.style.width = `${Math.min(100, (this.elapsed / DWELL_SECONDS) * 100).toFixed(1)}%`;
    if (this.elapsed < DWELL_SECONDS) return;
    if (this.index < this.stops.length - 1) this.next();
    else { this.autoplay = false; this.renderControls(); } // rest on the final card
  }
}
