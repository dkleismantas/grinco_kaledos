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
| Meniu, istorijos kortelės, įkalčių peržiūra | Pelės paspaudimai |
| Istorijos kortelė: parodyti visą tekstą / tęsti | `Enter` arba `Space` (pirmas paspaudimas – visas tekstas, antras – uždaro kortelę) arba pelė |
| Garso ir *typewriter* garselio nustatymai | Mygtukai istorijos kortelėje (**Teksto garselis**) ir HUD juostoje (`🔊` / `🔇`) |
| Pradėti iš naujo | Mygtukas `↺` viršutinėje HUD juostoje arba pabaigos ekranuose |

---

## Projekto struktūra

```text
.
├── index.html          # 16:9 žaidimo langas, HUD, dešinioji juosta ir modaliniai langai
├── css/
│   └── style.css       # Tamsios žiemos nakties stilius ir 16:9 prisitaikantis išdėstymas
├── js/
│   ├── config.js       # Konstantos, 5 šiaurės zonos, kliūtys, checkpoint'ai ir visų 12 šukių istorijos
│   ├── audio.js        # Web Audio API garsų efektai ir typewriter garselis
│   ├── sabotage.js     # Modulinis SabotageManager (paruoštas 21 Grinčo trukdžiui pridėti po vieną)
│   └── game.js         # Žaidimo ciklas (dt), renderinimas, judėjimas, kolizijos, gyvybės ir UI
└── README.md
```

---

## Dabartinė MVP būsena

### Įgyvendinta (1 etapas – MVP karkasas)
- **16:9 2D *top-down* ekspedicijos ekranas** su 5 šiaurės zonomis: *Kalėdų Senelio dirbtuvių apylinkės*, *Užšalęs ežeras*, *Užburtas eglių miškas*, *Griūvantis ledo tiltas* ir *Grinčo ola*.
- **Judėjimas ir fizika:** `WASD` / rodyklių valdymas su `effectiveSpeed = baseSpeed * speedMultiplier` formule, nepralaidžios kliūtys (pastatas, eglės, uolos, ežero properšos, tarpeklio ribos, olos sienos) ir mini žemėlapis.
- **HUD ir laiko sistema:** 1 valandos (`60:00`) atgalinis laikmatis su nakties progreso žymomis (*Gruodžio 23 d. 20:00* → *Kūčių vidurnaktis 00:00*), `0/12` šukių skaitiklis, dabartinės zonos indikatorius.
- **3 snaigių gyvybės ir *checkpoint* laiko atsukimas:** praradus 1 snaigę aktyvuojama 1,5 sek. apsauga su mirktelėjimu; praradus visas 3 snaiges veikėjas grąžinamas į paskutinį aktyvuotą žiburį (*checkpoint*), atstatomos 3 snaigės, o laikmatis atsukamas į tą laiką, kuris buvo pasiekus tą *checkpoint*.
- **Šukės ir iliustruotos istorijos kortelės:** `js/config.js` paruošta pilna **12 šukių** struktūra, o žemėlapyje MVP testavimui aktyvuotos **4 šukės**. Paėmus šukę pristabdomas laikmatis, atidaroma iliustruota kortelė su *typewriter* efektu ir teksto garseliu, o trumpas įkaltis išsaugomas dešinėje skiltyje *📜 50 metų paslaptis* (galima bet kada atsidaryti iš naujo).
- **Pergalės, pralaimėjimo ir *restart* būsenos**, taip pat kompaktiški MVP testavimo mygtukai dešinės juostos apačioje (`-1 ❄ žala`, `Laikas → 00:05`), kad būtų galima iškart patikrinti žalos, *checkpoint* laiko atsukimo ir pabaigos mechanikas dar nesant Grinčo trukdžiams.

### Grinčo trukdžių būsena (12 / 21)
Modulis `js/sabotage.js` paruoštas kasdieniam trukdžių registravimui po vieną *commit*'ą:
- [x] **1 trukdis (gr. 2 d.)** – Klampios pusnys: 5 pusnių zonos ant atvirų kelių ir perėjimų, veikėjas jose juda 50% greičiu (HUD apačioje rodo „Greitis: 50% • ❄ Klampi pusnis“)
- [x] **2 trukdis (gr. 3 d.)** – Varvekliai: 5 pavojingos zonos prie tarpeklio, skardžio ir olos angų / skliautų; prieš kritimą 1.0 s rodomas įspėjamasis šešėlis / taikinys, pataikymas atima 1 snaigę su 1.2 s apsauga
- [x] **3 trukdis (gr. 4 d.)** – Anglių lietus: ~75% anglių krenta atsitiktinai per zoną / žemėlapį, ~25% netoli veikėjo (su saugiu atstumu); sudužus šalia veikėjo pakyla juodi dūmai, 4.8 s švelniai aptemdantys matomumą (su apsauginiu tarpu)
- [x] **4 trukdis (gr. 5 d.)** – Apversti ženklai: 4 apversti kelio ženklai ant sausumos kelių ir sankryžų (be ežero); palietus 5.0 s susikeičia visos judėjimo kryptys (`WASD` ir rodyklės), HUD rodo likusį laiką
- [x] **5 trukdis (gr. 6 d.)** – Užrakinti vartai ir 3 rakto dalys: Grinčo olos įėjimai užblokuoti užrakintais vartais; surinkus visas 3 švytinčias rakto dalis (`0/3 → 3/3`), vartai atrakina praėjimą
- [x] **6 trukdis (gr. 7 d.)** – Žali pėdsakai ant ledo: Užšalusio ežero lede saugu eiti tik žaliais Grinčo pėdsakais (vedančiais prie Šukės #2, II/III rakto dalių ir perėjos link olos); nužengus ant trapaus ledo danga įlūžta (-1 snaigė, grąžinimas į saugų krantą, po 5.5 s ledas atsistato)
- [x] **7 trukdis (gr. 8 d.)** – Sumaišytos šukės: 4 netikros šukės žemėlapyje, kurios paimtos neprisiskaičiuoja prie tikrųjų šukių, pavirsta anglimi ir palieka skaitomą raštelį apie įvykius prieš 50 metų
- [x] **8 trukdis (gr. 9 d.)** – Pūga ir sniego kauburiai: periodiškai kyla pūga ir ant kelių supusto 5 sniego kauburius, blokuojančius praėjimą – juos reikia peršokti su `Space` (~0.45 s šuolis)
- [x] **9 trukdis (gr. 10 d.)** – Žalias rūkas: 3 slenkantys žalios miglos debesys miško ir olos prieigų zonose; patekus į rūką veikėjas su žalios miglos efektu teleportuojamas į žaidimo pradžią (išsaugant snaiges, šukes ir raktus)
- [x] **10 trukdis (gr. 11 d.)** – Šviesos bijantys šikšnosparniai: 4 skraidantys šikšnosparniai Grinčo oloje atima 1 snaigę, bet juos nubaido prie olos įėjimo paimtas švytintis žibintas (dega 9.0 s, užgesus iškart vėl dega prie įėjimo; virš elfo rodomas mažėjantis žiedo laikmatis)
- [x] **11 trukdis (gr. 12 d.)** – Ledo kerai: Užburtame eglių miške praeinant pro eglę ji 0.65 s sustingsta į ledą ir paleidžia 3 aštrias ledo adatas (-1 snaigė, galima apeiti arba peršokti su `Space`; 5.2 s *cooldown*)
- [x] **12 trukdis (gr. 13 d.)** – Sargas su mįsle: sniego senis užtveria perėjimą į Griūvantį ledo tiltą ir užduoda kalėdinę mįslę (6 klausimų bazė, pasirinkimas pele arba `1`–`4`); teisingai atsakius pasitraukia, suklydus grąžina į žaidimo pradžią
- [ ] **13–21 trukdžiai (gr. 14–22 d.)** – Planuojami vėlesniuose etapuose
