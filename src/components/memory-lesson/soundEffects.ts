/**
 * Zero-dependency Web Audio API procedural cinema sound design engine.
 * Synthesizes crisp, subtle, low-volume SFX layered cleanly beneath Liam's voiceover
 * (whooshes, water spray, airy lift chime, electric flash, juicy splat, trunk pop, victory chime).
 * Completely safe no-op in SSR/test/muted environments.
 */

export type CinemaSfxName =
  | 'whoosh'
  | 'carArrive'
  | 'waterSlam'
  | 'balloonLift'
  | 'electricFlash'
  | 'berrySplat'
  | 'trunkPop'
  | 'badgeStamp'
  | 'recallCorrect'
  | 'recallWrong';

class CinemaSoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 0.65);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
    return buf;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public play(name: CinemaSfxName, enabled: boolean): void {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    try {
      switch (name) {
        case 'whoosh': {
          // Soft cinema transition swoosh (filtered white noise sweep)
          const src = ctx.createBufferSource();
          src.buffer = this.getNoiseBuffer(ctx);
          const filter = ctx.createBiquadFilter();
          filter.type = 'bandpass';
          filter.frequency.setValueAtTime(240, now);
          filter.frequency.exponentialRampToValueAtTime(1400, now + 0.16);
          filter.frequency.exponentialRampToValueAtTime(320, now + 0.36);
          filter.Q.value = 1.4;
          const gain = ctx.createGain();
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.065, now + 0.12);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
          src.connect(filter).connect(gain).connect(ctx.destination);
          src.start(now);
          src.stop(now + 0.4);
          break;
        }

        case 'carArrive': {
          // Futuristic EV hum glide settling to a smooth stop
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(190, now);
          osc.frequency.exponentialRampToValueAtTime(72, now + 0.55);
          const gain = ctx.createGain();
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.06, now + 0.08);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
          osc.connect(gain).connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.6);
          break;
        }

        case 'waterSlam': {
          // Punchy low impact thud + crisp pressurized water hiss
          const thud = ctx.createOscillator();
          thud.type = 'triangle';
          thud.frequency.setValueAtTime(150, now);
          thud.frequency.exponentialRampToValueAtTime(42, now + 0.16);
          const thudGain = ctx.createGain();
          thudGain.gain.setValueAtTime(0.11, now);
          thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
          thud.connect(thudGain).connect(ctx.destination);
          thud.start(now);
          thud.stop(now + 0.2);

          const spray = ctx.createBufferSource();
          spray.buffer = this.getNoiseBuffer(ctx);
          const hp = ctx.createBiquadFilter();
          hp.type = 'highpass';
          hp.frequency.setValueAtTime(1800, now);
          const sg = ctx.createGain();
          sg.gain.setValueAtTime(0.001, now + 0.04);
          sg.gain.linearRampToValueAtTime(0.055, now + 0.12);
          sg.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
          spray.connect(hp).connect(sg).connect(ctx.destination);
          spray.start(now + 0.04);
          spray.stop(now + 0.55);
          break;
        }

        case 'balloonLift': {
          // Airy ascending harmonic shimmer
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(340, now);
          osc.frequency.exponentialRampToValueAtTime(760, now + 0.34);
          const gain = ctx.createGain();
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.06, now + 0.09);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
          osc.connect(gain).connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.4);
          break;
        }

        case 'electricFlash': {
          // Bright harmonic spark + subtle electric crackle
          const osc = ctx.createOscillator();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(880, now);
          osc.frequency.exponentialRampToValueAtTime(1760, now + 0.14);
          const lp = ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(2400, now);
          const gain = ctx.createGain();
          gain.gain.setValueAtTime(0.055, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
          osc.connect(lp).connect(gain).connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.3);
          break;
        }

        case 'berrySplat': {
          // Playful juicy pitch-drop pop
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(360, now);
          osc.frequency.exponentialRampToValueAtTime(92, now + 0.14);
          const gain = ctx.createGain();
          gain.gain.setValueAtTime(0.095, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
          osc.connect(gain).connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.18);
          break;
        }

        case 'trunkPop': {
          // Crisp latch pop + low bounce
          const pop = ctx.createOscillator();
          pop.type = 'triangle';
          pop.frequency.setValueAtTime(220, now);
          pop.frequency.exponentialRampToValueAtTime(58, now + 0.18);
          const gain = ctx.createGain();
          gain.gain.setValueAtTime(0.11, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
          pop.connect(gain).connect(ctx.destination);
          pop.start(now);
          pop.stop(now + 0.24);
          break;
        }

        case 'badgeStamp': {
          // Clean Apple-like crystal confirmation ping
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(660, now);
          osc.frequency.setValueAtTime(990, now + 0.055);
          const gain = ctx.createGain();
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.05, now + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
          osc.connect(gain).connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.26);
          break;
        }

        case 'recallCorrect': {
          // Uplifting major triad sparkle
          [523.25, 659.25, 783.99].forEach((freq, i) => {
            const o = ctx.createOscillator();
            o.type = 'sine';
            o.frequency.setValueAtTime(freq, now + i * 0.055);
            const g = ctx.createGain();
            g.gain.setValueAtTime(0.001, now + i * 0.055);
            g.gain.linearRampToValueAtTime(0.065, now + i * 0.055 + 0.02);
            g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.28);
            o.connect(g).connect(ctx.destination);
            o.start(now + i * 0.055);
            o.stop(now + i * 0.055 + 0.3);
          });
          break;
        }

        case 'recallWrong': {
          // Gentle soft muted tone
          const o = ctx.createOscillator();
          o.type = 'sine';
          o.frequency.setValueAtTime(240, now);
          o.frequency.exponentialRampToValueAtTime(185, now + 0.18);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.055, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
          o.connect(g).connect(ctx.destination);
          o.start(now);
          o.stop(now + 0.22);
          break;
        }
      }
    } catch {
      // Never throw if audio context fails
    }
  }
}

export const cinemaSfx = new CinemaSoundEngine();
