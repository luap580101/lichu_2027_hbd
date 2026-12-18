type Control = 'left' | 'right' | 'jump';

const keyControls: Record<string, Control> = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'jump', KeyW: 'jump', Space: 'jump',
};

export class Controls {
  private readonly sources = new Map<string, Control>();
  private jumpRequested = false;
  enabled = false;

  constructor(root: HTMLElement) {
    window.addEventListener('keydown', (event) => {
      const control = keyControls[event.code];
      if (!control || !this.enabled || event.target instanceof HTMLButtonElement) return;
      event.preventDefault();
      if (!event.repeat) this.press(`key:${event.code}`, control);
    });
    window.addEventListener('keyup', (event) => this.release(`key:${event.code}`));
    window.addEventListener('blur', () => this.clear());
    document.addEventListener('visibilitychange', () => this.clear());

    root.querySelectorAll<HTMLButtonElement>('[data-control]').forEach((button) => {
      const control = button.dataset.control as Control;
      button.addEventListener('pointerdown', (event) => {
        if (!this.enabled) return;
        event.preventDefault();
        button.setPointerCapture(event.pointerId);
        this.press(`pointer:${event.pointerId}`, control);
      });
      for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
        button.addEventListener(name, (event) => this.release(`pointer:${event.pointerId}`));
      }
      button.addEventListener('contextmenu', (event) => event.preventDefault());
    });
  }

  get direction() {
    const values = [...this.sources.values()];
    return Number(values.includes('right')) - Number(values.includes('left'));
  }

  takeJump() {
    const value = this.jumpRequested;
    this.jumpRequested = false;
    return value;
  }

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (!enabled) this.clear();
  }

  clear() {
    this.sources.clear();
    this.jumpRequested = false;
    this.refreshButtons();
  }

  private press(source: string, control: Control) {
    if (!this.enabled || this.sources.has(source)) return;
    this.sources.set(source, control);
    if (control === 'jump') this.jumpRequested = true;
    this.refreshButtons();
  }

  private release(source: string) {
    if (this.sources.delete(source)) this.refreshButtons();
  }

  private refreshButtons() {
    const values = [...this.sources.values()];
    document.querySelectorAll<HTMLButtonElement>('[data-control]').forEach((button) => {
      button.classList.toggle('pressed', values.includes(button.dataset.control as Control));
    });
  }
}
