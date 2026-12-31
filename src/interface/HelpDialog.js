/**
 * Controls reference. It is built from the same binding list the keyboard handler runs,
 * so what the window says is always what the keys do.
 */
export class HelpDialog {
  /** `bindings` = [{ group, display: string[], description }], `tips` = same shape for mouse and touch. */
  constructor({ bindings, tips, mount }) {
    this.trigger = document.createElement('button');
    this.trigger.type = 'button';
    this.trigger.className = 'help-trigger';
    this.trigger.textContent = '?';
    this.trigger.setAttribute('aria-label', 'Controls and keyboard shortcuts');
    this.trigger.title = 'Controls (?)';
    mount.appendChild(this.trigger);

    this.dialog = document.createElement('dialog');
    this.dialog.className = 'help';
    this.dialog.setAttribute('aria-labelledby', 'help-title');
    const groups = new Map();
    for (const entry of [...tips, ...bindings]) {
      if (!groups.has(entry.group)) groups.set(entry.group, []);
      groups.get(entry.group).push(entry);
    }

    const header = document.createElement('div');
    header.className = 'help__top';
    header.innerHTML = '<h2 id="help-title">Controls</h2><button type="button" class="help__close" aria-label="Close controls">×</button>';
    const body = document.createElement('div');
    body.className = 'help__groups';
    for (const [name, entries] of groups) {
      const section = document.createElement('section');
      const title = document.createElement('h3');
      title.textContent = name;
      const list = document.createElement('dl');
      for (const entry of entries) {
        const row = document.createElement('div');
        row.className = 'help__row';
        const term = document.createElement('dt');
        entry.display.forEach((label, index) => {
          if (index > 0) term.append(' ');
          const key = document.createElement('kbd');
          key.textContent = label;
          term.append(key);
        });
        const detail = document.createElement('dd');
        detail.textContent = entry.description;
        row.append(term, detail);
        list.append(row);
      }
      section.append(title, list);
      body.append(section);
    }
    this.dialog.append(header, body);
    document.body.append(this.dialog);

    this.trigger.addEventListener('click', () => this.open());
    header.querySelector('.help__close').addEventListener('click', () => this.close());
    // A click on the dimmed area outside the window closes it.
    this.dialog.addEventListener('click', (event) => { if (event.target === this.dialog) this.close(); });
  }

  get isOpen() {
    return this.dialog.open;
  }

  open() {
    if (!this.dialog.open) this.dialog.showModal();
  }

  close() {
    if (this.dialog.open) this.dialog.close();
  }
}
