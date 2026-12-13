/**
 * Pavogta žvaigždė – Žaidimo konfigūracija, pasaulio zonos, kliūtys ir visų 12 šukių duomenys.
 *
 * MVP būsena:
 * - Paruošta pilna 12 šukių istorijos struktūra (skaitiklis rodo 0/12).
 * - Žemėlapyje aktyvuotos 4 testinės šukės (enabledInMvp: true), kad būtų galima
 *   ištestuoti visas zonas, istorijos korteles, kontrolinius taškus ir pergalės būseną.
 */
(function (global) {
  'use strict';

  const StolenStar = (global.StolenStar = global.StolenStar || {});

  const CONFIG = {
    // Pagrindinės taisyklės
    TOTAL_TIME_SECONDS: 3600, // 1 valanda (60:00)
    START_NIGHT_HOUR: 20, // Gruodžio 23 d. 20:00
    END_NIGHT_HOUR: 24, // Kūčių vidurnaktis (00:00)
    MAX_LIVES: 3, // 3 snaigės
    INVULNERABILITY_SECONDS: 1.2, // Apsauga po 1 snaigės praradimo
    TOTAL_SHARDS_COUNT: 12,
    TOTAL_PLANNED_SABOTAGES: 21,

    // Veikėjo parametrai (effectiveSpeed = baseSpeed * speedMultiplier)
    PLAYER_BASE_SPEED: 225,
    PLAYER_RADIUS: 15,
    PLAYER_JUMP_DURATION: 0.45, // Šuolio trukmė (s)
    PLAYER_JUMP_COOLDOWN: 0.16, // Trumpa pauzė po nusileidimo (s)
    PLAYER_JUMP_SPEED_BOOST: 1.18, // Nedidelis šuolio pagreitėjimas judėjimo kryptimi
    SHARD_COLLECT_RADIUS: 30,
    CHECKPOINT_RADIUS: 42,

    // Pasaulio matmenys (2D top-down žemėlapis su kameros sekimu)
    WORLD_WIDTH: 2200,
    WORLD_HEIGHT: 1450,

    // Pradinė pozicija (Kalėdų Senelio dirbtuvių kiemas)
    PLAYER_START: {
      x: 310,
      y: 1120,
    },

    // Typewriter greitis (ms vienam simboliui)
    TYPEWRITER_CHAR_MS: 22,

    // 1 trukdis – Klampios pusnys (speedMultiplier = SNOWDRIFT_SPEED_MULTIPLIER, kol veikėjas pusnyje)
    SNOWDRIFT_SPEED_MULTIPLIER: 0.5,
    SNOWDRIFTS: [
      { id: 'drift-yard-path', x: 725, y: 1098, rx: 95, ry: 56, label: 'Kelias nuo dirbtuvių' },
      { id: 'drift-lake-road', x: 1335, y: 1105, rx: 100, ry: 54, label: 'Ežero kelias' },
      { id: 'drift-forest-trail', x: 365, y: 810, rx: 82, ry: 52, label: 'Šiaurinis miško takas' },
      { id: 'drift-bridge-approach', x: 615, y: 505, rx: 88, ry: 50, label: 'Takas link ledo tilto' },
      { id: 'drift-cave-pass', x: 1800, y: 805, rx: 86, ry: 48, label: 'Snieguota perėja link olos' },
    ],

    // 2 trukdis – Varvekliai (pavojingos zonos prie skardžių, tarpeklio ir olos angų / skliautų)
    ICICLE_SETTINGS: {
      warningDuration: 1.0, // Įspėjamojo šešėlio / taikinio trukmė (s)
      fallDuration: 0.22, // Varveklio kritimo trukmė (s)
      shatterDuration: 0.55, // Ledo šukių išsisklaidymo trukmė (s)
      hitRadius: 24, // Smūgio spindulys ant žemės
      spawnIntervalMin: 0.85,
      spawnIntervalMax: 1.45,
      activeMargin: 220, // Kiek px nuo zonos pradėti generuoti varveklius
    },
    ICICLE_ZONES: [
      {
        id: 'icicles-bridge',
        label: 'Griūvančio ledo tilto tarpeklis',
        x: 965,
        y: 472,
        w: 475,
        h: 106,
      },
      {
        id: 'icicles-cave-arch',
        label: 'Vakarinė Grinčo olos anga',
        x: 1465,
        y: 454,
        w: 100,
        h: 148,
      },
      {
        id: 'icicles-cave-south-pass',
        label: 'Pietinė olos anga tarp uolų',
        x: 1742,
        y: 612,
        w: 116,
        h: 145,
      },
      {
        id: 'icicles-cave-vault',
        label: 'Grinčo olos uoliniai skliautai',
        x: 1665,
        y: 200,
        w: 375,
        h: 300,
      },
      {
        id: 'icicles-lake-cliff',
        label: 'Šiaurės rytų ežero uolų skardis',
        x: 1930,
        y: 880,
        w: 235,
        h: 155,
      },
    ],

    // 3 trukdis – Anglių lietus (skriejančios anglys su juodais dūmais, aptemdančiais matomumą)
    COAL_RAIN_SETTINGS: {
      warningDuration: 1.05, // Įspėjamojo taikinio trukmė (s)
      flightDuration: 0.34, // Anglies skrydžio / kritimo trukmė (s)
      smokeCloudDuration: 1.35, // Vietinių dūmų ir anglių šukių trukmė (s)
      blastRadius: 48, // Atstumas nuo smūgio, kuriame dūmai aptemdo matomumą
      blindDuration: 4.8, // Ekrano aptemimo trukmė (s)
      blindFadeIn: 0.32, // Švelnus dūmų atsiradimas (s)
      blindFadeOut: 1.2, // Švelnus dūmų išsisklaidymas (s)
      blindCooldown: 1.8, // Apsauginis tarpas po aptemimo pabaigos (s)
      nearPlayerChance: 0.25, // ~25% krenta netoli veikėjo, ~75% atsitiktinai per zoną / žemėlapį
      nearPlayerMinDist: 42, // Saugus minimalus atstumas nuo stovinčio veikėjo
      nearPlayerMaxDist: 125,
      salvoIntervalMin: 3.4,
      salvoIntervalMax: 5.0,
      salvoCountMin: 3,
      salvoCountMax: 4,
      safeCheckpointRadius: 85, // Apsauginė zona aplink kontrolinius taškus
    },

    // 4 trukdis – Apversti ženklai (palietus 5 s susikeičia visos judėjimo kryptys)
    INVERTED_SIGN_SETTINGS: {
      triggerRadius: 28,
      invertDuration: 5.0, // Krypčių apvertimo trukmė (s)
      signCooldown: 7.5, // Konkretaus ženklo atsistatymo laikas (s)
      postEffectGrace: 1.5, // Apsauginis tarpas po efekto pabaigos (s)
    },
    INVERTED_SIGNS: [
      { id: 'sign-workshop-crossroads', x: 455, y: 1095, label: 'Kelias nuo dirbtuvių' },
      { id: 'sign-lakeshore-road', x: 855, y: 1082, label: 'Kelias prieš ežero pakrantę' },
      { id: 'sign-forest-bend', x: 455, y: 615, label: 'Eglių miško kelio posūkis' },
      { id: 'sign-bridge-entry', x: 865, y: 522, label: 'Kelias prieš ledo tiltą' },
    ],

    // 5 trukdis – Užrakinti vartai ir 3 rakto dalys (Grinčo olos įėjimai atsidaro surinkus 3/3)
    LOCKED_GATE_SETTINGS: {
      collectRadius: 30,
      gatePromptMargin: 28,
      promptCooldown: 2.5,
    },
    LOCKED_GATES: [
      {
        id: 'gate-cave-west',
        label: 'Vakariniai olos vartai',
        orientation: 'vertical',
        shape: 'rect',
        x: 1482,
        y: 447,
        w: 28,
        h: 163,
      },
      {
        id: 'gate-cave-south',
        label: 'Pietiniai olos vartai',
        orientation: 'horizontal',
        shape: 'rect',
        x: 1740,
        y: 696,
        w: 120,
        h: 28,
      },
    ],
    KEY_PIECES: [
      {
        id: 'key-1',
        x: 245,
        y: 785,
        label: 'Dirbtuvių ir miško pakraštys',
      },
      {
        id: 'key-2',
        x: 1965,
        y: 1235,
        label: 'Tolimoji užšalusio ežero pakrantė',
      },
      {
        id: 'key-3',
        x: 1945,
        y: 920,
        label: 'Uolėtos olos prieigos (prie varveklių)',
      },
    ],

    // 6 trukdis – Žali pėdsakai ant ledo (tik Užšalusio ežero zonoje, be ledo tilto)
    THIN_ICE_SETTINGS: {
      bounds: { x: 1035, y: 855, w: 1025, h: 490 }, // Trapaus ledo plotas ežere (paliekant saugią pakrantę ties cp-lake)
      safeHalfWidth: 38, // Saugaus pėdsakų koridoriaus pusplotis (px)
      crackDelay: 0.28, // Trumpas įtrūkimo laikas prieš lūžį (s)
      holeDuration: 5.5, // Po kiek sekundžių įlūžęs ledas vėl užšąla (s)
      holeRadius: 34,
      safeReturnPos: { x: 1005, y: 1095 }, // Saugus krantas / pėdsakų pradžia prie ežero
    },
    THIN_ICE_TRACKS: [
      // Pagrindinis pėdsakų takas: nuo ežero pakrantės per Šukę #2 iki šiaurinės perėjos link olos
      [
        [1020, 1095],
        [1200, 1110],
        [1360, 1105],
        [1520, 1075],
        [1690, 1115],
        [1725, 965],
        [1795, 845],
      ],
      // Rytinė atšaka: nuo Šukės #2 prie II ir III rakto dalių ir atgal į šiaurinį krantą
      [
        [1690, 1115],
        [1835, 1165],
        [1965, 1235],
        [2015, 1085],
        [1945, 920],
        [1865, 845],
      ],
    ],

    // 7 trukdis – Sumaišytos šukės (netikros šukės pavirsta anglimi ir palieka raštelį apie įvykius prieš 50 metų)
    FAKE_SHARD_SETTINGS: {
      collectRadius: 30,
      noteReadRadius: 72,
      noteBannerDuration: 7.5,
      statusDuration: 4.0,
    },
    FAKE_SHARDS: [
      {
        id: 'fake-shard-1',
        x: 395,
        y: 1215,
        locationLabel: 'Dirbtuvių kiemo pietinis pakraštys',
        noteTitle: 'Suodinas raštelis #1',
        noteText:
          '„Prieš 50 metų jis nusileido nuo Ledinio kalno ne vogti — o ieškoti vienos dovanos, kurios jam niekas neįteikė.“',
      },
      {
        id: 'fake-shard-2',
        x: 805,
        y: 365,
        locationLabel: 'Eglių miško rytinė laukymė',
        noteTitle: 'Suodinas raštelis #2',
        noteText:
          '„Kalėdų Senelio sąraše prieš 50 metų vienas vardas liko sulietas sniegu. Nuo tos nakties kalne užgeso paskutinė šviesa.“',
      },
      {
        id: 'fake-shard-3',
        x: 1515,
        y: 1085,
        locationLabel: 'Užšalusio ežero žalių pėdsakų pakraštys',
        noteTitle: 'Suodinas raštelis #3',
        noteText:
          '„Virš šio ežero prieš 50 metų praskriejo rogės, o į sniegą nukrito žalias ryšulėlis su apledėjusiu kaspinu.“',
      },
      {
        id: 'fake-shard-4',
        x: 1605,
        y: 410,
        locationLabel: 'Grinčo olos saugi uolienų niša',
        noteTitle: 'Suodinas raštelis #4',
        noteText:
          '„Penkiasdešimt žiemų jis saugojo suodžiais apteptą laišką — ne iš pykčio, o kad nepamirštų, ko kadaise laukė.“',
      },
    ],

    // 8 trukdis – Pūga ir sniego kauburiai (pūgos metu ant kelių atsiranda peršokami kauburiai)
    BLIZZARD_SETTINGS: {
      initialCalmDuration: 4.5, // Pirmoji pūga pakyla greitai, kad lengva būtų pajusti ir patikrinti
      calmDuration: 11.0, // Ramybės tarpas tarp pūgų (s)
      blizzardDuration: 15.0, // Aktyvios pūgos trukmė (s)
      moundFadeDuration: 3.5, // Kauburių išsisklaidymo trukmė pūgai pasibaigus (s)
    },
    BLIZZARD_MOUNDS: [
      {
        id: 'mound-workshop-road',
        label: 'Dirbtuvių kelias',
        orientation: 'vertical',
        shape: 'rect',
        jumpable: true,
        x: 500,
        y: 1055,
        w: 34,
        h: 120,
      },
      {
        id: 'mound-forest-trail',
        label: 'Šiaurinis miško takas',
        orientation: 'horizontal',
        shape: 'rect',
        jumpable: true,
        x: 285,
        y: 895,
        w: 125,
        h: 32,
      },
      {
        id: 'mound-bridge',
        label: 'Griūvantis ledo tiltas',
        orientation: 'vertical',
        shape: 'rect',
        jumpable: true,
        x: 1185,
        y: 468,
        w: 34,
        h: 114,
      },
      {
        id: 'mound-bridge-entry',
        label: 'Prieiga prie tilto',
        orientation: 'vertical',
        shape: 'rect',
        jumpable: true,
        x: 705,
        y: 455,
        w: 34,
        h: 125,
      },
      {
        id: 'mound-cave-pass',
        label: 'Pietinė olos perėja',
        orientation: 'horizontal',
        shape: 'rect',
        jumpable: true,
        x: 1742,
        y: 745,
        w: 116,
        h: 30,
      },
    ],

    // 9 trukdis – Žalias rūkas (patekus į slenkantį žalią rūką veikėjas teleportuojamas į startą)
    GREEN_FOG_SETTINGS: {
      teleportCooldown: 2.0, // Apsauginis tarpas po teleportacijos (s)
      flashDuration: 0.85, // Žalios miglos blyksnio trukmė (s)
      statusDuration: 4.0, // HUD būsenos pranešimo trukmė (s)
    },
    GREEN_FOG_CLOUDS: [
      {
        id: 'fog-forest-clearing',
        label: 'Eglių miško proskyna',
        x: 505,
        y: 670,
        r: 54,
        driftX: 75,
        driftY: 28,
        speed: 0.72,
        phase: 0,
      },
      {
        id: 'fog-forest-north',
        label: 'Šiaurinis miško perėjimas',
        x: 545,
        y: 360,
        r: 52,
        driftX: 85,
        driftY: 32,
        speed: 0.65,
        phase: 2.1,
      },
      {
        id: 'fog-cave-approach',
        label: 'Šiaurinė ežero prieiga prie olos',
        x: 1685,
        y: 815,
        r: 48,
        driftX: 65,
        driftY: 22,
        speed: 0.78,
        phase: 4.2,
      },
    ],

    // 10 trukdis – Šviesos bijantys šikšnosparniai (oloje skraidantys šikšnosparniai ir žibintas prie įėjimo)
    CAVE_BATS_SETTINGS: {
      lanternDuration: 9.0, // Kiek sekundžių dega paimtas žibintas
      lanternRespawnDelay: 0, // Užgesus nešamam žibintui, žibintas prie įėjimo iškart vėl užsidega
      lanternCollectRadius: 30,
      lightRadius: 138, // Šviesos rato spindulys, kurio bijo šikšnosparniai
      batRadius: 14,
      batPatrolSpeed: 1.55,
      batChaseSpeed: 105,
      batFleeSpeed: 215,
      batAggroRadius: 145,
      batMaxLeash: 145,
    },
    CAVE_LANTERN: {
      x: 1645,
      y: 555,
      label: 'Olos žibintas',
    },
    CAVE_BATS: [
      { id: 'bat-1', x: 1815, y: 425, patrolRx: 54, patrolRy: 40, phase: 0.0 },
      { id: 'bat-2', x: 1790, y: 265, patrolRx: 58, patrolRy: 34, phase: 1.7 },
      { id: 'bat-3', x: 1920, y: 340, patrolRx: 56, patrolRy: 44, phase: 3.2 },
      { id: 'bat-4', x: 2025, y: 290, patrolRx: 40, patrolRy: 52, phase: 4.8 },
    ],

    // 11 trukdis – Ledo kerai (užkerėtos eglių miško eglės sustingsta į ledą ir paleidžia ledo adatas)
    FROST_PINES_SETTINGS: {
      forestBounds: { x: 0, y: 0, w: 940, h: 820 }, // Užburto eglių miško ribos
      triggerExtraRadius: 96, // Kiek px nuo eglės krašto ji suaktyvėja
      chargeDuration: 0.65, // Kiek sekundžių eglė stingsta į ledą prieš šūvį
      frozenVisualDuration: 1.5, // Kiek sekundžių po šūvio eglė dar išlieka apledėjusi
      cooldownDuration: 5.2, // Atvėsimo laikas vienai eglei (s)
      needleCount: 3, // Kiek ledo adatų paleidžia viena eglė (vėduokle)
      needleSpreadRad: 0.34, // Kampas tarp gretimų adatų (~19.5°)
      needleSpeed: 245, // Ledo adatos skriejimo greitis (px/s)
      needleMaxRange: 300, // Maksimalus adatos nuotolis (px)
      needleRadius: 7,
    },

    // 5 šiaurės zonos pagal GAME_SPEC.md
    ZONES: [
      {
        id: 'workshop',
        name: 'Kalėdų Senelio dirbtuvių apylinkės',
        shortName: 'Dirbtuvių apylinkės',
        bounds: { x: 0, y: 820, w: 860, h: 630 },
        labelPos: { x: 112, y: 856, align: 'left' },
        palette: {
          ground: '#182b3f',
          snowTint: '#20374f',
          accent: '#f0c259',
        },
      },
      {
        id: 'frozen_lake',
        name: 'Užšalęs ežeras',
        shortName: 'Užšalęs ežeras',
        bounds: { x: 860, y: 760, w: 1340, h: 690 },
        labelPos: { x: 1005, y: 874, align: 'left' },
        palette: {
          ground: '#16354d',
          snowTint: '#245274',
          accent: '#7fd4f5',
        },
      },
      {
        id: 'pine_forest',
        name: 'Užburtas eglių miškas',
        shortName: 'Eglių miškas',
        bounds: { x: 0, y: 0, w: 940, h: 820 },
        labelPos: { x: 34, y: 42, align: 'left' },
        palette: {
          ground: '#12262e',
          snowTint: '#1a3640',
          accent: '#59b389',
        },
      },
      {
        id: 'ice_bridge',
        name: 'Griūvantis ledo tiltas',
        shortName: 'Ledo tiltas',
        bounds: { x: 940, y: 310, w: 520, h: 450 },
        labelPos: { x: 1200, y: 444, align: 'center' },
        palette: {
          ground: '#0c1824',
          snowTint: '#2b5575',
          accent: '#9ee2ff',
        },
      },
      {
        id: 'grinch_cave',
        name: 'Grinčo ola',
        shortName: 'Grinčo ola',
        bounds: { x: 1460, y: 0, w: 740, h: 760 },
        labelPos: { x: 1556, y: 128, align: 'left' },
        palette: {
          ground: '#171d26',
          snowTint: '#25313e',
          accent: '#68c28e',
        },
      },
    ],

    // Dekoratyvios reljefo detalės (neblokuoja judėjimo: ežero ledas, tiltas, takai)
    TERRAIN_FEATURES: [
      // Sniego takas nuo dirbtuvių į ežerą ir mišką
      { type: 'path', points: [[310, 1120], [560, 1100], [890, 1080], [1280, 1120], [1640, 1080]] },
      { type: 'path', points: [[310, 1120], [340, 860], [450, 620], [680, 490], [950, 520]] },
      // Užšalusio ežero ledo paviršius
      { type: 'ice_sheet', x: 960, y: 840, w: 1120, h: 520, radius: 58 },
      // Tarpeklis po Griūvančiu ledo tiltu
      { type: 'chasm', x: 940, y: 300, w: 520, h: 460 },
      // Pats ledo tiltas (pravažiuojamas koridorius virš tarpeklio)
      { type: 'bridge', x: 930, y: 465, w: 545, h: 120 },
      // Grinčo olos grindys
      { type: 'cave_floor', x: 1510, y: 90, w: 620, h: 610, radius: 46 },
    ],

    // Kontroliniai taškai (žibintai)
    CHECKPOINTS: [
      {
        id: 'cp-workshop',
        name: 'Dirbtuvių kiemas',
        zoneId: 'workshop',
        x: 310,
        y: 1120,
        isInitial: true,
      },
      {
        id: 'cp-lake',
        name: 'Užšalusio ežero pakrantė',
        zoneId: 'frozen_lake',
        x: 980,
        y: 1090,
        isInitial: false,
      },
      {
        id: 'cp-forest',
        name: 'Eglių miško proskyna',
        zoneId: 'pine_forest',
        x: 785,
        y: 525,
        isInitial: false,
      },
      {
        id: 'cp-cave',
        name: 'Grinčo olos prieigos',
        zoneId: 'grinch_cave',
        x: 1590,
        y: 525,
        isInitial: false,
      },
    ],

    // Nepralaidžios kliūtys (rect ir circle formos sklandžiai kolizijai)
    OBSTACLES: [
      // Kalėdų Senelio dirbtuvės pastatas ir tvora
      { shape: 'rect', kind: 'workshop', x: 110, y: 880, w: 320, h: 155, label: 'Dirbtuvės' },
      { shape: 'rect', kind: 'fence', x: 110, y: 1295, w: 280, h: 28 },
      { shape: 'circle', kind: 'pine', x: 565, y: 920, r: 34 },
      { shape: 'circle', kind: 'pine', x: 650, y: 955, r: 30 },
      { shape: 'circle', kind: 'pine', x: 610, y: 1265, r: 36 },
      { shape: 'circle', kind: 'pine', x: 735, y: 1295, r: 32 },
      { shape: 'circle', kind: 'rock', x: 775, y: 910, r: 34 },

      // Užšalusio ežero atviros properšos (gilus vanduo) ir pakrantės uolos
      { shape: 'circle', kind: 'water_hole', x: 1215, y: 985, r: 62 },
      { shape: 'circle', kind: 'water_hole', x: 1505, y: 1215, r: 72 },
      { shape: 'circle', kind: 'water_hole', x: 1845, y: 970, r: 58 },
      { shape: 'rect', kind: 'rock_wall', x: 1995, y: 760, w: 185, h: 115 },
      { shape: 'circle', kind: 'rock', x: 1125, y: 1320, r: 42 },
      { shape: 'circle', kind: 'rock', x: 1715, y: 1335, r: 44 },

      // Užburtas eglių miškas – tankios eglės ir akmenys
      { shape: 'circle', kind: 'pine', x: 145, y: 690, r: 44 },
      { shape: 'circle', kind: 'pine', x: 235, y: 635, r: 40 },
      { shape: 'circle', kind: 'pine', x: 175, y: 470, r: 46 },
      { shape: 'circle', kind: 'pine', x: 320, y: 435, r: 42 },
      { shape: 'circle', kind: 'pine', x: 155, y: 265, r: 48 },
      { shape: 'circle', kind: 'pine', x: 295, y: 190, r: 44 },
      { shape: 'circle', kind: 'pine', x: 465, y: 225, r: 46 },
      { shape: 'circle', kind: 'pine', x: 560, y: 340, r: 42 },
      { shape: 'circle', kind: 'pine', x: 480, y: 725, r: 38 },
      { shape: 'circle', kind: 'pine', x: 675, y: 685, r: 44 },
      { shape: 'circle', kind: 'pine', x: 745, y: 265, r: 46 },
      { shape: 'circle', kind: 'pine', x: 840, y: 165, r: 42 },
      { shape: 'circle', kind: 'rock', x: 395, y: 555, r: 32 },
      { shape: 'circle', kind: 'rock', x: 620, y: 155, r: 36 },

      // Griūvančio ledo tilto tarpeklio ribos (neleidžia nukristi į bedugnę šalia tilto)
      { shape: 'rect', kind: 'chasm_wall', x: 940, y: 0, w: 520, h: 462 },
      { shape: 'rect', kind: 'chasm_wall', x: 940, y: 588, w: 520, h: 172 },

      // Grinčo olos uolienos ir vidinės kolonos
      { shape: 'rect', kind: 'cave_wall', x: 1460, y: 0, w: 740, h: 92 },
      { shape: 'rect', kind: 'cave_wall', x: 2110, y: 92, w: 90, h: 668 },
      { shape: 'rect', kind: 'cave_wall', x: 1460, y: 92, w: 68, h: 355 },
      { shape: 'rect', kind: 'cave_wall', x: 1460, y: 610, w: 280, h: 150 },
      { shape: 'rect', kind: 'cave_wall', x: 1860, y: 665, w: 250, h: 95 },
      { shape: 'circle', kind: 'cave_pillar', x: 1715, y: 315, r: 46 },
      { shape: 'circle', kind: 'cave_pillar', x: 1945, y: 455, r: 42 },
      { shape: 'circle', kind: 'cave_pillar', x: 1885, y: 210, r: 36 },
    ],

    // Pilna 12 šukių istorijos duomenų bazė (4 aktyvuotos žemėlapyje MVP testavimui)
    SHARDS: [
      {
        id: 1,
        enabledInMvp: true,
        zoneId: 'workshop',
        zoneName: 'Kalėdų Senelio dirbtuvių apylinkės',
        x: 560,
        y: 1125,
        title: 'Pajuodęs sniegas prie dirbtuvių',
        illustrationType: 'workshop_tracks',
        storyText:
          'Prie dirbtuvių vartų šukė dar šilta nuo Kelrodės šviesos. Sniege šalia jos įspausti ne tik ilgi žali pėdsakai, bet ir apdegusios skiautės iš labai seno Kalėdų laiško, rašyto vaikiška rašysena prieš penkiasdešimt metų.',
        clueSummary: 'Šalia žalių pėdsakų rasta 50 metų senumo vaikiško Kalėdų laiško skiautė.',
      },
      {
        id: 2,
        enabledInMvp: true,
        zoneId: 'frozen_lake',
        zoneName: 'Užšalęs ežeras',
        x: 1690,
        y: 1115,
        title: 'Atspindys po skaidriu ledu',
        illustrationType: 'frozen_lake',
        storyText:
          'Tarp užšalusio ežero įtrūkimų žėrinti šukė primena skaidrų veidrodį. Joje matyti praeities blyksnis: vieną pūgotą Kūčių naktį rogės pralėkė virš šio ežero ir pametė nedidelį žalią ryšulėlį, kurio niekas negrįžo ieškoti.',
        clueSummary: 'Prieš 50 metų Kūčių naktį rogės virš ežero pametė dovaną, kurios niekas nebeieškojo.',
      },
      {
        id: 3,
        enabledInMvp: true,
        zoneId: 'pine_forest',
        zoneName: 'Užburtas eglių miškas',
        x: 345,
        y: 315,
        title: 'Įrėžtas pažadas eglės žievėje',
        illustrationType: 'pine_carving',
        storyText:
          'Giliai užburtame eglių miške, ant seniausios eglės kamieno, po šerkšnu išliko įrėžti metai ir žodžiai: „Kalėdų Senelis pažadėjo sugrįžti kitą žiemą.“ Šukės šviesa atskleidžia, kad pažadas buvo pamirštas per didžiąją pūgą.',
        clueSummary: 'Ant senos eglės likęs 50 metų senumo įrašas apie neįvykdytą pažadą sugrįžti.',
      },
      {
        id: 4,
        enabledInMvp: true,
        zoneId: 'grinch_cave',
        zoneName: 'Grinčo ola',
        x: 1965,
        y: 285,
        title: 'Sustojusi muzikinė dėžutė',
        illustrationType: 'cave_musicbox',
        storyText:
          'Grinčo olos gilumoje šukė gulėjo šalia surūdijusios, bet kruopščiai saugomos muzikinės dėžutės. Ant jos dangtelio išgraviruotas elfų dirbtuvių ženklas – Grinčas nesunaikino žvaigždės iš piktumo; jis norėjo, kad Senelis pats ateitų ir prisimintų.',
        clueSummary: 'Grinčas saugo seną dirbtuvių muzikinę dėžutę – jis nori, kad Senelis prisimintų pamirštą pažadą.',
      },
      {
        id: 5,
        enabledInMvp: false,
        zoneId: 'workshop',
        zoneName: 'Kalėdų Senelio dirbtuvių apylinkės',
        x: 720,
        y: 1050,
        title: 'Senasis dovanų registras',
        illustrationType: 'workshop_tracks',
        storyText:
          'Išplėštas puslapis iš 1976-ųjų dovanų knygos rodo vieną neišbrauktą eilutę šiauriausiame slėnyje. Prie vardo liko tik pieštuku brūkštelėtas klaustukas.',
        clueSummary: '1976 m. dovanų knygoje liko vienas nepristatytas adresas šiauriniame slėnyje.',
      },
      {
        id: 6,
        enabledInMvp: false,
        zoneId: 'frozen_lake',
        zoneName: 'Užšalęs ežeras',
        x: 1120,
        y: 1185,
        title: 'Sušalęs elnių varpelis',
        illustrationType: 'frozen_lake',
        storyText:
          'Lede įšalęs varinis elnių varpelis rodo, kad tądien roges ištiko baisi audra ir jos turėjo skubiai pasukti atgal į dirbtuves.',
        clueSummary: 'Audra privertė roges skubiai grįžti, nutraukdama kelionę į šiaurinį slėnį.',
      },
      {
        id: 7,
        enabledInMvp: false,
        zoneId: 'frozen_lake',
        zoneName: 'Užšalęs ežeras',
        x: 1410,
        y: 920,
        title: 'Žibinto alyvos dėmė',
        illustrationType: 'frozen_lake',
        storyText:
          'Šukėje atsispindi vienišas žibintas ant kranto – kažkas visą Kūčių naktį iki ryto laukė šviesos danguje.',
        clueSummary: 'Kažkas visą Kūčių naktį su žibintu laukė nesugrįžusių rogių.',
      },
      {
        id: 8,
        enabledInMvp: false,
        zoneId: 'pine_forest',
        zoneName: 'Užburtas eglių miškas',
        x: 590,
        y: 595,
        title: 'Pamestas vilnonis šalikas',
        illustrationType: 'pine_carving',
        storyText:
          'Tarp šakų įstrigusi žalsvo audinio skiautė byloja, kad Grinčas mišku keliavo ne vogdamas, o lankydamas senas vaikystės vietas.',
        clueSummary: 'Grinčas išsaugojo vaikystės maršrutą per eglių mišką.',
      },
      {
        id: 9,
        enabledInMvp: false,
        zoneId: 'pine_forest',
        zoneName: 'Užburtas eglių miškas',
        x: 240,
        y: 540,
        title: 'Elfų pašto antspaudas',
        illustrationType: 'pine_carving',
        storyText:
          'Samanose rastas senas pašto antspaudas paaiškina, kodėl kiti laiškai nepasiekė Senelio – kelias per šiaurės mišką buvo užpustytas dešimtmečiams.',
        clueSummary: 'Užpustytas pašto kelias sulaikė vėlesnius laiškus iš šiaurės.',
      },
      {
        id: 10,
        enabledInMvp: false,
        zoneId: 'ice_bridge',
        zoneName: 'Griūvantis ledo tiltas',
        x: 1210,
        y: 525,
        title: 'Įtrūkęs tilto turėklas',
        illustrationType: 'frozen_lake',
        storyText:
          'Virš tarpeklio Grinčas tyčia paliko saugų takelį per tiltą – jis norėjo, kad keliautojas pasiektų olą ir išklausytų visą tiesą.',
        clueSummary: 'Tilte paliktas kelias rodo, kad Grinčas laukia dialogo.',
      },
      {
        id: 11,
        enabledInMvp: false,
        zoneId: 'grinch_cave',
        zoneName: 'Grinčo ola',
        x: 1650,
        y: 195,
        title: 'Nupieštas žvaigždėlapis',
        illustrationType: 'cave_musicbox',
        storyText:
          'Ant olos sienos anglimi nupiešta Kelrodė žvaigždė – visos 12 jos dalių sužymėtos taip, kad tik atkaklus elfas surastų jas iki vidurnakčio.',
        clueSummary: 'Olos sienoje nupieštas visas 12 šukių žemėlapis.',
      },
      {
        id: 12,
        enabledInMvp: false,
        zoneId: 'grinch_cave',
        zoneName: 'Grinčo ola',
        x: 1840,
        y: 560,
        title: 'Paskutinis atleidimo raštelis',
        illustrationType: 'cave_musicbox',
        storyText:
          'Paskutinė šukė apšviečia trumpą raštelį: „Jei grąžinsi žvaigždę į dangų, uždek ją ir tiems, kuriuos kadaise pamiršai.“',
        clueSummary: 'Tikroji Grinčo žinia: žvaigždė turi šviesti ir kadaise pamirštiems.',
      },
    ],
  };

  StolenStar.CONFIG = CONFIG;
})(window);
