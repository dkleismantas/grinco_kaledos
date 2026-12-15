/**
 * Pavogta žvaigždė – Garso ir muzikos modulis (Web Audio API).
 * Nereikalauja jokių išorinių garso failų ir saugiai veikia net per file:// ar be interneto.
 *
 * Funkcijos:
 * - Natūralus mechaninės rašomosios mašinėlės / plunksnos rašymo garselis (filtruotas triukšmas + švelnus mechaninis stuktelėjimas).
 * - Dinamiškas pūgos ir šiaurės vėjo šniokštimas (valdomas pagal pūgos intensyvumą 0..1).
 * - Švelni kalėdinė muzikinės dėžutės / varpelių foninė melodija viso žaidimo metu.
 */
(function (global) {
  'use strict';

  const StolenStar = (global.StolenStar = global.StolenStar || {});

  // Natų dažnių lentelė (Hz)
  const NOTE_FREQ = {
    C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0,
  };

  // Švelni kalėdinė melodija („We Wish You a Merry Christmas“ + „Jingle Bells“ motyvai)
  // Kiekvienas žingsnis = 1 aštuntinė / ketvirtinė (stepSec = 0.27 s): [melodija, bosas]
  const CHRISTMAS_SEQUENCE = [
    // „We Wish You a Merry Christmas“ motyvas
    ['G4', 'C3'], ['C5', null], ['C5', null], ['D5', 'G3'], ['C5', null], ['B4', null],
    ['A4', 'F3'], ['A4', null], ['A4', null], ['D5', 'D3'], ['D5', null], ['E5', null],
    ['D5', 'G3'], ['C5', null], ['B4', null], ['G4', 'E3'], ['G4', null], ['E5', null],
    ['E5', 'A3'], ['F5', null], ['E5', null], ['D5', 'F3'], ['C5', null], ['A4', null],
    ['G4', 'G3'], ['G4', null], ['A4', null], ['D5', 'G3'], ['B4', null], ['C5', 'C3'],
    [null, null], [null, null],

    // „Jingle Bells“ švelnių varpelių motyvas
    ['E5', 'C3'], ['E5', null], ['E5', 'G3'], [null, null],
    ['E5', 'C3'], ['E5', null], ['E5', 'G3'], [null, null],
    ['E5', 'C3'], ['G5', null], ['C5', 'F3'], ['D5', null], ['E5', 'C3'], [null, null], [null, null], [null, null],
    ['F5', 'F3'], ['F5', null], ['F5', 'F3'], ['F5', null],
    ['F5', 'C3'], ['E5', null], ['E5', 'C3'], ['E5', null],
    ['E5', 'G3'], ['D5', null], ['D5', 'G3'], ['E5', null], ['D5', 'G3'], [null, null], ['G5', 'G3'], [null, null],
    ['E5', 'C3'], ['E5', null], ['E5', 'G3'], [null, null],
    ['E5', 'C3'], ['E5', null], ['E5', 'G3'], [null, null],
    ['E5', 'C3'], ['G5', null], ['C5', 'F3'], ['D5', null], ['E5', 'C3'], [null, null], [null, null], [null, null],
    ['F5', 'F3'], ['F5', null], ['F5', 'F3'], ['F5', null],
    ['F5', 'C3'], ['E5', null], ['E5', 'C3'], ['E5', null],
    ['G5', 'G3'], ['G5', null], ['F5', 'G3'], ['D5', null], ['C5', 'C3'], [null, null], [null, null], [null, null],
  ];

  class AudioManager {
    constructor() {
      this.ctx = null;
      this.sfxEnabled = true;
      this.musicEnabled = true;
      this.typewriterSoundEnabled = true;

      // Talpyklos triukšmo buferiams
      this.clickNoiseBuffer = null;
      this.windNoiseBuffer = null;

      // Pūgos vėjo garsynas
      this.windNodes = null;
      this.windTargetIntensity = 0;

      // Kalėdinės foninės muzikos būsena
      this.musicMasterGain = null;
      this.musicTimerId = null;
      this.musicStepIndex = 0;
      this.musicDucked = false;
      this.musicStarted = false;

      // Tikri .mp3 garso failai (teksto rašymas ir Grinčo juokas – pilnu garsu)
      this.typingStartSec = 2.0;
      this.typingAudio = this.createAudioClip('assets/sounds/typing.mp3', 1.0);
      if (this.typingAudio) {
        this.typingAudio.addEventListener('ended', () => {
          if (!this.sfxEnabled || !this.typewriterSoundEnabled) return;
          try {
            this.typingAudio.currentTime = this.typingStartSec;
            const p = this.typingAudio.play();
            if (p && typeof p.catch === 'function') p.catch(() => {});
          } catch (_) {}
        });
      }
      this.laughAudio = this.createAudioClip('assets/sounds/laugh.mp3', 0.45);
      this.lastTypingPlayMs = 0;
      this.lastLaughPlayMs = 0;
    }

    createAudioClip(src, volume) {
      if (typeof global.Audio !== 'function') return null;
      try {
        const audio = new global.Audio(src);
        audio.preload = 'auto';
        audio.volume = volume;
        audio.addEventListener('error', () => {});
        return audio;
      } catch (_) {
        return null;
      }
    }

    ensureContext(forceCreate = false) {
      if (!forceCreate && !this.sfxEnabled && !this.musicEnabled) return null;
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

    getClickNoiseBuffer(ctx) {
      if (this.clickNoiseBuffer && this.clickNoiseBuffer.sampleRate === ctx.sampleRate) {
        return this.clickNoiseBuffer;
      }
      const len = Math.floor(ctx.sampleRate * 0.045);
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.clickNoiseBuffer = buffer;
      return buffer;
    }

    getWindNoiseBuffer(ctx) {
      if (this.windNoiseBuffer && this.windNoiseBuffer.sampleRate === ctx.sampleRate) {
        return this.windNoiseBuffer;
      }
      // 3 sekundžių švelnaus rausvojo (pink-like) triukšmo buferis natūraliam vėjui
      const len = Math.floor(ctx.sampleRate * 3.0);
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.08) * 1.8));
      }
      this.windNoiseBuffer = buffer;
      return buffer;
    }

    toggleSfx() {
      this.sfxEnabled = !this.sfxEnabled;
      if (!this.sfxEnabled) {
        this.silenceWindImmediately();
        this.stopAllFileSfx();
      }
      return this.sfxEnabled;
    }

    toggleMusic() {
      this.musicEnabled = !this.musicEnabled;
      if (this.musicEnabled) {
        this.startMusic();
      } else {
        this.updateMusicGain();
      }
      return this.musicEnabled;
    }

    toggleTypewriterSound() {
      this.typewriterSoundEnabled = !this.typewriterSoundEnabled;
      if (!this.typewriterSoundEnabled) {
        this.stopTypeSound();
      }
      return this.typewriterSoundEnabled;
    }

    stopAudioClip(audio, resetSec = 0) {
      if (!audio) return;
      try {
        audio.pause();
        if (audio.readyState > 0) {
          audio.currentTime = resetSec;
        }
      } catch (_) {}
    }

    stopTypeSound() {
      this.stopAudioClip(this.typingAudio, this.typingStartSec);
    }

    stopGrinchLaugh() {
      this.stopAudioClip(this.laughAudio, 0);
    }

    stopAllFileSfx() {
      this.stopTypeSound();
      this.stopGrinchLaugh();
    }

    playTone(freq, duration, type = 'sine', volume = 0.08, delay = 0) {
      if (!this.sfxEnabled) return;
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

    /**
     * Teksto rašymo garsas iš tikro garso failo `assets/sounds/typing.mp3`
     * (pradedamas nuo 2.0 s, groja pilnu garsu kol spausdinama ir iškart sustoja baigus).
     */
    playTypeTick() {
      if (!this.sfxEnabled || !this.typewriterSoundEnabled || !this.typingAudio) return;

      try {
        this.typingAudio.volume = 1.0;
        const hasDuration = Number.isFinite(this.typingAudio.duration);
        const isLongTrack = !hasDuration || this.typingAudio.duration > 2.5;

        if (isLongTrack) {
          if (!this.typingAudio.paused) return;
          if (this.typingAudio.readyState > 0 && this.typingAudio.currentTime < this.typingStartSec) {
            this.typingAudio.currentTime = this.typingStartSec;
          }
          const playPromise = this.typingAudio.play();
          if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch(() => {});
          }
          return;
        }

        const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
        if (nowMs - this.lastTypingPlayMs < 75) return;
        this.lastTypingPlayMs = nowMs;

        if (this.typingAudio.readyState > 0) {
          this.typingAudio.currentTime = 0;
        }
        const playPromise = this.typingAudio.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {});
        }
      } catch (_) {}
    }

    /* ========================================================================
       PŪGOS IR ŠIAURĖS VĖJO ŠNIOKŠTIMAS
       ======================================================================== */

    ensureWindNodes(ctx) {
      if (this.windNodes) return this.windNodes;

      const source = ctx.createBufferSource();
      source.buffer = this.getWindNoiseBuffer(ctx);
      source.loop = true;

      // Gilus sniego pūgos ūžesys (lowpass)
      const lowFilter = ctx.createBiquadFilter();
      lowFilter.type = 'lowpass';
      lowFilter.frequency.setValueAtTime(340, ctx.currentTime);
      lowFilter.Q.setValueAtTime(0.9, ctx.currentTime);

      const lowGain = ctx.createGain();
      lowGain.gain.setValueAtTime(0.75, ctx.currentTime);

      // Švilpiantis šiaurės vėjo gūsis (bandpass + lėtas LFO moduliavimas)
      const howlFilter = ctx.createBiquadFilter();
      howlFilter.type = 'bandpass';
      howlFilter.frequency.setValueAtTime(560, ctx.currentTime);
      howlFilter.Q.setValueAtTime(5.0, ctx.currentTime);

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(0.24, ctx.currentTime);
      lfoGain.gain.setValueAtTime(190, ctx.currentTime);
      lfo.connect(lfoGain);
      lfoGain.connect(howlFilter.frequency);

      const howlGain = ctx.createGain();
      howlGain.gain.setValueAtTime(0.32, ctx.currentTime);

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, ctx.currentTime);

      source.connect(lowFilter);
      lowFilter.connect(lowGain);
      lowGain.connect(master);

      source.connect(howlFilter);
      howlFilter.connect(howlGain);
      howlGain.connect(master);

      master.connect(ctx.destination);

      source.start();
      lfo.start();

      this.windNodes = { source, lfo, master, lowFilter, howlFilter };
      return this.windNodes;
    }

    silenceWindImmediately() {
      this.windTargetIntensity = 0;
      if (!this.windNodes || !this.ctx) return;
      const now = this.ctx.currentTime;
      this.windNodes.master.gain.cancelScheduledValues(now);
      this.windNodes.master.gain.setValueAtTime(0, now);
    }

    /**
     * Sklandžiai reguliuoja pūgos vėjo garsumą pagal intensyvumą (0..1).
     */
    setBlizzardIntensity(intensity) {
      const clamped = this.sfxEnabled ? Math.max(0, Math.min(1, intensity || 0)) : 0;
      this.windTargetIntensity = clamped;

      if (!this.sfxEnabled) {
        this.silenceWindImmediately();
        return;
      }

      if (clamped <= 0.01) {
        if (!this.windNodes || !this.ctx) return;
        const now = this.ctx.currentTime;
        this.windNodes.master.gain.cancelScheduledValues(now);
        this.windNodes.master.gain.setTargetAtTime(0, now, 0.22);
        return;
      }

      const ctx = this.ensureContext();
      if (!ctx) return;

      const nodes = this.ensureWindNodes(ctx);
      const now = ctx.currentTime;
      const targetGain = clamped * 0.16;
      nodes.master.gain.setTargetAtTime(targetGain, now, 0.28);
      nodes.lowFilter.frequency.setTargetAtTime(240 + clamped * 280, now, 0.35);
    }

    /* ========================================================================
       KALĖDINĖ FONINĖ MUZIKINĖ DĖŽUTĖ
       ======================================================================== */

    ensureMusicGain(ctx) {
      if (!this.musicMasterGain) {
        this.musicMasterGain = ctx.createGain();
        this.musicMasterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
        this.musicMasterGain.connect(ctx.destination);
      }
      return this.musicMasterGain;
    }

    updateMusicGain() {
      if (!this.ctx || !this.musicMasterGain) return;
      const now = this.ctx.currentTime;
      const target = !this.musicEnabled ? 0.0001 : this.musicDucked ? 0.34 : 0.85;
      this.musicMasterGain.gain.setTargetAtTime(target, now, 0.18);
    }

    setMusicDucked(ducked) {
      this.musicDucked = Boolean(ducked);
      this.updateMusicGain();
    }

    playMusicBell(freq, duration, volume) {
      if (!this.ctx || !this.musicMasterGain || !this.musicEnabled) return;
      const now = this.ctx.currentTime;

      // Švelnus celestos / varpelio pagrindinis tonas
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(this.musicMasterGain);
      osc.start(now);
      osc.stop(now + duration + 0.03);

      // Subtilus kristalinis 2-osios harmonikos atspindys
      const shimmer = this.ctx.createOscillator();
      const shimmerGain = this.ctx.createGain();
      shimmer.type = 'triangle';
      shimmer.frequency.setValueAtTime(freq * 2, now);

      shimmerGain.gain.setValueAtTime(0.0001, now);
      shimmerGain.gain.linearRampToValueAtTime(volume * 0.16, now + 0.01);
      shimmerGain.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.45);

      shimmer.connect(shimmerGain);
      shimmerGain.connect(this.musicMasterGain);
      shimmer.start(now);
      shimmer.stop(now + duration * 0.5);
    }

    playMusicBass(freq, duration, volume) {
      if (!this.ctx || !this.musicMasterGain || !this.musicEnabled) return;
      const now = this.ctx.currentTime;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(this.musicMasterGain);
      osc.start(now);
      osc.stop(now + duration + 0.04);
    }

    startMusic() {
      this.musicStarted = true;
      if (!this.musicEnabled) return;
      const ctx = this.ensureContext(true);
      if (!ctx) return;

      this.ensureMusicGain(ctx);
      this.updateMusicGain();

      if (this.musicTimerId) return;

      const stepMs = 275;
      const tick = () => {
        if (!this.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
        const [melodyNote, bassNote] = CHRISTMAS_SEQUENCE[this.musicStepIndex];
        this.musicStepIndex = (this.musicStepIndex + 1) % CHRISTMAS_SEQUENCE.length;

        if (melodyNote && NOTE_FREQ[melodyNote]) {
          this.playMusicBell(NOTE_FREQ[melodyNote], 0.56, 0.036);
        }
        if (bassNote && NOTE_FREQ[bassNote]) {
          this.playMusicBass(NOTE_FREQ[bassNote], 0.95, 0.022);
        }
      };

      tick();
      this.musicTimerId = setInterval(tick, stepMs);
    }

    stopMusic() {
      if (this.musicTimerId) {
        clearInterval(this.musicTimerId);
        this.musicTimerId = null;
      }
    }

    /* ========================================================================
       ŽAIDIMO ĮVYKIŲ GARSAI (SFX)
       ======================================================================== */

    /**
     * Trumpas skriejančios anglies švilptelėjimas ore.
     */
    playCoalWhoosh(volumeScale = 1) {
      if (!this.sfxEnabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const scale = Math.max(0.15, Math.min(1, volumeScale));
      const now = ctx.currentTime;

      const noise = ctx.createBufferSource();
      noise.buffer = this.getWindNoiseBuffer(ctx);

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.setValueAtTime(3.2, now);
      filter.frequency.setValueAtTime(880 + Math.random() * 180, now);
      filter.frequency.exponentialRampToValueAtTime(240, now + 0.24);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.045 * scale, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now, Math.random() * 1.5, 0.28);
    }

    /**
     * Anglies smūgis į sniegą: duslus bumtelėjimas, traškesys ir lengvas žarijos šnypštimas.
     */
    playCoalImpact(volumeScale = 1) {
      if (!this.sfxEnabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const scale = Math.max(0.2, Math.min(1, volumeScale));
      const now = ctx.currentTime;

      // 1. Žemas smūgio bumtelėjimas
      const thud = ctx.createOscillator();
      const thudGain = ctx.createGain();
      thud.type = 'sine';
      thud.frequency.setValueAtTime(125 + Math.random() * 25, now);
      thud.frequency.exponentialRampToValueAtTime(44, now + 0.12);

      thudGain.gain.setValueAtTime(0.0001, now);
      thudGain.gain.linearRampToValueAtTime(0.095 * scale, now + 0.006);
      thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);

      thud.connect(thudGain);
      thudGain.connect(ctx.destination);
      thud.start(now);
      thud.stop(now + 0.15);

      // 2. Anglies sudužimo traškesys
      const crunch = ctx.createBufferSource();
      crunch.buffer = this.getClickNoiseBuffer(ctx);
      crunch.loop = true;

      const crunchFilter = ctx.createBiquadFilter();
      crunchFilter.type = 'bandpass';
      crunchFilter.frequency.setValueAtTime(950 + Math.random() * 350, now);
      crunchFilter.Q.setValueAtTime(1.1, now);

      const crunchGain = ctx.createGain();
      crunchGain.gain.setValueAtTime(0.0001, now);
      crunchGain.gain.linearRampToValueAtTime(0.075 * scale, now + 0.005);
      crunchGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

      crunch.connect(crunchFilter);
      crunchFilter.connect(crunchGain);
      crunchGain.connect(ctx.destination);
      crunch.start(now);
      crunch.stop(now + 0.1);

      // 3. Trumpas karštos žarijos šnypštimas sniege
      const sizzle = ctx.createBufferSource();
      sizzle.buffer = this.getClickNoiseBuffer(ctx);
      sizzle.loop = true;

      const sizzleFilter = ctx.createBiquadFilter();
      sizzleFilter.type = 'highpass';
      sizzleFilter.frequency.setValueAtTime(3400, now);

      const sizzleGain = ctx.createGain();
      sizzleGain.gain.setValueAtTime(0.0001, now);
      sizzleGain.gain.linearRampToValueAtTime(0.026 * scale, now + 0.02);
      sizzleGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);

      sizzle.connect(sizzleFilter);
      sizzleFilter.connect(sizzleGain);
      sizzleGain.connect(ctx.destination);
      sizzle.start(now);
      sizzle.stop(now + 0.17);
    }

    /**
     * Aštrus atskilusio ir krintančio varveklio garsas.
     */
    playIcicleFall(volumeScale = 1) {
      if (!this.sfxEnabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const scale = Math.max(0.18, Math.min(1, volumeScale));
      const now = ctx.currentTime;

      // Trumpas kristalinis atskilimo trakštelėjimas ir kritimo švilptelėjimas
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(2400 + Math.random() * 500, now);
      osc.frequency.exponentialRampToValueAtTime(780, now + 0.17);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.032 * scale, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.2);
    }

    /**
     * Sudūžtančio varveklio ledo skeveldrų žvangesys.
     */
    playIcicleShatter(volumeScale = 1) {
      if (!this.sfxEnabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const scale = Math.max(0.2, Math.min(1, volumeScale));
      const now = ctx.currentTime;

      // 1. Aštrus ledo dūžio traškesys (highpass triukšmas)
      const crack = ctx.createBufferSource();
      crack.buffer = this.getClickNoiseBuffer(ctx);
      crack.loop = true;

      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(2600, now);

      const crackGain = ctx.createGain();
      crackGain.gain.setValueAtTime(0.0001, now);
      crackGain.gain.linearRampToValueAtTime(0.075 * scale, now + 0.004);
      crackGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);

      crack.connect(hp);
      hp.connect(crackGain);
      crackGain.connect(ctx.destination);
      crack.start(now);
      crack.stop(now + 0.085);

      // 2. Smulkių ledo šukių kristalinis barškėjimas
      const freqs = [2450, 3180, 3890, 4620];
      freqs.forEach((baseFreq, idx) => {
        const delay = idx * 0.014 + Math.random() * 0.01;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(baseFreq + (Math.random() - 0.5) * 280, now + delay);

        g.gain.setValueAtTime(0.0001, now + delay);
        g.gain.linearRampToValueAtTime((0.032 - idx * 0.004) * scale, now + delay + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.055 + idx * 0.008);

        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + delay);
        osc.stop(now + delay + 0.085);
      });
    }

    playShardPickup() {
      this.playTone(587.33, 0.18, 'sine', 0.09, 0); // D5
      this.playTone(880.0, 0.22, 'sine', 0.09, 0.08); // A5
      this.playTone(1174.66, 0.36, 'triangle', 0.08, 0.16); // D6
    }

    playCollect() {
      this.playTone(659.25, 0.12, 'triangle', 0.075, 0); // E5
      this.playTone(987.77, 0.22, 'sine', 0.08, 0.07); // B5
    }

    /**
     * „Grinčo juoko“ garsas iš tikro garso failo `assets/sounds/laugh.mp3`
     * su subalansuotu garsumu (0.55) ir 3.5 s cooldown, kad nesidubliuotų.
     */
    playGrinchLaugh() {
      if (!this.sfxEnabled || !this.laughAudio) return;
      if (!this.laughAudio.paused && !this.laughAudio.ended) return;
      const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
      if (nowMs - this.lastLaughPlayMs < 3500) return;
      this.lastLaughPlayMs = nowMs;

      try {
        this.laughAudio.volume = 0.45;
        if (this.laughAudio.readyState > 0) {
          this.laughAudio.currentTime = 0;
        }
        const playPromise = this.laughAudio.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {});
        }
      } catch (_) {}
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
