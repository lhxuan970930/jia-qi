import { GameEventType } from './types';

/**
 * Lightweight procedural Web Audio synthesizer for cozy campus pixel SFX.
 * Respects browser autoplay policies by resuming cleanly on first user gesture.
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    volume = 0.08,
    delay = 0,
    endFreq?: number
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playEvents(events: GameEventType[]): void {
    if (this.muted || events.length === 0) return;

    for (const ev of events) {
      switch (ev) {
        case 'footstep': {
          const jitter = 0.92 + Math.random() * 0.16;
          this.playTone(190 * jitter, 0.045, 'triangle', 0.022, 0, 120);
          break;
        }
        case 'key_pickup':
          this.playTone(659.25, 0.11, 'square', 0.055, 0);
          this.playTone(880, 0.14, 'square', 0.06, 0.08);
          this.playTone(1174.66, 0.22, 'triangle', 0.075, 0.16);
          break;
        case 'heart_pickup':
          this.playTone(523.25, 0.11, 'triangle', 0.07, 0);
          this.playTone(659.25, 0.12, 'triangle', 0.075, 0.08);
          this.playTone(783.99, 0.2, 'sine', 0.08, 0.16);
          break;
        case 'chocolate_pickup':
          this.playTone(587.33, 0.09, 'triangle', 0.065, 0);
          this.playTone(740, 0.14, 'triangle', 0.07, 0.07);
          break;
        case 'energy_pickup':
          this.playTone(523.25, 0.08, 'square', 0.05, 0);
          this.playTone(659.25, 0.08, 'square', 0.055, 0.06);
          this.playTone(783.99, 0.09, 'square', 0.06, 0.12);
          this.playTone(1046.5, 0.24, 'triangle', 0.08, 0.18);
          break;
        case 'exit_unlock':
          // Warm school chime arpeggio
          this.playTone(523.25, 0.16, 'triangle', 0.08, 0.0);
          this.playTone(659.25, 0.16, 'triangle', 0.08, 0.14);
          this.playTone(783.99, 0.18, 'triangle', 0.085, 0.28);
          this.playTone(1046.5, 0.34, 'triangle', 0.09, 0.42);
          break;
        case 'caught':
          this.playTone(340, 0.12, 'sawtooth', 0.075, 0, 180);
          this.playTone(230, 0.22, 'square', 0.065, 0.09, 130);
          break;
        case 'phase_retreat':
          this.playTone(587.33, 0.12, 'sine', 0.065, 0);
          this.playTone(783.99, 0.18, 'sine', 0.065, 0.11);
          break;
        case 'phase_chase':
          this.playTone(440, 0.12, 'triangle', 0.065, 0);
          this.playTone(349.23, 0.18, 'triangle', 0.065, 0.12);
          break;
        case 'exit_locked_bump':
          this.playTone(220, 0.09, 'square', 0.045, 0, 160);
          break;
        case 'victory':
          this.playTone(523.25, 0.15, 'triangle', 0.09, 0);
          this.playTone(659.25, 0.15, 'triangle', 0.09, 0.13);
          this.playTone(783.99, 0.15, 'triangle', 0.09, 0.26);
          this.playTone(1046.5, 0.45, 'triangle', 0.1, 0.39);
          break;
        case 'defeat':
          this.playTone(329.63, 0.22, 'triangle', 0.085, 0);
          this.playTone(293.66, 0.22, 'triangle', 0.085, 0.2);
          this.playTone(261.63, 0.26, 'triangle', 0.085, 0.4);
          this.playTone(220.0, 0.48, 'sine', 0.085, 0.62);
          break;
      }
    }
  }
}
