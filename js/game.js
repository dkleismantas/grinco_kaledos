/**
 * Pavogta žvaigždė – Pagrindinis žaidimo variklis (MVP).
 *
 * Atsakomybės:
 * - requestAnimationFrame ciklas su delta time (dt)
 * - 2D top-down šiaurės pasaulio, zonų, kliūčių, kontrolinių taškų ir šukių piešimas
 * - WASD / rodyklių judėjimas su `effectiveSpeed = baseSpeed * speedMultiplier`
 * - Nepralaidžių kliūčių kolizijų sprendimas
 * - 3 snaigių gyvybių sistema + 1.5s apsauga + grįžimas į checkpoint su laiko atsukimu
 * - Iliustruotos istorijos kortelės su typewriter efektu, teksto garseliu ir laikmačio pristabdymu
 * - Pergalės, pralaimėjimo ir restart būsenos
 */
(function (global) {
  'use strict';

  const StolenStar = (global.StolenStar = global.StolenStar || {});
  const CONFIG = StolenStar.CONFIG;

  const GAME_STATE = {
    START: 'START',
    PLAYING: 'PLAYING',
    PAUSED: 'PAUSED',
    STORY_CARD: 'STORY_CARD',
    RIDDLE: 'RIDDLE',
    CLOCK_PUZZLE: 'CLOCK_PUZZLE',
    VICTORY: 'VICTORY',
    DEFEAT: 'DEFEAT',
  };

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function formatCountdown(seconds) {
    const safe = Math.max(0, Math.ceil(seconds));
    const mins = Math.floor(safe / 60);
    const secs = safe % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function formatNightClock(remainingSeconds) {
    const total = CONFIG.TOTAL_TIME_SECONDS;
    const progress = clamp(1 - remainingSeconds / total, 0, 1);
    const totalNightMinutes = (CONFIG.END_NIGHT_HOUR - CONFIG.START_NIGHT_HOUR) * 60; // 240 min
    const elapsedNightMinutes = Math.floor(progress * totalNightMinutes);

    if (elapsedNightMinutes >= totalNightMinutes) {
      return 'Kūčių vidurnaktis 00:00';
    }

    const hour = CONFIG.START_NIGHT_HOUR + Math.floor(elapsedNightMinutes / 60);
    const minute = elapsedNightMinutes % 60;
    return `Gruodžio 23 d. ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  }

  function roundedRectPath(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  /**
   * Sukuria vektorinę žiemos nakties iliustraciją istorijos kortelei pagal šukės temą.
   */
  function buildStoryIllustrationSvg(type) {
    switch (type) {
      case 'fake_coal_note':
        return `
          <svg viewBox="0 0 540 150" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="coalSky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#0b131d"/>
                <stop offset="100%" stop-color="#1b2634"/>
              </linearGradient>
              <radialGradient id="emberGlow" cx="38%" cy="68%" r="28%">
                <stop offset="0%" stop-color="#ff8c42" stop-opacity="0.5"/>
                <stop offset="100%" stop-color="#ff8c42" stop-opacity="0"/>
              </radialGradient>
            </defs>
            <rect width="540" height="150" fill="url(#coalSky)"/>
            <rect width="540" height="150" fill="url(#emberGlow)"/>
            <path d="M0 112 Q160 100 320 112 T540 106 L540 150 L0 150 Z" fill="#c5d7e8"/>
            <ellipse cx="205" cy="116" rx="54" ry="16" fill="rgba(10,14,20,0.45)"/>
            <!-- Coal lump -->
            <polygon points="168,112 184,84 218,80 242,102 228,122 184,124" fill="#1e2026" stroke="#535866" stroke-width="2.2"/>
            <polygon points="184,84 205,94 218,80" fill="#2d313a"/>
            <!-- Warm embers & subtle smoke wisps -->
            <circle cx="198" cy="105" r="4.5" fill="#ff8c42"/>
            <circle cx="212" cy="99" r="2.6" fill="#ffd166"/>
            <path d="M196 76 Q188 56 202 38" fill="none" stroke="rgba(195,212,228,0.28)" stroke-width="3" stroke-linecap="round"/>
            <path d="M214 72 Q226 52 214 34" fill="none" stroke="rgba(195,212,228,0.22)" stroke-width="2.4" stroke-linecap="round"/>
            <!-- Vintage 50-year-old parchment note beside coal -->
            <g transform="translate(325, 88) rotate(-6)">
              <rect x="-54" y="-34" width="108" height="68" rx="5" fill="#f0dfb8" stroke="#9e7d47" stroke-width="2.2"/>
              <line x1="-38" y1="-16" x2="36" y2="-16" stroke="#7d5d32" stroke-width="2.4" stroke-linecap="round"/>
              <line x1="-38" y1="-2" x2="28" y2="-2" stroke="#8f6e40" stroke-width="2" stroke-linecap="round"/>
              <line x1="-38" y1="12" x2="34" y2="12" stroke="#8f6e40" stroke-width="2" stroke-linecap="round"/>
              <text x="0" y="26" text-anchor="middle" font-family="Georgia, serif" font-size="11" font-weight="bold" fill="#6b4b22">1976</text>
            </g>
            <circle cx="92" cy="28" r="1.5" fill="#fff"/>
            <circle cx="445" cy="32" r="1.7" fill="#fff"/>
            <circle cx="490" cy="54" r="1.3" fill="#fff"/>
          </svg>
        `;
      case 'stolen_shard_elf':
        return `
          <svg viewBox="0 0 540 150" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="elfSky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#081326"/>
                <stop offset="100%" stop-color="#152b48"/>
              </linearGradient>
              <radialGradient id="elfShardGlow" cx="56%" cy="62%" r="30%">
                <stop offset="0%" stop-color="#ffe27a" stop-opacity="0.72"/>
                <stop offset="100%" stop-color="#ffe27a" stop-opacity="0"/>
              </radialGradient>
            </defs>
            <rect width="540" height="150" fill="url(#elfSky)"/>
            <rect width="540" height="150" fill="url(#elfShardGlow)"/>
            <!-- Ice bridge deck & railing -->
            <rect x="0" y="114" width="540" height="36" fill="#3a6d96"/>
            <line x1="0" y1="114" x2="540" y2="114" stroke="#9ad8ff" stroke-width="2.5"/>
            <line x1="60" y1="90" x2="60" y2="114" stroke="#6aa9d6" stroke-width="4"/>
            <line x1="160" y1="90" x2="160" y2="114" stroke="#6aa9d6" stroke-width="4"/>
            <line x1="380" y1="90" x2="380" y2="114" stroke="#6aa9d6" stroke-width="4"/>
            <line x1="480" y1="90" x2="480" y2="114" stroke="#6aa9d6" stroke-width="4"/>
            <line x1="0" y1="94" x2="540" y2="94" stroke="#7fc3ee" stroke-width="3" opacity="0.65"/>
            <!-- Startled workshop elf holding the glowing shard -->
            <g transform="translate(260, 82)">
              <!-- Shadow cloak behind shoulders -->
              <path d="M-28 46 Q-32 4 -12 -14 L12 -14 Q34 6 28 46 Z" fill="#182742" stroke="#5a8bbd" stroke-width="1.5"/>
              <!-- Green elf tunic & belt -->
              <path d="M-18 46 L-14 4 L14 4 L18 46 Z" fill="#2b6b4f"/>
              <rect x="-16" y="22" width="32" height="6" rx="2" fill="#2a1a10"/>
              <rect x="-4" y="21" width="8" height="8" rx="1.5" fill="#f0c259"/>
              <!-- Pointed elf ears -->
              <polygon points="-14,-10 -26,-16 -14,-2" fill="#f1cfb0"/>
              <polygon points="14,-10 26,-16 14,-2" fill="#f1cfb0"/>
              <!-- Head & nervous eyes -->
              <circle cx="0" cy="-10" r="14" fill="#f4d4b6"/>
              <circle cx="-5" cy="-11" r="2.2" fill="#162235"/>
              <circle cx="5" cy="-11" r="2.2" fill="#162235"/>
              <path d="M-4 -3 Q0 -5 4 -3" fill="none" stroke="#8a5a44" stroke-width="1.8" stroke-linecap="round"/>
              <!-- Pointed green elf cap with white fur trim & gold bell -->
              <path d="M-16 -18 Q-12 -42 18 -46 Q10 -28 16 -18 Z" fill="#236646"/>
              <ellipse cx="0" cy="-18" rx="16.5" ry="4.5" fill="#eef6ff"/>
              <circle cx="19" cy="-46" r="3.6" fill="#f6d172"/>
              <!-- Glowing Star Shard #10 held in hands -->
              <g transform="translate(26, 12)">
                <polygon points="0,-16 4.5,-5 16,-4 7,3.5 10,15 0,8.5 -10,15 -7,3.5 -16,-4 -4.5,-5" fill="#ffe27a" stroke="#fff7d1" stroke-width="1.4"/>
              </g>
            </g>
            <!-- Stars in night sky -->
            <circle cx="95" cy="24" r="1.6" fill="#fff"/>
            <circle cx="185" cy="38" r="1.4" fill="#cfeaff"/>
            <circle cx="375" cy="28" r="1.8" fill="#fff"/>
            <circle cx="455" cy="44" r="1.5" fill="#ffe8a3"/>
          </svg>
        `;
      case 'workshop_tracks':
        return `
          <svg viewBox="0 0 540 150" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="sky1" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#0b1a2d"/>
                <stop offset="100%" stop-color="#19334d"/>
              </linearGradient>
              <radialGradient id="glow1" cx="72%" cy="32%" r="36%">
                <stop offset="0%" stop-color="#f0c259" stop-opacity="0.48"/>
                <stop offset="100%" stop-color="#f0c259" stop-opacity="0"/>
              </radialGradient>
            </defs>
            <rect width="540" height="150" fill="url(#sky1)"/>
            <rect width="540" height="150" fill="url(#glow1)"/>
            <path d="M0 108 Q140 94 270 108 T540 104 L540 150 L0 150 Z" fill="#dbe9f7"/>
            <path d="M0 120 Q180 112 360 124 T540 118 L540 150 L0 150 Z" fill="#c3d9ee"/>
            <!-- Workshop silhouette -->
            <rect x="44" y="64" width="110" height="48" rx="3" fill="#442d22"/>
            <polygon points="34,68 99,32 164,68" fill="#6b302b"/>
            <polygon points="34,68 99,32 164,68" fill="none" stroke="#e8f3ff" stroke-width="4" stroke-linejoin="round"/>
            <rect x="64" y="76" width="22" height="20" rx="2" fill="#f4cb66"/>
            <rect x="110" y="76" width="22" height="20" rx="2" fill="#f4cb66"/>
            <!-- Extinguished star spire -->
            <line x1="99" y1="32" x2="99" y2="14" stroke="#9bb7d1" stroke-width="2"/>
            <circle cx="99" cy="14" r="4" fill="#6d8299"/>
            <!-- Green Grinch tracks in snow -->
            <ellipse cx="198" cy="124" rx="10" ry="4" fill="#2e6b4f" transform="rotate(-8 198 124)"/>
            <ellipse cx="236" cy="117" rx="10" ry="4" fill="#2e6b4f" transform="rotate(6 236 117)"/>
            <ellipse cx="276" cy="124" rx="10" ry="4" fill="#2e6b4f" transform="rotate(-6 276 124)"/>
            <ellipse cx="318" cy="116" rx="10" ry="4" fill="#2e6b4f" transform="rotate(4 318 116)"/>
            <!-- Glowing star shard + old letter scrap -->
            <polygon points="392,72 400,88 418,90 404,101 408,118 392,109 376,118 380,101 366,90 384,88" fill="#f6d172"/>
            <rect x="430" y="106" width="38" height="24" rx="2" fill="#f2e2be" transform="rotate(9 430 106)"/>
            <line x1="436" y1="114" x2="460" y2="117" stroke="#8a6c45" stroke-width="2"/>
            <line x1="435" y1="121" x2="455" y2="123" stroke="#8a6c45" stroke-width="2"/>
            <circle cx="240" cy="26" r="1.5" fill="#fff"/>
            <circle cx="330" cy="36" r="1.8" fill="#fff"/>
            <circle cx="485" cy="28" r="1.6" fill="#fff"/>
          </svg>
        `;
      case 'frozen_lake':
        return `
          <svg viewBox="0 0 540 150" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="sky2" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#071525"/>
                <stop offset="100%" stop-color="#153754"/>
              </linearGradient>
              <linearGradient id="ice2" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#2c678e"/>
                <stop offset="50%" stop-color="#4e94bd"/>
                <stop offset="100%" stop-color="#1e4969"/>
              </linearGradient>
            </defs>
            <rect width="540" height="150" fill="url(#sky2)"/>
            <!-- Distant mountains -->
            <polygon points="0,92 85,42 175,92" fill="#132b42"/>
            <polygon points="130,92 250,34 365,92" fill="#1a3957"/>
            <polygon points="315,92 430,44 540,92" fill="#132b42"/>
            <!-- Sleigh silhouette in memory sky -->
            <path d="M120 34 Q146 28 172 34" stroke="#8cd6f7" stroke-width="2" fill="none" stroke-dasharray="4 4" opacity="0.65"/>
            <circle cx="178" cy="34" r="3" fill="#f0c259" opacity="0.8"/>
            <!-- Ice sheet -->
            <rect x="0" y="90" width="540" height="60" fill="url(#ice2)"/>
            <polyline points="80,92 140,118 210,110 270,145" fill="none" stroke="#b9ebff" stroke-width="1.6" opacity="0.65"/>
            <polyline points="355,92 310,122 390,136" fill="none" stroke="#b9ebff" stroke-width="1.4" opacity="0.55"/>
            <!-- Shard glowing over ice reflection -->
            <ellipse cx="270" cy="122" rx="46" ry="12" fill="#f0c259" opacity="0.22"/>
            <polygon points="270,74 278,94 298,98 282,110 286,128 270,118 254,128 258,110 242,98 262,94" fill="#f8d880"/>
            <circle cx="445" cy="24" r="14" fill="#e7f4ff" opacity="0.85"/>
          </svg>
        `;
      case 'pine_carving':
        return `
          <svg viewBox="0 0 540 150" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="sky3" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#091920"/>
                <stop offset="100%" stop-color="#17383f"/>
              </linearGradient>
            </defs>
            <rect width="540" height="150" fill="url(#sky3)"/>
            <!-- Aurora ribbon -->
            <path d="M0 36 Q130 10 265 38 T540 24" fill="none" stroke="#4bc493" stroke-width="16" opacity="0.18"/>
            <path d="M0 44 Q150 22 290 46 T540 34" fill="none" stroke="#7fd4f5" stroke-width="8" opacity="0.16"/>
            <!-- Background pines -->
            <polygon points="40,122 72,46 104,122" fill="#143238"/>
            <polygon points="96,126 132,38 168,126" fill="#1a4046"/>
            <polygon points="390,124 428,40 466,124" fill="#1a4046"/>
            <polygon points="452,124 490,48 528,124" fill="#143238"/>
            <!-- Snow floor -->
            <rect x="0" y="116" width="540" height="34" fill="#d3e5f5"/>
            <!-- Ancient carved spruce trunk in center -->
            <rect x="228" y="34" width="84" height="96" rx="8" fill="#463226"/>
            <path d="M242 56 L296 56 M244 72 L292 72 M248 88 L288 88" stroke="#c8a87e" stroke-width="2" opacity="0.8"/>
            <text x="270" y="111" text-anchor="middle" fill="#f0c259" font-size="11" font-family="monospace">1976</text>
            <polygon points="200,48 270,8 340,48" fill="#23544e"/>
            <!-- Shard glowing at roots -->
            <polygon points="346,96 352,110 366,112 356,121 359,135 346,128 333,135 336,121 326,112 340,110" fill="#f6d172"/>
          </svg>
        `;
      case 'grinch_letter_box':
        return `
          <svg viewBox="0 0 540 150" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="letterBg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#101822"/>
                <stop offset="100%" stop-color="#1f2e3b"/>
              </linearGradient>
              <radialGradient id="letterGlow" cx="50%" cy="56%" r="48%">
                <stop offset="0%" stop-color="#ffd97a" stop-opacity="0.42"/>
                <stop offset="55%" stop-color="#68c28e" stop-opacity="0.22"/>
                <stop offset="100%" stop-color="#101822" stop-opacity="0"/>
              </radialGradient>
            </defs>
            <rect width="540" height="150" fill="url(#letterBg)"/>
            <rect width="540" height="150" fill="url(#letterGlow)"/>
            <!-- Open wooden music box with letter -->
            <rect x="148" y="88" width="118" height="40" rx="5" fill="#6b4b31" stroke="#d8ab62" stroke-width="2"/>
            <path d="M148 88 L168 54 L286 54 L266 88 Z" fill="#4f3622" stroke="#d8ab62" stroke-width="1.6"/>
            <circle cx="207" cy="108" r="6" fill="#ffd97a"/>
            <!-- Letter to Santa -->
            <rect x="282" y="42" width="122" height="84" rx="5" fill="#f6ebd0" stroke="#c89e5a" stroke-width="2"/>
            <path d="M282 46 L343 84 L404 46" fill="none" stroke="#c89e5a" stroke-width="1.8"/>
            <circle cx="343" cy="84" r="8" fill="#c43b42" stroke="#ffd97a" stroke-width="1.4"/>
            <line x1="298" y1="102" x2="388" y2="102" stroke="#8a7456" stroke-width="2" stroke-linecap="round"/>
            <line x1="298" y1="112" x2="368" y2="112" stroke="#8a7456" stroke-width="2" stroke-linecap="round"/>
            <!-- Warm golden star glow -->
            <polygon points="112,50 118,64 133,66 122,76 125,90 112,82 99,90 102,76 91,66 106,64" fill="#ffe69a"/>
            <text x="232" y="42" fill="#9ae8be" font-size="16" opacity="0.85">♪</text>
            <text x="422" y="62" fill="#ffe69a" font-size="15" opacity="0.85">✦</text>
          </svg>
        `;
      case 'cave_musicbox':
      default:
        return `
          <svg viewBox="0 0 540 150" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="cave4" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#0d131a"/>
                <stop offset="100%" stop-color="#1c2733"/>
              </linearGradient>
              <radialGradient id="caveGlow" cx="50%" cy="62%" r="42%">
                <stop offset="0%" stop-color="#f0c259" stop-opacity="0.34"/>
                <stop offset="55%" stop-color="#4fb382" stop-opacity="0.16"/>
                <stop offset="100%" stop-color="#0d131a" stop-opacity="0"/>
              </radialGradient>
            </defs>
            <rect width="540" height="150" fill="url(#cave4)"/>
            <rect width="540" height="150" fill="url(#caveGlow)"/>
            <!-- Stalactites & rock arch -->
            <polygon points="0,0 130,0 85,55 42,28 0,68" fill="#101720"/>
            <polygon points="540,0 400,0 455,58 498,32 540,72" fill="#101720"/>
            <rect x="0" y="114" width="540" height="36" fill="#24303d"/>
            <!-- Music box -->
            <rect x="208" y="88" width="96" height="36" rx="4" fill="#6b4b31" stroke="#c99c58" stroke-width="2"/>
            <path d="M208 88 L224 62 L320 62 L304 88 Z" fill="#523824" stroke="#c99c58" stroke-width="1.5"/>
            <circle cx="256" cy="106" r="6" fill="#f0c259"/>
            <!-- Star shard resting beside music box -->
            <polygon points="348,68 356,88 376,91 361,104 365,124 348,113 331,124 335,104 320,91 340,88" fill="#fae094"/>
            <!-- Faint musical notes -->
            <text x="275" y="48" fill="#8be0b6" font-size="16" opacity="0.75">♪</text>
            <text x="304" y="36" fill="#f6d172" font-size="14" opacity="0.7">♫</text>
          </svg>
        `;
    }
  }

  class ExpeditionGame {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.ctx = this.canvas.getContext('2d');
      this.audio = new StolenStar.AudioManager();
      this.sabotageManager = new StolenStar.SabotageManager();
      if (typeof StolenStar.registerSabotages === 'function') {
        StolenStar.registerSabotages(this.sabotageManager);
      }

      // DOM elementų nuorodos
      this.ui = {
        timer: document.getElementById('hud-timer'),
        timerSpeedBadge: document.getElementById('hud-timer-speed'),
        nightTime: document.getElementById('hud-night-time'),
        nightProgressFill: document.getElementById('night-progress-fill'),
        zoneName: document.getElementById('hud-zone-name'),
        coords: document.getElementById('hud-coords'),
        shards: document.getElementById('hud-shards'),
        keys: document.getElementById('hud-keys'),
        keyChip: document.getElementById('hud-key-chip'),
        photo: document.getElementById('hud-photo'),
        photoChip: document.getElementById('hud-photo-chip'),
        score: document.getElementById('hud-score'),
        scoreChip: document.getElementById('hud-score-chip'),
        lives: document.getElementById('hud-lives'),
        checkpointLabel: document.getElementById('hud-checkpoint-label'),
        speedLabel: document.getElementById('hud-speed-label'),
        stageToast: document.getElementById('stage-toast'),
        stageActionBtn: document.getElementById('stage-action-btn'),
        sabotageCount: document.getElementById('sabotage-count'),
        sabotageList: document.getElementById('sabotage-list'),
        cluesCount: document.getElementById('clues-count'),
        cluesList: document.getElementById('clues-list'),

        // Modals
        modalStart: document.getElementById('modal-start'),
        modalStory: document.getElementById('modal-story'),
        modalRiddle: document.getElementById('modal-riddle'),
        modalClock: document.getElementById('modal-clock'),
        modalPause: document.getElementById('modal-pause'),
        modalVictory: document.getElementById('modal-victory'),
        modalDefeat: document.getElementById('modal-defeat'),

        // Clock puzzle modal elements (19 trukdis)
        clockBadge: document.getElementById('clock-badge'),
        clockTitle: document.getElementById('clock-title'),
        clockStatusPill: document.getElementById('clock-status-pill'),
        clockIntro: document.getElementById('clock-intro'),
        clockWorkspace: document.getElementById('clock-puzzle-workspace'),
        clockBoardLabel: document.getElementById('clock-board-label'),
        clockRightLabel: document.getElementById('clock-right-label'),
        clockBoardFrame: document.getElementById('clock-board-frame'),
        clockBoard: document.getElementById('clock-board'),
        clockTray: document.getElementById('clock-tray'),
        clockCompleteView: document.getElementById('clock-complete-view'),
        clockCompleteCanvas: document.getElementById('clock-complete-canvas'),
        clockCompleteFlash: document.getElementById('clock-complete-flash'),
        clockPhotoText: document.getElementById('clock-photo-text'),
        clockHint: document.getElementById('clock-hint'),
        btnClockClose: document.getElementById('btn-clock-close'),

        // Pause modal elements
        pauseZonePill: document.getElementById('pause-zone-pill'),
        pauseCoordsMeta: document.getElementById('pause-coords-meta'),
        pauseMapCanvas: document.getElementById('pause-map-canvas'),
        pauseStoryCount: document.getElementById('pause-story-count'),
        pauseStoryList: document.getElementById('pause-story-list'),
        btnPauseResume: document.getElementById('btn-pause-resume'),
        btnPauseRestart: document.getElementById('btn-pause-restart'),

        // Riddle modal elements
        riddleQuestion: document.getElementById('riddle-question'),
        riddleOptions: document.getElementById('riddle-options'),

        // Story card elements
        storyBadge: document.getElementById('story-badge'),
        storyTitle: document.getElementById('story-title'),
        storyPausePill: document.getElementById('story-pause-pill'),
        storyIllustration: document.getElementById('story-illustration'),
        storyTextBox: document.getElementById('story-text-box'),
        storyText: document.getElementById('story-text'),
        typewriterCursor: document.getElementById('typewriter-cursor'),
        btnStoryTypeSound: document.getElementById('btn-story-type-sound'),
        btnStorySkip: document.getElementById('btn-story-skip'),
        btnStoryContinue: document.getElementById('btn-story-continue'),

        // End screens
        victoryStats: document.getElementById('victory-stats'),
        defeatStats: document.getElementById('defeat-stats'),

        // Buttons
        btnStart: document.getElementById('btn-start-game'),
        btnVictoryRestart: document.getElementById('btn-victory-restart'),
        btnDefeatRestart: document.getElementById('btn-defeat-restart'),
        btnHudRestart: document.getElementById('btn-hud-restart'),
        btnToggleMusic: document.getElementById('btn-toggle-music'),
        btnToggleSfx: document.getElementById('btn-toggle-sfx'),
        btnTestDamage: document.getElementById('btn-test-damage'),
        btnTestTimeout: document.getElementById('btn-test-timeout'),
      };

      // Įvesties būsena
      this.keys = new Set();

      // Pasaulio ir veikėjo būsena
      this.state = GAME_STATE.START;
      this.elapsedVisualTime = 0;
      this.lastFrameTimestamp = 0;
      this.toastTimeoutId = null;
      this.screenShakeTime = 0;
      this.activeRiddle = null;
      this.currentTimeMultiplier = 1.0;

      // 19 trukdis – Užburto laikrodžio 3×3 dėlionės būsena
      this.clockPuzzle = {
        initialized: false,
        solved: false,
        placed: Array(9).fill(false),
        trayOrder: [],
        selectedPieceId: null,
        edges: null,
        onSolved: null,
        img: null,
        imgLoaded: false,
        imgFailed: false,
        dragState: null,
      };

      // Typewriter būsena
      this.typewriter = {
        fullText: '',
        visibleChars: 0,
        timerId: null,
        activeShard: null,
        isReplayReview: false,
      };

      // Sniego dalelės atmosferai
      this.snowflakes = Array.from({ length: 78 }, () => ({
        x: Math.random() * this.canvas.width,
        y: Math.random() * this.canvas.height,
        r: 1.1 + Math.random() * 2.2,
        speedY: 18 + Math.random() * 30,
        driftX: -12 + Math.random() * 24,
        alpha: 0.25 + Math.random() * 0.5,
      }));

      // Grinčo žalių pėdsakų koordinatės nuo dirbtuvių į šiaurę
      this.grinchTracks = this.buildGrinchTrackPoints();

      this.initGameState();
      this.bindEvents();
      this.sabotageManager.initAll(this.getSabotageContext());
      this.renderSidebarSabotages();
      this.renderSidebarClues();
      this.updateHud();

      requestAnimationFrame((ts) => this.loop(ts));
    }

    buildGrinchTrackPoints() {
      const route = [
        [365, 1605], [440, 1645], [535, 1680], [640, 1685], [750, 1690],
        [860, 1685], [980, 1672], [1105, 1664], [1230, 1655], [1355, 1656],
        [1490, 1662], [1640, 1672], [1790, 1680], [1940, 1678], [2090, 1668],
        [635, 1515], [600, 1375], [575, 1225], [610, 1075], [665, 920],
        [795, 840], [935, 795], [1085, 782], [1235, 780], [1385, 780],
        [1545, 780], [1705, 780], [1865, 780], [2025, 780], [2185, 780],
        [2345, 765], [2505, 695], [2665, 605], [2805, 515], [2920, 445],
      ];
      const scale = CONFIG.WORLD_SCALE || 1;
      return route.map(([x, y], index) => ({
        x: Math.round(x * scale),
        y: Math.round(y * scale),
        offset: index % 2 === 0 ? -5 : 5,
      }));
    }

    initGameState() {
      this.remainingTime = CONFIG.TOTAL_TIME_SECONDS;
      this.lives = CONFIG.MAX_LIVES;
      this.invulnerableTimer = 0;
      this.currentSpeedMultiplier = 1.0;
      this.lakeshoreHintShown = false;
      this.bridgeLakeReminderShown = false;
      this.resetBridgeCollapseState();

      this.player = {
        x: CONFIG.PLAYER_START.x,
        y: CONFIG.PLAYER_START.y,
        radius: CONFIG.PLAYER_RADIUS,
        vx: 0,
        vy: 0,
        facingX: 1,
        facingY: 0,
        walkCycle: 0,
        isJumping: false,
        jumpTimer: 0,
        jumpCooldown: 0,
        jumpHeight: 0,
      };

      this.camera = {
        x: 0,
        y: 0,
      };

      // Kontroliniai taškai su pradine būsena
      this.checkpoints = CONFIG.CHECKPOINTS.map((cp) => ({
        ...cp,
        activated: Boolean(cp.isInitial),
        savedRemainingTime: cp.isInitial ? CONFIG.TOTAL_TIME_SECONDS : null,
      }));
      this.activeCheckpoint = this.checkpoints[0];

      // Šukės – pilnas 12 šukių rinkinys, žemėlapyje aktyvuotos tik enabledInMvp
      this.shards = CONFIG.SHARDS.map((shard) => ({
        ...shard,
        collected: false,
      }));
      this.collectedClues = [];
      this.score = 0;
      this.gifts = (CONFIG.GIFT_PICKUPS || []).map((g) => ({
        ...g,
        collected: false,
      }));
      this.activeActionPrompt = null;
      this.setActionPrompt(null);
      this.currentZone = this.findZoneAt(this.player.x, this.player.y);

      this.updateCamera(1);
    }

    addScore(amount) {
      if (!amount || amount <= 0) return this.score;
      this.score += amount;
      if (this.ui.score) {
        this.ui.score.textContent = String(this.score);
      }
      return this.score;
    }

    spendScore(amount) {
      if (!amount || amount <= 0) return true;
      if (this.score < amount) return false;
      this.score -= amount;
      if (this.ui.score) {
        this.ui.score.textContent = String(this.score);
      }
      return true;
    }

    getScore() {
      return this.score;
    }

    setActionPrompt(promptConfig) {
      const btn = this.ui.stageActionBtn;
      if (!btn) return;
      if (!promptConfig || this.state !== GAME_STATE.PLAYING) {
        this.activeActionPrompt = null;
        btn.hidden = true;
        return;
      }
      this.activeActionPrompt = promptConfig;
      btn.hidden = false;
      btn.classList.toggle('is-insufficient', Boolean(promptConfig.insufficient));
      const desiredHtml = `${promptConfig.label} <kbd>${promptConfig.key || 'E'}</kbd>`;
      if (btn.innerHTML !== desiredHtml) {
        btn.innerHTML = desiredHtml;
      }
    }

    triggerActionPrompt() {
      if (this.state !== GAME_STATE.PLAYING || !this.activeActionPrompt) return;
      if (typeof this.activeActionPrompt.onTrigger === 'function') {
        this.activeActionPrompt.onTrigger();
      }
    }

    getActiveMvpShards() {
      return this.shards.filter((s) => s.enabledInMvp);
    }

    getCollectedShardsCount() {
      return this.shards.filter((s) => s.collected).length;
    }

    getSabotageContext() {
      return {
        game: this,
        config: CONFIG,
        player: this.player,
        camera: this.camera,
        remainingTime: this.remainingTime,
        lives: this.lives,
        score: this.score,
        currentZone: this.currentZone,
        damagePlayer: (amount = 1, source = 'Grinčo trukdis') => this.damagePlayer(amount, source),
        showToast: (msg, tone) => this.showToast(msg, tone),
        addScore: (amount) => this.addScore(amount),
        spendScore: (amount) => this.spendScore(amount),
        getScore: () => this.getScore(),
        setActionPrompt: (cfg) => this.setActionPrompt(cfg),
        openRiddleModal: (questionObj, onAnswer) => this.openRiddleModal(questionObj, onAnswer),
        closeRiddleModal: () => this.closeRiddleModal(),
        openClockModal: (opts) => this.openClockModal(opts),
        closeClockModal: () => this.closeClockModal(),
        openFakeShardModal: (fakeShard, isReplayReview) => this.openFakeShardModal(fakeShard, isReplayReview),
        openStolenShardModal: (shard, onClaimed, onCancel) => this.openStolenShardModal(shard, onClaimed, onCancel),
      };
    }

    bindEvents() {
      window.addEventListener('keydown', (e) => {
        const key = e.key.toLowerCase();

        // ESC: pirmiausia uždaro atidarytą modalinį langą (istorijos kortelę, mįslę arba laikrodžio dėlionę),
        // o aktyviame žaidime / pauzėje perjungia pauzės būseną
        if (key === 'escape') {
          if (this.state === GAME_STATE.STORY_CARD) {
            e.preventDefault();
            this.closeStoryCard();
            return;
          }
          if (this.state === GAME_STATE.RIDDLE) {
            e.preventDefault();
            this.cancelRiddleModal();
            return;
          }
          if (this.state === GAME_STATE.CLOCK_PUZZLE) {
            e.preventDefault();
            this.closeClockModal();
            return;
          }
          if (this.state === GAME_STATE.PAUSED) {
            e.preventDefault();
            this.closePauseMenu();
            return;
          }
          if (this.state === GAME_STATE.PLAYING) {
            e.preventDefault();
            this.openPauseMenu();
            return;
          }
          return;
        }

        if (this.state === GAME_STATE.PAUSED || this.state === GAME_STATE.CLOCK_PUZZLE) {
          return;
        }

        if (this.state === GAME_STATE.RIDDLE) {
          if (['1', '2', '3', '4'].includes(key) && this.activeRiddle) {
            const idx = Number(key) - 1;
            if (idx < this.activeRiddle.optionsCount) {
              e.preventDefault();
              this.submitRiddleAnswer(idx);
            }
          }
          return;
        }

        if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
          if (this.state === GAME_STATE.PLAYING) {
            e.preventDefault();
          }
          this.keys.add(key);
          return;
        }

        if (this.state === GAME_STATE.PLAYING && (key === ' ' || e.code === 'Space')) {
          e.preventDefault();
          this.triggerPlayerJump();
          return;
        }

        if (this.state === GAME_STATE.PLAYING && key === 'e' && this.activeActionPrompt) {
          e.preventDefault();
          this.triggerActionPrompt();
          return;
        }

        if (this.state === GAME_STATE.STORY_CARD && (key === 'enter' || key === ' ')) {
          e.preventDefault();
          if (this.typewriter.visibleChars < this.typewriter.fullText.length) {
            this.completeTypewriterImmediately();
          } else {
            this.handleStoryContinue();
          }
        }
      });

      window.addEventListener('keyup', (e) => {
        this.keys.delete(e.key.toLowerCase());
      });

      window.addEventListener('blur', () => {
        this.keys.clear();
      });

      // Pradžia, pauzė ir restart
      this.ui.btnStart.addEventListener('click', () => {
        this.audio.ensureContext();
        this.startExpedition();
      });

      if (this.ui.stageActionBtn) {
        this.ui.stageActionBtn.addEventListener('click', () => {
          this.triggerActionPrompt();
          if (document.activeElement && typeof document.activeElement.blur === 'function') {
            document.activeElement.blur();
          }
        });
      }

      if (this.ui.btnPauseResume) {
        this.ui.btnPauseResume.addEventListener('click', () => this.closePauseMenu());
      }
      if (this.ui.btnPauseRestart) {
        this.ui.btnPauseRestart.addEventListener('click', () => this.restartGame());
      }

      this.ui.btnVictoryRestart.addEventListener('click', () => this.restartGame());
      this.ui.btnDefeatRestart.addEventListener('click', () => this.restartGame());
      this.ui.btnHudRestart.addEventListener('click', () => this.restartGame());

      // Muzikos ir garso jungikliai HUD juostoje
      if (this.ui.btnToggleMusic) {
        this.ui.btnToggleMusic.addEventListener('click', () => {
          const enabled = this.audio.toggleMusic();
          this.ui.btnToggleMusic.textContent = enabled ? '🎵' : '🔕';
          this.ui.btnToggleMusic.setAttribute('aria-pressed', String(enabled));
        });
      }

      this.ui.btnToggleSfx.addEventListener('click', () => {
        const enabled = this.audio.toggleSfx();
        this.ui.btnToggleSfx.textContent = enabled ? '🔊' : '🔇';
        this.ui.btnToggleSfx.setAttribute('aria-pressed', String(enabled));
      });

      // Istorijos kortelės valdikliai
      this.ui.storyTextBox.addEventListener('click', () => this.completeTypewriterImmediately());
      this.ui.btnStorySkip.addEventListener('click', () => this.completeTypewriterImmediately());
      this.ui.btnStoryContinue.addEventListener('click', () => this.handleStoryContinue());

      this.ui.btnStoryTypeSound.addEventListener('click', () => {
        const enabled = this.audio.toggleTypewriterSound();
        this.ui.btnStoryTypeSound.textContent = enabled
          ? '🔈 Teksto garselis: Įjungtas'
          : '🔇 Teksto garselis: Išjungtas';
        this.ui.btnStoryTypeSound.setAttribute('aria-pressed', String(enabled));
      });

      // MVP testavimo mygtukai (gyvybių/checkpoint ir pralaimėjimo patikrai be Grinčo trukdžių)
      this.ui.btnTestDamage.addEventListener('click', () => {
        if (this.state !== GAME_STATE.PLAYING) {
          this.showToast('Pirmiausia pradėk ekspediciją.', 'default');
          return;
        }
        this.damagePlayer(1, 'MVP testinė žala');
      });

      this.ui.btnTestTimeout.addEventListener('click', () => {
        if (this.state !== GAME_STATE.PLAYING) {
          this.showToast('Pirmiausia pradėk ekspediciją.', 'default');
          return;
        }
        this.remainingTime = 5;
        this.updateHud();
        this.showToast('Testas: liko 5 sekundės iki Kūčių vidurnakčio!', 'warning');
      });
      if (this.ui.btnClockClose) {
        this.ui.btnClockClose.addEventListener('click', () => this.closeClockModal());
      }
    }

    startExpedition() {
      if (this.state !== GAME_STATE.START) return;
      this.state = GAME_STATE.PLAYING;
      this.lastModalClosedTime = this.elapsedVisualTime;
      this.keys.clear();
      this.hideAllModals();
      if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }
      this.audio.startMusic();
      this.audio.setMusicDucked(false);
      const timeMult = this.sabotageManager.computeTimeMultiplier(this.getSabotageContext());
      if (timeMult > 1) {
        const warn =
          (CONFIG.ENCHANTED_CLOCK && CONFIG.ENCHANTED_CLOCK.startWarning) ||
          'Grinčas užbūrė laikrodį – laikas bėga 2× greičiau! Surask ir pataisyk laikrodį.';
        this.showToast(warn, 'warning');
      } else {
        this.showToast('Ekspedicija prasidėjo! Sek žalius pėdsakus ir ieškok šukių.', 'gold');
      }
      this.updateHud();
    }

    restartGame() {
      this.stopTypewriter();
      this.activeRiddle = null;
      this.resetClockPuzzleState();
      this.keys.clear();
      this.initGameState();
      this.sabotageManager.resetAll(this.getSabotageContext(), 'restart');
      this.renderSidebarSabotages();
      this.renderSidebarClues();
      this.hideAllModals();
      this.state = GAME_STATE.PLAYING;
      this.lastModalClosedTime = this.elapsedVisualTime;
      this.audio.setBlizzardIntensity(0);
      this.audio.stopAllFileSfx();
      this.audio.startMusic();
      this.audio.setMusicDucked(false);
      this.updateHud();
      const timeMult = this.sabotageManager.computeTimeMultiplier(this.getSabotageContext());
      if (timeMult > 1) {
        const warn =
          (CONFIG.ENCHANTED_CLOCK && CONFIG.ENCHANTED_CLOCK.startWarning) ||
          'Grinčas užbūrė laikrodį – laikas bėga 2× greičiau! Surask ir pataisyk laikrodį.';
        this.showToast(warn, 'warning');
      } else {
        this.showToast(`Ekspedicija paleista iš naujo. Laikas atstatytas į ${formatCountdown(CONFIG.TOTAL_TIME_SECONDS)}.`, 'gold');
      }
    }

    hideAllModals() {
      this.ui.modalStart.classList.remove('active');
      this.ui.modalStory.classList.remove('active');
      if (this.ui.modalRiddle) {
        this.ui.modalRiddle.classList.remove('active');
      }
      if (this.ui.modalClock) {
        this.ui.modalClock.classList.remove('active');
      }
      if (this.ui.modalPause) {
        this.ui.modalPause.classList.remove('active');
      }
      this.ui.modalVictory.classList.remove('active');
      this.ui.modalDefeat.classList.remove('active');
    }

    openPauseMenu() {
      if (this.state !== GAME_STATE.PLAYING || !this.ui.modalPause) return;
      this.setActionPrompt(null);
      this.state = GAME_STATE.PAUSED;
      this.keys.clear();
      this.player.vx = 0;
      this.player.vy = 0;
      this.audio.setBlizzardIntensity(0);
      this.audio.stopAllFileSfx();
      this.audio.setMusicDucked(true);

      if (this.ui.pauseZonePill && this.currentZone) {
        this.ui.pauseZonePill.textContent = this.currentZone.shortName || this.currentZone.name;
      }
      if (this.ui.pauseCoordsMeta) {
        this.ui.pauseCoordsMeta.textContent = `X: ${Math.round(this.player.x)} • Y: ${Math.round(this.player.y)}`;
      }

      this.renderPauseMap();
      this.renderPauseStoryList();
      this.ui.modalPause.classList.add('active');
      this.updateHud();
    }

    closePauseMenu() {
      if (this.state !== GAME_STATE.PAUSED || !this.ui.modalPause) return;
      this.ui.modalPause.classList.remove('active');
      this.state = GAME_STATE.PLAYING;
      this.lastFrameTimestamp = 0;
      this.lastModalClosedTime = this.elapsedVisualTime;
      this.keys.clear();
      this.audio.setMusicDucked(false);
      this.updateHud();
      if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }
    }

    getSortedCollectedShards() {
      return this.collectedClues.slice().sort((a, b) => a.id - b.id);
    }

    renderPauseStoryList() {
      if (!this.ui.pauseStoryList || !this.ui.pauseStoryCount) return;
      const sorted = this.getSortedCollectedShards();
      this.ui.pauseStoryCount.textContent = `${sorted.length}/${CONFIG.TOTAL_SHARDS_COUNT}`;

      if (sorted.length === 0) {
        this.ui.pauseStoryList.innerHTML = `
          <p class="empty-state">
            Dar nesurinkta nė viena tikroji žvaigždės šukė. Surastos istorijos dalys čia bus išrikiuotos pagal numerį (#1, #2, #3...).
          </p>
        `;
        return;
      }

      this.ui.pauseStoryList.innerHTML = '';
      for (const shard of sorted) {
        const entry = document.createElement('article');
        entry.className = 'pause-story-entry';
        entry.innerHTML = `
          <div class="pause-story-entry-head">
            <span class="pause-story-entry-title">${shard.title}</span>
            <span class="pause-story-entry-num">#${shard.id}</span>
          </div>
          <p class="pause-story-entry-zone">${shard.zoneName}</p>
          <p class="pause-story-entry-text">${shard.storyText}</p>
        `;
        this.ui.pauseStoryList.appendChild(entry);
      }
    }

    renderPauseMap() {
      const canvas = this.ui.pauseMapCanvas;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const mapW = canvas.width;
      const mapH = canvas.height;
      const scaleX = mapW / CONFIG.WORLD_WIDTH;
      const scaleY = mapH / CONFIG.WORLD_HEIGHT;

      ctx.save();
      ctx.clearRect(0, 0, mapW, mapH);

      // Fonas
      ctx.fillStyle = '#091522';
      ctx.fillRect(0, 0, mapW, mapH);

      // 5 zonos
      for (const zone of CONFIG.ZONES) {
        const b = zone.bounds;
        ctx.fillStyle = zone.palette.ground;
        ctx.fillRect(b.x * scaleX, b.y * scaleY, b.w * scaleX, b.h * scaleY);
        ctx.strokeStyle = 'rgba(182, 216, 245, 0.14)';
        ctx.lineWidth = 1;
        ctx.strokeRect(b.x * scaleX, b.y * scaleY, b.w * scaleX, b.h * scaleY);
      }

      // Reljefo detalės (ežero ledas, tarpeklis, tiltas, ola, takai)
      for (const feat of CONFIG.TERRAIN_FEATURES) {
        if (feat.type === 'ice_sheet') {
          ctx.fillStyle = 'rgba(72, 148, 198, 0.52)';
          roundedRectPath(ctx, feat.x * scaleX, feat.y * scaleY, feat.w * scaleX, feat.h * scaleY, 9);
          ctx.fill();
        } else if (feat.type === 'chasm') {
          ctx.fillStyle = '#050b13';
          ctx.fillRect(feat.x * scaleX, feat.y * scaleY, feat.w * scaleX, feat.h * scaleY);
        } else if (feat.type === 'bridge') {
          ctx.fillStyle = '#5fa7d6';
          ctx.fillRect(feat.x * scaleX, feat.y * scaleY, feat.w * scaleX, feat.h * scaleY);
        } else if (feat.type === 'cave_floor') {
          ctx.fillStyle = 'rgba(42, 54, 68, 0.9)';
          roundedRectPath(ctx, feat.x * scaleX, feat.y * scaleY, feat.w * scaleX, feat.h * scaleY, 7);
          ctx.fill();
        } else if (feat.type === 'path' && feat.points.length > 1) {
          ctx.strokeStyle = 'rgba(210, 232, 248, 0.36)';
          ctx.lineWidth = 4;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(feat.points[0][0] * scaleX, feat.points[0][1] * scaleY);
          for (let i = 1; i < feat.points.length; i++) {
            ctx.lineTo(feat.points[i][0] * scaleX, feat.points[i][1] * scaleY);
          }
          ctx.stroke();
        }
      }

      // Užšalusio ežero saugus pėdsakų takas iki šiaurinės pakrantės jungties
      for (const track of CONFIG.THIN_ICE_TRACKS || []) {
        if (track.length < 2) continue;
        ctx.save();
        ctx.strokeStyle = 'rgba(104, 214, 152, 0.72)';
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(track[0][0] * scaleX, track[0][1] * scaleY);
        for (let i = 1; i < track.length; i++) {
          ctx.lineTo(track[i][0] * scaleX, track[i][1] * scaleY);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Pagrindinės kliūtys (be teksto etikečių)
      for (const obs of CONFIG.OBSTACLES) {
        if (obs.shape === 'rect') {
          if (obs.kind === 'workshop') ctx.fillStyle = '#8b4e38';
          else if (obs.kind === 'chasm_wall') ctx.fillStyle = 'rgba(5, 11, 19, 0.85)';
          else if (obs.kind === 'cave_wall') ctx.fillStyle = '#1e2733';
          else ctx.fillStyle = 'rgba(58, 76, 94, 0.78)';
          ctx.fillRect(obs.x * scaleX, obs.y * scaleY, obs.w * scaleX, obs.h * scaleY);
        } else if (obs.shape === 'circle') {
          if (obs.kind === 'water_hole') ctx.fillStyle = '#0c2338';
          else if (obs.kind === 'pine') ctx.fillStyle = 'rgba(40, 108, 80, 0.72)';
          else ctx.fillStyle = 'rgba(72, 92, 112, 0.75)';
          ctx.beginPath();
          ctx.arc(obs.x * scaleX, obs.y * scaleY, Math.max(2.2, obs.r * scaleX), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Dabartinės kameros matymo rėmelis
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(
        this.camera.x * scaleX,
        this.camera.y * scaleY,
        this.canvas.width * scaleX,
        this.canvas.height * scaleY
      );
      ctx.setLineDash([]);

      // Kontroliniai taškai (žiburiai)
      for (const cp of this.checkpoints) {
        ctx.fillStyle = cp.activated ? '#7fd4f5' : 'rgba(180, 204, 224, 0.45)';
        ctx.beginPath();
        ctx.arc(cp.x * scaleX, cp.y * scaleY, 4.2, 0, Math.PI * 2);
        ctx.fill();
        if (cp.activated) {
          ctx.strokeStyle = 'rgba(127, 212, 245, 0.5)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(cp.x * scaleX, cp.y * scaleY, 7.2, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Aktyvios MVP šukės (nesurinktos – auksinės, surinktos – prislopintos)
      for (const shard of this.shards) {
        if (!shard.enabledInMvp) continue;
        const sx = shard.x * scaleX;
        const sy = shard.y * scaleY;
        if (shard.collected) {
          ctx.fillStyle = 'rgba(246, 209, 114, 0.35)';
          ctx.beginPath();
          ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = '#f6d172';
          ctx.beginPath();
          ctx.arc(sx, sy, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 244, 200, 0.85)';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      }

      // 19 trukdis – Užburto laikrodžio vieta apžvalginiame žemėlapyje
      this.drawClockMapMarker(ctx, scaleX, scaleY, 6.2);

      // 20 trukdis – Pabėgusio šešėlio su pavogta šuke žymeklis apžvalginiame žemėlapyje
      this.drawStolenShadowMapMarker(ctx, scaleX, scaleY, 5.4);

      // Aiškus ženklas apžvalginiame žemėlapyje, jei užšalusiame ežere dar liko nesurinktų šukių + pietinio įėjimo rodyklė
      const remainingLakeShards = this.shards.filter((s) => s.enabledInMvp && !s.collected && s.zoneId === 'frozen_lake').length;
      if (remainingLakeShards > 0) {
        const lakeZone = (CONFIG.ZONES || []).find((z) => z.id === 'frozen_lake');
        const lakeCp = (this.checkpoints || []).find((c) => c.id === 'cp-lake');
        if (lakeCp) {
          const ex = (lakeCp.x - 120) * scaleX;
          const ey = lakeCp.y * scaleY;
          ctx.save();
          ctx.fillStyle = '#7fd4f5';
          ctx.beginPath();
          ctx.moveTo(ex + 9, ey);
          ctx.lineTo(ex - 2, ey - 5);
          ctx.lineTo(ex + 1, ey);
          ctx.lineTo(ex - 2, ey + 5);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        if (lakeZone) {
          const bx = (lakeZone.bounds.x + lakeZone.bounds.w * 0.48) * scaleX;
          const by = (lakeZone.bounds.y + lakeZone.bounds.h * 0.84) * scaleY;
          const label = `✦ ${remainingLakeShards} ežere`;
          ctx.save();
          ctx.font = '700 10px Inter, system-ui, sans-serif';
          const tw = ctx.measureText(label).width;
          roundedRectPath(ctx, bx - tw / 2 - 7, by - 9, tw + 14, 18, 9);
          ctx.fillStyle = 'rgba(11, 25, 40, 0.88)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(246, 209, 114, 0.85)';
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.fillStyle = '#f6d172';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, bx, by + 0.5);
          ctx.restore();
        }
      }

      // Veikėjo dabartinė pozicija
      const px = this.player.x * scaleX;
      const py = this.player.y * scaleY;
      ctx.strokeStyle = 'rgba(255, 110, 115, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, 9.5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#c43b42';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(px, py, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }

    openRiddleModal(questionObj, onAnswer) {
      if (this.state !== GAME_STATE.PLAYING || !this.ui.modalRiddle || !questionObj) {
        return false;
      }

      this.state = GAME_STATE.RIDDLE;
      this.keys.clear();
      this.player.vx = 0;
      this.player.vy = 0;
      this.audio.setMusicDucked(true);

      this.activeRiddle = {
        optionsCount: questionObj.options.length,
        onAnswer,
      };

      this.ui.riddleQuestion.textContent = questionObj.question;
      this.ui.riddleOptions.innerHTML = '';

      questionObj.options.forEach((optText, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'riddle-option-btn';
        btn.dataset.optionIndex = String(idx);

        const badge = document.createElement('span');
        badge.className = 'riddle-key-badge';
        badge.textContent = String(idx + 1);

        const label = document.createElement('span');
        label.textContent = optText;

        btn.appendChild(badge);
        btn.appendChild(label);
        btn.addEventListener('click', () => this.submitRiddleAnswer(idx));
        this.ui.riddleOptions.appendChild(btn);
      });

      this.ui.modalRiddle.classList.add('active');
      return true;
    }

    submitRiddleAnswer(selectedIndex) {
      if (this.state !== GAME_STATE.RIDDLE || !this.activeRiddle) return;
      const callback = this.activeRiddle.onAnswer;
      this.closeRiddleModal();
      if (typeof callback === 'function') {
        callback(selectedIndex);
      }
    }

    cancelRiddleModal() {
      if (this.state !== GAME_STATE.RIDDLE || !this.activeRiddle) return;
      const callback = this.activeRiddle.onAnswer;
      this.closeRiddleModal();
      if (typeof callback === 'function') {
        callback(-1);
      }
    }

    closeRiddleModal() {
      if (!this.ui.modalRiddle) return;
      this.ui.modalRiddle.classList.remove('active');
      this.activeRiddle = null;
      this.keys.clear();
      if (this.state === GAME_STATE.RIDDLE) {
        this.state = GAME_STATE.PLAYING;
        this.lastModalClosedTime = this.elapsedVisualTime;
        this.audio.setMusicDucked(false);
      }
      if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }
    }

    /* ======================================================================
       19 TRUKDIS – UŽBURTO LAIKRODŽIO 3×3 DĖLIONĖS MODALAS (1976 m. nuotrauka)
       ====================================================================== */

    resetClockPuzzleState() {
      const cp = this.clockPuzzle;
      this.cleanupClockDragGhost();
      cp.initialized = false;
      cp.solved = false;
      cp.placed = Array(9).fill(false);
      cp.trayOrder = [];
      cp.selectedPieceId = null;
      cp.edges = null;
      cp.onSolved = null;
    }

    cleanupClockDragGhost() {
      const cp = this.clockPuzzle;
      if (cp && cp.dragState) {
        if (cp.dragState.ghost && cp.dragState.ghost.parentNode) {
          cp.dragState.ghost.parentNode.removeChild(cp.dragState.ghost);
        }
        if (cp.dragState.sourceEl) {
          cp.dragState.sourceEl.classList.remove('is-dragging');
        }
        if (cp.dragState.onMove) window.removeEventListener('pointermove', cp.dragState.onMove);
        if (cp.dragState.onUp) window.removeEventListener('pointerup', cp.dragState.onUp);
        if (cp.dragState.onCancel) window.removeEventListener('pointercancel', cp.dragState.onCancel);
        cp.dragState = null;
      }
      if (this.ui && this.ui.clockBoard) {
        this.ui.clockBoard.querySelectorAll('.clock-slot.is-hover').forEach((el) => el.classList.remove('is-hover'));
      }
    }

    ensureClockPhotoLoaded() {
      const cp = this.clockPuzzle;
      if (cp.img) return;
      const cfg = CONFIG.ENCHANTED_CLOCK || {};
      const src = cfg.imagePath || 'assets/images/santa_grinch_50y.jpeg';
      const img = new Image();
      img.onload = () => {
        cp.imgLoaded = true;
        cp.imgFailed = false;
        if (this.state === GAME_STATE.CLOCK_PUZZLE) {
          this.renderClockModalContents();
        }
      };
      img.onerror = () => {
        cp.imgLoaded = false;
        cp.imgFailed = true;
        if (this.state === GAME_STATE.CLOCK_PUZZLE) {
          this.renderClockModalContents();
        }
      };
      img.src = src;
      cp.img = img;
    }

    initClockPuzzleLayout() {
      const cp = this.clockPuzzle;
      if (cp.initialized) return;

      // Sugeneruojame tarpusavyje susijungiančias 3×3 dėlionės iškyšas (+1) ir įdubas (-1)
      const hEdges = Array.from({ length: 2 }, () =>
        Array.from({ length: 3 }, () => (Math.random() < 0.5 ? 1 : -1))
      );
      const vEdges = Array.from({ length: 3 }, () =>
        Array.from({ length: 2 }, () => (Math.random() < 0.5 ? 1 : -1))
      );
      const edges = [];
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          edges.push({
            top: r === 0 ? 0 : -hEdges[r - 1][c],
            bottom: r === 2 ? 0 : hEdges[r][c],
            left: c === 0 ? 0 : -vEdges[r][c - 1],
            right: c === 2 ? 0 : vEdges[r][c],
          });
        }
      }
      cp.edges = edges;
      cp.placed = Array(9).fill(false);
      cp.selectedPieceId = null;

      // Fisher-Yates maišymas, užtikrinant kad detalės būtų išmaišytos
      const order = [0, 1, 2, 3, 4, 5, 6, 7, 8];
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
      cp.trayOrder = order;
      cp.initialized = true;
    }

    traceJigsawPiecePath(ctx, ox, oy, size, edges) {
      const tab = size * 0.21;
      const neck = size * 0.34;
      const head = size * 0.16;

      ctx.beginPath();
      ctx.moveTo(ox, oy);

      // Viršutinė kraštinė (kairė -> dešinė)
      if (!edges.top) {
        ctx.lineTo(ox + size, oy);
      } else {
        const s = -edges.top; // +1 = iškyša į viršų (-y)
        ctx.lineTo(ox + neck, oy);
        ctx.bezierCurveTo(ox + neck, oy + s * tab * 0.35, ox + size * 0.5 - head, oy + s * tab, ox + size * 0.5, oy + s * tab);
        ctx.bezierCurveTo(ox + size * 0.5 + head, oy + s * tab, ox + size - neck, oy + s * tab * 0.35, ox + size - neck, oy);
        ctx.lineTo(ox + size, oy);
      }

      // Dešinė kraštinė (viršus -> apačia)
      if (!edges.right) {
        ctx.lineTo(ox + size, oy + size);
      } else {
        const s = edges.right; // +1 = iškyša į dešinę (+x)
        ctx.lineTo(ox + size, oy + neck);
        ctx.bezierCurveTo(ox + size + s * tab * 0.35, oy + neck, ox + size + s * tab, oy + size * 0.5 - head, ox + size + s * tab, oy + size * 0.5);
        ctx.bezierCurveTo(ox + size + s * tab, oy + size * 0.5 + head, ox + size + s * tab * 0.35, oy + size - neck, ox + size, oy + size - neck);
        ctx.lineTo(ox + size, oy + size);
      }

      // Apatinė kraštinė (dešinė -> kairė)
      if (!edges.bottom) {
        ctx.lineTo(ox, oy + size);
      } else {
        const s = edges.bottom; // +1 = iškyša į apačią (+y)
        ctx.lineTo(ox + size - neck, oy + size);
        ctx.bezierCurveTo(ox + size - neck, oy + size + s * tab * 0.35, ox + size * 0.5 + head, oy + size + s * tab, ox + size * 0.5, oy + size + s * tab);
        ctx.bezierCurveTo(ox + size * 0.5 - head, oy + size + s * tab, ox + neck, oy + size + s * tab * 0.35, ox + neck, oy + size);
        ctx.lineTo(ox, oy + size);
      }

      // Kairė kraštinė (apačia -> viršus)
      if (!edges.left) {
        ctx.lineTo(ox, oy);
      } else {
        const s = -edges.left; // +1 = iškyša į kairę (-x)
        ctx.lineTo(ox, oy + size - neck);
        ctx.bezierCurveTo(ox + s * tab * 0.35, oy + size - neck, ox + s * tab, oy + size * 0.5 + head, ox + s * tab, oy + size * 0.5);
        ctx.bezierCurveTo(ox + s * tab, oy + size * 0.5 - head, ox + s * tab * 0.35, oy + neck, ox, oy + neck);
        ctx.lineTo(ox, oy);
      }

      ctx.closePath();
    }

    drawClockSourceImage(ctx, w, h) {
      const cp = this.clockPuzzle;
      if (cp.imgLoaded && cp.img && cp.img.naturalWidth > 0) {
        // Iškerpame kvadratinį centrą (cover), kad 3×3 dėlionė būtų proporcinga
        const iw = cp.img.naturalWidth;
        const ih = cp.img.naturalHeight;
        const side = Math.min(iw, ih);
        const sx = (iw - side) * 0.5;
        const sy = (ih - side) * 0.5;
        ctx.drawImage(cp.img, sx, sy, side, side, 0, 0, w, h);
        return;
      }

      // Tvarkingas vizualus 1976 m. senovinės nuotraukos fallback (jei failas dar kraunamas ar nepasiekiamas)
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#5a422b');
      bg.addColorStop(0.6, '#7a5c3c');
      bg.addColorStop(1, '#3d2a19');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Sniego kalva ir eglutės fone
      ctx.fillStyle = '#c8b08a';
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.92, w * 0.7, h * 0.25, 0, 0, Math.PI * 2);
      ctx.fill();

      // Senovinė eglutė centre
      ctx.fillStyle = '#3f4f35';
      ctx.beginPath();
      ctx.moveTo(w * 0.5, h * 0.16);
      ctx.lineTo(w * 0.34, h * 0.68);
      ctx.lineTo(w * 0.66, h * 0.68);
      ctx.closePath();
      ctx.fill();

      // Kalėdų Senelio siluetas (kairėje)
      ctx.fillStyle = '#8b3528';
      ctx.beginPath();
      ctx.ellipse(w * 0.33, h * 0.66, w * 0.12, h * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ead7b8';
      ctx.beginPath();
      ctx.arc(w * 0.33, h * 0.48, w * 0.08, 0, Math.PI * 2);
      ctx.fill();

      // Grinčo siluetas (dešinėje)
      ctx.fillStyle = '#5b7242';
      ctx.beginPath();
      ctx.ellipse(w * 0.67, h * 0.66, w * 0.11, h * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(w * 0.67, h * 0.48, w * 0.075, 0, Math.PI * 2);
      ctx.fill();

      // Senovinis „1976“ įspaudas
      ctx.fillStyle = 'rgba(245, 224, 178, 0.88)';
      ctx.font = `bold ${Math.round(w * 0.075)}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.fillText('1976', w * 0.5, h * 0.9);
    }

    createClockPieceCanvas(pieceId, cellSize = 96, pad = 22) {
      const cp = this.clockPuzzle;
      const r = Math.floor(pieceId / 3);
      const c = pieceId % 3;
      const fullBoard = cellSize * 3;
      const total = cellSize + pad * 2;
      const canvas = document.createElement('canvas');
      canvas.width = total;
      canvas.height = total;
      const ctx = canvas.getContext('2d');

      ctx.save();
      this.traceJigsawPiecePath(ctx, pad, pad, cellSize, cp.edges[pieceId]);
      ctx.clip();
      ctx.translate(pad - c * cellSize, pad - r * cellSize);
      this.drawClockSourceImage(ctx, fullBoard, fullBoard);
      ctx.restore();

      // Subtilus auksinis/sepijos detalės kraštelis
      ctx.save();
      this.traceJigsawPiecePath(ctx, pad, pad, cellSize, cp.edges[pieceId]);
      ctx.strokeStyle = 'rgba(255, 224, 148, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();

      return canvas;
    }

    openClockModal(opts = {}) {
      if (this.state !== GAME_STATE.PLAYING || !this.ui.modalClock) return;
      this.setActionPrompt(null);
      this.state = GAME_STATE.CLOCK_PUZZLE;
      this.keys.clear();
      this.player.vx = 0;
      this.player.vy = 0;
      this.audio.setMusicDucked(true);
      this.audio.setBlizzardIntensity(0);
      this.audio.stopAllFileSfx();

      const cp = this.clockPuzzle;
      cp.onSolved = typeof opts.onSolved === 'function' ? opts.onSolved : null;
      if (opts.alreadySolved) {
        cp.solved = true;
      } else {
        this.initClockPuzzleLayout();
      }
      this.ensureClockPhotoLoaded();

      this.renderClockModalContents();
      this.ui.modalClock.classList.add('active');
      this.updateHud();
    }

    closeClockModal() {
      if (!this.ui.modalClock) return;
      this.cleanupClockDragGhost();
      this.ui.modalClock.classList.remove('active');
      this.keys.clear();
      if (this.state === GAME_STATE.CLOCK_PUZZLE) {
        this.state = GAME_STATE.PLAYING;
        this.lastModalClosedTime = this.elapsedVisualTime;
        this.audio.setMusicDucked(false);
      }
      if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }
      this.updateHud();
    }

    renderClockModalContents(justSolved = false) {
      const cp = this.clockPuzzle;
      const cfg = CONFIG.ENCHANTED_CLOCK || {};
      const placedCount = cp.placed.filter(Boolean).length;

      if (cp.solved) {
        if (this.ui.clockTitle) this.ui.clockTitle.textContent = '1976 m. nuotrauka laikrodyje';
        if (this.ui.clockStatusPill) this.ui.clockStatusPill.textContent = '✓ Laikrodis pataisytas • 1×';
        if (this.ui.clockIntro) this.ui.clockIntro.hidden = true;
        if (this.ui.clockBoardLabel) this.ui.clockBoardLabel.textContent = 'Atkurta 1976 m. nuotrauka';
        if (this.ui.clockRightLabel) this.ui.clockRightLabel.textContent = 'Laikrodžio istorija';
        if (this.ui.clockBoardFrame) this.ui.clockBoardFrame.classList.add('is-solved');
        if (this.ui.clockCompleteCanvas) this.ui.clockCompleteCanvas.hidden = false;
        if (this.ui.clockTray) this.ui.clockTray.hidden = true;
        if (this.ui.clockCompleteView) this.ui.clockCompleteView.hidden = false;
        if (this.ui.clockPhotoText && cfg.photoCaption) {
          this.ui.clockPhotoText.textContent = cfg.photoCaption;
        }
        if (this.ui.clockHint) {
          this.ui.clockHint.innerHTML = 'Nuotrauką gali vėl peržiūrėti priėjęs prie laikrodžio. Uždaryti: <kbd>ESC</kbd>';
        }
        if (this.ui.btnClockClose) this.ui.btnClockClose.textContent = 'Tęsti kelionę';
        this.renderClockCompletePhoto();

        if (justSolved && this.ui.clockCompleteFlash) {
          this.ui.clockCompleteFlash.classList.remove('is-flashing');
          void this.ui.clockCompleteFlash.offsetWidth;
          this.ui.clockCompleteFlash.classList.add('is-flashing');
        }
        return;
      }

      if (this.ui.clockTitle) this.ui.clockTitle.textContent = 'Pataisyk užburtą laikrodį';
      if (this.ui.clockStatusPill) this.ui.clockStatusPill.textContent = `⏸ Laikas sustabdytas • ${placedCount}/9`;
      if (this.ui.clockIntro) this.ui.clockIntro.hidden = false;
      if (this.ui.clockBoardLabel) this.ui.clockBoardLabel.textContent = 'Laikrodžio rėmelis (3×3)';
      if (this.ui.clockRightLabel) this.ui.clockRightLabel.textContent = 'Išbarstytos detalės';
      if (this.ui.clockBoardFrame) this.ui.clockBoardFrame.classList.remove('is-solved');
      if (this.ui.clockCompleteCanvas) this.ui.clockCompleteCanvas.hidden = true;
      if (this.ui.clockCompleteFlash) this.ui.clockCompleteFlash.classList.remove('is-flashing');
      if (this.ui.clockTray) this.ui.clockTray.hidden = false;
      if (this.ui.clockCompleteView) this.ui.clockCompleteView.hidden = true;
      if (this.ui.clockHint) {
        this.ui.clockHint.innerHTML = 'Tempk detales pele arba spausk detalę → spausk langelį. Uždaryti: <kbd>ESC</kbd>';
      }
      if (this.ui.btnClockClose) this.ui.btnClockClose.textContent = 'Uždaryti';

      this.renderClockBoard();
      this.renderClockTray();
    }

    renderClockCompletePhoto() {
      const canvas = this.ui.clockCompleteCanvas;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      this.drawClockSourceImage(ctx, canvas.width, canvas.height);

      // Subtilus senovinės nuotraukos vinjetės kraštas
      const vig = ctx.createRadialGradient(
        canvas.width * 0.5,
        canvas.height * 0.5,
        canvas.width * 0.32,
        canvas.width * 0.5,
        canvas.height * 0.5,
        canvas.width * 0.72
      );
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(30, 18, 8, 0.35)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    renderClockBoard() {
      const board = this.ui.clockBoard;
      const cp = this.clockPuzzle;
      if (!board || !cp.edges) return;
      board.innerHTML = '';

      const cell = 96;
      const pad = 22;

      for (let slotId = 0; slotId < 9; slotId++) {
        const r = Math.floor(slotId / 3);
        const c = slotId % 3;
        const slot = document.createElement('div');
        slot.className = 'clock-slot';
        slot.dataset.slotId = String(slotId);
        slot.style.left = `${c * cell}px`;
        slot.style.top = `${r * cell}px`;

        if (cp.placed[slotId]) {
          const placedCanvas = this.createClockPieceCanvas(slotId, cell, pad);
          placedCanvas.className = 'clock-slot-placed';
          placedCanvas.style.left = `${-pad}px`;
          placedCanvas.style.top = `${-pad}px`;
          slot.appendChild(placedCanvas);
        } else {
          // Brėžiame lengvą dėlionės lizdo kontūrą
          const guide = document.createElement('canvas');
          guide.width = cell + pad * 2;
          guide.height = cell + pad * 2;
          guide.className = 'clock-slot-outline';
          guide.style.left = `${-pad}px`;
          guide.style.top = `${-pad}px`;
          const gctx = guide.getContext('2d');
          this.traceJigsawPiecePath(gctx, pad, pad, cell, cp.edges[slotId]);
          gctx.fillStyle = 'rgba(240, 194, 89, 0.05)';
          gctx.fill();
          gctx.strokeStyle = 'rgba(232, 188, 96, 0.36)';
          gctx.lineWidth = 1.4;
          gctx.setLineDash([4, 4]);
          gctx.stroke();
          slot.appendChild(guide);

          // Click-to-place atsarginis būdas
          slot.addEventListener('click', () => {
            if (cp.selectedPieceId !== null) {
              this.tryPlaceClockPiece(cp.selectedPieceId, slotId, slot);
            }
          });
        }

        board.appendChild(slot);
      }
    }

    renderClockTray() {
      const tray = this.ui.clockTray;
      const cp = this.clockPuzzle;
      if (!tray || !cp.edges) return;
      tray.innerHTML = '';

      for (const pieceId of cp.trayOrder) {
        if (cp.placed[pieceId]) continue;

        const item = document.createElement('div');
        item.className = 'clock-tray-piece';
        if (cp.selectedPieceId === pieceId) {
          item.classList.add('is-selected');
        }
        item.dataset.pieceId = String(pieceId);
        const canvas = this.createClockPieceCanvas(pieceId, 96, 22);
        item.appendChild(canvas);

        item.addEventListener('pointerdown', (e) => {
          if (e.button !== 0 && e.pointerType === 'mouse') return;
          e.preventDefault();
          this.startClockPieceDrag(e, pieceId, item);
        });

        tray.appendChild(item);
      }
    }

    startClockPieceDrag(downEvent, pieceId, sourceEl) {
      const cp = this.clockPuzzle;
      this.cleanupClockDragGhost();

      const startX = downEvent.clientX;
      const startY = downEvent.clientY;
      let dragging = false;
      let ghost = null;

      const findTargetSlot = (clientX, clientY) => {
        if (!this.ui.clockBoard) return null;
        const rect = this.ui.clockBoard.getBoundingClientRect();
        const lx = clientX - rect.left;
        const ly = clientY - rect.top;
        if (lx < -20 || ly < -20 || lx > rect.width + 20 || ly > rect.height + 20) return null;
        const col = clamp(Math.floor(lx / (rect.width / 3)), 0, 2);
        const row = clamp(Math.floor(ly / (rect.height / 3)), 0, 2);
        const slotId = row * 3 + col;
        return this.ui.clockBoard.querySelector(`.clock-slot[data-slot-id="${slotId}"]`);
      };

      const onMove = (moveEvent) => {
        const dx = moveEvent.clientX - startX;
        const dy = moveEvent.clientY - startY;
        if (!dragging && Math.hypot(dx, dy) >= 7) {
          dragging = true;
          sourceEl.classList.add('is-dragging');
          ghost = this.createClockPieceCanvas(pieceId, 96, 22);
          ghost.className = 'clock-drag-ghost';
          ghost.style.width = '140px';
          ghost.style.height = '140px';
          document.body.appendChild(ghost);
          if (cp.dragState) cp.dragState.ghost = ghost;
        }
        if (dragging && ghost) {
          ghost.style.left = `${moveEvent.clientX}px`;
          ghost.style.top = `${moveEvent.clientY}px`;
          this.ui.clockBoard.querySelectorAll('.clock-slot.is-hover').forEach((el) => el.classList.remove('is-hover'));
          const hovered = findTargetSlot(moveEvent.clientX, moveEvent.clientY);
          if (hovered && !cp.placed[Number(hovered.dataset.slotId)]) {
            hovered.classList.add('is-hover');
          }
        }
      };

      const finish = (upEvent, cancelled) => {
        const wasDragging = dragging;
        this.cleanupClockDragGhost();

        if (cancelled) return;

        if (!wasDragging) {
          // Click-to-select / deselect atsarginis režimas
          cp.selectedPieceId = cp.selectedPieceId === pieceId ? null : pieceId;
          this.renderClockTray();
          return;
        }

        const slotEl = findTargetSlot(upEvent.clientX, upEvent.clientY);
        if (slotEl) {
          const slotId = Number(slotEl.dataset.slotId);
          this.tryPlaceClockPiece(pieceId, slotId, slotEl);
        }
      };

      const onUp = (upEvent) => finish(upEvent, false);
      const onCancel = (cancelEvent) => finish(cancelEvent, true);

      cp.dragState = { ghost: null, sourceEl, onMove, onUp, onCancel };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onCancel);
    }

    tryPlaceClockPiece(pieceId, slotId, slotEl) {
      const cp = this.clockPuzzle;
      if (cp.solved || cp.placed[slotId]) return;

      if (pieceId === slotId) {
        cp.placed[slotId] = true;
        cp.selectedPieceId = null;
        if (this.audio && typeof this.audio.playCollect === 'function') {
          this.audio.playCollect();
        }
        let justSolved = false;
        if (cp.placed.every(Boolean)) {
          cp.solved = true;
          justSolved = true;
          if (typeof cp.onSolved === 'function') {
            cp.onSolved();
          }
          this.updateHud();
        }
        this.renderClockModalContents(justSolved);
      } else {
        if (slotEl) {
          slotEl.classList.remove('is-wrong');
          void slotEl.offsetWidth;
          slotEl.classList.add('is-wrong');
        }
        if (this.audio && typeof this.audio.playTone === 'function') {
          this.audio.playTone(185, 0.09, 'triangle', 0.04, 0);
        }
      }
    }

    showToast(message, tone = 'default') {
      if (this.toastTimeoutId) {
        clearTimeout(this.toastTimeoutId);
      }
      this.ui.stageToast.textContent = message;
      this.ui.stageToast.className = 'stage-toast visible';
      if (tone === 'warning') this.ui.stageToast.classList.add('is-warning');
      if (tone === 'gold') this.ui.stageToast.classList.add('is-gold');

      this.toastTimeoutId = setTimeout(() => {
        this.ui.stageToast.classList.remove('visible');
      }, 3200);
    }

    /* ======================================================================
       GYVYBĖS (3 SNAIGĖS), CHECKPOINT IR LAIKO ATSUKIMAS
       ====================================================================== */

    damagePlayer(amount = 1, sourceLabel = 'Pavojus') {
      if (this.state !== GAME_STATE.PLAYING) return false;
      if (this.invulnerableTimer > 0) return false;

      this.lives = Math.max(0, this.lives - amount);
      this.screenShakeTime = 0.25;

      if (this.lives > 0) {
        this.invulnerableTimer = CONFIG.INVULNERABILITY_SECONDS;
        this.audio.playDamage();
        this.showToast(
          `${sourceLabel}: prarasta snaigė! Liko ${this.lives}/${CONFIG.MAX_LIVES}.`,
          'warning'
        );
      } else {
        this.respawnAtCheckpoint();
      }

      this.updateHud();
      return true;
    }

    triggerPlayerJump() {
      const p = this.player;
      if (this.state !== GAME_STATE.PLAYING) return;
      if (p.isJumping || p.jumpCooldown > 0) return;

      p.isJumping = true;
      p.jumpTimer = 0;
      p.jumpHeight = 0;
      this.audio.playTone(340, 0.08, 'sine', 0.045, 0);
      this.audio.playTone(500, 0.09, 'triangle', 0.04, 0.04);
    }

    respawnAtCheckpoint() {
      const cp = this.activeCheckpoint || this.checkpoints[0];
      this.player.x = cp.x;
      this.player.y = cp.y;
      this.player.vx = 0;
      this.player.vy = 0;
      this.player.isJumping = false;
      this.player.jumpTimer = 0;
      this.player.jumpCooldown = 0;
      this.player.jumpHeight = 0;
      this.lives = CONFIG.MAX_LIVES;
      this.invulnerableTimer = CONFIG.INVULNERABILITY_SECONDS;

      // Grąžiname laikmatį į tikslią reikšmę, buvusią aktyvavus šį checkpoint (saugiai apribojant [1, TOTAL_TIME_SECONDS])
      if (typeof cp.savedRemainingTime === 'number') {
        this.remainingTime = clamp(cp.savedRemainingTime, 1, CONFIG.TOTAL_TIME_SECONDS);
      }

      this.currentZone = this.findZoneAt(this.player.x, this.player.y);
      this.resetBridgeCollapseState();
      this.sabotageManager.resetAll(this.getSabotageContext(), 'checkpoint');
      this.audio.playRespawn();
      this.showToast(
        `Prarastos visos 3 snaigės! Grįžta į „${cp.name}“ — laikas atsuktas į ${formatCountdown(this.remainingTime)}.`,
        'warning'
      );
    }

    /* ======================================================================
       GRIŪVANČIO LEDO TILTO MECHANIKA (2 s įskilimas -> dar 2 s lūžis)
       ====================================================================== */

    resetBridgeCollapseState() {
      this.bridgeCollapse = {
        stillTime: 0,
        cracked: false,
        entrySide: 'west',
        safeGraceTimer: 0,
        lastX: null,
        lastY: null,
        collapsedHoles: [],
        iceShards: [],
      };
    }

    getActiveBridgeDeckRect() {
      const bridge = (CONFIG.TERRAIN_FEATURES || []).find((f) => f.type === 'bridge');
      if (!bridge) return null;
      const cfg = CONFIG.ICE_BRIDGE_COLLAPSE || {};
      const westInset = cfg.westInset || 87;
      const eastInset = cfg.eastInset || 27;
      return {
        x1: bridge.x + westInset,
        x2: bridge.x + bridge.w - eastInset,
        y1: bridge.y,
        y2: bridge.y + bridge.h,
      };
    }

    updateIceBridgeCollapse(dt) {
      const bc = this.bridgeCollapse;
      if (!bc) return;
      const cfg = CONFIG.ICE_BRIDGE_COLLAPSE || {};
      const crackDelay = cfg.crackDelay || 1.0;
      const collapseDelay = cfg.collapseDelay || 1.0;
      const totalDelay = crackDelay + collapseDelay;
      const moveResetDist = cfg.moveResetDist || 0.65;

      if (bc.safeGraceTimer > 0) {
        bc.safeGraceTimer = Math.max(0, bc.safeGraceTimer - dt);
      }

      // Atnaujiname įlūžusias properšas ir skrendančias ledo šukes
      for (let i = bc.collapsedHoles.length - 1; i >= 0; i--) {
        bc.collapsedHoles[i].remaining -= dt;
        if (bc.collapsedHoles[i].remaining <= 0) {
          bc.collapsedHoles.splice(i, 1);
        }
      }
      for (let i = bc.iceShards.length - 1; i >= 0; i--) {
        const s = bc.iceShards[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 120 * dt;
        s.life -= dt;
        if (s.life <= 0) bc.iceShards.splice(i, 1);
      }

      const deck = this.getActiveBridgeDeckRect();
      if (!deck) return;

      const p = this.player;
      const onBridge = p.x >= deck.x1 && p.x <= deck.x2 && p.y >= deck.y1 && p.y <= deck.y2;

      if (!onBridge) {
        if (p.y >= deck.y1 - 90 && p.y <= deck.y2 + 90) {
          bc.entrySide = p.x > deck.x2 ? 'east' : 'west';
        }
        bc.stillTime = 0;
        bc.cracked = false;
        bc.lastX = p.x;
        bc.lastY = p.y;
        return;
      }

      const movedDist = bc.lastX !== null && bc.lastY !== null ? Math.hypot(p.x - bc.lastX, p.y - bc.lastY) : 0;
      bc.lastX = p.x;
      bc.lastY = p.y;

      // Vos tik veikėjas pajuda (arba pašoka / turi saugumo langą), laikmatis ir įtrūkimai iškart nusinulina
      if (movedDist > moveResetDist || p.isJumping || bc.safeGraceTimer > 0) {
        bc.stillTime = 0;
        bc.cracked = false;
        return;
      }

      // Veikėjas stovi nejudėdamas ant ledo tilto
      bc.stillTime += dt;

      // Po 1 s: ledas įskyla
      if (!bc.cracked && bc.stillTime >= crackDelay) {
        bc.cracked = true;
        this.screenShakeTime = Math.max(this.screenShakeTime, 0.22);
        this.showToast('Po kojomis įskilo ledo tiltas! Judėk, kitaip už 1 sek. įlūši!', 'warning');
      }

      // Po dar 2 s (iš viso 4 s): ledas įlūžta ir veikėjas krinta į bedugnę
      if (bc.stillTime >= totalDelay) {
        const holeX = p.x;
        const holeY = p.y;
        bc.collapsedHoles.push({
          x: holeX,
          y: holeY,
          r: 34,
          remaining: cfg.holeDuration || 3.5,
          maxDuration: cfg.holeDuration || 3.5,
        });
        for (let i = 0; i < 16; i++) {
          const ang = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.25;
          const spd = 40 + Math.random() * 95;
          bc.iceShards.push({
            x: holeX,
            y: holeY,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 36,
            size: 3 + Math.random() * 3.5,
            life: 0.55 + Math.random() * 0.3,
            maxLife: 0.85,
          });
        }

        bc.stillTime = 0;
        bc.cracked = false;
        this.screenShakeTime = Math.max(this.screenShakeTime, 0.36);

        const livesBefore = this.lives;
        this.invulnerableTimer = 0;
        this.damagePlayer(1, 'Griūvantis ledo tiltas');

        // Jei snaigių dar liko – grąžiname į saugią tilto pradžią su trumpu saugumo langu
        if (livesBefore > 1 && this.lives > 0) {
          const returnPos =
            bc.entrySide === 'east'
              ? cfg.eastReturnPos || { x: 3312, y: 1170 }
              : cfg.westReturnPos || { x: 1995, y: 1170 };
          p.x = returnPos.x;
          p.y = returnPos.y;
          p.vx = 0;
          p.vy = 0;
          p.isJumping = false;
          p.jumpTimer = 0;
          p.jumpHeight = 0;
          bc.safeGraceTimer = cfg.safeGraceAfterFall || 2.2;
          if (this.sabotageManager && typeof this.sabotageManager.notifyPlayerTeleported === 'function') {
            this.sabotageManager.notifyPlayerTeleported(this.getSabotageContext());
          }
          bc.lastX = p.x;
          bc.lastY = p.y;
          this.showToast(
            `Ledo tiltas įlūžo! Prarasta 1 snaigė (${this.lives}/${CONFIG.MAX_LIVES}) – grįžta į tilto pradžią.`,
            'warning'
          );
        }
      }
    }

    renderIceBridgeCollapse(ctx) {
      const bc = this.bridgeCollapse;
      if (!bc) return;
      const cfg = CONFIG.ICE_BRIDGE_COLLAPSE || {};
      const crackDelay = cfg.crackDelay || 1.0;
      const collapseDelay = cfg.collapseDelay || 1.0;

      // 1. Įlūžusios tamsios bedugnės properšos ant tilto
      for (const hole of bc.collapsedHoles) {
        const alpha = clamp(hole.remaining / Math.min(1.0, hole.maxDuration), 0, 1);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(hole.x, hole.y);

        // Tamsi bedugnė po ledu
        ctx.fillStyle = '#040a14';
        ctx.beginPath();
        const pts = 9;
        for (let i = 0; i < pts; i++) {
          const a = (i * Math.PI * 2) / pts;
          const rr = hole.r * (i % 2 === 0 ? 1.0 : 0.78);
          const hx = Math.cos(a) * rr;
          const hy = Math.sin(a) * rr * 0.82;
          if (i === 0) ctx.moveTo(hx, hy);
          else ctx.lineTo(hx, hy);
        }
        ctx.closePath();
        ctx.fill();

        // Aštrus šviesus lūžio kraštas
        ctx.strokeStyle = 'rgba(184, 232, 255, 0.85)';
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.restore();
      }

      // 2. Aktyvus įtrūkimų tinklas ir 2 s įspėjimo žiedas po stovinčiu veikėju
      if (bc.cracked && bc.stillTime >= crackDelay) {
        const progress = clamp((bc.stillTime - crackDelay) / collapseDelay, 0, 1);
        const p = this.player;
        const pulse = 0.5 + 0.5 * Math.sin(this.elapsedVisualTime * (9 + progress * 10));

        ctx.save();
        ctx.translate(p.x, p.y + 8);

        // Švytintis įspėjimo šešėlis po kojomis
        const warnGlow = ctx.createRadialGradient(0, 0, 4, 0, 0, 44 + progress * 14);
        warnGlow.addColorStop(0, `rgba(110, 212, 255, ${(0.25 + progress * 0.35).toFixed(2)})`);
        warnGlow.addColorStop(0.65, `rgba(255, 118, 72, ${(0.12 + progress * 0.28).toFixed(2)})`);
        warnGlow.addColorStop(1, 'rgba(255, 118, 72, 0)');
        ctx.fillStyle = warnGlow;
        ctx.beginPath();
        ctx.arc(0, 0, 44 + progress * 14, 0, Math.PI * 2);
        ctx.fill();

        // Spinduliniai ledo įtrūkimai (ilgėja artėjant prie 4 s lūžio)
        const rays = 7;
        const maxLen = 18 + progress * 24;
        ctx.strokeStyle = `rgba(224, 246, 255, ${(0.72 + pulse * 0.28).toFixed(2)})`;
        ctx.lineWidth = 1.6 + progress * 1.1;
        ctx.lineCap = 'round';
        for (let i = 0; i < rays; i++) {
          const a = (i * Math.PI * 2) / rays + 0.3;
          const midLen = maxLen * 0.52;
          const mx = Math.cos(a + 0.14) * midLen;
          const my = Math.sin(a + 0.14) * midLen * 0.78;
          const ex = Math.cos(a - 0.08) * maxLen;
          const ey = Math.sin(a - 0.08) * maxLen * 0.78;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(mx, my);
          ctx.lineTo(ex, ey);
          ctx.stroke();
        }

        // Užsipildantis lūžio grėsmės lankas aplink kojas
        ctx.strokeStyle = progress > 0.65 ? '#ff7d54' : '#9ee5ff';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(0, 0, 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
        ctx.stroke();
        ctx.restore();
      }

      // 3. Skrendančios ledo šukės lūžio metu
      for (const s of bc.iceShards) {
        const alpha = Math.max(0, s.life / s.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#d4f2ff';
        ctx.beginPath();
        ctx.moveTo(s.x, s.y - s.size);
        ctx.lineTo(s.x + s.size * 0.8, s.y + s.size * 0.5);
        ctx.lineTo(s.x - s.size * 0.7, s.y + s.size * 0.7);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    isPlayerInCaveFinaleZone() {
      const zone = CONFIG.CAVE_FINALE_ZONE;
      if (!zone || !zone.center || !this.player) return false;
      const dist = Math.hypot(this.player.x - zone.center.x, this.player.y - zone.center.y);
      return (
        dist <= zone.triggerRadius ||
        (this.player.x >= zone.thresholdX && this.player.y >= zone.yMin && this.player.y <= zone.yMax)
      );
    }

    renderCaveFinaleThreshold(ctx) {
      const zone = CONFIG.CAVE_FINALE_ZONE;
      if (!zone || !zone.center) return;
      const t = this.elapsedVisualTime || 0;
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.6);
      const { x, y } = zone.center;
      const r = zone.triggerRadius || 254;

      ctx.save();
      // Subtilus finalinio olos slenksčio švytėjimas prie Šukės #12 (paruošta 21-ajam trukdžiui, neardant #10 ir #11)
      const glow = ctx.createRadialGradient(x, y, 22, x, y, r);
      glow.addColorStop(0, `rgba(246, 209, 114, ${(0.14 + pulse * 0.06).toFixed(3)})`);
      glow.addColorStop(0.65, `rgba(116, 224, 152, ${(0.08 + pulse * 0.04).toFixed(3)})`);
      glow.addColorStop(1, 'rgba(116, 224, 152, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      // Išorinis akmeninio slenksčio žiedas aplink #12 šukę
      ctx.strokeStyle = `rgba(246, 209, 114, ${(0.24 + pulse * 0.16).toFixed(3)})`;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([12, 10]);
      ctx.lineDashOffset = -t * 14;
      ctx.beginPath();
      ctx.arc(x, y, r * 0.78, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Subtili įėjimo slenksčio linija vakarinėje #12 zonos pusėje
      ctx.strokeStyle = `rgba(146, 232, 174, ${(0.22 + pulse * 0.14).toFixed(3)})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(zone.thresholdX, zone.yMin + 30);
      ctx.lineTo(zone.thresholdX, zone.yMax - 30);
      ctx.stroke();
      ctx.restore();
    }

    checkCheckpoints() {
      for (const cp of this.checkpoints) {
        const dx = this.player.x - cp.x;
        const dy = this.player.y - cp.y;
        const dist = Math.hypot(dx, dy);

        if (dist <= CONFIG.CHECKPOINT_RADIUS) {
          if (!cp.activated || this.activeCheckpoint.id !== cp.id) {
            const isFirstActivation = !cp.activated;
            cp.activated = true;
            if (isFirstActivation || cp.savedRemainingTime === null) {
              cp.savedRemainingTime = this.remainingTime;
            }
            this.activeCheckpoint = cp;
            let bonusText = '';
            if (isFirstActivation && !cp.isInitial) {
              const reward = (CONFIG.SCORE_REWARDS && CONFIG.SCORE_REWARDS.checkpoint) || 20;
              this.addScore(reward);
              bonusText = ` (+${reward} tšk.)`;
            }
            this.audio.playCheckpoint();
            this.showToast(
              `Kontrolinis taškas „${cp.name}“ išsaugotas (${formatCountdown(cp.savedRemainingTime)})${bonusText}.`,
              'gold'
            );
            this.updateHud();
          }
        }
      }
    }

    checkGiftCollection() {
      if (!this.gifts || !this.gifts.length) return;
      for (const gift of this.gifts) {
        if (gift.collected) continue;
        const dist = Math.hypot(this.player.x - gift.x, this.player.y - gift.y);
        if (dist <= CONFIG.SHARD_COLLECT_RADIUS) {
          gift.collected = true;
          const pts = gift.value || (CONFIG.SCORE_REWARDS && CONFIG.SCORE_REWARDS.giftPickup) || 25;
          this.addScore(pts);
          this.audio.playCollect();
          this.showToast(`Rasta kalėdinė dovanėlė! +${pts} tšk. (Iš viso: ${this.score} tšk.)`, 'gold');
          this.updateHud();
        }
      }
    }

    /* ======================================================================
       ŠUKĖS IR ISTORIJOS KORTELĖ SU TYPEWRITER EFEKTU
       ====================================================================== */

    checkShardCollection() {
      for (const shard of this.shards) {
        if (!shard.enabledInMvp || shard.collected || shard.stolenByShadow) continue;
        const dist = Math.hypot(this.player.x - shard.x, this.player.y - shard.y);
        if (dist <= CONFIG.SHARD_COLLECT_RADIUS) {
          // 20 trukdis („Pavogta šukė“) gali perimti Šukės #10 paėmimą ir pradėti gaudynes
          if (this.sabotageManager.interceptShardPickup(shard, this.getSabotageContext())) {
            this.updateHud();
            break;
          }
          shard.collected = true;
          this.collectedClues.push(shard);
          this.collectedClues.sort((a, b) => a.id - b.id);
          const reward = (CONFIG.SCORE_REWARDS && CONFIG.SCORE_REWARDS.shard) || 50;
          this.addScore(reward);
          this.audio.playShardPickup();
          this.renderSidebarClues();
          this.openStoryCard(shard, false);
          this.updateHud();
          break;
        }
      }
    }

    openStoryCard(shard, isReplayReview = false) {
      this.stopTypewriter();
      this.setActionPrompt(null);
      this.keys.clear();

      this.state = GAME_STATE.STORY_CARD;
      this.audio.setBlizzardIntensity(0);
      this.audio.setMusicDucked(true);
      this.typewriter.activeShard = shard;
      this.typewriter.stolenShardPending = null;
      this.typewriter.grinchFinalePending = null;
      this.typewriter.fullText = shard.storyText;
      this.typewriter.visibleChars = 0;
      this.typewriter.isReplayReview = isReplayReview;

      const cardEl = this.ui.modalStory ? this.ui.modalStory.querySelector('.story-card') : null;
      if (cardEl) {
        cardEl.classList.remove('is-fake-shard');
        cardEl.classList.remove('is-stolen-shard');
      }

      this.ui.storyBadge.textContent = `Šukė #${shard.id} • ${shard.zoneName}`;
      this.ui.storyTitle.textContent = shard.title;
      this.ui.storyPausePill.textContent = '⏸ Laikmatis pristabdytas';
      this.ui.storyIllustration.innerHTML = buildStoryIllustrationSvg(shard.illustrationType);
      this.ui.storyText.textContent = '';
      this.ui.typewriterCursor.classList.remove('hidden');
      this.ui.btnStorySkip.style.visibility = 'visible';
      this.ui.btnStoryContinue.textContent = isReplayReview ? 'Grįžti į žemėlapį' : 'Tęsti kelionę';

      this.ui.modalStory.classList.add('active');
      this.updateHud();

      this.typewriter.timerId = setInterval(() => {
        this.typewriter.visibleChars += 1;
        const nextChar = this.typewriter.fullText[this.typewriter.visibleChars - 1];
        this.ui.storyText.textContent = this.typewriter.fullText.slice(0, this.typewriter.visibleChars);

        if (nextChar && !/\s/.test(nextChar) && this.typewriter.visibleChars % 3 === 1) {
          this.audio.playTypeTick();
        }

        if (this.typewriter.visibleChars >= this.typewriter.fullText.length) {
          this.completeTypewriterImmediately();
        }
      }, CONFIG.TYPEWRITER_CHAR_MS);
    }

    openStolenShardModal(shard, onClaimed, onCancel) {
      if (!shard || !this.ui.modalStory) return;
      this.stopTypewriter();
      this.setActionPrompt(null);
      this.keys.clear();

      const cfg = CONFIG.STOLEN_SHARD || {};
      this.state = GAME_STATE.STORY_CARD;
      this.audio.setBlizzardIntensity(0);
      this.audio.setMusicDucked(true);
      this.typewriter.activeShard = shard;
      this.typewriter.stolenShardPending = { shard, onClaimed, onCancel };
      this.typewriter.grinchFinalePending = null;
      this.typewriter.fullText = cfg.elfWhisper || '„Kalėdų Senelis liepė jos neatiduoti.“';
      this.typewriter.visibleChars = 0;
      this.typewriter.isReplayReview = false;

      const cardEl = this.ui.modalStory.querySelector('.story-card');
      if (cardEl) {
        cardEl.classList.remove('is-fake-shard');
        cardEl.classList.add('is-stolen-shard');
      }

      this.ui.storyBadge.textContent = `🧝 Pavogta šukė • Šukė #${shard.id}`;
      this.ui.storyTitle.textContent = 'Paslaptingas elfas';
      this.ui.storyPausePill.textContent = '⏸ Laikmatis pristabdytas';
      this.ui.storyIllustration.innerHTML = buildStoryIllustrationSvg('stolen_shard_elf');
      this.ui.storyText.textContent = '';
      this.ui.typewriterCursor.classList.remove('hidden');
      this.ui.btnStorySkip.style.visibility = 'visible';
      this.ui.btnStoryContinue.textContent = 'Atsiimti šukę';

      this.ui.modalStory.classList.add('active');
      this.updateHud();

      this.typewriter.timerId = setInterval(() => {
        this.typewriter.visibleChars += 1;
        const nextChar = this.typewriter.fullText[this.typewriter.visibleChars - 1];
        this.ui.storyText.textContent = this.typewriter.fullText.slice(0, this.typewriter.visibleChars);

        if (nextChar && !/\s/.test(nextChar) && this.typewriter.visibleChars % 3 === 1) {
          this.audio.playTypeTick();
        }

        if (this.typewriter.visibleChars >= this.typewriter.fullText.length) {
          this.completeTypewriterImmediately();
        }
      }, CONFIG.TYPEWRITER_CHAR_MS);
    }

    openGrinchFinaleModal(shard, onComplete) {
      if (!shard || !this.ui.modalStory) return;
      this.stopTypewriter();
      this.setActionPrompt(null);
      this.keys.clear();

      this.state = GAME_STATE.STORY_CARD;
      this.audio.setBlizzardIntensity(0);
      this.audio.setMusicDucked(true);
      this.typewriter.activeShard = shard;
      this.typewriter.stolenShardPending = null;
      this.typewriter.grinchFinalePending = { shard, slide: 1, onComplete };
      this.typewriter.fullText = shard.storyText;
      this.typewriter.visibleChars = 0;
      this.typewriter.isReplayReview = false;

      const cardEl = this.ui.modalStory.querySelector('.story-card');
      if (cardEl) {
        cardEl.classList.remove('is-fake-shard');
        cardEl.classList.remove('is-stolen-shard');
      }

      // 1-oji skaidrė: #12 šukės istorija („Sustojusi muzikinė dėžutė“)
      this.ui.storyBadge.textContent = `Šukė #${shard.id} • ${shard.zoneName}`;
      this.ui.storyTitle.textContent = shard.title;
      this.ui.storyPausePill.textContent = '⏸ Laikmatis pristabdytas';
      this.ui.storyIllustration.innerHTML = buildStoryIllustrationSvg(shard.illustrationType || 'cave_musicbox');
      this.ui.storyText.textContent = '';
      this.ui.typewriterCursor.classList.remove('hidden');
      this.ui.btnStorySkip.style.visibility = 'visible';
      this.ui.btnStoryContinue.textContent = 'Atidaryti Grinčo laišką';

      this.ui.modalStory.classList.add('active');
      this.updateHud();

      this.typewriter.timerId = setInterval(() => {
        this.typewriter.visibleChars += 1;
        const nextChar = this.typewriter.fullText[this.typewriter.visibleChars - 1];
        this.ui.storyText.textContent = this.typewriter.fullText.slice(0, this.typewriter.visibleChars);

        if (nextChar && !/\s/.test(nextChar) && this.typewriter.visibleChars % 3 === 1) {
          this.audio.playTypeTick();
        }

        if (this.typewriter.visibleChars >= this.typewriter.fullText.length) {
          this.completeTypewriterImmediately();
        }
      }, CONFIG.TYPEWRITER_CHAR_MS);
    }

    handleStoryContinue() {
      if (this.state !== GAME_STATE.STORY_CARD) return;

      // 21 trukdis („Susidūrimas su Grinču“): vienas modalas su 2 skaidrėmis –
      // 1) #12 šukės istorija -> 2) Grinčo laiškas Kalėdų Seneliui -> tik tada #12 įskaitoma į 12/12 pergalę!
      if (this.typewriter.grinchFinalePending) {
        const finale = this.typewriter.grinchFinalePending;
        if (finale.slide === 1) {
          finale.slide = 2;
          this.stopTypewriter();
          const cfg21 = CONFIG.GRINCH_FINALE || {};
          this.typewriter.fullText =
            cfg21.grinchLetterText ||
            '„Kalėdų Seneli, 1976-aisiais aš laukiau ne dovanų – laukiau, kad grįši, kai nurims pūga. Kai nebegrįžai, maniau, kad buvau ištrintas. Štai šukė, kurią saugojau – tik nepalik dar vieno vaiko tamsoje.“';
          this.typewriter.visibleChars = 0;

          this.ui.storyBadge.textContent = '✉ Dėžutė su Grinčo laišku • 1976 m.';
          this.ui.storyTitle.textContent = cfg21.grinchLetterTitle || 'Grinčo laiškas Kalėdų Seneliui';
          this.ui.storyIllustration.innerHTML = buildStoryIllustrationSvg('grinch_letter_box');
          this.ui.storyText.textContent = '';
          this.ui.typewriterCursor.classList.remove('hidden');
          this.ui.btnStorySkip.style.visibility = 'visible';
          this.ui.btnStoryContinue.textContent = 'Paimti #12 šukę ir grąžinti šviesą';

          this.typewriter.timerId = setInterval(() => {
            this.typewriter.visibleChars += 1;
            const nextChar = this.typewriter.fullText[this.typewriter.visibleChars - 1];
            this.ui.storyText.textContent = this.typewriter.fullText.slice(0, this.typewriter.visibleChars);

            if (nextChar && !/\s/.test(nextChar) && this.typewriter.visibleChars % 3 === 1) {
              this.audio.playTypeTick();
            }

            if (this.typewriter.visibleChars >= this.typewriter.fullText.length) {
              this.completeTypewriterImmediately();
            }
          }, CONFIG.TYPEWRITER_CHAR_MS);
          return;
        }

        // 2-oji skaidrė užbaigta – dabar įskaitome #12 šukę į 12/12 pergalę ir rikiuojamą istorijos sąrašą
        this.typewriter.grinchFinalePending = null;
        const shard = finale.shard;
        if (shard && !shard.collected) {
          shard.collected = true;
          this.collectedClues.push(shard);
          this.collectedClues.sort((a, b) => a.id - b.id);
          const reward = (CONFIG.SCORE_REWARDS && CONFIG.SCORE_REWARDS.shard) || 50;
          this.addScore(reward);
          this.audio.playShardPickup();
          this.renderSidebarClues();
        }
        if (typeof finale.onComplete === 'function') {
          finale.onComplete();
        }
        this.closeStoryCard();
        return;
      }

      // Jei esame 20-ojo trukdžio 1-ojoje skaidrėje („Atsiimti šukę“) – įskaitome šukę ir tame pačiame modale perjungiame į 2-ąją skaidrę
      if (this.typewriter.stolenShardPending) {
        const { shard, onClaimed } = this.typewriter.stolenShardPending;
        this.typewriter.stolenShardPending = null;

        if (!shard.collected) {
          shard.collected = true;
          shard.stolenByShadow = false;
          this.collectedClues.push(shard);
          this.collectedClues.sort((a, b) => a.id - b.id);
          const reward = (CONFIG.SCORE_REWARDS && CONFIG.SCORE_REWARDS.shard) || 50;
          this.addScore(reward);
          this.audio.playShardPickup();
          this.renderSidebarClues();
        }
        if (typeof onClaimed === 'function') {
          onClaimed();
        }

        // Perjungiame tą patį modalą į 2-ąją skaidrę – įprastą Šukės #9 istorijos maketą
        this.openStoryCard(shard, false);
        return;
      }

      this.closeStoryCard();
    }

    openFakeShardModal(fakeShard, isReplayReview = false) {
      if (!fakeShard || !this.ui.modalStory) return;
      this.stopTypewriter();
      this.setActionPrompt(null);
      this.keys.clear();

      this.state = GAME_STATE.STORY_CARD;
      this.audio.setBlizzardIntensity(0);
      this.audio.setMusicDucked(true);
      this.typewriter.activeShard = null;
      this.typewriter.stolenShardPending = null;
      this.typewriter.fullText = fakeShard.noteText;
      this.typewriter.visibleChars = 0;
      this.typewriter.isReplayReview = isReplayReview;

      const cardEl = this.ui.modalStory.querySelector('.story-card');
      if (cardEl) {
        cardEl.classList.remove('is-stolen-shard');
        cardEl.classList.add('is-fake-shard');
      }

      this.ui.storyBadge.textContent = `🪨 Netikra šukė • ${fakeShard.locationLabel}`;
      this.ui.storyTitle.textContent = fakeShard.noteTitle;
      this.ui.storyPausePill.textContent = '⏸ Laikmatis pristabdytas';
      this.ui.storyIllustration.innerHTML = buildStoryIllustrationSvg('fake_coal_note');
      this.ui.storyText.textContent = '';
      this.ui.typewriterCursor.classList.remove('hidden');
      this.ui.btnStorySkip.style.visibility = 'visible';
      this.ui.btnStoryContinue.textContent = isReplayReview ? 'Grįžti į žemėlapį' : 'Tęsti kelionę';

      this.ui.modalStory.classList.add('active');
      this.updateHud();

      this.typewriter.timerId = setInterval(() => {
        this.typewriter.visibleChars += 1;
        const nextChar = this.typewriter.fullText[this.typewriter.visibleChars - 1];
        this.ui.storyText.textContent = this.typewriter.fullText.slice(0, this.typewriter.visibleChars);

        if (nextChar && !/\s/.test(nextChar) && this.typewriter.visibleChars % 3 === 1) {
          this.audio.playTypeTick();
        }

        if (this.typewriter.visibleChars >= this.typewriter.fullText.length) {
          this.completeTypewriterImmediately();
        }
      }, CONFIG.TYPEWRITER_CHAR_MS);
    }

    completeTypewriterImmediately() {
      this.stopTypewriter();
      this.typewriter.visibleChars = this.typewriter.fullText.length;
      this.ui.storyText.textContent = this.typewriter.fullText;
      this.ui.typewriterCursor.classList.add('hidden');
      this.ui.btnStorySkip.style.visibility = 'hidden';
    }

    stopTypewriter() {
      if (this.typewriter.timerId) {
        clearInterval(this.typewriter.timerId);
        this.typewriter.timerId = null;
      }
      if (this.audio && typeof this.audio.stopTypeSound === 'function') {
        this.audio.stopTypeSound();
      }
    }

    closeStoryCard() {
      if (this.state !== GAME_STATE.STORY_CARD) return;
      this.stopTypewriter();
      const pending = this.typewriter.stolenShardPending;
      this.typewriter.stolenShardPending = null;
      this.typewriter.grinchFinalePending = null;

      this.ui.modalStory.classList.remove('active');
      if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }
      this.audio.setMusicDucked(false);

      // Jei uždaryta su ESC 1-ojoje skaidrėje (dar neatsiėmus pavogtos šukės) – grąžiname į gaudynes
      if (pending && typeof pending.onCancel === 'function') {
        pending.onCancel();
        this.state = GAME_STATE.PLAYING;
        this.lastModalClosedTime = this.elapsedVisualTime;
        this.updateHud();
        return;
      }

      // Patikriname pergalės sąlygą (visos aktyvios MVP šukės surinktos)
      const activeShards = this.getActiveMvpShards();
      const collectedActiveCount = activeShards.filter((s) => s.collected).length;

      if (collectedActiveCount >= activeShards.length) {
        this.triggerVictory();
        return;
      }

      this.state = GAME_STATE.PLAYING;
      this.lastModalClosedTime = this.elapsedVisualTime;
      this.updateHud();
    }

    triggerVictory() {
      this.state = GAME_STATE.VICTORY;
      this.setActionPrompt(null);
      this.keys.clear();
      this.audio.setBlizzardIntensity(0);
      this.audio.stopAllFileSfx();
      this.audio.setMusicDucked(true);
      this.audio.playVictory();

      const elapsed = CONFIG.TOTAL_TIME_SECONDS - this.remainingTime;
      const activeCount = this.getActiveMvpShards().length;
      const litCheckpoints = this.checkpoints.filter((c) => c.activated).length;

      this.ui.victoryStats.innerHTML = `
        <div class="end-stat-box">
          <span class="end-stat-label">Surinktos šukės</span>
          <span class="end-stat-value">${activeCount}/${CONFIG.TOTAL_SHARDS_COUNT}</span>
        </div>
        <div class="end-stat-box">
          <span class="end-stat-label">Liko laiko</span>
          <span class="end-stat-value">${formatCountdown(this.remainingTime)}</span>
        </div>
        <div class="end-stat-box">
          <span class="end-stat-label">Užtrukta / Žiburiai</span>
          <span class="end-stat-value">${formatCountdown(elapsed)} • ${litCheckpoints}/${this.checkpoints.length}</span>
        </div>
      `;

      this.ui.modalVictory.classList.add('active');
      this.updateHud();
    }

    triggerDefeat() {
      this.state = GAME_STATE.DEFEAT;
      this.setActionPrompt(null);
      this.remainingTime = 0;
      this.keys.clear();
      this.audio.setBlizzardIntensity(0);
      this.audio.stopAllFileSfx();
      this.audio.setMusicDucked(true);
      this.audio.playDefeat();

      const collected = this.getCollectedShardsCount();
      const activeTotal = this.getActiveMvpShards().length;

      this.ui.defeatStats.innerHTML = `
        <div class="end-stat-box">
          <span class="end-stat-label">Surinktos šukės</span>
          <span class="end-stat-value">${collected}/${CONFIG.TOTAL_SHARDS_COUNT}</span>
        </div>
        <div class="end-stat-box">
          <span class="end-stat-label">MVP tikslas</span>
          <span class="end-stat-value">${collected}/${activeTotal}</span>
        </div>
        <div class="end-stat-box">
          <span class="end-stat-label">Paskutinė zona</span>
          <span class="end-stat-value">${this.currentZone.shortName}</span>
        </div>
      `;

      this.ui.modalDefeat.classList.add('active');
      this.updateHud();
    }

    /* ======================================================================
       JUDĖJIMAS, KOLIZIJOS IR ATNAUJINIMAS
       ====================================================================== */

    findZoneAt(x, y) {
      for (const zone of CONFIG.ZONES) {
        const b = zone.bounds;
        if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
          return zone;
        }
      }
      return CONFIG.ZONES[0];
    }

    update(dt) {
      // Pauzės metu visiškai sustabdome viską: laikmačius, judėjimą, šuolį, pavojus ir animacijas
      if (this.state === GAME_STATE.PAUSED) {
        return;
      }

      this.elapsedVisualTime += dt;
      this.updateSnowfall(dt);

      if (this.screenShakeTime > 0) {
        this.screenShakeTime = Math.max(0, this.screenShakeTime - dt);
      }

      if (this.state !== GAME_STATE.PLAYING) {
        return;
      }

      const sabotageContext = this.getSabotageContext();

      // Laikmačio mažėjimas (19 trukdis „Užburtas laikrodis“ gali pagreitinti laiką 2×)
      this.currentTimeMultiplier = this.sabotageManager.computeTimeMultiplier(sabotageContext);
      const safeDt = clamp(dt, 0, 0.2);
      this.remainingTime = Math.max(0, this.remainingTime - safeDt * this.currentTimeMultiplier);
      if (this.remainingTime <= 0) {
        this.triggerDefeat();
        return;
      }

      // Apsaugos nuo žalos laikmatis
      if (this.invulnerableTimer > 0) {
        this.invulnerableTimer = Math.max(0, this.invulnerableTimer - dt);
      }

      this.sabotageManager.update(dt, sabotageContext);
      this.currentSpeedMultiplier = this.sabotageManager.computeSpeedMultiplier(sabotageContext);

      // Šuolio laikmatis ir aukščio lankas
      if (this.player.isJumping) {
        this.player.jumpTimer += dt;
        if (this.player.jumpTimer >= CONFIG.PLAYER_JUMP_DURATION) {
          this.player.isJumping = false;
          this.player.jumpTimer = 0;
          this.player.jumpHeight = 0;
          this.player.jumpCooldown = CONFIG.PLAYER_JUMP_COOLDOWN;
        } else {
          const progress = this.player.jumpTimer / CONFIG.PLAYER_JUMP_DURATION;
          this.player.jumpHeight = Math.sin(progress * Math.PI);
        }
      } else if (this.player.jumpCooldown > 0) {
        this.player.jumpCooldown = Math.max(0, this.player.jumpCooldown - dt);
      }

      // Judėjimo kryptis (WASD + rodyklės)
      let dx = 0;
      let dy = 0;
      if (this.keys.has('w') || this.keys.has('arrowup')) dy -= 1;
      if (this.keys.has('s') || this.keys.has('arrowdown')) dy += 1;
      if (this.keys.has('a') || this.keys.has('arrowleft')) dx -= 1;
      if (this.keys.has('d') || this.keys.has('arrowright')) dx += 1;

      const transformed = this.sabotageManager.transformInputVector(dx, dy, sabotageContext);
      dx = transformed.dx;
      dy = transformed.dy;

      if (dx !== 0 || dy !== 0) {
        const len = Math.hypot(dx, dy);
        dx /= len;
        dy /= len;
        this.player.facingX = dx;
        this.player.facingY = dy;
        this.player.walkCycle += dt * 10 * this.currentSpeedMultiplier;
      } else if (this.player.isJumping) {
        // Šokant iš vietos – lengvas šuoliukas į priekį žiūrėjimo kryptimi
        dx = this.player.facingX * 0.42;
        dy = this.player.facingY * 0.42;
      }

      // effectiveSpeed = baseSpeed * speedMultiplier (su lengvu šuolio pagreitėjimu ore)
      const jumpBoost = this.player.isJumping ? CONFIG.PLAYER_JUMP_SPEED_BOOST : 1.0;
      const effectiveSpeed = CONFIG.PLAYER_BASE_SPEED * this.currentSpeedMultiplier * jumpBoost;
      this.player.vx = dx * effectiveSpeed;
      this.player.vy = dy * effectiveSpeed;

      this.player.x += this.player.vx * dt;
      this.player.y += this.player.vy * dt;

      this.resolveWorldAndObstacleCollisions();
      this.updateIceBridgeCollapse(dt);

      // Atnaujiname dabartinę zoną
      const nextZone = this.findZoneAt(this.player.x, this.player.y);
      if (nextZone.id !== this.currentZone.id) {
        this.currentZone = nextZone;
        this.showToast(`Įžengei į zoną: ${nextZone.name}`, 'default');
      }

      this.checkCheckpoints();
      this.checkOrientationHints();
      this.checkGiftCollection();
      this.checkShardCollection();
      this.updateCamera(dt * 8);
      this.updateHud();
    }

    checkOrientationHints() {
      const p = this.player;
      const lakeCp = (this.checkpoints || []).find((c) => c.id === 'cp-lake');
      const remainingLakeShards = this.shards.filter((s) => s.enabledInMvp && !s.collected && s.zoneId === 'frozen_lake').length;

      // 1. Trumpa orientacinė užuomina prie pietinio praėjimo į Užšalusį ežerą
      if (!this.lakeshoreHintShown && lakeCp && Math.hypot(p.x - lakeCp.x, p.y - lakeCp.y) < 300) {
        this.lakeshoreHintShown = true;
        this.showToast(
          'Pietinis praėjimas į Užšalusį ežerą – sek žalius pėdsakus ant ledo, kad saugiai pasiektum šukes.',
          'default'
        );
      }

      // 2. Primena ties ledo tilto pradžia, jei užšalusiame ežere pietuose dar liko nesurinktų šukių
      if (!this.bridgeLakeReminderShown && remainingLakeShards > 0) {
        const bridge = (CONFIG.TERRAIN_FEATURES || []).find((f) => f.type === 'bridge');
        if (
          bridge &&
          p.x >= bridge.x - 210 &&
          p.x <= bridge.x + 110 &&
          p.y >= bridge.y - 120 &&
          p.y <= bridge.y + bridge.h + 120
        ) {
          this.bridgeLakeReminderShown = true;
          const word = remainingLakeShards === 1 ? 'nesurinkta šukė' : 'nesurinktos šukės';
          this.showToast(
            `Pietuose ant Užšalusio ežero dar liko ${remainingLakeShards} ${word} – pietinis kelias per dirbtuvių pakrantę veda prie jų.`,
            'gold'
          );
        }
      }
    }

    resolveWorldAndObstacleCollisions() {
      const p = this.player;
      const pad = p.radius + 8;

      p.x = clamp(p.x, pad, CONFIG.WORLD_WIDTH - pad);
      p.y = clamp(p.y, pad, CONFIG.WORLD_HEIGHT - pad);

      const extraObstacles = this.sabotageManager.getExtraObstacles(this.getSabotageContext());
      const allObstacles = extraObstacles.length > 0
        ? CONFIG.OBSTACLES.concat(extraObstacles)
        : CONFIG.OBSTACLES;

      // Du iteracijų praėjimai sklandžiam slydimui ties kampais
      for (let pass = 0; pass < 2; pass++) {
        for (const obs of allObstacles) {
          // Šuolio metu galima laisvai peršokti per peršokamas kliūtis (pvz., sniego kauburius)
          if (obs.jumpable && p.isJumping) continue;
          if (obs.shape === 'rect') {
            const closestX = clamp(p.x, obs.x, obs.x + obs.w);
            const closestY = clamp(p.y, obs.y, obs.y + obs.h);
            const diffX = p.x - closestX;
            const diffY = p.y - closestY;
            const distSq = diffX * diffX + diffY * diffY;

            if (distSq < p.radius * p.radius) {
              const dist = Math.sqrt(distSq);
              if (dist > 0.0001) {
                const overlap = p.radius - dist;
                p.x += (diffX / dist) * overlap;
                p.y += (diffY / dist) * overlap;
              } else {
                // Atsarginis išstūmimas jei centras pateko tiksliai ant ribos
                const leftPen = Math.abs(p.x - obs.x);
                const rightPen = Math.abs(obs.x + obs.w - p.x);
                const topPen = Math.abs(p.y - obs.y);
                const bottomPen = Math.abs(obs.y + obs.h - p.y);
                const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
                if (minPen === leftPen) p.x = obs.x - p.radius;
                else if (minPen === rightPen) p.x = obs.x + obs.w + p.radius;
                else if (minPen === topPen) p.y = obs.y - p.radius;
                else p.y = obs.y + obs.h + p.radius;
              }
            }
          } else if (obs.shape === 'circle') {
            const diffX = p.x - obs.x;
            const diffY = p.y - obs.y;
            const minDist = p.radius + obs.r;
            const distSq = diffX * diffX + diffY * diffY;
            if (distSq < minDist * minDist) {
              const dist = Math.sqrt(distSq) || 0.0001;
              const overlap = minDist - dist;
              p.x += (diffX / dist) * overlap;
              p.y += (diffY / dist) * overlap;
            }
          }
        }
      }
    }

    updateCamera(lerpFactor) {
      const targetX = clamp(
        this.player.x - this.canvas.width / 2,
        0,
        Math.max(0, CONFIG.WORLD_WIDTH - this.canvas.width)
      );
      const targetY = clamp(
        this.player.y - this.canvas.height / 2,
        0,
        Math.max(0, CONFIG.WORLD_HEIGHT - this.canvas.height)
      );

      const t = clamp(lerpFactor, 0, 1);
      this.camera.x += (targetX - this.camera.x) * t;
      this.camera.y += (targetY - this.camera.y) * t;
    }

    updateSnowfall(dt) {
      for (const flake of this.snowflakes) {
        flake.y += flake.speedY * dt;
        flake.x += (flake.driftX + Math.sin(this.elapsedVisualTime * 1.4 + flake.y * 0.02) * 10) * dt;
        if (flake.y > this.canvas.height + 6) {
          flake.y = -6;
          flake.x = Math.random() * this.canvas.width;
        }
        if (flake.x < -6) flake.x = this.canvas.width + 6;
        if (flake.x > this.canvas.width + 6) flake.x = -6;
      }
    }

    /* ======================================================================
       HUD IR ŠONINĖS JUOSTOS ATNAUJINIMAS
       ====================================================================== */

    updateHud() {
      this.ui.timer.textContent = formatCountdown(this.remainingTime);
      const urgentSec = CONFIG.TIMER_URGENT_SECONDS || 180;
      const timeMult = this.sabotageManager.computeTimeMultiplier(this.getSabotageContext());
      this.currentTimeMultiplier = timeMult;
      const isAccelerated = timeMult > 1.01;
      const isModalPaused =
        this.state === GAME_STATE.STORY_CARD ||
        this.state === GAME_STATE.PAUSED ||
        this.state === GAME_STATE.RIDDLE ||
        this.state === GAME_STATE.CLOCK_PUZZLE;

      this.ui.timer.classList.toggle('is-urgent', this.remainingTime <= urgentSec && this.state === GAME_STATE.PLAYING);
      this.ui.timer.classList.toggle('is-accelerated', isAccelerated && !isModalPaused);
      this.ui.timer.classList.toggle('is-paused', isModalPaused);

      if (this.ui.timerSpeedBadge) {
        this.ui.timerSpeedBadge.hidden = !isAccelerated;
        if (isAccelerated) {
          this.ui.timerSpeedBadge.textContent = `${Math.round(timeMult)}×`;
        }
      }

      const progressPct = clamp((1 - this.remainingTime / CONFIG.TOTAL_TIME_SECONDS) * 100, 0, 100);
      this.ui.nightProgressFill.style.width = `${progressPct.toFixed(2)}%`;
      this.ui.nightTime.textContent = formatNightClock(this.remainingTime);

      this.ui.zoneName.textContent = this.currentZone.name;
      if (this.ui.coords) {
        this.ui.coords.textContent = `X: ${Math.round(this.player.x)} • Y: ${Math.round(this.player.y)}`;
      }
      this.ui.shards.textContent = `${this.getCollectedShardsCount()}/${CONFIG.TOTAL_SHARDS_COUNT}`;
      if (this.ui.score) {
        this.ui.score.textContent = String(this.score);
      }

      if (this.ui.keys) {
        let keyProg = null;
        for (const sab of this.sabotageManager.getActiveSabotages()) {
          if (typeof sab.getKeyProgress === 'function') {
            keyProg = sab.getKeyProgress();
            break;
          }
        }
        if (keyProg) {
          this.ui.keys.textContent = `${keyProg.collected}/${keyProg.total}`;
          if (this.ui.keyChip) {
            this.ui.keyChip.classList.toggle('is-unlocked', keyProg.collected >= keyProg.total);
          }
        } else {
          this.ui.keys.textContent = 'Atvira';
          if (this.ui.keyChip) {
            this.ui.keyChip.classList.add('is-unlocked');
          }
        }
      }

      if (this.ui.photo) {
        const sab19 = this.sabotageManager.sabotages.find((s) => s.id === 'grinch-19-enchanted-clock');
        const hasPhoto = Boolean(sab19 && typeof sab19.isSolved === 'function' && sab19.isSolved());
        this.ui.photo.textContent = hasPhoto ? '1/1' : '0/1';
        if (this.ui.photoChip) {
          this.ui.photoChip.classList.toggle('is-unlocked', hasPhoto);
        }
      }

      // 3 snaigių atvaizdavimas
      const lifeIcons = this.ui.lives.querySelectorAll('.snowflake-life');
      lifeIcons.forEach((icon, index) => {
        const isAlive = index < this.lives;
        icon.classList.toggle('active', isAlive);
        icon.classList.toggle('lost', !isAlive);
      });
      this.ui.lives.setAttribute('aria-label', `${this.lives} iš ${CONFIG.MAX_LIVES} snaigių`);

      const cp = this.activeCheckpoint;
      const cpTime = cp && typeof cp.savedRemainingTime === 'number'
        ? formatCountdown(cp.savedRemainingTime)
        : formatCountdown(CONFIG.TOTAL_TIME_SECONDS);
      this.ui.checkpointLabel.textContent = `Kontrolinis taškas: ${cp.name} (${cpTime})`;
      const statuses = [];
      const sctx = this.getSabotageContext();
      this.sabotageManager.getActiveSabotages().forEach((sab) => {
        if (typeof sab.getStatusLabel === 'function') {
          const label = sab.getStatusLabel(sctx);
          if (label) statuses.push(label);
        }
      });
      const pct = Math.round(this.currentSpeedMultiplier * 100);
      this.ui.speedLabel.textContent = `Greitis: ${pct}%` + (statuses.length ? ` • ❄ ${statuses.join(', ')}` : '');
      this.ui.speedLabel.classList.toggle('is-slowed', statuses.length > 0 || pct < 100);
    }

    renderSidebarSabotages() {
      const all = this.sabotageManager.getAllSabotages();
      this.ui.sabotageCount.textContent = `${all.length}/${CONFIG.TOTAL_PLANNED_SABOTAGES}`;

      if (all.length === 0) {
        this.ui.sabotageList.innerHTML = `
          <p class="empty-state">
            MVP karkasas be Grinčo trukdžių. Pirmieji trukdžiai (1–21) bus registruojami modulyje <code>js/sabotage.js</code>.
          </p>
        `;
        return;
      }

      this.ui.sabotageList.innerHTML = '';
      for (const item of all) {
        const card = document.createElement('article');
        card.className = `sabotage-item${item.enabled ? '' : ' is-disabled'}`;

        const titleRow = document.createElement('div');
        titleRow.className = 'sabotage-item-title';

        const nameEl = document.createElement('span');
        nameEl.className = 'sabotage-item-name';
        nameEl.textContent = item.name;

        const metaEl = document.createElement('div');
        metaEl.className = 'sabotage-item-meta';

        if (item.day) {
          const dayEl = document.createElement('span');
          dayEl.className = 'sabotage-item-day';
          dayEl.textContent = `Gr. ${item.day} d.`;
          metaEl.appendChild(dayEl);
        }

        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = `sabotage-toggle ${item.enabled ? 'is-on' : 'is-off'}`;
        toggleBtn.textContent = item.enabled ? 'ON' : 'OFF';
        toggleBtn.setAttribute('aria-pressed', String(item.enabled));
        toggleBtn.title = item.enabled
          ? `Išjungti trukdį „${item.name}“`
          : `Įjungti trukdį „${item.name}“`;

        toggleBtn.addEventListener('click', () => {
          const nextState = !item.enabled;
          const sctx = this.getSabotageContext();
          this.sabotageManager.setEnabled(item.id, nextState, sctx);
          this.currentSpeedMultiplier = this.sabotageManager.computeSpeedMultiplier(sctx);
          this.renderSidebarSabotages();
          this.updateHud();
          if (document.activeElement && typeof document.activeElement.blur === 'function') {
            document.activeElement.blur();
          }

          if (item.id === 'grinch-05-locked-gate' && !nextState) {
            this.showToast(`„${item.name}“ išjungtas (OFF) – Grinčo olos vartai atviri.`, 'default');
          } else {
            this.showToast(
              `„${item.name}“ ${nextState ? 'įjungtas (ON)' : 'išjungtas (OFF)'}.`,
              nextState ? 'warning' : 'default'
            );
          }
        });

        metaEl.appendChild(toggleBtn);
        titleRow.appendChild(nameEl);
        titleRow.appendChild(metaEl);

        const descEl = document.createElement('p');
        descEl.className = 'sabotage-item-desc';
        descEl.textContent = item.shortDescription;

        card.appendChild(titleRow);
        card.appendChild(descEl);
        this.ui.sabotageList.appendChild(card);
      }
    }

    renderSidebarClues() {
      const sorted = this.getSortedCollectedShards();
      this.ui.cluesCount.textContent = `${sorted.length}/${CONFIG.TOTAL_SHARDS_COUNT}`;

      if (sorted.length === 0) {
        this.ui.cluesList.innerHTML = `
          <p class="empty-state">
            Surink žvaigždės šukes žemėlapyje – čia kaupsis 50 metų senumo paslapties įkalčiai.
          </p>
        `;
        return;
      }

      this.ui.cluesList.innerHTML = '';
      for (const shard of sorted) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'clue-item';
        btn.title = 'Spustelėk, kad dar kartą perskaitytum istorijos kortelę';
        btn.innerHTML = `
          <div class="clue-item-head">
            <span class="clue-item-title">${shard.title}</span>
            <span class="clue-item-id">#${shard.id}</span>
          </div>
          <p class="clue-item-summary">${shard.clueSummary}</p>
        `;
        btn.addEventListener('click', () => {
          if (this.state === GAME_STATE.PLAYING) {
            this.openStoryCard(shard, true);
          }
        });
        this.ui.cluesList.appendChild(btn);
      }
    }

    /* ======================================================================
       2D CANVAS RENDERINIMAS
       ====================================================================== */

    render() {
      const ctx = this.ctx;
      const w = this.canvas.width;
      const h = this.canvas.height;

      ctx.clearRect(0, 0, w, h);

      ctx.save();
      // Lengvas ekrano drebėjimas praradus snaigę
      let shakeX = 0;
      let shakeY = 0;
      if (this.screenShakeTime > 0 && this.state !== GAME_STATE.PAUSED) {
        const mag = this.screenShakeTime * 18;
        shakeX = (Math.random() - 0.5) * mag;
        shakeY = (Math.random() - 0.5) * mag;
      }
      ctx.translate(-Math.round(this.camera.x) + shakeX, -Math.round(this.camera.y) + shakeY);

      this.renderZones(ctx);
      this.renderTerrainFeatures(ctx);
      this.renderCaveFinaleThreshold(ctx);
      this.renderIceBridgeCollapse(ctx);

      const sabotageContext = this.getSabotageContext();
      this.sabotageManager.renderGround(ctx, sabotageContext);
      this.renderGrinchTracks(ctx);
      this.sabotageManager.renderUnderPlayer(ctx, sabotageContext);

      this.renderCheckpoints(ctx);
      this.renderGifts(ctx);
      this.renderShards(ctx);
      this.renderObstaclesAndEntities(ctx, sabotageContext);

      this.sabotageManager.renderOverPlayer(ctx, sabotageContext);

      ctx.restore();

      // Ekrano erdvės efektai (snigimas, vinjetė, sabotažo ekrano efektai, mini žemėlapis)
      this.renderSnowfall(ctx);
      this.renderVignette(ctx);
      this.sabotageManager.renderScreenOverlay(ctx, sabotageContext);
      this.renderMinimap(ctx);
    }

    renderZones(ctx) {
      for (const zone of CONFIG.ZONES) {
        const { x, y, w, h } = zone.bounds;
        ctx.fillStyle = zone.palette.ground;
        ctx.fillRect(x, y, w, h);

        // Švelnios sniego bangos paviršiuje
        ctx.fillStyle = zone.palette.snowTint;
        for (let sx = x + 60; sx < x + w - 40; sx += 180) {
          for (let sy = y + 55; sy < y + h - 40; sy += 150) {
            ctx.beginPath();
            ctx.ellipse(sx + ((sy / 30) % 2) * 38, sy, 68, 26, 0.12, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }

    renderZoneLabels(ctx) {
      const camLeft = this.camera.x;
      const camRight = this.camera.x + this.canvas.width;
      const camTop = this.camera.y;
      const camBottom = this.camera.y + this.canvas.height;

      ctx.save();
      ctx.font = '600 13px Cinzel, Georgia, serif';
      ctx.textBaseline = 'middle';

      for (const zone of CONFIG.ZONES) {
        const b = zone.bounds;
        const pos = zone.labelPos || { x: b.x + 28, y: b.y + 34, align: 'left' };
        const text = zone.shortName.toUpperCase();
        const textW = ctx.measureText(text).width;
        const padX = 10;
        const pillW = textW + padX * 2;
        const pillH = 24;

        let leftX = pos.align === 'center' ? pos.x - pillW / 2 : pos.x;
        // Užtikriname, kad užrašas visada liktų savo zonos ribose
        leftX = clamp(leftX, b.x + 14, b.x + b.w - pillW - 14);
        const topY = clamp(pos.y - pillH / 2, b.y + 10, b.y + b.h - pillH - 10);

        // Rodome tik tada, kai bent didžioji dalis arba visas užrašas patenka į matomą langą,
        // kad kraštuose neliktų apkirptų fragmentų
        if (
          leftX < camLeft + 8 ||
          leftX + pillW > camRight - 8 ||
          topY < camTop + 8 ||
          topY + pillH > camBottom - 44
        ) {
          continue;
        }

        roundedRectPath(ctx, leftX, topY, pillW, pillH, 6);
        ctx.fillStyle = 'rgba(7, 15, 25, 0.62)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(182, 216, 245, 0.16)';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.fillStyle = 'rgba(226, 240, 255, 0.72)';
        ctx.fillText(text, leftX + padX, topY + pillH / 2 + 0.5);
      }

      ctx.restore();
    }

    renderTerrainFeatures(ctx) {
      for (const feat of CONFIG.TERRAIN_FEATURES) {
        if (feat.type === 'path') {
          ctx.save();
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.strokeStyle = 'rgba(210, 230, 248, 0.14)';
          ctx.lineWidth = 68;
          ctx.beginPath();
          feat.points.forEach(([px, py], i) => {
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          });
          ctx.stroke();

          ctx.strokeStyle = 'rgba(235, 245, 255, 0.16)';
          ctx.lineWidth = 34;
          ctx.stroke();
          ctx.restore();
        } else if (feat.type === 'ice_sheet') {
          ctx.save();
          roundedRectPath(ctx, feat.x, feat.y, feat.w, feat.h, feat.radius);
          const grad = ctx.createLinearGradient(feat.x, feat.y, feat.x + feat.w, feat.y + feat.h);
          grad.addColorStop(0, '#2a6285');
          grad.addColorStop(0.5, '#3b7ea6');
          grad.addColorStop(1, '#235272');
          ctx.fillStyle = grad;
          ctx.fill();

          ctx.strokeStyle = 'rgba(185, 232, 255, 0.38)';
          ctx.lineWidth = 4;
          ctx.stroke();

          // Dekoratyvūs ledo įtrūkimai
          ctx.strokeStyle = 'rgba(220, 246, 255, 0.22)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(feat.x + 120, feat.y + 85);
          ctx.lineTo(feat.x + 260, feat.y + 165);
          ctx.lineTo(feat.x + 390, feat.y + 140);
          ctx.moveTo(feat.x + 580, feat.y + 65);
          ctx.lineTo(feat.x + 670, feat.y + 210);
          ctx.lineTo(feat.x + 810, feat.y + 245);
          ctx.moveTo(feat.x + 220, feat.y + 420);
          ctx.lineTo(feat.x + 410, feat.y + 345);
          ctx.stroke();
          ctx.restore();
        } else if (feat.type === 'chasm') {
          ctx.save();
          const grad = ctx.createLinearGradient(feat.x, feat.y, feat.x, feat.y + feat.h);
          grad.addColorStop(0, '#050a10');
          grad.addColorStop(0.5, '#09131e');
          grad.addColorStop(1, '#050a10');
          ctx.fillStyle = grad;
          ctx.fillRect(feat.x, feat.y, feat.w, feat.h);

          // Bedugnės briaunos
          ctx.strokeStyle = 'rgba(127, 212, 245, 0.22)';
          ctx.lineWidth = 3;
          ctx.strokeRect(feat.x + 2, feat.y + 2, feat.w - 4, feat.h - 4);
          ctx.restore();
        } else if (feat.type === 'bridge') {
          ctx.save();
          const grad = ctx.createLinearGradient(feat.x, feat.y, feat.x, feat.y + feat.h);
          grad.addColorStop(0, '#5a9bc0');
          grad.addColorStop(0.5, '#78b9dc');
          grad.addColorStop(1, '#4c89ad');
          ctx.fillStyle = grad;
          roundedRectPath(ctx, feat.x, feat.y, feat.w, feat.h, 8);
          ctx.fill();

          // Ledo blokų linijos ir turėklai
          ctx.strokeStyle = 'rgba(230, 248, 255, 0.35)';
          ctx.lineWidth = 2;
          for (let bx = feat.x + 36; bx < feat.x + feat.w; bx += 42) {
            ctx.beginPath();
            ctx.moveTo(bx, feat.y + 6);
            ctx.lineTo(bx + ((bx % 84 === 0) ? 4 : -4), feat.y + feat.h - 6);
            ctx.stroke();
          }

          ctx.strokeStyle = '#bce9ff';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(feat.x, feat.y + 2);
          ctx.lineTo(feat.x + feat.w, feat.y + 2);
          ctx.moveTo(feat.x, feat.y + feat.h - 2);
          ctx.lineTo(feat.x + feat.w, feat.y + feat.h - 2);
          ctx.stroke();
          ctx.restore();
        } else if (feat.type === 'cave_floor') {
          ctx.save();
          roundedRectPath(ctx, feat.x, feat.y, feat.w, feat.h, feat.radius);
          ctx.fillStyle = '#1f2833';
          ctx.fill();
          ctx.strokeStyle = 'rgba(104, 194, 142, 0.24)';
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    renderGrinchTracks(ctx) {
      ctx.save();
      for (const pt of this.grinchTracks) {
        ctx.fillStyle = 'rgba(46, 118, 79, 0.42)';
        ctx.beginPath();
        ctx.ellipse(pt.x, pt.y + pt.offset, 7, 3.5, 0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(18, 24, 22, 0.28)';
        ctx.beginPath();
        ctx.ellipse(pt.x + 1, pt.y + pt.offset, 4, 2, 0.15, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    renderCheckpoints(ctx) {
      for (const cp of this.checkpoints) {
        const isCurrent = this.activeCheckpoint && this.activeCheckpoint.id === cp.id;
        const pulse = 0.5 + 0.5 * Math.sin(this.elapsedVisualTime * 3.4);

        ctx.save();
        // Kontrolinio taško šviesos aura
        if (cp.activated) {
          const glow = ctx.createRadialGradient(cp.x, cp.y, 4, cp.x, cp.y, 52 + pulse * 10);
          glow.addColorStop(0, 'rgba(246, 209, 114, 0.42)');
          glow.addColorStop(0.55, 'rgba(240, 168, 72, 0.16)');
          glow.addColorStop(1, 'rgba(240, 168, 72, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(cp.x, cp.y, 58, 0, Math.PI * 2);
          ctx.fill();
        }

        // Akmens pagrindas ir žiedas
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, 20, 0, Math.PI * 2);
        ctx.fillStyle = cp.activated ? 'rgba(240, 194, 89, 0.18)' : 'rgba(148, 178, 205, 0.12)';
        ctx.fill();
        ctx.lineWidth = isCurrent ? 2.5 : 1.5;
        ctx.strokeStyle = cp.activated ? '#f6d172' : 'rgba(170, 200, 225, 0.45)';
        ctx.stroke();

        // Žibinto stulpelis
        ctx.fillStyle = '#2d3d4f';
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, 9, 0, Math.PI * 2);
        ctx.fill();

        // Liepsna / šviesa
        ctx.fillStyle = cp.activated ? '#ffdf85' : '#6c839c';
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, cp.activated ? 5 + pulse * 1.3 : 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    renderCheckpointLabels(ctx) {
      const camLeft = this.camera.x;
      const camRight = this.camera.x + this.canvas.width;
      const camTop = this.camera.y;
      const camBottom = this.camera.y + this.canvas.height;

      ctx.save();
      ctx.font = '600 11px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (const cp of this.checkpoints) {
        // Pavadinimą piešiame tik kai pats žibintas yra aiškiai matomoje srityje
        if (
          cp.x < camLeft + 24 ||
          cp.x > camRight - 24 ||
          cp.y < camTop + 10 ||
          cp.y > camBottom - 62
        ) {
          continue;
        }

        const textW = ctx.measureText(cp.name).width;
        const padX = 8;
        const pillW = textW + padX * 2;
        const pillH = 20;

        // Neleidžiame užrašui būti apkirptam ties ekrano ar pasaulio kraštais
        const minCenterX = Math.max(pillW / 2 + 12, camLeft + pillW / 2 + 12);
        const maxCenterX = Math.min(CONFIG.WORLD_WIDTH - pillW / 2 - 12, camRight - pillW / 2 - 12);
        const centerX = clamp(cp.x, minCenterX, maxCenterX);
        const centerY = cp.y + 34;

        roundedRectPath(ctx, centerX - pillW / 2, centerY - pillH / 2, pillW, pillH, 6);
        ctx.fillStyle = 'rgba(9, 19, 31, 0.78)';
        ctx.fill();
        ctx.strokeStyle = cp.activated ? 'rgba(246, 209, 114, 0.4)' : 'rgba(182, 216, 245, 0.22)';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = cp.activated ? '#fae7b3' : 'rgba(210, 228, 245, 0.85)';
        ctx.fillText(cp.name, centerX, centerY + 0.5);
      }

      ctx.restore();
    }

    renderGifts(ctx) {
      if (!this.gifts || !this.gifts.length) return;
      const t = this.elapsedVisualTime;

      for (const gift of this.gifts) {
        if (gift.collected) continue;
        const bob = Math.sin(t * 3.1 + gift.x * 0.02) * 3;

        ctx.save();
        ctx.translate(gift.x, gift.y);

        // Šiltas švytėjimas po dovanėle
        const glow = ctx.createRadialGradient(0, 0, 3, 0, 0, 24);
        glow.addColorStop(0, 'rgba(255, 224, 128, 0.34)');
        glow.addColorStop(1, 'rgba(255, 224, 128, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, 24, 0, Math.PI * 2);
        ctx.fill();

        // Šešėlis
        ctx.fillStyle = 'rgba(4, 12, 22, 0.42)';
        ctx.beginPath();
        ctx.ellipse(0, 11, 12, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Dėžutė su kaspinu
        ctx.translate(0, bob);
        const w = 18;
        const h = 16;
        ctx.fillStyle = gift.color || '#e05353';
        roundedRectPath(ctx, -w / 2, -h / 2, w, h, 3);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Kaspinas
        ctx.fillStyle = gift.ribbon || '#ffd966';
        ctx.fillRect(-2.2, -h / 2, 4.4, h);
        ctx.fillRect(-w / 2, -2.2, w, 4.4);

        // Kaspinėlio kilpos viršuje
        ctx.strokeStyle = gift.ribbon || '#ffd966';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(-3.5, -h / 2 - 2, 3.6, 2.2, -0.4, 0, Math.PI * 2);
        ctx.ellipse(3.5, -h / 2 - 2, 3.6, 2.2, 0.4, 0, Math.PI * 2);
        ctx.stroke();

        ctx.restore();
      }
    }

    renderShards(ctx) {
      for (const shard of this.shards) {
        if (!shard.enabledInMvp || shard.collected || shard.stolenByShadow) continue;

        const bob = Math.sin(this.elapsedVisualTime * 3.2 + shard.id) * 4;
        const rot = this.elapsedVisualTime * 0.9 + shard.id;
        const pulse = 0.5 + 0.5 * Math.sin(this.elapsedVisualTime * 4 + shard.id);

        ctx.save();
        ctx.translate(shard.x, shard.y + bob);

        // Auksinis švytėjimas
        const glow = ctx.createRadialGradient(0, 0, 3, 0, 0, 38 + pulse * 8);
        glow.addColorStop(0, 'rgba(255, 232, 148, 0.65)');
        glow.addColorStop(0.5, 'rgba(240, 194, 89, 0.22)');
        glow.addColorStop(1, 'rgba(240, 194, 89, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, 44, 0, Math.PI * 2);
        ctx.fill();

        // Keturkampė / aštuonkampė žvaigždės šukė
        ctx.rotate(rot * 0.35);
        ctx.fillStyle = '#fae094';
        ctx.strokeStyle = '#fff7d6';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        const spikes = 5;
        const outerR = 14;
        const innerR = 6;
        for (let i = 0; i < spikes * 2; i++) {
          const r = i % 2 === 0 ? outerR : innerR;
          const angle = (i * Math.PI) / spikes - Math.PI / 2;
          const sx = Math.cos(angle) * r;
          const sy = Math.sin(angle) * r;
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Skriejanti kibirkštėlė
        const orbitAngle = this.elapsedVisualTime * 2.8 + shard.id;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(Math.cos(orbitAngle) * 20, Math.sin(orbitAngle) * 14, 2.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
    }

    renderObstaclesAndEntities(ctx, sabotageContext) {
      const sortables = [];
      for (const obs of CONFIG.OBSTACLES) {
        if (obs.kind === 'water_hole' || obs.kind === 'chasm_wall' || obs.kind === 'cave_wall' || obs.kind === 'rock_wall') {
          this.renderSingleObstacle(ctx, obs);
        } else {
          const baseY = obs.shape === 'rect' ? obs.y + obs.h : obs.y;
          sortables.push({
            y: baseY,
            draw: () => this.renderSingleObstacle(ctx, obs),
          });
        }
      }

      const extra = this.sabotageManager.collectRenderables(sabotageContext);
      for (const item of extra) {
        sortables.push({
          y: item.y,
          draw: () => item.draw(ctx),
        });
      }

      sortables.push({
        y: this.player.y,
        draw: () => this.renderPlayer(ctx),
      });

      sortables.sort((a, b) => a.y - b.y);
      for (const entry of sortables) {
        entry.draw();
      }
    }

    renderObstacles(ctx) {
      for (const obs of CONFIG.OBSTACLES) {
        this.renderSingleObstacle(ctx, obs);
      }
    }

    renderSingleObstacle(ctx, obs) {
      ctx.save();
        if (obs.kind === 'workshop') {
          // Kalėdų Senelio dirbtuvės (top-down stogas su šiltu švytėjimu)
          ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
          roundedRectPath(ctx, obs.x + 8, obs.y + 10, obs.w, obs.h, 12);
          ctx.fill();

          ctx.fillStyle = '#6f2e2b';
          roundedRectPath(ctx, obs.x, obs.y, obs.w, obs.h, 10);
          ctx.fill();

          // Snieguotas stogo kraštas
          ctx.strokeStyle = '#e5f2ff';
          ctx.lineWidth = 5;
          ctx.stroke();

          // Stogo kraigas
          ctx.strokeStyle = '#a34a45';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(obs.x + 18, obs.y + obs.h / 2);
          ctx.lineTo(obs.x + obs.w - 18, obs.y + obs.h / 2);
          ctx.stroke();

          // Šilti langų atspindžiai sniege po pastatu
          ctx.fillStyle = 'rgba(246, 209, 114, 0.22)';
          ctx.fillRect(obs.x + 48, obs.y + obs.h + 2, 52, 22);
          ctx.fillRect(obs.x + obs.w - 102, obs.y + obs.h + 2, 52, 22);

          // Kaminas ant stogo (švari grafika be teksto)
          ctx.fillStyle = '#3d1c1e';
          ctx.fillRect(obs.x + obs.w - 48, obs.y + 18, 26, 26);
          ctx.strokeStyle = '#d7ebfa';
          ctx.lineWidth = 2;
          ctx.strokeRect(obs.x + obs.w - 48, obs.y + 18, 26, 26);
        } else if (obs.kind === 'fence') {
          ctx.fillStyle = '#5c4230';
          roundedRectPath(ctx, obs.x, obs.y, obs.w, obs.h, 6);
          ctx.fill();
          ctx.strokeStyle = '#d7e8f8';
          ctx.lineWidth = 2;
          ctx.stroke();
        } else if (obs.kind === 'water_hole') {
          const grad = ctx.createRadialGradient(obs.x - 10, obs.y - 10, 6, obs.x, obs.y, obs.r);
          grad.addColorStop(0, '#071a2b');
          grad.addColorStop(0.75, '#0b2940');
          grad.addColorStop(1, '#194766');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(obs.x, obs.y, obs.r, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = 'rgba(182, 232, 255, 0.65)';
          ctx.lineWidth = 3;
          ctx.stroke();

          // Vandens raibuliavimas
          const ripple = 0.5 + 0.5 * Math.sin(this.elapsedVisualTime * 2 + obs.x);
          ctx.strokeStyle = 'rgba(127, 212, 245, 0.25)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(obs.x, obs.y, obs.r * (0.45 + ripple * 0.14), 0, Math.PI * 2);
          ctx.stroke();
        } else if (obs.kind === 'pine') {
          // Šešėlis
          ctx.fillStyle = 'rgba(4, 10, 16, 0.38)';
          ctx.beginPath();
          ctx.arc(obs.x + 6, obs.y + 8, obs.r, 0, Math.PI * 2);
          ctx.fill();

          // Kelių sluoksnių apsnigta eglė
          ctx.fillStyle = '#184239';
          ctx.beginPath();
          ctx.arc(obs.x, obs.y, obs.r, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#22594b';
          ctx.beginPath();
          ctx.arc(obs.x - 2, obs.y - 2, obs.r * 0.72, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#d7ebfa';
          ctx.beginPath();
          ctx.arc(obs.x - 4, obs.y - 4, obs.r * 0.34, 0, Math.PI * 2);
          ctx.fill();
        } else if (obs.kind === 'rock' || obs.kind === 'cave_pillar') {
          ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
          ctx.beginPath();
          ctx.arc(obs.x + 5, obs.y + 7, obs.r, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = obs.kind === 'cave_pillar' ? '#2c3745' : '#4a5f75';
          ctx.beginPath();
          ctx.arc(obs.x, obs.y, obs.r, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = obs.kind === 'cave_pillar' ? '#3d4c5e' : '#bfd8ee';
          ctx.beginPath();
          ctx.arc(obs.x - obs.r * 0.22, obs.y - obs.r * 0.22, obs.r * 0.55, 0, Math.PI * 2);
          ctx.fill();
        } else if (obs.kind === 'chasm_wall') {
          // Tarpeklio kraštas pažymėtas tik subtiliu gyliu (pats tarpeklis jau nupieštas)
          ctx.fillStyle = 'rgba(3, 8, 14, 0.45)';
          ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
        } else if (obs.kind === 'cave_wall' || obs.kind === 'rock_wall') {
          ctx.fillStyle = obs.kind === 'cave_wall' ? '#111821' : '#314559';
          roundedRectPath(ctx, obs.x, obs.y, obs.w, obs.h, 10);
          ctx.fill();
          ctx.strokeStyle = obs.kind === 'cave_wall' ? '#334659' : '#7ea2c2';
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }
      ctx.restore();
    }

    renderPlayer(ctx) {
      const p = this.player;
      const isInvulnerable = this.invulnerableTimer > 0;
      const blinkOff = isInvulnerable && Math.floor(this.elapsedVisualTime * 14) % 2 === 0;

      ctx.save();
      ctx.translate(p.x, p.y);

      // Šilta žibinto šviesa aplink elfą
      const lantern = ctx.createRadialGradient(0, 0, 6, 0, 0, 74);
      lantern.addColorStop(0, 'rgba(246, 209, 114, 0.26)');
      lantern.addColorStop(0.6, 'rgba(127, 212, 245, 0.08)');
      lantern.addColorStop(1, 'rgba(127, 212, 245, 0)');
      ctx.fillStyle = lantern;
      ctx.beginPath();
      ctx.arc(0, 0, 74, 0, Math.PI * 2);
      ctx.fill();

      if (blinkOff) {
        ctx.globalAlpha = 0.35;
      }

      const jumpH = p.jumpHeight || 0;
      const bob = !p.isJumping && (Math.abs(p.vx) > 2 || Math.abs(p.vy) > 2) ? Math.sin(p.walkCycle) * 1.8 : 0;

      // Šešėlis ant žemės (šuolio metu atitolsta ir šiek tiek susitraukia)
      ctx.fillStyle = `rgba(0, 0, 0, ${0.42 - jumpH * 0.14})`;
      ctx.beginPath();
      ctx.ellipse(0, 9 + jumpH * 6, 13 * (1 - jumpH * 0.28), 7 * (1 - jumpH * 0.28), 0, 0, Math.PI * 2);
      ctx.fill();

      // Šuolio pakilimas ir lengvas padidėjimas (2D top-down gylio pojūtis)
      ctx.save();
      ctx.translate(0, -jumpH * 18);
      const jumpScale = 1 + jumpH * 0.24;
      ctx.scale(jumpScale, jumpScale);

      // Elfo paltukas (raudonas žieminis)
      ctx.fillStyle = '#c43b42';
      ctx.beginPath();
      ctx.arc(0, bob, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f5f9ff';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Žalias elfo šalikas
      ctx.fillStyle = '#2d8a62';
      ctx.beginPath();
      ctx.arc(0, bob - 1, p.radius * 0.74, 0, Math.PI * 2);
      ctx.fill();

      // Elfo kepurėlė su baltu bumbulu, pakreipta prieš judėjimo kryptį
      const angle = Math.atan2(p.facingY, p.facingX);
      const hatTipX = -Math.cos(angle) * 13;
      const hatTipY = -Math.sin(angle) * 13 + bob;
      ctx.fillStyle = '#1f6f4d';
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle + 1.4) * 8, Math.sin(angle + 1.4) * 8 + bob);
      ctx.lineTo(Math.cos(angle - 1.4) * 8, Math.sin(angle - 1.4) * 8 + bob);
      ctx.lineTo(hatTipX, hatTipY);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(hatTipX, hatTipY, 3.6, 0, Math.PI * 2);
      ctx.fill();

      // Žibintas priekinėje rankoje
      const handX = Math.cos(angle) * 12;
      const handY = Math.sin(angle) * 12 + bob;
      ctx.fillStyle = '#ffdf7e';
      ctx.beginPath();
      ctx.arc(handX, handY, 3.4, 0, Math.PI * 2);
      ctx.fill();

      // Apsaugos žiedas po smūgio
      if (isInvulnerable) {
        ctx.strokeStyle = 'rgba(127, 212, 245, 0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, bob, p.radius + 7, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
      ctx.restore();
    }

    renderSnowfall(ctx) {
      ctx.save();
      for (const flake of this.snowflakes) {
        ctx.fillStyle = `rgba(232, 245, 255, ${flake.alpha})`;
        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    renderVignette(ctx) {
      const w = this.canvas.width;
      const h = this.canvas.height;
      const grad = ctx.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, w * 0.7);
      grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      grad.addColorStop(1, 'rgba(3, 8, 15, 0.45)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    renderMinimap(ctx) {
      const mapW = 152;
      const mapH = 100;
      const padX = 14;
      const padY = this.canvas.height - mapH - 46;
      const scaleX = mapW / CONFIG.WORLD_WIDTH;
      const scaleY = mapH / CONFIG.WORLD_HEIGHT;

      ctx.save();
      ctx.translate(padX, padY);

      roundedRectPath(ctx, 0, 0, mapW, mapH, 8);
      ctx.fillStyle = 'rgba(8, 17, 28, 0.84)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(182, 216, 245, 0.26)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Zonos mini žemėlapyje
      for (const zone of CONFIG.ZONES) {
        const b = zone.bounds;
        ctx.fillStyle = zone.palette.snowTint;
        ctx.globalAlpha = 0.65;
        ctx.fillRect(b.x * scaleX + 2, b.y * scaleY + 2, b.w * scaleX - 4, b.h * scaleY - 4);
      }
      ctx.globalAlpha = 1;

      // Pagrindiniai sausumos takai (įskaitant šiaurinę ežero pakrantę) ir ežero takelis mini žemėlapyje
      for (const feat of CONFIG.TERRAIN_FEATURES || []) {
        if (feat.type === 'path' && feat.points && feat.points.length > 1) {
          ctx.strokeStyle = 'rgba(220, 238, 252, 0.34)';
          ctx.lineWidth = 1.6;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(feat.points[0][0] * scaleX, feat.points[0][1] * scaleY);
          for (let i = 1; i < feat.points.length; i++) {
            ctx.lineTo(feat.points[i][0] * scaleX, feat.points[i][1] * scaleY);
          }
          ctx.stroke();
        }
      }
      for (const track of CONFIG.THIN_ICE_TRACKS || []) {
        if (track.length < 2) continue;
        ctx.strokeStyle = 'rgba(104, 214, 152, 0.65)';
        ctx.lineWidth = 1.4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(track[0][0] * scaleX, track[0][1] * scaleY);
        for (let i = 1; i < track.length; i++) {
          ctx.lineTo(track[i][0] * scaleX, track[i][1] * scaleY);
        }
        ctx.stroke();
      }

      // Kontroliniai taškai
      for (const cp of this.checkpoints) {
        ctx.fillStyle = cp.activated ? '#7fd4f5' : 'rgba(180, 204, 224, 0.45)';
        ctx.beginPath();
        ctx.arc(cp.x * scaleX, cp.y * scaleY, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Dar nesurinktos aktyvios MVP šukės
      for (const shard of this.shards) {
        if (!shard.enabledInMvp || shard.collected || shard.stolenByShadow) continue;
        ctx.fillStyle = '#f6d172';
        ctx.beginPath();
        ctx.arc(shard.x * scaleX, shard.y * scaleY, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // 19 trukdis – Užburto laikrodžio žymeklis mini žemėlapyje
      this.drawClockMapMarker(ctx, scaleX, scaleY, 4.2);

      // 20 trukdis – Pabėgusio šešėlio žymeklis mini žemėlapyje
      this.drawStolenShadowMapMarker(ctx, scaleX, scaleY, 3.8);

      // Veikėjo taškas
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#c43b42';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(this.player.x * scaleX, this.player.y * scaleY, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }

    drawStolenShadowMapMarker(ctx, scaleX, scaleY, radius = 4.2) {
      const sab20 = this.sabotageManager.sabotages.find((s) => s.id === 'grinch-20-stolen-shard');
      if (!sab20 || !sab20.enabled || typeof sab20.getShadowPosition !== 'function') return;
      const pos = sab20.getShadowPosition();
      if (!pos) return;

      const sx = pos.x * scaleX;
      const sy = pos.y * scaleY;
      const pulse = 0.5 + 0.5 * Math.sin((this.elapsedVisualTime || 0) * 6.5);

      ctx.save();
      ctx.strokeStyle = `rgba(255, 226, 122, ${(0.55 + pulse * 0.4).toFixed(2)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(sx, sy, radius + 2 + pulse * 2.4, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#1b2c4c';
      ctx.strokeStyle = '#ffe27a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(sx, sy, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    drawClockMapMarker(ctx, scaleX, scaleY, radius = 5) {
      const cfg = CONFIG.ENCHANTED_CLOCK;
      if (!cfg || !cfg.pos) return;
      const sab19 = this.sabotageManager.sabotages.find((s) => s.id === 'grinch-19-enchanted-clock');
      if (!sab19 || !sab19.enabled) return;

      const solved = typeof sab19.isSolved === 'function' && sab19.isSolved();
      const cx = cfg.pos.x * scaleX;
      const cy = cfg.pos.y * scaleY;
      const t = this.elapsedVisualTime || 0;

      ctx.save();
      if (!solved) {
        // Pulsuojantis oranžinis-auksinis žiedas, kad laikrodį būtų lengva rasti žemėlapyje
        const pulse = 0.5 + 0.5 * Math.sin(t * 5.2);
        ctx.strokeStyle = `rgba(255, 146, 66, ${(0.55 + pulse * 0.4).toFixed(2)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cx, cy, radius + 2.4 + pulse * 2.4, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Miniatiūrinis laikrodžio ciferblatas su rodyklėmis
      ctx.fillStyle = solved ? '#fff2c2' : '#ff9f4d';
      ctx.strokeStyle = solved ? '#b5842a' : '#2a1406';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#241207';
      ctx.lineWidth = 1.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx, cy - radius * 0.62);
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + radius * 0.52, cy + radius * 0.15);
      ctx.stroke();
      ctx.restore();
    }

    loop(timestamp) {
      if (!this.lastFrameTimestamp) {
        this.lastFrameTimestamp = timestamp;
      }
      const rawDt = (timestamp - this.lastFrameTimestamp) / 1000;
      this.lastFrameTimestamp = timestamp;
      // Apribojame dt (pvz., grįžus iš kito naršyklės skirtuko)
      const dt = Math.min(rawDt, 0.05);

      this.update(dt);
      this.render();

      requestAnimationFrame((ts) => this.loop(ts));
    }
  }

  // Paleidimas užsikrovus DOM
  window.addEventListener('DOMContentLoaded', () => {
    StolenStar.game = new ExpeditionGame();
  });
})(window);
