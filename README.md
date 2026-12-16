# ⭐ Pavogta žvaigždė

2D *top-down* šiaurės ekspedicijos žaidimas naršyklėje (HTML5 Canvas + modulinis JavaScript). Padėk Kalėdų Senelio elfui surinkti 12 sudaužytos Kelrodės žvaigždės šukių iki Kūčių vidurnakčio, įveik Grinčo trukdžius ir atskleisk 50 metų senumo paslaptį.

---

## Kaip paleisti lokaliai

Žaidimas parašytas grynu HTML/CSS/JS be jokių *build* žingsnių.

### 1 būdas (paprasčiausias): tiesioginis atidarymas
Du kartus spustelėk `index.html` failą ir atidaryk jį naršyklėje – veikia Windows, macOS ir Linux sistemose be jokių terminalų.

### 2 būdas: vietinis HTTP serveris
Repozitorijos šakniniame aplanke paleisk vieną iš komandų pagal savo operacinę sistemą:

#### Windows (PowerShell arba CMD)
- **Su Node.js (PowerShell):**
  ```powershell
  npx.cmd serve .
  ```
- **Su Node.js (CMD):**
  ```bat
  npx serve .
  ```
  *(Pirmą kartą paklaus `Ok to proceed? (y)` – spausk `y`. Naršyklėje atverk **`http://localhost:3000`**.)*
- **Su Python 3 (PowerShell arba CMD):**
  ```powershell
  py -m http.server 8080
  ```
  *(Naršyklėje atverk **`http://localhost:8080`**.)*

#### macOS / Linux
- **Su Node.js:**
  ```bash
  npx serve .
  ```
  *(Naršyklėje atverk **`http://localhost:3000`**.)*
- **Su Python 3:**
  ```bash
  python3 -m http.server 8080
  ```
  *(Naršyklėje atverk **`http://localhost:8080`**.)*

---

## Valdikliai

| Veiksmas | Valdiklis |
| --- | --- |
| Elfo judėjimas (8 kryptimis) | `W`, `A`, `S`, `D` arba rodyklių klavišai (`↑`, `↓`, `←`, `→`) |
| Šuolis (per sniego kauburius, ledo adatas) | `Space` |
| Pauzė (padidintas žemėlapis ir surasta istorija) / uždaryti modalą | `ESC` |
| Sniego senio mįslės atsakymas (12 trukdis) | `1`–`4` arba pelės paspaudimas |
| Dovanos atidavimas piktiems pingvinams (13 trukdis) | `E` arba paspaudžiamas mygtukas ekrano apačioje |
| Meniu, istorijos kortelės, įkalčiai, trukdžių `ON` / `OFF` jungikliai | Pelės paspaudimai |
| Istorijos kortelė: parodyti visą tekstą / tęsti | `Enter` arba `Space` (pirmas – visas tekstas, antras – uždaro) arba `ESC` / pelė |
| Garso, muzikos ir teksto garselio nustatymai | `🎵` / `🔕` (kalėdinė muzika), `🔊` / `🔇` (garsai) HUD juostoje ir **Teksto garselis** istorijos kortelėje |
| Pradėti iš naujo | Mygtukas `↺` viršutinėje HUD juostoje, pauzės lange arba pabaigos ekranuose |

---

## Projekto struktūra

```text
.
├── index.html          # 16:9 žaidimo langas, HUD, dešinioji juosta ir modaliniai langai (start, istorija, mįslė, pauzė, pabaiga)
├── css/
│   └── style.css       # Tamsios žiemos nakties stilius ir 16:9 prisitaikantis išdėstymas
├── js/
│   ├── config.js       # Konstantos, praplėstas 3300×2200 žemėlapis, 5 zonos, kliūtys, checkpoint'ai, 12 šukių, taškai ir trukdžių nustatymai
│   ├── audio.js        # Web Audio API kalėdinė muzika, pūgos vėjas, anglių/varveklių garsai ir mechaninio rašymo garselis
│   ├── sabotage.js     # Modulinis SabotageManager su 1–13 Grinčo trukdžiais ir ON/OFF jungiklių palaikymu
│   └── game.js         # Žaidimo ciklas (dt), renderinimas, judėjimas, šuolis, kolizijos, gyvybės, taškai, pauzė ir UI
└── README.md
```

---

## Dabartinė būsena

### Pagrindinė sistema
- **16:9 2D *top-down* ekspedicijos ekranas (praplėstas `3300 × 2200` pasaulis)** su 5 šiaurės zonomis (*Kalėdų Senelio dirbtuvių apylinkės*, *Užšalęs ežeras*, *Užburtas eglių miškas*, *Griūvantis ledo tiltas*, *Grinčo ola*), švariu žemėlapiu be perteklinių tekstinių etikečių ir mini žemėlapiu.
- **Judėjimas, šuolis ir fizika:** `WASD` / rodyklių valdymas (`effectiveSpeed = baseSpeed * speedMultiplier`), `Space` šuolis (~0.45 s) ir nepralaidžios kliūtys (pastatas, eglės, uolos, ežero properšos, tarpeklio ribos, olos sienos, vartai, sargas).
- **HUD, taškai ir laiko sistema:** 1 valandos (`60:00`) atgalinis laikmatis su nakties progreso žymomis (*Gruodžio 23 d. 20:00* → *Kūčių vidurnaktis 00:00*), `0/12` šukių, `0/3` rakto dalių ir **taškų (`🎁 Taškai`)** skaitikliai, dabartinės zonos pavadinimas su koordinatėmis (`X • Y`), `🎵` muzikos ir `🔊` garsų jungikliai. Taškai kaupiami renkant dovanėles (`+25`), šukes (`+50`), rakto dalis (`+30`), žiburius (`+20`) ir įveikus mįslę (`+40`).
- **3 snaigių gyvybės ir *checkpoint* laiko atsukimas:** praradus 1 snaigę aktyvuojama `1.2 s` nemirtingumo apsauga su mirktelėjimu; praradus visas 3 snaiges veikėjas grąžinamas į paskutinį aktyvuotą žiburį (*checkpoint*), atstatomos 3 snaigės, o laikmatis atsukamas į laiką, buvusį pasiekus tą *checkpoint*.
- **`ESC` pauzė ir padidintas žemėlapis:** paspaudus `ESC` visiškai sustabdomas laikmatis, judėjimas, šuolis ir visi aktyvūs trukdžiai; atidaromas pauzės langas su padidintu apžvalginiu žemėlapiu (`420 × 280`) bei slenkama surastos istorijos skiltimi. Jei tuo metu atidaryta istorijos kortelė ar mįslė, `ESC` pirmiausia uždaro tą langą.
- **Šukės ir istorijos rikiavimas:** `js/config.js` paruošta pilna **12 šukių** struktūra, o žemėlapyje testavimui aktyvuotos **4 šukės**. Paėmus tikrąją šukę pristabdomas laikmatis ir atidaroma iliustruota kortelė su *typewriter* efektu. Tiek dešiniojoje skiltyje *📜 50 metų paslaptis*, tiek pauzės lange surastos tikrosios šukės visada išrikiuojamos pagal numerį didėjančia tvarka (`#1`, `#2`, `#3`...).
- **Testavimo įrankiai:** kiekvieną įgyvendintą Grinčo trukdį (1–15) galima atskirai įjungti arba išjungti (`ON` / `OFF`) dešiniajame sabotažų sąraše; apačioje taip pat palikti greiti MVP testavimo mygtukai (`-1 ❄ žala`, `Laikas → 00:05`).

### Grinčo trukdžių būsena (15 / 21)
Modulis `js/sabotage.js` paruoštas kasdieniam trukdžių registravimui po vieną *commit*'ą:
- [x] **1 trukdis (gr. 2 d.)** – Klampios pusnys: 5 pusnių zonos ant atvirų kelių ir perėjimų, veikėjas jose juda 50% greičiu (HUD apačioje rodo „Greitis: 50% • ❄ Klampi pusnis“)
- [x] **2 trukdis (gr. 3 d.)** – Varvekliai: 5 pavojingos zonos prie tarpeklio, skardžio ir olos angų / skliautų; prieš kritimą 1.0 s rodomas įspėjamasis šešėlis / taikinys, pataikymas atima 1 snaigę su 1.2 s apsauga
- [x] **3 trukdis (gr. 4 d.)** – Anglių lietus: ~75% anglių krenta atsitiktinai per zoną / žemėlapį, ~25% netoli veikėjo (su saugiu atstumu); sudužus šalia veikėjo pakyla juodi dūmai, 4.8 s švelniai aptemdantys matomumą (su apsauginiu tarpu)
- [x] **4 trukdis (gr. 5 d.)** – Apversti ženklai: 4 apversti kelio ženklai ant sausumos kelių ir sankryžų (be ežero); palietus 5.0 s susikeičia visos judėjimo kryptys (`WASD` ir rodyklės), virš elfo rodomas mažėjantis žiedo laikmatis
- [x] **5 trukdis (gr. 6 d.)** – Užrakinti vartai ir 3 rakto dalys: Grinčo olos įėjimai užblokuoti užrakintais vartais; surinkus visas 3 švytinčias rakto dalis (`0/3 → 3/3`), vartai atrakina praėjimą
- [x] **6 trukdis (gr. 7 d.)** – Žali pėdsakai ant ledo: Užšalusio ežero lede saugu eiti tik žaliais Grinčo pėdsakais (vedančiais prie Šukės #2, II/III rakto dalių ir perėjos link olos); nužengus ant trapaus ledo danga įlūžta (-1 snaigė; kol liko snaigių veikėjas perkeliamas į artimiausią žalių pėdsakų tako tašką, o praradus paskutinę snaigę – grąžinamas į kontrolinį tašką; po 5.5 s ledas atsistato)
- [x] **7 trukdis (gr. 8 d.)** – Sumaišytos šukės: 4 netikros šukės žemėlapyje, kurios paimtos neprisiskaičiuoja prie tikrųjų šukių, pavirsta anglimi ir palieka skaitomą raštelį apie įvykius prieš 50 metų
- [x] **8 trukdis (gr. 9 d.)** – Pūga ir sniego kauburiai: periodiškai kyla pūga (su vėjo garsu) ir ant kelių supusto 5 proporcingus sniego kauburius, blokuojančius praėjimą – juos reikia peršokti su `Space` (~0.45 s šuolis)
- [x] **9 trukdis (gr. 10 d.)** – Žalias rūkas: 3 slenkantys žalios miglos debesys miško ir olos prieigų zonose; patekus į rūką veikėjas su žalios miglos efektu teleportuojamas į žaidimo pradžią (išsaugant snaiges, šukes ir raktus)
- [x] **10 trukdis (gr. 11 d.)** – Šviesos bijantys šikšnosparniai: 4 skraidantys šikšnosparniai Grinčo oloje atima 1 snaigę, bet juos nubaido prie olos įėjimo paimtas švytintis žibintas (dega 9.0 s, užgesus iškart vėl dega prie įėjimo; virš elfo rodomas mažėjantis žiedo laikmatis)
- [x] **11 trukdis (gr. 12 d.)** – Ledo kerai: Užburtame eglių miške praeinant pro eglę ji 0.65 s sustingsta į ledą ir paleidžia 3 aštrias ledo adatas (-1 snaigė, galima apeiti arba peršokti su `Space`; 5.2 s *cooldown*)
- [x] **12 trukdis (gr. 13 d.)** – Sargas su mįsle: sniego senis užtveria perėjimą į Griūvantį ledo tiltą ir užduoda kalėdinę mįslę (6 klausimų bazė, pasirinkimas pele arba `1`–`4`, atsitraukimas su `ESC`); teisingai atsakius pasitraukia, suklydus grąžina į žaidimo pradžią
- [x] **13 trukdis (gr. 14 d.)** – Pikti pingvinai: Užšalusio ežero zonoje (4) ir ant Griūvančio ledo tilto (1) pikti pingvinai vejasi ir puola veikėją (-1 snaigė), kol šis neatiduoda 50 taškų dovanos (klavišu `E` arba mygtuku); išėjus iš zonos dovanos anuliuojasi ir sugrįžus pingvinai vėl prašo dovanų
- [x] **14 trukdis (gr. 15 d.)** – Grinčo juokas: priartėjus prie Grinčo olos ir jos viduje bangomis aidi Grinčo juokas, o iš dangaus krenta didelės „CHA“ („CHA CHA CHA“) raidės – nukritusios atima 1 snaigę (jei pataiko) ir kelias sekundes blokuoja kelią kaip peršokamos (`Space`) arba apeinamos kliūtys
- [x] **15 trukdis (gr. 16 d.)** – Užburtos eglutės: miško proskynoje 4 spalvotomis lemputėmis papuoštos eglutės užrakina kelią link ledo tilto; reikia atkartoti vis ilgėjančią mirksėjimo seką (2 → 3 → 4 eglutės), suklydus seka prasideda iš naujo, o įveikus 3 raundus kelias atsirakina
- [ ] **16–21 trukdžiai (gr. 17–22 d.)** – Planuojami vėlesniuose etapuose
