const SPEEDS = [0.25, 0.5, 1, 2, 5, 10, 25, 100];
const ICONS = {
  pause: '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M4 3h3v10H4zM9 3h3v10H9z"/></svg>',
  play: '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M5 3l8 5-8 5z"/></svg>',
  reverse: '<svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.4" d="M13 5H4m0 0l2.5-2.5M4 5l2.5 2.5M3 11h9m0 0L9.5 8.5M12 11l-2.5 2.5"/></svg>',
};

export class SimulationControls {
  constructor(root, { onDateChange, onNow }) {
    this.speedIndex = SPEEDS.indexOf(1);
    this.reversed = false;
    this.paused = false;
    this.lastIso = '';

    root.innerHTML = `
      <button type="button" data-play></button>
      <button type="button" data-reverse aria-label="Reverse time" title="Reverse time (R)">${ICONS.reverse}</button>
      <div class="sim__speed">
        <button type="button" data-slower aria-label="Slower" title="Slower (,)">−</button>
        <output data-speed aria-label="Simulation speed"></output>
        <button type="button" data-faster aria-label="Faster" title="Faster (.)">+</button>
      </div>
      <input class="sim__date" type="date" data-date min="1800-01-01" max="2050-12-31" aria-label="Simulation date"
        title="Jump to a date. Positions are most accurate between 1800 and 2050.">
      <button type="button" data-now title="Jump to today (N)">Now</button>`;
    const q = (name) => root.querySelector(`[data-${name}]`);
    this.playButton = q('play');
    this.reverseButton = q('reverse');
    this.slowerButton = q('slower');
    this.fasterButton = q('faster');
    this.speedOutput = q('speed');
    this.dateInput = q('date');

    this.playButton.addEventListener('click', () => this.togglePause());
    this.reverseButton.addEventListener('click', () => this.toggleReverse());
    this.slowerButton.addEventListener('click', () => this.slower());
    this.fasterButton.addEventListener('click', () => this.faster());
    q('now').addEventListener('click', onNow);
    this.dateInput.addEventListener('change', () => {
      const date = new Date(`${this.dateInput.value}T00:00:00Z`);
      if (!Number.isNaN(date.getTime())) onDateChange(date);
      this.dateInput.blur(); // release focus so the readout keeps following the simulation
    });
    this.render();
  }

  get timeScale() {
    return this.paused ? 0 : (this.reversed ? -1 : 1) * SPEEDS[this.speedIndex];
  }

  togglePause() { this.paused = !this.paused; this.render(); }
  toggleReverse() { this.reversed = !this.reversed; this.render(); }
  slower() { this.speedIndex = Math.max(0, this.speedIndex - 1); this.render(); }
  faster() { this.speedIndex = Math.min(SPEEDS.length - 1, this.speedIndex + 1); this.render(); }

  /** Shows the simulated date. Outside the table's 1800 to 2050 range the input turns amber. */
  setClock(date) {
    const iso = date.toISOString().slice(0, 10);
    if (iso === this.lastIso) return;
    this.lastIso = iso;
    if (document.activeElement !== this.dateInput) this.dateInput.value = iso;
    const year = date.getUTCFullYear();
    this.dateInput.classList.toggle('is-extrapolated', year < 1800 || year > 2050);
  }

  render() {
    this.playButton.innerHTML = this.paused ? ICONS.play : ICONS.pause;
    this.playButton.setAttribute('aria-label', this.paused ? 'Resume time' : 'Pause time');
    this.playButton.title = this.paused ? 'Resume (Space)' : 'Pause (Space)';
    this.playButton.classList.toggle('is-active', this.paused);
    this.reverseButton.classList.toggle('is-active', this.reversed);
    this.reverseButton.setAttribute('aria-pressed', String(this.reversed));
    this.speedOutput.textContent = `${this.reversed ? '−' : ''}${SPEEDS[this.speedIndex]}×`;
    this.slowerButton.disabled = this.speedIndex === 0;
    this.fasterButton.disabled = this.speedIndex === SPEEDS.length - 1;
  }
}
