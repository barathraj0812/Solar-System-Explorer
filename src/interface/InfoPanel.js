const EARTH_DIAMETER_KM = 12742;
const JUPITER_RATIO = 139820 / EARTH_DIAMETER_KM;

function formatRatio(ratio) {
  if (ratio >= 10) return ratio.toFixed(0);
  return ratio >= 0.1 ? ratio.toFixed(2) : ratio.toFixed(3);
}

export class InfoPanel {
  constructor(root, { onClose, onStep, onPick }) {
    this.root = root;
    this.onPick = onPick;
    this.hideTimer = 0;
    root.innerHTML = `
      <div class="panel__top"><span data-index></span><button class="panel__close" type="button" aria-label="Close panel">×</button></div>
      <h2 class="panel__name" data-name></h2>
      <p class="panel__kind" data-kind></p>
      <p class="panel__summary" data-summary></p>
      <div class="panel__scale">
        <div class="panel__scale-head"><span>Size vs Earth</span><span data-ratio></span></div>
        <div class="panel__track"><i data-bar></i></div>
      </div>
      <div class="panel__live" data-live hidden><span>From Sun now</span><span data-live-value></span></div>
      <dl class="panel__stats" data-stats></dl>
      <div class="panel__related" data-related hidden>
        <p class="panel__label" data-related-label></p>
        <div class="chips" data-chips></div>
      </div>
      <nav class="panel__nav"><button type="button" data-prev>Previous</button><button type="button" data-next>Next</button></nav>`;
    this.scaleRow = root.querySelector('.panel__scale');
    this.parts = Object.fromEntries(['index', 'name', 'kind', 'summary', 'ratio', 'bar', 'stats', 'related', 'related-label', 'chips', 'live', 'live-value']
      .map((key) => [key, root.querySelector(`[data-${key}]`)]));
    root.querySelector('.panel__close').addEventListener('click', onClose);
    root.querySelector('[data-prev]').addEventListener('click', () => onStep(-1));
    root.querySelector('[data-next]').addEventListener('click', () => onStep(1));
  }

  /** `details` = { indexLabel, relatedLabel, related: selectable[] } */
  show(item, { indexLabel, relatedLabel, related }) {
    const { info } = item;
    const { parts, root } = this;
    window.clearTimeout(this.hideTimer);
    parts.index.textContent = indexLabel;
    parts.name.textContent = info.name;
    parts.kind.textContent = info.kind;
    parts.summary.textContent = info.summary;
    this.scaleRow.hidden = !info.diameterKm; // spacecraft have no meaningful size bar
    const ratio = (info.diameterKm ?? 0) / EARTH_DIAMETER_KM;
    parts.ratio.textContent = `${formatRatio(ratio)}×`;
    parts.bar.style.setProperty('--w', `${Math.min(100, Math.max(3, (ratio / JUPITER_RATIO) * 100))}%`);
    parts.stats.replaceChildren(...info.stats.map(([label, value], i) => {
      const row = document.createElement('div');
      row.className = 'row';
      row.style.setProperty('--i', i);
      const term = document.createElement('dt');
      term.textContent = label;
      const detail = document.createElement('dd');
      detail.textContent = value;
      row.append(term, detail);
      return row;
    }));

    parts.related.hidden = related.length === 0;
    parts['related-label'].textContent = relatedLabel;
    parts.chips.replaceChildren(...related.map((entry) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'chip';
      chip.textContent = entry.info.name;
      chip.style.setProperty('--c', entry.info.accent);
      chip.setAttribute('aria-pressed', String(entry === item));
      chip.classList.toggle('is-active', entry === item);
      chip.addEventListener('click', () => this.onPick(entry));
      return chip;
    }));

    root.style.setProperty('--body-accent', info.accent);
    root.hidden = false;
    root.classList.remove('is-open');
    void root.offsetWidth; // restart the entrance animation
    root.classList.add('is-open');
  }

  /** Live readout that follows the simulation. Pass null to hide it. */
  setLive(text) {
    if (text === this.lastLive) return;
    this.lastLive = text;
    this.parts.live.hidden = text === null;
    if (text !== null) this.parts['live-value'].textContent = text;
  }

  hide() {
    this.root.classList.remove('is-open');
    this.hideTimer = window.setTimeout(() => { this.root.hidden = true; }, 450);
  }

  get bounds() {
    return this.root.getBoundingClientRect();
  }
}
