// Đường dẫn file nhạc nền mặc định đặt trong thư mục `public/music/` (ví dụ: `public/music/noel-12a8.mp3`).
// Nếu file chưa tồn tại hoặc không tải được, ứng dụng tự động dùng giai điệu Web Audio API tích hợp sẵn (hoạt động offline).
export const DEFAULT_MUSIC_URL = '/music/noel-12a8.mp3';

interface MelodyNote {
  freq: number;
  beats: number;
  bassFreq?: number;
}

const NOTE: Record<string, number> = {
  REST: 0,
  C3: 130.81,
  D3: 146.83,
  E3: 164.81,
  F3: 174.61,
  G3: 196.0,
  A3: 220.0,
  B3: 246.94,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
};

// Built-in festive holiday chimes: Jingle Bells + We Wish You a Merry Christmas
const MELODY_SEQUENCE: MelodyNote[] = [
  // Jingle Bells chorus
  { freq: NOTE.E4, beats: 1, bassFreq: NOTE.C3 },
  { freq: NOTE.E4, beats: 1 },
  { freq: NOTE.E4, beats: 2 },
  { freq: NOTE.E4, beats: 1, bassFreq: NOTE.C3 },
  { freq: NOTE.E4, beats: 1 },
  { freq: NOTE.E4, beats: 2 },
  { freq: NOTE.E4, beats: 1, bassFreq: NOTE.G3 },
  { freq: NOTE.G4, beats: 1 },
  { freq: NOTE.C4, beats: 1.5, bassFreq: NOTE.C3 },
  { freq: NOTE.D4, beats: 0.5 },
  { freq: NOTE.E4, beats: 3 },
  { freq: NOTE.REST, beats: 1 },

  { freq: NOTE.F4, beats: 1, bassFreq: NOTE.F3 },
  { freq: NOTE.F4, beats: 1 },
  { freq: NOTE.F4, beats: 1.5 },
  { freq: NOTE.F4, beats: 0.5 },
  { freq: NOTE.F4, beats: 1, bassFreq: NOTE.C3 },
  { freq: NOTE.E4, beats: 1 },
  { freq: NOTE.E4, beats: 1 },
  { freq: NOTE.E4, beats: 0.5 },
  { freq: NOTE.E4, beats: 0.5 },
  { freq: NOTE.E4, beats: 1, bassFreq: NOTE.G3 },
  { freq: NOTE.D4, beats: 1 },
  { freq: NOTE.D4, beats: 1 },
  { freq: NOTE.E4, beats: 1 },
  { freq: NOTE.D4, beats: 2, bassFreq: NOTE.G3 },
  { freq: NOTE.G4, beats: 2 },

  { freq: NOTE.E4, beats: 1, bassFreq: NOTE.C3 },
  { freq: NOTE.E4, beats: 1 },
  { freq: NOTE.E4, beats: 2 },
  { freq: NOTE.E4, beats: 1, bassFreq: NOTE.C3 },
  { freq: NOTE.E4, beats: 1 },
  { freq: NOTE.E4, beats: 2 },
  { freq: NOTE.E4, beats: 1, bassFreq: NOTE.G3 },
  { freq: NOTE.G4, beats: 1 },
  { freq: NOTE.C4, beats: 1.5, bassFreq: NOTE.C3 },
  { freq: NOTE.D4, beats: 0.5 },
  { freq: NOTE.E4, beats: 3 },
  { freq: NOTE.REST, beats: 1 },

  { freq: NOTE.F4, beats: 1, bassFreq: NOTE.F3 },
  { freq: NOTE.F4, beats: 1 },
  { freq: NOTE.F4, beats: 1.5 },
  { freq: NOTE.F4, beats: 0.5 },
  { freq: NOTE.F4, beats: 1, bassFreq: NOTE.C3 },
  { freq: NOTE.E4, beats: 1 },
  { freq: NOTE.E4, beats: 1 },
  { freq: NOTE.E4, beats: 0.5 },
  { freq: NOTE.E4, beats: 0.5 },
  { freq: NOTE.G4, beats: 1, bassFreq: NOTE.G3 },
  { freq: NOTE.G4, beats: 1 },
  { freq: NOTE.F4, beats: 1 },
  { freq: NOTE.D4, beats: 1 },
  { freq: NOTE.C4, beats: 3, bassFreq: NOTE.C3 },
  { freq: NOTE.REST, beats: 1 },

  // We Wish You a Merry Christmas
  { freq: NOTE.G4, beats: 1, bassFreq: NOTE.C3 },
  { freq: NOTE.C5, beats: 1, bassFreq: NOTE.E3 },
  { freq: NOTE.C5, beats: 0.5 },
  { freq: NOTE.D5, beats: 0.5 },
  { freq: NOTE.C5, beats: 0.5 },
  { freq: NOTE.B4, beats: 0.5 },
  { freq: NOTE.A4, beats: 1, bassFreq: NOTE.F3 },
  { freq: NOTE.A4, beats: 1 },

  { freq: NOTE.A4, beats: 1, bassFreq: NOTE.D3 },
  { freq: NOTE.D5, beats: 1 },
  { freq: NOTE.D5, beats: 0.5 },
  { freq: NOTE.E5, beats: 0.5 },
  { freq: NOTE.D5, beats: 0.5 },
  { freq: NOTE.C5, beats: 0.5 },
  { freq: NOTE.B4, beats: 1, bassFreq: NOTE.G3 },
  { freq: NOTE.G4, beats: 1 },

  { freq: NOTE.G4, beats: 1, bassFreq: NOTE.E3 },
  { freq: NOTE.E5, beats: 1 },
  { freq: NOTE.E5, beats: 0.5 },
  { freq: NOTE.F5, beats: 0.5 },
  { freq: NOTE.E5, beats: 0.5 },
  { freq: NOTE.D5, beats: 0.5 },
  { freq: NOTE.C5, beats: 1, bassFreq: NOTE.A3 },
  { freq: NOTE.A4, beats: 1 },

  { freq: NOTE.G4, beats: 0.5, bassFreq: NOTE.F3 },
  { freq: NOTE.G4, beats: 0.5 },
  { freq: NOTE.A4, beats: 1, bassFreq: NOTE.D3 },
  { freq: NOTE.D5, beats: 1, bassFreq: NOTE.G3 },
  { freq: NOTE.B4, beats: 1 },
  { freq: NOTE.C5, beats: 2.5, bassFreq: NOTE.C3 },
  { freq: NOTE.REST, beats: 1.5 },
];

export class ChristmasMusicBox {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private delayNode: DelayNode | null = null;
  private delayGain: GainNode | null = null;
  private schedulerId: number | null = null;
  private isPlaying = false;
  private isMuted = false;
  private noteIndex = 0;
  private nextNoteTime = 0;
  private readonly beatDuration = 0.44;

  // MP3 audio support (DEFAULT_MUSIC_URL or user-picked MP3) with automatic Web Audio fallback
  private audioEl: HTMLAudioElement | null = null;
  private activeMp3Url: string = '';
  private customObjectUrl: string | null = null;
  private defaultUrlChecked = false;
  private defaultUrlAvailable = false;

  private ensureContext(): boolean {
    if (typeof window === 'undefined') return false;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return false;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : 0.34;

      this.delayNode = this.ctx.createDelay(1.0);
      this.delayNode.delayTime.value = 0.28;

      this.delayGain = this.ctx.createGain();
      this.delayGain.gain.value = 0.22;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 2600;

      this.masterGain.connect(this.ctx.destination);
      this.masterGain.connect(this.delayNode);
      this.delayNode.connect(filter);
      filter.connect(this.delayGain);
      this.delayGain.connect(this.ctx.destination);
    }
    return true;
  }

  private async checkDefaultMusicAvailable(): Promise<boolean> {
    if (this.defaultUrlChecked) return this.defaultUrlAvailable;
    this.defaultUrlChecked = true;
    const url = DEFAULT_MUSIC_URL.trim();
    if (!url) {
      this.defaultUrlAvailable = false;
      return false;
    }
    try {
      const res = await fetch(url, { method: 'HEAD' });
      const contentType = res.headers.get('content-type') || '';
      this.defaultUrlAvailable =
        res.ok &&
        (contentType.startsWith('audio/') ||
          contentType === 'application/octet-stream');
    } catch {
      this.defaultUrlAvailable = false;
    }
    return this.defaultUrlAvailable;
  }

  public setCustomAudioFile(file: File | null): string | null {
    if (this.customObjectUrl) {
      URL.revokeObjectURL(this.customObjectUrl);
      this.customObjectUrl = null;
    }
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl = null;
    }

    if (!file) {
      this.activeMp3Url = '';
      if (this.isPlaying) {
        this.start(true);
      }
      return null;
    }

    const url = URL.createObjectURL(file);
    this.customObjectUrl = url;
    this.activeMp3Url = url;

    if (this.isPlaying) {
      this.start(true);
    }
    return file.name;
  }

  public hasStarted(): boolean {
    return this.isPlaying;
  }

  public async tryAutoplay(): Promise<boolean> {
    if (this.isPlaying) return true;

    const mp3ToUse = await this.resolveMp3Source();
    if (mp3ToUse) {
      try {
        await this.startHtmlAudio(mp3ToUse, false);
        this.isPlaying = true;
        return true;
      } catch {
        return false;
      }
    }

    if (!this.ensureContext() || !this.ctx) return false;
    try {
      if (this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }
      if ((this.ctx.state as string) === 'running') {
        this.startWebAudioLoop(true);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  private async resolveMp3Source(): Promise<string> {
    if (this.activeMp3Url) return this.activeMp3Url;
    const hasDefault = await this.checkDefaultMusicAvailable();
    return hasDefault ? DEFAULT_MUSIC_URL.trim() : '';
  }

  public start(resetPosition = true): void {
    this.isPlaying = true;
    void this.resolveMp3Source().then((mp3Url) => {
      if (!this.isPlaying) return;
      if (mp3Url) {
        this.stopScheduler();
        this.startHtmlAudio(mp3Url, resetPosition).catch(() => {
          this.startWebAudioLoop(resetPosition);
        });
      } else {
        this.startWebAudioLoop(resetPosition);
      }
    });
  }

  private async startHtmlAudio(
    srcUrl: string,
    resetPosition: boolean
  ): Promise<void> {
    if (!this.audioEl || this.audioEl.src !== srcUrl) {
      if (this.audioEl) {
        this.audioEl.pause();
      }
      const el = new Audio(srcUrl);
      el.loop = true;
      el.volume = this.isMuted ? 0 : 0.55;
      el.muted = this.isMuted;
      this.audioEl = el;
    }
    if (resetPosition) {
      this.audioEl.currentTime = 0;
    }
    await this.audioEl.play();
  }

  private startWebAudioLoop(resetPosition = true): void {
    if (!this.ensureContext() || !this.ctx) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    this.stopScheduler();
    if (resetPosition) {
      this.noteIndex = 0;
    }
    this.isPlaying = true;
    this.nextNoteTime = this.ctx.currentTime + 0.08;
    this.startScheduler();
  }

  public pause(): void {
    this.isPlaying = false;
    this.stopScheduler();
    if (this.audioEl) {
      this.audioEl.pause();
    }
    if (this.ctx && this.ctx.state === 'running') {
      void this.ctx.suspend();
    }
  }

  public resume(): void {
    if (this.audioEl && (this.activeMp3Url || this.defaultUrlAvailable)) {
      this.isPlaying = true;
      this.audioEl.play().catch(() => {
        this.startWebAudioLoop(false);
      });
      return;
    }

    if (!this.ctx) {
      this.start(false);
      return;
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (!this.isPlaying) {
      this.isPlaying = true;
      this.nextNoteTime = this.ctx.currentTime + 0.06;
      this.startScheduler();
    }
  }

  public stop(): void {
    this.isPlaying = false;
    this.stopScheduler();
    this.noteIndex = 0;
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.currentTime = 0;
    }
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.audioEl) {
      this.audioEl.muted = muted;
      this.audioEl.volume = muted ? 0 : 0.55;
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        muted ? 0 : 0.34,
        this.ctx.currentTime,
        0.04
      );
    }
  }

  public dispose(): void {
    this.stop();
    if (this.customObjectUrl) {
      URL.revokeObjectURL(this.customObjectUrl);
      this.customObjectUrl = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
    }
  }

  private startScheduler(): void {
    this.schedulerId = window.setInterval(() => {
      this.scheduleAhead();
    }, 60);
    this.scheduleAhead();
  }

  private stopScheduler(): void {
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
  }

  private scheduleAhead(): void {
    if (!this.isPlaying || !this.ctx || !this.masterGain) return;
    const lookahead = 0.22;

    while (this.nextNoteTime < this.ctx.currentTime + lookahead) {
      const note = MELODY_SEQUENCE[this.noteIndex];
      const durationSec = note.beats * this.beatDuration;

      if (note.freq > 0) {
        this.playBellNote(
          note.freq,
          this.nextNoteTime,
          Math.max(0.75, durationSec * 1.4),
          0.24
        );
      }
      if (note.bassFreq && note.bassFreq > 0) {
        this.playBellNote(note.bassFreq, this.nextNoteTime, 1.35, 0.09);
      }

      this.nextNoteTime += durationSec;
      this.noteIndex = (this.noteIndex + 1) % MELODY_SEQUENCE.length;
    }
  }

  private playBellNote(
    freq: number,
    startTime: number,
    duration: number,
    volume: number
  ): void {
    if (!this.ctx || !this.masterGain) return;

    const osc1 = this.ctx.createOscillator();
    const gain1 = this.ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, startTime);

    gain1.gain.setValueAtTime(0.0001, startTime);
    gain1.gain.exponentialRampToValueAtTime(volume, startTime + 0.012);
    gain1.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc1.connect(gain1);
    gain1.connect(this.masterGain);
    osc1.start(startTime);
    osc1.stop(startTime + duration + 0.05);

    const osc2 = this.ctx.createOscillator();
    const gain2 = this.ctx.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, startTime);

    gain2.gain.setValueAtTime(0.0001, startTime);
    gain2.gain.exponentialRampToValueAtTime(volume * 0.22, startTime + 0.008);
    gain2.gain.exponentialRampToValueAtTime(0.0001, startTime + duration * 0.35);

    osc2.connect(gain2);
    gain2.connect(this.masterGain);
    osc2.start(startTime);
    osc2.stop(startTime + duration * 0.4);
  }
}
