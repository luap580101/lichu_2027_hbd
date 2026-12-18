export class Sound {
  private context: AudioContext | undefined;
  enabled = true;

  unlock() {
    try {
      if (!this.context) this.context = new AudioContext();
      void this.context.resume().catch(() => undefined);
    } catch {
      this.enabled = false;
    }
  }

  play(kind: 'jump' | 'star' | 'checkpoint' | 'fall' | 'finish') {
    if (!this.enabled || !this.context || this.context.state !== 'running') return;
    const tones = {
      jump: [440, 660], star: [660, 880, 1320], checkpoint: [523, 659, 784],
      fall: [330, 220], finish: [523, 659, 784, 1047],
    }[kind];
    tones.forEach((frequency, index) => this.tone(frequency, index * 0.085, kind === 'jump' ? 0.075 : 0.12));
  }

  private tone(frequency: number, delay: number, duration: number) {
    const context = this.context!;
    const oscillator = context.createOscillator();
    const volume = context.createGain();
    const start = context.currentTime + delay;
    oscillator.type = 'triangle';
    oscillator.frequency.value = frequency;
    volume.gain.setValueAtTime(0.001, start);
    volume.gain.exponentialRampToValueAtTime(0.065, start + 0.012);
    volume.gain.exponentialRampToValueAtTime(0.001, start + duration);
    oscillator.connect(volume).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.01);
  }
}
