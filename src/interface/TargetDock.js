/** A row of buttons for choosing a world without having to hit a tiny target, led by the tour button. */
export class TargetDock {
  constructor(root, selectables, onPick, onTour) {
    const tour = document.createElement('button');
    tour.type = 'button';
    tour.className = 'dock__tour';
    tour.textContent = 'Tour';
    tour.title = 'Guided tour (G)';
    tour.addEventListener('click', onTour);
    root.appendChild(tour);

    let lastGroup = null;
    this.buttons = selectables.map((item) => {
      if (lastGroup && item.group !== lastGroup) {
        const divider = document.createElement('span');
        divider.className = 'dock__divider';
        root.appendChild(divider);
      }
      lastGroup = item.group;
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
      if (active) button.scrollIntoView({ inline: 'nearest', block: 'nearest' });
    }
  }
}
