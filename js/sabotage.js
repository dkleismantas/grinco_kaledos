/**
 * Pavogta žvaigždė – Modulinė Grinčo trukdžių (sabotažų) sistema.
 *
 * Architektūra skirta kasdieniam 21 Grinčo trukdžio pridėjimui po vieną commit'ą
 * (gruodžio 2–22 d.) nekeičiant pagrindinio judėjimo ar žaidimo ciklo kodo.
 *
 * MVP būsena:
 * - Joks Grinčo trukdis (įskaitant 1-ąjį „Klampios pusnys“ ir 2-ąjį „Varvekliai“)
 *   šiame etape dar nėra įgyvendintas ar aktyvuotas.
 * - `computeSpeedMultiplier(context)` grąžina 1.0, kol neįregistruotas ir neįjungtas
 *   greitį keičiantis trukdis.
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

  // MVP etape čia neregistruojamas joks trukdis (1–21 bus pridedami po vieną).
  StolenStar.SabotageManager = SabotageManager;
})(window);
