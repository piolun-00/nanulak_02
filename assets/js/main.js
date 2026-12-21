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

  /* --- 3. „Z” (dane) ------------------------------------------------------ */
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
  const zEls = [...document.querySelectorAll(".zzz__z")];
  const zs = zEls.map((el) => ({
    el,
    id: el.dataset.z,
    color: el.dataset.color,
    x: 0, y: 0, w: 0, h: 0,
    vx: 0, vy: 0,        // własny tor (stała prędkość, odbicia od krawędzi)
    ex: 0, ey: 0,        // odepchnięcie palcem, wygasa
    phase: Math.random() * Math.PI * 2,
    spin: 0.35 + Math.random() * 0.3,
    hidden: false,
  }));

  const isLandscape = () =>
    window.matchMedia("(min-width: 1000px) and (min-aspect-ratio: 1/1) and (min-height: 567px)").matches;

  // Skala makiety: szerokość ramki misia / 609 (CSS liczy ją z rozmiaru okna)
  function bearUnit() {
    const r = bearEl.getBoundingClientRect();
    return { u: r.width / 609, rect: r };
  }

  function startPositions() {
    const W = window.innerWidth, H = window.innerHeight;
    const { u, rect } = bearUnit();
    const out = {};
    if (isLandscape()) {
      // ramka „Z” zaczepiona o misia: 416 w lewo od ramki misia, 623 nad jego dołem
      const fx = rect.left - 416 * u;
      const fy = rect.bottom - 623 * u;
      for (const id of Z_IDS) {
        out[id] = {
          x: fx + Z_DESKTOP[id][0] * u, y: fy + Z_DESKTOP[id][1] * u,
          w: Z_SIZE[id][0] * u, h: Z_SIZE[id][1] * u,
        };
      }
    } else {
      const L = W < 600 ? PORTRAIT.mobile : PORTRAIT.tablet;
      const k = Math.min(1.2, Math.max(0.5, 0.6 + (W - 390) * 0.001095));
      for (const id of Z_IDS) {
        const n = L.nodes[id];
        const dx = L.frame[0] + n[0] + Z_OFFSET[id][0] * L.k;
        const dy = L.frame[1] + n[1] + Z_OFFSET[id][1] * L.k;
        out[id] = {
          x: (dx / L.w) * W, y: (dy / L.h) * H,
          w: Z_SIZE[id][0] * k, h: Z_SIZE[id][1] * k,
        };
      }
    }
    return out;
  }

  function placeAll(reset) {
    const W = window.innerWidth, H = window.innerHeight;
    const start = startPositions();
    for (const z of zs) {
      const s = start[z.id];
      if (reset) { z.x = s.x; z.y = s.y; }
      z.w = s.w; z.h = s.h;
      z.el.style.width = `${z.w.toFixed(1)}px`;
      z.x = Math.min(Math.max(z.x, 0), Math.max(0, W - z.w));
      z.y = Math.min(Math.max(z.y, 0), Math.max(0, H - z.h));
    }
    render(performance.now());
  }

  function randomVelocities() {
    for (const z of zs) {
      const a = Math.random() * Math.PI * 2;
      const speed = 22 + Math.random() * 18; // px/s, spokojny lot
      z.vx = Math.cos(a) * speed;
      z.vy = Math.sin(a) * speed;
    }
  }

  function render(t) {
    for (const z of zs) {
      const rot = reduceMotion ? 0 : Math.sin(t / 1000 * z.spin + z.phase) * 5;
      z.el.style.transform = `translate3d(${z.x.toFixed(1)}px, ${z.y.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg)`;
    }
  }

  let last = 0, rafId = 0;
  function tick(t) {
    const dt = Math.min(0.05, (t - (last || t)) / 1000);
    last = t;
    const W = window.innerWidth, H = window.innerHeight;
    const damp = Math.exp(-dt * 2.2);
    for (const z of zs) {
      z.x += (z.vx + z.ex) * dt;
      z.y += (z.vy + z.ey) * dt;
      z.ex *= damp; z.ey *= damp;
      // odbicie od krawędzi ekranu
      if (z.x < 0) { z.x = 0; z.vx = Math.abs(z.vx); z.ex = Math.abs(z.ex); }
      else if (z.x + z.w > W) { z.x = Math.max(0, W - z.w); z.vx = -Math.abs(z.vx); z.ex = -Math.abs(z.ex); }
      if (z.y < 0) { z.y = 0; z.vy = Math.abs(z.vy); z.ey = Math.abs(z.ey); }
      else if (z.y + z.h > H) { z.y = Math.max(0, H - z.h); z.vy = -Math.abs(z.vy); z.ey = -Math.abs(z.ey); }
    }
    render(t);
    rafId = requestAnimationFrame(tick);
  }

  function startMotion() {
    cancelAnimationFrame(rafId);
    last = 0;
    if (!reduceMotion) rafId = requestAnimationFrame(tick);
  }

  // Dotyk: „Z” uciekają spod palca i wracają na swój tor
  function pushFrom(px, py) {
    if (reduceMotion) return;
    for (const z of zs) {
      const cx = z.x + z.w / 2, cy = z.y + z.h / 2;
      const dx = cx - px, dy = cy - py;
      const d = Math.hypot(dx, dy) || 1;
      const R = Math.max(z.w, z.h) / 2 + 70;
      if (d < R) {
        const f = 700 * (1 - d / R) + 120;
        z.ex += (dx / d) * f * 0.35;
        z.ey += (dy / d) * f * 0.35;
        const e = Math.hypot(z.ex, z.ey), MAX = 900;
        if (e > MAX) { z.ex *= MAX / e; z.ey *= MAX / e; }
      }
    }
  }

  const onTouch = (e) => { for (const t of e.changedTouches) pushFrom(t.clientX, t.clientY); };
  document.addEventListener("touchstart", onTouch, { passive: true });
  document.addEventListener("touchmove", onTouch, { passive: true });

  const visibleZs = () => zs.filter((z) => !z.hidden);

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
  const FALL_ZZZ_BACK = 80; // „Z” wracają, gdy oko się zamknie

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
  function setRig(scale, y) {
    if (scale === 1 && y === 0) { rig.removeAttribute("transform"); return; }
    rig.setAttribute("transform",
      `translate(0 ${y.toFixed(2)}) translate(${CENTER_X} ${CENTER_Y}) scale(1 ${scale.toFixed(4)}) translate(${-CENTER_X} ${-CENTER_Y})`);
  }

  function hideSomeZs() {
    // „parę Z znika”: dwie losowe
    const pool = zs.slice().sort(() => Math.random() - 0.5).slice(0, 2);
    for (const z of pool) { z.hidden = true; z.el.classList.add("is-hidden"); }
  }
  function showAllZs() {
    for (const z of zs) { z.hidden = false; z.el.classList.remove("is-hidden"); }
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
      hideSomeZs();
      enter(reduceMotion ? "awake" : "waking");
    } else if (phase === "falling") {
      // jeszcze nie zasnął: wraca do „awake” od bieżącej powieki
      if (!zs.some((z) => z.hidden)) hideSomeZs();
      setRig(1, 0);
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
      if (wantAwake) { wake(); t = 0; }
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
      // powieka dojeżdża do otwartej (np. po powrocie z przerwanego zasypiania)
      setLid(lidY + (LID_OPEN - lidY) * Math.min(1, (reduceMotion ? 1 : 0.2)));
      if (!wantAwake) {
        fallFromLid = lidY;
        enter(reduceMotion ? "resting" : "falling", now);
        if (reduceMotion) { setLid(0); showAllZs(); }
      }
    } else if (phase === "falling") {
      const p = Math.min(100, t / FALL_MS * 100);
      setFrame("b00");
      setRig(track(FALL_SCALE, p), track(FALL_Y, p));
      // powieka: z otwartej do zamkniętej; gdy startowała niżej, skracamy drogę
      const v = track(FALL_LID, p) / 6.5; // 0 → 1
      setLid(fallFromLid + (0 - fallFromLid) * v);
      if (p >= FALL_ZZZ_BACK && zs.some((z) => z.hidden)) showAllZs();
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
  function tint(el) {
    const pool = visibleZs();
    const z = pool[Math.floor(Math.random() * pool.length)] || zs[0];
    el.style.setProperty("--tint", z.color);
    el.classList.add("is-tinted");
  }
  function untint(el) { el.classList.remove("is-tinted"); }

  const tintEls = [...document.querySelectorAll("[data-tint]")];
  const bearBody = bearEl.querySelector(".sleeper__body");

  // Mysz: hover na misiu albo na dowolnym tekście budzi misia
  for (const el of [...tintEls, bearBody]) {
    el.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse") return;
      wake();
      if (el !== bearBody) tint(el);
    });
    el.addEventListener("pointerleave", (e) => {
      if (e.pointerType !== "mouse") return;
      if (el !== bearBody && document.activeElement !== el) untint(el);
      sleepSoon();
    });
  }

  // Klawiatura: focus = to samo co hover (+ ramka z CSS)
  for (const el of tintEls) {
    if (!el.matches("a")) continue;
    el.addEventListener("focus", () => { if (el.matches(":focus-visible")) { wake(); tint(el); } });
    el.addEventListener("blur", () => { untint(el); sleepSoon(); });
  }

  // Dotyk: tap w misia budzi go na ok. 3 s; tap w link barwi go na chwilę
  bearBody.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse") return;
    wake(3000);
  });
  for (const el of tintEls) {
    if (!el.matches("a")) continue;
    el.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse") return;
      tint(el);
      setTimeout(() => untint(el), 900);
    });
  }

  /* --- Start -------------------------------------------------------------- */
  randomVelocities();
  placeAll(true);
  root.classList.add("is-ready");
  startMotion();

  let resizeRaf = 0;
  window.addEventListener("resize", () => {
    cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => placeAll(reduceMotion));
  });

  reduceMotionQuery.addEventListener?.("change", (e) => {
    reduceMotion = e.matches;
    if (reduceMotion) placeAll(true);
    startMotion();
  });

  // Fonty zmieniają szerokość tekstu, ale nie położenie misia; mimo to
  // przeliczamy po załadowaniu, bo w pionie scena zależy od wysokości kontaktów.
  document.fonts?.ready.then(() => placeAll(reduceMotion));
})();
