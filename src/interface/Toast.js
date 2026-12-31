/** A short message at the bottom of the screen, optionally with one action button. */
export class Toast {
  constructor(root) {
    this.root = root;
    this.timer = 0;
  }

  show(message, action = null, duration = 6000) {
    window.clearTimeout(this.timer);
    const text = document.createElement('span');
    text.textContent = message;
    this.root.replaceChildren(text);
    if (action) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = action.label;
      button.addEventListener('click', () => { action.onClick(); this.hide(); });
      this.root.append(button);
    }
    this.root.hidden = false;
    this.root.classList.remove('is-open');
    void this.root.offsetWidth;
    this.root.classList.add('is-open');
    this.timer = window.setTimeout(() => this.hide(), duration);
  }

  hide() {
    window.clearTimeout(this.timer);
    this.root.classList.remove('is-open');
    this.timer = window.setTimeout(() => { this.root.hidden = true; }, 400);
  }
}
