/** Quality, frame-rate readout and a shareable link. */
export class SettingsDialog {
  constructor({ qualities, quality, onQuality, showFps, onFps, getLink, onCopied }) {
    this.getLink = getLink;
    this.onCopied = onCopied;
    this.qualities = qualities;
    this.dialog = document.createElement('dialog');
    this.dialog.className = 'help settings';
    this.dialog.setAttribute('aria-labelledby', 'settings-title');
    this.dialog.innerHTML = `
      <div class="help__top"><h2 id="settings-title">Settings</h2><button type="button" class="help__close" aria-label="Close settings">×</button></div>
      <section><h3>Quality</h3><div class="settings__segments" role="group" aria-label="Quality"></div><p class="settings__note" data-note></p></section>
      <section><h3>Performance</h3>
        <label class="settings__switch"><input type="checkbox" data-fps><span>Show frame rate</span></label></section>
      <section><h3>Share</h3>
        <p class="settings__note">The link opens this view: the date, the selected body and which layers are on.</p>
        <div class="settings__link"><input type="text" readonly data-link aria-label="Shareable link"><button type="button" data-copy>Copy link</button></div></section>
      <section><h3>Credits</h3><p class="settings__note">Surface imagery: NASA. Earth is the Blue Marble map; the planets and many moons use maps from NASA/JPL-Caltech 3D Resources. Spacecraft routes are drawn from published flyby dates and tracking data. Mercury, Uranus and some moons use generated surfaces.</p></section>`;
    document.body.append(this.dialog);

    this.segments = this.dialog.querySelector('.settings__segments');
    this.note = this.dialog.querySelector('[data-note]');
    this.linkInput = this.dialog.querySelector('[data-link]');
    this.buttons = Object.entries(qualities).map(([key, entry]) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = entry.label;
      button.dataset.key = key;
      button.addEventListener('click', () => onQuality(key));
      this.segments.append(button);
      return button;
    });
    const fps = this.dialog.querySelector('[data-fps]');
    fps.checked = showFps;
    fps.addEventListener('change', () => onFps(fps.checked));
    this.dialog.querySelector('[data-copy]').addEventListener('click', () => this.copy());
    this.dialog.querySelector('.help__close').addEventListener('click', () => this.close());
    this.dialog.addEventListener('click', (event) => { if (event.target === this.dialog) this.close(); });
    this.setQuality(quality);
  }

  get isOpen() {
    return this.dialog.open;
  }

  setQuality(key) {
    for (const button of this.buttons) button.setAttribute('aria-pressed', String(button.dataset.key === key));
    this.note.textContent = this.qualities[key].description;
  }

  open() {
    this.linkInput.value = this.getLink();
    if (!this.dialog.open) this.dialog.showModal();
  }

  close() {
    if (this.dialog.open) this.dialog.close();
  }

  async copy() {
    const link = this.getLink();
    this.linkInput.value = link;
    try {
      await navigator.clipboard.writeText(link);
      this.onCopied(true);
    } catch (error) {
      console.warn('Clipboard access was refused, selecting the link instead.', error);
      this.linkInput.select();
      this.onCopied(false);
    }
  }
}
