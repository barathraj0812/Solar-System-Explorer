export class LoadingScreen {
  constructor(root) {
    this.root = root;
    this.title = root.querySelector('.loading__title');
    this.status = root.querySelector('[data-status]');
    this.retry = root.querySelector('[data-retry]');
    this.retry.addEventListener('click', () => window.location.reload());
  }

  setStatus(text) {
    this.status.textContent = text;
  }

  hide() {
    this.root.classList.add('is-hidden');
    window.setTimeout(() => this.root.remove(), 1000);
  }

  showError(title, message) {
    this.root.classList.remove('is-hidden');
    this.root.classList.add('has-error');
    this.title.textContent = title;
    this.status.textContent = message;
    this.retry.hidden = false;
  }
}
