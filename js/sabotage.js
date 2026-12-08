/**
 * Pavogta žvaigždė – Modulinė Grinčo trukdžių (sabotažų) sistema.
 *
 * Architektūra skirta kasdieniam 21 Grinčo trukdžio pridėjimui po vieną commit'ą
 * (gruodžio 2–22 d.) nekeičiant pagrindinio judėjimo ar žaidimo ciklo kodo.
 *
 * MVP būsena:
 * - Įgyvendintas 1-asis trukdis „Klampios pusnys“ (registruojamas per
 *   `registerSabotages`). 2-asis („Varvekliai“) ir kiti dar neįgyvendinti.
 * - `computeSpeedMultiplier(context)` grąžina 1.0, kol veikėjas nestovi pusnyje.
 * - Neprivalomas `getStatusLabel(context)` leidžia trukdžiui parodyti būseną HUD.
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

  /**
   * Užregistruoja visus šiuo metu įgyvendintus Grinčo trukdžius.
   * Kiekvienas naujas trukdis pridedamas čia vienu `manager.register(...)` skambučiu.
   */
  function registerSabotages(manager) {
    manager.register(createSnowdriftsSabotage());
  }

  StolenStar.SabotageManager = SabotageManager;
  StolenStar.registerSabotages = registerSabotages;
})(window);
