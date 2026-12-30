/**
 * Pavogta žvaigždė – Modulinė Grinčo trukdžių (sabotažų) sistema.
 *
 * Architektūra skirta kasdieniam 21 Grinčo trukdžio pridėjimui po vieną commit'ą
 * (gruodžio 2–22 d.) nekeičiant pagrindinio judėjimo ar žaidimo ciklo kodo.
 *
 * MVP būsena:
 * - Įgyvendinti 1–15 Grinčo trukdžiai: „Klampios pusnys“, „Varvekliai“, „Anglių lietus“,
 *   „Apversti ženklai“, „Užrakinti vartai ir 3 rakto dalys“, „Žali pėdsakai ant ledo“,
 *   „Sumaišytos šukės“, „Pūga ir sniego kauburiai“, „Žalias rūkas“, „Šviesos bijantys
 *   šikšnosparniai“, „Ledo kerai“, „Sargas su mįsle“, „Pikti pingvinai“, „Grinčo juokas“
 *   ir „Užburtos eglutės“ (registruojami per `registerSabotages`). 16–21 trukdžiai dar neįgyvendinti.
 * - `computeSpeedMultiplier(context)` grąžina 1.0, kol veikėjas nestovi pusnyje.
 * - Neprivalomi `getStatusLabel`, `getOverheadBadge`, `transformInput`, `getExtraObstacles` ir
 *   `renderScreenOverlay` leidžia trukdžiams keisti valdymą, kliūtis, HUD ir ekrano efektus.
 *
 * Būsimo trukdžio registracijos šablonas:
 *
 *   sabotageManager.register({
 *     id: 'grinch-01',
 *     day: 2,
 *     name: 'Klampios pusnys',
 *     shortDescription: 'Gilus sniegas lėtina elfo judėjimą 50%.',
 *     enabled: true,
 *     init(context) {},
 *     reset(context) {},
 *     update(dt, context) {},
 *     getSpeedMultiplier(context) { return 1.0; },
 *     renderUnderPlayer(ctx, context) {},
 *     renderOverPlayer(ctx, context) {},
 *   });
 */
(function (global) {
  'use strict';

  const StolenStar = (global.StolenStar = global.StolenStar || {});

  class SabotageManager {
    constructor() {
      this.sabotages = [];
    }

    /**
     * Įregistruoja naują Grinčo trukdžio modulį.
     * @param {Object} sabotage
     */
    register(sabotage) {
      if (!sabotage || !sabotage.id) {
        throw new Error('Sabotage modulis privalo turėti unikalų "id".');
      }
      const existingIndex = this.sabotages.findIndex((item) => item.id === sabotage.id);
      const normalized = {
        enabled: true,
        day: null,
        name: sabotage.id,
        shortDescription: '',
        init: null,
        reset: null,
        update: null,
        getSpeedMultiplier: null,
        renderUnderPlayer: null,
        renderOverPlayer: null,
        ...sabotage,
      };

      if (existingIndex >= 0) {
        this.sabotages[existingIndex] = normalized;
      } else {
        this.sabotages.push(normalized);
      }
      return normalized;
    }

    /**
     * Įjungia arba išjungia konkretų trukdį pagal ID.
     */
    setEnabled(id, enabled, context = null) {
      const target = this.sabotages.find((item) => item.id === id);
      if (target) {
        const next = Boolean(enabled);
        const wasEnabled = target.enabled;
        target.enabled = next;
        if (wasEnabled && !next && typeof target.onDisable === 'function') {
          target.onDisable(context);
        }
      }
      return target || null;
    }

    /**
     * Grąžina visus įregistruotus Grinčo trukdžius (tiek ON, tiek OFF).
     */
    getAllSabotages() {
      return this.sabotages.slice();
    }

    /**
     * Grąžina šiuo metu aktyvių (ON) Grinčo trukdžių sąrašą.
     */
    getActiveSabotages() {
      return this.sabotages.filter((item) => item.enabled);
    }

    /**
     * Inicializuoja visus registruotus trukdžius žaidimo pradžioje.
     */
    initAll(context) {
      for (const sabotage of this.sabotages) {
        if (typeof sabotage.init === 'function') {
          sabotage.init(context);
        }
      }
    }

    /**
     * Atstato visų trukdžių vidines būsenas (restart / checkpoint respawn metu).
     */
    resetAll(context, reason = 'restart') {
      for (const sabotage of this.sabotages) {
        if (typeof sabotage.reset === 'function') {
          sabotage.reset(context, reason);
        }
      }
    }

    /**
     * Informuoja aktyvius trukdžius, kai veikėjas staigiai teleportuojamas (pvz., per rūką ar mįslę).
     */
    notifyPlayerTeleported(context) {
      for (const sabotage of this.sabotages) {
        if (sabotage.enabled && typeof sabotage.onPlayerTeleported === 'function') {
          sabotage.onPlayerTeleported(context);
        }
      }
    }

    /**
     * Grąžina 21-ojo trukdžio („Susidūrimas su Grinču“) būseną esamiems olos pavojams koordinuoti.
     */
    getCaveFinaleState() {
      const sab21 = this.sabotages.find((s) => s.id === 'grinch-21-grinch-finale');
      if (!sab21 || !sab21.enabled || typeof sab21.getFinaleState !== 'function') {
        return { enabled: false, active: false, surging: false, calmed: false };
      }
      return sab21.getFinaleState();
    }

    /**
     * Atnaujina visus aktyvius trukdžius kiekviename žaidimo kadre.
     */
    update(dt, context) {
      for (const sabotage of this.sabotages) {
        if (sabotage.enabled && typeof sabotage.update === 'function') {
          sabotage.update(dt, context);
        }
      }
    }

    /**
     * Suskaičiuoja bendrą veikėjo judėjimo greičio daugiklį:
     * effectiveSpeed = baseSpeed * speedMultiplier
     */
    computeSpeedMultiplier(context) {
      let multiplier = 1.0;
      for (const sabotage of this.sabotages) {
        if (sabotage.enabled && typeof sabotage.getSpeedMultiplier === 'function') {
          const factor = sabotage.getSpeedMultiplier(context);
          if (typeof factor === 'number' && Number.isFinite(factor) && factor > 0) {
            multiplier *= factor;
          }
        }
      }
      return Math.max(0.28, multiplier);
    }

    /**
     * Suskaičiuoja bendrą žaidimo laikmačio greičio daugiklį (pvz., 19 trukdis „Užburtas laikrodis“ -> 2×).
     */
    computeTimeMultiplier(context) {
      let multiplier = 1.0;
      for (const sabotage of this.sabotages) {
        if (sabotage.enabled && typeof sabotage.getTimeMultiplier === 'function') {
          const factor = sabotage.getTimeMultiplier(context);
          if (typeof factor === 'number' && Number.isFinite(factor) && factor > 0) {
            multiplier *= factor;
          }
        }
      }
      return multiplier;
    }

    /**
     * Leidžia aktyviam trukdžiui perimti šukės paėmimą (pvz., 20 trukdis „Pavogta šukė“).
     * Grąžina true, jei šukės paėmimas buvo perimtas ir neturi iškart įsiskaityti.
     */
    interceptShardPickup(shard, context) {
      for (const sabotage of this.sabotages) {
        if (sabotage.enabled && typeof sabotage.interceptShardPickup === 'function') {
          if (sabotage.interceptShardPickup(shard, context)) {
            return true;
          }
        }
      }
      return false;
    }

    /**
     * Transformuoja žaidėjo įvesties judėjimo vektorių (pvz., apverstos kryptys).
     */
    transformInputVector(dx, dy, context) {
      let outX = dx;
      let outY = dy;
      for (const sabotage of this.sabotages) {
        if (sabotage.enabled && typeof sabotage.transformInput === 'function') {
          const res = sabotage.transformInput(outX, outY, context);
          if (res && typeof res.dx === 'number' && typeof res.dy === 'number') {
            outX = res.dx;
            outY = res.dy;
          }
        }
      }
      return { dx: outX, dy: outY };
    }

    /**
     * Grąžina papildomas dinamines fizines kliūtis (pvz., užrakintus vartus).
     */
    getExtraObstacles(context) {
      const list = [];
      for (const sabotage of this.sabotages) {
        if (sabotage.enabled && typeof sabotage.getExtraObstacles === 'function') {
          const items = sabotage.getExtraObstacles(context);
          if (Array.isArray(items) && items.length > 0) {
            for (const obs of items) list.push(obs);
          }
        }
      }
      return list;
    }

    /**
     * Piešia trukdžių sluoksnį po veikėju (pvz., žemės zonos, paviršiai).
     */
    renderGround(ctx, context) {
      for (const sabotage of this.sabotages) {
        if (sabotage.enabled && typeof sabotage.renderGround === 'function') {
          sabotage.renderGround(ctx, context);
        }
      }
    }

    /**
     * Surenka y-rikiuojamus trukdžių objektus (pvz., riedančius žaisliukus), kad jų gylis derėtų su eglėmis.
     */
    collectRenderables(context) {
      const list = [];
      for (const sabotage of this.sabotages) {
        if (sabotage.enabled && typeof sabotage.getRenderables === 'function') {
          const items = sabotage.getRenderables(context);
          if (Array.isArray(items) && items.length > 0) {
            for (const it of items) list.push(it);
          }
        }
      }
      return list;
    }

    /**
     * Piešia trukdžių sluoksnį po veikėju (šešėliai, pėdsakai, pusnys, šleifai).
     */
    renderUnderPlayer(ctx, context) {
      for (const sabotage of this.sabotages) {
        if (sabotage.enabled && typeof sabotage.renderUnderPlayer === 'function') {
          sabotage.renderUnderPlayer(ctx, context);
        }
      }
    }

    /**
     * Piešia trukdžių sluoksnį virš veikėjo (pvz., krentantys objektai, efektai ir laikmačių ženkliukai).
     */
    renderOverPlayer(ctx, context) {
      for (const sabotage of this.sabotages) {
        if (sabotage.enabled && typeof sabotage.renderOverPlayer === 'function') {
          sabotage.renderOverPlayer(ctx, context);
        }
      }

      // Virš elfo rodomi aktyvūs laiko indikatoriai (jei veikia keli – vienas šalia kito)
      const badges = [];
      for (const sabotage of this.sabotages) {
        if (sabotage.enabled && typeof sabotage.getOverheadBadge === 'function') {
          const badge = sabotage.getOverheadBadge(context);
          if (badge) badges.push(badge);
        }
      }

      if (badges.length > 0 && context && context.player) {
        const p = context.player;
        const jumpLift = (p.jumpHeight || 0) * 18;
        const spacing = 28;
        const startX = p.x - ((badges.length - 1) * spacing) / 2;
        const baseY = p.y - 30 - jumpLift;
        const startAngle = -Math.PI / 2;

        badges.forEach((badge, idx) => {
          const bx = startX + idx * spacing;
          const ratio = Math.max(0, Math.min(1, badge.ratio || 0));

          ctx.save();
          ctx.translate(bx, baseY);

          ctx.fillStyle = badge.bgColor || 'rgba(16, 30, 24, 0.88)';
          ctx.beginPath();
          ctx.arc(0, 0, 12, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = badge.trackColor || 'rgba(255, 255, 255, 0.2)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, 12, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = badge.color || '#8ee886';
          ctx.lineWidth = 2.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(0, 0, 12, startAngle, startAngle + ratio * Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = badge.textColor || '#ffffff';
          ctx.font = '800 11px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(badge.icon || '!', 0, 0.5);

          ctx.restore();
        });
      }
    }

    /**
     * Piešia ekrano erdvės sabotažo efektus (pvz., dūmų aptemimą, pūgą).
     */
    renderScreenOverlay(ctx, context) {
      for (const sabotage of this.sabotages) {
        if (sabotage.enabled && typeof sabotage.renderScreenOverlay === 'function') {
          sabotage.renderScreenOverlay(ctx, context);
        }
      }
    }
  }

  /* ========================================================================
     TRUKDŽIŲ REGISTRAS – čia po vieną pridedami Grinčo trukdžiai (1–21)
     ======================================================================== */

  function isInsideDrift(drift, x, y) {
    const nx = (x - drift.x) / drift.rx;
    const ny = (y - drift.y) / drift.ry;
    return nx * nx + ny * ny <= 1;
  }

  /**
   * 1 trukdis (gr. 2 d.) – Klampios pusnys.
   * Ant kelių esančiose pusnyse veikėjo speedMultiplier tampa 0.5.
   */
  function createSnowdriftsSabotage() {
    let wasInside = false;

    function findDrift(context) {
      const drifts = context.config.SNOWDRIFTS || [];
      const p = context.player;
      return drifts.find((d) => isInsideDrift(d, p.x, p.y)) || null;
    }

    return {
      id: 'grinch-01-snowdrifts',
      day: 2,
      name: 'Klampios pusnys',
      shortDescription: 'Gilus sniegas ant kelių lėtina elfą per pusę (50% greičio).',
      enabled: true,

      reset() {
        wasInside = false;
      },

      update(dt, context) {
        const inside = Boolean(findDrift(context));
        if (inside !== wasInside) {
          wasInside = inside;
          context.showToast(
            inside ? 'Klampi pusnis! Greitis sumažėjo perpus.' : 'Išbridai iš pusnies – greitis atsistatė.',
            inside ? 'warning' : 'default'
          );
        }
      },

      getSpeedMultiplier(context) {
        return findDrift(context) ? context.config.SNOWDRIFT_SPEED_MULTIPLIER : 1.0;
      },

      /** Tekstas HUD būsenos juostai, kai trukdys šiuo metu veikia veikėją. */
      getStatusLabel(context) {
        return findDrift(context) ? 'Klampi pusnis' : null;
      },

      renderUnderPlayer(ctx, context) {
        const t = context.game.elapsedVisualTime;
        const drifts = context.config.SNOWDRIFTS || [];

        for (const d of drifts) {
          const inside = isInsideDrift(d, context.player.x, context.player.y);
          const pulse = 0.5 + 0.5 * Math.sin(t * 2.2 + d.x * 0.03);

          ctx.save();
          ctx.translate(d.x, d.y);

          // 1. Švelnus išsklaidytas prieblandos sniego perėjimas į kelią (be aštraus krašto)
          const outerGlow = ctx.createRadialGradient(0, 0, Math.min(d.rx, d.ry) * 0.45, 0, 0, Math.max(d.rx, d.ry) * 1.18);
          outerGlow.addColorStop(0, inside ? 'rgba(130, 208, 245, 0.24)' : 'rgba(120, 172, 214, 0.16)');
          outerGlow.addColorStop(0.65, 'rgba(84, 134, 176, 0.08)');
          outerGlow.addColorStop(1, 'rgba(24, 48, 72, 0)');
          ctx.fillStyle = outerGlow;
          ctx.beginPath();
          ctx.ellipse(0, 2, d.rx * 1.16, d.ry * 1.18, 0, 0, Math.PI * 2);
          ctx.fill();

          // 2. Gilus mėnesienos šešėlis po pusnies sangrūdomis
          ctx.fillStyle = 'rgba(7, 17, 30, 0.42)';
          const shadowMounds = [
            [-0.36, 0.18, 0.56, 0.62, -0.15],
            [0.08, 0.22, 0.64, 0.64, 0.08],
            [0.44, 0.12, 0.48, 0.56, 0.18],
          ];
          for (const [mx, my, sx, sy, rot] of shadowMounds) {
            ctx.beginPath();
            ctx.ellipse(mx * d.rx + 4, my * d.ry + 6, d.rx * sx, d.ry * sy, rot, 0, Math.PI * 2);
            ctx.fill();
          }

          // 3. Organinės vėjo supustytos sniego sangrūdos (šaltos naktinės paletės tonai)
          const mounds = [
            [-0.44, 0.06, 0.52, 0.62, -0.18],
            [0.42, 0.04, 0.5, 0.58, 0.16],
            [-0.14, -0.2, 0.58, 0.6, -0.08],
            [0.18, 0.18, 0.54, 0.54, 0.12],
            [0.0, 0.0, 0.66, 0.64, -0.04],
          ];
          for (const [mx, my, sx, sy, rot] of mounds) {
            const cx = mx * d.rx;
            const cy = my * d.ry;
            const rad = Math.max(d.rx * sx, d.ry * sy);
            const grad = ctx.createRadialGradient(
              cx - rad * 0.28,
              cy - rad * 0.34,
              4,
              cx,
              cy,
              rad
            );
            grad.addColorStop(0, inside ? '#d4ecfc' : '#bfdcf2');
            grad.addColorStop(0.55, '#86aecf');
            grad.addColorStop(1, '#4c7294');

            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.ellipse(cx, cy, d.rx * sx, d.ry * sy, rot, 0, Math.PI * 2);
            ctx.fill();
          }

          // 4. Vėjo išraitytos S formos pusnies keteros (šešėlis + mėnesienos briauna)
          const ridges = [
            { y: -0.32, w: 0.68, curve: 0.16 },
            { y: 0.02, w: 0.82, curve: -0.18 },
            { y: 0.32, w: 0.6, curve: 0.14 },
          ];
          ctx.lineCap = 'round';
          for (const r of ridges) {
            const x0 = -d.rx * r.w;
            const x1 = d.rx * r.w;
            const y0 = d.ry * r.y;

            // Tamsesnė įduba už keteros
            ctx.strokeStyle = 'rgba(26, 52, 78, 0.42)';
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.moveTo(x0, y0 + 2);
            ctx.bezierCurveTo(
              x0 * 0.3,
              y0 + d.ry * r.curve + 2,
              x1 * 0.3,
              y0 - d.ry * r.curve + 2,
              x1,
              y0 + 1
            );
            ctx.stroke();

            // Šviesi mėnesienos apšviesta keteros viršūnė
            ctx.strokeStyle = inside ? 'rgba(235, 249, 255, 0.72)' : 'rgba(218, 240, 255, 0.56)';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(x0, y0);
            ctx.bezierCurveTo(
              x0 * 0.3,
              y0 + d.ry * r.curve,
              x1 * 0.3,
              y0 - d.ry * r.curve,
              x1,
              y0 - 1
            );
            ctx.stroke();
          }

          // 5. Subtilus ledinis švytėjimas, kai veikėjas brenda per pusnį
          if (inside) {
            ctx.strokeStyle = `rgba(148, 224, 255, ${0.42 + pulse * 0.25})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(0, 0, d.rx * 0.96, d.ry * 0.94, 0, 0, Math.PI * 2);
            ctx.stroke();
          }

          // 6. Subtilūs mėnesienoje žėrintys sniego kristalai
          for (let i = 0; i < 7; i++) {
            const a = i * 1.9 + d.x * 0.013;
            const sx = Math.cos(a) * d.rx * 0.58;
            const sy = Math.sin(a * 1.35) * d.ry * 0.52;
            const tw = 0.5 + 0.5 * Math.sin(t * 2.8 + i * 2.1 + d.y);
            ctx.fillStyle = `rgba(232, 247, 255, ${0.22 + tw * 0.5})`;
            ctx.beginPath();
            ctx.arc(sx, sy, 1.2 + tw * 1.1, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.restore();
        }
      },
    };
  }

  function isPointInRect(rect, x, y, margin = 0) {
    return (
      x >= rect.x - margin &&
      x <= rect.x + rect.w + margin &&
      y >= rect.y - margin &&
      y <= rect.y + rect.h + margin
    );
  }

  function isPointClearOfObstacles(x, y, obstacles, pad = 16) {
    for (const obs of obstacles) {
      if (obs.shape === 'circle') {
        if (Math.hypot(x - obs.x, y - obs.y) < obs.r + pad) return false;
      } else if (obs.shape === 'rect') {
        if (
          x >= obs.x - pad &&
          x <= obs.x + obs.w + pad &&
          y >= obs.y - pad &&
          y <= obs.y + obs.h + pad
        ) {
          return false;
        }
      }
    }
    return true;
  }

  /**
   * 2 trukdis (gr. 3 d.) – Varvekliai.
   * Pavojingose zonose ant žemės trumpam pasirodo įspėjamasis šešėlis / taikinys,
   * tada nukrenta ir sudūžta varveklis. Pataikymas į veikėją atima 1 snaigę.
   */
  function createIciclesSabotage() {
    let icicles = [];
    let zoneTimers = new Map();

    function randRange(min, max) {
      return min + Math.random() * (max - min);
    }

    function pickTargetPoint(zone, player, obstacles) {
      const pad = 22;
      const minX = zone.x + pad;
      const maxX = zone.x + zone.w - pad;
      const minY = zone.y + pad;
      const maxY = zone.y + zone.h - pad;
      const playerInside = isPointInRect(zone, player.x, player.y, 0);

      for (let attempt = 0; attempt < 8; attempt++) {
        let tx;
        let ty;
        // Jei žaidėjas zonoje, dalis varveklių taikosi netoli jo (su paklaida, kad spėtų išsisukti)
        if (playerInside && attempt < 4 && Math.random() < 0.6) {
          tx = Math.max(minX, Math.min(maxX, player.x + randRange(-52, 52)));
          ty = Math.max(minY, Math.min(maxY, player.y + randRange(-46, 46)));
        } else {
          tx = randRange(minX, maxX);
          ty = randRange(minY, maxY);
        }

        if (isPointClearOfObstacles(tx, ty, obstacles, 14)) {
          return { x: tx, y: ty };
        }
      }

      return {
        x: randRange(minX, maxX),
        y: randRange(minY, maxY),
      };
    }

    function createShatterPieces(x, y) {
      const pieces = [];
      const count = 9;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + randRange(-0.28, 0.28);
        const speed = randRange(45, 125);
        pieces.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - randRange(25, 65),
          size: randRange(3.2, 6.2),
          rot: randRange(0, Math.PI * 2),
          vrot: randRange(-9, 9),
        });
      }
      return pieces;
    }

    function findPlayerZone(context) {
      const zones = context.config.ICICLE_ZONES || [];
      const p = context.player;
      return zones.find((z) => isPointInRect(z, p.x, p.y, 0)) || null;
    }

    return {
      id: 'grinch-02-icicles',
      day: 3,
      name: 'Varvekliai',
      shortDescription: 'Pavojingose zonose krenta aštrūs varvekliai – pataikymas atima 1 snaigę.',
      enabled: true,

      init() {
        icicles = [];
        zoneTimers = new Map();
      },

      reset() {
        icicles = [];
        zoneTimers = new Map();
      },

      update(dt, context) {
        const zones = context.config.ICICLE_ZONES || [];
        const settings = context.config.ICICLE_SETTINGS || {
          warningDuration: 1.0,
          fallDuration: 0.22,
          shatterDuration: 0.55,
          hitRadius: 24,
          spawnIntervalMin: 0.85,
          spawnIntervalMax: 1.45,
          activeMargin: 220,
        };
        const player = context.player;
        const obstacles = context.config.OBSTACLES || [];
        const finale =
          context.game && context.game.sabotageManager
            ? context.game.sabotageManager.getCaveFinaleState()
            : { active: false, surging: false, calmed: false };

        if (finale.calmed) {
          for (let i = icicles.length - 1; i >= 0; i--) {
            if (icicles[i].x >= 3800) icicles.splice(i, 1);
          }
        }

        // Generuojame naujus varveklius tik tose zonose, kurios yra netoli veikėjo
        for (const zone of zones) {
          const isCaveZone = zone.x >= 3800;
          if (isCaveZone && finale.calmed) {
            zoneTimers.delete(zone.id);
            continue;
          }
          const isNear = isPointInRect(zone, player.x, player.y, settings.activeMargin);
          if (!isNear) {
            zoneTimers.delete(zone.id);
            continue;
          }

          let cooldown = zoneTimers.has(zone.id) ? zoneTimers.get(zone.id) : randRange(0.2, 0.45);
          const rateMult = isCaveZone && finale.active && finale.surging ? 1.45 : 1.0;
          cooldown -= dt * rateMult;

          if (cooldown <= 0) {
            const pt = pickTargetPoint(zone, player, obstacles);
            icicles.push({
              zoneId: zone.id,
              x: pt.x,
              y: pt.y,
              phase: 'warning', // 'warning' -> 'falling' -> 'shatter'
              timer: 0,
              warningDuration: settings.warningDuration,
              fallDuration: settings.fallDuration,
              shatterDuration: settings.shatterDuration,
              hitRadius: settings.hitRadius,
              pieces: null,
            });
            cooldown = randRange(settings.spawnIntervalMin, settings.spawnIntervalMax);
          }

          zoneTimers.set(zone.id, cooldown);
        }

        // Atnaujiname aktyvius varveklius ir jų sudužimo šukes
        for (let i = icicles.length - 1; i >= 0; i--) {
          const ic = icicles[i];
          if (!ic) continue;
          ic.timer += dt;

          if (ic.phase === 'warning') {
            if (ic.timer >= ic.warningDuration) {
              ic.phase = 'falling';
              ic.timer = 0;

              const fallDist = Math.hypot(player.x - ic.x, player.y - ic.y);
              if (
                fallDist <= 560 &&
                context.game &&
                context.game.audio &&
                typeof context.game.audio.playIcicleFall === 'function'
              ) {
                context.game.audio.playIcicleFall(1 - fallDist / 640);
              }
            }
          } else if (ic.phase === 'falling') {
            if (ic.timer >= ic.fallDuration) {
              // Varveklis pasiekė žemę – tikriname smūgį į veikėją
              const dist = Math.hypot(player.x - ic.x, player.y - ic.y);
              if (
                dist <= 620 &&
                context.game &&
                context.game.audio &&
                typeof context.game.audio.playIcicleShatter === 'function'
              ) {
                context.game.audio.playIcicleShatter(1 - dist / 700);
              }

              if (dist <= ic.hitRadius + player.radius * 0.7) {
                context.damagePlayer(1, 'Varveklis');
                // Jei praradus 3-ią snaigę įvyko checkpoint respawn ir reset() išvalė masyvą – nutraukiame ciklą
                if (icicles.length === 0) return;
              }

              ic.phase = 'shatter';
              ic.timer = 0;
              ic.pieces = createShatterPieces(ic.x, ic.y);
            }
          } else if (ic.phase === 'shatter') {
            if (ic.pieces) {
              for (const piece of ic.pieces) {
                piece.x += piece.vx * dt;
                piece.y += piece.vy * dt;
                piece.vy += 210 * dt;
                piece.rot += piece.vrot * dt;
              }
            }
            if (ic.timer >= ic.shatterDuration) {
              icicles.splice(i, 1);
            }
          }
        }
      },

      getStatusLabel(context) {
        return findPlayerZone(context) ? 'Varveklių zona' : null;
      },

      renderUnderPlayer(ctx, context) {
        const zones = context.config.ICICLE_ZONES || [];
        const t = context.game.elapsedVisualTime;

        // Subtilus pavojingų varveklių zonų pažymėjimas ant žemės
        for (const zone of zones) {
          ctx.save();
          ctx.fillStyle = 'rgba(125, 206, 245, 0.05)';
          ctx.fillRect(zone.x, zone.y, zone.w, zone.h);

          ctx.setLineDash([8, 8]);
          ctx.strokeStyle = 'rgba(155, 224, 255, 0.22)';
          ctx.lineWidth = 1.4;
          ctx.strokeRect(zone.x, zone.y, zone.w, zone.h);
          ctx.setLineDash([]);
          ctx.restore();
        }

        // Įspėjamieji šešėliai, taikiniai ir sudužimo pėdsakai ant žemės
        for (const ic of icicles) {
          ctx.save();
          ctx.translate(ic.x, ic.y);

          if (ic.phase === 'warning') {
            const p = Math.min(1, ic.timer / ic.warningDuration);
            const pulse = 0.5 + 0.5 * Math.sin(t * 16 + ic.x);

            // Augantis tamsus varveklio šešėlis
            ctx.fillStyle = `rgba(5, 14, 24, ${0.18 + p * 0.36})`;
            ctx.beginPath();
            ctx.ellipse(0, 3, ic.hitRadius * (0.35 + p * 0.65), ic.hitRadius * (0.22 + p * 0.4), 0, 0, Math.PI * 2);
            ctx.fill();

            // Išorinis įspėjamasis taikinio žiedas
            ctx.strokeStyle = `rgba(255, 122, 122, ${0.45 + p * 0.45})`;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(0, 0, ic.hitRadius, 0, Math.PI * 2);
            ctx.stroke();

            // Siaurėjantis vidinis žiedas, rodantis tikslų kritimo momentą
            const innerR = Math.max(3, ic.hitRadius * (1 - p * 0.85));
            ctx.strokeStyle = `rgba(185, 236, 255, ${0.55 + pulse * 0.35})`;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.arc(0, 0, innerR, 0, Math.PI * 2);
            ctx.stroke();

            // Mažas įspėjimo ženklas centre
            ctx.fillStyle = `rgba(255, 215, 190, ${0.55 + p * 0.4})`;
            ctx.font = '800 11px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('!', 0, 0);
          } else if (ic.phase === 'falling') {
            // Ryškus šešėlis kritimo metu
            ctx.fillStyle = 'rgba(4, 10, 18, 0.56)';
            ctx.beginPath();
            ctx.ellipse(0, 3, ic.hitRadius * 0.95, ic.hitRadius * 0.58, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = 'rgba(255, 110, 110, 0.9)';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.arc(0, 0, ic.hitRadius, 0, Math.PI * 2);
            ctx.stroke();
          } else if (ic.phase === 'shatter') {
            const p = Math.min(1, ic.timer / ic.shatterDuration);
            const alpha = 1 - p;

            // Ledo smūgio ratilas ant žemės
            ctx.strokeStyle = `rgba(182, 235, 255, ${alpha * 0.7})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, 0, ic.hitRadius * (0.55 + p * 0.75), 0, Math.PI * 2);
            ctx.stroke();
          }

          ctx.restore();
        }
      },

      renderOverPlayer(ctx) {
        for (const ic of icicles) {
          if (ic.phase === 'falling') {
            const p = Math.min(1, ic.timer / ic.fallDuration);
            // Pagreitėjęs kritimas iš viršaus
            const dropHeight = 230 * (1 - p * p);
            const tipY = ic.y - dropHeight;

            ctx.save();
            // Šviesus kritimo šleifas
            const streak = ctx.createLinearGradient(ic.x, tipY - 76, ic.x, tipY);
            streak.addColorStop(0, 'rgba(185, 236, 255, 0)');
            streak.addColorStop(1, 'rgba(185, 236, 255, 0.55)');
            ctx.strokeStyle = streak;
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.moveTo(ic.x, tipY - 76);
            ctx.lineTo(ic.x, tipY);
            ctx.stroke();

            // Pats aštrus kristalinis varveklis
            const grad = ctx.createLinearGradient(ic.x - 9, tipY - 40, ic.x + 9, tipY);
            grad.addColorStop(0, '#f2fbff');
            grad.addColorStop(0.55, '#8ed9fa');
            grad.addColorStop(1, '#3d8cb8');

            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.moveTo(ic.x, tipY); // aštrus smaigalys apačioje
            ctx.lineTo(ic.x - 9, tipY - 34);
            ctx.lineTo(ic.x - 3, tipY - 42);
            ctx.lineTo(ic.x + 4, tipY - 44);
            ctx.lineTo(ic.x + 9, tipY - 34);
            ctx.closePath();
            ctx.fill();

            ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
            ctx.lineWidth = 1.4;
            ctx.stroke();
            ctx.restore();
          } else if (ic.phase === 'shatter' && ic.pieces) {
            const p = Math.min(1, ic.timer / ic.shatterDuration);
            const alpha = Math.max(0, 1 - p);

            ctx.save();
            for (const piece of ic.pieces) {
              ctx.save();
              ctx.translate(piece.x, piece.y);
              ctx.rotate(piece.rot);
              ctx.fillStyle = `rgba(205, 243, 255, ${alpha * 0.92})`;
              ctx.beginPath();
              ctx.moveTo(0, -piece.size);
              ctx.lineTo(piece.size * 0.7, piece.size * 0.65);
              ctx.lineTo(-piece.size * 0.65, piece.size * 0.45);
              ctx.closePath();
              ctx.fill();
              ctx.restore();
            }
            ctx.restore();
          }
        }
      },
    };
  }

  /**
   * 3 trukdis (gr. 4 d.) – Anglių lietus.
   * Grinčas periodiškai mėto anglis su įspėjamuoju taikiniu. Angliai sudužus šalia
   * veikėjo, pakyla juodi dūmai ir kelioms sekundėms švelniai aptemdo matomumą.
   */
  function createCoalRainSabotage() {
    let coals = [];
    let salvoTimer = 1.6;
    let blindTimer = 0;
    let blindDuration = 3.0;
    let blindCooldownTimer = 0;

    function randRange(min, max) {
      return min + Math.random() * (max - min);
    }

    function isNearCheckpoint(x, y, checkpoints, safeRadius) {
      for (const cp of checkpoints) {
        if (Math.hypot(x - cp.x, y - cp.y) < safeRadius) {
          return true;
        }
      }
      return false;
    }

    function pickCoalTarget(context) {
      const config = context.config;
      const player = context.player;
      const obstacles = config.OBSTACLES || [];
      const checkpoints = config.CHECKPOINTS || [];
      const settings = config.COAL_RAIN_SETTINGS || {};
      const safeRadius = settings.safeCheckpointRadius || 85;
      const worldW = config.WORLD_WIDTH || 3300;
      const worldH = config.WORLD_HEIGHT || 2200;
      const nearChance = typeof settings.nearPlayerChance === 'number' ? settings.nearPlayerChance : 0.25;
      const minDist = settings.nearPlayerMinDist || 42;
      const maxDist = settings.nearPlayerMaxDist || 125;

      const aimNearPlayer = Math.random() < nearChance;
      const zoneBounds = context.currentZone && context.currentZone.bounds;

      for (let attempt = 0; attempt < 12; attempt++) {
        let tx;
        let ty;

        if (aimNearPlayer) {
          // ~25% atvejų – netoli veikėjo, bet su saugiu minimaliu atstumu
          const angle = randRange(0, Math.PI * 2);
          const dist = randRange(minDist, maxDist);
          tx = Math.max(60, Math.min(worldW - 60, player.x + Math.cos(angle) * dist));
          ty = Math.max(60, Math.min(worldH - 60, player.y + Math.sin(angle) * dist));
        } else if (zoneBounds && Math.random() < 0.75) {
          // ~75% atvejų – atsitiktinai dabartinėje zonoje arba aplinkiniame žemėlapyje
          const pad = 45;
          tx = randRange(zoneBounds.x + pad, zoneBounds.x + zoneBounds.w - pad);
          ty = randRange(zoneBounds.y + pad, zoneBounds.y + zoneBounds.h - pad);
        } else {
          // Atsitiktinai matomoje kameros srityje / žemėlapyje
          const cam = context.camera || { x: 0, y: 0, w: 960, h: 540 };
          tx = Math.max(60, Math.min(worldW - 60, randRange(cam.x + 50, cam.x + (cam.w || 960) - 50)));
          ty = Math.max(60, Math.min(worldH - 60, randRange(cam.y + 50, cam.y + (cam.h || 540) - 50)));
        }

        if (
          !isNearCheckpoint(tx, ty, checkpoints, safeRadius) &&
          isPointClearOfObstacles(tx, ty, obstacles, 14)
        ) {
          return { x: tx, y: ty };
        }
      }
      return null;
    }

    function createCoalBurst(x, y) {
      const shards = [];
      for (let i = 0; i < 9; i++) {
        const angle = (Math.PI * 2 * i) / 9 + randRange(-0.25, 0.25);
        const speed = randRange(38, 118);
        shards.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - randRange(22, 60),
          size: randRange(3, 5.8),
          rot: randRange(0, Math.PI * 2),
          vrot: randRange(-8, 8),
          isEmber: i % 4 === 0,
        });
      }

      const puffs = [];
      for (let i = 0; i < 7; i++) {
        const angle = (Math.PI * 2 * i) / 7 + randRange(-0.3, 0.3);
        const dist = randRange(4, 24);
        puffs.push({
          x: x + Math.cos(angle) * dist,
          y: y + Math.sin(angle) * dist * 0.7,
          vx: Math.cos(angle) * randRange(12, 34),
          vy: -randRange(18, 42),
          r: randRange(14, 24),
          grow: randRange(24, 42),
          shade: Math.round(randRange(14, 34)),
        });
      }

      return { shards, puffs };
    }

    return {
      id: 'grinch-03-coal-rain',
      day: 4,
      name: 'Anglių lietus',
      shortDescription: 'Grinčas mėto anglis – sudužusios jos kelia juodus dūmus, trumpam aptemdančius matomumą.',
      enabled: true,

      init() {
        coals = [];
        salvoTimer = 1.6;
        blindTimer = 0;
        blindCooldownTimer = 0;
      },

      reset() {
        coals = [];
        salvoTimer = 1.8;
        blindTimer = 0;
        blindCooldownTimer = 0;
      },

      update(dt, context) {
        const settings = context.config.COAL_RAIN_SETTINGS || {
          warningDuration: 1.05,
          flightDuration: 0.34,
          smokeCloudDuration: 1.35,
          blastRadius: 48,
          blindDuration: 4.8,
          blindFadeIn: 0.32,
          blindFadeOut: 1.2,
          blindCooldown: 1.8,
          salvoIntervalMin: 3.4,
          salvoIntervalMax: 5.0,
          salvoCountMin: 3,
          salvoCountMax: 4,
          safeCheckpointRadius: 85,
        };
        const player = context.player;
        const checkpoints = context.config.CHECKPOINTS || [];

        if (blindTimer > 0) {
          blindTimer = Math.max(0, blindTimer - dt);
        }
        if (blindCooldownTimer > 0) {
          blindCooldownTimer = Math.max(0, blindCooldownTimer - dt);
        }

        const finale =
          context.game && context.game.sabotageManager
            ? context.game.sabotageManager.getCaveFinaleState()
            : { active: false, surging: false, calmed: false };
        const inCave = player.x >= 3800 && player.y <= 2000;
        if (finale.calmed && inCave) {
          coals.length = 0;
          blindTimer = 0;
          return;
        }

        // Kontroliniuose taškuose naujų anglių salvės nemetame
        const onSafeCheckpoint = isNearCheckpoint(
          player.x,
          player.y,
          checkpoints,
          settings.safeCheckpointRadius
        );

        if (!onSafeCheckpoint) {
          const rateMult = inCave && finale.active && finale.surging ? 1.45 : 1.0;
          salvoTimer -= dt * rateMult;
          if (salvoTimer <= 0) {
            const count = Math.round(randRange(settings.salvoCountMin, settings.salvoCountMax));
            for (let i = 0; i < count; i++) {
              const target = pickCoalTarget(context);
              if (!target) continue;
              coals.push({
                x: target.x,
                y: target.y,
                startOffsetX: randRange(90, 155) * (Math.random() < 0.5 ? 1 : -1),
                startOffsetY: -randRange(210, 265),
                phase: 'warning', // 'warning' -> 'falling' -> 'burst'
                timer: -i * 0.16, // nedidelis išskaidymas salvėje
                warningDuration: settings.warningDuration,
                flightDuration: settings.flightDuration,
                smokeCloudDuration: settings.smokeCloudDuration,
                blastRadius: settings.blastRadius,
                spin: randRange(0, Math.PI * 2),
                burst: null,
              });
            }
            salvoTimer = randRange(settings.salvoIntervalMin, settings.salvoIntervalMax);
          }
        }

        // Atnaujiname skriejančias anglis, šukes ir dūmų kamuolius
        for (let i = coals.length - 1; i >= 0; i--) {
          const c = coals[i];
          c.timer += dt;
          if (c.timer < 0) continue;

          if (c.phase === 'warning') {
            if (c.timer >= c.warningDuration) {
              c.phase = 'falling';
              c.timer = 0;

              const whooshDist = Math.hypot(player.x - c.x, player.y - c.y);
              if (
                whooshDist <= 560 &&
                context.game &&
                context.game.audio &&
                typeof context.game.audio.playCoalWhoosh === 'function'
              ) {
                context.game.audio.playCoalWhoosh(1 - whooshDist / 640);
              }
            }
          } else if (c.phase === 'falling') {
            c.spin += dt * 11;
            if (c.timer >= c.flightDuration) {
              c.phase = 'burst';
              c.timer = 0;
              c.burst = createCoalBurst(c.x, c.y);

              // Jei anglis pataiko į veikėją arba sudūžta visai šalia jo – aptemsta matomumas
              const dist = Math.hypot(player.x - c.x, player.y - c.y);
              if (
                dist <= 620 &&
                context.game &&
                context.game.audio &&
                typeof context.game.audio.playCoalImpact === 'function'
              ) {
                context.game.audio.playCoalImpact(1 - dist / 700);
              }

              if (
                dist <= c.blastRadius + player.radius * 0.5 &&
                blindTimer <= 0 &&
                blindCooldownTimer <= 0
              ) {
                blindDuration = settings.blindDuration;
                blindTimer = settings.blindDuration;
                blindCooldownTimer = settings.blindDuration + settings.blindCooldown;
                context.showToast('Anglių dūmai! Matomumas kelioms sekundėms apribotas.', 'warning');
              }
            }
          } else if (c.phase === 'burst') {
            if (c.burst) {
              for (const s of c.burst.shards) {
                s.x += s.vx * dt;
                s.y += s.vy * dt;
                s.vy += 200 * dt;
                s.rot += s.vrot * dt;
              }
              for (const p of c.burst.puffs) {
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.r += p.grow * dt;
              }
            }
            if (c.timer >= c.smokeCloudDuration) {
              coals.splice(i, 1);
            }
          }
        }
      },

      getStatusLabel() {
        return blindTimer > 0 ? 'Anglių dūmai (matomumas apribotas)' : null;
      },

      renderUnderPlayer(ctx, context) {
        const t = context.game.elapsedVisualTime;

        for (const c of coals) {
          if (c.timer < 0) continue;

          ctx.save();
          ctx.translate(c.x, c.y);

          if (c.phase === 'warning') {
            const p = Math.min(1, c.timer / c.warningDuration);
            const pulse = 0.5 + 0.5 * Math.sin(t * 14 + c.x);

            // Augantis suodžių šešėlis
            ctx.fillStyle = `rgba(12, 10, 12, ${0.18 + p * 0.34})`;
            ctx.beginPath();
            ctx.ellipse(0, 3, c.blastRadius * (0.35 + p * 0.52), c.blastRadius * (0.22 + p * 0.32), 0, 0, Math.PI * 2);
            ctx.fill();

            // Išorinis oranžinis-anglies įspėjamasis žiedas
            ctx.setLineDash([7, 6]);
            ctx.strokeStyle = `rgba(255, 146, 72, ${0.48 + p * 0.42})`;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(0, 0, c.blastRadius * 0.85, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);

            // Siaurėjantis vidinis taikinys
            const innerR = Math.max(4, c.blastRadius * 0.85 * (1 - p * 0.86));
            ctx.strokeStyle = `rgba(255, 198, 122, ${0.45 + pulse * 0.4})`;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(0, 0, innerR, 0, Math.PI * 2);
            ctx.stroke();

            // Žėruojantis centras
            ctx.fillStyle = `rgba(255, 130, 62, ${0.6 + p * 0.35})`;
            ctx.beginPath();
            ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
            ctx.fill();
          } else if (c.phase === 'falling') {
            ctx.fillStyle = 'rgba(10, 8, 10, 0.54)';
            ctx.beginPath();
            ctx.ellipse(0, 3, c.blastRadius * 0.72, c.blastRadius * 0.44, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = 'rgba(255, 132, 64, 0.85)';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(0, 0, c.blastRadius * 0.85, 0, Math.PI * 2);
            ctx.stroke();
          } else if (c.phase === 'burst') {
            const p = Math.min(1, c.timer / c.smokeCloudDuration);
            const alpha = Math.max(0, 1 - p);

            // Suodžių dėmė sniege po smūgio
            ctx.fillStyle = `rgba(14, 15, 18, ${alpha * 0.45})`;
            ctx.beginPath();
            ctx.ellipse(0, 2, c.blastRadius * 0.65, c.blastRadius * 0.42, 0, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.restore();
        }
      },

      renderOverPlayer(ctx) {
        for (const c of coals) {
          if (c.timer < 0) continue;

          if (c.phase === 'falling') {
            const p = Math.min(1, c.timer / c.flightDuration);
            // Skriejimo lankas į taikinį
            const curX = c.x + c.startOffsetX * (1 - p);
            const curY = c.y + c.startOffsetY * (1 - p) - Math.sin(p * Math.PI) * 34;

            ctx.save();
            // Dūmų ir žarijų šleifas už skriejančios anglies
            const trailX = curX + c.startOffsetX * 0.22;
            const trailY = curY + c.startOffsetY * 0.22;
            const trail = ctx.createLinearGradient(trailX, trailY, curX, curY);
            trail.addColorStop(0, 'rgba(30, 28, 30, 0)');
            trail.addColorStop(0.65, 'rgba(42, 36, 36, 0.55)');
            trail.addColorStop(1, 'rgba(255, 138, 66, 0.72)');
            ctx.strokeStyle = trail;
            ctx.lineWidth = 7;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(trailX, trailY);
            ctx.lineTo(curX, curY);
            ctx.stroke();

            // Netaisyklingas anglies gabalas
            ctx.translate(curX, curY);
            ctx.rotate(c.spin);
            ctx.fillStyle = '#1d1e22';
            ctx.beginPath();
            ctx.moveTo(-10, -4);
            ctx.lineTo(-4, -11);
            ctx.lineTo(8, -8);
            ctx.lineTo(11, 3);
            ctx.lineTo(3, 10);
            ctx.lineTo(-8, 7);
            ctx.closePath();
            ctx.fill();

            ctx.strokeStyle = '#ff8a42';
            ctx.lineWidth = 1.6;
            ctx.stroke();

            // Smulkus žarijos taškelis
            ctx.fillStyle = '#ffbc6b';
            ctx.beginPath();
            ctx.arc(2, -2, 2.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          } else if (c.phase === 'burst' && c.burst) {
            const p = Math.min(1, c.timer / c.smokeCloudDuration);
            const smokeAlpha = Math.max(0, 1 - p * p);
            const shardAlpha = Math.max(0, 1 - p * 1.35);

            // Juodų dūmų kamuoliai
            ctx.save();
            for (const puff of c.burst.puffs) {
              const grad = ctx.createRadialGradient(puff.x, puff.y, 2, puff.x, puff.y, puff.r);
              grad.addColorStop(0, `rgba(${puff.shade}, ${puff.shade}, ${puff.shade + 4}, ${smokeAlpha * 0.76})`);
              grad.addColorStop(0.65, `rgba(${puff.shade}, ${puff.shade}, ${puff.shade + 4}, ${smokeAlpha * 0.42})`);
              grad.addColorStop(1, 'rgba(10, 10, 12, 0)');
              ctx.fillStyle = grad;
              ctx.beginPath();
              ctx.arc(puff.x, puff.y, puff.r, 0, Math.PI * 2);
              ctx.fill();
            }

            // Anglių šukės ir žarijos
            if (shardAlpha > 0) {
              for (const s of c.burst.shards) {
                ctx.save();
                ctx.translate(s.x, s.y);
                ctx.rotate(s.rot);
                ctx.fillStyle = s.isEmber
                  ? `rgba(255, 148, 70, ${shardAlpha})`
                  : `rgba(28, 30, 34, ${shardAlpha * 0.95})`;
                ctx.fillRect(-s.size * 0.5, -s.size * 0.4, s.size, s.size * 0.8);
                ctx.restore();
              }
            }
            ctx.restore();
          }
        }
      },

      renderScreenOverlay(ctx, context) {
        if (blindTimer <= 0) return;

        const settings = context.config.COAL_RAIN_SETTINGS || {};
        const fadeInTime = settings.blindFadeIn || 0.28;
        const fadeOutTime = settings.blindFadeOut || 0.9;
        const elapsed = blindDuration - blindTimer;

        const inFactor = Math.min(1, Math.max(0, elapsed / fadeInTime));
        const outFactor = Math.min(1, Math.max(0, blindTimer / fadeOutTime));
        const raw = Math.min(inFactor, outFactor);
        // Smoothstep švelniam atsiradimui ir išsisklaidymui be mirksėjimo
        const intensity = raw * raw * (3 - 2 * raw);

        const w = ctx.canvas.width;
        const h = ctx.canvas.height;
        const px = context.player.x - context.camera.x;
        const py = context.player.y - context.camera.y;
        const t = context.game.elapsedVisualTime;

        ctx.save();

        // Pagrindinė tirštų juodų dūmų uždanga su mažu žibinto prošvaisčiu aplink elfą
        const veil = ctx.createRadialGradient(px, py, 46, px, py, Math.max(w, h) * 0.42);
        veil.addColorStop(0, `rgba(12, 13, 17, ${0.34 * intensity})`);
        veil.addColorStop(0.28, `rgba(10, 11, 15, ${0.84 * intensity})`);
        veil.addColorStop(0.62, `rgba(7, 8, 11, ${0.94 * intensity})`);
        veil.addColorStop(1, `rgba(5, 6, 9, ${0.97 * intensity})`);
        ctx.fillStyle = veil;
        ctx.fillRect(0, 0, w, h);

        // Lėtai plaukiantys juodų dūmų sūkuriai per ekraną
        for (let i = 0; i < 7; i++) {
          const cx = ((i * 211 + t * (16 + i * 3)) % (w + 260)) - 130;
          const cy = ((i * 137 + Math.sin(t * 0.9 + i) * 38) % h + h) % h;
          const r = 135 + (i % 3) * 45;
          const puff = ctx.createRadialGradient(cx, cy, 10, cx, cy, r);
          puff.addColorStop(0, `rgba(24, 26, 32, ${0.42 * intensity})`);
          puff.addColorStop(1, 'rgba(10, 11, 14, 0)');
          ctx.fillStyle = puff;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      },
    };
  }

  /**
   * 4 trukdis (gr. 5 d.) – Apversti ženklai.
   * Ant kelių ir sankryžų stovi Grinčo apversti kelio ženklai. Palietus ženklą,
   * 5 s apverčiamos visos judėjimo kryptys (kairė ↔ dešinė, aukštyn ↔ žemyn).
   */
  function createInvertedSignsSabotage() {
    let invertTimer = 0;
    let invertDuration = 5.0;
    let globalCooldownTimer = 0;
    let wasInverted = false;
    let signCooldowns = new Map();

    return {
      id: 'grinch-04-inverted-signs',
      day: 5,
      name: 'Apversti ženklai',
      shortDescription: 'Palietus Grinčo apverstą kelio ženklą, 5 s susikeičia visos judėjimo kryptys.',
      enabled: true,

      init() {
        invertTimer = 0;
        globalCooldownTimer = 0;
        wasInverted = false;
        signCooldowns = new Map();
      },

      reset() {
        invertTimer = 0;
        globalCooldownTimer = 0;
        wasInverted = false;
        signCooldowns = new Map();
      },

      update(dt, context) {
        const settings = context.config.INVERTED_SIGN_SETTINGS || {
          triggerRadius: 28,
          invertDuration: 5.0,
          signCooldown: 7.5,
          postEffectGrace: 1.5,
        };
        const signs = context.config.INVERTED_SIGNS || [];
        const player = context.player;

        if (invertTimer > 0) {
          invertTimer = Math.max(0, invertTimer - dt);
        }
        if (globalCooldownTimer > 0) {
          globalCooldownTimer = Math.max(0, globalCooldownTimer - dt);
        }

        // Mažiname atskirų ženklų cooldown laikmačius
        for (const [id, cd] of signCooldowns.entries()) {
          if (cd - dt <= 0) {
            signCooldowns.delete(id);
          } else {
            signCooldowns.set(id, cd - dt);
          }
        }

        // Pranešimas pasibaigus apvertimui
        if (wasInverted && invertTimer === 0) {
          wasInverted = false;
          context.showToast('Valdymo kryptys vėl įprastos.', 'default');
        }

        // Tikriname, ar veikėjas palietė aktyvų apverstą ženklą
        if (invertTimer <= 0 && globalCooldownTimer <= 0) {
          const hitDist = settings.triggerRadius + player.radius * 0.6;
          for (const sign of signs) {
            if (signCooldowns.has(sign.id)) continue;
            if (Math.hypot(player.x - sign.x, player.y - sign.y) <= hitDist) {
              invertDuration = settings.invertDuration;
              invertTimer = settings.invertDuration;
              globalCooldownTimer = settings.invertDuration + settings.postEffectGrace;
              wasInverted = true;
              signCooldowns.set(sign.id, settings.signCooldown);
              context.showToast(
                `Apversti ženklai! ${Math.round(settings.invertDuration)} s susikeitė judėjimo kryptys (⇄).`,
                'warning'
              );
              break;
            }
          }
        }
      },

      transformInput(dx, dy) {
        if (invertTimer > 0) {
          return { dx: -dx, dy: -dy };
        }
        return { dx, dy };
      },

      getStatusLabel() {
        return invertTimer > 0 ? `Apversti ženklai (${invertTimer.toFixed(1)} s)` : null;
      },

      renderUnderPlayer(ctx, context) {
        const signs = context.config.INVERTED_SIGNS || [];
        const settings = context.config.INVERTED_SIGN_SETTINGS || { triggerRadius: 72 };
        const auraR = settings.triggerRadius || 72;
        const t = context.game.elapsedVisualTime;

        for (const sign of signs) {
          const onCooldown = signCooldowns.has(sign.id);
          const pulse = 0.5 + 0.5 * Math.sin(t * 3.4 + sign.x * 0.02);

          ctx.save();
          ctx.translate(sign.x, sign.y);

          // Grinčo klastos perimetras ant kelio (tiksliai atitinka suveikimo spindulį)
          if (!onCooldown) {
            const auraFill = ctx.createRadialGradient(0, 2, 10, 0, 2, auraR);
            auraFill.addColorStop(0, `rgba(126, 224, 120, ${(0.16 + pulse * 0.08).toFixed(3)})`);
            auraFill.addColorStop(0.75, `rgba(126, 224, 120, ${(0.07 + pulse * 0.04).toFixed(3)})`);
            auraFill.addColorStop(1, 'rgba(126, 224, 120, 0)');
            ctx.fillStyle = auraFill;
            ctx.beginPath();
            ctx.arc(0, 2, auraR, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.setLineDash([7, 6]);
          ctx.lineDashOffset = t * 12;
          ctx.strokeStyle = onCooldown
            ? 'rgba(160, 180, 198, 0.22)'
            : `rgba(142, 232, 134, ${0.38 + pulse * 0.28})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 2, auraR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          // Šešėlis ant sniego
          ctx.fillStyle = 'rgba(4, 10, 18, 0.42)';
          ctx.beginPath();
          ctx.ellipse(4, 11, 16, 7, 0, 0, Math.PI * 2);
          ctx.fill();

          // Pakreiptas medinis stulpas ir apverstos rodyklių lentelės
          ctx.save();
          ctx.rotate(onCooldown ? 0.14 : 0.22 + Math.sin(t * 2.2 + sign.y) * 0.04);
          if (onCooldown) ctx.globalAlpha = 0.58;

          // Medinis stulpas
          ctx.fillStyle = '#5c3d24';
          ctx.fillRect(-3.5, -24, 7, 34);
          ctx.strokeStyle = '#332012';
          ctx.lineWidth = 1.4;
          ctx.strokeRect(-3.5, -24, 7, 34);

          // Viršutinė apversta rodyklės lentelė (į kairę)
          ctx.save();
          ctx.translate(0, -17);
          ctx.rotate(-0.18);
          ctx.fillStyle = '#d9a441';
          ctx.beginPath();
          ctx.moveTo(-21, 0);
          ctx.lineTo(-13, -7);
          ctx.lineTo(15, -7);
          ctx.lineTo(15, 7);
          ctx.lineTo(-13, 7);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#4a3114';
          ctx.lineWidth = 1.4;
          ctx.stroke();

          ctx.fillStyle = '#24170a';
          ctx.font = '800 9px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('⇄', 0, 0.5);
          ctx.restore();

          // Apatinė pakrypusi rodyklės lentelė (į dešinę)
          ctx.save();
          ctx.translate(0, -4);
          ctx.rotate(0.22);
          ctx.fillStyle = '#6ec274';
          ctx.beginPath();
          ctx.moveTo(20, 0);
          ctx.lineTo(12, -6);
          ctx.lineTo(-14, -6);
          ctx.lineTo(-14, 6);
          ctx.lineTo(12, 6);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#244728';
          ctx.lineWidth = 1.4;
          ctx.stroke();

          ctx.fillStyle = '#102412';
          ctx.font = '800 8.5px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('?!', 0, 0.5);
          ctx.restore();

          ctx.restore();

          ctx.restore();
        }
      },

      getOverheadBadge() {
        if (invertTimer <= 0) return null;
        return {
          icon: '⇄',
          color: '#8ee886',
          trackColor: 'rgba(142, 232, 134, 0.2)',
          bgColor: 'rgba(16, 30, 24, 0.88)',
          textColor: '#e7ffdf',
          ratio: invertTimer / (invertDuration || 5.0),
        };
      },
    };
  }

  /**
   * 5 trukdis (gr. 6 d.) – Užrakinti vartai ir 3 rakto dalys.
   * Grinčo olos įėjimai užrakinti fiziniais vartais. Surinkus visas 3 žemėlapyje
   * paslėptas švytinčias rakto dalis (3/3), vartai atsidaro ir praleidžia veikėją.
   */
  function createLockedGateSabotage() {
    let collectedIds = new Set();
    let unlocked = false;
    let promptCooldown = 0;

    function getTotalKeys(config) {
      return (config && config.KEY_PIECES ? config.KEY_PIECES.length : 3) || 3;
    }

    function isNearRect(rect, x, y, margin) {
      return (
        x >= rect.x - margin &&
        x <= rect.x + rect.w + margin &&
        y >= rect.y - margin &&
        y <= rect.y + rect.h + margin
      );
    }

    return {
      id: 'grinch-05-locked-gate',
      day: 6,
      name: 'Užrakinti vartai ir 3 rakto dalys',
      shortDescription: 'Grinčo olos vartai užrakinti – atrakinimui reikia surinkti visas 3 paslėptas rakto dalis.',
      enabled: true,

      init() {
        collectedIds = new Set();
        unlocked = false;
        promptCooldown = 0;
      },

      reset(context, reason) {
        promptCooldown = 0;
        // Checkpoint grąžinimas išsaugo jau surinktas rakto dalis (kaip ir šukes),
        // o pilnas restart jas vėl atstato į 0/3.
        if (reason !== 'checkpoint') {
          collectedIds = new Set();
          unlocked = false;
        }
      },

      getKeyProgress() {
        return {
          collected: collectedIds.size,
          total: 3,
          unlocked,
        };
      },

      getExtraObstacles(context) {
        if (unlocked) return [];
        const gates = (context && context.config && context.config.LOCKED_GATES) || [];
        return gates;
      },

      update(dt, context) {
        const settings = context.config.LOCKED_GATE_SETTINGS || {
          collectRadius: 30,
          gatePromptMargin: 28,
          promptCooldown: 2.5,
        };
        const keys = context.config.KEY_PIECES || [];
        const gates = context.config.LOCKED_GATES || [];
        const player = context.player;
        const total = getTotalKeys(context.config);

        if (promptCooldown > 0) {
          promptCooldown = Math.max(0, promptCooldown - dt);
        }

        // 1. Tikriname, ar veikėjas paėmė kurią nors rakto dalį
        for (const k of keys) {
          if (collectedIds.has(k.id)) continue;
          if (Math.hypot(player.x - k.x, player.y - k.y) <= settings.collectRadius + player.radius * 0.5) {
            collectedIds.add(k.id);
            const count = collectedIds.size;
            const pts = (context.config.SCORE_REWARDS && context.config.SCORE_REWARDS.keyPiece) || 30;
            if (typeof context.addScore === 'function') {
              context.addScore(pts);
            }

            if (context.game && context.game.audio && typeof context.game.audio.playCheckpoint === 'function') {
              context.game.audio.playCheckpoint();
            }

            if (count >= total) {
              unlocked = true;
              context.showToast(
                `Surinktos visos ${total}/${total} rakto dalys (+${pts} tšk.)! Grinčo olos vartai atrakinti!`,
                'gold'
              );
            } else {
              const missing = total - count;
              context.showToast(
                `Rasta rakto dalis (${count}/${total}, +${pts} tšk.)! Liko surasti dar ${missing}.`,
                'gold'
              );
            }
          }
        }

        // 2. Jei vartai dar užrakinti ir veikėjas priartėja – parodome, kiek dalių trūksta
        if (!unlocked && promptCooldown <= 0) {
          for (const gate of gates) {
            if (isNearRect(gate, player.x, player.y, settings.gatePromptMargin + player.radius)) {
              const count = collectedIds.size;
              const missing = Math.max(1, total - count);
              const noun = missing === 1 ? 'dalies' : 'dalių';
              context.showToast(
                `Vartai užrakinti! Trūksta dar ${missing} rakto ${noun} (${count}/${total}).`,
                'warning'
              );
              promptCooldown = settings.promptCooldown;
              break;
            }
          }
        }
      },

      renderUnderPlayer(ctx, context) {
        const t = context.game.elapsedVisualTime;
        const keys = context.config.KEY_PIECES || [];
        const gates = context.config.LOCKED_GATES || [];
        const total = getTotalKeys(context.config);
        const count = collectedIds.size;

        // 1. Švytinčios paslėptos rakto dalys
        for (const k of keys) {
          if (collectedIds.has(k.id)) continue;

          const bob = Math.sin(t * 3.1 + k.x * 0.02) * 3.2;
          const pulse = 0.5 + 0.5 * Math.sin(t * 3.8 + k.y * 0.02);

          ctx.save();
          ctx.translate(k.x, k.y);

          // Šilta auksinė šviesos aura
          const aura = ctx.createRadialGradient(0, bob, 3, 0, bob, 34);
          aura.addColorStop(0, `rgba(255, 224, 118, ${0.55 + pulse * 0.25})`);
          aura.addColorStop(0.55, 'rgba(246, 194, 72, 0.22)');
          aura.addColorStop(1, 'rgba(246, 194, 72, 0)');
          ctx.fillStyle = aura;
          ctx.beginPath();
          ctx.arc(0, bob, 34, 0, Math.PI * 2);
          ctx.fill();

          // Pulsuojantis šviesos žiedas
          ctx.strokeStyle = `rgba(255, 224, 128, ${0.42 + pulse * 0.38})`;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(0, bob, 16 + pulse * 4, 0, Math.PI * 2);
          ctx.stroke();

          // Šešėlis ant sniego
          ctx.fillStyle = 'rgba(4, 10, 18, 0.36)';
          ctx.beginPath();
          ctx.ellipse(0, 12, 11, 4.5, 0, 0, Math.PI * 2);
          ctx.fill();

          // Auksinė rakto dalis (žiedas + danteliai)
          ctx.save();
          ctx.translate(0, bob);
          ctx.rotate(-0.45 + Math.sin(t * 2 + k.x) * 0.08);

          ctx.strokeStyle = '#ffdf78';
          ctx.fillStyle = '#d99a26';
          ctx.lineWidth = 2.6;

          // Rakto galvutė (žiedas)
          ctx.beginPath();
          ctx.arc(-7, 0, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#182b3f';
          ctx.beginPath();
          ctx.arc(-7, 0, 2.2, 0, Math.PI * 2);
          ctx.fill();

          // Kotelis ir danteliai
          ctx.fillStyle = '#ffdf78';
          ctx.fillRect(-1.5, -2, 14, 4);
          ctx.fillRect(6, 2, 2.8, 4.5);
          ctx.fillRect(10.2, 2, 2.8, 3.2);
          ctx.restore();

          ctx.restore();
        }

        // 2. Užrakinti / atrakinti Grinčo olos vartai
        for (const gate of gates) {
          const isVertical = gate.orientation === 'vertical';
          const cx = gate.x + gate.w / 2;
          const cy = gate.y + gate.h / 2;

          ctx.save();

          if (!unlocked) {
            // Šešėlis po užrakintais vartais
            ctx.fillStyle = 'rgba(4, 10, 18, 0.5)';
            ctx.fillRect(gate.x + 4, gate.y + 5, gate.w, gate.h);

            // Tamsaus metalo ir šerkšno vartų rėmas
            ctx.fillStyle = '#24313f';
            ctx.fillRect(gate.x, gate.y, gate.w, gate.h);
            ctx.strokeStyle = '#8ecae6';
            ctx.lineWidth = 2;
            ctx.strokeRect(gate.x, gate.y, gate.w, gate.h);

            // Grotos
            ctx.strokeStyle = '#607a94';
            ctx.lineWidth = 3;
            if (isVertical) {
              for (let by = gate.y + 14; by < gate.y + gate.h - 10; by += 18) {
                ctx.beginPath();
                ctx.moveTo(gate.x + 4, by);
                ctx.lineTo(gate.x + gate.w - 4, by);
                ctx.stroke();
              }
              ctx.strokeStyle = '#c4e6f7';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.moveTo(cx, gate.y + 4);
              ctx.lineTo(cx, gate.y + gate.h - 4);
              ctx.stroke();
            } else {
              for (let bx = gate.x + 14; bx < gate.x + gate.w - 10; bx += 18) {
                ctx.beginPath();
                ctx.moveTo(bx, gate.y + 4);
                ctx.lineTo(bx, gate.y + gate.h - 4);
                ctx.stroke();
              }
              ctx.strokeStyle = '#c4e6f7';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.moveTo(gate.x + 4, cy);
              ctx.lineTo(gate.x + gate.w - 4, cy);
              ctx.stroke();
            }

            // Auksinės spynos emblema vartų centre
            ctx.fillStyle = '#182430';
            ctx.beginPath();
            ctx.arc(cx, cy, 14, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#f6c85f';
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.fillStyle = '#ffdf78';
            ctx.font = '800 12px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('🔒', cx, cy + 0.5);
          } else {
            // Atrakinti vartai – atviras praėjimas su šoninėmis kolonomis ir žaliu švytėjimu
            ctx.fillStyle = 'rgba(114, 224, 152, 0.14)';
            ctx.fillRect(gate.x, gate.y, gate.w, gate.h);

            ctx.fillStyle = '#2d4456';
            ctx.strokeStyle = '#8cf0ac';
            ctx.lineWidth = 1.8;
            if (isVertical) {
              ctx.fillRect(gate.x, gate.y, gate.w, 16);
              ctx.strokeRect(gate.x, gate.y, gate.w, 16);
              ctx.fillRect(gate.x, gate.y + gate.h - 16, gate.w, 16);
              ctx.strokeRect(gate.x, gate.y + gate.h - 16, gate.w, 16);
            } else {
              ctx.fillRect(gate.x, gate.y, 16, gate.h);
              ctx.strokeRect(gate.x, gate.y, 16, gate.h);
              ctx.fillRect(gate.x + gate.w - 16, gate.y, 16, gate.h);
              ctx.strokeRect(gate.x + gate.w - 16, gate.y, 16, gate.h);
            }
          }

          ctx.restore();
        }
      },
    };
  }

  /**
   * 6 trukdis (gr. 7 d.) – Žali pėdsakai ant ledo.
   * Užšalusio ežero lede saugu eiti tik žalių Grinčo pėdsakų taku (vedančiu prie
   * Šukės #2, II ir III rakto dalių bei perėjos link olos). Žengus ant trapaus ledo
   * danga įlūžta, atimama 1 snaigė, o įlūžusi vieta po kelių sekundžių vėl užšąla.
   */
  function createThinIceTracksSabotage() {
    let brokenHoles = [];
    let crackTimer = 0;
    let onThinIce = false;
    let onSafeTrack = false;
    let cachedFootprints = null;

    function distToSegment(px, py, x1, y1, x2, y2) {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const lenSq = dx * dx + dy * dy;
      if (lenSq < 0.0001) return Math.hypot(px - x1, py - y1);
      const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
      return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
    }

    function isOnSafeTracks(x, y, tracks, halfWidth) {
      for (const poly of tracks) {
        for (let i = 0; i < poly.length - 1; i++) {
          const [x1, y1] = poly[i];
          const [x2, y2] = poly[i + 1];
          if (distToSegment(x, y, x1, y1, x2, y2) <= halfWidth) {
            return true;
          }
        }
      }
      return false;
    }

    function findNearestPointOnTracks(px, py, tracks) {
      let best = null;
      let bestDistSq = Infinity;

      for (const poly of tracks) {
        for (let i = 0; i < poly.length - 1; i++) {
          const [x1, y1] = poly[i];
          const [x2, y2] = poly[i + 1];
          const dx = x2 - x1;
          const dy = y2 - y1;
          const lenSq = dx * dx + dy * dy;
          const t = lenSq < 0.0001 ? 0 : Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
          const cx = x1 + t * dx;
          const cy = y1 + t * dy;
          const dSq = (px - cx) * (px - cx) + (py - cy) * (py - cy);
          if (dSq < bestDistSq) {
            bestDistSq = dSq;
            best = { x: cx, y: cy };
          }
        }
      }

      return best;
    }

    function buildFootprints(tracks) {
      const steps = [];
      const spacing = 28;
      let side = 1;

      for (const poly of tracks) {
        let carry = 0;
        for (let i = 0; i < poly.length - 1; i++) {
          const [x1, y1] = poly[i];
          const [x2, y2] = poly[i + 1];
          const segLen = Math.hypot(x2 - x1, y2 - y1);
          if (segLen < 1) continue;
          const angle = Math.atan2(y2 - y1, x2 - x1);
          const nx = -Math.sin(angle);
          const ny = Math.cos(angle);

          let d = carry;
          while (d <= segLen) {
            const frac = d / segLen;
            const offset = side * 7;
            steps.push({
              x: x1 + (x2 - x1) * frac + nx * offset,
              y: y1 + (y2 - y1) * frac + ny * offset,
              angle,
              side,
            });
            side *= -1;
            d += spacing;
          }
          carry = d - segLen;
        }
      }
      return steps;
    }

    let cachedSmoothTracks = null;

    function smoothPolyline(pts, subdivisions = 14) {
      if (!pts || pts.length < 3) return pts ? pts.map((p) => [p[0], p[1]]) : [];
      const out = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[Math.max(0, i - 1)];
        const p1 = pts[i];
        const p2 = pts[i + 1];
        const p3 = pts[Math.min(pts.length - 1, i + 2)];
        for (let s = 0; s < subdivisions; s++) {
          const t = s / subdivisions;
          const t2 = t * t;
          const t3 = t2 * t;
          const x =
            0.5 *
            (2 * p1[0] +
              (-p0[0] + p2[0]) * t +
              (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
              (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
          const y =
            0.5 *
            (2 * p1[1] +
              (-p0[1] + p2[1]) * t +
              (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
              (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
          out.push([x, y]);
        }
      }
      const last = pts[pts.length - 1];
      out.push([last[0], last[1]]);
      return out;
    }

    function getSmoothedTracks(rawTracks) {
      if (!cachedSmoothTracks) {
        cachedSmoothTracks = (rawTracks || []).map((poly) => smoothPolyline(poly, 14));
      }
      return cachedSmoothTracks;
    }

    return {
      id: 'grinch-06-thin-ice-tracks',
      day: 7,
      name: 'Žali pėdsakai ant ledo',
      shortDescription: 'Ant užšalusio ežero saugu eiti tik žaliais Grinčo pėdsakais – kitur trapus ledas lūžta.',
      enabled: true,

      init(context) {
        brokenHoles = [];
        crackTimer = 0;
        onThinIce = false;
        onSafeTrack = false;
        cachedSmoothTracks = null;
        const smooth = getSmoothedTracks((context && context.config && context.config.THIN_ICE_TRACKS) || []);
        cachedFootprints = buildFootprints(smooth);
      },

      reset() {
        brokenHoles = [];
        crackTimer = 0;
        onThinIce = false;
        onSafeTrack = false;
      },

      update(dt, context) {
        const settings = context.config.THIN_ICE_SETTINGS || {
          bounds: { x: 1035, y: 855, w: 1025, h: 490 },
          safeHalfWidth: 38,
          crackDelay: 0.28,
          holeDuration: 5.5,
          holeRadius: 34,
          safeReturnPos: { x: 1005, y: 1095 },
        };
        const tracks = getSmoothedTracks(context.config.THIN_ICE_TRACKS || []);
        const player = context.player;

        if (!cachedFootprints) {
          cachedFootprints = buildFootprints(tracks);
        }

        // Atnaujiname įlūžusio ledo properšų atsistatymą
        for (let i = brokenHoles.length - 1; i >= 0; i--) {
          brokenHoles[i].remaining -= dt;
          if (brokenHoles[i].remaining <= 0) {
            brokenHoles.splice(i, 1);
          }
        }

        const inIceBounds = isPointInRect(settings.bounds, player.x, player.y, 0);
        if (!inIceBounds) {
          onThinIce = false;
          onSafeTrack = false;
          crackTimer = 0;
          return;
        }

        const safe = isOnSafeTracks(player.x, player.y, tracks, settings.safeHalfWidth);
        if (safe) {
          onSafeTrack = true;
          onThinIce = false;
          crackTimer = Math.max(0, crackTimer - dt * 2.5);
          return;
        }

        // Veikėjas ant trapaus ledo už žalių pėdsakų ribų
        onSafeTrack = false;
        onThinIce = true;

        // Jei veikėjas dar nemirtingas po smūgio, nelūžtame pakartotinai
        if (context.game.invulnerableTimer > 0) {
          crackTimer = 0;
          return;
        }

        crackTimer += dt;
        if (crackTimer >= settings.crackDelay) {
          crackTimer = 0;
          onThinIce = false;

          const breakX = player.x;
          const breakY = player.y;

          // Sukuriame įlūžusio ledo plotą, kuris po kelių sekundžių vėl užšals
          brokenHoles.push({
            x: breakX,
            y: breakY,
            r: settings.holeRadius,
            duration: settings.holeDuration,
            remaining: settings.holeDuration,
          });

          const livesBefore = context.lives;
          const damaged = context.damagePlayer(1, 'Įlūžo ledas');

          // Jei dar liko snaigių (neįvyko checkpoint respawn), perkeliame į artimiausią žalių pėdsakų tako vietą
          if (damaged && livesBefore > 1) {
            const nearest = findNearestPointOnTracks(breakX, breakY, tracks) || settings.safeReturnPos;
            if (nearest) {
              player.x = nearest.x;
              player.y = nearest.y;
              player.vx = 0;
              player.vy = 0;
              player.isJumping = false;
              player.jumpTimer = 0;
              player.jumpHeight = 0;
              if (
                context.game &&
                context.game.sabotageManager &&
                typeof context.game.sabotageManager.notifyPlayerTeleported === 'function'
              ) {
                context.game.sabotageManager.notifyPlayerTeleported(context);
              }
            }
          }
        }
      },

      getStatusLabel() {
        if (onThinIce) return '⚠ Trapus ledas!';
        if (onSafeTrack) return 'Žali pėdsakai (saugu)';
        return null;
      },

      renderUnderPlayer(ctx, context) {
        const settings = context.config.THIN_ICE_SETTINGS;
        const tracks = getSmoothedTracks(context.config.THIN_ICE_TRACKS || []);
        if (!settings || !settings.bounds) return;
        const b = settings.bounds;
        const t = context.game.elapsedVisualTime;

        if (!cachedFootprints) {
          cachedFootprints = buildFootprints(tracks);
        }

        ctx.save();

        // 1. Subtilus, užapvalintas trapaus ežero ledo kontūras
        ctx.strokeStyle = 'rgba(155, 224, 255, 0.14)';
        ctx.setLineDash([12, 14]);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(b.x, b.y, b.w, b.h, 64);
        ctx.stroke();
        ctx.setLineDash([]);

        // 2. Tolygaus, vingiuoto saugaus koridoriaus dvisluoksnis smaragdinis švytėjimas ant ledo
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (const poly of tracks) {
          if (poly.length < 2) continue;
          ctx.beginPath();
          ctx.moveTo(poly[0][0], poly[0][1]);
          for (let i = 1; i < poly.length; i++) {
            ctx.lineTo(poly[i][0], poly[i][1]);
          }

          // Platus švelnus išorinis aureolės sluoksnis
          ctx.strokeStyle = 'rgba(74, 212, 138, 0.08)';
          ctx.lineWidth = settings.safeHalfWidth * 2.25;
          ctx.stroke();

          // Pagrindinis saugaus tako koridorius
          ctx.strokeStyle = 'rgba(92, 224, 150, 0.15)';
          ctx.lineWidth = settings.safeHalfWidth * 1.75;
          ctx.stroke();

          // Subtili punktyrinė centro gija
          ctx.strokeStyle = 'rgba(142, 242, 182, 0.28)';
          ctx.lineWidth = 2;
          ctx.setLineDash([8, 12]);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // 3. Ryškūs žali Grinčo pėdsakai išilgai saugaus tako
        for (let i = 0; i < cachedFootprints.length; i++) {
          const fp = cachedFootprints[i];
          const glow = 0.72 + 0.18 * Math.sin(t * 2.4 + i * 0.4);

          ctx.save();
          ctx.translate(fp.x, fp.y);
          ctx.rotate(fp.angle);

          // Švelnus žalias švytėjimas po pėdsaku
          ctx.fillStyle = `rgba(96, 230, 146, ${0.22 * glow})`;
          ctx.beginPath();
          ctx.ellipse(0, 0, 10, 6.2, 0, 0, Math.PI * 2);
          ctx.fill();

          // Pagrindinė Grinčo pėdos forma
          ctx.fillStyle = `rgba(74, 206, 124, ${0.86 * glow})`;
          ctx.beginPath();
          ctx.ellipse(-1, 0, 6.2, 3.6, 0, 0, Math.PI * 2);
          ctx.fill();

          // Trys priekiniai pirštukai
          ctx.fillStyle = `rgba(138, 244, 174, ${0.9 * glow})`;
          ctx.beginPath();
          ctx.arc(6.2, -2.5, 1.5, 0, Math.PI * 2);
          ctx.arc(7.4, 0, 1.6, 0, Math.PI * 2);
          ctx.arc(6.2, 2.5, 1.5, 0, Math.PI * 2);
          ctx.fill();

          ctx.restore();
        }

        // 4. Įlūžusio ledo properšos (su atsistatymo animacija pabaigoje)
        for (const hole of brokenHoles) {
          const refreezeRatio = hole.remaining < 1.2 ? hole.remaining / 1.2 : 1;
          const r = hole.r * (0.55 + 0.45 * refreezeRatio);

          ctx.save();
          ctx.translate(hole.x, hole.y);
          ctx.globalAlpha = Math.max(0.2, refreezeRatio);

          // Tamsus ledinis vanduo
          const grad = ctx.createRadialGradient(-4, -4, 4, 0, 0, r);
          grad.addColorStop(0, '#041220');
          grad.addColorStop(0.7, '#092238');
          grad.addColorStop(1, '#1a4969');
          ctx.fillStyle = grad;
          ctx.beginPath();
          for (let a = 0; a < 10; a++) {
            const ang = (Math.PI * 2 * a) / 10;
            const jag = a % 2 === 0 ? 1 : 0.78;
            const hx = Math.cos(ang) * r * jag;
            const hy = Math.sin(ang) * r * jag;
            if (a === 0) ctx.moveTo(hx, hy);
            else ctx.lineTo(hx, hy);
          }
          ctx.closePath();
          ctx.fill();

          // Aštrus baltai melsvas lūžio kraštas ir įtrūkimų spinduliai
          ctx.strokeStyle = 'rgba(205, 242, 255, 0.85)';
          ctx.lineWidth = 2.2;
          ctx.stroke();

          ctx.strokeStyle = 'rgba(180, 232, 255, 0.55)';
          ctx.lineWidth = 1.4;
          for (let k = 0; k < 5; k++) {
            const ang = k * 1.25 + 0.3;
            ctx.beginPath();
            ctx.moveTo(Math.cos(ang) * r * 0.85, Math.sin(ang) * r * 0.85);
            ctx.lineTo(Math.cos(ang) * (r + 14), Math.sin(ang) * (r + 14));
            ctx.stroke();
          }

          ctx.restore();
        }

        // 5. Momentinis įtrūkimų voratinklis po elfo kojomis, kai žengia ant trapaus ledo
        if (onThinIce && crackTimer > 0) {
          const p = Math.min(1, crackTimer / (settings.crackDelay || 0.28));
          const px = context.player.x;
          const py = context.player.y;

          ctx.save();
          ctx.translate(px, py);
          ctx.strokeStyle = `rgba(225, 248, 255, ${0.45 + p * 0.55})`;
          ctx.lineWidth = 1.8;
          for (let k = 0; k < 6; k++) {
            const ang = k * (Math.PI / 3) + 0.2;
            const len = 14 + p * 22;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(ang) * len, Math.sin(ang) * len);
            ctx.stroke();
          }
          ctx.restore();
        }

        ctx.restore();
      },
    };
  }

  /**
   * 7 trukdis (gr. 8 d.) – Sumaišytos šukės.
   * Žemėlapyje padėtos kelios netikros šukės, iš pirmo žvilgsnio panašios į tikrąsias.
   * Paimta netikra šukė neprisiskaičiuoja prie tikrųjų šukių, pavirsta anglies liekana
   * ir šalia palieka raštelį su užuomina apie įvykius prieš 50 metų.
   */
  function createFakeShardsSabotage() {
    let triggeredIds = new Set();
    let puffParticles = [];
    let statusTimer = 0;
    let promptOwned = false;
    let nearbyNote = null;

    function spawnTransformPuff(x, y) {
      for (let i = 0; i < 10; i++) {
        const ang = (Math.PI * 2 * i) / 10 + (Math.random() - 0.5) * 0.35;
        const spd = 24 + Math.random() * 68;
        puffParticles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 18,
          r: 5 + Math.random() * 9,
          life: 0.75 + Math.random() * 0.35,
          maxLife: 1.1,
          isEmber: i % 3 === 0,
        });
      }
    }

    return {
      id: 'grinch-07-fake-shards',
      day: 8,
      name: 'Sumaišytos šukės',
      shortDescription: 'Netikros šukės paimtos pavirsta anglimi ir atveria šalutinės istorijos raštelį apie įvykius prieš 50 metų.',
      enabled: true,

      init() {
        triggeredIds = new Set();
        puffParticles = [];
        statusTimer = 0;
        promptOwned = false;
        nearbyNote = null;
      },

      reset(context, reason) {
        puffParticles = [];
        statusTimer = 0;
        nearbyNote = null;
        if (promptOwned && context && typeof context.setActionPrompt === 'function') {
          context.setActionPrompt(null);
        }
        promptOwned = false;
        // Checkpoint grąžinimas išsaugo jau atidengtas netikras šukes, o pilnas restart jas atstato
        if (reason !== 'checkpoint') {
          triggeredIds = new Set();
        }
      },

      onDisable(context) {
        if (promptOwned && context && typeof context.setActionPrompt === 'function') {
          context.setActionPrompt(null);
        }
        promptOwned = false;
        nearbyNote = null;
        statusTimer = 0;
      },

      update(dt, context) {
        const settings = context.config.FAKE_SHARD_SETTINGS || {
          collectRadius: 30,
          noteReadRadius: 72,
          statusDuration: 4.0,
        };
        const fakeShards = context.config.FAKE_SHARDS || [];
        const player = context.player;

        if (statusTimer > 0) {
          statusTimer = Math.max(0, statusTimer - dt);
        }

        // Atnaujiname virsmo į anglį dūmų / žarijų daleles
        for (let i = puffParticles.length - 1; i >= 0; i--) {
          const p = puffParticles[i];
          p.life -= dt;
          if (p.life <= 0) {
            puffParticles.splice(i, 1);
            continue;
          }
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy -= 14 * dt;
          p.r += 10 * dt;
        }

        nearbyNote = null;

        for (const fs of fakeShards) {
          const dist = Math.hypot(player.x - fs.x, player.y - fs.y);

          if (!triggeredIds.has(fs.id)) {
            if (dist <= settings.collectRadius + player.radius * 0.4) {
              triggeredIds.add(fs.id);
              statusTimer = settings.statusDuration;
              spawnTransformPuff(fs.x, fs.y);

              if (context.game && context.game.audio && typeof context.game.audio.playTone === 'function') {
                context.game.audio.playTone(230, 0.12, 'triangle', 0.06, 0);
                context.game.audio.playTone(155, 0.2, 'sine', 0.055, 0.07);
              }

              if (typeof context.openFakeShardModal === 'function') {
                context.openFakeShardModal(fs, false);
              } else {
                context.showToast(
                  'Netikra šukė! Ji pavirto anglimi – tai tik šalutinės istorijos raštelis apie įvykius prieš 50 metų.',
                  'warning'
                );
              }
              return;
            }
          } else if (dist <= settings.noteReadRadius) {
            nearbyNote = fs;
          }
        }

        if (nearbyNote) {
          promptOwned = true;
          if (typeof context.setActionPrompt === 'function') {
            const targetNote = nearbyNote;
            context.setActionPrompt({
              label: `📜 Skaityti raštelį (${targetNote.noteTitle})`,
              key: 'E',
              insufficient: false,
              onTrigger: () => {
                if (typeof context.openFakeShardModal === 'function') {
                  context.openFakeShardModal(targetNote, true);
                }
              },
            });
          }
        } else if (promptOwned) {
          promptOwned = false;
          if (typeof context.setActionPrompt === 'function') {
            context.setActionPrompt(null);
          }
        }
      },

      getStatusLabel() {
        if (statusTimer > 0) return 'Netikra šukė → anglis';
        if (nearbyNote) return '📜 Raštelis (prieš 50 m.)';
        return null;
      },

      renderUnderPlayer(ctx, context) {
        const fakeShards = context.config.FAKE_SHARDS || [];
        const t = context.game.elapsedVisualTime;

        for (const fs of fakeShards) {
          const isTriggered = triggeredIds.has(fs.id);

          ctx.save();
          ctx.translate(fs.x, fs.y);

          if (!isTriggered) {
            // Iš pirmo žvilgsnio labai panaši į tikrą šukę, tik su subtiliu žalsvai suodinu blyksniu
            const bob = Math.sin(t * 3.1 + fs.x * 0.03) * 4;
            const rot = t * 0.85 + fs.y * 0.01;
            const pulse = 0.5 + 0.5 * Math.sin(t * 4.2 + fs.x);

            // Švytėjimas
            const glow = ctx.createRadialGradient(0, bob, 3, 0, bob, 36 + pulse * 7);
            glow.addColorStop(0, 'rgba(246, 224, 134, 0.6)');
            glow.addColorStop(0.55, 'rgba(182, 204, 108, 0.2)');
            glow.addColorStop(1, 'rgba(182, 204, 108, 0)');
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(0, bob, 36 + pulse * 7, 0, Math.PI * 2);
            ctx.fill();

            // 4-kampė žvaigždės šukės forma
            ctx.save();
            ctx.translate(0, bob);
            ctx.rotate(rot);
            ctx.fillStyle = '#f0cf72';
            ctx.beginPath();
            for (let i = 0; i < 8; i++) {
              const rad = i % 2 === 0 ? 15 : 6;
              const ang = (Math.PI / 4) * i;
              const sx = Math.cos(ang) * rad;
              const sy = Math.sin(ang) * rad;
              if (i === 0) ctx.moveTo(sx, sy);
              else ctx.lineTo(sx, sy);
            }
            ctx.closePath();
            ctx.fill();

            ctx.strokeStyle = 'rgba(255, 246, 206, 0.85)';
            ctx.lineWidth = 1.4;
            ctx.stroke();

            // Subtilus tamsesnis suodžių taškelis centre (įdėmiai įsižiūrėjus)
            ctx.fillStyle = 'rgba(54, 64, 52, 0.45)';
            ctx.beginPath();
            ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          } else {
            // Virto anglies gabalėliu + suodžių dėme + šalia gulinčiu rašteliu
            // 1. Suodžių dėmė ant sniego
            ctx.fillStyle = 'rgba(12, 13, 16, 0.46)';
            ctx.beginPath();
            ctx.ellipse(-2, 4, 21, 12, 0, 0, Math.PI * 2);
            ctx.fill();

            // 2. Anglies gabalas
            ctx.fillStyle = '#1b1c20';
            ctx.beginPath();
            ctx.moveTo(-12, 1);
            ctx.lineTo(-6, -8);
            ctx.lineTo(4, -7);
            ctx.lineTo(9, 1);
            ctx.lineTo(3, 8);
            ctx.lineTo(-9, 6);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#474952';
            ctx.lineWidth = 1.4;
            ctx.stroke();

            // Žėruojanti smulki žarija anglyje
            const ember = 0.45 + 0.55 * Math.sin(t * 5 + fs.x);
            ctx.fillStyle = `rgba(255, 136, 58, ${0.45 + ember * 0.45})`;
            ctx.beginPath();
            ctx.arc(-2, -1, 2.1, 0, Math.PI * 2);
            ctx.fill();

            // 3. Raštelis šalia anglies (kremiškas pergamento lapelis)
            ctx.save();
            ctx.translate(20, 2);
            ctx.rotate(0.16);
            ctx.fillStyle = '#efe2be';
            ctx.fillRect(-8, -6, 16, 12);
            ctx.strokeStyle = '#9c7c48';
            ctx.lineWidth = 1.2;
            ctx.strokeRect(-8, -6, 16, 12);

            ctx.strokeStyle = 'rgba(84, 62, 34, 0.65)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(-5, -2);
            ctx.lineTo(5, -2);
            ctx.moveTo(-5, 1.5);
            ctx.lineTo(3.5, 1.5);
            ctx.stroke();
            ctx.restore();
          }

          ctx.restore();
        }
      },

      renderOverPlayer(ctx) {
        if (puffParticles.length === 0) return;

        ctx.save();
        for (const p of puffParticles) {
          const alpha = Math.max(0, p.life / p.maxLife);
          ctx.fillStyle = p.isEmber
            ? `rgba(255, 146, 68, ${alpha * 0.9})`
            : `rgba(24, 26, 30, ${alpha * 0.65})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.isEmber ? 2.6 : p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      },
    };
  }

  /**
   * 8 trukdis (gr. 9 d.) – Pūga ir sniego kauburiai.
   * Periodiškai užkyla pūga su stipriu šoniniu sniegu ir vėjo gūsiais, o ant kelių
   * ir perėjimų supustomi sniego kauburiai, kuriuos reikia peršokti su Space.
   */
  function createBlizzardMoundsSabotage() {
    let phase = 'calm'; // 'calm' -> 'blizzard' -> 'subsiding' -> 'calm'
    let phaseTimer = 4.5;
    let windIntensity = 0; // 0..1
    let moundScale = 0; // 0..1
    let gusts = null;

    function initGusts(w, h) {
      const list = [];
      for (let i = 0; i < 68; i++) {
        list.push({
          x: Math.random() * w,
          y: Math.random() * h,
          len: 14 + Math.random() * 28,
          speed: 360 + Math.random() * 260,
          alpha: 0.25 + Math.random() * 0.45,
          thickness: 1.1 + Math.random() * 1.4,
        });
      }
      return list;
    }

    return {
      id: 'grinch-08-blizzard-mounds',
      day: 9,
      name: 'Pūga ir sniego kauburiai',
      shortDescription: 'Periodiškai kyla pūga ir ant kelių supusto sniego kauburius – peršok juos su Space.',
      enabled: true,

      init(context) {
        const settings = (context && context.config && context.config.BLIZZARD_SETTINGS) || {};
        phase = 'calm';
        phaseTimer = typeof settings.initialCalmDuration === 'number' ? settings.initialCalmDuration : 4.5;
        windIntensity = 0;
        moundScale = 0;
        gusts = null;
      },

      reset(context) {
        const settings = (context && context.config && context.config.BLIZZARD_SETTINGS) || {};
        phase = 'calm';
        phaseTimer = typeof settings.initialCalmDuration === 'number' ? settings.initialCalmDuration : 4.5;
        windIntensity = 0;
        moundScale = 0;
        if (context && context.game && context.game.audio && typeof context.game.audio.setBlizzardIntensity === 'function') {
          context.game.audio.setBlizzardIntensity(0);
        }
      },

      onDisable(context) {
        if (context && context.game && context.game.audio && typeof context.game.audio.setBlizzardIntensity === 'function') {
          context.game.audio.setBlizzardIntensity(0);
        }
      },

      getExtraObstacles(context) {
        if (moundScale < 0.35) return [];
        return (context && context.config && context.config.BLIZZARD_MOUNDS) || [];
      },

      update(dt, context) {
        const settings = context.config.BLIZZARD_SETTINGS || {
          initialCalmDuration: 4.5,
          calmDuration: 11.0,
          blizzardDuration: 15.0,
          moundFadeDuration: 3.5,
        };

        phaseTimer -= dt;

        if (phase === 'calm') {
          windIntensity = Math.max(0, windIntensity - dt * 1.2);
          moundScale = Math.max(0, moundScale - dt * 1.5);
          if (phaseTimer <= 0) {
            phase = 'blizzard';
            phaseTimer = settings.blizzardDuration;
            context.showToast(
              'Pakilo pūga! Ant kelių supustyti sniego kauburiai – peršok juos su Space.',
              'warning'
            );
          }
        } else if (phase === 'blizzard') {
          windIntensity = Math.min(1, windIntensity + dt * 1.4);
          moundScale = Math.min(1, moundScale + dt * 1.6);
          if (phaseTimer <= 0) {
            phase = 'subsiding';
            phaseTimer = settings.moundFadeDuration;
            context.showToast('Pūga rimsta – sniego kauburiai netrukus išsisklaidys.', 'default');
          }
        } else if (phase === 'subsiding') {
          windIntensity = Math.max(0, windIntensity - dt * 0.9);
          moundScale = Math.max(0, phaseTimer / (settings.moundFadeDuration || 3.5));
          if (phaseTimer <= 0) {
            phase = 'calm';
            phaseTimer = settings.calmDuration;
            windIntensity = 0;
            moundScale = 0;
          }
        }

        // Sinchronizuojame pūgos / stipraus vėjo garsą su pūgos intensyvumu
        if (context.game && context.game.audio && typeof context.game.audio.setBlizzardIntensity === 'function') {
          context.game.audio.setBlizzardIntensity(windIntensity);
        }

        // Atnaujiname pūgos vėjo daleles
        if (gusts && windIntensity > 0.01) {
          const w = context.game.canvas ? context.game.canvas.width : 960;
          const h = context.game.canvas ? context.game.canvas.height : 540;
          for (const g of gusts) {
            g.x -= g.speed * (0.65 + windIntensity * 0.65) * dt;
            g.y += g.speed * 0.34 * dt;
            if (g.x < -g.len - 10) g.x = w + g.len + 10;
            if (g.y > h + 20) {
              g.y = -15;
              g.x = Math.random() * (w + 120);
            }
          }
        }
      },

      getStatusLabel() {
        if (phase === 'blizzard') return 'Pūga • peršok kauburius (Space)';
        if (phase === 'subsiding' && moundScale >= 0.35) return 'Pūga rimsta • kauburiai tirpsta';
        return null;
      },

      renderUnderPlayer(ctx, context) {
        if (moundScale <= 0.02) return;
        const mounds = context.config.BLIZZARD_MOUNDS || [];

        for (const m of mounds) {
          const cx = m.x + m.w / 2;
          const cy = m.y + m.h / 2;
          const isVertical = m.orientation === 'vertical';

          ctx.save();
          ctx.translate(cx, cy);
          ctx.scale(0.6 + moundScale * 0.4, 0.6 + moundScale * 0.4);
          ctx.globalAlpha = Math.min(1, moundScale * 1.15);

          const hw = m.w / 2;
          const hh = m.h / 2;

          // Gilus šešėlis po stačiu sniego kauburiu
          ctx.fillStyle = 'rgba(5, 13, 24, 0.5)';
          ctx.beginPath();
          ctx.ellipse(5, 7, hw + 6, hh + 5, 0, 0, Math.PI * 2);
          ctx.fill();

          // Kauburių grandinė per visą kelio plotį (proporcingi sniego kupstai be ištempimo)
          const majorLen = isVertical ? m.h : m.w;
          const minorHalf = isVertical ? hw : hh;
          const lumpCount = Math.max(4, Math.round(majorLen / 28));
          const spacing = majorLen / lumpCount;
          for (let i = 0; i < lumpCount; i++) {
            const frac = (i + 0.5) / lumpCount - 0.5;
            const lx = isVertical ? Math.sin(i * 2.1) * 3 : frac * (m.w - minorHalf * 1.15);
            const ly = isVertical ? frac * (m.h - minorHalf * 1.15) : Math.sin(i * 2.1) * 3;
            const alongR = Math.min(spacing * 0.72, minorHalf * 1.22);
            const acrossR = minorHalf * 1.06;
            const rx = isVertical ? acrossR : alongR;
            const ry = isVertical ? alongR : acrossR;

            const grad = ctx.createRadialGradient(lx - rx * 0.25, ly - ry * 0.3, 2, lx, ly, Math.max(rx, ry));
            grad.addColorStop(0, '#eef8ff');
            grad.addColorStop(0.55, '#b6daf2');
            grad.addColorStop(1, '#5d86aa');

            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.ellipse(lx, ly, rx, ry, 0, 0, Math.PI * 2);
            ctx.fill();

            // Šviesi apledėjusi viršūnės ketera
            ctx.strokeStyle = 'rgba(235, 249, 255, 0.78)';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.ellipse(lx - 1, ly - 1, rx * 0.68, ry * 0.62, 0, Math.PI * 1.05, Math.PI * 1.9);
            ctx.stroke();
          }

          ctx.restore();
        }
      },

      renderScreenOverlay(ctx) {
        if (windIntensity <= 0.01) return;

        const w = ctx.canvas.width;
        const h = ctx.canvas.height;
        if (!gusts) {
          gusts = initGusts(w, h);
        }

        ctx.save();

        // Lengva šalčio pūgos migla ekrano kraštuose
        const mist = ctx.createRadialGradient(w / 2, h / 2, h * 0.25, w / 2, h / 2, w * 0.68);
        mist.addColorStop(0, `rgba(210, 238, 255, ${0.03 * windIntensity})`);
        mist.addColorStop(1, `rgba(175, 218, 245, ${0.22 * windIntensity})`);
        ctx.fillStyle = mist;
        ctx.fillRect(0, 0, w, h);

        // Įstriži stipraus vėjo ir sniego gūsiai
        ctx.lineCap = 'round';
        for (const g of gusts) {
          ctx.strokeStyle = `rgba(232, 246, 255, ${g.alpha * windIntensity})`;
          ctx.lineWidth = g.thickness;
          ctx.beginPath();
          ctx.moveTo(g.x, g.y);
          ctx.lineTo(g.x - g.len, g.y + g.len * 0.34);
          ctx.stroke();
        }

        ctx.restore();
      },
    };
  }

  /**
   * 9 trukdis (gr. 10 d.) – Žalias rūkas.
   * Miško ir perėjimų zonose slenka pulsuojantys žalio Grinčo rūko debesys.
   * Patekus į rūką veikėjas su žalios miglos blyksniu ir dalelėmis teleportuojamas
   * į žaidimo pradžią (neprarandant snaigių, šukių ar rakto dalių).
   */
  function createGreenFogSabotage() {
    let teleportCooldown = 0;
    let flashTimer = 0;
    let flashDuration = 0.85;
    let statusTimer = 0;
    let burstParticles = [];

    function getCloudPosition(cloud, t) {
      const a = t * cloud.speed + (cloud.phase || 0);
      return {
        x: cloud.x + Math.sin(a) * (cloud.driftX || 0),
        y: cloud.y + Math.cos(a * 0.85) * (cloud.driftY || 0),
      };
    }

    function spawnTeleportBurst(x, y) {
      for (let i = 0; i < 16; i++) {
        const ang = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.25;
        const spd = 35 + Math.random() * 95;
        burstParticles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 14,
          r: 4 + Math.random() * 8,
          life: 0.65 + Math.random() * 0.35,
          maxLife: 1.0,
        });
      }
    }

    return {
      id: 'grinch-09-green-fog',
      day: 10,
      name: 'Žalias rūkas',
      shortDescription: 'Slenkantys žalio Grinčo rūko debesys – patekus į rūką veikėjas teleportuojamas į pradžią.',
      enabled: true,

      init() {
        teleportCooldown = 0;
        flashTimer = 0;
        statusTimer = 0;
        burstParticles = [];
      },

      reset() {
        teleportCooldown = 0;
        flashTimer = 0;
        statusTimer = 0;
        burstParticles = [];
      },

      update(dt, context) {
        const settings = context.config.GREEN_FOG_SETTINGS || {
          teleportCooldown: 2.0,
          flashDuration: 0.85,
          statusDuration: 4.0,
        };
        const clouds = context.config.GREEN_FOG_CLOUDS || [];
        const player = context.player;
        const t = context.game.elapsedVisualTime;

        if (teleportCooldown > 0) {
          teleportCooldown = Math.max(0, teleportCooldown - dt);
        }
        if (flashTimer > 0) {
          flashTimer = Math.max(0, flashTimer - dt);
        }
        if (statusTimer > 0) {
          statusTimer = Math.max(0, statusTimer - dt);
        }

        // Atnaujiname teleportacijos žalių dalelių efektą
        for (let i = burstParticles.length - 1; i >= 0; i--) {
          const p = burstParticles[i];
          p.life -= dt;
          if (p.life <= 0) {
            burstParticles.splice(i, 1);
            continue;
          }
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= 0.94;
          p.vy *= 0.94;
          p.r += 8 * dt;
        }

        // Tikriname, ar veikėjas pateko į kurį nors žalio rūko debesį
        const finale =
          context.game && context.game.sabotageManager
            ? context.game.sabotageManager.getCaveFinaleState()
            : { enabled: false, active: false, surging: false, calmed: false };
        if (teleportCooldown <= 0) {
          for (const cloud of clouds) {
            if (cloud.isCaveFinaleFog && (!finale.enabled || finale.calmed)) continue;
            const pos = getCloudPosition(cloud, t);
            const dist = Math.hypot(player.x - pos.x, player.y - pos.y);
            if (dist <= cloud.r * 0.88 + player.radius * 0.45) {
              const start = context.config.PLAYER_START || { x: 420, y: 1700 };

              // Žalių dalelių blyksnis tiek išvykimo, tiek atsiradimo taške
              spawnTeleportBurst(player.x, player.y);
              spawnTeleportBurst(start.x, start.y);

              // Teleportacija į žaidimo pradžią (išsaugant snaiges, checkpoint, šukes ir raktus)
              player.x = start.x;
              player.y = start.y;
              player.vx = 0;
              player.vy = 0;
              player.isJumping = false;
              player.jumpTimer = 0;
              player.jumpHeight = 0;

              if (context.game && typeof context.game.findZoneAt === 'function') {
                context.game.currentZone = context.game.findZoneAt(player.x, player.y);
              }
              if (context.game && typeof context.game.updateCamera === 'function') {
                context.game.updateCamera(1);
              }
              if (
                context.game &&
                context.game.sabotageManager &&
                typeof context.game.sabotageManager.notifyPlayerTeleported === 'function'
              ) {
                context.game.sabotageManager.notifyPlayerTeleported(context);
              }
              if (context.game && context.game.audio && typeof context.game.audio.playTone === 'function') {
                context.game.audio.playTone(540, 0.12, 'sine', 0.06, 0);
                context.game.audio.playTone(360, 0.15, 'triangle', 0.06, 0.06);
                context.game.audio.playTone(240, 0.22, 'sine', 0.055, 0.13);
              }

              flashDuration = settings.flashDuration;
              flashTimer = settings.flashDuration;
              teleportCooldown = settings.teleportCooldown;
              statusTimer = settings.statusDuration;

              context.showToast(
                'Žalias rūkas! Grinčo migla tave teleportavo į žaidimo pradžią.',
                'warning'
              );
              break;
            }
          }
        }
      },

      getStatusLabel() {
        return statusTimer > 0 ? '☠ Žalias rūkas → teleportas į startą' : null;
      },

      renderOverPlayer(ctx, context) {
        const clouds = (context && context.config && context.config.GREEN_FOG_CLOUDS) || [];
        const t = context && context.game ? context.game.elapsedVisualTime : 0;
        const finale =
          context && context.game && context.game.sabotageManager
            ? context.game.sabotageManager.getCaveFinaleState()
            : { enabled: false, active: false, surging: false, calmed: false };

        // Rūko debesys piešiami virš eglučių kronų ir šlaito, kad niekada nelįstų po atskiromis eglėmis ir neturėtų siūlių
        for (const cloud of clouds) {
          if (cloud.isCaveFinaleFog && (!finale.enabled || finale.calmed)) continue;
          const pos = getCloudPosition(cloud, t);
          const pulse = 0.5 + 0.5 * Math.sin(t * 2.6 + (cloud.phase || 0));

          ctx.save();
          ctx.translate(pos.x, pos.y);

          // Tolygus, platus radialinis žalios miglos išblukimas iki visiško skaidrumo (0)
          const haloR = cloud.r * 1.45;
          const outer = ctx.createRadialGradient(0, 0, cloud.r * 0.12, 0, 0, haloR);
          outer.addColorStop(0.0, `rgba(74, 222, 128, ${(0.34 + pulse * 0.11).toFixed(3)})`);
          outer.addColorStop(0.45, `rgba(42, 174, 96, ${(0.22 + pulse * 0.07).toFixed(3)})`);
          outer.addColorStop(0.78, `rgba(28, 128, 68, ${(0.08 + pulse * 0.03).toFixed(3)})`);
          outer.addColorStop(1.0, 'rgba(20, 96, 52, 0)');
          ctx.fillStyle = outer;
          ctx.beginPath();
          ctx.arc(0, 0, haloR, 0, Math.PI * 2);
          ctx.fill();

          // Keli lėtai besisukantys vidiniai rūko kamuoliai
          for (let i = 0; i < 5; i++) {
            const ang = t * (0.45 + i * 0.08) + i * 1.25 + (cloud.phase || 0);
            const ox = Math.cos(ang) * cloud.r * 0.34;
            const oy = Math.sin(ang * 1.15) * cloud.r * 0.28;
            const pr = cloud.r * (0.5 + (i % 2) * 0.14);

            const puff = ctx.createRadialGradient(ox, oy, 2, ox, oy, pr);
            puff.addColorStop(0.0, `rgba(134, 248, 166, ${(0.3 + pulse * 0.1).toFixed(3)})`);
            puff.addColorStop(0.6, 'rgba(54, 190, 102, 0.15)');
            puff.addColorStop(1.0, 'rgba(24, 110, 56, 0)');
            ctx.fillStyle = puff;
            ctx.beginPath();
            ctx.arc(ox, oy, pr, 0, Math.PI * 2);
            ctx.fill();
          }

          // Švelnus pulsuojantis įspėjamasis kontūras (tik tikroji teleportacijos riba)
          ctx.setLineDash([7, 7]);
          ctx.lineDashOffset = -t * 14;
          ctx.strokeStyle = `rgba(142, 250, 168, ${(0.38 + pulse * 0.24).toFixed(3)})`;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(0, 0, cloud.r * 0.9, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          // Švytinčios žalios sporos
          for (let i = 0; i < 6; i++) {
            const a = t * 1.3 + i * 1.05 + (cloud.phase || 0);
            const sx = Math.cos(a) * cloud.r * 0.62;
            const sy = Math.sin(a * 1.4) * cloud.r * 0.55;
            ctx.fillStyle = `rgba(186, 255, 198, ${(0.45 + pulse * 0.4).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(sx, sy, 2.1, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.restore();
        }

        if (burstParticles.length === 0) return;

        ctx.save();
        for (const p of burstParticles) {
          const alpha = Math.max(0, p.life / p.maxLife);
          const grad = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, p.r);
          grad.addColorStop(0, `rgba(166, 255, 186, ${alpha * 0.82})`);
          grad.addColorStop(0.6, `rgba(68, 214, 118, ${alpha * 0.42})`);
          grad.addColorStop(1, 'rgba(30, 120, 62, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      },

      renderScreenOverlay(ctx) {
        if (flashTimer <= 0) return;

        const ratio = Math.max(0, Math.min(1, flashTimer / (flashDuration || 0.85)));
        const alpha = ratio * ratio;
        const w = ctx.canvas.width;
        const h = ctx.canvas.height;

        ctx.save();
        const veil = ctx.createRadialGradient(w / 2, h / 2, h * 0.12, w / 2, h / 2, w * 0.72);
        veil.addColorStop(0, `rgba(120, 245, 152, ${0.26 * alpha})`);
        veil.addColorStop(1, `rgba(28, 124, 64, ${0.58 * alpha})`);
        ctx.fillStyle = veil;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      },
    };
  }

  /**
   * 10 trukdis (gr. 11 d.) – Šviesos bijantys šikšnosparniai.
   * Grinčo oloje skraido šikšnosparniai, kurie be šviesos atima 1 snaigę.
   * Prie olos įėjimo padėtas švytintis žibintas (9 s), kurio šviesos rato
   * šikšnosparniai bijo ir traukiasi, leisdami saugiai praeiti.
   */
  function createCaveBatsSabotage() {
    let bats = [];
    let lanternTimer = 0;
    let lanternDuration = 9.0;
    let lanternAvailable = true;
    let lanternRespawnTimer = 0;

    function buildBats(config) {
      const defs = (config && config.CAVE_BATS) || [];
      return defs.map((b) => ({
        id: b.id,
        homeX: b.x,
        homeY: b.y,
        x: b.x,
        y: b.y,
        patrolRx: b.patrolRx || 50,
        patrolRy: b.patrolRy || 40,
        phase: b.phase || 0,
        frightened: false,
        facingX: 1,
      }));
    }

    return {
      id: 'grinch-10-cave-bats',
      day: 11,
      name: 'Šviesos bijantys šikšnosparniai',
      shortDescription: 'Oloje skraidantys šikšnosparniai atima 1 snaigę – juos nubaido prie įėjimo paimtas žibintas (9 s).',
      enabled: true,

      init(context) {
        bats = buildBats(context && context.config);
        lanternTimer = 0;
        lanternAvailable = true;
        lanternRespawnTimer = 0;
      },

      reset(context) {
        bats = buildBats(context && context.config);
        lanternTimer = 0;
        lanternAvailable = true;
        lanternRespawnTimer = 0;
      },

      update(dt, context) {
        const settings = context.config.CAVE_BATS_SETTINGS || {
          lanternDuration: 9.0,
          lanternRespawnDelay: 4.0,
          lanternCollectRadius: 30,
          lightRadius: 138,
          batRadius: 14,
          batPatrolSpeed: 1.55,
          batChaseSpeed: 105,
          batFleeSpeed: 215,
          batAggroRadius: 145,
          batMaxLeash: 145,
        };
        const lantern = context.config.CAVE_LANTERN || { x: 1645, y: 555 };
        const player = context.player;
        const t = context.game.elapsedVisualTime;

        if (bats.length === 0) {
          bats = buildBats(context.config);
        }

        // 1. Žibinto degimo laikmatis – jam pasibaigus žibintas prie įėjimo iškart vėl užsidega
        if (lanternTimer > 0) {
          lanternTimer = Math.max(0, lanternTimer - dt);
          if (lanternTimer === 0) {
            lanternAvailable = true;
            lanternRespawnTimer = 0;
            context.showToast(
              'Olos žibintas užgeso! Prie įėjimo jis jau vėl dega – gali pasiimti iš naujo.',
              'warning'
            );
          }
        }

        // 2. Žibinto paėmimas
        if (lanternAvailable) {
          const distLantern = Math.hypot(player.x - lantern.x, player.y - lantern.y);
          if (distLantern <= settings.lanternCollectRadius + player.radius * 0.5) {
            lanternAvailable = false;
            lanternDuration = settings.lanternDuration;
            lanternTimer = settings.lanternDuration;
            lanternRespawnTimer = 0;

            if (context.game && context.game.audio && typeof context.game.audio.playCheckpoint === 'function') {
              context.game.audio.playCheckpoint();
            }
            context.showToast(
              `Paėmei olos žibintą! ${Math.round(settings.lanternDuration)} s šviesa nubaidys šikšnosparnius.`,
              'gold'
            );
          }
        }

        // 3. Šikšnosparnių elgsena (su šviesa bėga, be šviesos saugo olą ir daro žalą)
        const finale =
          context.game && context.game.sabotageManager
            ? context.game.sabotageManager.getCaveFinaleState()
            : { active: false, surging: false, calmed: false };
        const hasLight = lanternTimer > 0;
        const batSurge = finale.active && finale.surging && !hasLight;
        const effAggroR = batSurge ? settings.batAggroRadius * 1.35 : settings.batAggroRadius;
        const effChaseSpeed = batSurge ? settings.batChaseSpeed * 1.28 : settings.batChaseSpeed;
        const fleeThreshold = settings.lightRadius + 38;
        const caveZone = (context.config.ZONES || []).find((z) => z.id === 'grinch_cave');
        const caveBounds = caveZone ? caveZone.bounds : { x: 2180, y: 0, w: 1120, h: 1140 };
        const caveMinX = caveBounds.x + 280;
        const caveMaxX = caveBounds.x + caveBounds.w - 150;
        const caveMinY = caveBounds.y + 165;
        const caveMaxY = caveBounds.y + caveBounds.h - 210;
        const inCave =
          player.x >= caveBounds.x + 20 &&
          player.x <= caveBounds.x + caveBounds.w - 20 &&
          player.y >= caveBounds.y + 20 &&
          player.y <= caveBounds.y + caveBounds.h - 20;

        for (const bat of bats) {
          const targetX = bat.homeX + Math.cos(t * settings.batPatrolSpeed + bat.phase) * bat.patrolRx;
          const targetY = bat.homeY + Math.sin(t * settings.batPatrolSpeed * 1.25 + bat.phase) * bat.patrolRy;

          const dxP = bat.x - player.x;
          const dyP = bat.y - player.y;
          const distP = Math.hypot(dxP, dyP) || 0.001;

          if ((hasLight || finale.calmed) && distP < fleeThreshold) {
            // Bijo žibinto šviesos (arba nurimus Grinčui) – traukiasi tolyn
            bat.frightened = true;
            const nx = dxP / distP;
            const ny = dyP / distP;
            bat.x += nx * settings.batFleeSpeed * dt;
            bat.y += ny * settings.batFleeSpeed * dt;
            bat.facingX = nx >= 0 ? 1 : -1;
          } else {
            bat.frightened = false;

            if (!hasLight && !finale.calmed && inCave && distP < effAggroR) {
              // Be šviesos skrenda link veikėjo (suintensyvėja per 21-ojo trukdžio bangą)
              const toPlayerX = (player.x - bat.x) / distP;
              const toPlayerY = (player.y - bat.y) / distP;
              bat.x += toPlayerX * effChaseSpeed * dt;
              bat.y += toPlayerY * effChaseSpeed * dt;
              bat.facingX = toPlayerX >= 0 ? 1 : -1;
            } else {
              // Ramiai grįžta į patruliavimo trajektoriją
              const toPatrolX = targetX - bat.x;
              const toPatrolY = targetY - bat.y;
              bat.x += toPatrolX * Math.min(1, dt * 3.2);
              bat.y += toPatrolY * Math.min(1, dt * 3.2);
              if (Math.abs(toPatrolX) > 1) bat.facingX = toPatrolX >= 0 ? 1 : -1;
            }
          }

          // Išlaikome šikšnosparnius olos ribose, kad neišskristų per sienas ar prie checkpoint'o
          const leashDx = bat.x - bat.homeX;
          const leashDy = bat.y - bat.homeY;
          const leashDist = Math.hypot(leashDx, leashDy);
          if (leashDist > settings.batMaxLeash) {
            bat.x = bat.homeX + (leashDx / leashDist) * settings.batMaxLeash;
            bat.y = bat.homeY + (leashDy / leashDist) * settings.batMaxLeash;
          }
          bat.x = Math.max(caveMinX, Math.min(caveMaxX, bat.x));
          bat.y = Math.max(caveMinY, Math.min(caveMaxY, bat.y));

          // Žala tik tada, kai žibintas NEDEGA ir Grinčas dar nenurimęs
          if (!hasLight && !finale.calmed) {
            const hitDist = Math.hypot(player.x - bat.x, player.y - bat.y);
            if (hitDist <= settings.batRadius + player.radius * 0.72) {
              const hit = context.damagePlayer(1, 'Šikšnosparnis');
              if (hit && lanternTimer === 0 && !inCave) return;
              // Jei įvyko checkpoint respawn, nutraukiame ciklą saugiai
              if (hit && context.player.x < caveMinX - 40) return;
            }
          }
        }
      },

      getStatusLabel() {
        return lanternTimer > 0 ? `🏮 Žibintas (${lanternTimer.toFixed(1)} s)` : null;
      },

      getOverheadBadge() {
        if (lanternTimer <= 0) return null;
        return {
          icon: '🏮',
          color: '#ffd56b',
          trackColor: 'rgba(255, 213, 107, 0.22)',
          bgColor: 'rgba(34, 24, 12, 0.88)',
          textColor: '#fff5d1',
          ratio: lanternTimer / (lanternDuration || 9.0),
        };
      },

      renderUnderPlayer(ctx, context) {
        const settings = context.config.CAVE_BATS_SETTINGS || { lightRadius: 145, lanternRespawnDelay: 0 };
        const lantern = context.config.CAVE_LANTERN || { x: 2455, y: 825 };
        const t = context.game.elapsedVisualTime;

        // 1. Šiltas šviesos ratas aplink veikėją, kai žibintas dega
        if (lanternTimer > 0) {
          const p = context.player;
          const flicker = 0.94 + 0.06 * Math.sin(t * 15);
          const lowPulse = lanternTimer < 2.0 ? 0.65 + 0.35 * Math.sin(t * 14) : 1;
          const r = settings.lightRadius * flicker;

          ctx.save();
          const glow = ctx.createRadialGradient(p.x, p.y, 12, p.x, p.y, r);
          glow.addColorStop(0, `rgba(255, 232, 146, ${0.34 * lowPulse})`);
          glow.addColorStop(0.55, `rgba(248, 198, 86, ${0.18 * lowPulse})`);
          glow.addColorStop(1, 'rgba(248, 198, 86, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fill();

          ctx.setLineDash([8, 8]);
          ctx.strokeStyle = `rgba(255, 220, 120, ${0.42 * lowPulse})`;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }

        // 2. Olos žibintas prie įėjimo (aktyvus arba atsistatantis)
        ctx.save();
        ctx.translate(lantern.x, lantern.y);

        if (lanternAvailable) {
          const bob = Math.sin(t * 3.0) * 3;
          const pulse = 0.5 + 0.5 * Math.sin(t * 4.2);

          // Šilta auksinė aura
          const aura = ctx.createRadialGradient(0, bob, 4, 0, bob, 44);
          aura.addColorStop(0, `rgba(255, 224, 122, ${0.58 + pulse * 0.22})`);
          aura.addColorStop(0.6, 'rgba(245, 180, 62, 0.2)');
          aura.addColorStop(1, 'rgba(245, 180, 62, 0)');
          ctx.fillStyle = aura;
          ctx.beginPath();
          ctx.arc(0, bob, 44, 0, Math.PI * 2);
          ctx.fill();

          // Šešėlis
          ctx.fillStyle = 'rgba(4, 10, 18, 0.42)';
          ctx.beginPath();
          ctx.ellipse(0, 14, 11, 5, 0, 0, Math.PI * 2);
          ctx.fill();

          // Žibinto korpusas ir liepsna
          ctx.save();
          ctx.translate(0, bob);

          // Viršutinis lankelis
          ctx.strokeStyle = '#d9a441';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, -10, 5, Math.PI, 0);
          ctx.stroke();

          // Žibinto stiklas
          ctx.fillStyle = '#ffe58f';
          ctx.fillRect(-7, -8, 14, 16);
          ctx.strokeStyle = '#6b471b';
          ctx.lineWidth = 2;
          ctx.strokeRect(-7, -8, 14, 16);

          // Švytinti liepsnelė viduje
          ctx.fillStyle = '#fff9db';
          ctx.beginPath();
          ctx.ellipse(0, 0, 3.2, 5.2, 0, 0, Math.PI * 2);
          ctx.fill();

          // Stogelis ir pagrindas
          ctx.fillStyle = '#5c3c18';
          ctx.fillRect(-9, -10, 18, 3);
          ctx.fillRect(-9, 8, 18, 3);
          ctx.restore();
        } else {
          // Tuščias žibinto laikiklis, kol žibintas nešamas
          ctx.strokeStyle = 'rgba(255, 214, 112, 0.22)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, 14, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.restore();
      },

      renderOverPlayer(ctx, context) {
        const t = context.game.elapsedVisualTime;

        for (const bat of bats) {
          const flapSpeed = bat.frightened ? 24 : 13;
          const flap = Math.sin(t * flapSpeed + bat.phase);
          const wingY = flap * 8;

          ctx.save();
          ctx.translate(bat.x, bat.y);

          // Šešėlis ant olos grindų
          ctx.fillStyle = 'rgba(4, 8, 14, 0.42)';
          ctx.beginPath();
          ctx.ellipse(0, 15, 11, 4.5, 0, 0, Math.PI * 2);
          ctx.fill();

          // Sparnai
          ctx.fillStyle = bat.frightened ? '#4a3d66' : '#261e36';
          ctx.strokeStyle = bat.frightened ? '#b59ce8' : '#65518a';
          ctx.lineWidth = 1.4;

          // Kairysis sparnas
          ctx.beginPath();
          ctx.moveTo(-2, 0);
          ctx.quadraticCurveTo(-13, -10 + wingY, -21, -2 + wingY * 0.7);
          ctx.quadraticCurveTo(-14, 6 + wingY * 0.3, -2, 4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Dešinysis sparnas
          ctx.beginPath();
          ctx.moveTo(2, 0);
          ctx.quadraticCurveTo(13, -10 + wingY, 21, -2 + wingY * 0.7);
          ctx.quadraticCurveTo(14, 6 + wingY * 0.3, 2, 4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Kūnelis ir ausytės
          ctx.fillStyle = '#1b1526';
          ctx.beginPath();
          ctx.ellipse(0, 1, 6.5, 7.5, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.beginPath();
          ctx.moveTo(-4, -5);
          ctx.lineTo(-6, -11);
          ctx.lineTo(-1, -6);
          ctx.moveTo(4, -5);
          ctx.lineTo(6, -11);
          ctx.lineTo(1, -6);
          ctx.fill();

          // Švytinčios akytės (raudonos kai pavojingas, blyškiai geltonos kai išsigandęs šviesos)
          ctx.fillStyle = bat.frightened ? '#fff0a6' : '#ff5e6c';
          ctx.beginPath();
          ctx.arc(-2.4, -1, 1.5, 0, Math.PI * 2);
          ctx.arc(2.4, -1, 1.5, 0, Math.PI * 2);
          ctx.fill();

          if (bat.frightened) {
            ctx.fillStyle = '#ffe58f';
            ctx.font = '800 10px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'bottom';
            ctx.fillText('!', 0, -12);
          }

          ctx.restore();
        }
      },
    };
  }

  /**
   * 11 trukdis (gr. 12 d.) – Ledo kerai.
   * Užburto eglių miško eglės veikėjui priartėjus trumpam sustingsta į melsvą ledą
   * ir paleidžia aštrias ledo adatas (vėduokle), kurias galima apeiti arba peršokti
   * su Space. Kiekviena eglė po šūvio turi ~5.2 s atvėsimo laiką.
   */
  function createFrostPinesSabotage() {
    let pines = [];
    let needles = [];
    let statusTimer = 0;

    function buildForestPines(config) {
      const settings = (config && config.FROST_PINES_SETTINGS) || {};
      const bounds = settings.forestBounds || { x: 0, y: 0, w: 940, h: 820 };
      const obstacles = (config && config.OBSTACLES) || [];
      return obstacles
        .filter((obs) => obs.kind === 'pine' && isPointInRect(bounds, obs.x, obs.y, 0))
        .map((obs, idx) => ({
          id: `frost-pine-${idx}`,
          x: obs.x,
          y: obs.y,
          r: obs.r,
          state: 'idle', // 'idle' -> 'charging' -> 'cooldown'
          timer: 0,
          frozenTimer: 0,
          aimAngle: 0,
        }));
    }

    function hitsOtherObstacle(x, y, obstacles, sourcePine) {
      for (const obs of obstacles) {
        if (obs.kind === 'pine' && obs.x === sourcePine.x && obs.y === sourcePine.y) continue;
        if (obs.shape === 'circle') {
          if (Math.hypot(x - obs.x, y - obs.y) < obs.r) return true;
        } else if (obs.shape === 'rect') {
          if (x >= obs.x && x <= obs.x + obs.w && y >= obs.y && y <= obs.y + obs.h) return true;
        }
      }
      return false;
    }

    return {
      id: 'grinch-11-frost-pines',
      day: 12,
      name: 'Ledo kerai',
      shortDescription: 'Eglių miške praeinant pro eglę, ji sustingsta į ledą ir paleidžia aštrias ledo adatas.',
      enabled: true,

      init(context) {
        pines = buildForestPines(context && context.config);
        needles = [];
        statusTimer = 0;
      },

      reset(context) {
        pines = buildForestPines(context && context.config);
        needles = [];
        statusTimer = 0;
      },

      onDisable() {
        needles = [];
        statusTimer = 0;
        for (const pine of pines) {
          pine.state = 'idle';
          pine.timer = 0;
          pine.frozenTimer = 0;
        }
      },

      update(dt, context) {
        const settings = context.config.FROST_PINES_SETTINGS || {
          triggerExtraRadius: 96,
          chargeDuration: 0.65,
          frozenVisualDuration: 1.5,
          cooldownDuration: 5.2,
          needleCount: 3,
          needleSpreadRad: 0.34,
          needleSpeed: 245,
          needleMaxRange: 300,
          needleRadius: 7,
        };
        const player = context.player;
        const obstacles = context.config.OBSTACLES || [];

        if (pines.length === 0) {
          pines = buildForestPines(context.config);
        }

        if (statusTimer > 0) {
          statusTimer = Math.max(0, statusTimer - dt);
        }

        // 1. Atnaujiname užkerėtų eglių būsenas
        for (const pine of pines) {
          if (pine.frozenTimer > 0) {
            pine.frozenTimer = Math.max(0, pine.frozenTimer - dt);
          }

          if (pine.state === 'idle') {
            const dist = Math.hypot(player.x - pine.x, player.y - pine.y);
            if (dist <= pine.r + settings.triggerExtraRadius) {
              pine.state = 'charging';
              pine.timer = 0;
              pine.aimAngle = Math.atan2(player.y - pine.y, player.x - pine.x);
              statusTimer = 2.6;

              if (context.game && context.game.audio && typeof context.game.audio.playTone === 'function') {
                context.game.audio.playTone(1320, 0.09, 'sine', 0.032, 0);
                context.game.audio.playTone(1760, 0.11, 'triangle', 0.028, 0.04);
              }
            }
          } else if (pine.state === 'charging') {
            pine.timer += dt;
            // Švelniai seka kryptį pirmąją įkrovimo dalį, tada užfiksuoja, kad būtų sąžininga išvengti
            if (pine.timer < settings.chargeDuration * 0.55) {
              pine.aimAngle = Math.atan2(player.y - pine.y, player.x - pine.x);
            }

            if (pine.timer >= settings.chargeDuration) {
              pine.state = 'cooldown';
              pine.timer = settings.cooldownDuration;
              pine.frozenTimer = settings.frozenVisualDuration;

              const count = settings.needleCount || 3;
              const spread = settings.needleSpreadRad || 0.34;
              const half = (count - 1) / 2;

              for (let k = 0; k < count; k++) {
                const ang = pine.aimAngle + (k - half) * spread;
                const spawnDist = pine.r + 6;
                needles.push({
                  x: pine.x + Math.cos(ang) * spawnDist,
                  y: pine.y + Math.sin(ang) * spawnDist,
                  vx: Math.cos(ang) * settings.needleSpeed,
                  vy: Math.sin(ang) * settings.needleSpeed,
                  angle: ang,
                  traveled: 0,
                  maxRange: settings.needleMaxRange,
                  radius: settings.needleRadius,
                  sourcePine: pine,
                });
              }

              if (context.game && context.game.audio && typeof context.game.audio.playIcicleFall === 'function') {
                context.game.audio.playIcicleFall(0.72);
              }
            }
          } else if (pine.state === 'cooldown') {
            pine.timer -= dt;
            if (pine.timer <= 0) {
              pine.state = 'idle';
              pine.timer = 0;
            }
          }
        }

        // 2. Atnaujiname skriejančias ledo adatas
        for (let i = needles.length - 1; i >= 0; i--) {
          const n = needles[i];
          if (!n) continue;

          const stepX = n.vx * dt;
          const stepY = n.vy * dt;
          n.x += stepX;
          n.y += stepY;
          n.traveled += Math.hypot(stepX, stepY);

          // Jei pasiekė nuotolį ar atsitrenkė į kliūtį – adata sunyksta
          if (n.traveled >= n.maxRange || hitsOtherObstacle(n.x, n.y, obstacles, n.sourcePine)) {
            needles.splice(i, 1);
            continue;
          }

          // Šuolio metu (Space) veikėjas gali peršokti per ledo adatas
          const airborne = player.isJumping && (player.jumpHeight || 0) > 0.22;
          if (!airborne) {
            const dist = Math.hypot(player.x - n.x, player.y - n.y);
            if (dist <= n.radius + player.radius * 0.72) {
              needles.splice(i, 1);
              context.damagePlayer(1, 'Ledo adata');
              // Saugiklis, jei praradus 3-ią snaigę įvyko checkpoint respawn ir reset() išvalė masyvą
              if (needles.length === 0) return;
            }
          }
        }
      },

      getStatusLabel() {
        return statusTimer > 0 ? 'Ledo kerai' : null;
      },

      renderOverPlayer(ctx, context) {
        const settings = context.config.FROST_PINES_SETTINGS || {
          chargeDuration: 0.65,
          frozenVisualDuration: 1.5,
        };
        const t = context.game.elapsedVisualTime;

        // 1. Apledėjusių / užkerėtų eglių efektas virš įprastų eglių
        for (const pine of pines) {
          if (pine.state !== 'charging' && pine.frozenTimer <= 0) continue;

          let frostAlpha = 0;
          let chargeProgress = 0;
          if (pine.state === 'charging') {
            chargeProgress = Math.min(1, pine.timer / (settings.chargeDuration || 0.65));
            frostAlpha = 0.35 + chargeProgress * 0.65;
          } else {
            frostAlpha = Math.min(1, pine.frozenTimer / (settings.frozenVisualDuration || 1.5));
          }

          ctx.save();
          ctx.translate(pine.x, pine.y);

          // Besiplečiantis šalčio bangos žiedas įkrovimo metu
          if (pine.state === 'charging') {
            const ringR = pine.r + 6 + chargeProgress * 24;
            ctx.strokeStyle = `rgba(148, 232, 255, ${(1 - chargeProgress * 0.45) * 0.85})`;
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.arc(0, 0, ringR, 0, Math.PI * 2);
            ctx.stroke();

            // Krypties blyksnis į šūvio pusę
            const tipX = Math.cos(pine.aimAngle) * (pine.r + 14);
            const tipY = Math.sin(pine.aimAngle) * (pine.r + 14);
            ctx.strokeStyle = `rgba(210, 246, 255, ${0.45 + chargeProgress * 0.5})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(Math.cos(pine.aimAngle) * (pine.r * 0.5), Math.sin(pine.aimAngle) * (pine.r * 0.5));
            ctx.lineTo(tipX, tipY);
            ctx.stroke();
          }

          // Melsva ledo danga ant pačios eglės
          ctx.globalAlpha = frostAlpha;
          const iceGrad = ctx.createRadialGradient(-pine.r * 0.2, -pine.r * 0.25, 4, 0, 0, pine.r);
          iceGrad.addColorStop(0, '#eefaff');
          iceGrad.addColorStop(0.45, '#9ce0ff');
          iceGrad.addColorStop(1, '#3b88b5');
          ctx.fillStyle = iceGrad;
          ctx.beginPath();
          ctx.arc(0, 0, pine.r, 0, Math.PI * 2);
          ctx.fill();

          // Aštrūs kristaliniai ledo spinduliai ant eglės
          ctx.strokeStyle = 'rgba(235, 250, 255, 0.85)';
          ctx.lineWidth = 1.8;
          for (let s = 0; s < 6; s++) {
            const a = (Math.PI * 2 * s) / 6 + t * 0.25;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * (pine.r * 0.28), Math.sin(a) * (pine.r * 0.28));
            ctx.lineTo(Math.cos(a) * (pine.r * 0.94), Math.sin(a) * (pine.r * 0.94));
            ctx.stroke();
          }

          ctx.restore();
        }

        // 2. Skriejančios aštrios ledo adatos su šerkšno pėdsaku
        for (const n of needles) {
          ctx.save();
          ctx.translate(n.x, n.y);
          ctx.rotate(n.angle);

          // Ledinis pėdsakas už adatos
          const trail = ctx.createLinearGradient(-32, 0, 6, 0);
          trail.addColorStop(0, 'rgba(148, 226, 255, 0)');
          trail.addColorStop(1, 'rgba(186, 240, 255, 0.65)');
          ctx.strokeStyle = trail;
          ctx.lineWidth = 4;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-30, 0);
          ctx.lineTo(4, 0);
          ctx.stroke();

          // Aštri kristalinė ledo adata
          ctx.fillStyle = '#d6f5ff';
          ctx.beginPath();
          ctx.moveTo(13, 0); // aštrus smaigalys priekyje
          ctx.lineTo(-4, -4.5);
          ctx.lineTo(-10, 0);
          ctx.lineTo(-4, 4.5);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.2;
          ctx.stroke();

          ctx.restore();
        }
      },
    };
  }

  /**
   * 12 trukdis (gr. 13 d.) – Sargas su mįsle.
   * Sniego senis užtveria perėjimą į Griūvantį ledo tiltą ir užduoda kalėdinę mįslę.
   * Teisingai atsakius – pasitraukia ir atveria kelią; suklydus – grąžina į žaidimo pradžią.
   */
  function createRiddleGuardianSabotage() {
    let solved = false;
    let slideProgress = 0; // 0 = viduryje kelio, 1 = pasitraukęs į šoną
    let triggerCooldown = 0;
    let statusTimer = 0;
    let statusText = '';
    let flashTimer = 0;
    let flashDuration = 0.75;
    let burstParticles = [];
    let questionQueue = [];
    let lastQuestionId = null;
    let rewardClaimed = false;

    function refillQuestionQueue(questions) {
      const indices = questions.map((_, i) => i);
      for (let i = indices.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [indices[i], indices[j]] = [indices[j], indices[i]];
      }
      // Kad iškart nepasikartotų tas pats paskutinis klausimas
      if (indices.length > 1 && lastQuestionId && questions[indices[0]].id === lastQuestionId) {
        const first = indices.shift();
        indices.push(first);
      }
      questionQueue = indices;
    }

    function pickNextQuestion(questions) {
      if (!questions || !questions.length) return null;
      if (questionQueue.length === 0) {
        refillQuestionQueue(questions);
      }
      const nextIdx = questionQueue.shift();
      const q = questions[nextIdx];
      if (q) lastQuestionId = q.id;
      return q;
    }

    function spawnFrostBurst(x, y, color = '#b5e8ff') {
      for (let i = 0; i < 16; i++) {
        const ang = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.25;
        const spd = 40 + Math.random() * 95;
        burstParticles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          r: 2.5 + Math.random() * 3.5,
          life: 0.45 + Math.random() * 0.35,
          maxLife: 0.8,
          color,
        });
      }
    }

    function isPlayerNearBarrier(player, cfg) {
      const b = cfg.barrier;
      const margin = 28;
      const nearRect =
        player.x >= b.x - margin &&
        player.x <= b.x + b.w + margin &&
        player.y >= b.y - 6 &&
        player.y <= b.y + b.h + 6;
      if (nearRect) return true;
      const dist = Math.hypot(player.x - cfg.x, player.y - cfg.y);
      return dist <= (cfg.triggerRadius || 56);
    }

    function isPlayerFarEnoughToRearm(player, cfg) {
      const dist = Math.hypot(player.x - cfg.x, player.y - cfg.y);
      const rearmDist = cfg.rearmDistance || 1140;
      const eastX = cfg.rearmEastX || 3300;
      const southY = cfg.rearmSouthY || 1980;
      // Atsinaujina perėjus tiltą (x >= eastX), palikus mišką į pietus (y >= southY) arba nutolus >= rearmDist
      return player.x >= eastX || player.y >= southY || dist >= rearmDist;
    }

    return {
      id: 'grinch-12-riddle-guardian',
      day: 13,
      name: 'Sargas su mįsle',
      shortDescription:
        'Sniego senis užtveria perėjimą į ledo tiltą ir užduoda 12 Kalėdų mįslių; nutolus vėl užtveria kelią.',
      enabled: true,

      init(context) {
        const cfg = context.config.RIDDLE_GUARDIAN;
        solved = false;
        rewardClaimed = false;
        slideProgress = 0;
        triggerCooldown = 0;
        statusTimer = 0;
        statusText = '';
        flashTimer = 0;
        flashDuration = (cfg && cfg.flashDuration) || 0.75;
        burstParticles = [];
        questionQueue = [];
        lastQuestionId = null;
      },

      reset(context, reason) {
        if (context && typeof context.closeRiddleModal === 'function') {
          context.closeRiddleModal();
        }
        triggerCooldown = 0;
        flashTimer = 0;
        burstParticles = [];
        if (reason === 'restart') {
          solved = false;
          rewardClaimed = false;
          slideProgress = 0;
          statusTimer = 0;
          statusText = '';
          questionQueue = [];
          lastQuestionId = null;
        }
      },

      onDisable(context) {
        if (context && typeof context.closeRiddleModal === 'function') {
          context.closeRiddleModal();
        }
        triggerCooldown = 0;
        statusTimer = 0;
        statusText = '';
        flashTimer = 0;
        burstParticles = [];
      },

      getExtraObstacles(context) {
        if (solved) return [];
        const cfg = context.config.RIDDLE_GUARDIAN;
        if (!cfg || !cfg.barrier) return [];
        return [cfg.barrier];
      },

      getStatusLabel() {
        if (statusTimer > 0 && statusText) {
          return statusText;
        }
        return '';
      },

      update(dt, context) {
        const cfg = context.config.RIDDLE_GUARDIAN;
        if (!cfg) return;

        if (triggerCooldown > 0) {
          triggerCooldown = Math.max(0, triggerCooldown - dt);
        }
        if (statusTimer > 0) {
          statusTimer = Math.max(0, statusTimer - dt);
        }
        if (flashTimer > 0) {
          flashTimer = Math.max(0, flashTimer - dt);
        }

        // Sniego senio sklandus pasitraukimas į šoną išsprendus mįslę
        if (solved && slideProgress < 1) {
          slideProgress = Math.min(1, slideProgress + dt * 2.1);
        }

        // Šalčio / aukso dalelių atnaujinimas
        for (let i = burstParticles.length - 1; i >= 0; i--) {
          const p = burstParticles[i];
          p.life -= dt;
          if (p.life <= 0) {
            burstParticles.splice(i, 1);
            continue;
          }
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= 0.94;
          p.vy *= 0.94;
        }

        const player = context.player;

        // Jei žaidėjas nutolo pakankamai toli (perėjo tiltą arba paliko mišką), sargas vėl stoja į vietą
        if (solved) {
          if (isPlayerFarEnoughToRearm(player, cfg)) {
            solved = false;
            slideProgress = 0;
            triggerCooldown = 0;
          }
          return;
        }

        if (triggerCooldown > 0) return;

        if (!isPlayerNearBarrier(player, cfg)) return;

        const q = pickNextQuestion(cfg.questions);
        if (!q || typeof context.openRiddleModal !== 'function') return;

        const opened = context.openRiddleModal(q, (selectedIndex) => {
          if (selectedIndex === -1) {
            // Žaidėjas uždarė mįslės langą su ESC – trumpa pauzė ir atsitraukimas nuo užtvaros į tą pusę, iš kurios atėjo
            triggerCooldown = 1.2;
            if (cfg.barrier && player.x > cfg.barrier.x - 36 && player.x < cfg.barrier.x + cfg.barrier.w + 36) {
              const barrierMidX = cfg.barrier.x + cfg.barrier.w / 2;
              if (player.x >= barrierMidX) {
                player.x = cfg.barrier.x + cfg.barrier.w + 42;
              } else {
                player.x = Math.max(40, cfg.barrier.x - 42);
              }
            }
            return;
          }
          const isCorrect = selectedIndex === q.correctIndex;
          if (isCorrect) {
            solved = true;
            statusText = 'Sargas pasitraukė';
            statusTimer = 3.5;
            const pts = (context.config.SCORE_REWARDS && context.config.SCORE_REWARDS.riddle) || 40;
            const giveBonus = !rewardClaimed;
            if (giveBonus) {
              rewardClaimed = true;
              if (typeof context.addScore === 'function') {
                context.addScore(pts);
              }
            }
            spawnFrostBurst(cfg.x, cfg.y, '#ffe082');
            if (context.game && context.game.audio) {
              context.game.audio.playCollect();
            }
            context.showToast(
              giveBonus
                ? `„Teisingai!“ (+${pts} tšk.) Sniego senis pasitraukė ir atvėrė kelią per ledo tiltą.`
                : '„Teisingai!“ Sniego senis vėl pasitraukė ir atvėrė kelią per ledo tiltą.',
              'gold'
            );
          } else {
            // Neteisingas atsakymas – grąžiname veikėją į žaidimo pradžią
            const startPos = context.config.PLAYER_START;
            spawnFrostBurst(player.x, player.y, '#9fe4ff');

            player.x = startPos.x;
            player.y = startPos.y;
            player.vx = 0;
            player.vy = 0;
            player.isJumping = false;
            player.jumpTimer = 0;
            player.jumpCooldown = 0;
            player.jumpHeight = 0;

            if (context.game) {
              context.game.currentZone = context.game.findZoneAt(player.x, player.y);
              context.game.updateCamera(1);
              if (
                context.game.sabotageManager &&
                typeof context.game.sabotageManager.notifyPlayerTeleported === 'function'
              ) {
                context.game.sabotageManager.notifyPlayerTeleported(context);
              }
              context.game.updateHud();
              if (context.game.audio) {
                context.game.audio.playRespawn();
              }
            }

            spawnFrostBurst(startPos.x, startPos.y, '#b8ecff');
            triggerCooldown = cfg.wrongCooldown || 2.2;
            flashTimer = flashDuration;
            statusText = 'Grąžinta į pradžią';
            statusTimer = 3.8;
            context.showToast(
              'Neteisingas atsakymas! Sniego senis sugrąžino tave į žaidimo pradžią.',
              'warning'
            );
          }
        });

        if (opened && context.game && context.game.audio) {
          context.game.audio.playTone(460, 0.08, 'sine', 0.04, 0);
          context.game.audio.playTone(620, 0.1, 'triangle', 0.035, 0.06);
        }
      },

      renderOverPlayer(ctx, context) {
        const cfg = context.config.RIDDLE_GUARDIAN;
        if (!cfg) return;

        const t = context.game ? context.game.elapsedVisualTime : 0;
        const b = cfg.barrier;

        // 1. Užtvara per ledo tilto įėjimą (kol mįslė neišspręsta)
        if (!solved && b) {
          const postX = b.x + b.w / 2;
          const topY = b.y + 10;
          const botY = b.y + b.h - 10;

          ctx.save();

          // Švelnus melsvas užtvaros švytėjimas ant žemės
          const glowGrad = ctx.createLinearGradient(b.x, b.y, b.x + b.w, b.y);
          glowGrad.addColorStop(0, 'rgba(126, 206, 248, 0.06)');
          glowGrad.addColorStop(0.5, 'rgba(155, 224, 255, 0.22)');
          glowGrad.addColorStop(1, 'rgba(126, 206, 248, 0.06)');
          ctx.fillStyle = glowGrad;
          ctx.fillRect(b.x + 2, b.y + 4, b.w - 4, b.h - 8);

          // Šerkšnota virvė / užtvara tarp stulpelių
          ctx.strokeStyle = '#9fe4ff';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(postX, topY);
          ctx.lineTo(postX, botY);
          ctx.stroke();

          ctx.strokeStyle = '#d9534f';
          ctx.lineWidth = 2;
          ctx.setLineDash([7, 7]);
          ctx.beginPath();
          ctx.moveTo(postX, topY);
          ctx.lineTo(postX, botY);
          ctx.stroke();
          ctx.setLineDash([]);

          // Šoniniai apsnigti mediniai stulpeliai
          for (const py of [topY, botY]) {
            ctx.fillStyle = 'rgba(4, 12, 22, 0.45)';
            ctx.beginPath();
            ctx.ellipse(postX + 2, py + 4, 9, 5, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#5c4033';
            ctx.strokeStyle = '#c9e8fb';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(postX, py, 7, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Sniego kepurėlė ant stulpelio
            ctx.fillStyle = '#eef8ff';
            ctx.beginPath();
            ctx.arc(postX - 1, py - 2, 4, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.restore();
        }

        // 2. Sniego senio pozicija (pasitraukia į šoną išsprendus mįslę)
        const ease = 1 - Math.pow(1 - slideProgress, 3);
        const sx = cfg.x + (cfg.asideX - cfg.x) * ease;
        const sy = cfg.y + (cfg.asideY - cfg.y) * ease;
        const bob = Math.sin(t * 2.6) * 1.4;

        ctx.save();
        ctx.translate(sx, sy);

        // Šešėlis po sniego seniu
        ctx.fillStyle = 'rgba(4, 12, 22, 0.45)';
        ctx.beginPath();
        ctx.ellipse(2, 17, 20, 9, 0, 0, Math.PI * 2);
        ctx.fill();

        // Švelnus mįslės / pergalės švytėjimas po kojomis
        const auraGrad = ctx.createRadialGradient(0, 6, 4, 0, 6, 32);
        if (solved) {
          auraGrad.addColorStop(0, 'rgba(255, 224, 122, 0.25)');
          auraGrad.addColorStop(1, 'rgba(255, 224, 122, 0)');
        } else {
          const pulse = 0.24 + 0.08 * Math.sin(t * 3.8);
          auraGrad.addColorStop(0, `rgba(146, 220, 255, ${pulse})`);
          auraGrad.addColorStop(1, 'rgba(146, 220, 255, 0)');
        }
        ctx.fillStyle = auraGrad;
        ctx.beginPath();
        ctx.arc(0, 6, 32, 0, Math.PI * 2);
        ctx.fill();

        ctx.translate(0, bob);

        // Šakų rankos (kai išspręsta – linksmai moja)
        ctx.strokeStyle = '#6b4730';
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        const wave = solved ? Math.sin(t * 7) * 5 : 0;

        // Kairė ranka
        ctx.beginPath();
        ctx.moveTo(-12, -2);
        ctx.lineTo(-24, solved ? -14 + wave : -6);
        ctx.moveTo(-21, solved ? -11 + wave : -5);
        ctx.lineTo(-26, solved ? -18 + wave : -11);
        ctx.stroke();

        // Dešinė ranka (laiko mažą medinę lazdą su žibintu)
        ctx.beginPath();
        ctx.moveTo(12, -2);
        ctx.lineTo(22, solved ? -12 - wave : -5);
        ctx.stroke();

        if (!solved) {
          // Sargo lazda
          ctx.strokeStyle = '#7c5338';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(22, -16);
          ctx.lineTo(22, 16);
          ctx.stroke();

          // Mažas auksinis žibintas ant lazdos viršaus
          ctx.fillStyle = '#ffe082';
          ctx.beginPath();
          ctx.arc(22, -18, 4.2, 0, Math.PI * 2);
          ctx.fill();
        }

        // Apatinis sniego rutulys
        const lowerGrad = ctx.createRadialGradient(-4, 4, 2, 0, 8, 17);
        lowerGrad.addColorStop(0, '#ffffff');
        lowerGrad.addColorStop(0.7, '#d8eefa');
        lowerGrad.addColorStop(1, '#8fb8d4');
        ctx.fillStyle = lowerGrad;
        ctx.beginPath();
        ctx.arc(0, 8, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Vidurinis sniego rutulys
        const midGrad = ctx.createRadialGradient(-3, -6, 2, 0, -3, 13);
        midGrad.addColorStop(0, '#ffffff');
        midGrad.addColorStop(0.72, '#ddf1fc');
        midGrad.addColorStop(1, '#98c0db');
        ctx.fillStyle = midGrad;
        ctx.beginPath();
        ctx.arc(0, -3, 12.5, 0, Math.PI * 2);
        ctx.fill();

        // Anglies sagutės
        ctx.fillStyle = '#1b2634';
        ctx.beginPath();
        ctx.arc(0, -4, 2, 0, Math.PI * 2);
        ctx.arc(0, 2, 2, 0, Math.PI * 2);
        ctx.arc(0, 8, 2, 0, Math.PI * 2);
        ctx.fill();

        // Raudonas šalikas
        ctx.fillStyle = '#d64545';
        ctx.beginPath();
        ctx.roundRect(-10.5, -13, 21, 5.5, 2.5);
        ctx.fill();
        // Šaliko uodegėlė
        ctx.beginPath();
        ctx.roundRect(4, -9, 5, 11, 2);
        ctx.fill();

        // Galva
        const headGrad = ctx.createRadialGradient(-3, -21, 1.5, 0, -18, 10);
        headGrad.addColorStop(0, '#ffffff');
        headGrad.addColorStop(0.75, '#e2f4ff');
        headGrad.addColorStop(1, '#a0c8e2');
        ctx.fillStyle = headGrad;
        ctx.beginPath();
        ctx.arc(0, -18, 9.5, 0, Math.PI * 2);
        ctx.fill();

        // Akys
        ctx.fillStyle = '#141e2a';
        ctx.beginPath();
        ctx.arc(-3.2, -20, 1.5, 0, Math.PI * 2);
        ctx.arc(3.2, -20, 1.5, 0, Math.PI * 2);
        ctx.fill();

        // Morkinė nosis (nukreipta į vakarus – pasitinkant žaidėją)
        ctx.fillStyle = '#f58426';
        ctx.beginPath();
        ctx.moveTo(0, -18.5);
        ctx.lineTo(-9.5, -16.5);
        ctx.lineTo(0, -15);
        ctx.closePath();
        ctx.fill();

        // Cilindro skrybėlė su auksine juostele
        ctx.fillStyle = '#1d2734';
        ctx.beginPath();
        ctx.ellipse(0, -26.5, 11, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(-6.8, -37, 13.6, 11);
        ctx.fillStyle = '#f0c259';
        ctx.fillRect(-6.8, -29.2, 13.6, 2.6);

        // Virš skrybėlės subtilus pulsuojantis „?“ ženklas (kol mįslė neišspręsta)
        if (!solved) {
          const badgeY = -49 + Math.sin(t * 4.2) * 2.5;
          ctx.fillStyle = 'rgba(13, 27, 42, 0.85)';
          ctx.strokeStyle = '#9fe4ff';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(0, badgeY, 9.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#ffe082';
          ctx.font = '800 12px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('?', 0, badgeY + 0.5);
        }

        ctx.restore();

        // 3. Dalelių efektai (sėkmės arba grąžinimo į pradžią)
        for (const p of burstParticles) {
          const alpha = Math.max(0, p.life / p.maxLife);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      },

      renderScreenOverlay(ctx) {
        if (flashTimer <= 0) return;
        const alpha = Math.min(1, flashTimer / flashDuration) * 0.34;
        ctx.save();
        ctx.fillStyle = `rgba(150, 224, 255, ${alpha})`;
        ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        ctx.restore();
      },
    };
  }

  /**
   * 13 trukdis (gr. 14 d.) – Pikti pingvinai.
   * Kalėdų Senelis per Kalėdas pamiršo pingvinus: Užšalusio ežero zonoje ir ant
   * Griūvančio ledo tilto pikti pingvinai vejasi ir puola veikėją (-1 snaigė), kol
   * šis neatiduoda jiems 50 taškų dovanos (klavišu E arba mygtuku). Išėjus iš zonos
   * dovanos anuliuojasi ir sugrįžus pingvinai vėl prašo dovanų.
   */
  function createAngryPenguinsSabotage() {
    let penguins = [];
    let appeasedPenguins = {};
    let promptShown = false;
    let statusTimer = 0;
    let statusText = '';
    let sparkles = [];

    function spawnPenguins(config) {
      const list = config.ANGRY_PENGUINS || [];
      const defaultGuard =
        (config.ANGRY_PENGUINS_SETTINGS && config.ANGRY_PENGUINS_SETTINGS.defaultGuardRadius) || 240;
      return list.map((p) => ({
        id: p.id,
        zoneId: p.zoneId || 'frozen_lake',
        homeX: p.x,
        homeY: p.y,
        x: p.x,
        y: p.y,
        patrolRx: p.patrolRx || 34,
        patrolRy: p.patrolRy || 22,
        guardRadius: p.guardRadius || defaultGuard,
        phase: p.phase || 0,
        facingX: -1,
        waddle: p.phase || 0,
        chasing: false,
      }));
    }

    function isPenguinAppeased(penguinId) {
      return Boolean(appeasedPenguins[penguinId]);
    }

    function getZoneMoveBounds(zoneId, config) {
      if (zoneId === 'ice_bridge') {
        const bridge = (config.TERRAIN_FEATURES || []).find((f) => f.type === 'bridge');
        if (bridge) {
          return {
            minX: bridge.x + 115,
            maxX: bridge.x + bridge.w - 55,
            minY: bridge.y + 22,
            maxY: bridge.y + bridge.h - 22,
          };
        }
        return { minX: 1500, maxX: 2145, minY: 732, maxY: 828 };
      }
      const lakeZone = (config.ZONES || []).find((z) => z.id === 'frozen_lake');
      const b = lakeZone ? lakeZone.bounds : { x: 1280, y: 1140, w: 2020, h: 1060 };
      return {
        minX: b.x + 230,
        maxX: b.x + b.w - 210,
        minY: b.y + 150,
        maxY: b.y + b.h - 190,
      };
    }

    function isPlayerInZoneBounds(player, zoneId, config, margin = 0) {
      const zone = (config.ZONES || []).find((z) => z.id === zoneId);
      if (!zone) return false;
      const b = zone.bounds;
      return (
        player.x >= b.x - margin &&
        player.x <= b.x + b.w + margin &&
        player.y >= b.y - margin &&
        player.y <= b.y + b.h + margin
      );
    }

    function spawnGiftSparkles(x, y) {
      const colors = ['#ffe082', '#ff7b7b', '#8cf0ac', '#ffffff'];
      for (let i = 0; i < 14; i++) {
        const ang = (Math.PI * 2 * i) / 14 + (Math.random() - 0.5) * 0.25;
        const spd = 38 + Math.random() * 78;
        sparkles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 12,
          r: 2.2 + Math.random() * 2.6,
          life: 0.5 + Math.random() * 0.45,
          maxLife: 0.95,
          color: colors[i % colors.length],
        });
      }
    }

    function tryGiveGift(context, targetPenguinId) {
      if (!targetPenguinId || isPenguinAppeased(targetPenguinId)) return;
      const settings = context.config.ANGRY_PENGUINS_SETTINGS || { giftCost: 50 };
      const cost = settings.giftCost || 50;
      const currentScore = typeof context.getScore === 'function' ? context.getScore() : 0;

      if (currentScore < cost) {
        const missing = cost - currentScore;
        if (context.game && context.game.audio) {
          context.game.audio.playTone(220, 0.1, 'triangle', 0.04, 0);
        }
        context.showToast(
          `Nepakanka taškų dovanai! Reikia ${cost} tšk. (turi ${currentScore}, trūksta ${missing}). Surink dovanėlių arba šukių.`,
          'warning'
        );
        return;
      }

      const spent = typeof context.spendScore === 'function' ? context.spendScore(cost) : false;
      if (!spent) return;

      appeasedPenguins[targetPenguinId] = true;
      promptShown = false;
      statusText = 'Pingvinas nurimo';
      statusTimer = 3.5;
      if (typeof context.setActionPrompt === 'function') {
        context.setActionPrompt(null);
      }

      const targetPen = penguins.find((p) => p.id === targetPenguinId);
      if (targetPen) {
        targetPen.chasing = false;
        spawnGiftSparkles(targetPen.x, targetPen.y);
      }

      if (context.game && context.game.audio) {
        context.game.audio.playCheckpoint();
      }
      const zoneMsg =
        targetPen && targetPen.zoneId === 'ice_bridge'
          ? 'šis tilto pingvinas nurimo ir leidžia saugiai pereiti.'
          : 'šis pingvinas nurimo ir leidžia praeiti (palikus ežerą vėl prašys dovanos).';
      context.showToast(`„Ačiū už dovaną!“ Atidavei ${cost} tšk. – ${zoneMsg}`, 'gold');
    }

    return {
      id: 'grinch-13-angry-penguins',
      day: 14,
      name: 'Pikti pingvinai',
      shortDescription:
        'Kiekvienas pingvinas saugo savo spindulį ir prašo atskiros 50 tšk. dovanos (E) – galima ir pabėgti.',
      enabled: true,

      init(context) {
        penguins = spawnPenguins(context.config);
        appeasedPenguins = {};
        promptShown = false;
        statusTimer = 0;
        statusText = '';
        sparkles = [];
        if (typeof context.setActionPrompt === 'function') {
          context.setActionPrompt(null);
        }
      },

      reset(context, reason) {
        penguins = spawnPenguins(context.config);
        promptShown = false;
        sparkles = [];
        if (typeof context.setActionPrompt === 'function') {
          context.setActionPrompt(null);
        }
        if (reason === 'restart') {
          appeasedPenguins = {};
          statusTimer = 0;
          statusText = '';
        }
      },

      onDisable(context) {
        promptShown = false;
        statusTimer = 0;
        statusText = '';
        sparkles = [];
        if (typeof context.setActionPrompt === 'function') {
          context.setActionPrompt(null);
        }
      },

      getStatusLabel() {
        if (statusTimer > 0 && statusText) {
          return statusText;
        }
        if (promptShown) {
          return '🐧 Piktas pingvinas (E – dovana)';
        }
        return null;
      },

      update(dt, context) {
        const settings = context.config.ANGRY_PENGUINS_SETTINGS || {
          giftCost: 50,
          interactRadius: 195,
          defaultGuardRadius: 240,
          penguinRadius: 15,
          patrolSpeed: 1.15,
          chaseSpeed: 88,
        };
        const player = context.player;
        const t = context.game ? context.game.elapsedVisualTime : 0;

        if (statusTimer > 0) {
          statusTimer = Math.max(0, statusTimer - dt);
        }

        // Dalelių atnaujinimas
        for (let i = sparkles.length - 1; i >= 0; i--) {
          const sp = sparkles[i];
          sp.life -= dt;
          if (sp.life <= 0) {
            sparkles.splice(i, 1);
            continue;
          }
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.vx *= 0.94;
          sp.vy *= 0.94;
        }

        // Išėjus iš pingvino zonos (su 40 px buferiu), jo dovana anuliuojasi
        for (const pen of penguins) {
          if (appeasedPenguins[pen.id] && !isPlayerInZoneBounds(player, pen.zoneId, context.config, 40)) {
            appeasedPenguins[pen.id] = false;
          }
        }

        let nearestAngryDist = Infinity;
        let nearestAngryPenId = null;

        for (const pen of penguins) {
          const appeased = isPenguinAppeased(pen.id);
          const bounds = getZoneMoveBounds(pen.zoneId, context.config);
          const guardR = pen.guardRadius || settings.defaultGuardRadius || 240;

          const patrolX = pen.homeX + Math.cos(t * settings.patrolSpeed + pen.phase) * pen.patrolRx;
          const patrolY = pen.homeY + Math.sin(t * settings.patrolSpeed * 1.15 + pen.phase) * pen.patrolRy;

          const distPlayerHome = Math.hypot(player.x - pen.homeX, player.y - pen.homeY);
          const dxP = player.x - pen.x;
          const dyP = player.y - pen.y;
          const distP = Math.hypot(dxP, dyP) || 0.001;

          if (!appeased && distP < nearestAngryDist) {
            nearestAngryDist = distP;
            nearestAngryPenId = pen.id;
          }

          // Pingvinas vejasi TIK kol žaidėjas yra jo prižiūrimos zonos spindulyje (guardR)
          if (!appeased && distPlayerHome <= guardR) {
            pen.chasing = true;
            pen.x += (dxP / distP) * settings.chaseSpeed * dt;
            pen.y += (dyP / distP) * settings.chaseSpeed * dt;
            if (Math.abs(dxP) > 1) pen.facingX = dxP >= 0 ? 1 : -1;
            pen.waddle += dt * 9.5;
          } else {
            pen.chasing = false;
            const toX = patrolX - pen.x;
            const toY = patrolY - pen.y;
            pen.x += toX * Math.min(1, dt * 2.8);
            pen.y += toY * Math.min(1, dt * 2.8);
            if (Math.abs(toX) > 1) pen.facingX = toX >= 0 ? 1 : -1;
            pen.waddle += dt * (appeased ? 4.5 : 6.0);
          }

          // Pingvinas niekada neišeina už savo prižiūrimos zonos spindulio ribos
          const maxOffset = Math.max(20, guardR - 10);
          const ldx = pen.x - pen.homeX;
          const ldy = pen.y - pen.homeY;
          const ldist = Math.hypot(ldx, ldy);
          if (ldist > maxOffset) {
            pen.x = pen.homeX + (ldx / ldist) * maxOffset;
            pen.y = pen.homeY + (ldy / ldist) * maxOffset;
          }
          pen.x = Math.max(bounds.minX, Math.min(bounds.maxX, pen.x));
          pen.y = Math.max(bounds.minY, Math.min(bounds.maxY, pen.y));

          // Žala tik kol šiam pingvinui dovana neatiduota
          if (!appeased) {
            const hitDist = Math.hypot(player.x - pen.x, player.y - pen.y);
            if (hitDist <= settings.penguinRadius + player.radius * 0.78) {
              const livesBefore = context.lives;
              const hit = context.damagePlayer(1, 'Piktas pingvinas');
              if (hit && livesBefore <= 1) {
                return;
              }
            }
          }
        }

        // Dovanos atidavimo mygtukas / sąveikos užuomina, kai priartėjama prie konkretaus pikto pingvino
        if (nearestAngryPenId && nearestAngryDist <= settings.interactRadius) {
          promptShown = true;
          const cost = settings.giftCost || 50;
          const currentScore = typeof context.getScore === 'function' ? context.getScore() : 0;
          const canAfford = currentScore >= cost;
          const targetId = nearestAngryPenId;
          if (typeof context.setActionPrompt === 'function') {
            context.setActionPrompt({
              label: canAfford
                ? `🎁 Atiduoti dovaną pingvinui (-${cost} tšk.)`
                : `🎁 Dovanai pingvinui reikia ${cost} tšk. (turi ${currentScore})`,
              key: 'E',
              insufficient: !canAfford,
              onTrigger: () => tryGiveGift(context, targetId),
            });
          }
        } else if (promptShown) {
          promptShown = false;
          if (typeof context.setActionPrompt === 'function') {
            context.setActionPrompt(null);
          }
        }
      },

      renderUnderPlayer(ctx, context) {
        const t = context.game ? context.game.elapsedVisualTime : 0;
        const pulse = 0.5 + 0.5 * Math.sin(t * 2.6);

        // Subtilus punktyrinis kiekvieno pikto pingvino prižiūrimos zonos žiedas (be teksto etikečių)
        for (const pen of penguins) {
          if (isPenguinAppeased(pen.id)) continue;
          const guardR = pen.guardRadius || 240;
          ctx.save();
          ctx.strokeStyle = pen.chasing
            ? `rgba(255, 118, 118, ${0.38 + pulse * 0.18})`
            : 'rgba(180, 224, 255, 0.22)';
          ctx.lineWidth = pen.chasing ? 2.2 : 1.5;
          ctx.setLineDash([8, 10]);
          ctx.beginPath();
          ctx.arc(pen.homeX, pen.homeY, guardR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
      },

      renderOverPlayer(ctx, context) {
        const t = context.game ? context.game.elapsedVisualTime : 0;

        for (const pen of penguins) {
          const appeased = isPenguinAppeased(pen.id);
          const waddleTilt = Math.sin(pen.waddle) * (pen.chasing ? 0.16 : 0.08);
          const hop = Math.abs(Math.sin(pen.waddle)) * (pen.chasing ? 3.2 : 1.5);

          ctx.save();
          ctx.translate(pen.x, pen.y);

          // Šešėlis ant ledo
          ctx.fillStyle = 'rgba(5, 14, 26, 0.42)';
          ctx.beginPath();
          ctx.ellipse(0, 12, 13, 5.5, 0, 0, Math.PI * 2);
          ctx.fill();

          // Jei nuramintas – šalia padėta maža kalėdinė dovanėlė
          if (appeased) {
            ctx.save();
            ctx.translate(16, 6);
            ctx.fillStyle = '#e05353';
            ctx.fillRect(-5.5, -5, 11, 10);
            ctx.fillStyle = '#ffd966';
            ctx.fillRect(-1.3, -5, 2.6, 10);
            ctx.fillRect(-5.5, -1.3, 11, 2.6);
            ctx.restore();
          }

          ctx.translate(0, -hop);
          ctx.rotate(waddleTilt);
          if (pen.facingX < 0) {
            ctx.scale(-1, 1);
          }

          // Oranžinės letenėlės
          ctx.fillStyle = '#f28c28';
          ctx.beginPath();
          ctx.ellipse(-4.5, 10.5, 4.2, 2.2, 0, 0, Math.PI * 2);
          ctx.ellipse(4.5, 10.5, 4.2, 2.2, 0, 0, Math.PI * 2);
          ctx.fill();

          // Plasnojantys sparneliai
          const flap = Math.sin(pen.waddle * 1.4) * (pen.chasing ? 0.45 : 0.18);
          ctx.fillStyle = '#182433';
          ctx.save();
          ctx.translate(-10, -1);
          ctx.rotate(-0.35 - flap);
          ctx.beginPath();
          ctx.ellipse(0, 3, 3.4, 8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          ctx.save();
          ctx.translate(10, -1);
          ctx.rotate(0.35 + flap);
          ctx.beginPath();
          ctx.ellipse(0, 3, 3.4, 8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Kūnas (tamsiai mėlynas / juodas)
          ctx.fillStyle = '#1b2838';
          ctx.beginPath();
          ctx.ellipse(0, 0, 11, 13, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(182, 218, 245, 0.35)';
          ctx.lineWidth = 1.1;
          ctx.stroke();

          // Baltas pilvukas
          ctx.fillStyle = '#eef6fc';
          ctx.beginPath();
          ctx.ellipse(1.5, 2, 7.2, 9.2, 0, 0, Math.PI * 2);
          ctx.fill();

          // Galva
          ctx.fillStyle = '#1b2838';
          ctx.beginPath();
          ctx.arc(0, -10.5, 8.2, 0, Math.PI * 2);
          ctx.fill();

          // Balti skruostukai
          ctx.fillStyle = '#eef6fc';
          ctx.beginPath();
          ctx.arc(2.2, -9.8, 5.2, 0, Math.PI * 2);
          ctx.fill();

          // Oranžinis snapelis
          ctx.fillStyle = '#f59227';
          ctx.beginPath();
          ctx.moveTo(6.5, -11.5);
          ctx.lineTo(13, -9.5);
          ctx.lineTo(6.5, -7.8);
          ctx.closePath();
          ctx.fill();

          if (!appeased) {
            // Pikta akis + surauktas antakis
            ctx.fillStyle = '#101822';
            ctx.beginPath();
            ctx.arc(3.8, -11.2, 1.5, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = '#d9383a';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(0.8, -14.4);
            ctx.lineTo(6.4, -12.6);
            ctx.stroke();

            // Virš galvos subtilus pykčio ženklas (kai vejasi)
            if (pen.chasing) {
              const pulse = 0.75 + 0.25 * Math.sin(t * 10 + pen.phase);
              ctx.save();
              ctx.scale(pen.facingX < 0 ? -1 : 1, 1);
              ctx.fillStyle = `rgba(255, 92, 92, ${pulse})`;
              ctx.beginPath();
              ctx.arc(0, -24, 3.2, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
          } else {
            // Linksma, nurimusi akytė (lankelis)
            ctx.strokeStyle = '#182433';
            ctx.lineWidth = 1.7;
            ctx.beginPath();
            ctx.arc(3.8, -10.6, 2.2, Math.PI * 1.1, Math.PI * 1.9);
            ctx.stroke();
          }

          ctx.restore();
        }

        // Šventinės kibirkštėlės atidavus dovaną
        for (const sp of sparkles) {
          const alpha = Math.max(0, sp.life / sp.maxLife);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = sp.color;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      },
    };
  }

  /**
   * 14 trukdis (gr. 15 d.) – Grinčo juokas.
   * Priartėjus prie Grinčo olos ir jos viduje Grinčas bangomis garsiai juokiasi:
   * iš dangaus krenta didelės žalios „CHA“ („CHA CHA CHA“) raidės, kurios pataikiusios
   * atima 1 snaigę ir kelias sekundes blokuoja kelią kaip peršokamos (Space) arba apeinamos kliūtys.
   */
  function createGrinchLaughSabotage() {
    let letters = [];
    let pendingDrops = [];
    let dustParticles = [];
    let waveTimer = 1.5;
    let wasInArea = false;
    let statusTimer = 0;

    function randomBetween(min, max) {
      return min + Math.random() * (max - min);
    }

    function isInActiveArea(player, settings) {
      const b = settings.activeBounds || { x: 1850, y: 80, w: 1390, h: 1180 };
      return (
        player.x >= b.x &&
        player.x <= b.x + b.w &&
        player.y >= b.y &&
        player.y <= b.y + b.h
      );
    }

    function isSpotBlocked(x, y, bw, bh, config, safeCpR) {
      const halfW = bw / 2;
      const halfH = bh / 2;

      // Saugome kontrolinius taškus
      for (const cp of config.CHECKPOINTS || []) {
        if (Math.hypot(x - cp.x, y - cp.y) < safeCpR) {
          return true;
        }
      }

      // Neleidžiame kristi tiesiai į sienas, kolonas ar uolas
      for (const obs of config.OBSTACLES || []) {
        if (obs.shape === 'rect') {
          if (
            x + halfW > obs.x - 6 &&
            x - halfW < obs.x + obs.w + 6 &&
            y + halfH > obs.y - 6 &&
            y - halfH < obs.y + obs.h + 6
          ) {
            return true;
          }
        } else if (obs.shape === 'circle') {
          const cx = Math.max(x - halfW, Math.min(obs.x, x + halfW));
          const cy = Math.max(y - halfH, Math.min(obs.y, y + halfH));
          if (Math.hypot(obs.x - cx, obs.y - cy) < obs.r + 6) {
            return true;
          }
        }
      }

      // Vengiame dviejų „CHA“ raidžių kritimo viena ant kitos
      for (const l of letters) {
        if (Math.hypot(x - l.x, y - l.y) < 76) {
          return true;
        }
      }

      return false;
    }

    function pickLandingSpot(indexInWave, player, config, settings) {
      const b = settings.activeBounds || { x: 1850, y: 80, w: 1390, h: 1180 };
      const bw = settings.blockWidth || 74;
      const bh = settings.blockHeight || 34;
      const safeCpR = settings.safeCheckpointRadius || 85;

      const minDist = indexInWave === 0 ? 38 : 85;
      const maxDist = indexInWave === 0 ? 115 : 225;

      for (let attempt = 0; attempt < 24; attempt++) {
        const angle = Math.random() * Math.PI * 2;
        const dist = randomBetween(minDist, maxDist);
        const tx = Math.max(b.x + 50, Math.min(b.x + b.w - 50, player.x + Math.cos(angle) * dist));
        const ty = Math.max(b.y + 45, Math.min(b.y + b.h - 45, player.y + Math.sin(angle) * dist));
        if (!isSpotBlocked(tx, ty, bw, bh, config, safeCpR)) {
          return { x: tx, y: ty };
        }
      }
      return null;
    }

    function spawnDust(x, y) {
      for (let i = 0; i < 12; i++) {
        const ang = (Math.PI * 2 * i) / 12 + (Math.random() - 0.5) * 0.3;
        const spd = 34 + Math.random() * 68;
        dustParticles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd * 0.65,
          r: 2.5 + Math.random() * 3,
          life: 0.4 + Math.random() * 0.3,
          maxLife: 0.7,
        });
      }
    }

    return {
      id: 'grinch-14-grinch-laugh',
      day: 15,
      name: 'Grinčo juokas',
      shortDescription:
        'Prie olos ir jos viduje Grinčo juokas numeta iš dangaus dideles „CHA“ raides-kliūtis.',
      enabled: true,

      init(context) {
        const settings = context.config.GRINCH_LAUGH_SETTINGS || {};
        letters = [];
        pendingDrops = [];
        dustParticles = [];
        waveTimer = settings.initialWaveDelay || 1.5;
        wasInArea = false;
        statusTimer = 0;
      },

      reset(context) {
        const settings = context.config.GRINCH_LAUGH_SETTINGS || {};
        letters = [];
        pendingDrops = [];
        dustParticles = [];
        waveTimer = settings.initialWaveDelay || 1.5;
        wasInArea = false;
        statusTimer = 0;
        if (context && context.game && context.game.audio && typeof context.game.audio.stopGrinchLaugh === 'function') {
          context.game.audio.stopGrinchLaugh();
        }
      },

      onDisable(context) {
        letters = [];
        pendingDrops = [];
        dustParticles = [];
        wasInArea = false;
        statusTimer = 0;
        if (context && context.game && context.game.audio && typeof context.game.audio.stopGrinchLaugh === 'function') {
          context.game.audio.stopGrinchLaugh();
        }
      },

      getExtraObstacles() {
        const list = [];
        for (const l of letters) {
          if (l.state !== 'landed') continue;
          list.push({
            shape: 'rect',
            jumpable: true,
            x: l.x - l.w / 2,
            y: l.y - l.h / 2,
            w: l.w,
            h: l.h,
          });
        }
        return list;
      },

      getStatusLabel() {
        if (statusTimer > 0) {
          return 'Grinčo juokas (CHA CHA CHA)';
        }
        return null;
      },

      update(dt, context) {
        const settings = context.config.GRINCH_LAUGH_SETTINGS || {
          activeBounds: { x: 1850, y: 80, w: 1390, h: 1180 },
          initialWaveDelay: 1.5,
          waveIntervalMin: 5.4,
          waveIntervalMax: 7.4,
          staggerDelay: 0.36,
          fallDuration: 0.88,
          stayDuration: 4.6,
          fadeDuration: 0.7,
          blockWidth: 74,
          blockHeight: 34,
        };
        const player = context.player;

        if (statusTimer > 0) {
          statusTimer = Math.max(0, statusTimer - dt);
        }

        // Dulkių dalelių atnaujinimas
        for (let i = dustParticles.length - 1; i >= 0; i--) {
          const p = dustParticles[i];
          p.life -= dt;
          if (p.life <= 0) {
            dustParticles.splice(i, 1);
            continue;
          }
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= 0.92;
          p.vy *= 0.92;
        }

        const finale =
          context.game && context.game.sabotageManager
            ? context.game.sabotageManager.getCaveFinaleState()
            : { active: false, surging: false, calmed: false };
        if (finale.calmed) {
          letters = [];
          pendingDrops = [];
          statusTimer = 0;
          return;
        }

        const inArea = isInActiveArea(player, settings);
        if (inArea && !wasInArea) {
          waveTimer = Math.min(waveTimer, settings.initialWaveDelay || 1.5);
        }
        wasInArea = inArea;

        // Naujos „CHA CHA CHA“ juoko bangos paleidimas, kai veikėjas prie olos ar oloje
        if (inArea) {
          const laughRate = finale.active && finale.surging ? 1.35 : 1.0;
          waveTimer -= dt * laughRate;
          if (waveTimer <= 0) {
            waveTimer = randomBetween(settings.waveIntervalMin || 5.4, settings.waveIntervalMax || 7.4);
            statusTimer = 3.2;

            const stagger = settings.staggerDelay || 0.36;
            for (let k = 0; k < 3; k++) {
              pendingDrops.push({
                delay: k * stagger,
                indexInWave: k,
              });
            }

            if (context.game && context.game.audio && typeof context.game.audio.playGrinchLaugh === 'function') {
              context.game.audio.playGrinchLaugh();
            }
            context.showToast(
              '„CHA CHA CHA!“ Grinčo juokas aidi iš olos – saugokis krentančių raidžių!',
              'warning'
            );
          }
        }

        // Išskaidytas 3 raidžių paleidimas („CHA“ – „CHA“ – „CHA“)
        for (let i = pendingDrops.length - 1; i >= 0; i--) {
          const drop = pendingDrops[i];
          drop.delay -= dt;
          if (drop.delay <= 0) {
            pendingDrops.splice(i, 1);
            const spot = pickLandingSpot(drop.indexInWave, player, context.config, settings);
            if (spot) {
              letters.push({
                x: spot.x,
                y: spot.y,
                w: settings.blockWidth || 74,
                h: settings.blockHeight || 34,
                state: 'falling',
                timer: 0,
                fallDuration: settings.fallDuration || 0.88,
                stayDuration: settings.stayDuration || 4.6,
                fadeDuration: settings.fadeDuration || 0.7,
                tilt: (Math.random() - 0.5) * 0.16,
              });
            }
          }
        }

        // Krentančių ir nukritusių „CHA“ raidžių būsenos
        for (let i = letters.length - 1; i >= 0; i--) {
          const l = letters[i];
          if (!l) continue;
          l.timer += dt;

          if (l.state === 'falling') {
            if (l.timer >= l.fallDuration) {
              l.state = 'landed';
              l.timer = 0;
              spawnDust(l.x, l.y);

              // Jei raidė nukrenta tiesiai ant stovinčio (nešokančio) veikėjo – atima 1 snaigę
              const airborne = player.isJumping && (player.jumpHeight || 0) > 0.25;
              if (!airborne) {
                const cx = Math.max(l.x - l.w / 2, Math.min(player.x, l.x + l.w / 2));
                const cy = Math.max(l.y - l.h / 2, Math.min(player.y, l.y + l.h / 2));
                if (Math.hypot(player.x - cx, player.y - cy) < player.radius + 4) {
                  context.damagePlayer(1, 'Grinčo juokas (CHA)');
                  if (letters.length === 0) return;
                }
              }
            }
          } else if (l.state === 'landed') {
            if (l.timer >= l.stayDuration) {
              l.state = 'fading';
              l.timer = 0;
            }
          } else if (l.state === 'fading') {
            if (l.timer >= l.fadeDuration) {
              letters.splice(i, 1);
            }
          }
        }
      },

      renderUnderPlayer(ctx) {
        // 1. Įspėjamieji šešėliai ant žemės prieš „CHA“ raidės nusileidimą
        for (const l of letters) {
          if (l.state !== 'falling') continue;
          const progress = Math.min(1, l.timer / l.fallDuration);
          const halfW = l.w / 2;
          const halfH = l.h / 2;

          ctx.save();
          ctx.translate(l.x, l.y);

          // Didėjantis žalias šešėlis
          const shadowScale = 0.45 + progress * 0.58;
          ctx.fillStyle = `rgba(22, 68, 36, ${0.18 + progress * 0.34})`;
          ctx.beginPath();
          ctx.ellipse(0, 4, halfW * shadowScale, halfH * shadowScale, 0, 0, Math.PI * 2);
          ctx.fill();

          // Aiškus nusileidimo kontūras
          ctx.strokeStyle = `rgba(128, 244, 146, ${0.35 + progress * 0.6})`;
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 4]);
          ctx.strokeRect(-halfW, -halfH, l.w, l.h);
          ctx.setLineDash([]);

          ctx.restore();
        }

        // 2. Nukritusios ir nykstančios „CHA“ kliūtys piešiamos PO veikėju, kad šokant su Space elfas būtų viršuje
        for (const l of letters) {
          if (l.state === 'falling') continue;
          let alpha = 1;
          let scale = 1;

          if (l.state === 'fading') {
            const p = Math.min(1, l.timer / l.fadeDuration);
            alpha = Math.max(0, 1 - p);
            scale = 1 - p * 0.12;
          }

          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(l.x, l.y);
          ctx.rotate(l.tilt);
          ctx.scale(scale, scale);

          const hw = l.w / 2;
          const hh = l.h / 2;

          // Tamsus žemės šešėlis nukritusiai raidei
          ctx.fillStyle = 'rgba(5, 16, 10, 0.48)';
          ctx.beginPath();
          ctx.ellipse(3, hh - 1, hw + 3, 9, 0, 0, Math.PI * 2);
          ctx.fill();

          // Stambus žalias „CHA“ blokas (kliūtis)
          const grad = ctx.createLinearGradient(0, -hh, 0, hh);
          grad.addColorStop(0, '#a6ff9e');
          grad.addColorStop(0.55, '#59d46e');
          grad.addColorStop(1, '#267d3c');

          ctx.fillStyle = 'rgba(18, 46, 26, 0.9)';
          ctx.strokeStyle = '#7ff292';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.roundRect(-hw, -hh, l.w, l.h, 8);
          ctx.fill();
          ctx.stroke();

          // Ryškios 3D stiliaus raidės „CHA“
          ctx.font = '900 22px system-ui, -apple-system, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.lineWidth = 4;
          ctx.strokeStyle = '#0d2b16';
          ctx.strokeText('CHA', 0, 1.5);
          ctx.fillStyle = grad;
          ctx.fillText('CHA', 0, 1.5);

          ctx.restore();
        }

        // 3. Žalios dulkės po raidės smūgio
        for (const p of dustParticles) {
          const alpha = Math.max(0, p.life / p.maxLife);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = '#92f5a2';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      },

      renderOverPlayer(ctx) {
        // Virš veikėjo piešiamos tik dar iš dangaus krentančios „CHA“ raidės
        for (const l of letters) {
          if (l.state !== 'falling') continue;
          const p = Math.min(1, l.timer / l.fallDuration);
          const dropZ = (1 - p * p) * 235;
          const scale = 1.28 - p * 0.28;
          const alpha = Math.min(1, 0.4 + p * 0.65);

          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(l.x, l.y - dropZ);
          ctx.rotate(l.tilt * 1.4);
          ctx.scale(scale, scale);

          const hw = l.w / 2;
          const hh = l.h / 2;

          const grad = ctx.createLinearGradient(0, -hh, 0, hh);
          grad.addColorStop(0, '#a6ff9e');
          grad.addColorStop(0.55, '#59d46e');
          grad.addColorStop(1, '#267d3c');

          ctx.fillStyle = 'rgba(18, 46, 26, 0.9)';
          ctx.strokeStyle = '#7ff292';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.roundRect(-hw, -hh, l.w, l.h, 8);
          ctx.fill();
          ctx.stroke();

          ctx.font = '900 22px system-ui, -apple-system, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.lineWidth = 4;
          ctx.strokeStyle = '#0d2b16';
          ctx.strokeText('CHA', 0, 1.5);
          ctx.fillStyle = grad;
          ctx.fillText('CHA', 0, 1.5);

          ctx.restore();
        }
      },
    };
  }

  /**
   * 15 trukdis (gr. 16 d.) – Užburtos eglutės.
   * Miško proskynoje (prieš kelią link ledo tilto) 4 dekoruotos eglutės su spalvotomis
   * lemputėmis užrakina praėjimą: jos sumirksi tam tikra tvarka (2 -> 3 -> 4), o veikėjas
   * turi paliesti jas ta pačia seka. Suklydus seka prasideda iš naujo.
   */
  function createEnchantedTreesSabotage() {
    let solved = false;
    let rewardClaimed = false;
    let activeSide = 'west'; // 'west' (miško pusė) | 'east' (tilto / olos pusė)
    let phase = 'idle'; // 'idle' | 'showing' | 'input' | 'round_pause' | 'fail_pause'
    let round = 1; // 1..totalRounds
    let activeCombo = []; // Dabartinė 4 eglučių kombinacija (iš 12 galimų)
    let comboQueue = [];
    let lastComboIdx = -1;
    let sequence = [];
    let showIndex = 0;
    let showStepOn = true;
    let phaseTimer = 0;
    let inputIndex = 0;
    let activeBlinkIndex = -1;
    let treeFlashes = [0, 0, 0, 0];
    let treeFailFlashes = [0, 0, 0, 0];
    let lastTouchedIdx = -1;
    let touchCooldown = 0;
    let sparkles = [];
    let statusTimer = 0;

    function refillComboQueue(combos) {
      const indices = combos.map((_, i) => i);
      for (let i = indices.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [indices[i], indices[j]] = [indices[j], indices[i]];
      }
      if (indices.length > 1 && indices[0] === lastComboIdx) {
        const first = indices.shift();
        indices.push(first);
      }
      comboQueue = indices;
    }

    function pickNextCombination(cfg, treeCount) {
      const combos = Array.isArray(cfg.combinations) && cfg.combinations.length > 0 ? cfg.combinations : null;
      if (combos) {
        if (comboQueue.length === 0) {
          refillComboQueue(combos);
        }
        const nextIdx = comboQueue.shift();
        lastComboIdx = nextIdx;
        return combos[nextIdx].slice();
      }
      // Atsarginis generatorius, jei combinations nenurodyta
      const fallback = [];
      for (let i = 0; i < 4; i++) {
        let idx = Math.floor(Math.random() * treeCount);
        if (fallback.length && idx === fallback[fallback.length - 1]) {
          idx = (idx + 1) % treeCount;
        }
        fallback.push(idx);
      }
      return fallback;
    }

    function isPlayerFarEnoughToRearm(player, cfg, center) {
      const dist = Math.hypot(player.x - center.x, player.y - center.y);
      const rearmDist = cfg.rearmDistance || 1290;
      const eastX = cfg.rearmEastX || 3240;
      const southY = cfg.rearmSouthY || 1980;
      // Atsinaujina perėjus tiltą (x >= eastX), palikus mišką į pietus (y >= southY) arba nutolus >= rearmDist
      return player.x >= eastX || player.y >= southY || dist >= rearmDist;
    }

    function spawnTreeSparkles(x, y, color, count = 12) {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
        const spd = 34 + Math.random() * 75;
        sparkles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 10,
          r: 2.2 + Math.random() * 2.5,
          life: 0.45 + Math.random() * 0.4,
          maxLife: 0.85,
          color,
        });
      }
    }

    function playTreeChime(tree, context) {
      if (context.game && context.game.audio && typeof context.game.audio.playTone === 'function') {
        context.game.audio.playTone(tree.noteFreq || 660, 0.28, 'triangle', 0.075, 0);
      }
    }

    function getTreesForSide(cfg, side) {
      if (!cfg) return [];
      if (side === 'east' && Array.isArray(cfg.eastTrees) && cfg.eastTrees.length) {
        return cfg.eastTrees;
      }
      return cfg.westTrees || cfg.trees || [];
    }

    function getCenterForSide(cfg, side) {
      if (side === 'east' && cfg && cfg.eastClearingCenter) {
        return cfg.eastClearingCenter;
      }
      return (cfg && cfg.clearingCenter) || { x: 1598, y: 1170 };
    }

    function getAllTreeEntries(cfg) {
      const entries = [];
      const west = getTreesForSide(cfg, 'west');
      for (let i = 0; i < west.length; i++) entries.push({ side: 'west', index: i, tree: west[i] });
      if (cfg && Array.isArray(cfg.eastTrees)) {
        for (let i = 0; i < cfg.eastTrees.length; i++) entries.push({ side: 'east', index: i, tree: cfg.eastTrees[i] });
      }
      return entries;
    }

    function startShowingSequence(cfg, context) {
      const activeTrees = getTreesForSide(cfg, activeSide);
      phase = 'showing';
      showIndex = 0;
      showStepOn = true;
      phaseTimer = cfg.blinkOnDuration || 0.62;
      inputIndex = 0;
      lastTouchedIdx = -1;
      touchCooldown = 0.25;
      activeBlinkIndex = sequence.length > 0 ? sequence[0] : -1;

      if (activeBlinkIndex >= 0 && activeTrees[activeBlinkIndex]) {
        const tr = activeTrees[activeBlinkIndex];
        treeFlashes[activeBlinkIndex] = cfg.blinkOnDuration || 0.62;
        playTreeChime(tr, context);
      }
    }

    function drawStar(ctx, cx, cy, outerR, innerR) {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const a = (Math.PI / 5) * i - Math.PI / 2;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
    }

    return {
      id: 'grinch-15-enchanted-trees',
      day: 16,
      name: 'Užburtos eglutės',
      shortDescription:
        '4 dekoruotos eglutės užrakina miško kelią – 12 skirtingų 3 raundų sekų (2 → 3 → 4); nutolus vėl užsirakina.',
      enabled: true,

      init() {
        solved = false;
        rewardClaimed = false;
        phase = 'idle';
        round = 1;
        activeCombo = [];
        comboQueue = [];
        lastComboIdx = -1;
        sequence = [];
        showIndex = 0;
        showStepOn = true;
        phaseTimer = 0;
        inputIndex = 0;
        activeBlinkIndex = -1;
        treeFlashes = [0, 0, 0, 0];
        treeFailFlashes = [0, 0, 0, 0];
        lastTouchedIdx = -1;
        touchCooldown = 0;
        sparkles = [];
        statusTimer = 0;
      },

      reset(context, reason) {
        phase = 'idle';
        showIndex = 0;
        showStepOn = true;
        phaseTimer = 0;
        inputIndex = 0;
        activeBlinkIndex = -1;
        treeFlashes = [0, 0, 0, 0];
        treeFailFlashes = [0, 0, 0, 0];
        lastTouchedIdx = -1;
        touchCooldown = 0;
        sparkles = [];
        if (reason === 'restart') {
          solved = false;
          rewardClaimed = false;
          round = 1;
          activeCombo = [];
          comboQueue = [];
          lastComboIdx = -1;
          sequence = [];
          statusTimer = 0;
        }
      },

      onDisable() {
        phase = 'idle';
        activeBlinkIndex = -1;
        treeFlashes = [0, 0, 0, 0];
        treeFailFlashes = [0, 0, 0, 0];
        lastTouchedIdx = -1;
        touchCooldown = 0;
        sparkles = [];
        statusTimer = 0;
      },

      getExtraObstacles(context) {
        const cfg = context.config.ENCHANTED_TREES;
        if (!cfg) return [];
        const list = [];
        if (!solved && cfg.barrier) {
          list.push(cfg.barrier);
          if (cfg.barrierExtension) {
            list.push(cfg.barrierExtension);
          }
        }
        const trunkR = cfg.trunkRadius || 18;
        for (const entry of getAllTreeEntries(cfg)) {
          list.push({
            shape: 'circle',
            kind: 'enchanted_tree_trunk',
            x: entry.tree.x,
            y: entry.tree.y,
            r: trunkR,
          });
        }
        return list;
      },

      isPuzzleActive() {
        return !solved && phase !== 'idle';
      },

      getStatusLabel() {
        if (solved) {
          return statusTimer > 0 ? 'Kelias per mišką atsirakino!' : null;
        }
        if (phase === 'showing') {
          return `Stebėk eglučių seką (${round}/3)`;
        }
        if (phase === 'input') {
          return `Paliesk eglutes: ${inputIndex}/${sequence.length} (${round}/3)`;
        }
        if (phase === 'round_pause') {
          return `Seka pailgėjo! Ruošiamasi ${round}/3...`;
        }
        if (phase === 'fail_pause') {
          return 'Seka nepavyko – kartojama iš naujo';
        }
        return null;
      },

      update(dt, context) {
        const cfg = context.config.ENCHANTED_TREES;
        if (!cfg) return;
        const player = context.player;
        const totalRounds = cfg.totalRounds || 3;
        const startLen = cfg.startLength || 2;
        const touchR = cfg.touchRadius || 48;

        if (statusTimer > 0) statusTimer = Math.max(0, statusTimer - dt);
        if (touchCooldown > 0) touchCooldown = Math.max(0, touchCooldown - dt);

        for (let i = 0; i < treeFlashes.length; i++) {
          if (treeFlashes[i] > 0) treeFlashes[i] = Math.max(0, treeFlashes[i] - dt);
          if (treeFailFlashes[i] > 0) treeFailFlashes[i] = Math.max(0, treeFailFlashes[i] - dt);
        }

        // Dalelių atnaujinimas
        for (let i = sparkles.length - 1; i >= 0; i--) {
          const sp = sparkles[i];
          sp.life -= dt;
          if (sp.life <= 0) {
            sparkles.splice(i, 1);
            continue;
          }
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.vx *= 0.93;
          sp.vy *= 0.93;
        }

        const westCenter = getCenterForSide(cfg, 'west');
        const eastCenter = cfg.eastClearingCenter ? getCenterForSide(cfg, 'east') : null;
        const barrierCenter = cfg.barrier
          ? { x: cfg.barrier.x + cfg.barrier.w / 2, y: westCenter.y }
          : westCenter;

        // Jei žaidėjas nutolo pakankamai toli (perėjo tiltą arba paliko mišką), užtvara vėl užsirakina
        if (solved) {
          if (isPlayerFarEnoughToRearm(player, cfg, barrierCenter)) {
            solved = false;
            phase = 'idle';
            round = 1;
            activeCombo = [];
            sequence = [];
            activeBlinkIndex = -1;
            inputIndex = 0;
            lastTouchedIdx = -1;
          }
          return;
        }

        if (phase === 'idle') {
          const activateR = cfg.activateRadius || 215;
          const onWest = !cfg.barrier || player.x <= cfg.barrier.x + 4;
          const onEast = Boolean(eastCenter && cfg.barrier && player.x >= cfg.barrier.x + cfg.barrier.w - 4);
          let chosenSide = null;
          if (onWest && Math.hypot(player.x - westCenter.x, player.y - westCenter.y) <= activateR) {
            chosenSide = 'west';
          } else if (onEast && Math.hypot(player.x - eastCenter.x, player.y - eastCenter.y) <= activateR) {
            chosenSide = 'east';
          }
          if (chosenSide) {
            if (activeSide !== chosenSide) {
              activeSide = chosenSide;
              round = 1;
              sequence = [];
              activeCombo = [];
            }
            const sideTrees = getTreesForSide(cfg, activeSide);
            if (!sideTrees.length) return;
            if (sequence.length === 0) {
              round = 1;
              activeCombo = pickNextCombination(cfg, sideTrees.length);
              sequence = activeCombo.slice(0, startLen);
            }
            const sideLabel = activeSide === 'east' ? 'rytinėje' : 'vakarinėje';
            context.showToast(
              `Užburtos eglutės (${sideLabel} pusėje) užrakino kelią! Stebėk seką (${round}/${totalRounds} raundas – ${sequence.length} eglutės).`,
              'gold'
            );
            startShowingSequence(cfg, context);
          }
          return;
        }

        const trees = getTreesForSide(cfg, activeSide);
        if (!trees.length) return;
        const activeCenter = getCenterForSide(cfg, activeSide);
        const distActiveCenter = Math.hypot(player.x - activeCenter.x, player.y - activeCenter.y);

        // Jei žaidėjas pasitraukė toli nuo aktyvios proskynos – grįžus parodysime dabartinę seką iš naujo
        if (phase === 'input' && distActiveCenter > (cfg.leaveResetRadius || 320)) {
          phase = 'idle';
          inputIndex = 0;
          lastTouchedIdx = -1;
          return;
        }

        if (phase === 'showing') {
          phaseTimer -= dt;
          if (phaseTimer <= 0) {
            if (showStepOn) {
              // Baigėsi lemputės švietimas – trumpa pauzė prieš kitą eglutę
              showStepOn = false;
              activeBlinkIndex = -1;
              phaseTimer = cfg.blinkGapDuration || 0.28;
            } else {
              showIndex += 1;
              if (showIndex >= sequence.length) {
                phase = 'input';
                activeBlinkIndex = -1;
                inputIndex = 0;
                lastTouchedIdx = -1;
                touchCooldown = 0.25;
                context.showToast(
                  `Dabar paliesk eglutes ta pačia tvarka! (${sequence.length} eglutės)`,
                  'default'
                );
              } else {
                showStepOn = true;
                activeBlinkIndex = sequence[showIndex];
                phaseTimer = cfg.blinkOnDuration || 0.62;
                const tr = trees[activeBlinkIndex];
                if (tr) {
                  treeFlashes[activeBlinkIndex] = phaseTimer;
                  playTreeChime(tr, context);
                }
              }
            }
          }
          return;
        }

        if (phase === 'round_pause') {
          phaseTimer -= dt;
          if (phaseTimer <= 0) {
            startShowingSequence(cfg, context);
          }
          return;
        }

        if (phase === 'fail_pause') {
          phaseTimer -= dt;
          if (phaseTimer <= 0) {
            round = 1;
            activeCombo = pickNextCombination(cfg, trees.length);
            sequence = activeCombo.slice(0, startLen);
            startShowingSequence(cfg, context);
          }
          return;
        }

        if (phase === 'input') {
          // Atlaisviname paskutinę paliestą eglutę, kai veikėjas atsitraukia toliau
          if (lastTouchedIdx >= 0 && trees[lastTouchedIdx]) {
            const dLast = Math.hypot(player.x - trees[lastTouchedIdx].x, player.y - trees[lastTouchedIdx].y);
            if (dLast > touchR + 14) {
              lastTouchedIdx = -1;
            }
          }

          if (touchCooldown > 0) return;

          // Randame artimiausią paliestą eglutę
          let touchedIdx = -1;
          let bestDist = Infinity;
          for (let i = 0; i < trees.length; i++) {
            const d = Math.hypot(player.x - trees[i].x, player.y - trees[i].y);
            if (d <= touchR && d < bestDist) {
              bestDist = d;
              touchedIdx = i;
            }
          }

          if (touchedIdx === -1 || touchedIdx === lastTouchedIdx) return;

          lastTouchedIdx = touchedIdx;
          touchCooldown = 0.42;
          const touchedTree = trees[touchedIdx];
          const expectedIdx = sequence[inputIndex];

          if (touchedIdx === expectedIdx) {
            // Teisinga eglutė!
            treeFlashes[touchedIdx] = 0.48;
            playTreeChime(touchedTree, context);
            spawnTreeSparkles(touchedTree.x, touchedTree.y - 8, touchedTree.color, 10);
            inputIndex += 1;

            if (inputIndex >= sequence.length) {
              if (round < totalRounds) {
                round += 1;
                const nextLen = startLen + (round - 1);
                sequence = activeCombo.slice(0, nextLen);
                phase = 'round_pause';
                phaseTimer = cfg.roundPauseDuration || 0.9;
                if (context.game && context.game.audio && typeof context.game.audio.playCollect === 'function') {
                  context.game.audio.playCollect();
                }
                context.showToast(
                  `Puiku! Seka pailgėjo (+1 eglutė). Stebėk ${round}/${totalRounds} raundą (${sequence.length} eglutės)!`,
                  'gold'
                );
              } else {
                // Visi raundai įveikti – atrakinamas kelias per mišką!
                solved = true;
                phase = 'idle';
                statusTimer = 4.2;
                const pts = (context.config.SCORE_REWARDS && context.config.SCORE_REWARDS.enchantedTrees) || 45;
                const giveBonus = !rewardClaimed;
                if (giveBonus) {
                  rewardClaimed = true;
                  if (typeof context.addScore === 'function') {
                    context.addScore(pts);
                  }
                }
                if (cfg.barrier) {
                  for (let y = cfg.barrier.y + 40; y < cfg.barrier.y + cfg.barrier.h; y += 75) {
                    spawnTreeSparkles(cfg.barrier.x + cfg.barrier.w / 2, y, '#ffe082', 8);
                  }
                }
                for (const tr of trees) {
                  spawnTreeSparkles(tr.x, tr.y - 10, tr.color, 12);
                }
                if (context.game && context.game.audio && typeof context.game.audio.playCheckpoint === 'function') {
                  context.game.audio.playCheckpoint();
                }
                context.showToast(
                  giveBonus
                    ? `Užburtos eglutės nuramintos (+${pts} tšk.)! Kelias per mišką atsirakino!`
                    : 'Užburtos eglutės vėl nuramintos! Kelias per mišką atsirakino!',
                  'gold'
                );
              }
            }
          } else {
            // Neteisinga eglutė – viskas prasideda iš naujo nuo 1 raundo (su nauja kombinacija)!
            treeFailFlashes[touchedIdx] = 0.7;
            phase = 'fail_pause';
            phaseTimer = cfg.failPauseDuration || 1.15;
            inputIndex = 0;
            if (context.game && context.game.audio && typeof context.game.audio.playDamage === 'function') {
              context.game.audio.playDamage();
            }
            context.showToast(
              `Neteisinga tvarka! Užburtų eglučių seka prasideda iš naujo (1/${totalRounds} raundas).`,
              'warning'
            );
          }
        }
      },

      renderUnderPlayer(ctx, context) {
        const cfg = context.config.ENCHANTED_TREES;
        if (!cfg) return;
        const t = context.game ? context.game.elapsedVisualTime : 0;

        // 1. Subtilūs spalvoti runų žiedai po dekoruotomis eglutėmis (abiejose užtvaros pusėse)
        for (const entry of getAllTreeEntries(cfg)) {
          const tr = entry.tree;
          const i = entry.index;
          const isSideActive = entry.side === activeSide && phase !== 'idle';
          const flash = isSideActive ? treeFlashes[i] || 0 : 0;
          const failFlash = isSideActive ? treeFailFlashes[i] || 0 : 0;
          const isLit = flash > 0 || (isSideActive && activeBlinkIndex === i);

          ctx.save();
          ctx.translate(tr.x, tr.y);

          const baseAlpha = solved ? 0.35 + 0.12 * Math.sin(t * 2.5 + i) : isLit ? 0.92 : 0.38;
          ctx.strokeStyle = failFlash > 0 ? '#ff4d57' : tr.color;
          ctx.globalAlpha = baseAlpha;
          ctx.lineWidth = isLit ? 3.2 : 1.8;
          ctx.beginPath();
          ctx.arc(0, 4, isLit ? 38 : 33, 0, Math.PI * 2);
          ctx.stroke();

          if (isLit) {
            const halo = ctx.createRadialGradient(0, 0, 6, 0, 0, 56);
            halo.addColorStop(0, tr.glow);
            halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.globalAlpha = 0.85;
            ctx.fillStyle = halo;
            ctx.beginPath();
            ctx.arc(0, 0, 56, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.restore();
        }
      },

      renderOverPlayer(ctx, context) {
        const cfg = context.config.ENCHANTED_TREES;
        if (!cfg) return;
        const t = context.game ? context.game.elapsedVisualTime : 0;
        const b = cfg.barrier;

        // 1. Užrakinta stebuklinga miško girliandų užtvara (kol neišspręsta)
        if (!solved && b) {
          const cx = b.x + b.w / 2;
          ctx.save();

          // Švytintis žalias-auksinis barjeras
          const barGrad = ctx.createLinearGradient(b.x, b.y, b.x + b.w, b.y);
          barGrad.addColorStop(0, 'rgba(62, 206, 134, 0.08)');
          barGrad.addColorStop(0.5, 'rgba(116, 240, 174, 0.34)');
          barGrad.addColorStop(1, 'rgba(62, 206, 134, 0.08)');
          ctx.fillStyle = barGrad;
          ctx.fillRect(b.x, b.y, b.w, b.h);

          // Vingiuojanti šventinė spyglių ir lempučių girlianda
          ctx.strokeStyle = '#3ea870';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(cx, b.y + 8);
          ctx.lineTo(cx, b.y + b.h - 8);
          ctx.stroke();

          // Spalvotos lemputės išilgai užtvaros
          const bulbColors = ['#ff5c6c', '#ffd659', '#62d6ff', '#c98aff'];
          let bulbIdx = 0;
          for (let by = b.y + 22; by < b.y + b.h - 14; by += 26) {
            const pulse = 0.55 + 0.45 * Math.sin(t * 4.5 + bulbIdx * 0.9);
            const col = bulbColors[bulbIdx % bulbColors.length];
            ctx.fillStyle = col;
            ctx.globalAlpha = pulse;
            ctx.beginPath();
            ctx.arc(cx + Math.sin(bulbIdx * 1.4) * 5, by, 3.6, 0, Math.PI * 2);
            ctx.fill();
            bulbIdx += 1;
          }

          // Užlenkta horizontali atšaka iki tarpeklio / olos krašto (X: 2436..2450 • Y: 2001)
          const ext = cfg.barrierExtension;
          if (ext) {
            const cy = ext.y + ext.h / 2;
            const extGrad = ctx.createLinearGradient(ext.x, ext.y, ext.x, ext.y + ext.h);
            extGrad.addColorStop(0, 'rgba(62, 206, 134, 0.08)');
            extGrad.addColorStop(0.5, 'rgba(116, 240, 174, 0.34)');
            extGrad.addColorStop(1, 'rgba(62, 206, 134, 0.08)');
            ctx.globalAlpha = 1;
            ctx.fillStyle = extGrad;
            ctx.fillRect(ext.x, ext.y, ext.w, ext.h);

            ctx.strokeStyle = '#3ea870';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(ext.x + ext.w - 6, cy);
            ctx.stroke();

            for (let bx = cx + 22; bx < ext.x + ext.w - 10; bx += 26) {
              const pulse = 0.55 + 0.45 * Math.sin(t * 4.5 + bulbIdx * 0.9);
              const col = bulbColors[bulbIdx % bulbColors.length];
              ctx.fillStyle = col;
              ctx.globalAlpha = pulse;
              ctx.beginPath();
              ctx.arc(bx, cy + Math.sin(bulbIdx * 1.4) * 5, 3.6, 0, Math.PI * 2);
              ctx.fill();
              bulbIdx += 1;
            }
          }
          ctx.globalAlpha = 1;

          // 3 raundų progreso žiburiukai ties kelio / proskynos viduriu
          const totalRounds = cfg.totalRounds || 3;
          const completedRounds = Math.max(0, round - 1);
          const centerY = (cfg.clearingCenter && cfg.clearingCenter.y) || (b.y + b.h / 2);
          const pipSpacing = 26;
          for (let r = 0; r < totalRounds; r++) {
            const py = centerY - ((totalRounds - 1) * pipSpacing) / 2 + r * pipSpacing;
            const lit = r < completedRounds;
            ctx.fillStyle = lit ? '#ffe082' : '#16283a';
            ctx.strokeStyle = lit ? '#fff5c4' : '#7fd4f5';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.arc(cx, py, 6.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }

          ctx.restore();
        }

        // 2. Dekoruotos Kalėdų eglutės abiejose užtvaros pusėse (vakarinėje ir rytinėje)
        for (const entry of getAllTreeEntries(cfg)) {
          const tr = entry.tree;
          const i = entry.index;
          const isSideActive = entry.side === activeSide && phase !== 'idle';
          const flash = isSideActive ? treeFlashes[i] || 0 : 0;
          const failFlash = isSideActive ? treeFailFlashes[i] || 0 : 0;
          const isLit = flash > 0 || (isSideActive && activeBlinkIndex === i);

          ctx.save();
          ctx.translate(tr.x, tr.y);

          // Šešėlis po eglute
          ctx.fillStyle = 'rgba(4, 12, 22, 0.48)';
          ctx.beginPath();
          ctx.ellipse(2, 12, 26, 12, 0, 0, Math.PI * 2);
          ctx.fill();

          // Kamienas
          ctx.fillStyle = '#5c3c28';
          ctx.fillRect(-4.5, 4, 9, 10);

          // 3 šventinės eglutės šakų pakopos
          const leafFill = failFlash > 0 ? '#5e232c' : isLit ? '#266b4c' : '#174434';
          const leafStroke = failFlash > 0 ? '#ff6b73' : isLit ? tr.color : 'rgba(130, 214, 174, 0.45)';
          const tiers = [
            { y: 4, w: 26, h: 18 },
            { y: -8, w: 21, h: 17 },
            { y: -19, w: 15, h: 16 },
          ];
          for (const tier of tiers) {
            ctx.fillStyle = leafFill;
            ctx.strokeStyle = leafStroke;
            ctx.lineWidth = isLit ? 2 : 1.2;
            ctx.beginPath();
            ctx.moveTo(0, tier.y - tier.h);
            ctx.lineTo(tier.w, tier.y);
            ctx.lineTo(-tier.w, tier.y);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }

          // Dekoratyvinės spalvotos lemputės / žaisliukai ant šakų
          const ornaments = [
            [-11, -1],
            [10, -2],
            [0, -7],
            [-8, -13],
            [8, -14],
            [0, -21],
          ];
          for (let j = 0; j < ornaments.length; j++) {
            const [ox, oy] = ornaments[j];
            const twinkle = solved
              ? 0.75 + 0.25 * Math.sin(t * 4 + i + j)
              : isLit
                ? 1
                : 0.48 + 0.16 * Math.sin(t * 2.5 + j);

            if (isLit) {
              ctx.fillStyle = tr.glow;
              ctx.beginPath();
              ctx.arc(ox, oy, 6.2, 0, Math.PI * 2);
              ctx.fill();
            }

            ctx.globalAlpha = twinkle;
            ctx.fillStyle = failFlash > 0 ? '#ff4d57' : isLit ? '#ffffff' : tr.color;
            ctx.beginPath();
            ctx.arc(ox, oy, isLit ? 3.5 : 2.8, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;

          // Švytinti žvaigždutė eglutės viršūnėje
          const starScale = isLit ? 1.28 : 1.0;
          ctx.save();
          ctx.translate(0, -37);
          ctx.scale(starScale, starScale);
          drawStar(ctx, 0, 0, 7.5, 3.4);
          ctx.fillStyle = failFlash > 0 ? '#ff5c6c' : isLit ? '#ffffff' : tr.color;
          ctx.fill();
          ctx.strokeStyle = '#fff5c4';
          ctx.lineWidth = 1.1;
          ctx.stroke();
          ctx.restore();

          ctx.restore();
        }

        // 3. Šventinės kibirkštėlės palietus teisingą eglutę ar atrakinus kelią
        for (const sp of sparkles) {
          const alpha = Math.max(0, sp.life / sp.maxLife);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = sp.color;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      },
    };
  }

  /**
   * 16 trukdis (gr. 17 d.) – Sunkėjanti dovana.
   * Žemėlapyje yra 2 atskiros užburtos dovanos (link ežero pakrantės ir link eglių miško).
   * Vienu metu galima nešti vieną dovaną; kas 3.5 s ji sunkėja, lėtindama veikėją iki 38 %.
   * Virš veikėjo rodomas didėjantis apskritas svorio indikatorius.
   */
  function createHeavyGiftSabotage() {
    let carriedRouteId = null;
    let deliveredIds = {};
    let rewardClaimedIds = {};
    let carryElapsed = 0;
    let weightLevel = 0; // 0..maxLevel
    let heavyFlash = 0;
    let statusTimer = 0;
    let pickupCooldown = 0;
    let prevPlayerX = null;
    let prevPlayerY = null;
    let sparkles = [];

    function getRoutes(cfg) {
      if (!cfg) return [];
      if (Array.isArray(cfg.routes) && cfg.routes.length > 0) return cfg.routes;
      if (cfg.pickup && cfg.delivery) {
        return [
          {
            id: 'heavy-gift-default',
            name: 'pristatymo',
            pickup: cfg.pickup,
            delivery: cfg.delivery,
            boxColor: '#b82538',
            boxFlashColor: '#d93b4b',
            boxStroke: '#70121f',
            lidColor: '#cc2c41',
            accentColor: '#ffd659',
          },
        ];
      }
      return [];
    }

    function getCarriedRoute(cfg) {
      if (!carriedRouteId) return null;
      return getRoutes(cfg).find((r) => r.id === carriedRouteId) || null;
    }

    function spawnBurst(x, y, colors, count = 14) {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.28;
        const spd = 32 + Math.random() * 78;
        sparkles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 10,
          r: 2.2 + Math.random() * 2.6,
          life: 0.45 + Math.random() * 0.4,
          maxLife: 0.85,
          color: colors[i % colors.length],
        });
      }
    }

    function dropGift(cooldown = 0.6) {
      carriedRouteId = null;
      carryElapsed = 0;
      weightLevel = 0;
      heavyFlash = 0;
      pickupCooldown = cooldown;
      prevPlayerX = null;
      prevPlayerY = null;
    }

    function getSpeedSteps(cfg) {
      return Array.isArray(cfg.speedSteps) && cfg.speedSteps.length > 0
        ? cfg.speedSteps
        : [0.95, 0.80, 0.66, 0.52, 0.38];
    }

    function drawStar(ctx, cx, cy, outerR, innerR) {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const a = (Math.PI / 5) * i - Math.PI / 2;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
    }

    function drawGiftBox(ctx, x, y, size, scale, pulseGlow, route) {
      const boxColor = (route && route.boxColor) || '#b82538';
      const boxFlashColor = (route && route.boxFlashColor) || '#d93b4b';
      const boxStroke = (route && route.boxStroke) || '#70121f';
      const lidColor = (route && route.lidColor) || '#cc2c41';
      const accent = (route && route.accentColor) || '#ffd659';

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);

      // Šešėlis
      ctx.fillStyle = 'rgba(4, 10, 18, 0.42)';
      ctx.beginPath();
      ctx.ellipse(0, size * 0.54, size * 0.68, size * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Dėžutės pagrindas
      const half = size / 2;
      ctx.fillStyle = pulseGlow > 0 ? boxFlashColor : boxColor;
      ctx.strokeStyle = pulseGlow > 0 ? '#ffe082' : boxStroke;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-half, -half, size, size, 4);
      ctx.fill();
      ctx.stroke();

      // Juostelės
      ctx.fillStyle = accent;
      ctx.fillRect(-size * 0.13, -half, size * 0.26, size);
      ctx.fillRect(-half, -size * 0.13, size, size * 0.26);

      // Dangtelio kraštelis
      ctx.fillStyle = lidColor;
      ctx.beginPath();
      ctx.roundRect(-half - 2, -half - 3, size + 4, size * 0.32, 3);
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.fillRect(-size * 0.14, -half - 3, size * 0.28, size * 0.32);

      // Kaspinas viršuje
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(-5, -half - 5, 5, 3, -0.45, 0, Math.PI * 2);
      ctx.ellipse(5, -half - 5, 5, 3, 0.45, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#fff6d6';
      ctx.beginPath();
      ctx.arc(0, -half - 4, 2.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    return {
      id: 'grinch-16-heavy-gift',
      day: 17,
      name: 'Sunkėjanti dovana',
      shortDescription:
        '2 užburtos dovanos (link ežero ir miško); kas 3.5 s jos sunkėja ir lėtina veikėją (iki 38 % greičio).',
      enabled: true,

      init() {
        carriedRouteId = null;
        deliveredIds = {};
        rewardClaimedIds = {};
        carryElapsed = 0;
        weightLevel = 0;
        heavyFlash = 0;
        statusTimer = 0;
        pickupCooldown = 0;
        prevPlayerX = null;
        prevPlayerY = null;
        sparkles = [];
      },

      reset(context, reason) {
        const cfg = context && context.config ? context.config.HEAVY_GIFT : null;
        dropGift((cfg && cfg.dropCooldown) || 0.6);
        sparkles = [];
        if (reason === 'restart') {
          deliveredIds = {};
          rewardClaimedIds = {};
          statusTimer = 0;
        }
      },

      onDisable() {
        dropGift(0);
        sparkles = [];
        statusTimer = 0;
      },

      getSpeedMultiplier(context) {
        if (!carriedRouteId) return 1.0;
        const cfg = context && context.config ? context.config.HEAVY_GIFT : null;
        const steps = getSpeedSteps(cfg || {});
        const idx = Math.max(0, Math.min(steps.length - 1, weightLevel));
        return steps[idx];
      },

      getOverheadBadge(context) {
        if (!carriedRouteId) return null;
        const cfg = context && context.config ? context.config.HEAVY_GIFT : null;
        const steps = getSpeedSteps(cfg || {});
        const maxLevel = Math.max(1, steps.length - 1);
        const interval = (cfg && cfg.heavierInterval) || 3.5;
        // Ratukas DIDĖJA (nuo 0 iki 1.0) su augančiu svoriu
        const ratio = Math.min(1, carryElapsed / (maxLevel * interval));
        const color = weightLevel >= maxLevel ? '#ff6b6b' : weightLevel >= 2 ? '#ffae42' : '#ffd659';
        return {
          icon: '🎁',
          ratio,
          color,
          bgColor: 'rgba(42, 22, 18, 0.9)',
          trackColor: 'rgba(255, 255, 255, 0.24)',
        };
      },

      getStatusLabel(context) {
        if (carriedRouteId) {
          const cfg = context && context.config ? context.config.HEAVY_GIFT : null;
          const steps = getSpeedSteps(cfg || {});
          const maxLevel = steps.length - 1;
          const pct = Math.round(steps[Math.min(maxLevel, weightLevel)] * 100);
          return `Sunki dovana (${weightLevel}/${maxLevel} • ${pct}%)`;
        }
        if (statusTimer > 0) {
          const cfg = context && context.config ? context.config.HEAVY_GIFT : null;
          const total = getRoutes(cfg).length;
          const done = Object.keys(deliveredIds).filter((k) => deliveredIds[k]).length;
          return total > 1 ? `Dovana pristatyta (${done}/${total})!` : 'Dovana pristatyta!';
        }
        return null;
      },

      update(dt, context) {
        const cfg = context.config.HEAVY_GIFT;
        const routes = getRoutes(cfg);
        if (!routes.length) return;
        const player = context.player;

        if (statusTimer > 0) statusTimer = Math.max(0, statusTimer - dt);
        if (heavyFlash > 0) heavyFlash = Math.max(0, heavyFlash - dt);
        if (pickupCooldown > 0) pickupCooldown = Math.max(0, pickupCooldown - dt);

        for (let i = sparkles.length - 1; i >= 0; i--) {
          const sp = sparkles[i];
          sp.life -= dt;
          if (sp.life <= 0) {
            sparkles.splice(i, 1);
            continue;
          }
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.vx *= 0.92;
          sp.vy *= 0.92;
        }

        // Jei veikėjas staiga teleportuotas (pvz., žalio rūko ar sniego senio) – saugiai grąžiname dovaną į paėmimo vietą
        if (carriedRouteId && prevPlayerX !== null && prevPlayerY !== null) {
          if (Math.hypot(player.x - prevPlayerX, player.y - prevPlayerY) > 450) {
            dropGift(cfg.dropCooldown || 0.6);
            return;
          }
        }
        prevPlayerX = player.x;
        prevPlayerY = player.y;

        if (!carriedRouteId) {
          if (pickupCooldown > 0) return;
          for (const route of routes) {
            if (deliveredIds[route.id]) continue;
            const distPickup = Math.hypot(player.x - route.pickup.x, player.y - route.pickup.y);
            if (distPickup <= (cfg.pickupRadius || 34) + player.radius * 0.4) {
              carriedRouteId = route.id;
              carryElapsed = 0;
              weightLevel = 0;
              heavyFlash = 0.35;
              spawnBurst(route.pickup.x, route.pickup.y, [route.accentColor || '#ffd659', route.boxColor || '#ff6b6b', '#ffffff'], 14);
              if (context.game && context.game.audio && typeof context.game.audio.playCollect === 'function') {
                context.game.audio.playCollect();
              }
              const intervalSec = cfg.heavierInterval || 3.5;
              context.showToast(
                `Paėmei užburtą dovaną! Nunešk ją į ${route.name} pristatymo tašką – kas ${intervalSec} s ji sunkės!`,
                'gold'
              );
              break;
            }
          }
          return;
        }

        const activeRoute = getCarriedRoute(cfg);
        if (!activeRoute) {
          dropGift(0);
          return;
        }

        // Nešant dovaną: kas `heavierInterval` sekundžių ji pasunkėja 1 lygiu
        const steps = getSpeedSteps(cfg);
        const maxLevel = steps.length - 1;
        const interval = cfg.heavierInterval || 3.5;

        carryElapsed += dt;
        const nextLevel = Math.min(maxLevel, Math.floor(carryElapsed / interval));
        if (nextLevel > weightLevel) {
          weightLevel = nextLevel;
          heavyFlash = 0.45;
          const pct = Math.round(steps[weightLevel] * 100);
          spawnBurst(player.x, player.y + 4, ['#d9ecff', '#ffae42', activeRoute.accentColor || '#ffd659'], 8);
          if (context.game && context.game.audio && typeof context.game.audio.playTone === 'function') {
            context.game.audio.playTone(Math.max(95, 195 - weightLevel * 22), 0.16, 'triangle', 0.06, 0);
          }
          if (weightLevel >= maxLevel) {
            context.showToast(
              `Dovana tapo maksimaliai sunki (${weightLevel}/${maxLevel})! Greitis: ${pct}%.`,
              'warning'
            );
          } else {
            context.showToast(
              `Dovana pasunkėjo (${weightLevel}/${maxLevel})! Greitis sumažėjo iki ${pct}%.`,
              'warning'
            );
          }
        }

        // Tikriname ar pasiektas būtent šios dovanos pristatymo taškas
        const distDelivery = Math.hypot(player.x - activeRoute.delivery.x, player.y - activeRoute.delivery.y);
        if (distDelivery <= (cfg.deliveryRadius || 42) + player.radius * 0.4) {
          const finishedId = activeRoute.id;
          carriedRouteId = null;
          deliveredIds[finishedId] = true;
          carryElapsed = 0;
          weightLevel = 0;
          heavyFlash = 0;
          statusTimer = 4.2;

          const pts = (context.config.SCORE_REWARDS && context.config.SCORE_REWARDS.heavyGift) || 50;
          const giveBonus = !rewardClaimedIds[finishedId];
          if (giveBonus) {
            rewardClaimedIds[finishedId] = true;
            if (typeof context.addScore === 'function') {
              context.addScore(pts);
            }
          }

          spawnBurst(
            activeRoute.delivery.x,
            activeRoute.delivery.y,
            [activeRoute.accentColor || '#ffd659', activeRoute.boxColor || '#ff6b6b', '#7be39e', '#ffffff'],
            22
          );
          if (context.game && context.game.audio && typeof context.game.audio.playCheckpoint === 'function') {
            context.game.audio.playCheckpoint();
          }
          context.showToast(
            giveBonus
              ? `Dovana sėkmingai pristatyta į ${activeRoute.name} tašką (+${pts} tšk.)! Sunkumas dingo!`
              : `Dovana sėkmingai pristatyta į ${activeRoute.name} tašką! Sunkumas dingo!`,
            'gold'
          );
        }
      },

      renderUnderPlayer(ctx, context) {
        const cfg = context.config.HEAVY_GIFT;
        const routes = getRoutes(cfg);
        if (!routes.length) return;
        const t = context.game ? context.game.elapsedVisualTime : 0;

        for (const route of routes) {
          const isCarried = carriedRouteId === route.id;
          const isDelivered = Boolean(deliveredIds[route.id]);
          const accent = route.accentColor || '#ffd659';

          // 1. Subtili punktyrinė gija nuo veikėjo link šios dovanos pristatymo taško
          if (isCarried && context.player) {
            ctx.save();
            ctx.strokeStyle = accent;
            ctx.globalAlpha = 0.36;
            ctx.lineWidth = 3;
            ctx.setLineDash([10, 12]);
            ctx.lineDashOffset = -t * 36;
            ctx.beginPath();
            ctx.moveTo(context.player.x, context.player.y);
            ctx.lineTo(route.delivery.x, route.delivery.y);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
          }

          // 2. Paėmimo taško švytintis žiedas (kol ši dovana dar nepakelta)
          if (!isCarried && !isDelivered) {
            const pulse = 0.5 + 0.5 * Math.sin(t * 3.1);
            ctx.save();
            ctx.translate(route.pickup.x, route.pickup.y);

            ctx.globalAlpha = 0.28 + pulse * 0.14;
            ctx.fillStyle = accent;
            ctx.beginPath();
            ctx.arc(0, 0, 26 + pulse * 4, 0, Math.PI * 2);
            ctx.fill();

            ctx.globalAlpha = 0.45 + pulse * 0.32;
            ctx.strokeStyle = accent;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(0, 0, 26 + pulse * 3, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // 3. Pristatymo taško aikštelė
          const dPulse = 0.5 + 0.5 * Math.sin(t * (isCarried ? 4.4 : 2.2));
          ctx.save();
          ctx.translate(route.delivery.x, route.delivery.y);

          const padR = 36;
          ctx.fillStyle = isDelivered ? 'rgba(24, 58, 42, 0.78)' : 'rgba(28, 34, 48, 0.74)';
          ctx.strokeStyle = isDelivered ? '#7be39e' : accent;
          ctx.lineWidth = isCarried ? 3.2 : 2.2;
          ctx.beginPath();
          ctx.arc(0, 0, padR, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.strokeStyle = isDelivered ? 'rgba(182, 248, 204, 0.45)' : accent;
          ctx.globalAlpha = isDelivered ? 0.6 : 0.48;
          ctx.lineWidth = 1.5;
          ctx.setLineDash([6, 6]);
          ctx.beginPath();
          ctx.arc(0, 0, padR - 8, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          if (!isDelivered) {
            ctx.fillStyle = accent;
            ctx.globalAlpha = isCarried ? 0.72 + dPulse * 0.28 : 0.52;
            drawStar(ctx, 0, 0, 12, 5.5);
            ctx.fill();
          }

          if (isCarried) {
            const wave = (t * 0.9) % 1;
            ctx.strokeStyle = accent;
            ctx.globalAlpha = (1 - wave) * 0.74;
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.arc(0, 0, padR + wave * 28, 0, Math.PI * 2);
            ctx.stroke();
          }

          ctx.restore();
        }
      },

      renderOverPlayer(ctx, context) {
        const cfg = context.config.HEAVY_GIFT;
        const routes = getRoutes(cfg);
        if (!routes.length) return;
        const t = context.game ? context.game.elapsedVisualTime : 0;

        for (const route of routes) {
          const isCarried = carriedRouteId === route.id;
          const isDelivered = Boolean(deliveredIds[route.id]);

          // 1. Dovana paėmimo taške
          if (!isCarried && !isDelivered) {
            const bob = Math.sin(t * 2.8) * 3.5;
            drawGiftBox(ctx, route.pickup.x, route.pickup.y - 6 + bob, 24, 1.0, 0, route);
          }

          // 2. Dovana pristatymo taške (jau įteikta)
          if (isDelivered) {
            drawGiftBox(ctx, route.delivery.x, route.delivery.y - 4, 24, 1.0, 0, route);
          }

          // 3. Nešama dovana prie veikėjo + krypties rodyklė link jos pristatymo taško
          if (isCarried && context.player) {
            const p = context.player;
            const jumpLift = (p.jumpHeight || 0) * 18;
            const fx = p.facingX || 1;
            const fy = p.facingY || 0;
            const gx = p.x + fx * 15;
            const gy = p.y + fy * 10 - 6 - jumpLift + Math.sin(t * 7) * 1.2;
            const heftScale = 0.88 + weightLevel * 0.065 + (heavyFlash > 0 ? 0.1 : 0);
            drawGiftBox(ctx, gx, gy, 20, heftScale, heavyFlash, route);

            if (heavyFlash > 0) {
              ctx.save();
              ctx.strokeStyle = `rgba(255, 138, 76, ${heavyFlash * 1.4})`;
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.arc(p.x, p.y, p.radius + (1 - heavyFlash / 0.45) * 26, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
            }

            const dx = route.delivery.x - p.x;
            const dy = route.delivery.y - p.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 140) {
              const ang = Math.atan2(dy, dx);
              ctx.save();
              ctx.translate(p.x + Math.cos(ang) * 44, p.y + Math.sin(ang) * 44 - jumpLift * 0.4);
              ctx.rotate(ang);
              ctx.fillStyle = route.accentColor || '#ffd659';
              ctx.strokeStyle = '#1b2230';
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.moveTo(9, 0);
              ctx.lineTo(-5, -5.5);
              ctx.lineTo(-2.5, 0);
              ctx.lineTo(-5, 5.5);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              ctx.restore();
            }
          }
        }

        // 4. Dalelės
        for (const sp of sparkles) {
          const alpha = Math.max(0, sp.life / sp.maxLife);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = sp.color;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      },
    };
  }

  /**
   * 17 trukdis (gr. 18 d.) – Žaisliukų lavina.
   * Atskira šiaurės vakarų miško šlaito kišenė (X: 90..990, Y: 60..1050) su #3 šuke.
   * Bangomis rieda dideli eglutės žaisliukai su sniego pėdsaku, atšoka nuo kliūčių į šalis,
   * o pataikę į veikėją sudūžta ir atima 1 snaigę (su esama 1.2 s neliečiamumo apsauga).
   * Pasiekę apatinę šlaito ribą žaisliukai sudūžta ir nerieda per visą mišką.
   */
  function createOrnamentAvalancheSabotage() {
    const PALETTE = [
      { base: '#d9384a', dark: '#7a1220', highlight: '#ff9ca8', stripe: '#ffd659' },
      { base: '#e5b234', dark: '#7d570b', highlight: '#fff0b3', stripe: '#ffffff' },
      { base: '#3478cc', dark: '#133563', highlight: '#9fd0ff', stripe: '#ffe082' },
      { base: '#2ca06b', dark: '#0f4c30', highlight: '#92f0c4', stripe: '#ffd659' },
      { base: '#9654cc', dark: '#461b69', highlight: '#deb8ff', stripe: '#ffe082' },
    ];

    let ornaments = [];
    let telegraphs = []; // { x, y, r, timer, duration, palette }
    let particles = []; // stiklo šukės, auksinės kibirkštys, sniego gūsiai ir snaigės
    let flashes = []; // trumpi sudužimo blyksniai
    let waveTimer = 0.75;
    let wasNearZone = false;
    let enteredToastCooldown = 0;

    function clearAll() {
      ornaments = [];
      telegraphs = [];
      particles = [];
      flashes = [];
    }

    function isPlayerInBounds(player, b, margin = 0) {
      return (
        player.x >= b.x - margin &&
        player.x <= b.x + b.w + margin &&
        player.y >= b.y - margin &&
        player.y <= b.y + b.h + margin
      );
    }

    function triggerLightShake(context, duration) {
      if (context && context.game && typeof context.game.screenShakeTime === 'number') {
        context.game.screenShakeTime = Math.max(context.game.screenShakeTime, duration);
      }
    }

    function spawnShatter(x, y, palette, isPlayerHit = false) {
      const shardCount = isPlayerHit ? 22 : 16;
      const speedBoost = isPlayerHit ? 1.25 : 1.0;

      // Trumpas ryškus sudužimo blyksnis + bėgantis žiedas
      flashes.push({
        x,
        y,
        maxR: isPlayerHit ? 68 : 48,
        life: isPlayerHit ? 0.22 : 0.16,
        maxLife: isPlayerHit ? 0.22 : 0.16,
        color: palette.highlight,
        ringColor: palette.stripe,
      });

      // Spalvotos stiklo šukės su ryškesniu išskriejimu į šalis
      for (let i = 0; i < shardCount; i++) {
        const ang = (Math.PI * 2 * i) / shardCount + (Math.random() - 0.5) * 0.42;
        const spd = (62 + Math.random() * 145) * speedBoost;
        particles.push({
          kind: 'shard',
          x: x + Math.cos(ang) * 4,
          y: y + Math.sin(ang) * 4,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 22,
          size: (3.2 + Math.random() * 4.4) * (isPlayerHit ? 1.15 : 1.0),
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 18,
          life: 0.42 + Math.random() * 0.34,
          maxLife: 0.76,
          color: i % 4 === 0 ? '#ffffff' : i % 3 === 0 ? palette.stripe : i % 2 === 0 ? palette.highlight : palette.base,
        });
      }

      // Auksinių metalinio dangtelio / stiklo kibirkštėlių purslai
      for (let i = 0; i < (isPlayerHit ? 10 : 6); i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = (90 + Math.random() * 150) * speedBoost;
        particles.push({
          kind: 'spark',
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 16,
          size: 1.8 + Math.random() * 1.8,
          life: 0.24 + Math.random() * 0.22,
          maxLife: 0.46,
          color: i % 2 === 0 ? '#fff4cc' : palette.stripe,
        });
      }

      // Sniego debesėlis ir kelios skriejančios snaigės
      for (let i = 0; i < (isPlayerHit ? 12 : 9); i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 24 + Math.random() * 82;
        particles.push({
          kind: 'snow',
          x: x + (Math.random() - 0.5) * 10,
          y: y + (Math.random() - 0.5) * 8,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 10,
          size: 4 + Math.random() * 5.5,
          life: 0.42 + Math.random() * 0.32,
          maxLife: 0.74,
          color: 'rgba(226, 243, 255, 0.82)',
        });
      }
      for (let i = 0; i < (isPlayerHit ? 7 : 5); i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 30 + Math.random() * 75;
        particles.push({
          kind: 'flake',
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 12,
          size: 2.8 + Math.random() * 2.2,
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 5,
          life: 0.55 + Math.random() * 0.4,
          maxLife: 0.95,
          color: '#eef8ff',
        });
      }
    }

    function spawnTrailPuff(orn) {
      // Saugome trumpą riedėjimo pozicijų seką vientisam sniego lavinos šleifui
      if (!orn.trail) orn.trail = [];
      orn.trail.push({ x: orn.x, y: orn.y });
      if (orn.trail.length > 11) {
        orn.trail.shift();
      }

      // Minkšti sniego gūsiai už žaisliuko
      for (let k = 0; k < 2; k++) {
        particles.push({
          kind: 'snow',
          x: orn.x + (Math.random() - 0.5) * orn.r * 1.05,
          y: orn.y - orn.r * 0.3 + (Math.random() - 0.5) * 10,
          vx: -orn.vx * 0.16 + (Math.random() - 0.5) * 28,
          vy: -orn.vy * 0.18 - 10 + (Math.random() - 0.5) * 12,
          size: 4.5 + Math.random() * 5.2,
          life: 0.34 + Math.random() * 0.24,
          maxLife: 0.58,
          color: k === 0 ? 'rgba(218, 239, 255, 0.58)' : 'rgba(238, 248, 255, 0.42)',
        });
      }

      // Periodiškai atskriejančios smulkios snaigės iš lavinos šleifo
      if (Math.random() < 0.58) {
        particles.push({
          kind: 'flake',
          x: orn.x + (Math.random() - 0.5) * orn.r * 1.3,
          y: orn.y - orn.r * 0.2,
          vx: -orn.vx * 0.2 + (Math.random() - 0.5) * 42,
          vy: -orn.vy * 0.12 - 14 - Math.random() * 14,
          size: 2.3 + Math.random() * 2.0,
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 6,
          life: 0.46 + Math.random() * 0.32,
          maxLife: 0.78,
          color: 'rgba(238, 248, 255, 0.9)',
        });
      }
    }

    function playClink(context, volume = 0.045) {
      if (context.game && context.game.audio && typeof context.game.audio.playTone === 'function') {
        context.game.audio.playTone(980 + Math.random() * 320, 0.09, 'sine', volume, 0);
        context.game.audio.playTone(620 + Math.random() * 180, 0.12, 'triangle', volume * 0.8, 0.03);
      }
    }

    function queueWave(cfg, player) {
      const b = cfg.bounds;
      const minCount = cfg.waveCountMin || 2;
      const maxCount = cfg.waveCountMax || 3;
      const count = minCount + Math.floor(Math.random() * (maxCount - minCount + 1));
      const minSpace = cfg.minLaneSpacing || 185;
      const padX = (cfg.radiusMax || 27) + 28;
      const spawnY = b.y + 34;
      const safeDist = cfg.safeSpawnPlayerDist || 165;
      const dur = cfg.telegraphDuration || 0.65;

      const chosenX = [];
      for (let n = 0; n < count; n++) {
        let placed = null;
        for (let attempt = 0; attempt < 24; attempt++) {
          const cx = b.x + padX + Math.random() * Math.max(40, b.w - padX * 2);
          const tooCloseToOther = chosenX.some((ox) => Math.abs(ox - cx) < minSpace);
          if (tooCloseToOther) continue;
          if (Math.hypot(player.x - cx, player.y - spawnY) < safeDist) continue;
          placed = cx;
          break;
        }
        if (placed !== null) {
          chosenX.push(placed);
          const r = (cfg.radiusMin || 23) + Math.random() * ((cfg.radiusMax || 27) - (cfg.radiusMin || 23));
          const palette = PALETTE[Math.floor(Math.random() * PALETTE.length)];
          telegraphs.push({
            x: placed,
            y: spawnY,
            r,
            timer: dur,
            duration: dur,
            palette,
          });
        }
      }
    }

    function bounceOffCircle(orn, cx, cy, cr, restitution) {
      const dx = orn.x - cx;
      const dy = orn.y - cy;
      const dist = Math.hypot(dx, dy);
      const minDist = orn.r + cr;
      if (dist >= minDist) return false;

      const nx = dist > 0.001 ? dx / dist : (Math.random() < 0.5 ? -1 : 1);
      const ny = dist > 0.001 ? dy / dist : -1;
      // Išstumiame žaisliuką už kliūties ribos
      orn.x = cx + nx * (minDist + 2);
      orn.y = cy + ny * (minDist + 2);

      const dot = orn.vx * nx + orn.vy * ny;
      if (dot < 0) {
        orn.vx -= (1 + restitution) * dot * nx;
        orn.vy -= (1 + restitution) * dot * ny;
      }

      // Jei pataikė beveik tiesiai į viršų – pastumiame į šoną, kad nešokinėtų vietoje
      if (Math.abs(nx) < 0.28) {
        const side = nx >= 0 ? 1 : -1;
        orn.vx += side * (62 + Math.random() * 28);
      } else {
        orn.vx += (nx >= 0 ? 1 : -1) * 28;
      }

      // Užtikriname, kad žaisliukas toliau riedėtų žemyn šlaitu
      if (orn.vy < 45) {
        orn.vy = 55 + Math.random() * 25;
      }
      orn.bounceCount += 1;
      return true;
    }

    function bounceOffRect(orn, rect, restitution) {
      const closestX = Math.max(rect.x, Math.min(orn.x, rect.x + rect.w));
      const closestY = Math.max(rect.y, Math.min(orn.y, rect.y + rect.h));
      const dx = orn.x - closestX;
      const dy = orn.y - closestY;
      const dist = Math.hypot(dx, dy);
      if (dist >= orn.r) return false;

      const nx = dist > 0.001 ? dx / dist : 0;
      const ny = dist > 0.001 ? dy / dist : -1;
      orn.x = closestX + nx * (orn.r + 2);
      orn.y = closestY + ny * (orn.r + 2);

      const dot = orn.vx * nx + orn.vy * ny;
      if (dot < 0) {
        orn.vx -= (1 + restitution) * dot * nx;
        orn.vy -= (1 + restitution) * dot * ny;
      }
      if (Math.abs(orn.vx) < 40) {
        orn.vx += (Math.random() < 0.5 ? -1 : 1) * 65;
      }
      orn.bounceCount += 1;
      return true;
    }

    function bounceOffEllipse(orn, ex, ey, rx, ry, restitution) {
      // Švelnus atšokimas nuo klampių sniego pusnių elipsės
      const effRx = rx + orn.r * 0.65;
      const effRy = ry + orn.r * 0.65;
      const nx = (orn.x - ex) / effRx;
      const ny = (orn.y - ey) / effRy;
      const d2 = nx * nx + ny * ny;
      if (d2 >= 1) return false;

      const len = Math.hypot(nx, ny) || 1;
      const ux = nx / len;
      const uy = ny / len;
      orn.x = ex + ux * (effRx + 2);
      orn.y = ey + uy * (effRy + 2);

      const dot = orn.vx * ux + orn.vy * uy;
      if (dot < 0) {
        orn.vx -= (1 + restitution * 0.75) * dot * ux;
        orn.vy -= (1 + restitution * 0.75) * dot * uy;
      }
      orn.vx += (ux >= 0 ? 1 : -1) * 35;
      orn.bounceCount += 1;
      return true;
    }

    return {
      id: 'grinch-17-ornament-avalanche',
      day: 18,
      name: 'Žaisliukų lavina',
      shortDescription:
        'ŠV miško šlaite bangomis rieda dideli eglutės žaisliukai; atšoka nuo kliūčių, pataikę atima 1 snaigę.',
      enabled: true,

      init(context) {
        const cfg = context && context.config ? context.config.ORNAMENT_AVALANCHE : null;
        clearAll();
        waveTimer = (cfg && cfg.initialDelay) || 0.75;
        wasNearZone = false;
        enteredToastCooldown = 0;
      },

      reset(context) {
        const cfg = context && context.config ? context.config.ORNAMENT_AVALANCHE : null;
        clearAll();
        waveTimer = (cfg && cfg.initialDelay) || 0.75;
        wasNearZone = false;
      },

      onDisable() {
        clearAll();
        wasNearZone = false;
      },

      getStatusLabel(context) {
        const cfg = context && context.config ? context.config.ORNAMENT_AVALANCHE : null;
        if (!cfg || !cfg.bounds || !context.player) return null;
        if (isPlayerInBounds(context.player, cfg.bounds, 0)) {
          return 'Žaisliukų lavinos šlaitas';
        }
        return null;
      },

      update(dt, context) {
        const cfg = context.config.ORNAMENT_AVALANCHE;
        if (!cfg || !cfg.bounds) return;
        const b = cfg.bounds;
        const player = context.player;

        if (enteredToastCooldown > 0) {
          enteredToastCooldown = Math.max(0, enteredToastCooldown - dt);
        }

        // 1. Dalelių ir sudužimo blyksnių atnaujinimas
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.life -= dt;
          if (p.life <= 0) {
            particles.splice(i, 1);
            continue;
          }
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.kind === 'shard') {
            p.vy += 140 * dt;
            p.vx *= 0.96;
            p.rot += p.vrot * dt;
          } else if (p.kind === 'spark') {
            p.vy += 90 * dt;
            p.vx *= 0.91;
          } else if (p.kind === 'flake') {
            p.vx *= 0.95;
            p.vy *= 0.95;
            p.rot += p.vrot * dt;
          } else {
            p.vx *= 0.92;
            p.vy *= 0.92;
          }
        }
        for (let i = flashes.length - 1; i >= 0; i--) {
          flashes[i].life -= dt;
          if (flashes[i].life <= 0) {
            flashes.splice(i, 1);
          }
        }

        const nearZone = isPlayerInBounds(player, b, cfg.activationMargin || 280);
        const insideZone = isPlayerInBounds(player, b, 0);

        if (insideZone && enteredToastCooldown <= 0) {
          enteredToastCooldown = 18;
          context.showToast('Atsargiai! Šiaurės vakarų šlaite rieda Grinčo žaisliukų lavina!', 'warning');
        }
        if (nearZone && !wasNearZone) {
          waveTimer = Math.min(waveTimer, cfg.initialDelay || 0.75);
        }
        wasNearZone = nearZone;

        // 2. Bangų paleidimas (tik kai veikėjas arti lavinos šlaito)
        if (nearZone) {
          waveTimer -= dt;
          if (waveTimer <= 0) {
            queueWave(cfg, player);
            const minI = cfg.waveIntervalMin || 3.1;
            const maxI = cfg.waveIntervalMax || 4.1;
            waveTimer = minI + Math.random() * (maxI - minI);
          }
        }

        // 3. Įspėjamieji sniego gūsiai -> virsta riedančiais žaisliukais
        for (let i = telegraphs.length - 1; i >= 0; i--) {
          const tg = telegraphs[i];
          tg.timer -= dt;
          if (tg.timer <= 0) {
            telegraphs.splice(i, 1);
            const minVy = cfg.initialSpeedYMin || 120;
            const maxVy = cfg.initialSpeedYMax || 165;
            ornaments.push({
              x: tg.x,
              y: tg.y,
              r: tg.r,
              vx: (Math.random() - 0.5) * 64,
              vy: minVy + Math.random() * (maxVy - minVy),
              rot: Math.random() * Math.PI * 2,
              trail: [{ x: tg.x, y: tg.y }],
              trailTimer: 0,
              bounceCount: 0,
              stuckTimer: 0,
              age: 0,
              palette: tg.palette,
            });
          }
        }

        // 4. Riedančių žaisliukų fizika, atšokimai ir sudužimas
        const gravityY = cfg.gravityY || 160;
        const maxVy = cfg.maxSpeedY || 265;
        const restitution = cfg.bounceRestitution || 0.85;
        const maxBounces = cfg.maxBounces || 7;
        const maxAge = cfg.maxAge || 9.5;
        const obstacles = context.config.OBSTACLES || [];
        const drifts = context.config.SNOWDRIFTS || [];

        for (let i = ornaments.length - 1; i >= 0; i--) {
          const orn = ornaments[i];
          const prevX = orn.x;
          const prevY = orn.y;

          orn.age += dt;
          orn.vy = Math.min(maxVy, orn.vy + gravityY * dt);
          orn.x += orn.vx * dt;
          orn.y += orn.vy * dt;

          const speed = Math.hypot(orn.vx, orn.vy);
          orn.rot += (speed * dt) / Math.max(12, orn.r) * (orn.vx >= 0 ? 1 : -1);

          // Sniego pėdsakas ir lavinos šleifas
          orn.trailTimer -= dt;
          if (orn.trailTimer <= 0) {
            orn.trailTimer = 0.032;
            spawnTrailPuff(orn);
          }

          // Šoninės šlaito ribos (atšoka į vidų)
          if (orn.x - orn.r < b.x) {
            orn.x = b.x + orn.r + 1;
            orn.vx = Math.abs(orn.vx) * restitution + 24;
            orn.bounceCount += 1;
          } else if (orn.x + orn.r > b.x + b.w) {
            orn.x = b.x + b.w - orn.r - 1;
            orn.vx = -Math.abs(orn.vx) * restitution - 24;
            orn.bounceCount += 1;
          }

          // Viršutinė riba
          if (orn.y - orn.r < b.y) {
            orn.y = b.y + orn.r + 1;
            orn.vy = Math.max(85, Math.abs(orn.vy) * restitution);
          }

          // Kliūtys (medžiai, uolos, stačiakampiai)
          for (const o of obstacles) {
            if (o.shape === 'circle') {
              bounceOffCircle(orn, o.x, o.y, o.r, restitution);
            } else if (o.shape === 'rect') {
              bounceOffRect(orn, o, restitution);
            }
          }

          // Klampios pusnys (jei patektų į zoną)
          for (const d of drifts) {
            bounceOffEllipse(orn, d.x, d.y, d.rx, d.ry, restitution);
          }

          // Apsauga nuo įstrigimo vietoje
          const moved = Math.hypot(orn.x - prevX, orn.y - prevY);
          if (moved < 24 * dt) {
            orn.stuckTimer += dt;
          } else {
            orn.stuckTimer = 0;
          }

          // Sudūžta ties apatine šlaito riba arba per ilgai riedėjęs / įstrigęs
          if (orn.y + orn.r >= b.y + b.h || orn.bounceCount >= maxBounces || orn.stuckTimer >= 1.05 || orn.age >= maxAge) {
            spawnShatter(orn.x, Math.min(orn.y, b.y + b.h - 4), orn.palette, false);
            if (nearZone) {
              playClink(context, 0.028);
              if (insideZone) triggerLightShake(context, 0.10);
            }
            ornaments.splice(i, 1);
            continue;
          }

          // Susidūrimas su veikėju
          const hitDist = Math.hypot(player.x - orn.x, player.y - orn.y);
          if (hitDist <= orn.r + player.radius * 0.82) {
            spawnShatter(orn.x, orn.y, orn.palette, true);
            playClink(context, 0.065);
            triggerLightShake(context, 0.24);
            ornaments.splice(i, 1);
            const livesBefore = context.lives;
            const hit = context.damagePlayer(1, 'Žaisliukų lavina');
            if (hit && livesBefore <= 1) {
              return;
            }
          }
        }
      },

      renderGround(ctx, context) {
        const cfg = context.config.ORNAMENT_AVALANCHE;
        if (!cfg || !cfg.bounds) return;
        const b = cfg.bounds;
        const t = context.game ? context.game.elapsedVisualTime : 0;
        const cx = b.x + b.w * 0.5;

        ctx.save();

        // 1. Šaltesnis, tamsesnis šlaito koridorius iš minkštų permatomų radialinių gradientų (BE kieto clip ir BE šoninių juostų)
        const tintLobes = [
          { rx: 0.48, ry: 0.34, ox: 0, oy: 0.24, a: 0.52 },
          { rx: 0.42, ry: 0.30, ox: -0.14, oy: 0.38, a: 0.34 },
          { rx: 0.42, ry: 0.30, ox: 0.14, oy: 0.40, a: 0.34 },
          { rx: 0.46, ry: 0.32, ox: 0.0, oy: 0.58, a: 0.30 },
          { rx: 0.40, ry: 0.26, ox: -0.08, oy: 0.72, a: 0.18 },
          { rx: 0.40, ry: 0.26, ox: 0.10, oy: 0.74, a: 0.16 },
        ];
        for (const lobe of tintLobes) {
          const lx = cx + b.w * lobe.ox;
          const ly = b.y + b.h * lobe.oy;
          const radX = b.w * lobe.rx;
          const radY = b.h * lobe.ry;
          ctx.save();
          ctx.translate(lx, ly);
          ctx.scale(1, radY / radX);
          const g = ctx.createRadialGradient(0, 0, radX * 0.08, 0, 0, radX);
          g.addColorStop(0.0, `rgba(9, 25, 40, ${lobe.a.toFixed(2)})`);
          g.addColorStop(0.55, `rgba(12, 33, 52, ${(lobe.a * 0.48).toFixed(2)})`);
          g.addColorStop(1.0, 'rgba(12, 33, 52, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, radX, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Švelnus ledinis atspindys koridoriaus centre (taip pat išblunka radialiai iki 0)
        ctx.save();
        ctx.translate(cx, b.y + b.h * 0.42);
        ctx.scale(1, 0.85);
        const sheenR = b.w * 0.46;
        const sheen = ctx.createRadialGradient(0, 0, sheenR * 0.05, 0, 0, sheenR);
        sheen.addColorStop(0.0, 'rgba(190, 232, 255, 0.12)');
        sheen.addColorStop(0.6, 'rgba(155, 210, 248, 0.04)');
        sheen.addColorStop(1.0, 'rgba(155, 210, 248, 0)');
        ctx.fillStyle = sheen;
        ctx.beginPath();
        ctx.arc(0, 0, sheenR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // 2. Lėtai žemyn slenkančios įstrižos sniego juostos – kiekviena juosta turi savo skaidrų gradientą (0 -> pikas -> 0) be jokio clip()
        const bandSpacing = 128;
        const driftOffset = (t * 30) % bandSpacing;
        ctx.lineCap = 'round';
        for (let y = b.y + 40; y < b.y + b.h - 40; y += bandSpacing) {
          const yy = y + driftOffset;
          const normY = (yy - b.y) / b.h; // 0 viršuje -> 1 apačioje
          if (normY < 0.04 || normY > 0.94) continue;

          // Sklandus išblukimas tiek viršuje (prie briaunos), tiek apačioje (jokio kieto pjūvio)
          const topFade = Math.min(1, (normY - 0.04) / 0.14);
          const bottomFade = Math.max(0, 1 - Math.max(0, (normY - 0.56) / 0.38));
          const peakAlpha = topFade * bottomFade * 0.15;
          if (peakAlpha <= 0.004) continue;

          const x0 = b.x + 25;
          const y0 = yy - 42;
          const x1 = b.x + b.w - 25;
          const y1 = yy + 62;

          const bandGrad = ctx.createLinearGradient(x0, y0, x1, y1);
          bandGrad.addColorStop(0.0, 'rgba(210, 238, 255, 0)');
          bandGrad.addColorStop(0.24, `rgba(210, 238, 255, ${(peakAlpha * 0.65).toFixed(3)})`);
          bandGrad.addColorStop(0.50, `rgba(225, 244, 255, ${peakAlpha.toFixed(3)})`);
          bandGrad.addColorStop(0.76, `rgba(210, 238, 255, ${(peakAlpha * 0.65).toFixed(3)})`);
          bandGrad.addColorStop(1.0, 'rgba(210, 238, 255, 0)');

          ctx.strokeStyle = bandGrad;
          ctx.lineWidth = 22;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.stroke();

          // Plona šviesi vėjo gija juostos viduryje
          const threadGrad = ctx.createLinearGradient(x0, y0 + 6, x1, y1 + 6);
          threadGrad.addColorStop(0.0, 'rgba(240, 250, 255, 0)');
          threadGrad.addColorStop(0.3, `rgba(240, 250, 255, ${(peakAlpha * 0.7).toFixed(3)})`);
          threadGrad.addColorStop(0.7, `rgba(240, 250, 255, ${(peakAlpha * 0.7).toFixed(3)})`);
          threadGrad.addColorStop(1.0, 'rgba(240, 250, 255, 0)');
          ctx.strokeStyle = threadGrad;
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(x0, y0 + 6);
          ctx.lineTo(x1, y1 + 6);
          ctx.stroke();
        }

        // 3. Organiški, nelygūs minkšti sniego / pūgos akcentai ties šlaito apačia (vietoj horizontalaus brūkšnio)
        const bottomDrifts = [
          { x: 0.18, y: 0.92, r: 88, a: 0.13 },
          { x: 0.34, y: 0.96, r: 105, a: 0.14 },
          { x: 0.51, y: 0.94, r: 118, a: 0.15 },
          { x: 0.67, y: 0.97, r: 96, a: 0.12 },
          { x: 0.81, y: 0.91, r: 82, a: 0.10 },
          { x: 0.42, y: 0.88, r: 74, a: 0.09 },
          { x: 0.61, y: 0.89, r: 78, a: 0.09 },
        ];
        for (const dr of bottomDrifts) {
          const dx = b.x + b.w * dr.x;
          const dy = b.y + b.h * dr.y;
          ctx.save();
          ctx.translate(dx, dy);
          ctx.scale(1.35, 0.52);
          const dg = ctx.createRadialGradient(0, 0, dr.r * 0.08, 0, 0, dr.r);
          dg.addColorStop(0.0, `rgba(218, 240, 255, ${dr.a.toFixed(3)})`);
          dg.addColorStop(0.55, `rgba(195, 226, 248, ${(dr.a * 0.42).toFixed(3)})`);
          dg.addColorStop(1.0, 'rgba(195, 226, 248, 0)');
          ctx.fillStyle = dg;
          ctx.beginPath();
          ctx.arc(0, 0, dr.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // 4. Aiški viršutinė šlaito / skardžio riedėjimo riba su švelniais šoniniais galais
        ctx.save();
        const cliffShadow = ctx.createLinearGradient(b.x, b.y + 18, b.x, b.y + 78);
        cliffShadow.addColorStop(0, 'rgba(4, 12, 22, 0.58)');
        cliffShadow.addColorStop(0.55, 'rgba(7, 19, 32, 0.22)');
        cliffShadow.addColorStop(1, 'rgba(7, 19, 32, 0)');
        ctx.fillStyle = cliffShadow;
        ctx.beginPath();
        ctx.ellipse(cx, b.y + 34, b.w * 0.45, 36, 0, 0, Math.PI * 2);
        ctx.fill();

        const ridgeGrad = ctx.createLinearGradient(b.x + 20, b.y, b.x + b.w - 20, b.y);
        ridgeGrad.addColorStop(0.0, 'rgba(201, 228, 248, 0)');
        ridgeGrad.addColorStop(0.10, 'rgba(201, 228, 248, 0.92)');
        ridgeGrad.addColorStop(0.90, 'rgba(201, 228, 248, 0.92)');
        ridgeGrad.addColorStop(1.0, 'rgba(201, 228, 248, 0)');
        ctx.fillStyle = ridgeGrad;
        ctx.beginPath();
        ctx.moveTo(b.x + 24, b.y + 6);
        ctx.lineTo(b.x + b.w - 24, b.y + 6);
        const ridgeSteps = 12;
        for (let i = ridgeSteps; i >= 0; i--) {
          const rx = b.x + 24 + ((b.w - 48) * i) / ridgeSteps;
          const ry = b.y + 28 + Math.sin(i * 1.45) * 8 + (i % 2 === 0 ? 5 : -2);
          ctx.lineTo(rx, ry);
        }
        ctx.closePath();
        ctx.fill();

        const rimGrad = ctx.createLinearGradient(b.x + 24, b.y, b.x + b.w - 24, b.y);
        rimGrad.addColorStop(0.0, 'rgba(242, 250, 255, 0)');
        rimGrad.addColorStop(0.12, 'rgba(242, 250, 255, 0.85)');
        rimGrad.addColorStop(0.88, 'rgba(242, 250, 255, 0.85)');
        rimGrad.addColorStop(1.0, 'rgba(242, 250, 255, 0)');
        ctx.strokeStyle = rimGrad;
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let i = 0; i <= ridgeSteps; i++) {
          const rx = b.x + 24 + ((b.w - 48) * i) / ridgeSteps;
          const ry = b.y + 24 + Math.sin(i * 1.45) * 6;
          if (i === 0) ctx.moveTo(rx, ry);
          else ctx.lineTo(rx, ry);
        }
        ctx.stroke();
        ctx.restore();

        ctx.restore();
      },

      renderUnderPlayer(ctx, context) {
        const cfg = context.config.ORNAMENT_AVALANCHE;
        if (!cfg || !cfg.bounds) return;

        // 1. Įspėjamieji sniego gūsiai ties viršutine briauna prieš pasirodant žaisliukams
        for (const tg of telegraphs) {
          const prog = 1 - tg.timer / tg.duration;
          ctx.save();
          ctx.translate(tg.x, tg.y);

          const puffGrad = ctx.createRadialGradient(0, 0, 3, 0, 0, 14 + prog * tg.r * 1.15);
          puffGrad.addColorStop(0, `rgba(245, 252, 255, ${(0.5 + prog * 0.45).toFixed(2)})`);
          puffGrad.addColorStop(0.6, `rgba(195, 230, 255, ${(0.28 + prog * 0.32).toFixed(2)})`);
          puffGrad.addColorStop(1, 'rgba(195, 230, 255, 0)');
          ctx.fillStyle = puffGrad;
          ctx.beginPath();
          ctx.arc(0, 0, 14 + prog * tg.r * 1.15, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = tg.palette.stripe;
          ctx.globalAlpha = 0.42 + prog * 0.52;
          ctx.lineWidth = 2.4;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(0, 8);
          ctx.lineTo(0, 26 + prog * 24);
          ctx.moveTo(-6, 19 + prog * 24);
          ctx.lineTo(0, 26 + prog * 24);
          ctx.lineTo(6, 19 + prog * 24);
          ctx.stroke();
          ctx.restore();
        }

        // 2. Trumpas sniego lavinos šleifas ir dvisluoksniai kontaktiniai šešėliai (po medžiais ir žaisliukais)
        for (const orn of ornaments) {
          const trail = orn.trail;
          if (trail && trail.length >= 2) {
            ctx.save();
            for (let i = 0; i < trail.length; i++) {
              const frac = (i + 1) / trail.length;
              const pt = trail[i];
              const rad = orn.r * (0.24 + frac * 0.72);
              const alpha = frac * frac * 0.28;
              ctx.fillStyle = `rgba(222, 241, 255, ${alpha.toFixed(3)})`;
              ctx.beginPath();
              ctx.arc(pt.x, pt.y + 4, rad, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }

          const hop = Math.abs(Math.sin(orn.rot * 1.4)) * 2.8;
          ctx.save();
          ctx.translate(orn.x, orn.y);
          ctx.fillStyle = 'rgba(4, 10, 18, 0.28)';
          ctx.beginPath();
          ctx.ellipse(5, orn.r * 0.74 + hop * 0.5, orn.r * 1.04, orn.r * 0.46, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = 'rgba(2, 7, 14, 0.54)';
          ctx.beginPath();
          ctx.ellipse(2, orn.r * 0.68, orn.r * (0.72 - hop * 0.03), orn.r * (0.3 - hop * 0.015), 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      },

      getRenderables() {
        return ornaments.map((orn) => ({
          y: orn.y,
          draw(ctx) {
            const pal = orn.palette;
            const hop = Math.abs(Math.sin(orn.rot * 1.4)) * 2.8;
            ctx.save();
            ctx.translate(orn.x, orn.y - hop);

            const sphereGrad = ctx.createRadialGradient(-orn.r * 0.34, -orn.r * 0.34, orn.r * 0.12, 0, 0, orn.r);
            sphereGrad.addColorStop(0, pal.highlight);
            sphereGrad.addColorStop(0.42, pal.base);
            sphereGrad.addColorStop(0.88, pal.dark);
            sphereGrad.addColorStop(1, '#09111a');
            ctx.fillStyle = sphereGrad;
            ctx.beginPath();
            ctx.arc(0, 0, orn.r, 0, Math.PI * 2);
            ctx.fill();

            ctx.save();
            ctx.rotate(orn.rot);
            ctx.beginPath();
            ctx.arc(0, 0, orn.r - 1, 0, Math.PI * 2);
            ctx.clip();

            ctx.strokeStyle = pal.stripe;
            ctx.globalAlpha = 0.78;
            ctx.lineWidth = 4.2;
            ctx.beginPath();
            ctx.moveTo(-orn.r, 0);
            ctx.lineTo(orn.r, 0);
            ctx.stroke();

            ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
            ctx.lineWidth = 2;
            ctx.setLineDash([4, 5]);
            ctx.beginPath();
            ctx.moveTo(-orn.r, -6.5);
            ctx.lineTo(orn.r, -6.5);
            ctx.moveTo(-orn.r, 6.5);
            ctx.lineTo(orn.r, 6.5);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.fillStyle = 'rgba(232, 246, 255, 0.28)';
            ctx.beginPath();
            ctx.arc(orn.r * 0.32, orn.r * 0.28, orn.r * 0.42, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            ctx.save();
            ctx.rotate(orn.rot);
            ctx.fillStyle = '#e8c05a';
            ctx.strokeStyle = '#6b4d0e';
            ctx.lineWidth = 1.4;
            ctx.fillRect(-5, -orn.r - 3.5, 10, 5.5);
            ctx.strokeRect(-5, -orn.r - 3.5, 10, 5.5);
            ctx.restore();

            ctx.strokeStyle = 'rgba(210, 238, 255, 0.36)';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(0, 0, orn.r, 0, Math.PI * 2);
            ctx.stroke();

            ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
            ctx.beginPath();
            ctx.ellipse(-orn.r * 0.36, -orn.r * 0.38, orn.r * 0.3, orn.r * 0.14, -0.65, 0, Math.PI * 2);
            ctx.fill();

            ctx.restore();
          },
        }));
      },

      renderOverPlayer(ctx) {
        // Sudužimo blyksniai (ryškus baltas branduolys + besiplečiantis žiedas)
        for (const fl of flashes) {
          const prog = 1 - fl.life / fl.maxLife;
          const alpha = Math.max(0, 1 - prog);
          const curR = fl.maxR * (0.28 + prog * 0.72);
          ctx.save();
          ctx.translate(fl.x, fl.y);

          const burstGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, curR);
          burstGrad.addColorStop(0, `rgba(255, 255, 255, ${(alpha * 0.92).toFixed(2)})`);
          burstGrad.addColorStop(0.45, fl.color);
          burstGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.globalAlpha = alpha * 0.78;
          ctx.fillStyle = burstGrad;
          ctx.beginPath();
          ctx.arc(0, 0, curR, 0, Math.PI * 2);
          ctx.fill();

          ctx.globalAlpha = alpha * 0.85;
          ctx.strokeStyle = fl.ringColor;
          ctx.lineWidth = 2.8 * (1 - prog * 0.6);
          ctx.beginPath();
          ctx.arc(0, 0, curR * 0.92, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Sniego pėdsakai, 6-kampės snaigės, kibirkštys ir spalvotos sudužusio stiklo šukės
        for (const p of particles) {
          const alpha = Math.max(0, p.life / p.maxLife);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(p.x, p.y);
          if (p.kind === 'shard') {
            ctx.rotate(p.rot);
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.moveTo(0, -p.size);
            ctx.lineTo(p.size * 0.8, p.size * 0.75);
            ctx.lineTo(-p.size * 0.7, p.size * 0.45);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
            ctx.lineWidth = 0.8;
            ctx.stroke();
          } else if (p.kind === 'spark') {
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(0, 0, p.size, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.kind === 'flake') {
            ctx.rotate(p.rot);
            ctx.strokeStyle = p.color;
            ctx.lineWidth = 1.1;
            const s = p.size;
            ctx.beginPath();
            for (let a = 0; a < 3; a++) {
              const ang = (Math.PI * a) / 3;
              ctx.moveTo(Math.cos(ang) * -s, Math.sin(ang) * -s);
              ctx.lineTo(Math.cos(ang) * s, Math.sin(ang) * s);
            }
            ctx.stroke();
          } else {
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(0, 0, p.size, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      },
    };
  }

  /**
   * 18 trukdis (gr. 19 d.) – Grinčo šuo (Maksas).
   * Šuo seka veikėjo pėdsakais. Kol veikėjas juda – laikosi atstumo; sustojus vietoje
   * kaupiasi spaudimas ir šuo priartėja, pagriebia batą bei nubėga į netolimą pasiekiamą
   * vietą. Be bato taikomas `bootlessMult` daugiklis (derinamas su kitais trukdžiais).
   * Prie 15-ojo trukdžio („Užburtos eglutės“) ir esant bet kokiam modalui šuo sustoja ir palaukia.
   */
  function createGrinchDogSabotage() {
    let dog = {
      x: 340,
      y: 2550,
      facingX: 1,
      facingY: 0,
      runCycle: 0,
    };
    let mode = 'tracking'; // 'tracking' | 'waiting_safe' | 'fleeing' | 'holding_boot'
    let bootStolen = false;
    let bootPos = null; // { x, y }
    let fleeTarget = null; // { x, y }
    let fleeWaypoints = []; // [{ x, y }] – tarpiniai taškai (pvz., einant ežero pėdsakų taku)
    let cachedSmoothLakeTracks = null;
    let trail = []; // [{ x, y }]
    let pawPrints = []; // [{ x, y, angle, life, maxLife }]
    let pawTimer = 0;
    let stillTimer = 0;
    let graceTimer = 3.5;
    let recoverCooldown = 0;
    let fleeEscapeTimer = 0;
    let wasProtected = false;
    let lastPlayerX = null;
    let lastPlayerY = null;
    let sparkles = [];
    let statusTimer = 0;
    let statusMessage = '';

    // === Respawn / teleportacijos sinchronizacija (tik įlūžus ant ledo, grįžus į checkpoint ar startą) ===
    function findRespawnSpotInSight(anchorX, anchorY, context) {
      const config = (context && context.config) || {};
      const cfg = config.GRINCH_DOG || {};
      const margin = cfg.worldMargin || 125;
      const worldW = config.WORLD_WIDTH || 5775;
      const worldH = config.WORLD_HEIGHT || 3850;
      const canvas = context && context.game && context.game.canvas;
      const viewHalfW = canvas && canvas.width ? canvas.width * 0.5 : 460;
      const viewHalfH = canvas && canvas.height ? canvas.height * 0.5 : 300;
      const visDist = Math.max(145, Math.min(220, Math.floor(Math.min(viewHalfW, viewHalfH) * 0.62)));

      // Jei veikėjas yra ant ledo tilto – šuo atsiranda ant pačios tilto dangos (viduje turėklų)
      if (isOnBridgeArea(anchorX, anchorY, config, 28)) {
        const info = getBridgeInfo(config);
        if (info) {
          const safeY = Math.round(Math.max(info.yMin, Math.min(info.yMax, anchorY)));
          const candX = Math.round(Math.max(info.xMin, Math.min(info.xMax, anchorX - visDist)));
          return { x: candX, y: safeY };
        }
      }

      // Jei veikėjas grąžintas ant užšalusio ežero takelio – šuo atsiranda ant to paties saugaus takelio matomumo zonoje
      const ti = config.THIN_ICE_SETTINGS;
      if (ti && ti.bounds && circleRectOverlap(anchorX, anchorY, 45, ti.bounds)) {
        const nearest = findNearestTrackPoint(anchorX, anchorY, config);
        if (nearest && nearest.poly && nearest.poly.length >= 2) {
          const poly = nearest.poly;
          let bestPt = null;
          let bestDiff = Infinity;
          for (const dir of [-1, 1]) {
            let acc = 0;
            let idx = nearest.index;
            while (idx + dir >= 0 && idx + dir < poly.length) {
              const prev = poly[idx];
              idx += dir;
              const cur = poly[idx];
              acc += Math.hypot(cur[0] - prev[0], cur[1] - prev[1]);
              if (acc >= visDist * 0.72) {
                const diff = Math.abs(Math.hypot(cur[0] - anchorX, cur[1] - anchorY) - visDist);
                if (diff < bestDiff) {
                  bestDiff = diff;
                  bestPt = { x: Math.round(cur[0]), y: Math.round(cur[1]) };
                }
                if (acc >= visDist * 1.15) break;
              }
            }
          }
          if (bestPt) return bestPt;
          return { x: Math.round(nearest.x), y: Math.round(nearest.y) };
        }
      }

      const dirs = [
        [-1, 0], [-0.86, 0.5], [-0.86, -0.5], [0, 1],
        [1, 0], [0, -1], [0.7, 0.7], [0.7, -0.7],
      ];
      for (const [dx, dy] of dirs) {
        const cx = Math.round(anchorX + dx * visDist);
        const cy = Math.round(anchorY + dy * visDist);
        if (cx < margin || cx > worldW - margin || cy < margin || cy > worldH - margin) continue;
        if (ti && ti.bounds && circleRectOverlap(cx, cy, 24, ti.bounds)) continue;
        let blocked = false;
        for (const o of config.OBSTACLES || []) {
          if (o.shape === 'circle' && Math.hypot(cx - o.x, cy - o.y) < o.r + 28) { blocked = true; break; }
          if (o.shape === 'rect' && circleRectOverlap(cx, cy, 28, o)) { blocked = true; break; }
        }
        if (!blocked) return { x: cx, y: cy };
      }

      const fb = clampDogToBridgeIfOverChasm(
        Math.max(margin, Math.min(worldW - margin, Math.round(anchorX - visDist))),
        Math.max(margin, Math.min(worldH - margin, Math.round(anchorY))),
        config
      );
      return { x: Math.round(fb.x), y: Math.round(fb.y) };
    }

    function syncDogOnRespawn(anchorX, anchorY, context, options = {}) {
      const cfg = (context && context.config && context.config.GRINCH_DOG) || {};
      const spot = findRespawnSpotInSight(anchorX, anchorY, context);
      dog.x = spot.x;
      dog.y = spot.y;
      dog.facingX = anchorX >= dog.x ? 1 : -1;
      dog.facingY = 0;
      dog.runCycle = 0;
      mode = 'tracking';
      bootStolen = false;
      bootPos = null;
      fleeTarget = null;
      fleeWaypoints = [];
      trail = [{ x: anchorX, y: anchorY }];
      pawPrints = [];
      pawTimer = 0;
      stillTimer = 0;
      fleeEscapeTimer = 0;
      wasProtected = false;
      lastPlayerX = anchorX;
      lastPlayerY = anchorY;
      const grace = typeof options.grace === 'number' ? options.grace : cfg.postModalGrace || 2.0;
      if (options.fullReset) {
        graceTimer = grace;
        recoverCooldown = 0;
        sparkles = [];
        statusTimer = 0;
        statusMessage = '';
      } else {
        graceTimer = Math.max(graceTimer, grace);
      }
    }

    function resetDogNearStart(context, reason = 'restart') {
      const cfg = (context && context.config && context.config.GRINCH_DOG) || {};
      const start = (context && context.config && context.config.PLAYER_START) || { x: 735, y: 2975 };
      const usePlayerPos = reason === 'checkpoint' && context && context.player;
      const anchorX = usePlayerPos ? context.player.x : start.x;
      const anchorY = usePlayerPos ? context.player.y : start.y;
      const grace = reason === 'checkpoint' ? Math.max(cfg.postModalGrace || 1.6, 2.2) : cfg.initialGrace || 3.5;
      syncDogOnRespawn(anchorX, anchorY, context, { fullReset: true, grace });
    }

    function spawnBurst(x, y, colors, count = 14) {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
        const spd = 34 + Math.random() * 82;
        sparkles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 10,
          r: 2.2 + Math.random() * 2.6,
          life: 0.42 + Math.random() * 0.35,
          maxLife: 0.77,
          color: colors[i % colors.length],
        });
      }
    }

    function playBark(context) {
      if (context.game && context.game.audio && typeof context.game.audio.playTone === 'function') {
        context.game.audio.playTone(340, 0.08, 'sawtooth', 0.045, 0);
        context.game.audio.playTone(460, 0.07, 'triangle', 0.05, 0.09);
      }
    }

    function isPlayerInEnchantedProtection(player, context) {
      const cfg15 = context.config && context.config.ENCHANTED_TREES;
      if (!cfg15) return null;

      // Tikriname ar 15-asis trukdis įjungtas (jei yra sabotageManager)
      let sab15 = null;
      if (context.game && context.game.sabotageManager) {
        sab15 = context.game.sabotageManager.sabotages.find((s) => s.id === 'grinch-15-enchanted-trees');
      }
      if (sab15 && !sab15.enabled) return null;

      const safeR = (cfg15.activateRadius || 215) + 32;
      const centers = [cfg15.clearingCenter, cfg15.eastClearingCenter].filter(Boolean);

      // Jei aktyvus sekos mirksėjimas / įvedimas arba veikėjas yra bet kurioje 15-ojo trukdžio eglučių proskynoje
      const puzzleRunning = sab15 && typeof sab15.isPuzzleActive === 'function' && sab15.isPuzzleActive();
      for (const c of centers) {
        const d = Math.hypot(player.x - c.x, player.y - c.y);
        if (d <= safeR || (puzzleRunning && d <= safeR + 120)) {
          return { center: c, radius: safeR };
        }
      }
      return null;
    }

    function isModalRecentlyClosed(context, cfg) {
      if (!context.game) return false;
      if (context.game.state && context.game.state !== 'PLAYING') return true;
      if (typeof context.game.lastModalClosedTime === 'number') {
        const sinceClose = context.game.elapsedVisualTime - context.game.lastModalClosedTime;
        if (sinceClose >= 0 && sinceClose < (cfg.postModalGrace || 1.6)) {
          return true;
        }
      }
      return false;
    }

    function circleRectOverlap(cx, cy, r, rect) {
      const nx = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
      const ny = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
      return Math.hypot(cx - nx, cy - ny) < r;
    }

    function isPointSafeForBoot(x, y, player, config, cfg) {
      const margin = cfg.worldMargin || 125;
      const worldW = config.WORLD_WIDTH || 4950;
      const worldH = config.WORLD_HEIGHT || 3300;
      if (x < margin || x > worldW - margin || y < margin || y > worldH - margin) {
        return false;
      }

      // Neleidžiame batui atsidurti kliūtyse, tarpeklyje ar už užrakintos užtvaros
      for (const o of config.OBSTACLES || []) {
        if (o.shape === 'circle' && Math.hypot(x - o.x, y - o.y) < o.r + 34) return false;
        if (o.shape === 'rect' && circleRectOverlap(x, y, 34, o)) return false;
      }
      for (const f of config.TERRAIN_FEATURES || []) {
        if (f.type === 'chasm' && circleRectOverlap(x, y, 24, f)) {
          const bridge = (config.TERRAIN_FEATURES || []).find((b) => b.type === 'bridge');
          if (!bridge || !circleRectOverlap(x, y, 0, bridge)) return false;
        }
      }

      // Neleidžiame mesti bato kitoje eglučių užtvaros, sniego senio ar olos vartų pusėje (tik to barjero Y juostoje)
      const et = config.ENCHANTED_TREES;
      if (et && et.barrier) {
        const bx = et.barrier.x + et.barrier.w / 2;
        const inEtY =
          (player.y >= et.barrier.y - 60 && player.y <= et.barrier.y + et.barrier.h + 60) ||
          (y >= et.barrier.y - 60 && y <= et.barrier.y + et.barrier.h + 60);
        if (inEtY && ((player.x < bx && x > bx - 35) || (player.x > bx && x < bx + 35))) return false;
        // Taip pat nemetame tiesiai į eglučių atminties proskyną
        const safeR = (et.activateRadius || 215) + 25;
        if (et.clearingCenter && Math.hypot(x - et.clearingCenter.x, y - et.clearingCenter.y) < safeR) return false;
        if (et.eastClearingCenter && Math.hypot(x - et.eastClearingCenter.x, y - et.eastClearingCenter.y) < safeR) return false;
      }
      if (config.RIDDLE_GUARDIAN && config.RIDDLE_GUARDIAN.barrier) {
        const rb = config.RIDDLE_GUARDIAN.barrier;
        const rbx = rb.x + rb.w / 2;
        const inRbY =
          (player.y >= rb.y - 80 && player.y <= rb.y + rb.h + 80) ||
          (y >= rb.y - 80 && y <= rb.y + rb.h + 80);
        if (inRbY && ((player.x < rbx && x > rbx - 35) || (player.x > rbx && x < rbx + 35))) return false;
      }
      for (const g of config.LOCKED_GATES || []) {
        if (circleRectOverlap(x, y, 40, g)) return false;
        if (g.orientation === 'vertical') {
          const gx = g.x + g.w / 2;
          const inGateY =
            (player.y >= g.y - 80 && player.y <= g.y + g.h + 80) ||
            (y >= g.y - 80 && y <= g.y + g.h + 80);
          if (inGateY && ((player.x < gx && x > gx - 35) || (player.x > gx && x < gx + 35))) return false;
        } else {
          const gy = g.y + g.h / 2;
          const inGateX =
            (player.x >= g.x - 80 && player.x <= g.x + g.w + 80) ||
            (x >= g.x - 80 && x <= g.x + g.w + 80);
          if (inGateX && ((player.y > gy && y < gy + 35) || (player.y < gy && y > gy - 35))) return false;
        }
      }

      // Ant trapaus ežero ledo batas gali būti tik ant saugaus (suapvalinto) žalių pėdsakų tako
      const ti = config.THIN_ICE_SETTINGS;
      if (ti && ti.bounds && circleRectOverlap(x, y, 22, ti.bounds)) {
        const tracks = getSmoothedLakeTracks(config);
        let onTrack = false;
        const hw = (ti.safeHalfWidth || 55) * 0.62;
        for (const poly of tracks) {
          for (let i = 0; i < poly.length - 1; i++) {
            const [x1, y1] = poly[i];
            const [x2, y2] = poly[i + 1];
            const dx = x2 - x1;
            const dy = y2 - y1;
            const l2 = dx * dx + dy * dy;
            const tt = l2 < 0.001 ? 0 : Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / l2));
            if (Math.hypot(x - (x1 + tt * dx), y - (y1 + tt * dy)) <= hw) {
              onTrack = true;
              break;
            }
          }
          if (onTrack) break;
        }
        if (!onTrack) return false;
      }

      return true;
    }

    function smoothLakePolyline(pts, subdivisions = 14) {
      if (!pts || pts.length < 3) return pts ? pts.map((p) => [p[0], p[1]]) : [];
      const out = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[Math.max(0, i - 1)];
        const p1 = pts[i];
        const p2 = pts[i + 1];
        const p3 = pts[Math.min(pts.length - 1, i + 2)];
        for (let s = 0; s < subdivisions; s++) {
          const t = s / subdivisions;
          const t2 = t * t;
          const t3 = t2 * t;
          const x =
            0.5 *
            (2 * p1[0] +
              (-p0[0] + p2[0]) * t +
              (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
              (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
          const y =
            0.5 *
            (2 * p1[1] +
              (-p0[1] + p2[1]) * t +
              (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
              (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
          out.push([x, y]);
        }
      }
      const last = pts[pts.length - 1];
      out.push([last[0], last[1]]);
      return out;
    }

    function getSmoothedLakeTracks(config) {
      if (!cachedSmoothLakeTracks) {
        cachedSmoothLakeTracks = ((config && config.THIN_ICE_TRACKS) || []).map((poly) => smoothLakePolyline(poly, 14));
      }
      return cachedSmoothLakeTracks;
    }

    function findNearestTrackPoint(x, y, config) {
      const tracks = getSmoothedLakeTracks(config);
      let best = null;
      let bestDist = Infinity;
      for (let ti = 0; ti < tracks.length; ti++) {
        const poly = tracks[ti];
        for (let i = 0; i < poly.length; i++) {
          const d = Math.hypot(x - poly[i][0], y - poly[i][1]);
          if (d < bestDist) {
            bestDist = d;
            best = { poly, index: i, x: poly[i][0], y: poly[i][1], dist: d };
          }
        }
      }
      return best;
    }

    function pickLakeTrackFlee(player, config, cfg) {
      const nearest = findNearestTrackPoint(player.x, player.y, config);
      if (!nearest || !nearest.poly || nearest.poly.length < 2) return null;

      const poly = nearest.poly;
      const startIdx = nearest.index;
      const maxDist = cfg.fleeMaxDist || 470;
      const desiredDists = [maxDist, 390, cfg.fleeMinDist || 330, 260, 190];
      const minNoOverlapDist = (cfg.recoverRadius || 44) + (player.radius || 18) * 0.4 + 34;

      // 1. Pagrindinis bėgimas abiem kryptimis palei žalių pėdsakų taką
      let bestChoice = null;
      for (const targetArc of desiredDists) {
        for (const dir of [1, -1]) {
          let acc = 0;
          let idx = startIdx;
          const waypoints = [];
          while (idx + dir >= 0 && idx + dir < poly.length) {
            const prev = poly[idx];
            idx += dir;
            const cur = poly[idx];
            acc += Math.hypot(cur[0] - prev[0], cur[1] - prev[1]);
            const curPlayerDist = Math.hypot(cur[0] - player.x, cur[1] - player.y);
            // Kas kelis tarpinius taškus išsaugome kelio posūkį (tik toliau nuo žaidėjo, kad šuo nekirstų per jį atgal)
            if (
              curPlayerDist >= minNoOverlapDist * 0.7 &&
              (waypoints.length === 0 ||
                Math.hypot(cur[0] - waypoints[waypoints.length - 1].x, cur[1] - waypoints[waypoints.length - 1].y) >= 48)
            ) {
              waypoints.push({ x: Math.round(cur[0]), y: Math.round(cur[1]) });
            }
            if (acc >= targetArc || curPlayerDist >= maxDist - 8) break;
          }
          const endPt = poly[idx];
          const straightDist = Math.hypot(endPt[0] - player.x, endPt[1] - player.y);
          if (straightDist >= Math.max(150, minNoOverlapDist) && isPointSafeForBoot(endPt[0], endPt[1], player, config, cfg)) {
            const target = { x: Math.round(endPt[0]), y: Math.round(endPt[1]) };
            if (waypoints.length === 0 || Math.hypot(target.x - waypoints[waypoints.length - 1].x, target.y - waypoints[waypoints.length - 1].y) > 10) {
              waypoints.push(target);
            }
            if (!bestChoice || straightDist > bestChoice.straightDist) {
              bestChoice = { target, waypoints, straightDist };
            }
          }
        }
        if (bestChoice) return bestChoice;
      }

      // 2. Anti-overlap fallback išilgai ežero tako ašies: jei pagrindinė atranka nerado taško,
      // renkame laisvą tako tašką toliau už recoverRadius (nepriklausomai nuo posūkio), kad šuo nepriliptų prie žaidėjo
      let fallbackChoice = null;
      for (const dir of [1, -1]) {
        let idx = startIdx;
        const waypoints = [];
        while (idx + dir >= 0 && idx + dir < poly.length) {
          idx += dir;
          const cur = poly[idx];
          if (waypoints.length === 0 || Math.hypot(cur[0] - waypoints[waypoints.length - 1].x, cur[1] - waypoints[waypoints.length - 1].y) >= 48) {
            waypoints.push({ x: Math.round(cur[0]), y: Math.round(cur[1]) });
          }
          const straightDist = Math.hypot(cur[0] - player.x, cur[1] - player.y);
          if (straightDist < minNoOverlapDist) continue;
          let hitsObs = false;
          for (const o of config.OBSTACLES || []) {
            if (o.shape === 'circle' && Math.hypot(cur[0] - o.x, cur[1] - o.y) < o.r + 22) {
              hitsObs = true;
              break;
            }
            if (o.shape === 'rect' && circleRectOverlap(cur[0], cur[1], 22, o)) {
              hitsObs = true;
              break;
            }
          }
          if (hitsObs) continue;
          const target = { x: Math.round(cur[0]), y: Math.round(cur[1]) };
          const wp = waypoints.slice();
          if (wp.length === 0 || Math.hypot(target.x - wp[wp.length - 1].x, target.y - wp[wp.length - 1].y) > 10) {
            wp.push(target);
          }
          if (!fallbackChoice || (straightDist <= maxDist && straightDist > fallbackChoice.straightDist)) {
            fallbackChoice = { target, waypoints: wp, straightDist };
          }
          if (straightDist >= maxDist * 0.85) break;
        }
      }
      return fallbackChoice;
    }

    function clampLakeDogToRadius(player, config, cfg) {
      const ti = config.THIN_ICE_SETTINGS;
      if (!ti || !ti.bounds) return null;
      const onLake =
        circleRectOverlap(player.x, player.y, 45, ti.bounds) ||
        circleRectOverlap(dog.x, dog.y, 45, ti.bounds);
      if (!onLake) return null;

      const pNear = findNearestTrackPoint(player.x, player.y, config);
      const dNear = findNearestTrackPoint(dog.x, dog.y, config);
      if (!pNear || !dNear || pNear.poly !== dNear.poly || pNear.poly.length < 2) return null;
      if (dNear.index === pNear.index) return null;

      const poly = pNear.poly;
      const maxDist = cfg.fleeMaxDist || 470;
      const targetDist = Math.max(180, maxDist - 35); // ~435 px – tvarkingai <= 470 px, be trūkčiojimo
      const minNoOverlapDist = (cfg.recoverRadius || 44) + (player.radius || 18) * 0.4 + 34;
      const dir = pNear.index > dNear.index ? 1 : -1;

      const waypoints = [];
      let idx = dNear.index;
      let chosen = null;
      while (idx !== pNear.index) {
        idx += dir;
        const cur = poly[idx];
        const distP = Math.hypot(cur[0] - player.x, cur[1] - player.y);
        if (distP < minNoOverlapDist) break;
        if (
          waypoints.length === 0 ||
          Math.hypot(cur[0] - waypoints[waypoints.length - 1].x, cur[1] - waypoints[waypoints.length - 1].y) >= 48
        ) {
          waypoints.push({ x: Math.round(cur[0]), y: Math.round(cur[1]) });
        }
        chosen = { x: Math.round(cur[0]), y: Math.round(cur[1]) };
        if (distP <= targetDist) break;
      }

      if (!chosen) return null;
      if (
        waypoints.length === 0 ||
        Math.hypot(chosen.x - waypoints[waypoints.length - 1].x, chosen.y - waypoints[waypoints.length - 1].y) > 10
      ) {
        waypoints.push(chosen);
      }
      return { target: chosen, waypoints };
    }

    function getBridgeInfo(config) {
      const feats = (config && config.TERRAIN_FEATURES) || [];
      const bridge = feats.find((f) => f.type === 'bridge');
      const chasm = feats.find((f) => f.type === 'chasm');
      if (!bridge || !chasm) return null;
      return {
        bridge,
        chasm,
        xMin: bridge.x + 28,
        xMax: bridge.x + bridge.w - 28,
        yMin: bridge.y + 26,
        yMax: bridge.y + bridge.h - 26,
      };
    }

    function isOnBridgeArea(x, y, config, pad = 28) {
      const info = getBridgeInfo(config);
      if (!info) return false;
      const b = info.bridge;
      return x >= b.x - pad && x <= b.x + b.w + pad && y >= b.y - pad && y <= b.y + b.h + pad;
    }

    function clampDogToBridgeIfOverChasm(x, y, config) {
      const info = getBridgeInfo(config);
      if (!info) return { x, y };
      const c = info.chasm;
      if (x >= c.x - 18 && x <= c.x + c.w + 18 && y >= 0 && y <= c.y + c.h + 18) {
        return {
          x,
          y: Math.max(info.yMin, Math.min(info.yMax, y)),
        };
      }
      return { x, y };
    }

    function pickBridgeFlee(player, config, cfg) {
      const info = getBridgeInfo(config);
      if (!info) return null;
      const maxDist = cfg.fleeMaxDist || 470;
      const desiredDists = [maxDist, 390, cfg.fleeMinDist || 330, 260, 190];
      const minNoOverlapDist = (cfg.recoverRadius || 44) + (player.radius || 18) * 0.4 + 34;
      const safeY = Math.round(Math.max(info.yMin, Math.min(info.yMax, player.y)));
      const preferDir = dog.x >= player.x ? 1 : -1;
      const dirs = [preferDir, -preferDir];

      // 1. Pagrindinis bėgimas išilgai tilto ašies (neperžengiant turėklų, sniego senio ar olos vartų)
      let bestChoice = null;
      for (const dist of desiredDists) {
        for (const dir of dirs) {
          const cx = Math.round(Math.max(info.xMin, Math.min(info.xMax, player.x + dir * dist)));
          const straightDist = Math.hypot(cx - player.x, safeY - player.y);
          if (straightDist >= Math.max(150, minNoOverlapDist) && isPointSafeForBoot(cx, safeY, player, config, cfg)) {
            if (!bestChoice || straightDist > bestChoice.straightDist) {
              bestChoice = { target: { x: cx, y: safeY }, straightDist };
            }
          }
        }
        if (bestChoice) return bestChoice;
      }

      // 2. Anti-overlap fallback išilgai tilto ašies (griežtai už recoverRadius, viduje turėklų)
      for (const dir of dirs) {
        for (let d = maxDist; d >= minNoOverlapDist; d -= 28) {
          const cx = Math.round(Math.max(info.xMin, Math.min(info.xMax, player.x + dir * d)));
          const straightDist = Math.hypot(cx - player.x, safeY - player.y);
          if (straightDist >= minNoOverlapDist && isPointSafeForBoot(cx, safeY, player, config, cfg)) {
            return { target: { x: cx, y: safeY }, straightDist };
          }
        }
      }
      return null;
    }

    function clampBridgeDogToRadius(player, config, cfg) {
      const info = getBridgeInfo(config);
      if (!info) return null;
      if (!isOnBridgeArea(player.x, player.y, config, 36) && !isOnBridgeArea(dog.x, dog.y, config, 36)) {
        return null;
      }
      const maxDist = cfg.fleeMaxDist || 470;
      const targetDist = Math.max(180, maxDist - 35);
      const side = dog.x >= player.x ? 1 : -1;
      const cx = Math.round(Math.max(info.xMin, Math.min(info.xMax, player.x + side * targetDist)));
      const cy = Math.round(Math.max(info.yMin, Math.min(info.yMax, dog.y)));
      return { target: { x: cx, y: cy } };
    }

    function pickFleeTarget(player, config, cfg) {
      // 0a. Jei veikėjas yra ant Griūvančio ledo tilto – šuo gali bėgti TIK tilto ribose (viduje turėklų)!
      if (isOnBridgeArea(player.x, player.y, config, 28)) {
        const bridgeChoice = pickBridgeFlee(player, config, cfg);
        if (bridgeChoice) {
          fleeWaypoints = [];
          return bridgeChoice.target;
        }
      }

      // 0b. Jei veikėjas yra ant užšalusio ežero (trapaus ledo zonoje) – šuo gali bėgti TIK palei žalių pėdsakų taką!
      const ti = config.THIN_ICE_SETTINGS;
      const onFrozenLake = Boolean(ti && ti.bounds && circleRectOverlap(player.x, player.y, 45, ti.bounds));
      if (onFrozenLake) {
        const lakeChoice = pickLakeTrackFlee(player, config, cfg);
        if (lakeChoice) {
          fleeWaypoints = lakeChoice.waypoints.slice(0, -1);
          return lakeChoice.target;
        }
      }

      fleeWaypoints = [];
      const baseAngle = Math.atan2(dog.y - player.y, dog.x - player.x);
      const dists = [cfg.fleeMaxDist || 470, 390, cfg.fleeMinDist || 330, 260, 200];

      // 1. Bandome rasti atvirą, saugią vietą 24 kryptimis aplink veikėją (neįbėgant ant trapaus ežero ledo)
      for (const dist of dists) {
        for (let k = 0; k < 24; k++) {
          const offset = (k % 2 === 0 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 12);
          const ang = baseAngle + offset;
          const cx = player.x + Math.cos(ang) * dist;
          const cy = player.y + Math.sin(ang) * dist;
          const mx = (player.x + cx) * 0.5;
          const my = (player.y + cy) * 0.5;
          // Jei veikėjas už ežero – neleidžiame mesti bato į ežero pusę per trapų ledą
          if (ti && ti.bounds && circleRectOverlap(cx, cy, 22, ti.bounds)) continue;
          if (ti && ti.bounds && circleRectOverlap(mx, my, 12, ti.bounds)) continue;
          if (isPointSafeForBoot(cx, cy, player, config, cfg)) {
            return { x: Math.round(cx), y: Math.round(cy) };
          }
        }
      }

      // 2. Fallback: seniausias saugus taškas iš veikėjo pėdsakų (ten veikėjas tikrai gali sugrįžti)
      for (let i = 0; i < trail.length; i++) {
        const pt = trail[i];
        const d = Math.hypot(pt.x - player.x, pt.y - player.y);
        if (d >= 160 && isPointSafeForBoot(pt.x, pt.y, player, config, cfg)) {
          return { x: Math.round(pt.x), y: Math.round(pt.y) };
        }
      }

      // 3. Galutinis fallback: saugiai apribotas taškas pasaulio viduje (ant ežero – griežtai toliau už recoverRadius palei taką)
      const margin = cfg.worldMargin || 125;
      const worldW = config.WORLD_WIDTH || 4950;
      const worldH = config.WORLD_HEIGHT || 3300;
      const fx = Math.round(Math.max(margin, Math.min(worldW - margin, player.x - 160)));
      const fy = Math.round(Math.max(margin, Math.min(worldH - margin, player.y)));
      if (ti && ti.bounds && circleRectOverlap(fx, fy, 22, ti.bounds)) {
        const minGap = (cfg.recoverRadius || 44) + (player.radius || 18) * 0.4 + 34;
        const tracks = getSmoothedLakeTracks(config);
        let bestFar = null;
        for (const poly of tracks) {
          for (const pt of poly) {
            const d = Math.hypot(pt[0] - player.x, pt[1] - player.y);
            if (d >= minGap && (!bestFar || (d <= (cfg.fleeMaxDist || 470) && d > bestFar.d))) {
              bestFar = { x: Math.round(pt[0]), y: Math.round(pt[1]), d };
            }
          }
        }
        if (bestFar) return { x: bestFar.x, y: bestFar.y };
        const near = findNearestTrackPoint(fx, fy, config);
        if (near) return { x: Math.round(near.x), y: Math.round(near.y) };
      }
      return { x: fx, y: fy };
    }

    function drawBootIcon(ctx, x, y, scale = 1) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);

      // Bato aulas ir pėda (žieminis elfo batas su baltu kailiuku)
      ctx.fillStyle = '#5c331c';
      ctx.strokeStyle = '#29150b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-6, -8);
      ctx.lineTo(3, -8);
      ctx.lineTo(3, 1);
      ctx.lineTo(10, 2);
      ctx.quadraticCurveTo(12, 6, 8, 8);
      ctx.lineTo(-6, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Baltas kailio apvadas viršuje
      ctx.fillStyle = '#eef8ff';
      ctx.beginPath();
      ctx.roundRect(-7.5, -10.5, 12, 4.2, 2);
      ctx.fill();

      // Auksinė sagtelė
      ctx.fillStyle = '#ffd659';
      ctx.fillRect(-1, -1.5, 4, 3);

      ctx.restore();
    }

    function drawGrinchDog(ctx, x, y, facingX, runCycle, sitting, carryingBoot, t) {
      const dir = facingX >= 0 ? 1 : -1;
      const bounce = sitting ? 0 : Math.abs(Math.sin(runCycle)) * 3.2;
      const wag = Math.sin(t * (sitting ? 4.5 : 14)) * 0.45;

      ctx.save();
      ctx.translate(x, y);

      // Šešėlis ant sniego
      ctx.fillStyle = 'rgba(4, 12, 22, 0.42)';
      ctx.beginPath();
      ctx.ellipse(0, 11, 16, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(0, -bounce);
      ctx.scale(dir, 1);

      // Vizginama uodega
      ctx.save();
      ctx.translate(-13, 0);
      ctx.rotate(-0.6 + wag);
      ctx.strokeStyle = '#8a5a32';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-6, -7, -2, -13);
      ctx.stroke();
      ctx.restore();

      // Kūnas (gauruotas rudas šuniukas)
      ctx.fillStyle = '#9c6638';
      ctx.strokeStyle = '#4a2c14';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(-2, 1, 13, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Letenėlės
      const legSwing = sitting ? 0 : Math.sin(runCycle) * 4.5;
      ctx.strokeStyle = '#6e4320';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-8, 6);
      ctx.lineTo(-8 - legSwing, 12);
      ctx.moveTo(5, 6);
      ctx.lineTo(5 + legSwing, 12);
      ctx.stroke();

      // Raudonas antkaklis
      ctx.strokeStyle = '#d9384a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(5, -4);
      ctx.lineTo(9, 4);
      ctx.stroke();

      // Galva
      ctx.fillStyle = '#a8703f';
      ctx.strokeStyle = '#4a2c14';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(11, -5, 8.5, 7, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Nulėpusi ausis
      ctx.fillStyle = '#6e4320';
      ctx.beginPath();
      ctx.ellipse(6, -3, 3.6, 7.2, 0.35, 0, Math.PI * 2);
      ctx.fill();

      // Juoda nosytė ir akis
      ctx.fillStyle = '#181818';
      ctx.beginPath();
      ctx.arc(19, -5.5, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#121212';
      ctx.beginPath();
      ctx.arc(13.5, -7.2, 1.5, 0, Math.PI * 2);
      ctx.fill();

      // Ikoniškas vienas elnio ragas, pririštas raudona virvele ant galvos (Grinčo šuo Maksas!)
      ctx.strokeStyle = '#d9384a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(7, -11);
      ctx.lineTo(14, -10.5);
      ctx.stroke();

      ctx.strokeStyle = '#d8b482';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(10.5, -11);
      ctx.lineTo(11.5, -21);
      ctx.moveTo(11, -16);
      ctx.lineTo(16, -19.5);
      ctx.moveTo(11, -17.5);
      ctx.lineTo(7, -20.5);
      ctx.stroke();

      // Jei bėga su pagrobtu batu – batas nasruose!
      if (carryingBoot) {
        drawBootIcon(ctx, 21, -1, 0.72);
      }

      ctx.restore();
    }

    return {
      id: 'grinch-18-grinch-dog',
      day: 19,
      name: 'Grinčo šuo',
      shortDescription:
        'Šuo seka tavo pėdsakais – ilgiau stovint priartėja, pagriebia batą (-32 % greičio) ir nubėga.',
      enabled: true,

      init(context) {
        resetDogNearStart(context, 'restart');
      },

      reset(context, reason = 'restart') {
        resetDogNearStart(context, reason);
      },

      onPlayerTeleported(context) {
        const cfg = (context && context.config && context.config.GRINCH_DOG) || {};
        const target =
          (context && context.player) ||
          (context && context.config && context.config.PLAYER_START) || { x: 735, y: 2975 };
        syncDogOnRespawn(target.x, target.y, context, {
          fullReset: false,
          grace: Math.max(cfg.postModalGrace || 1.6, 2.0),
        });
      },

      onDisable() {
        bootStolen = false;
        bootPos = null;
        fleeTarget = null;
        mode = 'tracking';
        stillTimer = 0;
        graceTimer = 0;
        pawPrints = [];
        sparkles = [];
        statusTimer = 0;
        statusMessage = '';
      },

      getSpeedMultiplier(context) {
        if (!bootStolen) return 1.0;
        const cfg = context && context.config ? context.config.GRINCH_DOG : null;
        return (cfg && cfg.bootlessMult) || 0.68;
      },

      getOverheadBadge(context) {
        const cfg = context && context.config ? context.config.GRINCH_DOG : null;
        if (bootStolen) {
          return {
            icon: '🥾',
            ratio: 1,
            color: '#ff9654',
            bgColor: 'rgba(46, 24, 16, 0.92)',
            trackColor: 'rgba(255, 255, 255, 0.22)',
          };
        }
        const maxStill = (cfg && cfg.maxStillPressureTime) || 3.5;
        const pressure = Math.min(1, stillTimer / maxStill);
        if (mode === 'tracking' && pressure > 0.14 && graceTimer <= 0 && recoverCooldown <= 0) {
          const color = pressure > 0.72 ? '#ff6b6b' : pressure > 0.4 ? '#ffae42' : '#ffd659';
          return {
            icon: '🐾',
            ratio: pressure,
            color,
            bgColor: 'rgba(34, 24, 18, 0.9)',
            trackColor: 'rgba(255, 255, 255, 0.22)',
          };
        }
        return null;
      },

      getStatusLabel(context) {
        if (bootStolen) {
          const cfg = context && context.config ? context.config.GRINCH_DOG : null;
          const pct = Math.round(((cfg && cfg.bootlessMult) || 0.68) * 100);
          return `Be bato (${pct}%) – susigrąžink!`;
        }
        if (statusTimer > 0 && statusMessage) {
          return statusMessage;
        }
        const cfg = context && context.config ? context.config.GRINCH_DOG : null;
        const maxStill = (cfg && cfg.maxStillPressureTime) || 3.5;
        if (mode === 'tracking' && stillTimer / maxStill > 0.25 && graceTimer <= 0 && recoverCooldown <= 0) {
          return 'Grinčo šuo artėja!';
        }
        return null;
      },

      update(dt, context) {
        const cfg = context.config.GRINCH_DOG;
        if (!cfg) return;
        const player = context.player;
        const margin = cfg.worldMargin || 125;
        const worldW = context.config.WORLD_WIDTH || 4950;
        const worldH = context.config.WORLD_HEIGHT || 3300;

        if (statusTimer > 0) statusTimer = Math.max(0, statusTimer - dt);
        if (graceTimer > 0) graceTimer = Math.max(0, graceTimer - dt);
        if (recoverCooldown > 0) recoverCooldown = Math.max(0, recoverCooldown - dt);

        // Dalelių ir pėdučių atnaujinimas
        for (let i = sparkles.length - 1; i >= 0; i--) {
          const sp = sparkles[i];
          sp.life -= dt;
          if (sp.life <= 0) {
            sparkles.splice(i, 1);
            continue;
          }
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.vx *= 0.93;
          sp.vy *= 0.93;
        }
        for (let i = pawPrints.length - 1; i >= 0; i--) {
          pawPrints[i].life -= dt;
          if (pawPrints[i].life <= 0) pawPrints.splice(i, 1);
        }

        // Staigios teleportacijos (rūkas / sniego senis / respawn) aptikimas – šuo atsiranda matomoje zonoje
        if (lastPlayerX !== null && lastPlayerY !== null) {
          if (Math.hypot(player.x - lastPlayerX, player.y - lastPlayerY) > 450) {
            syncDogOnRespawn(player.x, player.y, context, {
              fullReset: false,
              grace: Math.max(cfg.postModalGrace || 1.6, 2.0),
            });
          }
        }

        // Įrašinėjame veikėjo pėdsakus
        const stepDist = cfg.trailStepDist || 26;
        const lastTrail = trail.length ? trail[trail.length - 1] : null;
        if (!lastTrail || Math.hypot(player.x - lastTrail.x, player.y - lastTrail.y) >= stepDist) {
          trail.push({ x: player.x, y: player.y });
          const maxPts = cfg.maxTrailPoints || 64;
          if (trail.length > maxPts) trail.shift();
        }

        const playerMovedDist =
          lastPlayerX !== null && lastPlayerY !== null
            ? Math.hypot(player.x - lastPlayerX, player.y - lastPlayerY)
            : 0;
        const playerSpeed = dt > 0.0001 ? playerMovedDist / dt : 0;
        const isStandingStill = playerSpeed < (cfg.stillThresholdSpeed || 12);
        lastPlayerX = player.x;
        lastPlayerY = player.y;

        // 1. Būsenos su pagrobtu batu: bėgimas -> bato saugojimas -> susigrąžinimas
        if (mode === 'fleeing' && fleeTarget) {
          if (fleeEscapeTimer > 0) fleeEscapeTimer = Math.max(0, fleeEscapeTimer - dt);
          const curGoal = fleeWaypoints.length > 0 ? fleeWaypoints[0] : fleeTarget;
          const dx = curGoal.x - dog.x;
          const dy = curGoal.y - dog.y;
          const dist = Math.hypot(dx, dy);
          const fSpeed = cfg.fleeSpeed || 245;

          if (dist <= 16) {
            dog.x = curGoal.x;
            dog.y = curGoal.y;
            bootPos = { x: dog.x, y: dog.y };
            if (fleeWaypoints.length > 0) {
              fleeWaypoints.shift();
            } else {
              mode = 'holding_boot';
              fleeEscapeTimer = 0;
            }
          } else {
            const nx = dog.x + (dx / dist) * fSpeed * dt;
            const ny = dog.y + (dy / dist) * fSpeed * dt;
            // Fallback ties žemėlapio riba ir tilto turėklais – šuo niekada neišbėga „į orą“ virš tarpeklio
            const hitEdge = nx < margin || nx > worldW - margin || ny < margin || ny > worldH - margin;
            const clamped = clampDogToBridgeIfOverChasm(
              Math.max(margin, Math.min(worldW - margin, nx)),
              Math.max(margin, Math.min(worldH - margin, ny)),
              context.config
            );
            dog.x = clamped.x;
            dog.y = clamped.y;
            dog.facingX = dx >= 0 ? 1 : -1;
            dog.facingY = dy / dist;
            dog.runCycle += dt * 15;
            bootPos = { x: dog.x, y: dog.y };

            pawTimer -= dt;
            if (pawTimer <= 0) {
              pawTimer = 0.14;
              pawPrints.push({ x: dog.x, y: dog.y + 8, angle: Math.atan2(dy, dx), life: 3.5, maxLife: 3.5 });
            }

            if (hitEdge) {
              bootPos = { x: dog.x, y: dog.y };
              fleeWaypoints = [];
              mode = 'holding_boot';
              fleeEscapeTimer = 0;
            }
          }
        }

        if (bootStolen) {
          // Jei žaidėjas nutolo toliau nei fleeMaxDist (470 px), pritaikome saugų pickFleeTarget clamp,
          // kad šuo su batu liktų <= 470 px ribose (veikia tik PLAYING būsenoje – sustoja per ESC ir modalus)
          const isPlaying = !context.game || !context.game.state || context.game.state === 'PLAYING';
          const maxFleeDist = cfg.fleeMaxDist || 470;
          if (isPlaying && fleeEscapeTimer <= 0) {
            const distDogToPlayer = Math.hypot(player.x - dog.x, player.y - dog.y);
            const targetOutOfRange =
              mode === 'fleeing' &&
              fleeTarget &&
              Math.hypot(player.x - fleeTarget.x, player.y - fleeTarget.y) > maxFleeDist + 45;
            if ((mode === 'holding_boot' && distDogToPlayer > maxFleeDist) || targetOutOfRange) {
              const bridgeClamp = clampBridgeDogToRadius(player, context.config, cfg);
              const lakeClamp = !bridgeClamp ? clampLakeDogToRadius(player, context.config, cfg) : null;
              if (bridgeClamp) {
                fleeWaypoints = [];
                fleeTarget = bridgeClamp.target;
                mode = 'fleeing';
              } else if (lakeClamp) {
                fleeWaypoints = lakeClamp.waypoints.slice(0, -1);
                fleeTarget = lakeClamp.target;
                mode = 'fleeing';
              } else {
                const clampedTarget = pickFleeTarget(player, context.config, cfg);
                if (clampedTarget) {
                  fleeTarget = clampedTarget;
                  mode = 'fleeing';
                }
              }
            }
          }

          const checkX = bootPos ? bootPos.x : dog.x;
          const checkY = bootPos ? bootPos.y : dog.y;
          const distToBoot = Math.hypot(player.x - checkX, player.y - checkY);
          const canRecover = mode === 'holding_boot' || fleeEscapeTimer <= 0;
          if (canRecover && distToBoot <= (cfg.recoverRadius || 44) + player.radius * 0.4) {
            bootStolen = false;
            bootPos = null;
            fleeTarget = null;
            fleeWaypoints = [];
            mode = 'tracking';
            stillTimer = 0;
            recoverCooldown = cfg.postRecoverCooldown || 11.0;
            statusMessage = 'Batas susigrąžintas!';
            statusTimer = 3.2;
            spawnBurst(checkX, checkY, ['#ffd659', '#7be39e', '#ffffff'], 16);
            if (context.game && context.game.audio && typeof context.game.audio.playCollect === 'function') {
              context.game.audio.playCollect();
            }
            context.showToast('Susigrąžinai batą! Judėjimo greitis vėl normalus.', 'gold');
          }
          return;
        }

        // 2. Apsauga prie 15-ojo trukdžio („Užburtos eglutės“) ir po bet kokio modalo
        const enchantedZone = isPlayerInEnchantedProtection(player, context);
        const modalGrace = isModalRecentlyClosed(context, cfg);
        const isProtected = Boolean(enchantedZone || modalGrace);

        if (isProtected) {
          stillTimer = Math.max(0, stillTimer - dt * 2.5);
          wasProtected = true;
          mode = 'waiting_safe';

          // Jei šuo per arti eglučių ratelio – sustoja / pasitraukia už jo krašto ir palaukia
          if (enchantedZone) {
            const dxC = dog.x - enchantedZone.center.x;
            const dyC = dog.y - enchantedZone.center.y;
            const distC = Math.hypot(dxC, dyC) || 1;
            const rimR = enchantedZone.radius + 26;
            if (distC < rimR) {
              dog.x = enchantedZone.center.x + (dxC / distC) * rimR;
              dog.y = enchantedZone.center.y + (dyC / distC) * rimR;
            }
            dog.facingX = player.x >= dog.x ? 1 : -1;
          }
          return;
        }

        // Išėjus iš eglučių zonos arba uždarius modalą – suteikiame trumpą ~1.6 s atokvėpį
        if (wasProtected) {
          wasProtected = false;
          graceTimer = Math.max(graceTimer, cfg.postModalGrace || 1.6);
          stillTimer = 0;
        }

        mode = 'tracking';

        // 3. Stovėjimo spaudimo kaupimas
        const maxStill = cfg.maxStillPressureTime || 3.5;
        if (graceTimer <= 0 && recoverCooldown <= 0 && isStandingStill) {
          stillTimer = Math.min(maxStill, stillTimer + dt);
        } else {
          stillTimer = Math.max(0, stillTimer - dt * 1.4);
        }
        const pressure = Math.min(1, stillTimer / maxStill);

        // 4. Pėdsakų sekimas ir artėjimas
        while (trail.length > 1 && Math.hypot(trail[0].x - dog.x, trail[0].y - dog.y) < 34) {
          trail.shift();
        }
        const targetPt = isStandingStill && pressure > 0.25 ? player : trail[0] || player;
        const distPlayer = Math.hypot(player.x - dog.x, player.y - dog.y);
        const dxT = targetPt.x - dog.x;
        const dyT = targetPt.y - dog.y;
        const distT = Math.hypot(dxT, dyT) || 0.001;

        const minLag = recoverCooldown > 0 || graceTimer > 0 ? (cfg.movingFollowDist || 270) + 60 : cfg.movingFollowDist || 270;
        let moveSpeed = 0;
        if (isStandingStill && graceTimer <= 0 && recoverCooldown <= 0) {
          const minS = cfg.followSpeedStillMin || 120;
          const maxS = cfg.followSpeedStillMax || 225;
          moveSpeed = minS + (maxS - minS) * pressure;
        } else if (distPlayer > minLag) {
          moveSpeed = cfg.followSpeedMoving || 138;
        }

        if (moveSpeed > 0 && distT > 4) {
          const nx = dog.x + (dxT / distT) * moveSpeed * dt;
          const ny = dog.y + (dyT / distT) * moveSpeed * dt;
          const clamped = clampDogToBridgeIfOverChasm(
            Math.max(margin, Math.min(worldW - margin, nx)),
            Math.max(margin, Math.min(worldH - margin, ny)),
            context.config
          );
          dog.x = clamped.x;
          dog.y = clamped.y;
          dog.facingX = dxT >= 0 ? 1 : -1;
          dog.facingY = dyT / distT;
          dog.runCycle += dt * (8 + (moveSpeed / 160) * 6);

          pawTimer -= dt;
          if (pawTimer <= 0) {
            pawTimer = 0.22;
            pawPrints.push({ x: dog.x, y: dog.y + 8, angle: Math.atan2(dyT, dxT), life: 3.2, maxLife: 3.2 });
          }
        }

        // 5. Bato pagrobimas priėjus prie veikėjo
        if (graceTimer <= 0 && recoverCooldown <= 0 && distPlayer <= (cfg.grabRadius || 32) + player.radius * 0.4) {
          bootStolen = true;
          mode = 'fleeing';
          fleeEscapeTimer = 0.75;
          stillTimer = 0;
          fleeTarget = pickFleeTarget(player, context.config, cfg);
          bootPos = { x: dog.x, y: dog.y };
          spawnBurst(player.x, player.y + 6, ['#ffd659', '#ff8c42', '#eef8ff'], 14);
          playBark(context);
          context.showToast(
            'Grinčo šuo pagriebė tavo batą ir nubėgo! Be bato eini lėčiau – pasek žymeklį ir susigrąžink batą!',
            'warning'
          );
        }
      },

      renderUnderPlayer(ctx, context) {
        const t = context.game ? context.game.elapsedVisualTime : 0;

        // 1. Subtilios šuns pėdutės sniege
        for (const pp of pawPrints) {
          const alpha = Math.max(0, (pp.life / pp.maxLife) * 0.42);
          ctx.save();
          ctx.translate(pp.x, pp.y);
          ctx.rotate(pp.angle);
          ctx.fillStyle = `rgba(180, 212, 236, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
          ctx.arc(3.5, -2.5, 1.4, 0, Math.PI * 2);
          ctx.arc(4.2, 0, 1.4, 0, Math.PI * 2);
          ctx.arc(3.5, 2.5, 1.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // 2. Pagrobto bato žymeklis ant žemės (aiškiai pažymėta bato vieta)
        if (bootStolen && bootPos) {
          const pulse = 0.5 + 0.5 * Math.sin(t * 5.2);
          ctx.save();
          ctx.translate(bootPos.x, bootPos.y);

          const halo = ctx.createRadialGradient(0, 0, 6, 0, 0, 44 + pulse * 10);
          halo.addColorStop(0, 'rgba(255, 174, 66, 0.44)');
          halo.addColorStop(0.6, 'rgba(255, 118, 66, 0.18)');
          halo.addColorStop(1, 'rgba(255, 118, 66, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(0, 0, 44 + pulse * 10, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = `rgba(255, 198, 92, ${(0.55 + pulse * 0.4).toFixed(2)})`;
          ctx.lineWidth = 2.6;
          ctx.setLineDash([7, 7]);
          ctx.beginPath();
          ctx.arc(0, 0, 28 + pulse * 4, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          // Bėgantis išorinis švyturio žiedas
          const wave = (t * 0.95) % 1;
          ctx.strokeStyle = `rgba(255, 174, 66, ${((1 - wave) * 0.7).toFixed(2)})`;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(0, 0, 28 + wave * 32, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      },

      renderOverPlayer(ctx, context) {
        const t = context.game ? context.game.elapsedVisualTime : 0;

        // 1. Grinčo šuo (Maksas)
        const isSitting = mode === 'waiting_safe' || mode === 'holding_boot';
        drawGrinchDog(ctx, dog.x, dog.y, dog.facingX, dog.runCycle, isSitting, mode === 'fleeing', t);

        // 2. Padėtas pagrobtas batas šalia šuns (kai šuo jau nubėgo į slėptuvę)
        if (mode === 'holding_boot' && bootPos) {
          const bob = Math.sin(t * 4.2) * 2.5;
          drawBootIcon(ctx, bootPos.x + 18, bootPos.y + 4 + bob, 1.05);
        }

        // 3. Krypties rodyklė aplink veikėją link pagrobto bato (visada rodo, kur ieškoti!)
        if (bootStolen && bootPos && context.player) {
          const p = context.player;
          const dx = bootPos.x - p.x;
          const dy = bootPos.y - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 75) {
            const ang = Math.atan2(dy, dx);
            const jumpLift = (p.jumpHeight || 0) * 18;
            ctx.save();
            ctx.translate(p.x + Math.cos(ang) * 48, p.y + Math.sin(ang) * 48 - jumpLift * 0.4);
            ctx.rotate(ang);
            ctx.fillStyle = '#ffae42';
            ctx.strokeStyle = '#3b1c0a';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(10, 0);
            ctx.lineTo(-5, -6);
            ctx.lineTo(-2.5, 0);
            ctx.lineTo(-5, 6);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
        }

        // 4. Dalelės
        for (const sp of sparkles) {
          const alpha = Math.max(0, sp.life / sp.maxLife);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = sp.color;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      },
    };
  }

  /* ============================================================================
     19 TRUKDIS – „UŽBURTAS LAIKRODIS“ (Gr. 20 d.)
     Žaidimo laikas bėga 2× greičiau, kol veikėjas suranda senovinį laikrodį
     atvirame pasaulyje ir 3×3 drag-and-drop dėlione sudeda 1976 m. nuotrauką.
     ============================================================================ */
  function createEnchantedClockSabotage() {
    let solved = false;
    let promptOwned = false;
    let handAngle = 0;
    let sparkles = [];
    let sparkleTimer = 0;
    let statusMessage = '';
    let statusTimer = 0;

    function spawnRepairBurst(x, y) {
      const colors = ['#ffd86b', '#fff4cc', '#7ee8a8', '#ffb35c'];
      for (let i = 0; i < 24; i++) {
        const ang = (Math.PI * 2 * i) / 24 + (Math.random() - 0.5) * 0.2;
        const spd = 40 + Math.random() * 95;
        sparkles.push({
          x,
          y: y - 14,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 12,
          r: 2.2 + Math.random() * 2.6,
          life: 0.65 + Math.random() * 0.45,
          maxLife: 1.1,
          color: colors[i % colors.length],
        });
      }
    }

    function drawEnchantedClock(ctx, x, y, t, isSolved, isNear, spinAngle) {
      const pulse = 0.5 + 0.5 * Math.sin(t * (isSolved ? 2.4 : 6.2));
      ctx.save();
      ctx.translate(x, y);

      // Švytėjimo aura po laikrodžiu
      const auraR = isSolved ? 46 + pulse * 6 : 58 + pulse * 12;
      const aura = ctx.createRadialGradient(0, 4, 8, 0, 4, auraR);
      if (isSolved) {
        aura.addColorStop(0, 'rgba(255, 214, 110, 0.34)');
        aura.addColorStop(0.65, 'rgba(240, 194, 89, 0.12)');
        aura.addColorStop(1, 'rgba(240, 194, 89, 0)');
      } else {
        aura.addColorStop(0, 'rgba(255, 138, 66, 0.44)');
        aura.addColorStop(0.55, 'rgba(116, 226, 152, 0.24)');
        aura.addColorStop(1, 'rgba(116, 226, 152, 0)');
      }
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 4, auraR, 0, Math.PI * 2);
      ctx.fill();

      // Sąveikos žiedas priartėjus arba pulsuojanti 2× užkeikimo banga
      if (isNear) {
        ctx.strokeStyle = isSolved ? 'rgba(255, 224, 128, 0.85)' : 'rgba(255, 168, 82, 0.92)';
        ctx.lineWidth = 2.4;
        ctx.setLineDash([7, 6]);
        ctx.beginPath();
        ctx.arc(0, 6, 42 + pulse * 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (!isSolved) {
        const wave = (t * 0.85) % 1;
        ctx.strokeStyle = `rgba(255, 154, 72, ${((1 - wave) * 0.55).toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 6, 30 + wave * 34, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Šešėlis ant sniego
      ctx.fillStyle = 'rgba(6, 14, 24, 0.46)';
      ctx.beginPath();
      ctx.ellipse(0, 22, 24, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      // Pagrindas / pjedestalas (tamsaus ąžuolo senovinis laikrodžio korpusas)
      ctx.fillStyle = '#4c2c16';
      ctx.strokeStyle = '#241207';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-18, 12, 36, 10, 4);
      ctx.fill();
      ctx.stroke();

      // Centrinis korpusas su švytuoklės langeliu
      ctx.fillStyle = '#63381c';
      ctx.beginPath();
      ctx.roundRect(-14, -22, 28, 36, 4);
      ctx.fill();
      ctx.stroke();

      // Auksinis švytuoklės langelis
      ctx.fillStyle = '#1b1109';
      ctx.strokeStyle = '#d9a84e';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(-8, -4, 16, 16, 3);
      ctx.fill();
      ctx.stroke();

      // Švytuoklė (užburta švytuoja 2× greičiau)
      const pendAng = Math.sin(t * (isSolved ? 3.2 : 9.6)) * 0.34;
      ctx.save();
      ctx.translate(0, -3);
      ctx.rotate(pendAng);
      ctx.strokeStyle = '#e8bd63';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 10);
      ctx.stroke();
      ctx.fillStyle = '#ffd86b';
      ctx.beginPath();
      ctx.arc(0, 11, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Viršutinė arka ir apvalus ciferblatas
      ctx.fillStyle = '#583118';
      ctx.strokeStyle = '#241207';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, -24, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Žalvario lankas
      ctx.strokeStyle = isSolved ? '#f5cb69' : '#ff9f4d';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, -24, 16.5, 0, Math.PI * 2);
      ctx.stroke();

      // Ciferblato fonas
      ctx.fillStyle = isSolved ? '#fff6dc' : '#f2ffe8';
      ctx.beginPath();
      ctx.arc(0, -24, 14, 0, Math.PI * 2);
      ctx.fill();

      // Valandų brūkšneliai
      ctx.strokeStyle = '#4a3520';
      ctx.lineWidth = 1.3;
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        const r1 = i % 3 === 0 ? 9.5 : 11;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r1, -24 + Math.sin(a) * r1);
        ctx.lineTo(Math.cos(a) * 12.8, -24 + Math.sin(a) * 12.8);
        ctx.stroke();
      }

      // Laikrodžio rodyklės (užburtos sukasi pašėlusiai, pataisytos – ramiai)
      const minAng = isSolved ? t * 0.45 - Math.PI / 2 : spinAngle * 3.8;
      const hrAng = isSolved ? t * 0.08 - Math.PI / 3 : spinAngle * 0.85;
      ctx.strokeStyle = isSolved ? '#2d1c10' : '#1b7a42';
      ctx.lineWidth = 2.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(Math.cos(hrAng) * 7.5, -24 + Math.sin(hrAng) * 7.5);
      ctx.stroke();

      ctx.strokeStyle = isSolved ? '#9c511d' : '#e0531f';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(Math.cos(minAng) * 11, -24 + Math.sin(minAng) * 11);
      ctx.stroke();

      // Centrinis smeigtukas
      ctx.fillStyle = '#c88c2e';
      ctx.beginPath();
      ctx.arc(0, -24, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Sniego kepurėlė ant viršaus
      ctx.fillStyle = 'rgba(235, 246, 255, 0.9)';
      ctx.beginPath();
      ctx.ellipse(0, -42, 13, 4.2, 0, Math.PI, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    return {
      id: 'grinch-19-enchanted-clock',
      day: 20,
      name: 'Užburtas laikrodis',
      shortDescription:
        'Laikas bėga 2× greičiau, kol surandi senovinį laikrodį ir sudedi jo viduje paslėptą 1976 m. nuotraukos 3×3 dėlionę.',
      enabled: true,

      isSolved() {
        return solved;
      },

      init() {
        solved = false;
        promptOwned = false;
        handAngle = 0;
        sparkles = [];
        sparkleTimer = 0;
        statusMessage = '';
        statusTimer = 0;
      },

      reset(context, reason = 'restart') {
        if (reason === 'restart') {
          solved = false;
        }
        if (promptOwned && context && typeof context.setActionPrompt === 'function') {
          context.setActionPrompt(null);
        }
        promptOwned = false;
        sparkles = [];
        statusTimer = 0;
        statusMessage = '';
      },

      onDisable(context) {
        if (promptOwned && context && typeof context.setActionPrompt === 'function') {
          context.setActionPrompt(null);
        }
        promptOwned = false;
        statusTimer = 0;
        statusMessage = '';
      },

      isSolved() {
        return solved;
      },

      getTimeMultiplier(context) {
        if (solved) return 1.0;
        const cfg = (context && context.config && context.config.ENCHANTED_CLOCK) || {};
        return cfg.timeMultiplier || 2;
      },

      getActiveStatus() {
        if (statusTimer > 0 && statusMessage) return statusMessage;
        if (!solved) return 'Laikas bėga 2× greičiau! Surask ir pataisyk užburtą laikrodį.';
        return null;
      },

      update(dt, context) {
        const cfg = (context && context.config && context.config.ENCHANTED_CLOCK) || {};
        const pos = cfg.pos || { x: 1118, y: 2235 };
        const interactR = cfg.interactRadius || 96;
        const player = context.player;

        handAngle += dt * (solved ? 0.5 : 2.8);
        if (statusTimer > 0) statusTimer = Math.max(0, statusTimer - dt);

        // Subtilios kibirkštėlės aplink užburtą laikrodį
        if (!solved) {
          sparkleTimer -= dt;
          if (sparkleTimer <= 0) {
            sparkleTimer = 0.24;
            const ang = Math.random() * Math.PI * 2;
            const r = 18 + Math.random() * 18;
            sparkles.push({
              x: pos.x + Math.cos(ang) * r,
              y: pos.y - 16 + Math.sin(ang) * r * 0.7,
              vx: (Math.random() - 0.5) * 14,
              vy: -18 - Math.random() * 18,
              r: 1.8 + Math.random() * 1.8,
              life: 0.65,
              maxLife: 0.65,
              color: Math.random() < 0.5 ? '#ffae52' : '#7ef0a6',
            });
          }
        }

        for (let i = sparkles.length - 1; i >= 0; i--) {
          const sp = sparkles[i];
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.life -= dt;
          if (sp.life <= 0) sparkles.splice(i, 1);
        }

        const dist = Math.hypot(player.x - pos.x, player.y - pos.y);
        if (dist <= interactR) {
          promptOwned = true;
          if (typeof context.setActionPrompt === 'function') {
            context.setActionPrompt({
              label: solved ? '🕰 Peržiūrėti 1976 m. nuotrauką' : '🕰 Pataisyti užburtą laikrodį',
              key: 'E',
              insufficient: false,
              onTrigger: () => {
                if (typeof context.openClockModal === 'function') {
                  context.openClockModal({
                    alreadySolved: solved,
                    onSolved: () => {
                      if (!solved) {
                        solved = true;
                        statusMessage = 'Laikrodis pataisytas! Laikas vėl bėga normaliai (1×).';
                        statusTimer = 4.5;
                        spawnRepairBurst(pos.x, pos.y);
                        if (typeof context.addScore === 'function') {
                          context.addScore(45);
                        }
                        context.showToast(
                          'Užburtas laikrodis pataisytas! Laikas vėl bėga 1× greičiu (+45 tšk.).',
                          'gold'
                        );
                      }
                    },
                  });
                }
              },
            });
          }
        } else if (promptOwned) {
          promptOwned = false;
          if (typeof context.setActionPrompt === 'function') {
            context.setActionPrompt(null);
          }
        }
      },

      renderUnderPlayer(ctx, context) {
        const cfg = (context && context.config && context.config.ENCHANTED_CLOCK) || {};
        const pos = cfg.pos || { x: 1118, y: 2235 };
        const t = context.game ? context.game.elapsedVisualTime : 0;
        const player = context.player;
        const isNear = player ? Math.hypot(player.x - pos.x, player.y - pos.y) <= (cfg.interactRadius || 96) : false;

        drawEnchantedClock(ctx, pos.x, pos.y, t, solved, isNear, handAngle);
      },

      renderOverPlayer(ctx) {
        for (const sp of sparkles) {
          const alpha = Math.max(0, sp.life / sp.maxLife);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = sp.color;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      },
    };
  }

  /* ============================================================================
     20 TRUKDIS – „PAVOGTA ŠUKĖ“ (Gr. 21 d.)
     Veikėjui radus Šukę #10, ją pagriebia paslaptingas šešėlis ir pasprunka
     saugiais tilto maršruto taškais; pasivijus paaiškėja, kad tai elfas.
     ============================================================================ */
  function createStolenShardSabotage() {
    let phase = 'armed'; // 'armed' | 'chasing' | 'resolved'
    let stolenShard = null;
    let shadow = { x: 0, y: 0, facingX: 1, runCycle: 0 };
    let route = [];
    let routeIndex = 0;
    let clampRect = null;
    let escapeTimer = 0;
    let reopenCooldown = 0;
    let cornerPauseTimer = 0;
    let footprints = [];
    let footprintTimer = 0;
    let wisps = [];
    let wispTimer = 0;

    function resolveTargetShardId(context) {
      const cfg = (context && context.config && context.config.STOLEN_SHARD) || {};
      const preferredId = cfg.targetShardId || 9;
      const shards = (context && context.game && context.game.shards) || [];
      const activeShards = shards.filter((s) => s.enabledInMvp);

      // 1. Pirmiausia tikriname Šukę #9 (arba targetShardId)
      const preferred = activeShards.find((s) => s.id === preferredId);
      if (preferred) return preferred.id;

      // 2. Saugus fallback pagal ledo tilto zoną (jei pasikeistų numeracija)
      const bridgeShard = activeShards.find((s) => s.zoneId === 'ice_bridge' && !s.collected);
      if (bridgeShard) return bridgeShard.id;

      // 3. Galutinis saugus fallback: pirmoji nesurinkta ne paskutinė aktyvi šukė
      const remaining = activeShards.filter((s) => !s.collected);
      if (remaining.length > 1) return remaining[0].id;
      return remaining.length === 1 ? remaining[0].id : preferredId;
    }

    function buildChaseRoute(shard, context) {
      const cfg = (context && context.config && context.config.STOLEN_SHARD) || {};
      const player = context.player;
      const worldW = (context.config && context.config.WORLD_WIDTH) || 4950;
      const worldH = (context.config && context.config.WORLD_HEIGHT) || 3300;
      const margin = cfg.worldMargin || 125;

      // Jei šukė yra ant ledo tilto (Šukė #10) – naudojame saugius tilto taškus, vengiančius bedugnės ir vartų
      if (shard.zoneId === 'ice_bridge' && cfg.bridgeWaypoints && cfg.bridgeWaypoints.length >= 2) {
        clampRect = cfg.bridgeBounds || { x: 2212, y: 1107, w: 1050, h: 129 };
        const pts = cfg.bridgeWaypoints.map((p) => ({ x: p.x, y: p.y }));
        // Pradedame nuo taško, kuris yra toliau nuo veikėjo (kad šešėlis bėgtų nuo jo, o ne į jį)
        let bestIdx = 0;
        let bestDist = -1;
        for (let i = 0; i < pts.length; i++) {
          const d = Math.hypot(pts[i].x - player.x, pts[i].y - player.y);
          if (d > bestDist) {
            bestDist = d;
            bestIdx = i;
          }
        }
        routeIndex = bestIdx;
        return pts;
      }

      // Fallback maršrutas bet kuriai kitai šukei – saugūs aplinkiniai taškai pasaulio ribose (ne ežere / ne bedugnėje)
      clampRect = { x: margin, y: margin, w: worldW - margin * 2, h: worldH - margin * 2 };
      const pts = [];
      const radius = 210;
      for (let i = 0; i < 6; i++) {
        const ang = (Math.PI * 2 * i) / 6;
        const wx = Math.max(margin, Math.min(worldW - margin, shard.x + Math.cos(ang) * radius));
        const wy = Math.max(margin, Math.min(worldH - margin, shard.y + Math.sin(ang) * radius));
        pts.push({ x: Math.round(wx), y: Math.round(wy) });
      }
      routeIndex = 0;
      return pts;
    }

    function spawnSmokeBurst(x, y, count = 14) {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
        const spd = 28 + Math.random() * 76;
        wisps.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 10,
          r: 3 + Math.random() * 4.5,
          life: 0.45 + Math.random() * 0.35,
          maxLife: 0.8,
          isGold: i % 3 === 0,
        });
      }
    }

    function drawShadowFigure(ctx, x, y, facingX, runCycle, t) {
      const dir = facingX >= 0 ? 1 : -1;
      const bob = Math.abs(Math.sin(runCycle)) * 3.8;
      const pulse = 0.5 + 0.5 * Math.sin(t * 7.2);

      ctx.save();
      ctx.translate(x, y);

      // Šešėlio aura ir orientyro žiedas, kad lengvai matytųsi gaudynėse
      const aura = ctx.createRadialGradient(0, -4, 6, 0, -4, 38 + pulse * 6);
      aura.addColorStop(0, 'rgba(246, 209, 114, 0.38)');
      aura.addColorStop(0.55, 'rgba(72, 110, 178, 0.28)');
      aura.addColorStop(1, 'rgba(24, 36, 68, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, -4, 38 + pulse * 6, 0, Math.PI * 2);
      ctx.fill();

      // Šešėlis ant sniego / ledo
      ctx.fillStyle = 'rgba(4, 10, 20, 0.52)';
      ctx.beginPath();
      ctx.ellipse(0, 15, 16, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(0, -bob);
      ctx.scale(dir, 1);

      // Bėgantys aulinukai
      const stride = Math.sin(runCycle) * 5.5;
      ctx.fillStyle = '#141928';
      ctx.beginPath();
      ctx.ellipse(-4 + stride, 12, 4.8, 3.2, 0, 0, Math.PI * 2);
      ctx.ellipse(4 - stride, 12, 4.8, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Paslaptingas apsiaustas (tamsus mėlynai-žalias šešėlio siluetas)
      ctx.fillStyle = '#18233a';
      ctx.strokeStyle = '#6da6db';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-13, 11);
      ctx.quadraticCurveTo(-15, -4, -6, -15);
      ctx.lineTo(6, -15);
      ctx.quadraticCurveTo(13, -3, 12, 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Smailas gobtuvas / kepurės siluetas (užuomina į elfą)
      ctx.fillStyle = '#111a2d';
      ctx.beginPath();
      ctx.arc(0, -14, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-7, -18);
      ctx.lineTo(-14, -27);
      ctx.lineTo(3, -21);
      ctx.closePath();
      ctx.fill();

      // Švytinčios akys po gobtuvu
      ctx.fillStyle = '#b9f3ff';
      ctx.beginPath();
      ctx.arc(3.5, -14.5, 1.7, 0, Math.PI * 2);
      ctx.arc(7.2, -14.5, 1.5, 0, Math.PI * 2);
      ctx.fill();

      // Rankose nešama švytinti pavogta Kelrodės žvaigždės šukė
      const sx = 12;
      const sy = -3 + Math.sin(t * 8) * 1.4;
      const starGlow = ctx.createRadialGradient(sx, sy, 1, sx, sy, 13);
      starGlow.addColorStop(0, 'rgba(255, 236, 150, 0.95)');
      starGlow.addColorStop(1, 'rgba(246, 209, 114, 0)');
      ctx.fillStyle = starGlow;
      ctx.beginPath();
      ctx.arc(sx, sy, 13, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffe27a';
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const oa = (i * 2 * Math.PI) / 5 - Math.PI / 2;
        const ia = oa + Math.PI / 5;
        const ox = sx + Math.cos(oa) * 6.5;
        const oy = sy + Math.sin(oa) * 6.5;
        const ix = sx + Math.cos(ia) * 3.0;
        const iy = sy + Math.sin(ia) * 3.0;
        if (i === 0) ctx.moveTo(ox, oy);
        else ctx.lineTo(ox, oy);
        ctx.lineTo(ix, iy);
      }
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }

    function restoreStolenShardIfChasing() {
      if (stolenShard && phase === 'chasing') {
        stolenShard.stolenByShadow = false;
      }
      stolenShard = null;
      route = [];
      footprints = [];
      wisps = [];
      escapeTimer = 0;
      reopenCooldown = 0;
      cornerPauseTimer = 0;
      if (phase === 'chasing') {
        phase = 'armed';
      }
    }

    return {
      id: 'grinch-20-stolen-shard',
      day: 21,
      name: 'Pavogta šukė',
      shortDescription:
        'Radus Šukę #9, ją pagriebia paslaptingas šešėlis ir pasprunka – pasivyk jį, kad sužinotum, kas jis ir atsiimtum šukę.',
      enabled: true,

      init() {
        phase = 'armed';
        stolenShard = null;
        route = [];
        routeIndex = 0;
        clampRect = null;
        footprints = [];
        wisps = [];
        escapeTimer = 0;
        reopenCooldown = 0;
        cornerPauseTimer = 0;
      },

      reset(context, reason = 'restart') {
        if (reason === 'restart') {
          if (stolenShard) stolenShard.stolenByShadow = false;
          phase = 'armed';
          stolenShard = null;
          route = [];
          footprints = [];
          wisps = [];
          escapeTimer = 0;
          reopenCooldown = 0;
          cornerPauseTimer = 0;
        } else {
          // Checkpoint grąžinimo metu jei gaudynės buvo nebaigtos – saugiai grąžiname šukę į vietą
          restoreStolenShardIfChasing();
        }
      },

      onDisable() {
        // Išjungus 20-ąjį trukdį gaudynių metu – šešėlis išnyksta, o Šukė #9 saugiai grąžinama į vietą
        restoreStolenShardIfChasing();
      },

      isChasing() {
        return phase === 'chasing';
      },

      getShadowPosition() {
        return phase === 'chasing' ? { x: shadow.x, y: shadow.y } : null;
      },

      getActiveStatus() {
        if (phase === 'chasing') {
          const sid = stolenShard ? stolenShard.id : 9;
          return `Paslaptingas šešėlis pabėgo su Šuke #${sid}! Pasek pėdsakus ir pasivyk jį.`;
        }
        return null;
      },

      interceptShardPickup(shard, context) {
        if (phase !== 'armed' || !shard || shard.collected) return false;
        const targetId = resolveTargetShardId(context);
        if (shard.id !== targetId) return false;

        const cfg = (context && context.config && context.config.STOLEN_SHARD) || {};
        phase = 'chasing';
        stolenShard = shard;
        shard.stolenByShadow = true;
        shadow.x = shard.x;
        shadow.y = shard.y;
        shadow.facingX = shard.x >= context.player.x ? 1 : -1;
        shadow.runCycle = 0;
        route = buildChaseRoute(shard, context);
        escapeTimer = cfg.escapeGrace || 0.75;
        reopenCooldown = 0;
        cornerPauseTimer = 0;
        footprints = [];
        wisps = [];
        spawnSmokeBurst(shard.x, shard.y, 16);

        const toastMsg =
          shard.id === (cfg.targetShardId || 9)
            ? cfg.chaseToast || `Paslaptingas šešėlis pagriebė Šukę #${shard.id} ir paspruko! Pasek jo pėdsakus ir pasivyk!`
            : `Paslaptingas šešėlis pagriebė Šukę #${shard.id} ir paspruko! Pasek jo pėdsakus ir pasivyk!`;
        if (typeof context.showToast === 'function') {
          context.showToast(toastMsg, 'warning');
        }
        return true;
      },

      update(dt, context) {
        // Atnaujiname daleles ir pėdsakus
        for (let i = wisps.length - 1; i >= 0; i--) {
          const w = wisps[i];
          w.x += w.vx * dt;
          w.y += w.vy * dt;
          w.life -= dt;
          if (w.life <= 0) wisps.splice(i, 1);
        }
        for (let i = footprints.length - 1; i >= 0; i--) {
          footprints[i].life -= dt;
          if (footprints[i].life <= 0) footprints.splice(i, 1);
        }

        if (phase !== 'chasing' || !stolenShard) return;

        const cfg = (context && context.config && context.config.STOLEN_SHARD) || {};
        const player = context.player;

        if (escapeTimer > 0) escapeTimer = Math.max(0, escapeTimer - dt);
        if (reopenCooldown > 0) reopenCooldown = Math.max(0, reopenCooldown - dt);

        if (cornerPauseTimer > 0) {
          cornerPauseTimer = Math.max(0, cornerPauseTimer - dt);
          shadow.facingX = player.x >= shadow.x ? 1 : -1;
        } else if (route.length > 0) {
          const wp = route[routeIndex];
          const dx = wp.x - shadow.x;
          const dy = wp.y - shadow.y;
          const dist = Math.hypot(dx, dy);

          // Prideriname šešėlio greitį, kad jis visada būtų pasivejamas net jei veikėjas šiek tiek sulėtintas
          const basePlayerSpeed = (context.config && context.config.PLAYER_BASE_SPEED) || 175;
          const speedMult = (context.game && context.game.currentSpeedMultiplier) || 1.0;
          const maxFairSpeed = Math.max(82, basePlayerSpeed * speedMult * 0.84);
          const moveSpeed = Math.min(cfg.shadowSpeed || 138, maxFairSpeed);

          if (dist <= 16) {
            shadow.x = wp.x;
            shadow.y = wp.y;
            routeIndex = (routeIndex + 1) % route.length;
            cornerPauseTimer = cfg.cornerPause || 0.3;
          } else {
            const nx = shadow.x + (dx / dist) * moveSpeed * dt;
            const ny = shadow.y + (dy / dist) * moveSpeed * dt;
            if (clampRect) {
              shadow.x = Math.max(clampRect.x, Math.min(clampRect.x + clampRect.w, nx));
              shadow.y = Math.max(clampRect.y, Math.min(clampRect.y + clampRect.h, ny));
            } else {
              shadow.x = nx;
              shadow.y = ny;
            }
            shadow.facingX = dx >= 0 ? 1 : -1;
            shadow.runCycle += dt * 13.5;

            footprintTimer -= dt;
            if (footprintTimer <= 0) {
              footprintTimer = 0.16;
              footprints.push({
                x: shadow.x,
                y: shadow.y + 12,
                angle: Math.atan2(dy, dx),
                life: 3.4,
                maxLife: 3.4,
              });
            }

            wispTimer -= dt;
            if (wispTimer <= 0) {
              wispTimer = 0.12;
              wisps.push({
                x: shadow.x + (Math.random() - 0.5) * 10,
                y: shadow.y - 4 + (Math.random() - 0.5) * 10,
                vx: (Math.random() - 0.5) * 14,
                vy: -14 - Math.random() * 14,
                r: 2.2 + Math.random() * 2.2,
                life: 0.45,
                maxLife: 0.45,
                isGold: Math.random() < 0.45,
              });
            }
          }
        }

        // Patikriname ar veikėjas pasivijo šešėlį
        const distPlayer = Math.hypot(player.x - shadow.x, player.y - shadow.y);
        if (escapeTimer <= 0 && reopenCooldown <= 0 && distPlayer <= (cfg.catchRadius || 42) + player.radius * 0.4) {
          if (typeof context.openStolenShardModal === 'function') {
            const targetShard = stolenShard;
            context.openStolenShardModal(
              targetShard,
              () => {
                // Paspaudus „Atsiimti šukę“ (1 -> 2 skaidrė)
                phase = 'resolved';
                if (targetShard) targetShard.stolenByShadow = false;
                stolenShard = null;
                route = [];
                footprints = [];
                spawnSmokeBurst(shadow.x, shadow.y, 18);
              },
              () => {
                // Jei uždaryta su ESC 1-ojoje skaidrėje – suteikiame trumpą 1.2 s tarpą prieš pakartotinį atidarymą
                reopenCooldown = 1.2;
              }
            );
          }
        }
      },

      renderUnderPlayer(ctx) {
        if (footprints.length === 0) return;
        for (const fp of footprints) {
          const alpha = Math.max(0, (fp.life / fp.maxLife) * 0.58);
          ctx.save();
          ctx.translate(fp.x, fp.y);
          ctx.rotate(fp.angle);
          ctx.fillStyle = `rgba(98, 178, 224, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.ellipse(0, 0, 5.2, 2.7, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      },

      renderOverPlayer(ctx, context) {
        const t = context.game ? context.game.elapsedVisualTime : 0;

        // Šešėlio dūmelio ir auksinės šukės kibirkštėlės
        for (const w of wisps) {
          const alpha = Math.max(0, w.life / w.maxLife);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = w.isGold ? '#ffe07d' : '#4f73a8';
          ctx.beginPath();
          ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        if (phase !== 'chasing') return;

        drawShadowFigure(ctx, shadow.x, shadow.y, shadow.facingX, shadow.runCycle, t);

        // Krypties rodyklė aplink veikėją link pabėgusio šešėlio
        if (context.player) {
          const p = context.player;
          const dx = shadow.x - p.x;
          const dy = shadow.y - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 78) {
            const ang = Math.atan2(dy, dx);
            const r = 46;
            const ax = p.x + Math.cos(ang) * r;
            const ay = p.y + Math.sin(ang) * r;
            ctx.save();
            ctx.translate(ax, ay);
            ctx.rotate(ang);
            ctx.fillStyle = '#ffe27a';
            ctx.strokeStyle = '#1b2b4a';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(9, 0);
            ctx.lineTo(-5, -6);
            ctx.lineTo(-2, 0);
            ctx.lineTo(-5, 6);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
        }
      },
    };
  }

  /**
   * 21-asis (paskutinis) Grinčo trukdis – „Susidūrimas su Grinču“
   * Pasirodo tik priėjus prie #12 šukės zonos Grinčo oloje, juda kompaktiškame ratuke aplink ją,
   * ciklais suintensyvina esamus olos pavojus (šikšnosparnius, varveklius, anglis, „CHA CHA CHA“ ir
   * 9-ojo trukdžio žaliojo rūko rutulį), o padavus 1976 m. nuotrauką iš 19-ojo trukdžio laikrodžio
   * nurimsta, išjungia visas olos grėsmes ir per vieno modalo 2 skaidres atveria #12 istoriją bei laišką.
   */
  function createGrinchFinaleSabotage() {
    let revealed = false;
    let calmed = false;
    let handoverCompleted = false;
    let orbitAngle = Math.PI; // Pradeda vakarinėje #12 pusėje, pasitikdamas žaidėją
    let grinchX = 5088;
    let grinchY = 735;
    let facingX = -1;
    let waveTimer = 0;
    let surging = false;
    let contactCooldown = 0;
    let promptOwned = false;
    let sparkles = [];

    function spawnBurst(x, y, colors, count = 18) {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
        const spd = 35 + Math.random() * 90;
        sparkles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 12,
          r: 2.2 + Math.random() * 2.8,
          life: 0.55 + Math.random() * 0.45,
          maxLife: 1.0,
          color: colors[i % colors.length],
        });
      }
    }

    function clearPrompt(context) {
      if (promptOwned && context && typeof context.setActionPrompt === 'function') {
        context.setActionPrompt(null);
      }
      promptOwned = false;
    }

    function hasRepaired1976Photo(context) {
      if (!context || !context.game || !context.game.sabotageManager) return false;
      const sab19 = context.game.sabotageManager.sabotages.find((s) => s.id === 'grinch-19-enchanted-clock');
      return Boolean(sab19 && typeof sab19.isSolved === 'function' && sab19.isSolved());
    }

    function getShard12(context) {
      if (!context || !context.game || !Array.isArray(context.game.shards)) return null;
      const targetId = (context.config && context.config.GRINCH_FINALE && context.config.GRINCH_FINALE.shardId) || 12;
      return context.game.shards.find((s) => s.id === targetId) || null;
    }

    function isPlayerNearFinaleZone(player, config) {
      const zone = config && config.CAVE_FINALE_ZONE;
      if (!zone || !zone.center) return false;
      const d = Math.hypot(player.x - zone.center.x, player.y - zone.center.y);
      return d <= zone.triggerRadius;
    }

    function openFinaleCulmination(context) {
      const shard12 = getShard12(context);
      if (!shard12) return;
      clearPrompt(context);
      if (!calmed) {
        calmed = true;
        surging = false;
        spawnBurst(grinchX, grinchY - 12, ['#ffd97a', '#7be39e', '#ffffff'], 24);
        if (context.game && context.game.audio && typeof context.game.audio.playCheckpoint === 'function') {
          context.game.audio.playCheckpoint();
        }
        context.showToast('Grinčas nuleido rankas – visos olos grėsmės nurimo!', 'gold');
      }
      if (context.game && typeof context.game.openGrinchFinaleModal === 'function') {
        context.game.openGrinchFinaleModal(shard12, () => {
          handoverCompleted = true;
          clearPrompt(context);
        });
      }
    }

    function drawGrinchCharacter(ctx, x, y, dirX, isCalmed, isSurging, t) {
      const dir = dirX >= 0 ? 1 : -1;
      const bob = isCalmed ? Math.sin(t * 2.2) * 1.4 : Math.abs(Math.sin(t * 6.5)) * 3.0;

      ctx.save();
      ctx.translate(x, y);

      // Šešėlis ant olos grindų
      ctx.fillStyle = 'rgba(4, 10, 18, 0.48)';
      ctx.beginPath();
      ctx.ellipse(0, 15, 18, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Švelnus auros žiedas (žalias-auksinis nurimus, intensyvesnis per bangą)
      const auraR = isCalmed ? 34 : isSurging ? 38 + Math.sin(t * 7) * 4 : 30;
      const aura = ctx.createRadialGradient(0, -4, 6, 0, -4, auraR);
      if (isCalmed) {
        aura.addColorStop(0, 'rgba(255, 224, 130, 0.34)');
        aura.addColorStop(1, 'rgba(255, 224, 130, 0)');
      } else {
        aura.addColorStop(0, isSurging ? 'rgba(90, 232, 138, 0.36)' : 'rgba(90, 232, 138, 0.2)');
        aura.addColorStop(1, 'rgba(90, 232, 138, 0)');
      }
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, -4, auraR, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(0, -bob);
      ctx.scale(dir, 1);

      // Kūnas (žalias kailinis Grinčo siluetas)
      ctx.fillStyle = '#48a856';
      ctx.strokeStyle = '#1b4724';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 1, 13.5, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Šviesesnis žalias pilvas
      ctx.fillStyle = '#6ec974';
      ctx.beginPath();
      ctx.ellipse(2, 3, 7.5, 9.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Raudonas šalikas ant kaklo
      ctx.fillStyle = '#c93842';
      ctx.beginPath();
      ctx.roundRect(-10, -11, 20, 5.5, 2.5);
      ctx.fill();
      ctx.fillStyle = '#f2e8cf';
      ctx.fillRect(4, -7, 4.5, 9);

      // Rankos (pakeltos saugant #12, nuleistos ir ramios padavus nuotrauką!)
      ctx.strokeStyle = '#3b8f48';
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (isCalmed) {
        ctx.moveTo(-10, -4);
        ctx.lineTo(-14, 7);
        ctx.moveTo(10, -4);
        ctx.lineTo(14, 7);
      } else {
        const wave = Math.sin(t * 7) * 3;
        ctx.moveTo(-10, -5);
        ctx.lineTo(-17, -14 + wave);
        ctx.moveTo(10, -5);
        ctx.lineTo(18, -13 - wave);
      }
      ctx.stroke();

      // Galva
      ctx.fillStyle = '#53b860';
      ctx.strokeStyle = '#1b4724';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(1, -18, 10.5, 9.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Geltonos išraiškingos akys
      ctx.fillStyle = '#ffe564';
      ctx.beginPath();
      ctx.arc(-2.2, -19.5, 2.4, 0, Math.PI * 2);
      ctx.arc(5.2, -19.5, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#142216';
      ctx.beginPath();
      ctx.arc(-1.8, -19.5, 1.1, 0, Math.PI * 2);
      ctx.arc(5.6, -19.5, 1.1, 0, Math.PI * 2);
      ctx.fill();

      // Antakiai ir šypsena / surauktas žvilgsnis
      ctx.strokeStyle = '#1b4724';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      if (isCalmed) {
        // Švelni šypsena
        ctx.arc(1.8, -15.5, 4.2, 0.2, Math.PI - 0.2);
      } else {
        // Suraukti antakiai
        ctx.moveTo(-5.5, -23.5);
        ctx.lineTo(0.2, -21.5);
        ctx.moveTo(8.5, -23.5);
        ctx.lineTo(2.8, -21.5);
      }
      ctx.stroke();

      // Jei nurimęs – rankose švelniai švyti 1976 m. nuotraukos rėmelis
      if (isCalmed) {
        ctx.fillStyle = '#f6e7c2';
        ctx.strokeStyle = '#c89b4b';
        ctx.lineWidth = 1.4;
        ctx.fillRect(9, -1, 10, 8);
        ctx.strokeRect(9, -1, 10, 8);
      }

      ctx.restore();
    }

    return {
      id: 'grinch-21-grinch-finale',
      day: 21,
      name: 'Susidūrimas su Grinču',
      shortDescription:
        'Grinčas saugo #12 šukę oloje – atnešk 1976 m. nuotrauką iš užburto laikrodžio ir užbaik ekspediciją.',
      enabled: true,

      getFinaleState() {
        return {
          enabled: this.enabled,
          active: this.enabled && revealed && !calmed,
          surging: this.enabled && revealed && !calmed && surging,
          calmed: this.enabled && calmed,
        };
      },

      init(context) {
        const zone = context && context.config && context.config.CAVE_FINALE_ZONE;
        const cfg = (context && context.config && context.config.GRINCH_FINALE) || {};
        revealed = false;
        calmed = false;
        handoverCompleted = false;
        orbitAngle = Math.PI;
        if (zone && zone.center) {
          grinchX = zone.center.x + Math.cos(orbitAngle) * (cfg.orbitRadius || 92);
          grinchY = zone.center.y + Math.sin(orbitAngle) * (cfg.orbitRadius || 92);
        }
        facingX = -1;
        waveTimer = 0;
        surging = false;
        contactCooldown = 0;
        sparkles = [];
        clearPrompt(context);
      },

      reset(context, reason = 'restart') {
        clearPrompt(context);
        if (reason === 'restart') {
          this.init(context);
          return;
        }
        // Checkpoint respawn: atstatome tik bangos laikmatį, o nurimusio Grinčo būseną išsaugome
        waveTimer = 0;
        surging = false;
        contactCooldown = 0;
      },

      onDisable(context) {
        clearPrompt(context);
        revealed = false;
        calmed = false;
        handoverCompleted = false;
        surging = false;
        waveTimer = 0;
        sparkles = [];
      },

      interceptShardPickup(shard, context) {
        const targetId = (context.config && context.config.GRINCH_FINALE && context.config.GRINCH_FINALE.shardId) || 12;
        if (!shard || shard.id !== targetId) return false;
        if (handoverCompleted) return false;

        revealed = true;
        if (calmed) {
          openFinaleCulmination(context);
          return true;
        }

        if (contactCooldown <= 0) {
          contactCooldown = 1.8;
          if (hasRepaired1976Photo(context)) {
            context.showToast(
              'Grinčas saugo #12 šukę! Prieik prie jo ir paspausk E – paduok 1976 m. nuotrauką.',
              'gold'
            );
          } else {
            context.showToast(
              'Grinčas neleidžia paimti #12 šukės! Pirmiausia miške surask užburtą laikrodį ir sudėk 1976 m. nuotraukos dėlionę.',
              'warning'
            );
          }
        }
        return true;
      },

      getStatusLabel() {
        if (!revealed) return null;
        if (calmed) return 'Grinčas nurimo – olos grėsmės išjungtos';
        return surging ? 'Grinčo oloje kyla pavojų banga!' : 'Ramesnis langas – prieik prie Grinčo (E)';
      },

      update(dt, context) {
        const zone = context.config && context.config.CAVE_FINALE_ZONE;
        const cfg = context.config && context.config.GRINCH_FINALE;
        if (!zone || !zone.center || !cfg) return;
        const player = context.player;

        if (contactCooldown > 0) contactCooldown = Math.max(0, contactCooldown - dt);

        // Dalelės
        for (let i = sparkles.length - 1; i >= 0; i--) {
          const sp = sparkles[i];
          sp.life -= dt;
          if (sp.life <= 0) {
            sparkles.splice(i, 1);
            continue;
          }
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.vx *= 0.93;
          sp.vy *= 0.93;
        }

        const inFinaleZone = isPlayerNearFinaleZone(player, context.config);

        // Grinčas pasirodo TIK priėjus prie #12 šukės zonos (neklaidžioja po visą olą)
        if (!revealed) {
          if (!inFinaleZone) {
            clearPrompt(context);
            return;
          }
          revealed = true;
          orbitAngle = Math.PI;
          grinchX = zone.center.x + Math.cos(orbitAngle) * (cfg.orbitRadius || 92);
          grinchY = zone.center.y + Math.sin(orbitAngle) * (cfg.orbitRadius || 92);
          waveTimer = 0;
          surging = false;
          spawnBurst(grinchX, grinchY, ['#68d48c', '#ffd97a', '#ffffff'], 16);
          if (hasRepaired1976Photo(context)) {
            context.showToast(
              'Prie #12 šukės pasirodė Grinčas! Prieik arčiau per ramesnį langą ir paspausk E – paduok 1976 m. nuotrauką.',
              'gold'
            );
          } else {
            context.showToast(
              'Prie #12 šukės stovi Grinčas! Norint jį nuraminti, pirmiausia miške pataisyk užburtą laikrodį (1976 m. nuotraukos dėlionė).',
              'warning'
            );
          }
        }

        // Jei #12 jau paimta – Grinčas ramiai lieka stovėti
        if (handoverCompleted) {
          facingX = player.x >= grinchX ? 1 : -1;
          clearPrompt(context);
          return;
        }

        // Judėjimas ribotame ratuke aplink #12 (kol nenurimęs) + olos pavojų ciklai
        if (!calmed) {
          const orbitR = cfg.orbitRadius || 92;
          const orbitSpd = cfg.orbitSpeed || 1.05;
          orbitAngle += orbitSpd * dt;
          grinchX = zone.center.x + Math.cos(orbitAngle) * orbitR;
          grinchY = zone.center.y + Math.sin(orbitAngle) * orbitR;
          facingX = player.x >= grinchX ? 1 : -1;

          // Ciklai: trumpas ramesnis langas priėjimui -> suintensyvėjusi olos pavojų banga
          const surgeDur = cfg.waveSurgeDuration || 4.4;
          const windowDur = cfg.waveWindowDuration || 3.4;
          waveTimer += dt;
          if (!surging && waveTimer >= windowDur) {
            surging = true;
            waveTimer = 0;
          } else if (surging && waveTimer >= surgeDur) {
            surging = false;
            waveTimer = 0;
          }

          // Švelnus kontaktas su Grinču (be game over kilpos ir be kovos mygtukų)
          const distG = Math.hypot(player.x - grinchX, player.y - grinchY);
          const minContact = (cfg.contactRadius || 34) + player.radius * 0.6;
          if (distG < minContact && distG > 0.01) {
            const push = minContact - distG + 4;
            player.x += ((player.x - grinchX) / distG) * push;
            player.y += ((player.y - grinchY) / distG) * push;
            if (contactCooldown <= 0) {
              contactCooldown = 1.8;
              if (hasRepaired1976Photo(context)) {
                context.showToast('Paspausk E, kad paduotum Grinčui 1976 m. nuotrauką!', 'gold');
              } else {
                context.showToast(
                  'Grinčas tavęs nepraleidžia! Pirmiausia miške surask užburtą laikrodį ir sudėk 1976 m. nuotraukos dėlionę.',
                  'warning'
                );
              }
            }
          }
        } else {
          facingX = player.x >= grinchX ? 1 : -1;
        }

        // E veiksmo užuomina prie Grinčo (paduoti 1976 m. nuotrauką arba užuomina apie laikrodį)
        const distToGrinch = Math.hypot(player.x - grinchX, player.y - grinchY);
        const distToCenter = Math.hypot(player.x - zone.center.x, player.y - zone.center.y);
        const interactR = cfg.interactRadius || 148;
        if (inFinaleZone && (distToGrinch <= interactR || distToCenter <= interactR)) {
          const hasPhoto = hasRepaired1976Photo(context);
          if (typeof context.setActionPrompt === 'function') {
            promptOwned = true;
            if (calmed) {
              context.setActionPrompt({
                key: 'E',
                label: 'Atidaryti #12 šukę ir Grinčo laišką',
                onTrigger: () => openFinaleCulmination(context),
              });
            } else if (hasPhoto) {
              context.setActionPrompt({
                key: 'E',
                label: 'Paduoti 1976 m. nuotrauką',
                onTrigger: () => openFinaleCulmination(context),
              });
            } else {
              context.setActionPrompt({
                key: 'E',
                label: 'Reikia 1976 m. nuotraukos (užburtas laikrodis miške)',
                insufficient: true,
                onTrigger: () => {
                  context.showToast(
                    'Neturi 1976 m. nuotraukos! Eglių miške surask užburtą laikrodį ir sudėk 3×3 dėlionę.',
                    'warning'
                  );
                },
              });
            }
          }
        } else {
          clearPrompt(context);
        }
      },

      renderUnderPlayer(ctx, context) {
        if (!revealed) return;
        const zone = context.config && context.config.CAVE_FINALE_ZONE;
        const cfg = context.config && context.config.GRINCH_FINALE;
        if (!zone || !zone.center || !cfg) return;
        const t = context.game ? context.game.elapsedVisualTime : 0;
        const pulse = 0.5 + 0.5 * Math.sin(t * 3.6);

        ctx.save();
        ctx.translate(zone.center.x, zone.center.y);
        ctx.strokeStyle = calmed
          ? `rgba(255, 224, 130, ${(0.35 + pulse * 0.25).toFixed(2)})`
          : surging
            ? `rgba(104, 228, 148, ${(0.42 + pulse * 0.3).toFixed(2)})`
            : `rgba(182, 232, 210, ${(0.24 + pulse * 0.16).toFixed(2)})`;
        ctx.lineWidth = surging ? 2.8 : 2;
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.arc(0, 0, cfg.orbitRadius || 92, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      },

      renderOverPlayer(ctx, context) {
        if (!revealed) return;
        const t = context.game ? context.game.elapsedVisualTime : 0;
        drawGrinchCharacter(ctx, grinchX, grinchY, facingX, calmed, surging, t);

        for (const sp of sparkles) {
          const alpha = Math.max(0, sp.life / sp.maxLife);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = sp.color;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      },
    };
  }

  /**
   * Užregistruoja visus šiuo metu įgyvendintus Grinčo trukdžius (21/21).
   * Kiekvienas naujas trukdis pridedamas čia vienu `manager.register(...)` skambučiu.
   */
  function registerSabotages(manager) {
    manager.register(createSnowdriftsSabotage());
    manager.register(createIciclesSabotage());
    manager.register(createCoalRainSabotage());
    manager.register(createInvertedSignsSabotage());
    manager.register(createLockedGateSabotage());
    manager.register(createThinIceTracksSabotage());
    manager.register(createFakeShardsSabotage());
    manager.register(createBlizzardMoundsSabotage());
    manager.register(createGreenFogSabotage());
    manager.register(createCaveBatsSabotage());
    manager.register(createFrostPinesSabotage());
    manager.register(createRiddleGuardianSabotage());
    manager.register(createAngryPenguinsSabotage());
    manager.register(createGrinchLaughSabotage());
    manager.register(createEnchantedTreesSabotage());
    manager.register(createHeavyGiftSabotage());
    manager.register(createOrnamentAvalancheSabotage());
    manager.register(createGrinchDogSabotage());
    manager.register(createEnchantedClockSabotage());
    manager.register(createStolenShardSabotage());
    manager.register(createGrinchFinaleSabotage());
  }

  StolenStar.SabotageManager = SabotageManager;
  StolenStar.registerSabotages = registerSabotages;
})(window);
