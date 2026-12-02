/* SiNotch website: city, rain, reveals and the interactive island demo. */
(() => {
  "use strict";

  // ------------------------------------------------------------------ config
  const REPO = "SinuraWahalathanthri/SiNotch-download";
  const CONFIG = {
    version: "1.6.5",
    size: "70 MB",
    setup: `https://github.com/${REPO}/releases/latest/download/SiNotch-Setup.exe`,
    portable: `https://github.com/${REPO}/releases/latest/download/SiNotch-portable.zip`,
  };
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  function applyConfig() {
    $$("[data-download]").forEach((a) => (a.href = CONFIG.setup));
    $$("[data-portable]").forEach((a) => (a.href = CONFIG.portable));
    $$("[data-version]").forEach((e) => (e.textContent = CONFIG.version));
    $$("[data-size]").forEach((e) => (e.textContent = CONFIG.size));
  }
  applyConfig();

  // Pick up the newest release automatically (falls back silently to CONFIG).
  fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: "application/vnd.github+json" } })
    .then((r) => (r.ok ? r.json() : null))
    .then((rel) => {
      if (!rel) return;
      if (rel.tag_name) CONFIG.version = rel.tag_name.replace(/^v/i, "");
      const setup = (rel.assets || []).find((a) => /setup.*\.exe$/i.test(a.name));
      const zip = (rel.assets || []).find((a) => /\.zip$/i.test(a.name));
      if (setup) { CONFIG.setup = setup.browser_download_url; CONFIG.size = `${Math.round(setup.size / 1048576)} MB`; }
      if (zip) CONFIG.portable = zip.browser_download_url;
      applyConfig();
    })
    .catch(() => {});

  $("#year").textContent = new Date().getFullYear();

  // ------------------------------------------------------------------ seeded random
  function rng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ------------------------------------------------------------------ city skyline
  const NS = "http://www.w3.org/2000/svg";
  const CITY = {
    far:   { seed: 11, W: 1600, H: 600, minH: 180, maxH: 520, minW: 50, maxW: 120, fill: "#2a1966", win: 0.10, winSize: [4, 6], colors: ["#b9a2ff", "#ff9bd8"], winOpacity: 0.5 },
    mid:   { seed: 23, W: 1600, H: 500, minH: 140, maxH: 440, minW: 70, maxW: 150, fill: "#1b1046", win: 0.22, winSize: [6, 9], colors: ["#ffcf7a", "#ff8fd1", "#8ae9ff", "#c3a7ff"], neon: 0.25 },
    near:  { seed: 37, W: 1600, H: 330, minH: 90, maxH: 300, minW: 90, maxW: 210, fill: "#0e0724", win: 0.28, winSize: [8, 12], colors: ["#ffcf7a", "#ff7ac6", "#7ce6ff"], neon: 0.4 },
    wall:  { seed: 5, W: 1600, H: 600, minH: 160, maxH: 560, minW: 60, maxW: 160, fill: "#1a0b3a", win: 0.24, winSize: [7, 10], colors: ["#ffd27a", "#ff8fd1", "#8ae9ff"], neon: 0.3 },
    mid2:  { seed: 71, W: 1600, H: 500, minH: 150, maxH: 460, minW: 70, maxW: 150, fill: "#1b1046", win: 0.2, winSize: [6, 9], colors: ["#ffcf7a", "#ff8fd1", "#8ae9ff"], neon: 0.25 },
    near2: { seed: 83, W: 1600, H: 330, minH: 90, maxH: 300, minW: 90, maxW: 210, fill: "#0e0724", win: 0.26, winSize: [8, 12], colors: ["#ffcf7a", "#ff7ac6", "#7ce6ff"], neon: 0.4 },
  };
  const allWindows = [];

  function el(name, attrs, parent) {
    const n = document.createElementNS(NS, name);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  function buildCity(svg) {
    const c = CITY[svg.dataset.city];
    if (!c) return;
    const r = rng(c.seed);
    svg.setAttribute("viewBox", `0 0 ${c.W} ${c.H}`);
    svg.setAttribute("shape-rendering", "crispEdges");
    const g = el("g", {}, svg);
    const wins = el("g", {}, svg);
    let x = -20;
    while (x < c.W) {
      const w = Math.round(c.minW + r() * (c.maxW - c.minW));
      const h = Math.round(c.minH + r() * (c.maxH - c.minH));
      const top = c.H - h;
      el("rect", { x, y: top, width: w, height: h, fill: c.fill }, g);

      // rooftop details
      const roll = r();
      if (roll < 0.25) {
        const sw = Math.round(w * (0.4 + r() * 0.3)), sh = Math.round(14 + r() * 40);
        el("rect", { x: x + Math.round((w - sw) / 2), y: top - sh, width: sw, height: sh, fill: c.fill }, g);
        if (r() < 0.6) el("rect", { x: x + Math.round(w / 2) - 1, y: top - sh - 30, width: 2, height: 30, fill: c.fill }, g);
      } else if (roll < 0.45) {
        const tx = x + Math.round(w * (0.15 + r() * 0.5));
        el("rect", { x: tx, y: top - 22, width: 22, height: 14, fill: c.fill }, g);
        el("rect", { x: tx + 3, y: top - 8, width: 3, height: 8, fill: c.fill }, g);
        el("rect", { x: tx + 16, y: top - 8, width: 3, height: 8, fill: c.fill }, g);
      } else if (roll < 0.55) {
        el("rect", { x: x + w - 10, y: top - 40, width: 3, height: 40, fill: c.fill }, g);
        el("rect", { x: x + w - 12, y: top - 44, width: 7, height: 4, fill: "#ff4fb8", class: "beacon" }, g);
      }

      // neon strip
      if (c.neon && r() < c.neon) {
        const col = r() < 0.5 ? "#ff4fb8" : "#42d9ff";
        el("rect", { x: x + 6, y: top + 10 + Math.round(r() * 30), width: w - 12, height: 3, fill: col, opacity: 0.85, style: `filter:drop-shadow(0 0 6px ${col})` }, g);
      }

      // windows
      const [ws, gap] = c.winSize;
      const cols = Math.max(1, Math.floor((w - 12) / (ws + gap)));
      const rows = Math.floor((h - 26) / (ws + gap + 4));
      const ox = x + Math.round((w - cols * (ws + gap) + gap) / 2);
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          if (r() > c.win) continue;
          const color = c.colors[Math.floor(r() * c.colors.length)];
          const win = el("rect", {
            x: ox + col * (ws + gap), y: top + 18 + row * (ws + gap + 4), width: ws, height: Math.round(ws * 1.3),
            fill: color, opacity: c.winOpacity ?? (0.65 + r() * 0.35), class: "win",
          }, wins);
          if (r() < 0.15) win.classList.add("off");
          allWindows.push(win);
        }
      }
      x += w + Math.round(r() * 6);
    }
  }
  $$("svg[data-city]").forEach(buildCity);

  // windows switching on and off, like a living city
  if (!reduceMotion && allWindows.length) {
    setInterval(() => {
      if (document.hidden) return;
      for (let i = 0; i < 4; i++) allWindows[(Math.random() * allWindows.length) | 0].classList.toggle("off");
    }, 300);
  }

  // stars
  const stars = $("#stars");
  if (stars) {
    const r = rng(99);
    for (let i = 0; i < 90; i++) {
      const s = document.createElement("i");
      s.style.left = `${r() * 100}%`;
      s.style.top = `${r() * 100}%`;
      s.style.setProperty("--t", `${2 + r() * 4}s`);
      s.style.setProperty("--dl", `${-r() * 5}s`);
      if (r() < 0.15) { s.style.width = s.style.height = "3px"; }
      stars.appendChild(s);
    }
  }

  // ------------------------------------------------------------------ rain
  const canvas = $("#rain");
  if (canvas && !reduceMotion) {
    const ctx = canvas.getContext("2d");
    let drops = [], w = 0, h = 0, dpr = 1;
    const resize = () => {
      dpr = Math.min(1.5, devicePixelRatio || 1);
      w = innerWidth; h = innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(w / 9);
      drops = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, l: 8 + Math.random() * 16, v: 6 + Math.random() * 8, a: 0.15 + Math.random() * 0.35 }));
    };
    resize();
    addEventListener("resize", resize);
    const tick = () => {
      if (!document.hidden) {
        ctx.clearRect(0, 0, w, h);
        ctx.lineWidth = 1;
        for (const d of drops) {
          ctx.strokeStyle = `rgba(190,170,255,${d.a})`;
          ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - d.l * 0.18, d.y + d.l); ctx.stroke();
          d.y += d.v; d.x -= d.v * 0.18;
          if (d.y > h) { d.y = -20; d.x = Math.random() * (w + 60); }
        }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // ------------------------------------------------------------------ parallax + nav
  const nav = $("#nav");
  const far = $(".hero .city-far"), mid = $(".hero .city-mid"), near = $(".hero .city-near"), moon = $(".moon");
  let mx = 0, ticking = false;
  const parallax = () => {
    ticking = false;
    const y = scrollY;
    nav.classList.toggle("scrolled", y > 20);
    if (reduceMotion || y > innerHeight * 1.2) return;
    far.style.transform = `translate3d(${mx * -8}px, ${y * 0.32}px, 0)`;
    mid.style.transform = `translate3d(${mx * -16}px, ${y * 0.2}px, 0)`;
    near.style.transform = `translate3d(${mx * -28}px, ${y * 0.06}px, 0)`;
    moon.style.transform = `translate3d(${mx * -4}px, ${y * 0.45}px, 0)`;
  };
  const queue = () => { if (!ticking) { ticking = true; requestAnimationFrame(parallax); } };
  addEventListener("scroll", queue, { passive: true });
  addEventListener("pointermove", (e) => { mx = e.clientX / innerWidth - 0.5; queue(); }, { passive: true });
  parallax();

  // ------------------------------------------------------------------ reveal + counters
  const counters = new WeakSet();
  const animateCount = (elm) => {
    if (counters.has(elm)) return;
    counters.add(elm);
    const to = +elm.dataset.count, pre = elm.dataset.prefix || "", suf = elm.dataset.suffix || "";
    const dec = +(elm.dataset.decimals || 0);
    if (!to || reduceMotion) return;
    const t0 = performance.now();
    const step = (t) => {
      const p = Math.min(1, (t - t0) / 1200), e = 1 - Math.pow(1 - p, 3);
      elm.textContent = `${pre}${(to * e).toFixed(dec)}${suf}`;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      en.target.classList.add("in");
      $$("[data-count]", en.target).forEach(animateCount);
      io.unobserve(en.target);
    }
  }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  $$(".reveal").forEach((e) => io.observe(e));

  // pointer glow on cards
  $$(".card").forEach((card) => card.addEventListener("pointermove", (e) => {
    const b = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${e.clientX - b.left}px`);
    card.style.setProperty("--my", `${e.clientY - b.top}px`);
  }));

  // ------------------------------------------------------------------ calendars
  function buildCal(host) {
    if (!host) return;
    const today = new Date(), y = today.getFullYear(), m = today.getMonth();
    const first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate(), prevDays = new Date(y, m, 0).getDate();
    let html = ["S", "M", "T", "W", "T", "F", "S"].map((d) => `<span class="h">${d}</span>`).join("");
    for (let i = first - 1; i >= 0; i--) html += `<span class="o">${prevDays - i}</span>`;
    for (let d = 1; d <= days; d++) html += `<span${d === today.getDate() ? ' class="t"' : ""}>${d}</span>`;
    const filled = first + days, total = filled > 35 ? 42 : 35;
    for (let d = 1; d <= total - filled; d++) html += `<span class="o">${d}</span>`;
    host.innerHTML = html;
  }
  buildCal($("#calGrid"));
  buildCal($("#miniCal"));
  {
    const t = new Date();
    const left = $(".cal-left");
    if (left) {
      left.querySelector("small").textContent = t.toLocaleDateString("en-US", { weekday: "long" }).toUpperCase();
      left.querySelector("strong").textContent = t.getDate();
      left.querySelector("span").textContent = t.toLocaleDateString("en-US", { month: "long", year: "numeric" });
    }
    const cd = $(".c-date");
    if (cd) cd.textContent = `${t.toLocaleDateString("en-US", { weekday: "long" })} ${t.getDate()}`;
  }

  // ------------------------------------------------------------------ live numbers
  const live = () => {
    const rnd = (a, b) => a + Math.random() * (b - a);
    $$("[data-fps]").forEach((e) => (e.textContent = Math.round(rnd(138, 148))));
    $$("[data-cpu]").forEach((e) => (e.textContent = Math.round(rnd(28, 41))));
    $$("[data-gpu]").forEach((e) => (e.textContent = Math.round(rnd(86, 97))));
    $$("[data-down]").forEach((e) => (e.textContent = rnd(41, 56).toFixed(1)));
    $$("[data-up]").forEach((e) => (e.textContent = rnd(8, 11.5).toFixed(1)));
    $$("[data-ping]").forEach((e) => (e.textContent = Math.round(rnd(11, 19))));
  };
  if (!reduceMotion) setInterval(() => { if (!document.hidden) live(); }, 800);

  // ticking timer on the AI-agent pill (restarts with each 9 s animation loop)
  const aaTime = $(".aa-time");
  if (aaTime && !reduceMotion) {
    const t0 = performance.now();
    setInterval(() => {
      if (document.hidden) return;
      const secs = 134 + Math.floor(((performance.now() - t0) % 9000) / 1000);
      aaTime.textContent = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
    }, 1000);
  }

  // tab strip in the bento
  const strip = $$("#tabstrip span");
  if (strip.length) {
    let i = 0;
    strip[0].classList.add("on");
    if (!reduceMotion) setInterval(() => {
      if (document.hidden) return;
      strip[i].classList.remove("on");
      i = (i + 1) % strip.length;
      strip[i].classList.add("on");
    }, 1500);
  }

  // search and terminal card: types a query, shows what SiNotch would show
  const sdType = $(".sd-type"), sdOut = $(".sd-out");
  if (sdType && sdOut) {
    const demos = [
      { q: "pai", out: '<div><span class="ico-dot"></span>Paint<small>App</small></div><div><span class="ico-dot" style="opacity:.6"></span>Paint 3D<small>App</small></div>' },
      { q: "12*7+3", out: '<div><b>= 87</b><small>Enter to copy</small></div>' },
      { q: "> Get-Date -Format dddd", out: "<pre>PS C:\\Users\\you&gt; Get-Date -Format dddd\nTuesday</pre>" },
    ];
    let d = 0;
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    (async function loop() {
      for (;;) {
        const { q, out } = demos[d];
        sdOut.innerHTML = "";
        for (let i = 1; i <= q.length; i++) { sdType.textContent = q.slice(0, i); await sleep(reduceMotion ? 0 : 90); }
        await sleep(350);
        sdOut.innerHTML = out;
        await sleep(2600);
        d = (d + 1) % demos.length;
        while (document.hidden) await sleep(1500);
      }
    })();
  }

  // lyrics card: the highlighted line moves through the song
  const lyr = $(".lyrics-demo");
  if (lyr && !reduceMotion) {
    const lines = ["City lights are fading slow", "Hold on to the afterglow", "We were never letting go", "Dancing where the rivers flow", "Every road will lead us home"];
    let k = 1;
    setInterval(() => {
      if (document.hidden) return;
      k = (k + 1) % lines.length;
      const spans = lyr.querySelectorAll("span");
      [k - 1, k, k + 1].forEach((n, i) => { spans[i].textContent = lines[(n + lines.length) % lines.length]; });
      spans[1].animate([{ opacity: 0.3, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 420, easing: "ease-out" });
    }, 2200);
  }

  // ------------------------------------------------------------------ island demo
  const screen = $("#screen"), island = $("#island"), cursor = $("#fakeCursor"), file = $("#deskFile");
  if (!screen || !island) return;
  const TITLES = { media: "Now Playing", shelf: "Shelf", volume: "Volume Mixer", calendar: "Calendar", clipboard: "Clipboard", network: "Network", stats: "Performance" };
  const chips = $$(".pill-chip");
  const ORDER = ["media", "shelf", "volume", "calendar", "clipboard", "network", "gaming"];

  const setState = (s) => (island.dataset.state = s);
  const setMode = (m) => (island.dataset.mode = m);
  function setTab(tab) {
    $$(".tabs button", island).forEach((b) => b.classList.toggle("on", b.dataset.tab === tab));
    $$(".pane", island).forEach((p) => p.classList.toggle("on", p.dataset.pane === tab));
    $("#xTitle").textContent = TITLES[tab] || "";
  }
  function setChip(scene) { chips.forEach((c) => c.classList.toggle("on", c.dataset.scene === scene)); }
  setTab("media");

  // fake cursor helpers (positions in % of the screen)
  const pctOf = (elm, dx = 0.5, dy = 0.5) => {
    const s = screen.getBoundingClientRect(), b = elm.getBoundingClientRect();
    return [((b.left + b.width * dx - s.left) / s.width) * 100, ((b.top + b.height * dy - s.top) / s.height) * 100];
  };
  const moveCursor = (x, y) => { cursor.classList.add("show"); cursor.style.left = `${x}%`; cursor.style.top = `${y}%`; };

  let runId = 0;
  const sleep = (ms, id) => new Promise((res, rej) => setTimeout(() => (id === runId ? res() : rej(new Error("cancel"))), ms));

  const shelfCount = $('[data-pane="shelf"] .pane-head b', island);
  function reset() {
    screen.dataset.scene = "";
    island.classList.remove("shelf-added");
    shelfCount.textContent = "4 items";
    file.classList.remove("show", "drag");
    file.style.left = ""; file.style.top = "";
    setMode("media");
  }

  async function play(scene, id) {
    setChip(scene);
    reset();
    if (scene === "media") {
      setState("compact"); setTab("media");
      moveCursor(64, 72);
      await sleep(1500, id);
      moveCursor(50, 3.5);
      await sleep(1000, id);
      setState("peek");
      await sleep(2600, id);
      setState("expanded");
      await sleep(3000, id);
    } else if (scene === "shelf") {
      setState("compact"); setMode("normal");
      file.classList.add("show");
      moveCursor(15, 54);
      await sleep(1300, id);
      file.classList.add("drag");
      file.style.left = "46%"; file.style.top = "4%";
      moveCursor(50, 8);
      await sleep(500, id);
      setState("dragpeek");
      await sleep(700, id);
      setState("drop");
      await sleep(1500, id);
      file.classList.remove("show");
      island.classList.add("shelf-added");
      shelfCount.textContent = "5 items";
      setTab("shelf"); setState("expanded");
      await sleep(3200, id);
    } else if (scene === "gaming") {
      setState("compact");
      screen.dataset.scene = "gaming";
      cursor.classList.remove("show");
      setMode("game");
      await sleep(4500, id);
    } else {
      // a tab of the expanded island
      const tab = scene;
      if (island.dataset.state !== "expanded") {
        setState("compact"); setMode("media");
        moveCursor(50, 3.5);
        await sleep(900, id);
        setState("expanded");
        await sleep(700, id);
      }
      const btn = $(`.tabs button[data-tab="${tab}"]`, island);
      const [x, y] = pctOf(btn);
      moveCursor(x, y);
      await sleep(900, id);
      setTab(tab);
      await sleep(2800, id);
    }
  }

  async function autoplay(from = 0) {
    const id = ++runId;
    screen.classList.remove("user");
    let i = from;
    try {
      for (;;) {
        await play(ORDER[i], id);
        i = (i + 1) % ORDER.length;
        if (ORDER[i] !== "shelf" && ORDER[i] !== "gaming" && ORDER[i] !== "media") continue;
        setState("compact"); setMode("media");
        await sleep(900, id);
      }
    } catch { /* cancelled */ }
  }

  // run only while visible
  let visible = false, idleTimer = 0, current = 0;
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !screen.classList.contains("user")) autoplay(current);
    else if (!visible) runId++;
  }, { threshold: 0.35 }).observe(screen);

  // ---- user interaction takes over, autoplay resumes after a pause
  function takeOver() {
    runId++;
    screen.classList.add("user");
    cursor.classList.remove("show");
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => { if (visible) { reset(); setState("compact"); autoplay(0); } }, 9000);
  }

  let leaveTimer = 0;
  island.addEventListener("pointerenter", () => {
    takeOver();
    clearTimeout(leaveTimer);
    if (screen.dataset.scene === "gaming") reset();
    if (island.dataset.state === "compact") setState("peek");
  });
  island.addEventListener("pointerleave", () => {
    takeOver();
    leaveTimer = setTimeout(() => { setState("compact"); setMode("media"); }, 450);
  });
  island.addEventListener("click", (e) => {
    takeOver();
    const tabBtn = e.target.closest(".tabs button");
    if (tabBtn) { setTab(tabBtn.dataset.tab); setChip(tabBtn.dataset.tab); return; }
    if (island.dataset.state !== "expanded") setState("expanded");
  });
  island.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); takeOver(); setState(island.dataset.state === "expanded" ? "compact" : "expanded"); }
  });

  chips.forEach((chip, i) => chip.addEventListener("click", async () => {
    takeOver();
    const id = ++runId;
    current = i;
    try { await play(chip.dataset.scene, id); } catch { /* replaced */ }
  }));
})();

// Home tab demo: the event editor's mini month (December 2026, today = 1st)
(() => {
  const grid = document.getElementById("hmGrid");
  if (!grid) return;
  const html = ["S", "M", "T", "W", "T", "F", "S"].map((d) => `<span class="dow">${d}</span>`);
  const first = new Date(2026, 11, 1).getDay();
  for (let i = 0; i < 35; i++) {
    const day = i - first + 1;
    if (day < 1) html.push(`<span class="out">${30 + day}</span>`);
    else if (day > 31) html.push(`<span class="out">${day - 31}</span>`);
    else html.push(`<span${day === 1 ? ' class="sel"' : ""}>${day}</span>`);
  }
  grid.innerHTML = html.join("");
})();

// Community: supporters, downloads (shown once there are enough) and feedback.
(() => {
  const SHOW_DOWNLOADS_FROM = 100; // the download count appears on the site once it reaches this
  const $ = (s) => document.querySelector(s);
  const fmt = (n) => Number(n).toLocaleString("en-US");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let stored = {};
  try { stored = JSON.parse(localStorage.getItem("sinotch-community") || "{}"); } catch {}
  const remember = (k, v) => { stored[k] = v; try { localStorage.setItem("sinotch-community", JSON.stringify(stored)); } catch {} };

  // Count up from zero the first time a number scrolls into view.
  function countUp(el, to) {
    if (!el) return;
    const from = +(el.dataset.shown || 0);
    el.dataset.shown = to;
    if (reduce || !("IntersectionObserver" in window)) { el.textContent = fmt(to); return; }
    const run = () => {
      const t0 = performance.now(), dur = Math.min(2200, 900 + Math.log10(to + 1) * 450);
      const step = (t) => {
        const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
        el.textContent = fmt(Math.round(from + (to - from) * e));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    if (el.dataset.seen) return run();
    const io = new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting)) { io.disconnect(); el.dataset.seen = 1; run(); } }, { threshold: 0.4 });
    io.observe(el);
  }

  function showSupporters(n) {
    if (n == null) return;
    countUp($("#supCount"), n);
    $("#supLabel").textContent = n === 1 ? "supporter so far" : n === 0 ? "supporters so far. Be the first!" : "supporters so far";
  }

  function showDownloads(n) {
    if (n == null || n < SHOW_DOWNLOADS_FROM) return;
    $("#dlStat").hidden = false;
    countUp($("#dlCount"), n);
    document.querySelectorAll("[data-dl-hero]").forEach((e) => (e.hidden = false));
    document.querySelectorAll("[data-dl-num]").forEach((e) => (e.textContent = fmt(n)));
  }

  fetch("/api/stats").then((r) => (r.ok ? r.json() : null)).then((d) => {
    if (!d) return;
    showSupporters(d.supporters);
    showDownloads(d.downloads);
  }).catch(() => {});

  // Support button: one per visitor (the server also counts each visitor once).
  const btn = $("#supportBtn");
  const markSupported = () => {
    btn.classList.add("done");
    btn.querySelector("span").textContent = "You're a supporter. Thank you!";
    btn.disabled = true;
  };
  if (stored.supported) markSupported();
  btn?.addEventListener("click", async () => {
    if (stored.supported) return;
    btn.classList.add("pop");
    try {
      const r = await fetch("/api/support", { method: "POST" });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "error");
      remember("supported", true);
      markSupported();
      showSupporters(d.supporters);
    } catch {
      $("#supNote").textContent = "Couldn't save that right now. Please try again in a bit.";
    }
  });

  // Feedback form
  const form = $("#fbForm"), status = $("#fbStatus");
  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    status.className = "cm-status";
    if ((data.message || "").trim().length < 3) { status.textContent = "Please write a little more."; status.classList.add("err"); return; }
    const send = form.querySelector("button[type=submit]");
    send.disabled = true;
    status.textContent = "Sending...";
    try {
      const r = await fetch("/api/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Something went wrong. Please try again.");
      form.reset();
      status.textContent = "Thank you! Your feedback is on its way to me.";
      status.classList.add("ok");
    } catch (err) {
      status.textContent = err.message;
      status.classList.add("err");
    } finally { send.disabled = false; }
  });
})();

// SiNotch Pro: pick a pass, then request a key (lands in the admin inbox)
(() => {
  const form = document.getElementById("proForm");
  if (!form) return;
  const status = document.getElementById("proStatus");
  document.querySelectorAll("[data-pick]").forEach((b) => b.addEventListener("click", () => {
    const r = form.querySelector(`input[name=plan][value="${b.dataset.pick}"]`);
    if (r) r.checked = true;
    form.scrollIntoView({ behavior: "smooth", block: "start" });
    form.classList.remove("flash"); void form.offsetWidth; form.classList.add("flash");
    setTimeout(() => form.querySelector("input[name=email]")?.focus({ preventScroll: true }), 500);
  }));
  // The request goes to WhatsApp as a ready-written message; a copy also lands in the admin inbox.
  const WHATSAPP = "94766133230";
  const PLANS = { trial: "Free trial (7 days, $0)", "7d": "7 days ($1.99)", "30d": "30 days ($2.99)", lifetime: "Lifetime ($6.99)" };
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    data.kind = "pro";
    status.className = "cm-status";
    if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) { status.textContent = "That email doesn't look right. Fix it or leave it empty."; status.classList.add("err"); return; }
    if (data.website) return; // bots fill the hidden field
    const lines = ["Hi! I'd like a SiNotch Pro key.", "Pass: " + (PLANS[data.plan] || data.plan)];
    if (data.name) lines.push("Name: " + data.name.trim());
    if (data.email) lines.push("Email: " + data.email.trim());
    if (data.message) lines.push("", data.message.trim());
    const url = "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(lines.join("\n"));
    // Open straight from the click so the browser doesn't block it ("noopener" would make open() return null).
    const w = window.open(url, "_blank");
    if (w) w.opener = null; else location.href = url;
    fetch("/api/feedback", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }).catch(() => {});
    status.textContent = "WhatsApp is opening with your request. Just press Send.";
    status.classList.add("ok");
  });
})();
