/** Small on/off switches for what is drawn: orbits, labels, trails. */
export class LayerToggles {
  constructor(root, layers, onChange) {
    this.onChange = onChange;
    this.state = {};
    this.buttons = new Map();
    for (const layer of layers) {
      this.state[layer.key] = layer.on;
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = layer.label;
      button.title = `${layer.label} (${layer.shortcut.toUpperCase()})`;
      button.setAttribute('aria-pressed', String(layer.on));
      button.addEventListener('click', () => this.toggle(layer.key));
      root.appendChild(button);
      this.buttons.set(layer.key, button);
    }
  }

  set(key, value) {
    if (this.state[key] !== value) this.toggle(key);
  }

  toggle(key) {
    this.state[key] = !this.state[key];
    this.buttons.get(key).setAttribute('aria-pressed', String(this.state[key]));
    this.onChange(key, this.state[key]);
  }
}
