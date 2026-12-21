/* ==========================================================================
   Nanulak — zaślepka, koncept 02 (śpiący miś, kolorowe „Z”)
   1. Status otwarte/zamknięte (pon.–pt. 7:00–17:30, czas Warszawy, bez świąt)
   2. Miś: śpi / budzi się (powieka, oko śledzi kursor, mruganie)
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

  // Skala makiety: szerokość misia / 1614 (CSS liczy ją z rozmiaru okna)
  function bearUnit() {
    const r = bearEl.getBoundingClientRect();
    return { u: r.width / 1614, rect: r };
  }

  function startPositions() {
    const W = window.innerWidth, H = window.innerHeight;
    const { u, rect } = bearUnit();
    const out = {};
    if (isLandscape()) {
      // ramka „Z” zaczepiona o misia: 415 w lewo od misia, 623 nad jego dołem
      const fx = rect.left - 415 * u;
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
  // Prosty placeholder budzenia (stany Asleep/Awake z Figmy). Docelową animację
  // Radka podpinamy tak, żeby słuchała tylko:
  //   - atrybutu data-state="asleep|awake" na .sleeper, albo
  //   - zdarzenia "sleeper:change" (detail.state) na .sleeper,
  // a w razie potrzeby zastępujemy zawartość .sleeper (SVG) własnym plikiem.
  // API: window.nanulakBear.wake() / .sleep() / .state
  const eyeWrap = bearEl.querySelector(".sleeper__eye-wrap");
  const eye = bearEl.querySelector(".sleeper__eye");
  let awake = false, sleepTimer = 0, blinkTimer = 0;

  function hideSomeZs() {
    // „parę Z znika”: dwie losowe z widocznych
    const pool = zs.slice().sort(() => Math.random() - 0.5).slice(0, 2);
    for (const z of pool) { z.hidden = true; z.el.classList.add("is-hidden"); }
  }
  function showAllZs() {
    for (const z of zs) { z.hidden = false; z.el.classList.remove("is-hidden"); }
  }

  function scheduleBlink() {
    clearTimeout(blinkTimer);
    if (!awake || reduceMotion) return;
    blinkTimer = setTimeout(() => {
      bearEl.classList.add("is-blinking");
      setTimeout(() => { bearEl.classList.remove("is-blinking"); scheduleBlink(); }, 150);
    }, 2200 + Math.random() * 2800);
  }

  function setState(next) {
    if (awake === next) return;
    awake = next;
    bearEl.dataset.state = awake ? "awake" : "asleep";
    if (awake) hideSomeZs(); else { showAllZs(); eyeWrap.style.transform = ""; }
    scheduleBlink();
    bearEl.dispatchEvent(new CustomEvent("sleeper:change", { detail: { state: bearEl.dataset.state } }));
  }

  function wake(ms) {
    clearTimeout(sleepTimer);
    setState(true);
    if (ms) sleepTimer = setTimeout(() => setState(false), ms);
  }
  function sleepSoon(delay = 160) {
    clearTimeout(sleepTimer);
    sleepTimer = setTimeout(() => setState(false), delay);
  }

  window.nanulakBear = {
    wake: (ms) => wake(ms),
    sleep: () => { clearTimeout(sleepTimer); setState(false); },
    get state() { return bearEl.dataset.state; },
    element: bearEl,
  };

  // Oko śledzi kursor (tylko gdy miś nie śpi)
  document.addEventListener("pointermove", (e) => {
    if (!awake || e.pointerType !== "mouse") return;
    const r = eye.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy) || 1;
    const MAX = 3; // jednostki SVG
    eyeWrap.style.transform = `translate(${(dx / d * MAX).toFixed(2)}px, ${(dy / d * MAX).toFixed(2)}px)`;
  }, { passive: true });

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
    scheduleBlink();
  });

  // Fonty zmieniają szerokość tekstu, ale nie położenie misia; mimo to
  // przeliczamy po załadowaniu, bo w pionie scena zależy od wysokości kontaktów.
  document.fonts?.ready.then(() => placeAll(reduceMotion));
})();
