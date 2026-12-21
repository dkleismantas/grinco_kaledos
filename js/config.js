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
    TOTAL_TIME_SECONDS: 900, // 15 minučių (15:00 – suderinta su ~8–15 min. ekspedicijos tempu)
    TIMER_URGENT_SECONDS: 180, // Paskutinės 3 minutės pažymimos kaip skubios
    START_NIGHT_HOUR: 20, // Gruodžio 23 d. 20:00
    END_NIGHT_HOUR: 24, // Kūčių vidurnaktis (00:00)
    MAX_LIVES: 3, // 3 snaigės
    INVULNERABILITY_SECONDS: 1.2, // Apsauga po 1 snaigės praradimo
    TOTAL_SHARDS_COUNT: 12,
    TOTAL_PLANNED_SABOTAGES: 21,

    // Veikėjo parametrai (effectiveSpeed = baseSpeed * speedMultiplier)
    PLAYER_BASE_SPEED: 175,
    PLAYER_RADIUS: 15,
    PLAYER_JUMP_DURATION: 0.50, // Šuolio trukmė (s) – patogiai peršoka pūgos kauburius
    PLAYER_JUMP_COOLDOWN: 0.16, // Trumpa pauzė po nusileidimo (s)
    PLAYER_JUMP_SPEED_BOOST: 1.22, // Nedidelis šuolio pagreitėjimas judėjimo kryptimi
    SHARD_COLLECT_RADIUS: 30,
    CHECKPOINT_RADIUS: 42,

    // Pasaulio matmenys (2D top-down žemėlapis su kameros sekimu – praplėsta erdvė 3300×2200)
    WORLD_WIDTH: 3300,
    WORLD_HEIGHT: 2200,

    // Pradinė pozicija (Kalėdų Senelio dirbtuvių kiemas)
    PLAYER_START: {
      x: 420,
      y: 1700,
    },

    // Typewriter greitis (ms vienam simboliui)
    TYPEWRITER_CHAR_MS: 22,

    // 1 trukdis – Klampios pusnys (speedMultiplier = SNOWDRIFT_SPEED_MULTIPLIER, kol veikėjas pusnyje)
    SNOWDRIFT_SPEED_MULTIPLIER: 0.5,
    SNOWDRIFTS: [
      { id: 'drift-yard-path', x: 1040, y: 1665, rx: 105, ry: 58, label: 'Kelias nuo dirbtuvių' },
      { id: 'drift-lake-road', x: 2020, y: 1675, rx: 108, ry: 56, label: 'Ežero kelias' },
      { id: 'drift-forest-trail', x: 520, y: 1215, rx: 92, ry: 56, label: 'Šiaurinis miško takas' },
      { id: 'drift-bridge-approach', x: 865, y: 828, rx: 92, ry: 52, label: 'Takas link ledo tilto' },
      { id: 'drift-cave-pass', x: 2690, y: 1215, rx: 94, ry: 52, label: 'Snieguota perėja link olos' },
    ],

    // 2 trukdis – Varvekliai (pavojingos zonos prie skardžių, tarpeklio ir olos angų / skliautų)
    ICICLE_SETTINGS: {
      warningDuration: 1.0, // Įspėjamojo šešėlio / taikinio trukmė (s)
      fallDuration: 0.22, // Varveklio kritimo trukmė (s)
      shatterDuration: 0.55, // Ledo šukių išsisklaidymo trukmė (s)
      hitRadius: 24, // Smūgio spindulys ant žemės
      spawnIntervalMin: 0.85,
      spawnIntervalMax: 1.45,
      activeMargin: 240, // Kiek px nuo zonos pradėti generuoti varveklius
    },
    ICICLE_ZONES: [
      {
        id: 'icicles-bridge',
        label: 'Griūvančio ledo tilto tarpeklis',
        x: 1470,
        y: 718,
        w: 675,
        h: 124,
      },
      {
        id: 'icicles-cave-arch',
        label: 'Vakarinė Grinčo olos anga',
        x: 2210,
        y: 695,
        w: 115,
        h: 175,
      },
      {
        id: 'icicles-cave-south-pass',
        label: 'Pietinė olos anga tarp uolų',
        x: 2615,
        y: 905,
        w: 150,
        h: 180,
      },
      {
        id: 'icicles-cave-vault',
        label: 'Grinčo olos uoliniai skliautai',
        x: 2500,
        y: 270,
        w: 540,
        h: 430,
      },
      {
        id: 'icicles-lake-cliff',
        label: 'Šiaurės rytų ežero uolų skardis',
        x: 2890,
        y: 1320,
        w: 340,
        h: 215,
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
      safeCheckpointRadius: 95, // Apsauginė zona aplink kontrolinius taškus
    },

    // 4 trukdis – Apversti ženklai (palietus 5 s susikeičia visos judėjimo kryptys)
    INVERTED_SIGN_SETTINGS: {
      triggerRadius: 28,
      invertDuration: 5.0, // Krypčių apvertimo trukmė (s)
      signCooldown: 7.5, // Konkretaus ženklo atsistatymo laikas (s)
      postEffectGrace: 1.5, // Apsauginis tarpas po efekto pabaigos (s)
    },
    INVERTED_SIGNS: [
      { id: 'sign-workshop-crossroads', x: 665, y: 1660, label: 'Kelias nuo dirbtuvių' },
      { id: 'sign-lakeshore-road', x: 1270, y: 1650, label: 'Kelias prieš ežero pakrantę' },
      { id: 'sign-forest-bend', x: 665, y: 920, label: 'Eglių miško kelio posūkis' },
      { id: 'sign-bridge-entry', x: 1340, y: 780, label: 'Kelias prieš ledo tiltą' },
    ],

    // 5 trukdis – Užrakinti vartai ir 3 rakto dalys (Grinčo olos įėjimai atsidaro surinkus 3/3)
    LOCKED_GATE_SETTINGS: {
      collectRadius: 30,
      gatePromptMargin: 30,
      promptCooldown: 2.5,
    },
    LOCKED_GATES: [
      {
        id: 'gate-cave-west',
        label: 'Vakariniai olos vartai',
        orientation: 'vertical',
        shape: 'rect',
        x: 2224,
        y: 692,
        w: 28,
        h: 182,
      },
      {
        id: 'gate-cave-south',
        label: 'Pietiniai olos vartai',
        orientation: 'horizontal',
        shape: 'rect',
        x: 2610,
        y: 1045,
        w: 160,
        h: 28,
      },
    ],
    KEY_PIECES: [
      {
        id: 'key-1',
        x: 330,
        y: 1175,
        label: 'Dirbtuvių ir miško pakraštys',
      },
      {
        id: 'key-2',
        x: 2955,
        y: 1875,
        label: 'Tolimoji užšalusio ežero pakrantė',
      },
      {
        id: 'key-3',
        x: 2925,
        y: 1385,
        label: 'Uolėtos olos prieigos (prie varveklių)',
      },
    ],

    // 6 trukdis – Žali pėdsakai ant ledo (tik Užšalusio ežero zonoje, be ledo tilto)
    THIN_ICE_SETTINGS: {
      bounds: { x: 1550, y: 1285, w: 1540, h: 730 }, // Trapaus ledo plotas ežere (paliekant saugią pakrantę ties cp-lake)
      safeHalfWidth: 42, // Saugaus pėdsakų koridoriaus pusplotis (px)
      crackDelay: 0.28, // Trumpas įtrūkimo laikas prieš lūžį (s)
      holeDuration: 5.5, // Po kiek sekundžių įlūžęs ledas vėl užšąla (s)
      holeRadius: 34,
      safeReturnPos: { x: 1495, y: 1660 }, // Saugus krantas / pėdsakų pradžia prie ežero
    },
    THIN_ICE_TRACKS: [
      // Vienas tolygus, su savimi nesipersidengiantis pėdsakų takas per visą ežerą:
      // pakrantė (cp-lake) -> Šukė #2 -> II rakto dalis -> III rakto dalis -> pietinė olos perėja
      [
        [1495, 1660],
        [1790, 1675],
        [2080, 1665],
        [2285, 1635],
        [2540, 1685],
        [2810, 1785],
        [2955, 1875],
        [3030, 1640],
        [2925, 1385],
        [2710, 1320],
        [2690, 1265],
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
        x: 580,
        y: 1840,
        locationLabel: 'Dirbtuvių kiemo pietinis pakraštys',
        noteTitle: 'Suodinas raštelis #1',
        noteText:
          '„Prieš 50 metų jis nusileido nuo Ledinio kalno ne vogti — o ieškoti vienos dovanos, kurios jam niekas neįteikė.“',
      },
      {
        id: 'fake-shard-2',
        x: 1190,
        y: 540,
        locationLabel: 'Eglių miško rytinė laukymė',
        noteTitle: 'Suodinas raštelis #2',
        noteText:
          '„Kalėdų Senelio sąraše prieš 50 metų vienas vardas liko sulietas sniegu. Nuo tos nakties kalne užgeso paskutinė šviesa.“',
      },
      {
        id: 'fake-shard-3',
        x: 2285,
        y: 1635,
        locationLabel: 'Užšalusio ežero žalių pėdsakų pakraštys',
        noteTitle: 'Suodinas raštelis #3',
        noteText:
          '„Virš šio ežero prieš 50 metų praskriejo rogės, o į sniegą nukrito žalias ryšulėlis su apledėjusiu kaspinu.“',
      },
      {
        id: 'fake-shard-4',
        x: 2415,
        y: 625,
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
        x: 750,
        y: 1595,
        w: 34,
        h: 130,
      },
      {
        id: 'mound-forest-trail',
        label: 'Šiaurinis miško takas',
        orientation: 'horizontal',
        shape: 'rect',
        jumpable: true,
        x: 425,
        y: 1345,
        w: 140,
        h: 32,
      },
      {
        id: 'mound-bridge-entry',
        label: 'Prieiga prie tilto',
        orientation: 'vertical',
        shape: 'rect',
        jumpable: true,
        x: 955,
        y: 710,
        w: 34,
        h: 136,
      },
      {
        id: 'mound-cave-pass',
        label: 'Pietinė olos perėja',
        orientation: 'horizontal',
        shape: 'rect',
        jumpable: true,
        x: 2612,
        y: 1122,
        w: 156,
        h: 36,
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
        x: 625, // Centruota tiesiai virš šiaurinio miško kelio (praplėtus 1.5× -> 938, 1523)
        y: 1015,
        r: 56,
        driftX: 155, // Pilnai perskrenda visą kelią iš vienos pusės į kitą ir atlaisvina kraštuose
        driftY: 20,
        speed: 0.60,
        phase: 0,
      },
      {
        id: 'fog-forest-north',
        label: 'Šiaurinis miško perėjimas',
        x: 815,
        y: 530,
        r: 54,
        driftX: 150, // Pilnai perskrenda šiaurinį miško perėjimą (saugiai nepasiekiant fake-shard-2)
        driftY: 22,
        speed: 0.56,
        phase: 2.1,
      },
      {
        id: 'fog-cave-approach',
        label: 'Šiaurinė ežero prieiga prie olos',
        x: 2690, // Centruota tiesiai prieš pietinį olos įėjimą (praplėtus 1.5× -> 4035, 1838)
        y: 1225,
        r: 50,
        driftX: 175, // Pilnai perskrenda visą 240 px pietinį olos įėjimą (3915..4155)
        driftY: 16,
        speed: 0.58,
        phase: 4.2,
      },
    ],

    // 10 trukdis – Šviesos bijantys šikšnosparniai (oloje skraidantys šikšnosparniai ir žibintas prie įėjimo)
    CAVE_BATS_SETTINGS: {
      lanternDuration: 9.0, // Kiek sekundžių dega paimtas žibintas
      lanternRespawnDelay: 0, // Užgesus nešamam žibintui, žibintas prie įėjimo iškart vėl užsidega
      lanternCollectRadius: 30,
      lightRadius: 145, // Šviesos rato spindulys, kurio bijo šikšnosparniai
      batRadius: 14,
      batPatrolSpeed: 1.55,
      batChaseSpeed: 108,
      batFleeSpeed: 220,
      batAggroRadius: 160,
      batMaxLeash: 175,
    },
    CAVE_LANTERN: {
      x: 2455,
      y: 825,
      label: 'Olos žibintas',
    },
    CAVE_BATS: [
      { id: 'bat-1', x: 2715, y: 635, patrolRx: 68, patrolRy: 48, phase: 0.0 },
      { id: 'bat-2', x: 2680, y: 390, patrolRx: 72, patrolRy: 44, phase: 1.7 },
      { id: 'bat-3', x: 2890, y: 510, patrolRx: 70, patrolRy: 54, phase: 3.2 },
      { id: 'bat-4', x: 3040, y: 435, patrolRx: 52, patrolRy: 64, phase: 4.8 },
    ],

    // 11 trukdis – Ledo kerai (užkerėtos eglių miško eglės sustingsta į ledą ir paleidžia ledo adatas)
    FROST_PINES_SETTINGS: {
      forestBounds: { x: 0, y: 0, w: 1400, h: 1240 }, // Užburto eglių miško ribos
      triggerExtraRadius: 105, // Kiek px nuo eglės krašto ji suaktyvėja
      chargeDuration: 0.65, // Kiek sekundžių eglė stingsta į ledą prieš šūvį
      frozenVisualDuration: 1.5, // Kiek sekundžių po šūvio eglė dar išlieka apledėjusi
      cooldownDuration: 5.2, // Atvėsimo laikas vienai eglei (s)
      needleCount: 3, // Kiek ledo adatų paleidžia viena eglė (vėduokle)
      needleSpreadRad: 0.34, // Kampas tarp gretimų adatų (~19.5°)
      needleSpeed: 245, // Ledo adatos skriejimo greitis (px/s)
      needleMaxRange: 320, // Maksimalus adatos nuotolis (px)
      needleRadius: 7,
    },

    // 12 trukdis – Sargas su mįsle (sniego senis užtveria perėjimą į ledo tiltą ir užduoda kalėdinę mįslę)
    RIDDLE_GUARDIAN: {
      x: 1412,
      y: 780,
      asideX: 1362,
      asideY: 698,
      triggerRadius: 58,
      rearmDistance: 760, // Nutolus pakankamai toli (pvz., perėjus tiltą ar palikus mišką), sniego senis vėl užtveria kelią
      wrongCooldown: 2.2, // Apsauginis tarpas po grąžinimo į pradžią (s)
      flashDuration: 0.75,
      barrier: {
        id: 'riddle-snowman-barrier',
        shape: 'rect',
        x: 1398,
        y: 706,
        w: 32,
        h: 148,
      },
      questions: [
        {
          id: 'q1',
          question: 'Kiek tradicinių patiekalų įprastai patiekiama ant lietuviško Kūčių stalo?',
          options: ['7 patiekalai', '9 patiekalai', '12 patiekalų', '15 patiekalų'],
          correctIndex: 2,
        },
        {
          id: 'q2',
          question: 'Kurią dieną švenčiame Kūčias – vakarą prieš Šv. Kalėdas?',
          options: ['Gruodžio 23 d.', 'Gruodžio 24 d.', 'Gruodžio 25 d.', 'Gruodžio 31 d.'],
          correctIndex: 1,
        },
        {
          id: 'q3',
          question: 'Kuris Kalėdų Senelio elnias garsėja ryškia raudona nosimi, šviečiančia pūgoje?',
          options: ['Rudolfas', 'Kometas', 'Vėjas', 'Žaibas'],
          correctIndex: 0,
        },
        {
          id: 'q4',
          question: 'Koks saldus Kūčių gėrimas tradiciškai verdamas iš aguonų, vandens ir medaus?',
          options: ['Spanguolių kisielius', 'Aguonpienis', 'Kmynų arbata', 'Imbierinis limonadas'],
          correctIndex: 1,
        },
        {
          id: 'q5',
          question: 'Kas tradiciškai dedama po balta Kūčių staltiese, simbolizuojant jaukumą ir gausą?',
          options: ['Eglės kankorėžiai', 'Auksinės monetos', 'Kvepiantis šienas', 'Sniego gniūžtė'],
          correctIndex: 2,
        },
        {
          id: 'q6',
          question: 'Kokie mažyčiai traškūs kepiniai su aguonomis neatsiejami nuo Kūčių vakarienės?',
          options: ['Kūčiukai', 'Meduoliai', 'Spurgos', 'Vafliai'],
          correctIndex: 0,
        },
        {
          id: 'q7',
          question: 'Kokiu simboliu tradiciškai puošiama Kalėdų eglutės viršūnė?',
          options: ['Žvaigžde', 'Moliūgu', 'Inkaru', 'Saulėgrąža'],
          correctIndex: 0,
        },
        {
          id: 'q8',
          question: 'Kuris žiemos mėnuo užbaigia metus ir atneša Šv. Kalėdas?',
          options: ['Lapkritis', 'Gruodis', 'Sausis', 'Vasaris'],
          correctIndex: 1,
        },
        {
          id: 'q9',
          question: 'Kuo Kalėdų Senelis keliauja per žiemos naktį dalindamas dovanas?',
          options: ['Burlaiviu', 'Traukiniu', 'Elnių traukiamomis rogėmis', 'Karštu oro balionu'],
          correctIndex: 2,
        },
        {
          id: 'q10',
          question: 'Kokie cinamonu ir imbieru kvepiantys sausainiai dažniausiai kepami per Kalėdas?',
          options: ['Meduoliai', 'Blynai', 'Sūreliai', 'Koldūnai'],
          correctIndex: 0,
        },
        {
          id: 'q11',
          question: 'Ką vaikai dažnai pakabina prie židinio, tikėdamiesi rasti smulkių Kalėdų dovanėlių?',
          options: ['Skėtį', 'Kalėdinę kojinę', 'Kepurę', 'Šaliką'],
          correctIndex: 1,
        },
        {
          id: 'q12',
          question: 'Kuri visame pasaulyje žinoma giesmė skamba ramų Kūčių ir Kalėdų vakarą?',
          options: ['„Tyli naktis“', '„Du gaideliai“', '„Ant kalno mūrai“', '„Jurgeli meistreli“'],
          correctIndex: 0,
        },
      ],
    },

    // Taškų sistema (kaupiami už šukes, raktus, mįslę, užburtas eglutes, žiburius ir dovanėles žemėlapyje)
    SCORE_REWARDS: {
      shard: 50,
      keyPiece: 30,
      riddle: 40,
      enchantedTrees: 45,
      heavyGift: 50,
      checkpoint: 20,
      giftPickup: 25,
    },
    GIFT_PICKUPS: [
      { id: 'gift-1', x: 560, y: 1620, value: 25, color: '#e05353', ribbon: '#ffd966' },
      { id: 'gift-2', x: 1185, y: 1715, value: 25, color: '#4db886', ribbon: '#ffe27a' },
      { id: 'gift-3', x: 1410, y: 1565, value: 25, color: '#5b9ee6', ribbon: '#ffd966' },
      { id: 'gift-4', x: 465, y: 1110, value: 25, color: '#d96b96', ribbon: '#ffe27a' },
      { id: 'gift-5', x: 910, y: 690, value: 25, color: '#e05353', ribbon: '#9fe4ff' },
      { id: 'gift-6', x: 2690, y: 1320, value: 25, color: '#4db886', ribbon: '#ffd966' },
    ],

    // 13 trukdis – Pikti pingvinai (kiekvienas turi savo prižiūrimos zonos spindulį ir prašo atskiros 50 tšk. dovanos)
    ANGRY_PENGUINS_SETTINGS: {
      giftCost: 50, // Kiek taškų kainuoja nuraminti vieną pingviną dovana
      interactRadius: 195, // Atstumas, kuriame pasirodo mygtukas / leidžiama atiduoti dovaną su E
      defaultGuardRadius: 485, // Pingvino prižiūrimos zonos spindulys (išėjus už jo – nebesiveja)
      penguinRadius: 15,
      patrolSpeed: 1.15,
      chaseSpeed: 88, // Lėtesnis už veikėją (175 px/s), kad būtų galima pabėgti nedavus dovanos
    },
    ANGRY_PENGUINS: [
      { id: 'penguin-lake-west', zoneId: 'frozen_lake', x: 1920, y: 1680, patrolRx: 34, patrolRy: 22, guardRadius: 485, phase: 0.0 },
      { id: 'penguin-lake-east', zoneId: 'frozen_lake', x: 2560, y: 1580, patrolRx: 34, patrolRy: 22, guardRadius: 485, phase: 2.3 },
      { id: 'penguin-bridge', zoneId: 'ice_bridge', x: 1890, y: 780, patrolRx: 44, patrolRy: 16, guardRadius: 340, phase: 0.9 },
    ],

    // 14 trukdis – Grinčo juokas (prie olos ir oloje iš dangaus krenta didelės „CHA“ raidės-kliūtys)
    GRINCH_LAUGH_SETTINGS: {
      activeBounds: { x: 1850, y: 80, w: 1390, h: 1180 }, // Olos prieigos (tilto galas, pietinė perėja) ir visa Grinčo ola
      initialWaveDelay: 1.5, // Pirmoji juoko banga įžengus į olos prieigas (s)
      waveIntervalMin: 5.4,
      waveIntervalMax: 7.4,
      staggerDelay: 0.36, // Tarpas tarp 3 „CHA“ raidžių vienoje bangoje (s)
      fallDuration: 0.88, // Raidės kritimo iš viršaus trukmė (s)
      stayDuration: 4.6, // Kiek sekundžių nukritusi „CHA“ raidė blokuoja kelią (s)
      fadeDuration: 0.7, // Išsisklaidymo trukmė pabaigoje (s)
      blockWidth: 74,
      blockHeight: 34,
      safeCheckpointRadius: 85,
    },

    // 15 trukdis – Užburtos eglutės (po 4 dekoruotas eglutes abiejose užtvaros pusėse; įsijungia ta pusė, iš kurios ateina žaidėjas)
    ENCHANTED_TREES: {
      clearingCenter: { x: 1065, y: 780 }, // Vakarinė (miško) pusė
      eastClearingCenter: { x: 1245, y: 780 }, // Rytinė (tilto / olos) pusė
      activateRadius: 195, // Priėjus prie proskynos eglutės pradeda mirksėti
      leaveResetRadius: 275, // Tolėliau pasitraukus ir grįžus, dabartinė seka parodoma iš naujo
      rearmDistance: 860, // Nutolus pakankamai toli (pvz., perėjus tiltą ar palikus mišką), užtvara vėl užsirakina
      trunkRadius: 18, // Fizinis kamieno spindulys
      touchRadius: 48, // Atstumas, kuriame paliečiama eglutė
      startLength: 2, // Pradinė seka (2 eglutės)
      totalRounds: 3, // 3 raundai: 2 -> 3 -> 4 eglutės
      blinkOnDuration: 0.62,
      blinkGapDuration: 0.28,
      roundPauseDuration: 0.9,
      failPauseDuration: 1.15,
      // 12 skirtingų 4 eglučių kombinacijų (kiekviena turi unikalią pradžią; 1 raundas = pirmi 2, 2 raundas = pirmi 3, 3 raundas = visi 4)
      combinations: [
        [0, 1, 2, 3],
        [3, 2, 1, 0],
        [0, 2, 1, 3],
        [1, 3, 0, 2],
        [2, 0, 3, 1],
        [1, 0, 3, 2],
        [2, 3, 0, 1],
        [3, 0, 2, 1],
        [0, 3, 1, 2],
        [1, 2, 0, 3],
        [2, 1, 3, 0],
        [3, 1, 2, 0],
      ],
      barrier: {
        id: 'enchanted-forest-barrier',
        shape: 'rect',
        x: 1151, // Centras praplėtus 1.5× -> X: 1743
        y: 0, // Nuo pat žemėlapio viršaus (neįmanoma apeiti iš viršaus)
        w: 22,
        h: 1240, // Iki Y: 1860 (praplėtus 1.5×) – apatinės miško ribos
      },
      trees: [
        {
          id: 'tree-red',
          x: 1095,
          y: 675,
          name: 'Raudona',
          color: '#ff5c6c',
          glow: 'rgba(255, 92, 108, 0.72)',
          noteFreq: 523.25, // C5
        },
        {
          id: 'tree-gold',
          x: 1185,
          y: 675,
          name: 'Auksinė',
          color: '#ffd659',
          glow: 'rgba(255, 214, 89, 0.72)',
          noteFreq: 659.25, // E5
        },
        {
          id: 'tree-blue',
          x: 1095,
          y: 885,
          name: 'Mėlyna',
          color: '#62d6ff',
          glow: 'rgba(98, 214, 255, 0.72)',
          noteFreq: 783.99, // G5
        },
        {
          id: 'tree-violet',
          x: 1185,
          y: 885,
          name: 'Violetinė',
          color: '#c98aff',
          glow: 'rgba(201, 138, 255, 0.72)',
          noteFreq: 1046.5, // C6
        },
      ],
    },

    // 16 trukdis – Sunkėjanti dovana (2 atskiros dovanos: link ežero ir link miško; kas 3.5 s jos sunkėja ir lėtina veikėją)
    HEAVY_GIFT: {
      pickupRadius: 34,
      deliveryRadius: 42,
      heavierInterval: 3.5, // Kas kiek sekundžių dovana pasunkėja 1 lygiu (s) – truputį ilgesnis nei tiesaus ėjimo laikas
      // Greičio daugikliai pagal svorio lygį (0 -> 1 -> 2 -> 3 -> 4; apatinė riba 38%)
      speedSteps: [0.95, 0.80, 0.66, 0.52, 0.38],
      dropCooldown: 0.6, // Trumpa apsauga nuo netyčinio momentinio pakėlimo po atstatymo
      routes: [
        {
          id: 'heavy-gift-lake',
          name: 'ežero pakrantės',
          pickup: { x: 560, y: 1692 }, // Tiesiai ant dirbtuvių kelio į rytus (praplėtus 1.5× -> 840, 2538)
          delivery: { x: 1410, y: 1810 }, // Snieguota ežero pakrantė rytuose (praplėtus 1.5× -> 2115, 2715)
          boxColor: '#b82538',
          boxFlashColor: '#d93b4b',
          boxStroke: '#70121f',
          lidColor: '#cc2c41',
          accentColor: '#ffd659',
        },
        {
          id: 'heavy-gift-forest',
          name: 'eglių miško',
          pickup: { x: 565, y: 1475 }, // Prie šiaurinio išėjimo iš dirbtuvių kiemo link miško (praplėtus 1.5× -> 848, 2213)
          delivery: { x: 755, y: 815 }, // Atvira eglių miško proskyna ties kelio posūkiu (praplėtus 1.5× -> 1133, 1223)
          boxColor: '#255da8',
          boxFlashColor: '#3b82d6',
          boxStroke: '#12315c',
          lidColor: '#2f6fc4',
          accentColor: '#7fd4f5',
        },
      ],
    },

    // 17 trukdis – Žaisliukų lavina (atskira šiaurės vakarų miško šlaito kišenė su #3 šuke; toli nuo 15 ir 16 trukdžių)
    ORNAMENT_AVALANCHE: {
      bounds: { x: 60, y: 40, w: 600, h: 660 }, // Praplėtus 1.5× -> X: 90..990, Y: 60..1050 (apima #3 šukę 765, 698)
      activationMargin: 280, // Bangos paleidžiamos tik kai veikėjas priartėja prie šlaito
      initialDelay: 0.75, // Pirmoji banga priartėjus (s)
      waveIntervalMin: 3.1, // Minimalus tarpas tarp bangų (s)
      waveIntervalMax: 4.1, // Maksimalus tarpas tarp bangų (s)
      telegraphDuration: 0.65, // Įspėjamųjų sniego gūsių trukmė viršutinėje šlaito briaunoje (s)
      waveCountMin: 2, // Minimalus žaisliukų skaičius bangoje
      waveCountMax: 3, // Maksimalus žaisliukų skaičius bangoje
      minLaneSpacing: 185, // Minimalus horizontalus tarpas tarp tos pačios bangos žaisliukų (visada lieka prasilenkimo tarpas)
      radiusMin: 23,
      radiusMax: 27,
      initialSpeedYMin: 120,
      initialSpeedYMax: 165,
      gravityY: 160,
      maxSpeedY: 265,
      bounceRestitution: 0.85,
      maxBounces: 7,
      maxAge: 9.5,
      safeSpawnPlayerDist: 165, // Neatsiranda tiesiai ant žaidėjo
    },

    // 18 trukdis – Grinčo šuo (seka veikėjo pėdsakais; stovint vietoje artėja, pagriebia batą ir nubėga)
    GRINCH_DOG: {
      trailStepDist: 26, // Kas kiek px įrašomas veikėjo pėdsako taškas
      maxTrailPoints: 64,
      movingFollowDist: 270, // Atstumas, kurio laikosi šuo, kol veikėjas juda
      followSpeedMoving: 138, // Šuns greitis sekant judantį veikėją (px/s)
      followSpeedStillMin: 120, // Pradinis artėjimo greitis veikėjui sustojus (px/s)
      followSpeedStillMax: 225, // Didžiausias artėjimo greitis ilgiau stovint (px/s)
      maxStillPressureTime: 3.5, // Per kiek sekundžių stovint spaudimas pasiekia 100 %
      stillThresholdSpeed: 12, // Mažesnis greitis laikomas stovėjimu vietoje
      grabRadius: 32, // Atstumas, kuriame šuo pagriebia batą
      bootlessMult: 0.68, // Lėtesnio ėjimo daugiklis be bato (derinamas multiplikatoriumi su dovanomis ir pusnimis)
      fleeSpeed: 245, // Greitis, kuriuo šuo nubėga su batu (px/s)
      fleeMinDist: 330, // Minimalus nuotolis, kur nubėga šuo su batu
      fleeMaxDist: 470, // Maksimalus nuotolis, kur nubėga šuo su batu
      recoverRadius: 44, // Atstumas, kuriame susigrąžinamas batas
      postRecoverCooldown: 11.0, // Atokvėpis susigrąžinus batą (s)
      postModalGrace: 1.6, // Atokvėpis uždarius bet kokį modalą ar išėjus iš eglučių zonos (s)
      initialGrace: 3.5, // Pradinė ramybė ekspedicijos starte (s)
      worldMargin: 125, // Saugus atstumas nuo žemėlapio ribų (fallback)
    },

    // 19 trukdis – Užburtas laikrodis (2× greitesnis laikas, kol veikėjas suranda laikrodį ir sudeda 3×3 1976 m. nuotraukos dėlionę)
    ENCHANTED_CLOCK: {
      pos: { x: 970, y: 320 }, // Giliau šiauriniame eglių miške, atviroje proskynoje (scaled: ~1455, 480)
      interactRadius: 96, // Sąveikos spindulys laikrodžio modalui atidaryti (px)
      timeMultiplier: 2, // 2× laiko pagreitėjimas, kol laikrodis nepataisytas
      imagePath: 'assets/images/santa_grinch_50y.jpeg', // 1976 m. nuotrauka laikrodžio viduje
      photoYear: '1976 m. gruodis • Prieš 50 metų',
      photoCaption:
        'Senovinėje nuotraukoje laikrodžio viduje — jaunystės draugai Kalėdų Senelis ir Grinčas prieš pat lemtingąją žiemos naktį, kai jų keliai išsiskyrė. Laikrodžio rodyklės vėl sukasi ramiai (1×)!',
      startWarning: 'Grinčas užbūrė laikrodį – laikas bėga 2× greičiau! Surask ir pataisyk laikrodį.',
    },

    // 20 trukdis – Pavogta šukė (radus Šukę #10 ją pagriebia paslaptingas šešėlis; pasivijus paaiškėja, kad tai elfas)
    STOLEN_SHARD: {
      targetShardId: 10, // Pririšta prie Šukės #10 ant Griūvančio ledo tilto (su saugiu fallback jei nerandama)
      shadowSpeed: 138, // Šiek tiek lėtesnis nei bazinis veikėjo greitis (175 px/s), kad būtų realu pasivyti
      catchRadius: 42, // Atstumas, kuriame veikėjas pagauna bėgantį šešėlį
      escapeGrace: 0.75, // Trumpas pradžios langas, kad šešėlis spėtų atšokti nuo veikėjo
      cornerPause: 0.3, // Trumpas stabtelėjimas ties posūkio tašku (tarsi atsisukant per petį)
      worldMargin: 125,
      // Saugūs tilto maršruto taškai (neišbėga į bedugnę, už užrakintų vartų ar sniego senio užtvaros)
      bridgeBounds: { x: 1475, y: 738, w: 700, h: 86 },
      bridgeWaypoints: [
        { x: 2100, y: 750 },
        { x: 2160, y: 808 },
        { x: 1940, y: 816 },
        { x: 1640, y: 746 },
        { x: 1485, y: 804 },
        { x: 1700, y: 815 },
        { x: 2020, y: 748 },
      ],
      elfWhisper: '„Kalėdų Senelis liepė jos neatiduoti.“',
      chaseToast: 'Paslaptingas šešėlis pagriebė Šukę #10 ir paspruko! Pasek jo pėdsakus ir pasivyk!',
    },

    // Griūvančio ledo tilto mechanika (nejudant ant tilto: 1 s įskilimas -> dar 1 s lūžis -> -1 snaigė)
    ICE_BRIDGE_COLLAPSE: {
      crackDelay: 1.0, // Po kiek sekundžių nejudant ledas įskyla (s)
      collapseDelay: 1.0, // Po kiek dar sekundžių (iš viso 2 s) ledas įlūžta (s)
      moveResetDist: 0.65, // Minimalus judėjimo pokytis kadre, iškart nunulinantis laikmatį (px)
      safeGraceAfterFall: 2.2, // Saugumo langas grąžinus į tilto pradžią (s)
      holeDuration: 3.5, // Kiek sekundžių matoma įlūžusi properša ant tilto (s)
      westInset: 58, // Saugus tarpas nuo Sniego senio užtvaros tilto vakarinėje pradžioje (px, unscaled)
      eastInset: 18, // Saugus tarpas nuo tilto rytinio krašto (px, unscaled)
      westReturnPos: { x: 1330, y: 780 }, // Saugi tilto pradžia vakarų pusėje (prieš tiltą)
      eastReturnPos: { x: 2208, y: 780 }, // Saugi tilto pradžia rytų pusėje (jei įžengta iš olos pusės)
    },

    // 5 šiaurės zonos pagal GAME_SPEC.md (praplėsta erdvė 3300×2200)
    ZONES: [
      {
        id: 'workshop',
        name: 'Kalėdų Senelio dirbtuvių apylinkės',
        shortName: 'Dirbtuvių apylinkės',
        bounds: { x: 0, y: 1240, w: 1280, h: 960 },
        labelPos: { x: 140, y: 1280, align: 'left' },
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
        bounds: { x: 1280, y: 1140, w: 2020, h: 1060 },
        labelPos: { x: 1490, y: 1290, align: 'left' },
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
        bounds: { x: 0, y: 0, w: 1400, h: 1240 },
        labelPos: { x: 48, y: 54, align: 'left' },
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
        bounds: { x: 1400, y: 460, w: 780, h: 680 },
        labelPos: { x: 1790, y: 675, align: 'center' },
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
        bounds: { x: 2180, y: 0, w: 1120, h: 1140 },
        labelPos: { x: 2320, y: 185, align: 'left' },
        palette: {
          ground: '#171d26',
          snowTint: '#25313e',
          accent: '#68c28e',
        },
      },
    ],

    // Dekoratyvios reljefo detalės (neblokuoja judėjimo: ežero ledas, tiltas, takai)
    TERRAIN_FEATURES: [
      // Sniego takas nuo dirbtuvių iki ežero pakrantės ir į mišką
      { type: 'path', points: [[420, 1700], [830, 1675], [1335, 1655], [1495, 1660]] },
      { type: 'path', points: [[420, 1700], [495, 1300], [665, 920], [990, 770], [1405, 780]] },
      // Užšalusio ežero ledo paviršius
      { type: 'ice_sheet', x: 1450, y: 1260, w: 1680, h: 780, radius: 70 },
      // Tarpeklis po Griūvančiu ledo tiltu
      { type: 'chasm', x: 1400, y: 450, w: 780, h: 690 },
      // Pats ledo tiltas (pravažiuojamas koridorius virš tarpeklio)
      { type: 'bridge', x: 1385, y: 710, w: 815, h: 140 },
      // Grinčo olos grindys
      { type: 'cave_floor', x: 2255, y: 130, w: 945, h: 925, radius: 56 },
    ],

    // Kontroliniai taškai (žibintai)
    CHECKPOINTS: [
      {
        id: 'cp-workshop',
        name: 'Dirbtuvių kiemas',
        zoneId: 'workshop',
        x: 420,
        y: 1700,
        isInitial: true,
      },
      {
        id: 'cp-lake',
        name: 'Užšalusio ežero pakrantė',
        zoneId: 'frozen_lake',
        x: 1465,
        y: 1660,
        isInitial: false,
      },
      {
        id: 'cp-forest',
        name: 'Eglių miško proskyna',
        zoneId: 'pine_forest',
        x: 1065,
        y: 780,
        isInitial: false,
      },
      {
        id: 'cp-cave',
        name: 'Grinčo olos prieigos',
        zoneId: 'grinch_cave',
        x: 2375,
        y: 780,
        isInitial: false,
      },
    ],

    // Nepralaidžios kliūtys (rect ir circle formos sklandžiai kolizijai – praretintos erdvesniam pasauliui)
    OBSTACLES: [
      // Kalėdų Senelio dirbtuvės pastatas, tvora ir apylinkių medžiai
      { shape: 'rect', kind: 'workshop', x: 180, y: 1420, w: 340, h: 165, label: 'Dirbtuvės' },
      { shape: 'rect', kind: 'fence', x: 180, y: 1960, w: 320, h: 28 },
      { shape: 'circle', kind: 'pine', x: 830, y: 1390, r: 36 },
      { shape: 'circle', kind: 'pine', x: 965, y: 1455, r: 32 },
      { shape: 'circle', kind: 'pine', x: 905, y: 1920, r: 38 },
      { shape: 'circle', kind: 'pine', x: 1110, y: 1965, r: 34 },
      { shape: 'circle', kind: 'rock', x: 1165, y: 1380, r: 36 },

      // Užšalusio ežero atviros properšos (gilus vanduo) ir pakrantės uolos
      { shape: 'circle', kind: 'water_hole', x: 1840, y: 1460, r: 66 },
      { shape: 'circle', kind: 'water_hole', x: 2290, y: 1830, r: 76 },
      { shape: 'circle', kind: 'water_hole', x: 2790, y: 1445, r: 62 },
      { shape: 'rect', kind: 'rock_wall', x: 2990, y: 1140, w: 280, h: 155 },
      { shape: 'circle', kind: 'rock', x: 1690, y: 2010, r: 44 },
      { shape: 'circle', kind: 'rock', x: 2580, y: 2030, r: 46 },

      // Užburtas eglių miškas – erdviau išdėstytos eglės ir akmenys
      { shape: 'circle', kind: 'pine', x: 205, y: 1035, r: 44 },
      { shape: 'circle', kind: 'pine', x: 355, y: 945, r: 40 },
      { shape: 'circle', kind: 'pine', x: 245, y: 705, r: 46 },
      { shape: 'circle', kind: 'pine', x: 475, y: 650, r: 42 },
      { shape: 'circle', kind: 'pine', x: 220, y: 395, r: 48 },
      { shape: 'circle', kind: 'pine', x: 440, y: 280, r: 44 },
      { shape: 'circle', kind: 'pine', x: 700, y: 335, r: 46 },
      { shape: 'circle', kind: 'pine', x: 845, y: 500, r: 42 },
      { shape: 'circle', kind: 'pine', x: 720, y: 1095, r: 38 },
      { shape: 'circle', kind: 'pine', x: 1020, y: 1035, r: 44 },
      { shape: 'circle', kind: 'pine', x: 1120, y: 385, r: 46 },
      { shape: 'circle', kind: 'pine', x: 1265, y: 245, r: 42 },
      { shape: 'circle', kind: 'rock', x: 585, y: 830, r: 34 },
      { shape: 'circle', kind: 'rock', x: 930, y: 230, r: 38 },

      // Griūvančio ledo tilto tarpeklio ribos (neleidžia nukristi į bedugnę šalia tilto)
      { shape: 'rect', kind: 'chasm_wall', x: 1400, y: 0, w: 780, h: 706 },
      { shape: 'rect', kind: 'chasm_wall', x: 1400, y: 854, w: 780, h: 286 },

      // Grinčo olos uolienos ir vidinės kolonos
      { shape: 'rect', kind: 'cave_wall', x: 2180, y: 0, w: 1120, h: 132 },
      { shape: 'rect', kind: 'cave_wall', x: 3175, y: 132, w: 125, h: 1008 },
      { shape: 'rect', kind: 'cave_wall', x: 2180, y: 132, w: 96, h: 560 },
      { shape: 'rect', kind: 'cave_wall', x: 2180, y: 874, w: 430, h: 266 },
      { shape: 'rect', kind: 'cave_wall', x: 2770, y: 985, w: 405, h: 155 },
      { shape: 'circle', kind: 'cave_pillar', x: 2565, y: 455, r: 46 },
      { shape: 'circle', kind: 'cave_pillar', x: 2915, y: 675, r: 44 },
      { shape: 'circle', kind: 'cave_pillar', x: 2825, y: 310, r: 38 },
    ],

    // Pilna 12 šukių istorijos duomenų bazė (4 aktyvuotos žemėlapyje MVP testavimui)
    SHARDS: [
      {
        id: 1,
        enabledInMvp: true,
        zoneId: 'workshop',
        zoneName: 'Kalėdų Senelio dirbtuvių apylinkės',
        x: 825,
        y: 1690,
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
        x: 2540,
        y: 1685,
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
        x: 510,
        y: 465,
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
        x: 2960,
        y: 420,
        title: 'Sustojusi muzikinė dėžutė',
        illustrationType: 'cave_musicbox',
        storyText:
          'Grinčo olos gilumoje šukė gulėjo šalia surūdijusios, bet kruopščiai saugomos muzikinės dėžutės. Ant jos dangtelio išgraviruotas elfų dirbtuvių ženklas – Grinčas nesunaikino žvaigždės iš piktumo; jis norėjo, kad Senelis pats ateitų ir prisimintų.',
        clueSummary: 'Grinčas saugo seną dirbtuvių muzikinę dėžutę – jis nori, kad Senelis prisimintų pamirštą pažadą.',
      },
      {
        id: 5,
        enabledInMvp: true,
        zoneId: 'workshop',
        zoneName: 'Kalėdų Senelio dirbtuvių apylinkės',
        x: 1080,
        y: 1580,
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
        x: 1680,
        y: 1790,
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
        x: 2120,
        y: 1385,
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
        x: 885,
        y: 895,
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
        x: 350,
        y: 810,
        title: 'Elfų pašto antspaudas',
        illustrationType: 'pine_carving',
        storyText:
          'Samanose rastas senas pašto antspaudas paaiškina, kodėl kiti laiškai nepasiekė Senelio – kelias per šiaurės mišką buvo užpustytas dešimtmečiams.',
        clueSummary: 'Užpustytas pašto kelias sulaikė vėlesnius laiškus iš šiaurės.',
      },
      {
        id: 10,
        enabledInMvp: true,
        zoneId: 'ice_bridge',
        zoneName: 'Griūvantis ledo tiltas',
        x: 1815,
        y: 780,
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
        x: 2475,
        y: 285,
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
        x: 2770,
        y: 840,
        title: 'Paskutinis atleidimo raštelis',
        illustrationType: 'cave_musicbox',
        storyText:
          'Paskutinė šukė apšviečia trumpą raštelį: „Jei grąžinsi žvaigždę į dangų, uždek ją ir tiems, kuriuos kadaise pamiršai.“',
        clueSummary: 'Tikroji Grinčo žinia: žvaigždė turi šviesti ir kadaise pamirštiems.',
      },
    ],
  };

  /**
   * Praplečia pasaulio koordinates ir atstumus tarp zonų (3300×2200 → 4950×3300),
   * išlaikant patogius veikėjo sąveikos spindulius, peršokamą pūgos kauburių storį
   * ir užburtų eglučių proskynos proporcijas.
   */
  function applyWorldScale(cfg, s) {
    const sc = (v) => Math.round(v * s);
    const scalePoint = (p) => {
      if (!p) return;
      p.x = sc(p.x);
      p.y = sc(p.y);
    };
    const scaleRect = (r) => {
      if (!r) return;
      r.x = sc(r.x);
      r.y = sc(r.y);
      r.w = sc(r.w);
      r.h = sc(r.h);
    };

    cfg.WORLD_SCALE = s;
    cfg.WORLD_WIDTH = sc(cfg.WORLD_WIDTH);
    cfg.WORLD_HEIGHT = sc(cfg.WORLD_HEIGHT);
    scalePoint(cfg.PLAYER_START);

    // 1. Klampios pusnys
    for (const d of cfg.SNOWDRIFTS || []) {
      scalePoint(d);
      d.rx = Math.round(d.rx * 1.25);
      d.ry = Math.round(d.ry * 1.25);
    }

    // 2. Varveklių zonos
    for (const z of cfg.ICICLE_ZONES || []) scaleRect(z);

    // 4. Apversti ženklai
    for (const sign of cfg.INVERTED_SIGNS || []) scalePoint(sign);

    // 5. Užrakinti vartai (sandariai uždaro išplėstą olos angą, išlaikant tvarkingą storį)
    for (const g of cfg.LOCKED_GATES || []) {
      if (g.orientation === 'vertical') {
        const cx = sc(g.x + g.w / 2);
        const thick = 32;
        g.x = cx - thick / 2;
        g.w = thick;
        g.y = sc(g.y);
        g.h = sc(g.h);
      } else {
        const cy = sc(g.y + g.h / 2);
        const thick = 32;
        g.y = cy - thick / 2;
        g.h = thick;
        g.x = sc(g.x);
        g.w = sc(g.w);
      }
    }
    for (const kp of cfg.KEY_PIECES || []) scalePoint(kp);

    // 6. Žali pėdsakai ant ledo
    if (cfg.THIN_ICE_SETTINGS) {
      scaleRect(cfg.THIN_ICE_SETTINGS.bounds);
      scalePoint(cfg.THIN_ICE_SETTINGS.safeReturnPos);
      cfg.THIN_ICE_SETTINGS.safeHalfWidth = Math.round(cfg.THIN_ICE_SETTINGS.safeHalfWidth * 1.42);
    }
    for (const track of cfg.THIN_ICE_TRACKS || []) {
      for (const pt of track) {
        pt[0] = sc(pt[0]);
        pt[1] = sc(pt[1]);
      }
    }

    // 7. Sumaišytos šukės
    for (const fs of cfg.FAKE_SHARDS || []) scalePoint(fs);

    // 8. Pūgos sniego kauburiai (ilgis praplečiamas per visą kelią, storis paliekamas peršokamas ~38 px)
    for (const m of cfg.BLIZZARD_MOUNDS || []) {
      if (m.orientation === 'vertical') {
        const cx = sc(m.x + m.w / 2);
        const thick = 38;
        m.x = cx - thick / 2;
        m.w = thick;
        m.y = sc(m.y);
        m.h = sc(m.h);
      } else {
        const cy = sc(m.y + m.h / 2);
        const thick = 38;
        m.y = cy - thick / 2;
        m.h = thick;
        m.x = sc(m.x);
        m.w = sc(m.w);
      }
    }

    // 9. Žalias rūkas
    for (const fog of cfg.GREEN_FOG_CLOUDS || []) {
      scalePoint(fog);
      fog.r = Math.round(fog.r * 1.25);
      fog.driftX = sc(fog.driftX);
      fog.driftY = sc(fog.driftY);
    }

    // 10. Šikšnosparniai ir žibintas (prailginta degimo trukmė ilgesnei olai)
    if (cfg.CAVE_BATS_SETTINGS) {
      cfg.CAVE_BATS_SETTINGS.lanternDuration = 14;
      cfg.CAVE_BATS_SETTINGS.batAggroRadius = 200;
      cfg.CAVE_BATS_SETTINGS.batMaxLeash = 245;
      cfg.CAVE_BATS_SETTINGS.batChaseSpeed = 100;
    }
    scalePoint(cfg.CAVE_LANTERN);
    for (const bat of cfg.CAVE_BATS || []) {
      scalePoint(bat);
      bat.patrolRx = sc(bat.patrolRx);
      bat.patrolRy = sc(bat.patrolRy);
    }

    // 11. Ledo kerai
    if (cfg.FROST_PINES_SETTINGS) {
      scaleRect(cfg.FROST_PINES_SETTINGS.forestBounds);
      cfg.FROST_PINES_SETTINGS.triggerExtraRadius = 120;
      cfg.FROST_PINES_SETTINGS.needleMaxRange = 390;
    }

    // 12. Sargas su mįsle
    if (cfg.RIDDLE_GUARDIAN) {
      const rg = cfg.RIDDLE_GUARDIAN;
      rg.x = sc(rg.x);
      rg.y = sc(rg.y);
      rg.asideX = sc(rg.asideX);
      rg.asideY = sc(rg.asideY);
      rg.rearmDistance = sc(rg.rearmDistance || 760);
      rg.rearmEastX = sc(2200);
      rg.rearmSouthY = sc(1320);
      if (rg.barrier) {
        const cx = sc(rg.barrier.x + rg.barrier.w / 2);
        rg.barrier.w = 36;
        rg.barrier.x = cx - 18;
        rg.barrier.y = sc(rg.barrier.y);
        rg.barrier.h = sc(rg.barrier.h);
      }
    }

    // 13. Dovanėlės ir pikti pingvinai
    for (const g of cfg.GIFT_PICKUPS || []) scalePoint(g);
    if (cfg.ANGRY_PENGUINS_SETTINGS) {
      cfg.ANGRY_PENGUINS_SETTINGS.interactRadius = 195;
      cfg.ANGRY_PENGUINS_SETTINGS.defaultGuardRadius = 485;
      cfg.ANGRY_PENGUINS_SETTINGS.chaseSpeed = 88;
    }
    for (const pen of cfg.ANGRY_PENGUINS || []) {
      scalePoint(pen);
      pen.patrolRx = Math.round(pen.patrolRx * 1.15);
      pen.patrolRy = Math.round(pen.patrolRy * 1.15);
    }

    // 14. Grinčo juokas
    if (cfg.GRINCH_LAUGH_SETTINGS) {
      scaleRect(cfg.GRINCH_LAUGH_SETTINGS.activeBounds);
    }

    // 15. Užburtos eglutės (po 4 eglutes vakarinėje ir rytinėje užtvaros pusėse)
    if (cfg.ENCHANTED_TREES) {
      const et = cfg.ENCHANTED_TREES;
      scalePoint(et.clearingCenter);
      if (et.eastClearingCenter) scalePoint(et.eastClearingCenter);
      et.activateRadius = 215;
      et.leaveResetRadius = 320;
      et.rearmDistance = sc(et.rearmDistance || 860);
      et.rearmEastX = sc(2160);
      et.rearmSouthY = sc(1320);
      if (et.barrier) {
        const cx = sc(et.barrier.x + et.barrier.w / 2);
        et.barrier.w = 26;
        et.barrier.x = cx - 13;
        et.barrier.y = sc(et.barrier.y);
        et.barrier.h = sc(et.barrier.h);
      }
      const offsets = [
        [-56, -115],
        [56, -115],
        [-56, 115],
        [56, 115],
      ];
      et.westTrees = (et.trees || []).map((tr, i) => {
        const off = offsets[i] || [0, 0];
        return Object.assign({}, tr, {
          x: et.clearingCenter.x + off[0],
          y: et.clearingCenter.y + off[1],
        });
      });
      et.trees = et.westTrees;
      if (et.eastClearingCenter) {
        et.eastTrees = (et.westTrees || []).map((tr, i) => {
          const off = offsets[i] || [0, 0];
          return Object.assign({}, tr, {
            id: `${tr.id}-east`,
            x: et.eastClearingCenter.x + off[0],
            y: et.eastClearingCenter.y + off[1],
          });
        });
      }
    }

    // 16. Sunkėjanti dovana (visi maršrutai)
    if (cfg.HEAVY_GIFT) {
      for (const route of cfg.HEAVY_GIFT.routes || []) {
        scalePoint(route.pickup);
        scalePoint(route.delivery);
      }
      if (cfg.HEAVY_GIFT.pickup) scalePoint(cfg.HEAVY_GIFT.pickup);
      if (cfg.HEAVY_GIFT.delivery) scalePoint(cfg.HEAVY_GIFT.delivery);
    }

    // 17. Žaisliukų lavina
    if (cfg.ORNAMENT_AVALANCHE) {
      scaleRect(cfg.ORNAMENT_AVALANCHE.bounds);
    }

    // Zonos, reljefas, kontroliniai taškai, kliūtys ir šukės
    for (const z of cfg.ZONES || []) {
      scaleRect(z.bounds);
      scalePoint(z.labelPos);
    }
    for (const f of cfg.TERRAIN_FEATURES || []) {
      if (f.type === 'path') {
        for (const pt of f.points) {
          pt[0] = sc(pt[0]);
          pt[1] = sc(pt[1]);
        }
      } else {
        scaleRect(f);
        if (typeof f.radius === 'number') f.radius = Math.round(f.radius * 1.25);
      }
    }
    for (const cp of cfg.CHECKPOINTS || []) scalePoint(cp);
    for (const o of cfg.OBSTACLES || []) {
      if (o.shape === 'rect') {
        scaleRect(o);
      } else if (o.shape === 'circle') {
        scalePoint(o);
        o.r = Math.round(o.r * 1.2);
      }
    }
    for (const sh of cfg.SHARDS || []) scalePoint(sh);
    if (cfg.ENCHANTED_CLOCK && cfg.ENCHANTED_CLOCK.pos) {
      scalePoint(cfg.ENCHANTED_CLOCK.pos);
    }
    if (cfg.STOLEN_SHARD) {
      if (cfg.STOLEN_SHARD.bridgeBounds) scaleRect(cfg.STOLEN_SHARD.bridgeBounds);
      for (const wp of cfg.STOLEN_SHARD.bridgeWaypoints || []) scalePoint(wp);
    }
    if (cfg.ICE_BRIDGE_COLLAPSE) {
      scalePoint(cfg.ICE_BRIDGE_COLLAPSE.westReturnPos);
      scalePoint(cfg.ICE_BRIDGE_COLLAPSE.eastReturnPos);
      cfg.ICE_BRIDGE_COLLAPSE.westInset = sc(cfg.ICE_BRIDGE_COLLAPSE.westInset || 58);
      cfg.ICE_BRIDGE_COLLAPSE.eastInset = sc(cfg.ICE_BRIDGE_COLLAPSE.eastInset || 18);
    }
  }

  applyWorldScale(CONFIG, 1.5);

  StolenStar.CONFIG = CONFIG;
})(window);
