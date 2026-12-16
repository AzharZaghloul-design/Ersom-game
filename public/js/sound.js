"use strict";

/**
 * Pure Web Audio API synthesizer for magical space SFX and optional gentle ambient lullaby.
 * Events: join, tick, correct, turnEnd, win
 */
(function initSoundModule() {
  class SpaceSoundEngine {
    constructor() {
      this.ctx = null;
      this.sfxEnabled = true;
      this.musicEnabled = false;
      this._musicTimer = null;
      this._musicStep = 0;
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setSfxEnabled(val) {
      this.sfxEnabled = Boolean(val);
    }

    setMusicEnabled(val) {
      this.musicEnabled = Boolean(val);
      if (this.musicEnabled) {
        this.startAmbientMusic();
      } else {
        this.stopAmbientMusic();
      }
    }

    playTone(freq, duration, type = "sine", volume = 0.14, delay = 0) {
      if (!this.sfxEnabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playJoin() {
      this.playTone(523.25, 0.16, "triangle", 0.12, 0);
      this.playTone(659.25, 0.22, "sine", 0.13, 0.08);
    }

    playTick(urgent = false) {
      const freq = urgent ? 880 : 620;
      this.playTone(freq, 0.07, "triangle", urgent ? 0.12 : 0.06, 0);
    }

    playCorrect() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        this.playTone(n, 0.24, "sine", 0.14, idx * 0.065);
      });
    }

    playTurnEnd() {
      this.playTone(587.33, 0.22, "triangle", 0.12, 0);
      this.playTone(493.88, 0.24, "triangle", 0.11, 0.12);
      this.playTone(392.0, 0.34, "sine", 0.12, 0.24);
    }

    playWin() {
      const fanfare = [523.25, 659.25, 783.99, 659.25, 1046.5, 1318.5];
      const times = [0, 0.1, 0.2, 0.32, 0.42, 0.56];
      fanfare.forEach((freq, i) => {
        this.playTone(freq, 0.32, "triangle", 0.15, times[i]);
      });
    }

    startAmbientMusic() {
      if (this._musicTimer) return;
      const scale = [261.63, 329.63, 392.0, 493.88, 523.25, 392.0, 329.63, 293.66];
      const playNote = () => {
        if (!this.musicEnabled) return;
        const ctx = this.ensureContext();
        if (!ctx) return;

        const freq = scale[this._musicStep % scale.length];
        this._musicStep += 1;

        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.035, now + 0.35);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + 1.9);
      };

      playNote();
      this._musicTimer = setInterval(playNote, 1500);
    }

    stopAmbientMusic() {
      if (this._musicTimer) {
        clearInterval(this._musicTimer);
        this._musicTimer = null;
      }
    }
  }

  window.SpaceSound = new SpaceSoundEngine();
})();
