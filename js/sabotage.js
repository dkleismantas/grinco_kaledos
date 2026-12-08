/**
 * Pavogta žvaigždė – Modulinė Grinčo trukdžių (sabotažų) sistema.
 *
 * Architektūra skirta kasdieniam 21 Grinčo trukdžio pridėjimui po vieną commit'ą
 * (gruodžio 2–22 d.) nekeičiant pagrindinio judėjimo ar žaidimo ciklo kodo.
 *
 * MVP būsena:
 * - Įgyvendinti 1-asis („Klampios pusnys“), 2-asis („Varvekliai“) ir 3-iasis
 *   („Anglių lietus“) trukdžiai (registruojami per `registerSabotages`). 4–21 trukdžiai dar neįgyvendinti.
 * - `computeSpeedMultiplier(context)` grąžina 1.0, kol veikėjas nestovi pusnyje.
 * - Neprivalomi `getStatusLabel(context)` ir `renderScreenOverlay(ctx, context)` leidžia
 *   trukdžiams parodyti HUD būseną bei ekrano erdvės efektus (pvz., dūmų aptemimą).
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
    setEnabled(id, enabled) {
      const target = this.sabotages.find((item) => item.id === id);
      if (target) {
        target.enabled = Boolean(enabled);
      }
    }

    /**
     * Grąžina šiuo metu aktyvių Grinčo trukdžių sąrašą (UI šoninei juostai).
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
    resetAll(context) {
      for (const sabotage of this.sabotages) {
        if (typeof sabotage.reset === 'function') {
          sabotage.reset(context);
        }
      }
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
      return multiplier;
    }

    /**
     * Piešia trukdžių sluoksnį po veikėju (pvz., žemės zonos, paviršiai).
     */
    renderUnderPlayer(ctx, context) {
      for (const sabotage of this.sabotages) {
        if (sabotage.enabled && typeof sabotage.renderUnderPlayer === 'function') {
          sabotage.renderUnderPlayer(ctx, context);
        }
      }
    }

    /**
     * Piešia trukdžių sluoksnį virš veikėjo (pvz., krentantys objektai, efektai).
     */
    renderOverPlayer(ctx, context) {
      for (const sabotage of this.sabotages) {
        if (sabotage.enabled && typeof sabotage.renderOverPlayer === 'function') {
          sabotage.renderOverPlayer(ctx, context);
        }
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

          ctx.save();
          ctx.translate(d.x, d.y);

          // Minkštas šešėlis po pusnimi
          ctx.fillStyle = 'rgba(4, 12, 22, 0.34)';
          ctx.beginPath();
          ctx.ellipse(6, 10, d.rx + 6, d.ry + 4, 0, 0, Math.PI * 2);
          ctx.fill();

          // Pagrindinė pusnies masė
          const base = ctx.createRadialGradient(-d.rx * 0.25, -d.ry * 0.35, 6, 0, 0, d.rx);
          base.addColorStop(0, '#f4faff');
          base.addColorStop(0.6, '#cfe3f4');
          base.addColorStop(1, '#8fb2d1');
          ctx.fillStyle = base;
          ctx.beginPath();
          ctx.ellipse(0, 0, d.rx, d.ry, 0, 0, Math.PI * 2);
          ctx.fill();

          // Smulkesnės sniego sangrūdos – tūrio įspūdis
          ctx.fillStyle = 'rgba(244, 250, 255, 0.85)';
          const lobes = [
            [-0.45, -0.1, 0.38, 0.5],
            [0.2, -0.28, 0.42, 0.5],
            [0.5, 0.12, 0.32, 0.46],
            [-0.1, 0.25, 0.4, 0.44],
          ];
          for (const [lx, ly, sx, sy] of lobes) {
            ctx.beginPath();
            ctx.ellipse(lx * d.rx, ly * d.ry, d.rx * sx, d.ry * sy, 0.2, 0, Math.PI * 2);
            ctx.fill();
          }

          // Vėjo išlygintos šešėlinės bangos
          ctx.strokeStyle = 'rgba(120, 156, 190, 0.5)';
          ctx.lineWidth = 2;
          ctx.lineCap = 'round';
          for (let i = -1; i <= 1; i++) {
            ctx.beginPath();
            ctx.ellipse(0, i * d.ry * 0.38, d.rx * 0.7, d.ry * 0.22, 0, Math.PI * 0.1, Math.PI * 0.9);
            ctx.stroke();
          }

          // Raštas kraštuose: pulsuojantis ledinis kontūras (ryškesnis, kai veikėjas viduje)
          const pulse = 0.5 + 0.5 * Math.sin(t * 2.4 + d.x);
          ctx.setLineDash([10, 8]);
          ctx.lineDashOffset = -t * 6;
          ctx.strokeStyle = inside
            ? `rgba(127, 212, 245, ${0.75 + pulse * 0.2})`
            : `rgba(190, 226, 248, ${0.38 + pulse * 0.18})`;
          ctx.lineWidth = inside ? 3 : 2;
          ctx.beginPath();
          ctx.ellipse(0, 0, d.rx + 2, d.ry + 2, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          // Mirguliuojantys sniego kristalai
          for (let i = 0; i < 6; i++) {
            const a = i * 1.7 + d.x * 0.01;
            const sx = Math.cos(a) * d.rx * 0.6;
            const sy = Math.sin(a * 1.3) * d.ry * 0.55;
            const tw = 0.5 + 0.5 * Math.sin(t * 3 + i * 1.9 + d.y);
            ctx.fillStyle = `rgba(255, 255, 255, ${0.35 + tw * 0.55})`;
            ctx.beginPath();
            ctx.arc(sx, sy, 1.6 + tw * 1.2, 0, Math.PI * 2);
            ctx.fill();
          }

          // Mažas užrašas, kad iškart būtų aišku – tai pusnis, o ne kliūtis
          ctx.font = '700 10px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = 'rgba(70, 108, 144, 0.85)';
          ctx.fillText('❄ KLAMPI PUSNIS', 0, d.ry * 0.62);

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

        // Generuojame naujus varveklius tik tose zonose, kurios yra netoli veikėjo
        for (const zone of zones) {
          const isNear = isPointInRect(zone, player.x, player.y, settings.activeMargin);
          if (!isNear) {
            zoneTimers.delete(zone.id);
            continue;
          }

          let cooldown = zoneTimers.has(zone.id) ? zoneTimers.get(zone.id) : randRange(0.2, 0.45);
          cooldown -= dt;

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
          ic.timer += dt;

          if (ic.phase === 'warning') {
            if (ic.timer >= ic.warningDuration) {
              ic.phase = 'falling';
              ic.timer = 0;
            }
          } else if (ic.phase === 'falling') {
            if (ic.timer >= ic.fallDuration) {
              // Varveklis pasiekė žemę – tikriname smūgį į veikėją
              const dist = Math.hypot(player.x - ic.x, player.y - ic.y);
              if (dist <= ic.hitRadius + player.radius * 0.7) {
                context.damagePlayer(1, 'Varveklis');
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
          ctx.strokeStyle = 'rgba(155, 224, 255, 0.28)';
          ctx.lineWidth = 1.6;
          ctx.strokeRect(zone.x, zone.y, zone.w, zone.h);
          ctx.setLineDash([]);

          ctx.font = '700 10px system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillStyle = 'rgba(182, 232, 255, 0.72)';
          ctx.fillText('▼ VARVEKLIŲ ZONA', zone.x + 10, zone.y + 8);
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
      const worldW = config.WORLD_WIDTH || 2200;
      const worldH = config.WORLD_HEIGHT || 1450;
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

        // Kontroliniuose taškuose naujų anglių salvės nemetame
        const onSafeCheckpoint = isNearCheckpoint(
          player.x,
          player.y,
          checkpoints,
          settings.safeCheckpointRadius
        );

        if (!onSafeCheckpoint) {
          salvoTimer -= dt;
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
   * Užregistruoja visus šiuo metu įgyvendintus Grinčo trukdžius.
   * Kiekvienas naujas trukdis pridedamas čia vienu `manager.register(...)` skambučiu.
   */
  function registerSabotages(manager) {
    manager.register(createSnowdriftsSabotage());
    manager.register(createIciclesSabotage());
    manager.register(createCoalRainSabotage());
  }

  StolenStar.SabotageManager = SabotageManager;
  StolenStar.registerSabotages = registerSabotages;
})(window);
