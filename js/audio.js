/**
 * Pavogta žvaigždė – Lengvas garso modulis (Web Audio API).
 * Nereikalauja jokių išorinių garso failų ir saugiai veikia net jei naršyklė blokuoja garsą.
 */
(function (global) {
  'use strict';

  const StolenStar = (global.StolenStar = global.StolenStar || {});

  class AudioManager {
    constructor() {
      this.ctx = null;
      this.sfxEnabled = true;
      this.typewriterSoundEnabled = true;
    }

    ensureContext() {
      if (!this.sfxEnabled) return null;
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    toggleSfx() {
      this.sfxEnabled = !this.sfxEnabled;
      return this.sfxEnabled;
    }

    toggleTypewriterSound() {
      this.typewriterSoundEnabled = !this.typewriterSoundEnabled;
      return this.typewriterSoundEnabled;
    }

    playTone(freq, duration, type = 'sine', volume = 0.08, delay = 0) {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playTypeTick() {
      if (!this.sfxEnabled || !this.typewriterSoundEnabled) return;
      // Švelnus spausdinimo mašinėlės / plunksnos garselis su lengva pitch variacija
      const jitter = (Math.random() - 0.5) * 90;
      this.playTone(620 + jitter, 0.028, 'triangle', 0.032, 0);
    }

    playShardPickup() {
      this.playTone(587.33, 0.18, 'sine', 0.09, 0); // D5
      this.playTone(880.0, 0.22, 'sine', 0.09, 0.08); // A5
      this.playTone(1174.66, 0.36, 'triangle', 0.08, 0.16); // D6
    }

    playCheckpoint() {
      this.playTone(392.0, 0.16, 'triangle', 0.07, 0); // G4
      this.playTone(523.25, 0.24, 'triangle', 0.08, 0.09); // C5
      this.playTone(659.25, 0.3, 'sine', 0.07, 0.18); // E5
    }

    playDamage() {
      this.playTone(210, 0.15, 'sawtooth', 0.07, 0);
      this.playTone(145, 0.22, 'sawtooth', 0.06, 0.07);
    }

    playRespawn() {
      this.playTone(440, 0.14, 'sine', 0.07, 0);
      this.playTone(349.23, 0.16, 'sine', 0.07, 0.1);
      this.playTone(293.66, 0.26, 'triangle', 0.08, 0.2);
    }

    playVictory() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        this.playTone(n, 0.34, 'triangle', 0.085, idx * 0.11);
      });
    }

    playDefeat() {
      this.playTone(293.66, 0.28, 'sine', 0.08, 0);
      this.playTone(261.63, 0.3, 'sine', 0.08, 0.2);
      this.playTone(220.0, 0.5, 'triangle', 0.08, 0.42);
    }
  }

  StolenStar.AudioManager = AudioManager;
})(window);
