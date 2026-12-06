/**
 * Controlador de som de fundo (áudio ambiente).
 * - Usa as 3 faixas .wav locais em ./audio/ (Cabra, Galo, Borboleta) sem depender de internet.
 * - Suporta modo "auto" (muda suavemente conforme o tema ativo) ou faixa fixa.
 * - Suporta link personalizado (.mp3 / .ogg / .wav) configurado pelos admins no Painel Admin.
 * - Faz fade-in / fade-out suave e salva preferências no localStorage.
 * - Fallback Web Audio API caso o navegador não carregue o arquivo.
 */

import { AMBIENT_TRACKS } from './data.js';
import { isSafeMediaUrl, resolveAssetUrl } from './utils.js';

const STORAGE_KEY = 'trio_audio_prefs_v1';

class BackgroundAudioController {
  constructor() {
    this.audioEl = null;
    this.listeners = new Set();
    this.fadeTimer = null;
    this.currentTheme = 'cabra';
    this.customUrl = '';
    this.customName = 'Trilha personalizada do blog';
    this.isPlaying = false;
    this.isLoading = false;
    this.pendingAutoResume = false;
    this.lastError = '';
    this.loadedSrc = '';

    // Fallback Web Audio caso algum ambiente bloqueie <audio>
    this.ctx = null;
    this.synthGain = null;
    this.synthOscs = [];
    this.usingSynth = false;

    const saved = this._loadPrefs();
    this.mode = saved.mode || 'auto'; // 'auto' | 'cabra' | 'galo' | 'borboleta' | 'custom'
    this.volume = typeof saved.volume === 'number' ? Math.min(1, Math.max(0, saved.volume)) : 0.38;
    this.muted = Boolean(saved.muted);
    this.wantPlay = Boolean(saved.wantPlay);
  }

  _loadPrefs() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  _savePrefs() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          mode: this.mode,
          volume: this.volume,
          muted: this.muted,
          wantPlay: this.wantPlay,
        })
      );
    } catch {
      /* ignore */
    }
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  _emit() {
    const snap = this.getState();
    this.listeners.forEach((fn) => fn(snap));
  }

  init(audioEl, { themeKey = 'cabra', customUrl = '', customName = '' } = {}) {
    this.audioEl = audioEl;
    this.currentTheme = themeKey || 'cabra';
    this.customUrl = customUrl || '';
    this.customName = customName || 'Trilha personalizada do blog';

    if (this.audioEl) {
      this.audioEl.loop = true;
      this.audioEl.volume = 0;

      this.audioEl.addEventListener('playing', () => {
        this.isPlaying = true;
        this.isLoading = false;
        this.lastError = '';
        this._emit();
      });

      this.audioEl.addEventListener('pause', () => {
        if (!this.usingSynth) {
          this.isPlaying = false;
          this.isLoading = false;
          this._emit();
        }
      });

      this.audioEl.addEventListener('error', () => {
        if (this.wantPlay && this.isPlaying) {
          this.lastError = 'Arquivo de áudio indisponível — usando sintetizador local.';
          this._startSynthFallback();
        } else {
          this.isLoading = false;
          this._emit();
        }
      });
    }

    // Se o usuário já tinha deixado o som ligado antes, prepara retomada no primeiro clique/toque
    if (this.wantPlay) {
      this.pendingAutoResume = true;
      const resume = () => {
        if (this.pendingAutoResume && this.wantPlay && !this.isPlaying) {
          this.pendingAutoResume = false;
          this.play({ silentFail: true });
        }
        window.removeEventListener('pointerdown', resume);
        window.removeEventListener('keydown', resume);
      };
      window.addEventListener('pointerdown', resume, { once: true, passive: true });
      window.addEventListener('keydown', resume, { once: true, passive: true });
    }
  }

  getActiveTrackInfo() {
    if (this.mode === 'custom' && this.customUrl && isSafeMediaUrl(this.customUrl)) {
      return {
        id: 'custom',
        label: this.customName || 'Trilha personalizada',
        subtitle: 'Áudio configurado pelos admins',
        src: resolveAssetUrl(this.customUrl),
      };
    }
    const key = this.mode === 'auto' ? this.currentTheme : this.mode;
    return AMBIENT_TRACKS[key] || AMBIENT_TRACKS.cabra;
  }

  getState() {
    const track = this.getActiveTrackInfo();
    return {
      isPlaying: this.isPlaying,
      isLoading: this.isLoading,
      mode: this.mode,
      volume: this.volume,
      muted: this.muted,
      wantPlay: this.wantPlay,
      pendingAutoResume: this.pendingAutoResume,
      usingSynth: this.usingSynth,
      lastError: this.lastError,
      hasCustomTrack: Boolean(this.customUrl && isSafeMediaUrl(this.customUrl)),
      customName: this.customName,
      track,
    };
  }

  updateConfig({ themeKey, customUrl, customName } = {}, { silent = false } = {}) {
    const prevTrack = this.getActiveTrackInfo().src;
    const prevTheme = this.currentTheme;
    const prevCustomUrl = this.customUrl;
    const prevCustomName = this.customName;

    if (themeKey) this.currentTheme = themeKey;
    if (typeof customUrl === 'string') this.customUrl = customUrl.trim();
    if (typeof customName === 'string' && customName.trim()) this.customName = customName.trim();

    if (this.mode === 'custom' && (!this.customUrl || !isSafeMediaUrl(this.customUrl))) {
      this.mode = 'auto';
      this._savePrefs();
    }

    const nextTrack = this.getActiveTrackInfo().src;
    const changed =
      prevTheme !== this.currentTheme ||
      prevCustomUrl !== this.customUrl ||
      prevCustomName !== this.customName ||
      prevTrack !== nextTrack;

    if (prevTrack !== nextTrack && this.isPlaying) {
      this._switchTrackSmoothly();
    } else if (changed && !silent) {
      this._emit();
    }
  }

  setMode(newMode) {
    if (newMode === 'custom' && (!this.customUrl || !isSafeMediaUrl(this.customUrl))) return;
    this.mode = newMode;
    this._savePrefs();
    if (this.isPlaying) {
      this._switchTrackSmoothly();
    } else {
      this.loadedSrc = '';
      this._emit();
    }
  }

  setVolume(val) {
    this.volume = Math.min(1, Math.max(0, Number(val) || 0));
    if (this.volume > 0 && this.muted) this.muted = false;
    this._savePrefs();
    this._applyVolumeImmediate();
    this._emit();
  }

  toggleMute() {
    this.muted = !this.muted;
    this._savePrefs();
    this._applyVolumeImmediate();
    this._emit();
  }

  async toggle() {
    if (this.isPlaying) {
      this.pause();
    } else {
      await this.play();
    }
  }

  _targetVolume() {
    return this.muted ? 0 : this.volume;
  }

  _applyVolumeImmediate() {
    clearInterval(this.fadeTimer);
    const target = this._targetVolume();
    if (this.audioEl && !this.usingSynth) {
      this.audioEl.volume = target;
    }
    if (this.synthGain && this.ctx) {
      this.synthGain.gain.setTargetAtTime(target * 0.14, this.ctx.currentTime, 0.08);
    }
  }

  _fadeAudioTo(target, durationMs = 450, onDone) {
    clearInterval(this.fadeTimer);
    if (!this.audioEl) {
      if (onDone) onDone();
      return;
    }
    const start = this.audioEl.volume;
    const diff = target - start;
    const steps = Math.max(1, Math.round(durationMs / 25));
    let step = 0;
    this.fadeTimer = setInterval(() => {
      step += 1;
      const ratio = step / steps;
      this.audioEl.volume = Math.min(1, Math.max(0, start + diff * ratio));
      if (step >= steps) {
        clearInterval(this.fadeTimer);
        this.audioEl.volume = Math.min(1, Math.max(0, target));
        if (onDone) onDone();
      }
    }, 25);
  }

  async _switchTrackSmoothly() {
    if (this.usingSynth) {
      this._stopSynth();
      this._startSynthFallback();
      return;
    }
    this._fadeAudioTo(0, 260, () => {
      this.loadedSrc = '';
      this.play({ silentFail: true });
    });
  }

  async play({ silentFail = false } = {}) {
    this.wantPlay = true;
    this.pendingAutoResume = false;
    this.lastError = '';
    this._savePrefs();
    this._stopSynth();

    if (!this.audioEl) {
      this._startSynthFallback();
      return true;
    }

    const track = this.getActiveTrackInfo();
    if (this.loadedSrc !== track.src) {
      this.audioEl.src = track.src;
      this.loadedSrc = track.src;
      this.audioEl.load();
    }

    this.isLoading = true;
    this.audioEl.volume = 0;
    this._emit();

    try {
      await this.audioEl.play();
      this.isPlaying = true;
      this.isLoading = false;
      this._fadeAudioTo(this._targetVolume(), 500);
      this._emit();
      return true;
    } catch (err) {
      this.isLoading = false;
      if (err && err.name === 'NotAllowedError') {
        this.isPlaying = false;
        this.pendingAutoResume = true;
        if (!silentFail) {
          this.lastError = 'Clique novamente no botão de som para liberar o áudio no navegador.';
        }
        this._emit();
        return false;
      }
      // Se o arquivo falhar (ex.: link externo com bloqueio), cai no sintetizador suave
      this.lastError = 'Usando som ambiente gerado localmente.';
      this._startSynthFallback();
      return true;
    }
  }

  pause() {
    this.wantPlay = false;
    this.pendingAutoResume = false;
    this._savePrefs();

    if (this.usingSynth) {
      this._stopSynth();
      this.isPlaying = false;
      this._emit();
      return;
    }

    if (this.audioEl && !this.audioEl.paused) {
      this._fadeAudioTo(0, 280, () => {
        if (this.audioEl) this.audioEl.pause();
        this.isPlaying = false;
        this._emit();
      });
    } else {
      this.isPlaying = false;
      this._emit();
    }
  }

  _startSynthFallback() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) {
        this.isPlaying = false;
        this._emit();
        return;
      }
      if (!this.ctx) this.ctx = new AudioCtx();
      if (this.ctx.state === 'suspended') this.ctx.resume();

      const chords = {
        cabra: [110, 164.81, 220, 261.63, 329.63],
        galo: [73.42, 146.83, 185, 220, 277.18],
        borboleta: [87.31, 130.81, 174.61, 207.65, 261.63],
      };
      const key = this.mode === 'auto' ? this.currentTheme : this.mode;
      const freqs = chords[key] || chords.cabra;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 520;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
      gain.gain.linearRampToValueAtTime(this._targetVolume() * 0.14, this.ctx.currentTime + 0.6);

      filter.connect(gain);
      gain.connect(this.ctx.destination);

      this.synthOscs = freqs.map((f, i) => {
        const osc = this.ctx.createOscillator();
        const oGain = this.ctx.createGain();
        osc.type = i === 0 ? 'sine' : 'triangle';
        osc.frequency.value = f;
        osc.detune.value = (i % 2 === 0 ? 1 : -1) * (i * 2.2);
        oGain.gain.value = i === 0 ? 0.4 : 0.16;
        osc.connect(oGain);
        oGain.connect(filter);
        osc.start();
        return osc;
      });
      this.synthGain = gain;
      this.usingSynth = true;
      this.isPlaying = true;
      this.isLoading = false;
      this._emit();
    } catch {
      this.isPlaying = false;
      this.isLoading = false;
      this._emit();
    }
  }

  _stopSynth() {
    if (this.synthOscs.length) {
      this.synthOscs.forEach((o) => {
        try {
          o.stop();
          o.disconnect();
        } catch {
          /* ignore */
        }
      });
      this.synthOscs = [];
    }
    if (this.synthGain) {
      try {
        this.synthGain.disconnect();
      } catch {
        /* ignore */
      }
      this.synthGain = null;
    }
    this.usingSynth = false;
  }
}

export const bgAudio = new BackgroundAudioController();
