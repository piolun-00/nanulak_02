/* ==========================================================================
   Nanulak — zaślepka, koncept 02 (śpiący miś, kolorowe „Z”)
   1. Status otwarte/zamknięte (pon.–pt. 7:00–17:30, czas Warszawy, bez świąt)
   2. Miś: oddech we śnie → budzenie → oko śledzi kursor → zasypianie
   3. „Z”: latają w losowych kierunkach, odbijają się od krawędzi ekranu,
      uciekają spod palca i wracają na swój tor
   4. Tekst i linki: na hover / focus / tap biorą kolor jednego z widocznych „Z”
   ========================================================================== */
(() => {
  "use strict";

  const root = document.querySelector(".placeholder");
  const reduceMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reduceMotion = reduceMotionQuery.matches;

  /* --- 1. Status --------------------------------------------------------- */
  const status = document.querySelector("[data-status]");
  // Godziny i dni otwarcia liczymy zawsze w czasie Warszawy,
  // niezależnie od strefy czasowej odwiedzającego.
  const OPEN_FROM = 7 * 60, OPEN_TO = 17 * 60 + 30;

  function warsawNow(date = new Date()) {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Warsaw", year: "numeric", month: "numeric", day: "numeric",
      weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(date);
    const get = (t) => parts.find((p) => p.type === t)?.value;
    return {
      y: Number(get("year")), m: Number(get("month")), d: Number(get("day")),
      weekday: get("weekday"), minutes: Number(get("hour")) * 60 + Number(get("minute")),
    };
  }

  // Niedziela Wielkanocna (algorytm Meeusa/Jonesa/Butchera, kalendarz gregoriański)
  function easter(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100;
    const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31);
    const day = ((h + l - 7 * m + 114) % 31) + 1;
    return Date.UTC(y, month - 1, day);
  }

  // Dni wolne od pracy w Polsce (ustawa o dniach wolnych od pracy)
  function polishHolidays(y) {
    const key = (t) => new Date(t).toISOString().slice(0, 10);
    const fixed = (m, d) => key(Date.UTC(y, m - 1, d));
    const e = easter(y), DAY = 86400000;
    const list = [
      fixed(1, 1),            // Nowy Rok
      fixed(1, 6),            // Trzech Króli
      key(e),                 // Wielkanoc
      key(e + DAY),           // Poniedziałek Wielkanocny
      fixed(5, 1),            // Święto Pracy
      fixed(5, 3),            // Święto Konstytucji 3 Maja
      key(e + 49 * DAY),      // Zielone Świątki
      key(e + 60 * DAY),      // Boże Ciało
      fixed(8, 15),           // Wniebowzięcie NMP
      fixed(11, 1),           // Wszystkich Świętych
      fixed(11, 11),          // Święto Niepodległości
      fixed(12, 25),          // Boże Narodzenie
      fixed(12, 26),          // drugi dzień świąt
    ];
    if (y >= 2025) list.push(fixed(12, 24)); // Wigilia, wolna od 2025
    return new Set(list);
  }

  function isOpen(date = new Date()) {
    const now = warsawNow(date);
    if (now.weekday === "Sat" || now.weekday === "Sun") return false;
    const today = `${now.y}-${String(now.m).padStart(2, "0")}-${String(now.d).padStart(2, "0")}`;
    if (polishHolidays(now.y).has(today)) return false;
    return now.minutes >= OPEN_FROM && now.minutes < OPEN_TO;
  }

  function updateStatus() {
    if (!status) return;
    const open = isOpen();
    status.classList.toggle("status--open", open);
    status.classList.toggle("status--closed", !open);
    status.querySelector(".status__text").textContent = open ? "Jesteśmy otwarci" : "Jesteśmy zamknięci";
  }
  window.__nanulakIsOpen = isOpen;
  updateStatus();
  setInterval(updateStatus, 60 * 1000);

  /* --- 3. „Z” --------------------------------------------------------------- */
  // Zachowanie (Radek 21.12):
  // - „Z” krążą po ekranie (łagodnie skręcają) i odbijają się od krawędzi,
  // - „Z” pojawiają się pojedynczo, jedna po drugiej, i wylatują znad głowy misia
  //   (także na starcie strony); im dłużej miś śpi, tym jest ich więcej (do limitu z zzzCounts),
  // - nowa „Z” wylatuje dopiero, gdy miejsce nad głową jest wolne (nie nachodzą na siebie),
  // - „Z” odbijają się od siebie (zderzenia prostokątów liter),
  // - gdy miś się budzi, wszystkie ulatują w górę i zatrzymują się przy górnej
  //   krawędzi ekranu (w całości widoczne); gdy znów zaśnie, ruszają dalej w kółko.
  // Przełączniki poniżej pozwalają wyłączyć każdy z tych pomysłów osobno.
  const ZZZ = {
    flyAwayOnWake: true,  // przy budzeniu „Z” ulatują pod górną krawędź (false: krążą dalej)
    collide: true,        // „Z” odbijają się od siebie
    topGap: 8,            // odstęp zaparkowanych „Z” od górnej krawędzi (px)
    accumulate: true,     // z czasem przybywa „Z” (false: zawsze 4 z makiety)
    // ile „Z” na start (8–14) i najwięcej naraz (14–25) liczy zzzCounts() z wielkości ekranu
    firstSpawnMs: 4000,   // pierwsza dodatkowa „Z” po tylu ms snu (po starcie strony)
    afterWakeMs: 400,     // po ponownym zaśnięciu pierwsza „Z” wychodzi szybko (Radek 21.12)
    spawnEveryMs: 5000,   // potem co tyle ms
    returnGapMs: 2000,    // odstęp między kolejnymi „Z” na starcie strony
    startCount: 4,        // tyle „Z” wychodzi na starcie w krótszych odstępach
    emergeS: 2.8,         // tyle sekund „Z” łagodnie wyłania się (rośnie i nabiera krycia)
    firstDelayMs: 700,    // pierwsza „Z” po wejściu na stronę
  };

  // Pozycje startowe z Figmy (07 Geologica). Pliki z-N.svg są przycięte do
  // obrysu litery (+4 px), a w Figmie pozycja to ramka wektora, stąd OFFSET.
  const Z_IDS = ["1", "2", "3", "4"];
  const Z_SIZE = { 1: [225.0, 127.2], 2: [124.6, 76.7], 3: [175.5, 172.0], 4: [139.3, 132.9] };
  // Desktop: lewy górny róg pliku w układzie ramki scene__zzz (665 × 473)
  const Z_DESKTOP = { 1: [443.9, 82.4], 2: [183.7, 298.3], 3: [-0.4, 15.3], 4: [375.2, 347.7] };
  const Z_OFFSET = { 1: [-6.1, -8.6], 2: [-7.3, -8.7], 3: [-0.4, -43.96], 4: [-5.8, -6.3] };
  const PORTRAIT = {
    // mobile 390 × 844: ramka (10, 65), skala 0,6
    mobile: { w: 390, h: 844, frame: [10, 65], k: 0.6,
      nodes: { 1: [240, 45], 2: [100, 185], 3: [0, 60.56], 4: [42, 280] } },
    // tablet pionowo 834 × 1194: ramka (86,9, 198,5), skala 1,086
    tablet: { w: 834, h: 1194, frame: [86.875, 198.47], k: 1.0859,
      nodes: { 1: [488.67, 115.11], 2: [152.03, 310.58], 3: [0, 114.3], 4: [97.73, 489.76] } },
  };

  const bearEl = document.querySelector(".sleeper");
  const bearEye = bearEl.querySelector(".sleeper__eye");
  const layers = { back: document.querySelector(".zzz--back"), front: document.querySelector(".zzz--front") };
  const SHAPES = {};
  for (const el of document.querySelectorAll(".zzz__z")) {
    SHAPES[el.dataset.z] = { src: el.getAttribute("src"), color: el.dataset.color };
  }
  // Nowe „Z” od Radka (Figma, sekcja z-tki 1647:4053): plik, kolor, rozmiar w ramce 166
  // (przycięty do obrysu +4). W Figmie są mniejsze od 4 z makiety, więc NEW_SCALE.
  const NEW_SCALE = 1.35;
  const NEW_Z = {
    n01: ["assets/img/zzz/zn-01-orange.svg", "#FF6832", 81.0, 143.0],
    n02: ["assets/img/zzz/zn-02-olive.svg", "#A0A700", 144.5, 102.6],
    n03: ["assets/img/zzz/zn-03-teal.svg", "#00B8A1", 99.6, 99.9],
    n04: ["assets/img/zzz/zn-04-grey.svg", "#6A6A6A", 118.8, 107.5],
    n05: ["assets/img/zzz/zn-05-pink.svg", "#FF53A6", 115.4, 70.7],
    n06: ["assets/img/zzz/zn-06-sky.svg", "#00A9F6", 112.7, 124.1],
    n07: ["assets/img/zzz/zn-07-blue.svg", "#7798FF", 122.3, 152.3],
    n08: ["assets/img/zzz/zn-08-lime.svg", "#80B100", 120.9, 100.7],
    n09: ["assets/img/zzz/zn-09-green.svg", "#00BE51", 131.5, 94.8],
    n10: ["assets/img/zzz/zn-10-violet.svg", "#9B8AFF", 45.9, 34.3],
    n11: ["assets/img/zzz/zn-11-gold.svg", "#CC9300", 79.1, 60.5],
    n12: ["assets/img/zzz/zn-12-purple.svg", "#CF6AFB", 63.9, 120.5],
    n13: ["assets/img/zzz/zn-13-magenta.svg", "#EF5BCF", 105.3, 77.8],
  };
  for (const [id, [src, color, w, h]] of Object.entries(NEW_Z)) {
    SHAPES[id] = { src, color };
    Z_SIZE[id] = [w * NEW_SCALE, h * NEW_SCALE];
  }
  const ALL_IDS = Object.keys(SHAPES);
  // wczytujemy nowe kształty z wyprzedzeniem, żeby nie mrugały przy pierwszym wylocie
  window.addEventListener("load", () => {
    for (const id of Object.keys(NEW_Z)) new Image().src = SHAPES[id].src;
  });
  // Szary ma za słaby kontrast na tle, więc nie podświetla linków
  const NO_TINT = new Set(["#6A6A6A"]);

  const zs = [];          // wszystkie „Z” na ekranie
  let zzzMode = "asleep"; // asleep | returning (start) | parked (miś nie śpi)
  let lastColors = Object.values(SHAPES).map((s) => s.color);
  let nextSpawnAt = 0, returnQueue = [];

  function makeZ(el, shape, layer) {
    const a = Math.random() * Math.PI * 2;
    return {
      el, shape, layer, color: SHAPES[shape].color, original: !!el.dataset.z && el.parentNode !== null && !el.dataset.spawned,
      x: 0, y: 0, w: 0, h: 0, k: 1,           // k = skala względem rozmiaru z makiety
      heading: a, speed: 20 + Math.random() * 16, turn: (Math.random() - 0.5) * 0.6,
      ex: 0, ey: 0, lift: 0,                    // odepchnięcie palcem, wznoszenie
      grow: 1, phase: Math.random() * Math.PI * 2, spin: 0.35 + Math.random() * 0.3,
      state: "fly",                             // fly | rising | parked | gone (jeszcze nie wyleciała)
    };
  }
  // 4 „Z” z makiety
  for (const el of document.querySelectorAll(".zzz__z")) {
    zs.push(makeZ(el, el.dataset.z, el.closest(".zzz--front") ? "front" : "back"));
  }

  const isLandscape = () =>
    window.matchMedia("(min-width: 1000px) and (min-aspect-ratio: 1/1) and (min-height: 567px)").matches;

  // Skala makiety: szerokość ramki misia / 609 (CSS liczy ją z rozmiaru okna)
  function bearUnit() {
    const r = bearEl.getBoundingClientRect();
    return { u: r.width / 609, rect: r };
  }

  // Rozmiar bazowy „Z” w bieżącym układzie (mnożnik rozmiaru z makiety)
  function zScale() {
    if (isLandscape()) return bearUnit().u;
    const W = window.innerWidth;
    return Math.min(1.2, Math.max(0.5, 0.6 + (W - 390) * 0.001095));
  }

  function startPositions() {
    const W = window.innerWidth, H = window.innerHeight;
    const { u, rect } = bearUnit();
    const out = {};
    if (isLandscape()) {
      // ramka „Z” zaczepiona o misia: 416 w lewo od ramki misia, 623 nad jego dołem
      const fx = rect.left - 416 * u;
      const fy = rect.bottom - 623 * u;
      for (const id of Z_IDS) out[id] = { x: fx + Z_DESKTOP[id][0] * u, y: fy + Z_DESKTOP[id][1] * u };
    } else {
      const L = W < 600 ? PORTRAIT.mobile : PORTRAIT.tablet;
      for (const id of Z_IDS) {
        const n = L.nodes[id];
        out[id] = {
          x: ((L.frame[0] + n[0] + Z_OFFSET[id][0] * L.k) / L.w) * W,
          y: ((L.frame[1] + n[1] + Z_OFFSET[id][1] * L.k) / L.h) * H,
        };
      }
    }
    return out;
  }

  function sizeZ(z, base = zScale()) {
    z.w = Z_SIZE[z.shape][0] * base * z.k;
    z.h = Z_SIZE[z.shape][1] * base * z.k;
    z.el.style.width = `${z.w.toFixed(1)}px`;
  }

  function placeAll(reset) {
    const W = window.innerWidth, H = window.innerHeight;
    const start = startPositions();
    const base = zScale();
    for (const z of zs) {
      sizeZ(z, base);
      if (reset && z.original) { z.x = start[z.shape].x; z.y = start[z.shape].y; }
      if (z.state === "fly") {
        z.x = Math.min(Math.max(z.x, 0), Math.max(0, W - z.w));
        z.y = Math.min(Math.max(z.y, 0), Math.max(0, H - z.h));
      }
    }
    render(performance.now());
  }

  // Miejsce, z którego „Z” wylatują: znad głowy misia (nad uchem)
  function headPoint() {
    const r = bearEye.getBoundingClientRect();
    const { u } = bearUnit();
    return { x: r.left + r.width / 2 - 20 * u, y: r.top - 190 * u };
  }

  function spawnFromHead(z, p = headPoint()) {
    z.x = p.x - z.w / 2;
    z.y = p.y - z.h / 2;
    // spokojnie: wyłania się znad głowy i powoli unosi (w górę, lekko w lewo)
    z.heading = -Math.PI / 2 - 0.15 - Math.random() * 0.6;
    z.speed = 16 + Math.random() * 10;
    z.ex = 0; z.ey = -18;
    z.grow = 0; z.lift = 0; z.state = "fly";
    z.el.classList.remove("is-gone");
  }

  const ease = (t) => t * t * (3 - 2 * t); // łagodny start i koniec

  // Prostokąt litery na ekranie (rosnąca „Z” jest mniejsza, skaluje się od środka)
  function box(z) {
    const s = z.grow < 1 ? 0.3 + 0.7 * ease(Math.max(0, z.grow)) : 1;
    const w = z.w * s, h = z.h * s;
    return { x: z.x + (z.w - w) / 2, y: z.y + (z.h - h) / 2, w, h };
  }

  // Czy nad głową misia jest miejsce na nową „Z” o rozmiarze w × h
  // Wolne miejsce nad głową misia na „Z” o rozmiarze w × h: najpierw prosto nad
  // głową, potem kilka miejsc obok (w lewo, wyżej, w prawo). null = brak miejsca.
  function headSpot(w, h) {
    const c = headPoint(), M = 10, W = window.innerWidth;
    const tries = [[0, 0], [-0.7, -0.2], [0.6, -0.35], [-0.2, -0.75], [-1.3, 0.1], [1.1, 0.1], [-0.9, -0.9]];
    for (const [dx, dy] of tries) {
      const p = { x: c.x + dx * w, y: c.y + dy * h };
      const a = { x: p.x - w / 2 - M, y: p.y - h / 2 - M, w: w + 2 * M, h: h + 2 * M };
      if (a.x < 0 || a.x + a.w > W || a.y < 0) continue;
      const busy = zs.some((z) => {
        if (z.state === "gone") return false;
        const b = box(z);
        return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
      });
      if (!busy) return p;
    }
    return null;
  }
  const headIsFree = (w, h) => !!headSpot(w, h);

  // Losowanie kształtu: bez powtórki ostatniego i najchętniej taki, którego nie ma na ekranie
  let lastShape = "";
  function pickShape() {
    const visible = new Set(zs.filter((z) => z.state !== "gone").map((z) => z.shape));
    let pool = ALL_IDS.filter((id) => id !== lastShape && !visible.has(id));
    if (!pool.length) pool = ALL_IDS.filter((id) => id !== lastShape);
    lastShape = pool[Math.floor(Math.random() * pool.length)];
    return lastShape;
  }

  function addZ() {
    const shape = pickShape();
    const k = 0.6 + Math.random() * 0.4, base = zScale();
    const spot = headSpot(Z_SIZE[shape][0] * base * k, Z_SIZE[shape][1] * base * k);
    if (!spot) return false;
    const z = createZ(shape, k, base);
    spawnFromHead(z, spot);
    return true;
  }

  // Nowa „Z” w DOM (jeszcze bez pozycji)
  function createZ(shape, k, base) {
    const el = document.createElement("img");
    el.className = "zzz__z";
    el.src = SHAPES[shape].src;
    el.alt = "";
    el.draggable = false;
    el.dataset.spawned = "1";
    const layer = Math.random() < 0.4 ? "front" : "back";
    layers[layer].appendChild(el);
    const z = makeZ(el, shape, layer);
    z.original = false;
    z.k = k;
    sizeZ(z, base);
    zs.push(z);
    return z;
  }

  // Ile „Z” na start i najwięcej naraz: zależnie od powierzchni ekranu
  // (Radek 21.12: od początku ok. 10–15 na desktopie, na telefonie mniej)
  function zzzCounts() {
    const area = window.innerWidth * window.innerHeight;
    const start = Math.round(Math.min(14, Math.max(8, area / 90000)));
    const max = Math.round(Math.min(25, Math.max(14, area / 50000)));
    return { start, max };
  }

  // Start strony: od razu „masa Z” rozłożonych po ekranie bez nakładania;
  // wyłaniają się na miejscu po kolei w ciągu ok. 1,5 s
  function scatterStart() {
    const W = window.innerWidth, H = window.innerHeight, base = zScale(), M = 14;
    const { start } = zzzCounts();
    for (let i = 0; i < start; i++) {
      const shape = pickShape();
      const k = 0.6 + Math.random() * 0.4;
      const w = Z_SIZE[shape][0] * base * k, h = Z_SIZE[shape][1] * base * k;
      let spot = null;
      for (let tries = 0; tries < 60 && !spot; tries++) {
        const x = Math.random() * Math.max(1, W - w), y = Math.random() * Math.max(1, H - h);
        const free = !zs.some((z) => {
          if (z.state === "gone") return false;
          return x - M < z.x + z.w && z.x < x + w + M && y - M < z.y + z.h && z.y < y + h + M;
        });
        if (free) spot = { x, y };
      }
      if (!spot) continue;
      const z = createZ(shape, k, base);
      z.x = spot.x; z.y = spot.y; z.state = "fly";
      z.grow = -i * 0.12; // ujemne = czeka na swoją kolej
      z.emerge = 1.2;     // na starcie pojawiają się szybciej niż znad głowy
      z.el.classList.remove("is-gone");
    }
  }

  // Zderzenia: rozsuwamy nachodzące prostokąty wzdłuż krótszego nakładania
  // i odbijamy kierunek lotu obu liter na tej osi
  function collide() {
    const live = zs.filter((z) => z.state !== "gone");
    for (let i = 0; i < live.length; i++) {
      for (let j = i + 1; j < live.length; j++) {
        const A = live[i], B = live[j];
        const a = box(A), b = box(B);
        const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
        const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
        if (ox <= 0 || oy <= 0) continue;
        // wznosząca się „Z” trafia na zaparkowaną: staje pod nią (układają się w stos)
        if (A.state === "parked" && B.state === "rising") { B.state = "parked"; B.lift = 0; B.ey = 0; }
        if (B.state === "parked" && A.state === "rising") { A.state = "parked"; A.lift = 0; A.ey = 0; }
        const acx = a.x + a.w / 2, bcx = b.x + b.w / 2, acy = a.y + a.h / 2, bcy = b.y + b.h / 2;
        // zaparkowana pod krawędzią nie daje się wypchnąć w górę: przesuwa się tylko druga
        const aFix = A.state === "parked" && B.state !== "parked" ? 0 : 0.5;
        const bFix = B.state === "parked" && A.state !== "parked" ? 0 : 0.5;
        const sum = aFix + bFix || 1;
        if (ox < oy) {
          const d = acx < bcx ? -1 : 1;
          A.x += d * ox * (aFix / sum); B.x -= d * ox * (bFix / sum);
          bounce(A, d, 0); bounce(B, -d, 0);
        } else {
          const d = acy < bcy ? -1 : 1;
          A.y += d * oy * (aFix / sum); B.y -= d * oy * (bFix / sum);
          bounce(A, 0, d); bounce(B, 0, -d);
        }
      }
    }
  }

  // Odbicie: jeśli litera leci w stronę zderzenia (przeciwnie do nx/ny), zawraca na tej osi
  function bounce(z, nx, ny) {
    if (z.state !== "fly") { z.ex += nx * 20; return; }
    let vx = Math.cos(z.heading), vy = Math.sin(z.heading);
    if (nx && vx * nx < 0) vx = -vx;
    if (ny && vy * ny < 0) vy = -vy;
    z.heading = Math.atan2(vy, vx);
    if (nx && z.ex * nx < 0) z.ex = -z.ex * 0.6;
    if (ny && z.ey * ny < 0) z.ey = -z.ey * 0.6;
  }

  function render(t) {
    for (const z of zs) {
      if (z.state === "gone") continue;
      const rot = reduceMotion ? 0 : Math.sin(t / 1000 * z.spin + z.phase) * 7;
      const s = z.grow < 1 ? 0.3 + 0.7 * ease(Math.max(0, z.grow)) : 1;
      z.el.style.transform =
        `translate3d(${z.x.toFixed(1)}px, ${z.y.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg) scale(${s.toFixed(3)})`;
      z.el.style.opacity = z.grow < 1 ? ease(Math.min(1, Math.max(0, z.grow) * 1.4)).toFixed(2) : "";
    }
  }

  let last = 0, rafId = 0;
  function tick(t) {
    const dt = Math.min(0.05, (t - (last || t)) / 1000);
    last = t;
    const W = window.innerWidth, H = window.innerHeight;
    const damp = Math.exp(-dt * 2.2);

    for (const z of zs) {
      if (z.state === "gone") continue;
      if (z.grow < 1) z.grow = Math.min(1, z.grow + dt / (z.grow < 0 ? 0.6 : z.emerge || ZZZ.emergeS));

      if (z.state === "rising" || z.state === "parked") {
        // ulatują w górę coraz szybciej i stają pod górną krawędzią
        if (z.state === "rising") z.lift = Math.min(z.lift + 900 * dt, 1400);
        z.x += z.ex * dt;
        if (z.state === "rising") z.y += (-80 - z.lift + z.ey) * dt;
        else z.y += (z.ey - (z.y - ZZZ.topGap) * 3) * dt; // odepchnięta palcem wraca pod krawędź
        z.ex *= damp; z.ey *= damp;
        if (z.y <= ZZZ.topGap) { z.y = ZZZ.topGap; z.state = "parked"; z.lift = 0; z.ey = 0; }
        z.x = Math.min(Math.max(z.x, 0), Math.max(0, W - z.w));
        z.y = Math.min(z.y, Math.max(ZZZ.topGap, H - z.h));
        continue;
      }

      // krążenie: kierunek powoli skręca, skręt sam się zmienia
      z.turn += (Math.random() - 0.5) * dt * 1.2;
      z.turn = Math.max(-0.9, Math.min(0.9, z.turn * (1 - dt * 0.1)));
      z.heading += z.turn * dt;
      const vx = Math.cos(z.heading) * z.speed, vy = Math.sin(z.heading) * z.speed;
      z.x += (vx + z.ex) * dt;
      z.y += (vy + z.ey) * dt;
      z.ex *= damp; z.ey *= damp;

      // odbicie od krawędzi ekranu
      if (z.x < 0) { z.x = 0; z.heading = Math.PI - z.heading; z.ex = Math.abs(z.ex); }
      else if (z.x + z.w > W) { z.x = Math.max(0, W - z.w); z.heading = Math.PI - z.heading; z.ex = -Math.abs(z.ex); }
      if (z.y < 0) { z.y = 0; z.heading = -z.heading; z.ey = Math.abs(z.ey); }
      else if (z.y + z.h > H) { z.y = Math.max(0, H - z.h); z.heading = -z.heading; z.ey = -Math.abs(z.ey); }
    }
    if (ZZZ.collide) collide();

    // na starcie „Z” z makiety wylatują po kolei, potem dokładamy nowe;
    // gdy nad głową nie ma miejsca, czekamy chwilę i próbujemy znowu
    if (zzzMode === "returning" && returnQueue.length && t >= nextSpawnAt) {
      const z = returnQueue[0];
      sizeZ(z);
      if (headIsFree(z.w, z.h)) {
        returnQueue.shift();
        spawnFromHead(z);
        nextSpawnAt = t + ZZZ.returnGapMs;
        if (!returnQueue.length) { zzzMode = "asleep"; nextSpawnAt = t + ZZZ.firstSpawnMs; }
      } else nextSpawnAt = t + 250;
    } else if (zzzMode === "asleep" && ZZZ.accumulate && t >= nextSpawnAt) {
      const n = zs.filter((z) => z.state !== "gone").length;
      // na starcie (mniej niż ZZZ.startCount) „Z” wychodzą gęściej, potem spokojnym rytmem
      const gap = n < ZZZ.startCount ? ZZZ.returnGapMs : ZZZ.spawnEveryMs * (0.8 + Math.random() * 0.4);
      if (n >= zzzCounts().max) nextSpawnAt = t + ZZZ.spawnEveryMs;
      else if (addZ()) nextSpawnAt = t + gap;
      else nextSpawnAt = t + 250;
    }

    render(t);
    rafId = requestAnimationFrame(tick);
  }

  function startMotion() {
    cancelAnimationFrame(rafId);
    last = 0;
    if (!reduceMotion) {
      if (!nextSpawnAt) nextSpawnAt = performance.now() + ZZZ.firstSpawnMs;
      rafId = requestAnimationFrame(tick);
    }
  }

  // Miś się budzi: „Z” ulatują w górę i zatrzymują się pod górną krawędzią.
  // Te, które jeszcze nie wyleciały z głowy, czekają (wylecą, gdy miś zaśnie).
  let modeBeforeWake = "asleep";
  function zzzWake() {
    if (zzzMode === "parked" || reduceMotion || !ZZZ.flyAwayOnWake) return;
    modeBeforeWake = zzzMode;
    zzzMode = "parked";
    for (const z of zs) {
      if (z.state !== "fly") continue;
      z.state = "rising";
      z.lift = Math.random() * 160;
      z.grow = 1;
    }
  }

  // Miś zasnął: „Z” odklejają się od krawędzi i znów krążą
  function zzzSleep() {
    if (zzzMode !== "parked") return;
    for (const z of zs) {
      if (z.state !== "rising" && z.state !== "parked") continue;
      z.state = "fly"; z.lift = 0;
      z.heading = Math.PI / 2 + (Math.random() - 0.5) * 1.6; // w dół, w losową stronę
      z.ey = 50 + Math.random() * 40;
    }
    zzzMode = returnQueue.length ? "returning" : modeBeforeWake === "returning" ? "asleep" : modeBeforeWake;
    nextSpawnAt = performance.now() + ZZZ.afterWakeMs;
  }

  // „Z” nie reagują na palec ani mysz: nie da się ich złapać, przeciągnąć ani
  // odepchnąć (Radek 21.12). Warstwy mają pointer-events: none w CSS.

  window.nanulakZzz = { list: zs, box }; // podgląd do testów w konsoli

  // Kolory do podświetlania tekstu: „Z” widoczne na ekranie
  function zzzColors() {
    const alive = zs.filter((z) => z.state !== "gone");
    const ok = alive.map((z) => z.color).filter((c) => !NO_TINT.has(c));
    return ok.length ? ok : lastColors;
  }


  /* --- 2. Miś ------------------------------------------------------------- */
  // Trzy animacje Radka z Figmy (Animacje, 1647:4025) spięte w jeden ciąg:
  //   resting (oddech, pętla 4,2 s) → waking (ucho + powieka, 2,5 s)
  //   → awake (oko śledzi kursor / ostatni dotyk) → falling (przeciąganie się
  //   i opadanie powieki, 5 s) → resting.
  // Każda animacja kończy się tam, gdzie zaczyna następna, więc przejścia są płynne.
  // Przerwane budzenie najpierw kończy otwieranie oka, a dopiero potem miś zasypia;
  // budzenie w trakcie zasypiania wraca do „awake” od bieżącej pozycji powieki.
  // Na zewnątrz: data-state="asleep|awake", data-phase, zdarzenie "sleeper:change",
  // window.nanulakBear.wake(ms) / .sleep() / .state.
  const FRAMES = window.NANULAK_BEAR_FRAMES || {};
  const body = bearEl.querySelector(".sleeper__body");
  const eye = bearEl.querySelector(".sleeper__eye");
  const lid = bearEl.querySelector(".sleeper__lid");
  const rig = bearEl.querySelector(".sleeper__rig");
  const CENTER_X = 304.5, CENTER_Y = 270.34; // środek ramki 609 × 540,68 (transform-origin z Figmy)
  const LID_OPEN = -6.5;                      // powieka uniesiona (jednostki ramki)

  // Krzywe jak w CSS: ease-in / ease-out / ease-in-out
  function bezier(x1, y1, x2, y2) {
    return (x) => {
      let t = x;
      for (let i = 0; i < 8; i++) {
        const cx = 3 * x1 * t * (1 - t) ** 2 + 3 * x2 * t * t * (1 - t) + t ** 3 - x;
        const d = 3 * x1 * (1 - t) ** 2 + 6 * (x2 - x1) * t * (1 - t) + 3 * (1 - x2) * t * t;
        if (Math.abs(cx) < 1e-5 || !d) break;
        t = Math.min(1, Math.max(0, t - cx / d));
      }
      return 3 * y1 * t * (1 - t) ** 2 + 3 * y2 * t * t * (1 - t) + t ** 3;
    };
  }
  const EASE = {
    l: (x) => x,
    i: bezier(0.42, 0, 1, 1),
    o: bezier(0, 0, 0.58, 1),
    io: bezier(0.42, 0, 0.58, 1),
  };
  // Ścieżka klatek kluczowych: [procent, wartość, krzywa odcinka od tego punktu]
  function track(keys, p) {
    if (p <= keys[0][0]) return keys[0][1];
    for (let i = 0; i < keys.length - 1; i++) {
      const [p0, v0, e] = keys[i], [p1, v1] = keys[i + 1];
      if (p <= p1) return v0 + (v1 - v0) * EASE[e || "l"]((p - p0) / (p1 - p0 || 1));
    }
    return keys[keys.length - 1][1];
  }
  // Zamiana klatek: [od procentu, klatka] — wybieramy ostatnią, której czas minął
  function frameAt(seq, p) {
    let f = seq[0][1];
    for (const [p0, name] of seq) { if (p >= p0) f = name; else break; }
    return f;
  }

  // 1 · Wake up (2,5 s) — klatki ucha liczone w 1/60 s (150 klatek)
  const WAKE_MS = 2500;
  const WAKE_EAR = [
    [0, "b00"], [23, "u1"], [24, "u2"], [25, "u3"], [26, "u5"], [27, "u8"], [28, "u10"], [29, "u12"],
    [30, "u14"], [31, "u15"], [32, "u16"], [34, "u15"], [35, "u13"], [36, "u11"], [37, "u8"], [38, "u5"],
    [39, "u2"], [40, "d1"], [41, "d4"], [42, "d7"], [43, "d10"], [44, "d13"], [45, "d14"], [46, "d16"],
    [49, "d14"], [50, "d12"], [51, "d10"], [52, "d7"], [53, "d5"], [54, "d2"], [55, "u1"], [56, "u4"],
    [57, "u6"], [58, "u8"], [59, "u9"], [60, "u10"], [61, "u9"], [63, "u7"], [64, "u6"], [65, "u4"],
    [66, "u3"], [67, "u1"], [68, "d1"], [69, "d2"], [70, "d4"], [71, "d5"], [73, "d6"], [74, "d5"],
    [77, "d4"], [78, "d3"], [79, "d2"], [80, "d1"], [81, "b00"], [83, "u1"], [85, "u2"], [90, "u1"], [94, "b00"],
  ].map(([f, n]) => [f / 150 * 100, n]);
  const WAKE_LID = [
    [0, 0], [16.2, 0, "o"], [22.68, -3.9, "i"], [29.16, -0.65, "o"], [37.8, -7.475, "io"],
    [51.3, -6.825, "i"], [55.08, -0.325, "o"], [61.56, -6.825, "io"], [75.6, -6.5], [100, -6.5],
  ];
  const WAKE_SETTLED = 75.6; // od tego momentu oko jest otwarte i może śledzić kursor

  // 2 · Fall asleep (5 s) — przeciąganie się (scaleY + translateY) i opadanie powieki
  const FALL_MS = 5000;
  const FALL_SCALE = [[0, 1], [6, 1, "io"], [34, 1.045], [39, 1.045, "io"], [74, 0.992, "io"], [90, 1], [100, 1]];
  const FALL_Y = [[0, 0], [6, 0, "io"], [34, -12.165], [39, -12.165, "io"], [74, 2.163, "io"], [90, 0], [100, 0]];
  const FALL_LID = [[0, 0], [10, 0, "io"], [30, 2.925, "io"], [39, 1.3, "io"], [58, 4.55, "io"], [63, 3.9, "io"], [80, 6.5], [100, 6.5]];
  const FALL_ZZZ_BACK = 58; // „Z” ruszają, gdy powieka prawie opadnie (ok. 2,9 s zasypiania)

  // 3 · Resting (4,2 s, pętla) — oddech
  const REST_MS = 4200;
  const REST_SEQ = [
    [0, "b00"], [3.968, "b01"], [6.746, "b02"], [8.73, "b03"], [10.317, "b04"], [11.905, "b05"],
    [13.095, "b06"], [14.286, "b07"], [15.476, "b08"], [16.667, "b09"], [17.857, "b10"], [18.651, "b11"],
    [19.841, "b12"], [21.032, "b13"], [22.222, "b14"], [23.016, "b15"], [24.206, "b16"], [25.397, "b17"],
    [26.587, "b18"], [27.778, "b19"], [28.968, "b20"], [30.556, "b21"], [32.143, "b22"], [34.127, "b23"],
    [36.905, "b24"], [45.635, "b23"], [49.206, "b22"], [51.587, "b21"], [53.571, "b20"], [55.556, "b19"],
    [57.143, "b18"], [58.73, "b17"], [60.317, "b16"], [61.905, "b15"], [63.492, "b14"], [64.683, "b13"],
    [66.27, "b12"], [67.46, "b11"], [69.048, "b10"], [70.238, "b09"], [71.825, "b08"], [73.413, "b07"],
    [75, "b06"], [76.587, "b05"], [78.175, "b04"], [80.159, "b03"], [82.143, "b02"], [84.524, "b01"], [88.095, "b00"],
  ];

  let phase = "resting", phaseStart = performance.now(), wantAwake = false;
  let sleepTimer = 0, currentFrame = "b00", lidY = 0, eyeX = 0, eyeY = 0;
  let fallFromLid = LID_OPEN; // skąd startuje opadanie (gdy budzenie było przerwane)
  let look = null;            // { x, y } w pikselach ekranu: kursor albo ostatni dotyk

  function setFrame(name) {
    if (name === currentFrame || !FRAMES[name]) return;
    currentFrame = name;
    body.setAttribute("d", FRAMES[name]);
  }
  function setLid(v) { lidY = v; lid.setAttribute("transform", `translate(0 ${v.toFixed(2)})`); }
  let rigS = 1, rigY = 0; // bieżące przeciąganie się (żeby wracać płynnie, bez skoku)
  function setRig(scale, y) {
    rigS = scale; rigY = y;
    if (Math.abs(scale - 1) < 0.0005 && Math.abs(y) < 0.01) { rigS = 1; rigY = 0; rig.removeAttribute("transform"); return; }
    rig.setAttribute("transform",
      `translate(0 ${y.toFixed(2)}) translate(${CENTER_X} ${CENTER_Y}) scale(1 ${scale.toFixed(4)}) translate(${-CENTER_X} ${-CENTER_Y})`);
  }

  function enter(next, now = performance.now()) {
    phase = next;
    phaseStart = now;
    bearEl.dataset.phase = next;
    const state = next === "waking" || next === "awake" ? "awake" : "asleep";
    if (bearEl.dataset.state !== state) {
      bearEl.dataset.state = state;
      bearEl.dispatchEvent(new CustomEvent("sleeper:change", { detail: { state, phase: next } }));
    }
  }

  function wake(ms) {
    clearTimeout(sleepTimer);
    wantAwake = true;
    if (ms) sleepTimer = setTimeout(() => { wantAwake = false; }, ms);
    if (phase === "resting") {
      zzzWake();
      // w połowie oddechu ciało najpierw wraca do klatki b00 (bearTick przewija oddech
      // do tyłu, ok. 0,2 s), dopiero potem rusza budzenie: bez przeskoku kształtu
      if (!reduceMotion && currentFrame !== "b00") return;
      enter(reduceMotion ? "awake" : "waking");
    } else if (phase === "falling") {
      // jeszcze nie zasnął: wraca do „awake” od bieżącej powieki i bieżącego
      // przeciągnięcia (rig wraca płynnie w fazie awake)
      zzzWake();
      enter("awake");
    }
  }
  function sleepSoon(delay = 160) {
    clearTimeout(sleepTimer);
    sleepTimer = setTimeout(() => { wantAwake = false; }, delay);
  }

  window.nanulakBear = {
    wake: (ms) => wake(ms),
    sleep: () => { clearTimeout(sleepTimer); wantAwake = false; },
    get state() { return bearEl.dataset.state; },
    get phase() { return phase; },
    element: bearEl,
  };

  function lookTarget() {
    if (!look) return [0, 0];
    const r = eye.getBoundingClientRect();
    const dx = look.x - (r.left + r.width / 2);
    const dy = look.y - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy);
    if (d < 4) return [0, 0];
    const MAX_X = 3.5, MAX_UP = 2, MAX_DOWN = 3.5; // jednostki ramki
    const k = Math.min(1, d / 80);
    return [dx / d * MAX_X * k, Math.max(-MAX_UP, Math.min(MAX_DOWN, dy / d * MAX_DOWN * k))];
  }

  function bearTick(now) {
    let t = now - phaseStart;
    const canLook = phase === "awake" || (phase === "waking" && t / WAKE_MS * 100 >= WAKE_SETTLED);

    if (phase === "resting") {
      if (wantAwake && !reduceMotion && /^b\d\d$/.test(currentFrame) && currentFrame !== "b00") {
        // przewijanie oddechu do tyłu, 2 klatki na odświeżenie ekranu
        const n = Math.max(0, parseInt(currentFrame.slice(1), 10) - 2);
        setFrame(`b${String(n).padStart(2, "0")}`);
        setLid(0);
        if (n === 0) { wake(); t = 0; phaseStart = now; }
      } else if (wantAwake) { wake(); t = 0; phaseStart = now; }
      else if (reduceMotion) { setFrame("b00"); setLid(0); }
      else { setFrame(frameAt(REST_SEQ, (t % REST_MS) / REST_MS * 100)); setLid(0); }
    }
    if (phase === "waking") {
      const p = Math.min(100, t / WAKE_MS * 100);
      setFrame(frameAt(WAKE_EAR, p));
      setLid(track(WAKE_LID, p));
      // po zjechaniu kursora: dokończ otwieranie oka i zasypiaj
      if ((!wantAwake && p >= WAKE_SETTLED) || p >= 100) {
        setFrame("b00");
        enter("awake", now);
      }
    } else if (phase === "awake") {
      setFrame("b00");
      if (rigS !== 1 || rigY !== 0) setRig(rigS + (1 - rigS) * 0.15, rigY * 0.85);
      // powieka dojeżdża do otwartej (np. po powrocie z przerwanego zasypiania)
      setLid(lidY + (LID_OPEN - lidY) * Math.min(1, (reduceMotion ? 1 : 0.2)));
      if (!wantAwake && rigS === 1 && rigY === 0) {
        fallFromLid = lidY;
        enter(reduceMotion ? "resting" : "falling", now);
        if (reduceMotion) { setLid(0); zzzSleep(); }
      }
    } else if (phase === "falling") {
      const p = Math.min(100, t / FALL_MS * 100);
      setFrame("b00");
      setRig(track(FALL_SCALE, p), track(FALL_Y, p));
      // powieka: z otwartej do zamkniętej; gdy startowała niżej, skracamy drogę
      const v = track(FALL_LID, p) / 6.5; // 0 → 1
      setLid(fallFromLid + (0 - fallFromLid) * v);
      if (p >= FALL_ZZZ_BACK) zzzSleep();
      if (p >= 100) { setRig(1, 0); setLid(0); enter("resting", now); }
    }

    // oko: śledzi kursor albo ostatni dotyk, płynnie wraca na środek, gdy miś zasypia
    const [tx, ty] = canLook ? lookTarget() : [0, 0];
    const ease = reduceMotion ? 1 : 0.18;
    eyeX += (tx - eyeX) * ease;
    eyeY += (ty - eyeY) * ease;
    eye.setAttribute("transform", `translate(${eyeX.toFixed(2)} ${eyeY.toFixed(2)})`);

    requestAnimationFrame(bearTick);
  }
  bearEl.dataset.phase = phase;
  requestAnimationFrame(bearTick);

  // Mysz: oko śledzi kursor. Dotyk: oko patrzy na ostatni dotyk i idzie za palcem.
  document.addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse") look = { x: e.clientX, y: e.clientY };
  }, { passive: true });
  const onLookTouch = (e) => { const t = e.touches[0] || e.changedTouches[0]; if (t) look = { x: t.clientX, y: t.clientY }; };
  document.addEventListener("touchstart", onLookTouch, { passive: true });
  document.addEventListener("touchmove", onLookTouch, { passive: true });

  /* --- 4. Kolor „Z” na tekście ------------------------------------------- */
  // Kolor losowy, ale nigdy ten sam dwa razy z rzędu
  let lastTint = "";
  function tint(el) {
    const colors = [...new Set(zzzColors())];
    const pool = colors.length > 1 ? colors.filter((c) => c !== lastTint) : colors;
    lastTint = pool[Math.floor(Math.random() * pool.length)];
    el.style.setProperty("--tint", lastTint);
    el.classList.add("is-tinted");
  }
  function untint(el) { el.classList.remove("is-tinted"); }

  // Kolor zmieniają tylko rzeczy klikalne (linki, data-tint). Zwykły tekst
  // (data-wake) tylko budzi misia, bez zmiany koloru.
  const tintEls = [...document.querySelectorAll("[data-tint]")];
  const wakeEls = [...document.querySelectorAll("[data-wake]")];
  const bearBody = bearEl.querySelector(".sleeper__body");

  // Mysz: hover na misiu albo na dowolnym tekście budzi misia
  for (const el of [...tintEls, ...wakeEls, bearBody]) {
    const tints = tintEls.includes(el);
    el.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse") return;
      wake();
      if (tints) tint(el);
    });
    el.addEventListener("pointerleave", (e) => {
      if (e.pointerType !== "mouse") return;
      if (tints && document.activeElement !== el) untint(el);
      sleepSoon();
    });
  }

  // Klawiatura: focus = to samo co hover (+ ramka z CSS). Tylko gdy focus przyszedł
  // z klawiatury: Safari na iOS daje linkowi focus (czasem też :focus-visible) po
  // tapnięciu albo przytrzymaniu, a blur już nie przychodzi, więc miś nie zasypiał.
  let lastInput = "mouse";
  document.addEventListener("keydown", () => { lastInput = "key"; }, true);
  document.addEventListener("pointerdown", (e) => { lastInput = e.pointerType; }, true);
  for (const el of tintEls) {
    if (!el.matches("a")) continue;
    el.addEventListener("focus", () => {
      if (lastInput !== "key" || !el.matches(":focus-visible")) return;
      wake(); tint(el);
    });
    el.addEventListener("blur", () => { untint(el); sleepSoon(); });
  }

  // Dotyk: tap (także przytrzymanie) w misia budzi go na ok. 3 s; tap w link barwi
  // go na chwilę. Przy dotyku miś zawsze ma licznik do snu, więc nie zostaje obudzony.
  bearBody.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse") return;
    wake(3000);
  });
  // przytrzymanie palca kończy się w iOS menu kontekstowym albo pointercancel:
  // liczymy 3 s od puszczenia
  for (const type of ["pointerup", "pointercancel"]) {
    document.addEventListener(type, (e) => {
      if (e.pointerType !== "mouse" && bearEl.dataset.state === "awake") wake(3000);
    });
  }
  for (const el of tintEls) {
    if (!el.matches("a")) continue;
    el.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse") return;
      tint(el);
      setTimeout(() => untint(el), 900);
    });
  }

  /* --- Start -------------------------------------------------------------- */
  placeAll(true);
  if (!reduceMotion) {
    // na starcie ekran jest pusty, „Z” wylatują znad głowy jedna po drugiej,
    // losowane z całej puli (4 z makiety + 13 nowych). 4 „Z” z makiety w HTML
    // zostają tylko dla wersji z ograniczonym ruchem (stoją jak w Figmie).
    for (const z of zs) { z.state = "gone"; z.el.classList.add("is-gone"); }
    scatterStart();
    zzzMode = "asleep";
    nextSpawnAt = performance.now() + ZZZ.firstSpawnMs;
  }
  root.classList.add("is-ready");
  startMotion();

  let resizeRaf = 0;
  window.addEventListener("resize", () => {
    cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => placeAll(reduceMotion));
  });

  reduceMotionQuery.addEventListener?.("change", (e) => {
    reduceMotion = e.matches;
    if (reduceMotion) {
      returnQueue = []; zzzMode = "asleep";
      for (const z of zs) { z.state = "fly"; z.grow = 1; z.el.classList.remove("is-gone"); }
      placeAll(true);
    }
    startMotion();
  });

  // Fonty zmieniają szerokość tekstu, ale nie położenie misia; mimo to
  // przeliczamy po załadowaniu, bo w pionie scena zależy od wysokości kontaktów.
  document.fonts?.ready.then(() => placeAll(reduceMotion));
})();
