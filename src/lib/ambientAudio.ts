export interface AmbientTrack {
  id: number;
  title: string;
  baseFreq: number;
  chordRatios: number[];
  filterHz: number;
}

export const AMBIENT_TRACKS: AmbientTrack[] = [
  {
    id: 1,
    title: '01. THERMAL FIELD',
    baseFreq: 65.41, // C2 deep obsidian sub-drone
    chordRatios: [1, 1.5, 2.0, 2.25, 3.0],
    filterHz: 520,
  },
  {
    id: 2,
    title: '02. PHOTON DRIFT',
    baseFreq: 73.42, // D2 ethereal open fifths
    chordRatios: [1, 1.5, 2.0, 2.667, 3.0],
    filterHz: 680,
  },
  {
    id: 3,
    title: '03. BLACKBODY HUM',
    baseFreq: 55.0, // A1 nocturnal containment space
    chordRatios: [1, 1.5, 2.0, 2.4, 3.0],
    filterHz: 420,
  },
];

/**
 * Featherlight procedural WebAudio ambient pad synthesizer.
 * Muted by default; starts only on explicit user click to respect browser autoplay policies.
 */
export class OpticalAmbientSynth {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private oscs: OscillatorNode[] = [];
  private lfo: OscillatorNode | null = null;
  private playing = false;
  private trackIndex = 0;

  public isPlaying() {
    return this.playing;
  }

  public getTrack() {
    return AMBIENT_TRACKS[this.trackIndex];
  }

  private teardownVoices() {
    for (const o of this.oscs) {
      try {
        o.stop();
        o.disconnect();
      } catch {
        // ignore already stopped
      }
    }
    this.oscs = [];
    if (this.lfo) {
      try {
        this.lfo.stop();
        this.lfo.disconnect();
      } catch {
        // ignore
      }
      this.lfo = null;
    }
  }

  private buildVoices(track: AmbientTrack) {
    if (!this.ctx || !this.filter) return;
    this.teardownVoices();
    const now = this.ctx.currentTime;
    this.filter.frequency.setTargetAtTime(track.filterHz, now, 0.6);

    track.chordRatios.forEach((ratio, idx) => {
      if (!this.ctx || !this.filter) return;
      const osc = this.ctx.createOscillator();
      const voiceGain = this.ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = track.baseFreq * ratio;
      osc.detune.value = (idx - 2) * 5.5;
      voiceGain.gain.value = idx === 0 ? 0.24 : 0.11 / (1 + idx * 0.35);
      osc.connect(voiceGain);
      voiceGain.connect(this.filter);
      osc.start(now);
      this.oscs.push(osc);
    });

    // Slow breathing filter sweep LFO
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.value = 0.085;
    lfoGain.gain.value = track.filterHz * 0.34;
    lfo.connect(lfoGain);
    lfoGain.connect(this.filter.frequency);
    lfo.start(now);
    this.lfo = lfo;
  }

  public start(index?: number) {
    if (typeof index === 'number') {
      this.trackIndex = ((index % AMBIENT_TRACKS.length) + AMBIENT_TRACKS.length) % AMBIENT_TRACKS.length;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.filter = this.ctx.createBiquadFilter();
      this.filter.type = 'lowpass';
      this.filter.Q.value = 1.8;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;

      this.filter.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    this.buildVoices(AMBIENT_TRACKS[this.trackIndex]);
    if (this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.16, now, 0.7);
    }
    this.playing = true;
  }

  public stop() {
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.35);
    }
    this.playing = false;
  }

  public toggle(): boolean {
    if (this.playing) {
      this.stop();
      return false;
    }
    this.start();
    return true;
  }

  public stepTrack(delta: number): AmbientTrack {
    this.trackIndex =
      ((this.trackIndex + delta) % AMBIENT_TRACKS.length + AMBIENT_TRACKS.length) %
      AMBIENT_TRACKS.length;
    const next = AMBIENT_TRACKS[this.trackIndex];
    if (this.playing) {
      this.buildVoices(next);
    }
    return next;
  }

  public dispose() {
    this.teardownVoices();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
