/** A row of buttons for choosing a world without having to hit a tiny target. */
export class TargetDock {
  constructor(root, selectables, onPick) {
    this.buttons = selectables.map((item) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = item.info.name;
      button.dataset.key = item.info.key;
      button.style.setProperty('--c', item.info.accent);
      button.addEventListener('click', () => onPick(item));
      root.appendChild(button);
      return button;
    });
  }

  setSelected(item) {
    for (const button of this.buttons) {
      const active = Boolean(item) && button.dataset.key === item.info.key;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    }
  }
}
