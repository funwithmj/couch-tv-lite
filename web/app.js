"use strict";
/* Couch TV Lite. On the TV it uses Couch TV's native bridge (window.TVOS) for real apps and
   Continue Watching. In a browser it shows sample data instead. Look from Couch TV (MIT, (c) 2026 Seagey). */
const $ = s => document.querySelector(s);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const icon = (cls, d) => { const e = el("div", cls); e.innerHTML = svg(d); return e; };
const I = {
  film: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M8 5l-2 5M14 5l-2 5M19 5l-2 5"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M9 9h.01M15 15h.01M12 12h.01"/>',
  sliders: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  grid: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2 2M16.400 16.400l2 2M18.400 5.600l-2 2M7.600 16.400l-2 2"/>'
};
const CFG = Object.assign({ city: "", fahrenheit: true, idleAfterSeconds: 120 }, window.LITE_SETTINGS);
const json = (s, fallback) => { try { return JSON.parse(s) || fallback; } catch (e) { return fallback; } };

/* ---------- the TV, or a stand-in for the browser ---------- */
const TVOS = window.TVOS;
const REAL = !!TVOS;
const sample = {
  apps: [["Nova", "#2457d6"], ["Lumen", "#b8245f"], ["Orbit", "#5b35b5"], ["Tubebox", "#c8321e"], ["Wavecast", "#12805c"], ["Arcade", "#a8610a"], ["Photos", "#386b8f"], ["Radio", "#8a3d9e"]].map(([label, bg]) => ({ package: label, label, bg })),
  next: [["Harbor Lights", "Nova", .62], ["Low Orbit", "Orbit", .8], ["The Slow Bake", "Tubebox", .15], ["Tidewater", "Nova", .45]].map(([title, name, progress]) => ({ id: title, title, progress, app: { name } }))
};
const tv = {
  apps: () => REAL ? json(TVOS.apps(), []) : sample.apps,
  next: () => REAL ? json(TVOS.watchNext(), []) : sample.next,
  launch: a => { if (REAL) { if (!TVOS.launch(a.package)) toast("Couldn't open " + a.label); } else toast(`On your TV this opens ${a.label}`); },
  resume: w => { if (REAL) { if (!TVOS.openWatchNext(w.id)) toast("Couldn't open that"); } else toast(`On your TV this resumes ${w.title}`); },
  dismiss: w => { if (REAL) TVOS.dismissWatchNext(w.id, w.package || "", w.title); else sample.next = sample.next.filter(x => x !== w); },
  inputs: () => REAL ? json(TVOS.tvInputs(), []) : [],
  sleepLeft: () => REAL ? TVOS.getSleepRemainingMinutes() : Math.max(0, Math.ceil((demoSleep - Date.now()) / 60000)),
  sleep: m => { if (REAL) TVOS.setSleepTimer(m); else demoSleep = m ? Date.now() + m * 60000 : 0; },
  settings: which => { if (!REAL) toast("On your TV this opens " + which + " settings"); else if (which === "TV") TVOS.openSettings(); else TVOS.openSettingsScreen(which.toLowerCase()); }
};
let demoSleep = 0;

/* ---------- saved on this TV ---------- */
const KEY = "couchtvlite.v3";
const state = { seen: [], list: [], pinned: [], scene: "night", lite: false, after: CFG.idleAfterSeconds };
Object.assign(state, json(localStorage.getItem(KEY), {}));
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} };
const film = id => FILMS.find(f => f.id === id);
const toggle = (arr, id) => arr.includes(id) ? arr.filter(x => x !== id) : [...arr, id];

/* ---------- artwork: your shows' own pictures, or a drawn cover ---------- */
const hueOf = s => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);
function cover(name) {
  const c = el("canvas"); c.width = 640; c.height = 360;
  const g = c.getContext("2d"), h = hueOf(name);
  let seed = h * 977 + name.length;
  const r = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const sky = g.createLinearGradient(0, 0, 640, 360);
  sky.addColorStop(0, `hsl(${h},55%,16%)`); sky.addColorStop(1, `hsl(${(h + 50) % 360},60%,42%)`);
  g.fillStyle = sky; g.fillRect(0, 0, 640, 360);
  for (let i = 0; i < 5; i++) { const x = r() * 640, y = r() * 260, rad = 60 + r() * 160, o = g.createRadialGradient(x, y, 0, x, y, rad); o.addColorStop(0, `hsla(${(h + i * 35) % 360},90%,70%,.35)`); o.addColorStop(1, "transparent"); g.fillStyle = o; g.fillRect(0, 0, 640, 360); }
  return c;
}
function card(item) {
  const e = el("div", "tile card"), clip = el("div", "clip");
  const art = item.backdrop ? el("img") : cover(item.name);
  if (item.backdrop) { art.crossOrigin = "anonymous"; art.onerror = () => art.replaceWith(cover(item.name)); art.src = item.backdrop + "?w=660"; }
  clip.append(art, el("div", "veil")); e.append(clip, el("div", "name", item.name));
  if (item.progress) { const b = el("div", "bar"), i = el("i"); i.style.width = item.progress * 100 + "%"; b.append(i); e.append(b); }
  e.style.setProperty("--glow", `hsla(${hueOf(item.name)},90%,65%,.5)`);
  return e;
}
function appTile(a) {
  const e = el("div", "tile app");
  const bg = a.bg || `hsl(${hueOf(a.label)},45%,30%)`; e.style.background = bg; e.style.setProperty("--glow", bg);
  if (REAL) {
    const img = el("img"); img.alt = a.label;
    img.onerror = () => { img.remove(); e.textContent = a.label; };
    img.src = `http://tvos.invalid/${a.hasBanner ? "banner" : "icon"}/${a.package}`;
    if (!a.hasBanner) img.style.objectFit = "contain";
    e.append(img);
  } else e.textContent = a.label;
  return e;
}

/* ---------- home: row 0 buttons, 1 Continue watching, 2 dock, 3+ films ---------- */
let rows = [], row = 2, col = [], focusEl = null, apps = [];
const nextItems = () => tv.next().map(w => ({ kind: "next", w, name: w.title, progress: w.progress, backdrop: w.backdrop, app: (w.app && w.app.name) || "", ep: w.episode_title || "" }));
const filmItem = f => ({ kind: "film", f, name: f.name });

function build() {
  apps = tv.apps();
  const rank = a => { const i = state.pinned.indexOf(a.package); return i < 0 ? 99 : i; };
  apps = apps.slice().sort((a, b) => rank(a) - rank(b) || a.label.localeCompare(b.label));
  const browse = $("#browse"), tools = $("#tools");
  browse.textContent = ""; tools.textContent = "";
  rows = [{ items: [["picker", I.film, "Find a movie"], ["surprise", I.dice, "Surprise me"], ["panel", I.sliders, "Quick panel"]].map(([kind, d, name]) => { const b = icon("round glass", d); tools.append(b); return { el: b, kind, name }; }) }];

  const addRow = (title, list, y) => {
    const r = el("div", "row"), track = el("div", "track"); r.style.top = y + "px"; r.append(el("h2", "", title), track); browse.append(r);
    const items = list.map(it => { const c = card(it); track.append(c); return Object.assign({ el: c }, it); });
    rows.push({ items, el: r, track, y, step: 362 });
    if (!items.length) r.style.display = "none";
  };
  addRow("Continue watching", nextItems(), 620);

  const dr = el("div", "dockrow"), dock = el("div", "glass"); dock.id = "dock"; dr.style.top = "884px"; dr.append(dock); browse.append(dr);
  const items = apps.slice(0, 6).map(a => { const t = appTile(a); dock.append(t); return { el: t, kind: "app", a, name: a.label }; });
  for (const [kind, d] of [["all", I.grid], ["settings", I.gear]]) { const t = icon("tile app small", d); dock.append(t); items.push({ el: t, kind }); }
  rows.push({ items, el: dr, y: 884 });

  const unseen = FILMS.filter(f => !state.seen.includes(f.id));
  const day = Math.floor(Date.now() / 864e5);
  const mix = list => list.slice().sort((a, b) => (hueOf(a.name + day) - hueOf(b.name + day))).slice(0, 12).map(filmItem);
  [["My list", state.list.map(film).filter(Boolean).map(filmItem)],
   ["Under 100 minutes", mix(unseen.filter(f => f.mins <= 100))],
   ["Easy Sunday afternoon", mix(unseen.filter(f => f.tone === "Light" && f.mins > 100))],
   ["Edge of your seat", mix(unseen.filter(f => f.tone === "Tense"))]]
    .filter(([, l]) => l.length).forEach(([t, l], i) => addRow(t, l, 1160 + i * 300));

  rows.forEach((r, i) => {
    col[i] = Math.max(0, Math.min(col[i] || 0, r.items.length - 1));
    r.items.forEach((it, j) => it.el.onclick = () => { if (row === i && col[i] === j) select(); else { row = i; col[i] = j; focus(); } });
  });
}
function focus() {
  if (!rows[row] || !rows[row].items.length) row = 2;
  const r = rows[row], it = r.items[col[row]];
  if (focusEl) focusEl.classList.remove("focus");
  focusEl = it.el; focusEl.classList.add("focus");
  const deep = row >= 3;
  $("#browse").style.transform = `translateY(${deep ? 640 - r.y : 0}px)`;
  $("#stage").classList.toggle("deep", deep);
  rows.forEach((x, i) => { if (x.el) x.el.style.opacity = deep && i < row ? 0 : 1; });
  if (r.track) r.track.style.transform = `translateX(${-Math.max(0, col[row] - 3) * r.step}px)`;
  const n = r.items.length;
  it.el.style.setProperty("--ry", state.lite || n < 2 ? "0deg" : (col[row] / (n - 1) - .5) * -8 + "deg");
  backdrop(it);
}

/* ---------- ambient backdrop ---------- */
let front = 0, shown = "", artTimer = 0;
function backdrop(it) {
  clearTimeout(artTimer);
  const isTitle = it.kind === "next" || it.kind === "film";
  const info = $("#info"); info.classList.toggle("on", isTitle);
  $(".clockwrap").style.opacity = isTitle ? 0 : "";
  $("#sfg").style.opacity = isTitle ? 0 : "";
  if (isTitle) {
    info.textContent = "";
    const line = it.kind === "film" ? `${it.f.year} · about ${it.f.mins} min · ${it.f.genres.join(", ")}` : [it.app, it.ep, it.progress ? Math.round(it.progress * 100) + "% watched" : ""].filter(Boolean).join(" · ");
    info.append(el("h1", "", it.name), el("p", "", line));
  }
  artTimer = setTimeout(() => {
    const key = isTitle ? it.name : "";
    if (key === shown) return;
    shown = key;
    const layers = [$("#artA"), $("#artB")];
    if (!key) return layers.forEach(l => l.classList.remove("on"));
    front ^= 1;
    const c = layers[front], g = c.getContext("2d");
    const show = src => { g.drawImage(src, 0, 0, 640, 360); c.classList.add("on"); layers[front ^ 1].classList.remove("on"); };
    if (!it.backdrop) return show(cover(it.name));
    const img = new Image(); img.crossOrigin = "anonymous";
    img.onload = () => { if (shown === key) show(img); };
    img.onerror = () => { if (shown === key) show(cover(it.name)); };
    img.src = it.backdrop + "?w=1280";
  }, 140);
}

/* ---------- toast and menu ---------- */
let toastTimer;
function toast(m) { const t = $("#toast"); t.textContent = m; t.classList.add("on"); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("on"), 2600); }
let menu = null;
function openMenu(title, options) {
  const host = $("#menu"), box = el("div", "box glass"); host.textContent = ""; box.append(el("h4", "", title)); host.append(box);
  menu = { i: 0, list: options.map(([label, fn]) => { const o = el("div", "opt", label); box.append(o); o.onclick = () => { closeMenu(); fn(); }; return { el: o, fn }; }) };
  menu.list[0].el.classList.add("focus"); void host.offsetWidth; host.classList.add("on");
}
function closeMenu() { menu = null; $("#menu").classList.remove("on"); }
function refresh() { build(); focus(); }
function itemMenu(it) {
  if (it.kind === "next") return openMenu(it.name, [["Resume", () => tv.resume(it.w)], ["Mark as watched", () => { it.el.classList.add("gone"); setTimeout(() => { tv.dismiss(it.w); refresh(); toast("Removed from Continue watching"); }, 350); }], ["Cancel", () => {}]]);
  if (it.kind === "film") return filmMenu(it.f);
  if (it.kind === "app") return openMenu(it.name, [["Open", () => tv.launch(it.a)], ["Move to front of dock", () => pin(it.a)], ["Cancel", () => {}]]);
  openPanel();
}
function filmMenu(f) {
  openMenu(f.name, [
    [state.list.includes(f.id) ? "Remove from my list" : "Add to my list", () => { state.list = toggle(state.list, f.id); save(); if (!sheet) refresh(); toast("My list updated"); }],
    ["I've seen it and liked it", () => { if (!state.seen.includes(f.id)) state.seen.push(f.id); state.list = state.list.filter(x => x !== f.id); save(); if (sheet) renderSheet(); else refresh(); toast("Got it. Your picks will learn from that"); }],
    ["Open an app to watch it", () => openApps(f.name)],
    ["Cancel", () => {}]
  ]);
}
function pin(a) { state.pinned = [a.package, ...state.pinned.filter(p => p !== a.package)].slice(0, 6); save(); col[2] = 0; refresh(); }

/* ---------- full screen sheets: all apps, movie picker ---------- */
let sheet = null;
function openSheet(kind, extra) { sheet = Object.assign({ kind, r: 0, c: 0, step: 0, genres: [], mins: 999, tone: null, skip: 0, grid: [] }, extra); renderSheet(); $("#sheet").classList.add("on"); }
function closeSheet() { sheet = null; $("#sheet").classList.remove("on"); refresh(); }
const openApps = title => openSheet("apps", { title });
const openPicker = () => openSheet("picker");
function taste() {
  const n = {};
  state.seen.map(film).filter(Boolean).forEach(f => f.genres.forEach(g => n[g] = (n[g] || 0) + 2));
  state.list.map(film).filter(Boolean).forEach(f => f.genres.forEach(g => n[g] = (n[g] || 0) + 1));
  return n;
}
function matches(p) {
  const liked = taste();
  const score = f => p.genres.filter(g => f.genres.includes(g)).length * 100 + f.genres.reduce((a, g) => a + (liked[g] || 0), 0) + (p.tone === f.tone ? 50 : 0) + hueOf(f.name + Math.floor(Date.now() / 864e5)) / 1000;
  return FILMS.filter(f => !state.seen.includes(f.id) && f.mins <= p.mins && (!p.genres.length || f.genres.some(g => p.genres.includes(g)))).sort((a, b) => score(b) - score(a));
}
function renderSheet() {
  const p = sheet, host = $("#sheetIn"), grid = []; host.textContent = "";
  const option = (label, fn, sel) => { const b = el("div", "opt" + (sel ? " sel" : ""), label); return { el: b, fn }; };
  const line = list => { const w = el("div", "opts"); host.append(w); list.forEach(o => w.append(o.el)); grid.push(list); };
  const go = n => () => { p.step = n; p.r = p.c = 0; };
  const heading = t => host.append(el("h2", "", t));
  if (p.kind === "apps") {
    heading(p.title ? `Where do you want to look for ${p.title}?` : "All apps");
    const view = el("div", "window"), g = el("div", "grid"); view.append(g); host.append(view);
    for (let i = 0; i < apps.length; i += 6) {
      const l = el("div", "line"); g.append(l);
      grid.push(apps.slice(i, i + 6).map(a => { const t = appTile(a); l.append(t); return { el: t, a, fn: () => { closeSheet(); tv.launch(a); } }; }));
    }
  } else if (p.step === 0) {
    heading("What are you in the mood for?");
    const chip = g => option(g, () => { p.genres = toggle(p.genres, g); }, p.genres.includes(g));
    line(["Comedy", "Drama", "Thriller", "Mystery", "Sci-fi"].map(chip)); line(["Action", "Romance", "Family", "Animation", "Horror"].map(chip));
    line([option("Next", go(1)), option("Just pick for me", () => { p.genres = []; go(3)(); })]);
  } else if (p.step === 1) {
    heading("How much time do you have?");
    line([["About 90 min", 100], ["Up to 2 hours", 122], ["Any length", 999]].map(([n, m]) => option(n, () => { p.mins = m; go(2)(); })));
  } else if (p.step === 2) {
    heading("What kind of night is it?");
    line([["Easy", "Light"], ["Edge of my seat", "Tense"], ["Something to think about", "Thoughtful"], ["Anything", null]].map(([n, v]) => option(n, () => { p.tone = v; go(3)(); })));
  } else {
    const all = matches(p);
    if (p.skip >= all.length) p.skip = 0;
    const top = all.slice(p.skip, p.skip + 3);
    heading(top.length ? (p.surprise ? "Tonight's pick" : "Your picks") : "Nothing fits all of that");
    if (top.length) {
      const wrap = el("div", "picks"); host.append(wrap);
      grid.push((p.surprise ? [p.surprise] : top).map(f => { const c = card(filmItem(f)); wrap.append(c); return { el: c, fn: () => filmMenu(f) }; }));
    }
    const acts = [option(p.surprise ? "Spin again" : "Show me others", () => { if (p.surprise) p.surprise = randomFilm(p.surprise); else p.skip += 3; }), option("Start over", () => { Object.assign(p, { genres: [], mins: 999, tone: null, skip: 0, surprise: null }); go(0)(); }), option("Close", closeSheet)];
    line(acts);
  }
  p.grid = grid;
  grid.forEach((g, i) => g.forEach((o, j) => o.el.onclick = () => { p.r = i; p.c = j; sheetSelect(); }));
  if (p.shown !== p.step) { host.classList.remove("in"); void host.offsetWidth; host.classList.add("in"); p.shown = p.step; }
  gridFocus(p);
  if (p.kind === "apps") scrollGrid();
}
function gridFocus(p) {
  p.grid.forEach(g => g.forEach(o => o.el.classList.remove("focus")));
  if (!p.grid.length) return;
  p.r = Math.max(0, Math.min(p.r, p.grid.length - 1)); p.c = Math.max(0, Math.min(p.c, p.grid[p.r].length - 1));
  p.grid[p.r][p.c].el.classList.add("focus");
}
function scrollGrid() { const g = $(".grid"); if (g) g.style.transform = `translateY(${-Math.max(0, sheet.r - 4) * 146}px)`; }
function sheetSelect() { const p = sheet, o = p.grid[p.r] && p.grid[p.r][p.c]; if (!o) return; o.fn(); if (sheet === p && !menu) renderSheet(); }
function randomFilm(not) {
  const saved = state.list.map(film).filter(f => f && f !== not);
  const pool = saved.length > 1 ? saved : FILMS.filter(f => !state.seen.includes(f.id) && f !== not);
  return pool[Math.random() * pool.length | 0];
}
const surprise = () => openSheet("picker", { step: 3, surprise: randomFilm() });

/* ---------- quick panel ---------- */
let side = null;
function panelSpec() {
  const left = tv.sleepLeft();
  const out = [
    [left ? `Sleep timer · ${left} min left` : "Sleep timer", [["Off", 0], ["15 min", 15], ["30 min", 30], ["1 hour", 60]].map(([n, m]) => [n, () => { tv.sleep(m); toast(m ? `Screensaver starts in ${m} min` : "Sleep timer off"); }, !m && !left])],
    ["Sound and devices", [["Bluetooth headphones", () => tv.settings("Bluetooth")], ["TV settings", () => tv.settings("TV")]]]
  ];
  const inputs = tv.inputs();
  if (inputs.length) out.push(["Inputs", inputs.map(i => [(i.devices && i.devices[0]) || i.label || "Input", () => TVOS.openInput(i.id)])]);
  out.push(
    ["Home scene", [["Night", "night"], ["Golden", "golden"], ["Water", "water"], ["Fog", "fog"], ["Dawn", "dawn"]].map(([n, k]) => [n, () => setScene(k), state.scene === k])],
    ["City screensaver", [["Show now", () => { closePanel(); startIdle(); }]].concat([["2 min", 120], ["5 min", 300], ["Never", 0]].map(([n, v]) => [n, () => { state.after = v; }, state.after === v]))],
    ["Speed", [[state.lite ? "Lighter mode: on" : "Lighter mode: off", () => { state.lite = !state.lite; applyLite(); }, state.lite]]]
  );
  return out;
}
function renderPanel() {
  const host = $("#panelIn"); host.textContent = "";
  side.grid = panelSpec().map(([name, opts]) => {
    host.append(el("h3", "", name)); const w = el("div", "opts"); host.append(w);
    return opts.map(([label, fn, sel]) => { const b = el("div", "opt" + (sel ? " sel" : ""), label); w.append(b); return { el: b, fn }; });
  });
  side.grid.forEach((g, i) => g.forEach((o, j) => o.el.onclick = () => { side.r = i; side.c = j; panelSelect(); }));
  panelFocus();
}
function panelFocus() {
  gridFocus(side);
  const e = side.grid[side.r][side.c].el;
  $("#panelIn").style.transform = `translateY(${-Math.max(0, e.offsetTop + e.offsetHeight + 80 - 950)}px)`;
}
function panelSelect() { side.grid[side.r][side.c].fn(); save(); if (side) renderPanel(); }
function openPanel() { side = { r: 0, c: 0, grid: [] }; renderPanel(); $("#side").classList.add("on"); }
function closePanel() { side = null; $("#side").classList.remove("on"); }
$("#side").onclick = e => { if (e.target.id === "side") closePanel(); };
function applyLite() { $("#stage").classList.toggle("lite", state.lite); }
function setScene(k) {
  state.scene = k; const a = $("#sbg"), b = $("#sfg"); a.style.opacity = b.style.opacity = 0;
  setTimeout(() => { a.onload = () => a.style.opacity = 1; a.src = `img/scene-${k}.jpg`; if (k !== "water") { b.onload = () => b.style.opacity = 1; b.src = `img/scene-${k}-fg.webp`; } }, 500);
}

/* ---------- screensaver ---------- */
let stopCity = null, lastInput = Date.now();
function startIdle() {
  if (stopCity) return;
  const host = $("#idle"); host.textContent = "";
  const c = el("canvas", "fill"), hud = el("div", "hud"), t = el("b"), d = el("span"); t.id = "itime"; d.id = "idate"; hud.append(t, d); host.append(c, hud);
  stopCity = City.start(c, state.lite); tick(); host.classList.add("on");
}
function wake() {
  lastInput = Date.now();
  if (!stopCity) return;
  const stop = stopCity; stopCity = null; $("#idle").classList.remove("on");
  setTimeout(stop, 2000);   // keep it moving while it fades out
}

/* ---------- remote ---------- */
function select() {
  const it = rows[row].items[col[row]];
  ({ picker: openPicker, surprise, panel: openPanel, all: () => openApps(), settings: () => tv.settings("TV"), app: () => tv.launch(it.a), next: () => tv.resume(it.w), film: () => filmMenu(it.f) })[it.kind]();
}
const DIR = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
function move(dx, dy) {
  if (dx) col[row] = Math.max(0, Math.min(rows[row].items.length - 1, col[row] + dx));
  if (dy) { let n = row + dy; while (rows[n] && !rows[n].items.length) n += dy; if (rows[n]) row = n; }
  focus();
}
function back() {
  if (stopCity) return wake();
  lastInput = Date.now();
  if (menu) return closeMenu();
  if (side) return closePanel();
  if (sheet) { if (sheet.kind === "picker" && sheet.step > 0 && sheet.step < 3) { sheet.step--; sheet.r = sheet.c = 0; return renderSheet(); } return closeSheet(); }
  row = 2; col[2] = 0; focus();
}
function press(k) {
  if (k === "Escape" || k === "Backspace" || k === "GoBack") return back();
  if (stopCity) return wake();
  lastInput = Date.now();
  if (menu) {
    if (k === "m") return closeMenu();
    if (DIR[k]) { menu.list[menu.i].el.classList.remove("focus"); menu.i = (menu.i + (DIR[k][0] || DIR[k][1]) + menu.list.length) % menu.list.length; menu.list[menu.i].el.classList.add("focus"); }
    if (k === "Enter") { const o = menu.list[menu.i]; closeMenu(); o.fn(); }
    return;
  }
  const layer = side || sheet;
  if (layer) {
    const d = DIR[k];
    if (d && layer.grid.length) { if (d[1]) layer.r += d[1]; else layer.c += d[0]; if (side) panelFocus(); else { gridFocus(sheet); scrollGrid(); } }
    if (k === "Enter") { if (side) panelSelect(); else sheetSelect(); }
    if (k === "m" && sheet && sheet.kind === "apps") { const a = sheet.grid[sheet.r][sheet.c].a; pin(a); toast(a.label + " moved to the dock"); }
    if (k === "s" && side) closePanel();
    return;
  }
  if (k === "s") return openPanel();
  if (k === "i") return startIdle();
  if (DIR[k]) return move(...DIR[k]);
  if (k === "Enter") return select();
  if (k === "m") return itemMenu(rows[row].items[col[row]]);
}
/* hold OK for options */
let holdTimer = 0, held = false, down = false;
const CODES = { 13: "Enter", 23: "Enter", 37: "ArrowLeft", 38: "ArrowUp", 39: "ArrowRight", 40: "ArrowDown" };
const norm = e => CODES[e.keyCode] ? CODES[e.keyCode] : e.key === "ContextMenu" || e.keyCode === 82 && e.key !== "r" ? "m" : e.key === " " ? "Enter" : e.key.length === 1 ? e.key.toLowerCase() : e.key;
addEventListener("keydown", e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = norm(e);
  if (DIR[k] || ["Enter", "Escape", "Backspace", "m", "s", "i"].includes(k)) e.preventDefault();
  if (k !== "Enter") return press(k);
  if (e.repeat) return;
  const it = rows[row].items[col[row]];
  if (menu || side || sheet || stopCity || !["next", "film", "app"].includes(it.kind)) return press(k);
  down = true; held = false;
  holdTimer = setTimeout(() => { held = true; itemMenu(it); }, 550);
});
addEventListener("keyup", e => { if (norm(e) !== "Enter" || !down) return; down = false; clearTimeout(holdTimer); if (!held) press("Enter"); });
document.querySelectorAll("#remote button").forEach(b => b.onclick = () => press(b.dataset.k));
addEventListener("pointerdown", () => { if (stopCity) wake(); lastInput = Date.now(); });

/* the app calls these: Back, Home, coming back from another app, leaving, the gear key */
window.tv = {
  back,
  home: () => { wake(); closeMenu(); closePanel(); if (sheet) closeSheet(); row = 2; col[2] = 0; refresh(); },
  resume: () => { wake(); refresh(); },
  pause: () => { wake(); clearTimeout(holdTimer); down = false; },
  settingsKey: () => { wake(); openPanel(); }
};

/* ---------- clock and weather ---------- */
let weather = "";
function loadWeather() {
  if (!CFG.city) return;
  const get = u => fetch(u).then(r => r.json());
  get("https://geocoding-api.open-meteo.com/v1/search?count=1&name=" + encodeURIComponent(CFG.city))
    .then(j => get(`https://api.open-meteo.com/v1/forecast?latitude=${j.results[0].latitude}&longitude=${j.results[0].longitude}&current=temperature_2m${CFG.fahrenheit ? "&temperature_unit=fahrenheit" : ""}`))
    .then(j => { weather = Math.round(j.current.temperature_2m) + "°"; tick(); })
    .catch(() => {});
}
function tick() {
  const d = new Date(), time = `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")}`;
  const date = [d.toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "long" }), weather].filter(Boolean).join("  ·  ");
  $("#clock").textContent = time; $("#date").textContent = date;
  if ($("#itime")) { $("#itime").textContent = time; $("#idate").textContent = date; }
}
setInterval(() => {
  tick();
  if (!REAL && demoSleep && Date.now() >= demoSleep) { demoSleep = 0; startIdle(); }
  if (!stopCity && !document.hidden && state.after && Date.now() - lastInput > state.after * 1000) startIdle();
}, 1000);
setInterval(loadWeather, 30 * 60000);
/* fit the 1920x1080 stage to the screen. TV web views can report their size late or scroll the page,
   so this runs again after loading and once a second. */
let fitted = "";
function fit() {
  const d = document.documentElement;
  const w = d.clientWidth || innerWidth, h = d.clientHeight || innerHeight;
  if (window.scrollX || window.scrollY) window.scrollTo(0, 0);
  d.scrollTop = d.scrollLeft = document.body.scrollTop = document.body.scrollLeft = 0;
  if (!w || !h || fitted === w + "x" + h) return;
  fitted = w + "x" + h;
  const s = Math.min(w / 1920, h / 1080);
  $("#stage").style.transform = `translate(${(w - 1920 * s) / 2}px,${(h - 1080 * s) / 2}px) scale(${s})`;
}
/* shows the screen numbers for a few seconds on the TV, to help track down sizing problems */
function showSize() {
  if (!REAL) return;
  const b = el("div", "", `Lite v2 · screen ${document.documentElement.clientWidth}x${document.documentElement.clientHeight} · window ${innerWidth}x${innerHeight} · density ${devicePixelRatio}`);
  b.style.cssText = "position:fixed;left:8px;bottom:4px;z-index:200;font:12px sans-serif;color:#fff;background:#000a;padding:3px 8px";
  document.body.append(b); setTimeout(() => b.remove(), 15000);
}
addEventListener("load", () => { fit(); setTimeout(showSize, 800); });
[100, 500, 1500].forEach(t => setTimeout(fit, t));
setInterval(fit, 1000);
addEventListener("resize", fit);
fit(); applyLite(); if (state.scene !== "night") setScene(state.scene);
build(); tick(); focus(); loadWeather();
requestAnimationFrame(() => $("#stage").classList.add("ready"));
