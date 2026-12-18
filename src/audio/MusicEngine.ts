import { MusicTrack } from '../types/game';

/**
 * Polyphonic Web Audio Fantasy Music Synthesizer & SFX Engine.
 * - Strictly respects browser autoplay policies (starts only after user gesture).
 * - Single AudioContext, zero overlapping tracks, smooth fade-in / fade-out transitions.
 */
class MusicAndSfxEngine {
  private ctx: AudioContext | null = null;
  private musicMasterGain: GainNode | null = null;
  private sfxMasterGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;

  private currentTrack: MusicTrack | null = null;
  private schedulerTimer: number | null = null;
  private stepIndex = 0;
  private isPlayingState = false;
  private musicVolume = 0.55;
  private sfxVolume = 0.75;
  private musicMuted = false;
  private sfxMuted = false;
  private userUnlocked = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.musicMasterGain = this.ctx.createGain();
      this.musicMasterGain.gain.value = 0;
      this.musicMasterGain.connect(this.ctx.destination);

      this.sfxMasterGain = this.ctx.createGain();
      this.sfxMasterGain.gain.value = this.sfxMuted ? 0 : this.sfxVolume;
      this.sfxMasterGain.connect(this.ctx.destination);

      this.reverbNode = this.buildConvolverReverb(this.ctx);
      if (this.reverbNode && this.musicMasterGain) {
        const wetGain = this.ctx.createGain();
        wetGain.gain.value = 0.34;
        this.reverbNode.connect(wetGain);
        wetGain.connect(this.musicMasterGain);
      }
    }
    return this.ctx;
  }

  private buildConvolverReverb(ctx: AudioContext): ConvolverNode {
    const length = Math.floor(ctx.sampleRate * 1.9);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2.4);
      }
    }
    const convolver = ctx.createConvolver();
    convolver.buffer = impulse;
    return convolver;
  }

  public unlockFromGesture(): void {
    this.userUnlocked = true;
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume();
    }
  }

  public setVolumes(musicVol: number, sfxVol: number, musicMuted: boolean, sfxMuted: boolean): void {
    this.musicVolume = Math.max(0, Math.min(1, musicVol));
    this.sfxVolume = Math.max(0, Math.min(1, sfxVol));
    this.musicMuted = musicMuted;
    this.sfxMuted = sfxMuted;

    if (this.ctx && this.musicMasterGain) {
      const now = this.ctx.currentTime;
      const target = this.isPlayingState && !this.musicMuted ? this.musicVolume : 0;
      this.musicMasterGain.gain.cancelScheduledValues(now);
      this.musicMasterGain.gain.setTargetAtTime(target, now, 0.12);
    }
    if (this.ctx && this.sfxMasterGain) {
      this.sfxMasterGain.gain.setTargetAtTime(
        this.sfxMuted ? 0 : this.sfxVolume,
        this.ctx.currentTime,
        0.04
      );
    }
  }

  public async playTrack(track: MusicTrack, forceStart = false): Promise<void> {
    if (forceStart) {
      this.unlockFromGesture();
    }
    if (!this.userUnlocked && !forceStart) {
      this.currentTrack = track;
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.musicMasterGain) return;
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        return;
      }
    }

    // Smooth fade-out if another track was playing
    if (this.currentTrack && this.currentTrack.id === track.id && this.isPlayingState) {
      return;
    }

    this.stopScheduler();
    const now = ctx.currentTime;
    this.musicMasterGain.gain.cancelScheduledValues(now);
    this.musicMasterGain.gain.setValueAtTime(this.musicMasterGain.gain.value, now);
    this.musicMasterGain.gain.linearRampToValueAtTime(0.0001, now + 0.25);

    this.currentTrack = track;
    this.stepIndex = 0;
    this.isPlayingState = true;

    const fadeTarget = this.musicMuted ? 0 : this.musicVolume;
    this.musicMasterGain.gain.linearRampToValueAtTime(fadeTarget, now + 0.85);

    const stepMs = (60 / track.bpm / 2) * 1000; // eighth-note pulse
    this.triggerMusicalStep(track);
    this.schedulerTimer = window.setInterval(() => {
      if (this.isPlayingState && this.currentTrack) {
        this.triggerMusicalStep(this.currentTrack);
      }
    }, stepMs);
  }

  public pause(): void {
    this.isPlayingState = false;
    this.stopScheduler();
    if (this.ctx && this.musicMasterGain) {
      const now = this.ctx.currentTime;
      this.musicMasterGain.gain.cancelScheduledValues(now);
      this.musicMasterGain.gain.linearRampToValueAtTime(0.0001, now + 0.3);
    }
  }

  public resume(track: MusicTrack): void {
    void this.playTrack(track, true);
  }

  private stopScheduler(): void {
    if (this.schedulerTimer !== null) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  private midiToFreq(midi: number): number {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  private triggerMusicalStep(track: MusicTrack): void {
    if (!this.ctx || !this.musicMasterGain) return;
    const now = this.ctx.currentTime;
    const step = this.stepIndex % 32;
    const bar = Math.floor(step / 8);
    const beatInBar = step % 8;
    this.stepIndex++;

    const chordDegree = track.progression[bar % track.progression.length];
    const scale = track.scaleIntervals;
    const rootMidi = track.rootMidi + scale[chordDegree % scale.length];

    // 1. Warm harmonic pad on downbeat of every bar
    if (beatInBar === 0) {
      const third = rootMidi + scale[(chordDegree + 2) % scale.length] - scale[chordDegree % scale.length];
      const fifth = rootMidi + 7;
      const padFreqs = [this.midiToFreq(rootMidi - 12), this.midiToFreq(third), this.midiToFreq(fifth)];
      const padDur = (60 / track.bpm) * 3.8;
      const padType: OscillatorType =
        track.category === 'epic-cinematic'
          ? 'sawtooth'
          : track.category === 'dark-mystery'
          ? 'triangle'
          : 'sine';

      padFreqs.forEach((f, idx) => {
        this.playVoice({
          freq: f,
          type: padType,
          gain: idx === 0 ? 0.14 : 0.085,
          attack: 0.35,
          release: padDur,
          cutoff: track.category === 'epic-cinematic' ? 1150 : 880,
          sendReverb: true,
        });
      });
    }

    // 2. Category-specific arpeggio / melody voice
    const arpPattern = [0, 2, 4, 6, 4, 2, 5, 3];
    const degOffset = arpPattern[beatInBar];
    const noteMidi = rootMidi + scale[(chordDegree + degOffset) % scale.length] + (beatInBar % 4 === 3 ? 12 : 0);

    if (track.category === 'magical-fantasy') {
      if (beatInBar % 2 === 0 || beatInBar === 5) {
        this.playVoice({
          freq: this.midiToFreq(noteMidi + 12),
          type: 'sine',
          gain: 0.11,
          attack: 0.015,
          release: 0.65,
          cutoff: 3200,
          sendReverb: true,
        });
      }
    } else if (track.category === 'adventure') {
      this.playVoice({
        freq: this.midiToFreq(noteMidi),
        type: 'triangle',
        gain: beatInBar % 2 === 0 ? 0.14 : 0.08,
        attack: 0.01,
        release: 0.32,
        cutoff: 2400,
        sendReverb: true,
      });
      if (beatInBar === 0 || beatInBar === 4) {
        this.playDrumPulse(now, 95, 0.18);
      }
    } else if (track.category === 'epic-cinematic') {
      if (beatInBar === 0 || beatInBar === 3 || beatInBar === 6) {
        this.playVoice({
          freq: this.midiToFreq(noteMidi - 12),
          type: 'sawtooth',
          gain: 0.11,
          attack: 0.05,
          release: 0.75,
          cutoff: 1350,
          sendReverb: true,
        });
      }
      if (beatInBar === 0 || beatInBar === 4) {
        this.playDrumPulse(now, 68, 0.28);
      }
    } else if (track.category === 'chill-dreamy') {
      if (beatInBar === 0 || beatInBar === 3 || beatInBar === 5) {
        this.playVoice({
          freq: this.midiToFreq(noteMidi + 12),
          type: 'sine',
          gain: 0.085,
          attack: 0.04,
          release: 1.15,
          cutoff: 1800,
          sendReverb: true,
        });
      }
    } else if (track.category === 'dark-mystery') {
      if (beatInBar % 3 === 0) {
        this.playVoice({
          freq: this.midiToFreq(noteMidi - 12),
          type: 'triangle',
          gain: 0.11,
          attack: 0.02,
          release: 0.9,
          cutoff: 950,
          sendReverb: true,
        });
      }
    }
  }

  private playVoice(opts: {
    freq: number;
    type: OscillatorType;
    gain: number;
    attack: number;
    release: number;
    cutoff: number;
    sendReverb: boolean;
  }): void {
    if (!this.ctx || !this.musicMasterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();

    osc.type = opts.type;
    osc.frequency.setValueAtTime(opts.freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(opts.cutoff, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(opts.gain, now + opts.attack);
    env.gain.exponentialRampToValueAtTime(0.0001, now + opts.attack + opts.release);

    osc.connect(filter);
    filter.connect(env);
    env.connect(this.musicMasterGain);
    if (opts.sendReverb && this.reverbNode) {
      env.connect(this.reverbNode);
    }

    osc.start(now);
    osc.stop(now + opts.attack + opts.release + 0.05);
  }

  private playDrumPulse(now: number, startFreq: number, amp: number): void {
    if (!this.ctx || !this.musicMasterGain) return;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.16);
    env.gain.setValueAtTime(amp, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(env);
    env.connect(this.musicMasterGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  // --- Gameplay & UI Sound Effects ---
  public playSfx(
    kind:
      | 'click'
      | 'jump'
      | 'doubleJump'
      | 'shard'
      | 'powerup'
      | 'hit'
      | 'shieldBreak'
      | 'portal'
      | 'dragonRoar'
      | 'victory'
  ): void {
    this.unlockFromGesture();
    if (this.sfxMuted || this.sfxVolume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxMasterGain) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const now = ctx.currentTime;
    const out = this.sfxMasterGain;

    const tone = (
      f1: number,
      f2: number,
      dur: number,
      type: OscillatorType = 'sine',
      gainVal = 0.22,
      delay = 0
    ) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f1, now + delay);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2), now + delay + dur);
      g.gain.setValueAtTime(0.0001, now + delay);
      g.gain.linearRampToValueAtTime(gainVal, now + delay + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
      osc.connect(g);
      g.connect(out);
      osc.start(now + delay);
      osc.stop(now + delay + dur + 0.02);
    };

    switch (kind) {
      case 'click':
        tone(680, 920, 0.06, 'sine', 0.12);
        break;
      case 'jump':
        tone(240, 520, 0.16, 'triangle', 0.22);
        break;
      case 'doubleJump':
        tone(380, 780, 0.18, 'sine', 0.22);
        tone(580, 1140, 0.2, 'triangle', 0.15, 0.05);
        break;
      case 'shard':
        tone(880, 1320, 0.12, 'sine', 0.18);
        tone(1320, 1760, 0.14, 'sine', 0.12, 0.04);
        break;
      case 'powerup':
        [523, 659, 784, 1046].forEach((f, idx) => tone(f, f * 1.05, 0.18, 'triangle', 0.16, idx * 0.055));
        break;
      case 'hit':
        tone(150, 42, 0.24, 'sawtooth', 0.3);
        break;
      case 'shieldBreak':
        tone(620, 190, 0.26, 'triangle', 0.25);
        break;
      case 'portal':
        tone(320, 960, 0.45, 'sine', 0.22);
        tone(480, 1280, 0.45, 'triangle', 0.16, 0.08);
        break;
      case 'dragonRoar':
        tone(130, 58, 0.55, 'sawtooth', 0.28);
        tone(195, 72, 0.5, 'triangle', 0.2, 0.06);
        break;
      case 'victory':
        [523, 659, 784, 1046, 1318].forEach((f, idx) =>
          tone(f, f, 0.35, 'triangle', 0.2, idx * 0.09)
        );
        break;
    }
  }
}

export const soundEngine = new MusicAndSfxEngine();
