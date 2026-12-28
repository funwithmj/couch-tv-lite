/* Extras added on top of Couch TV. Couch TV's own screen and controls are left as they are.
   Fast forward: Find a movie.  Rewind: city screensaver.  The city also starts when left alone. */
(function () {
  "use strict";
  var IDLE_SECONDS = 180;                       // 0 = only when you press Rewind
  var KEY = "lite.seen", layer = null, stopCity = null, pick = null, last = Date.now(), swallowed = {};
  var CODES = { 228: "picker", 417: "picker", 227: "city", 412: "city" };

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function seen() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function markSeen(id) { try { localStorage.setItem(KEY, JSON.stringify(seen().concat(id))); } catch (e) {} }

  var CSS = "#lite{position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:2147483000;opacity:0;visibility:hidden;transition:opacity .5s,visibility 0s .5s;color:#fff;font-family:Inter,system-ui,sans-serif;text-align:center}" +
    "#lite.on{opacity:1;visibility:visible;transition:opacity .5s}#lite.dim{background:rgba(5,6,14,.96)}" +
    "#lite canvas{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover}" +
    "#lite .col{position:absolute;left:0;top:0;width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center}" +
    "#lite h2{font-size:3vw;font-weight:700;margin:0 0 2.4vw}#lite .line{display:flex;justify-content:center;margin-bottom:1.2vw}" +
    "#lite .o{font-size:1.4vw;font-weight:600;margin:0 .5vw;padding:.9vw 1.6vw;border-radius:2vw;background:rgba(255,255,255,.1);transition:transform .2s,background-color .2s,color .2s}" +
    "#lite .o.sel{background:rgba(255,255,255,.34)}#lite .o.f{background:#fff;color:#111;transform:scale(1.08)}" +
    "#lite .film{width:20vw;height:11.25vw;margin:0 1.2vw 1.4vw;border-radius:1vw;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:1vw;box-sizing:border-box;font-size:1.6vw;font-weight:700;transition:transform .25s,box-shadow .25s}" +
    "#lite .film small{font-size:1vw;font-weight:500;opacity:.8;margin-top:.6vw}#lite .film.f{transform:scale(1.1);box-shadow:0 0 0 .18vw #fff,0 1.4vw 3vw #000}" +
    "#lite p{font-size:1.1vw;opacity:.65;margin:1.6vw 0 0}" +
    "#lite .hud{position:absolute;left:4.7vw;top:3.6vw;text-align:left;text-shadow:0 .2vw 1vw #000}#lite .hud b{display:block;font:300 7.8vw/1.1 Antonio,sans-serif}#lite .hud span{font-size:1.5vw}";

  function host() {
    if (!layer) { document.head.appendChild(el("style", "", CSS)); layer = el("div"); layer.id = "lite"; document.body.appendChild(layer); }
    return layer;
  }
  function show(cls) { var h = host(); h.className = cls; void h.offsetWidth; h.classList.add("on"); return h; }
  function close() {
    last = Date.now();
    if (layer) layer.classList.remove("on");
    pick = null;
    if (stopCity) { var s = stopCity; stopCity = null; setTimeout(s, 600); }
  }

  /* ---------- city screensaver ---------- */
  function startCity() {
    if (stopCity || !window.City || !document.body) return;
    close();
    var h = host(); h.textContent = "";
    var c = el("canvas"), hud = el("div", "hud"), t = el("b"), d = el("span");
    hud.appendChild(t); hud.appendChild(d); h.appendChild(c); h.appendChild(hud);
    var clock = function () {
      var n = new Date();
      t.textContent = (n.getHours() % 12 || 12) + ":" + ("0" + n.getMinutes()).slice(-2);
      d.textContent = n.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
    };
    clock();
    var timer = setInterval(clock, 5000), stop = window.City.start(c, false);
    stopCity = function () { clearInterval(timer); stop(); };
    show("");
  }

  /* ---------- movie picker ---------- */
  var GENRES = ["Comedy", "Drama", "Thriller", "Mystery", "Sci-fi", "Action", "Romance", "Family", "Animation", "Horror"];
  function openPicker() { close(); pick = { step: 0, genres: [], mins: 999, tone: null, skip: 0, one: null, r: 0, c: 0 }; render(); show("dim"); }
  function films() { return window.FILMS || []; }
  function matches() {
    var had = seen(), liked = {};
    films().forEach(function (f) { if (had.indexOf(f.id) >= 0) f.genres.forEach(function (g) { liked[g] = (liked[g] || 0) + 1; }); });
    function score(f) {
      return f.genres.filter(function (g) { return pick.genres.indexOf(g) >= 0; }).length * 100 +
        f.genres.reduce(function (a, g) { return a + (liked[g] || 0); }, 0) + (pick.tone === f.tone ? 50 : 0);
    }
    return films().filter(function (f) {
      return had.indexOf(f.id) < 0 && f.mins <= pick.mins && (!pick.genres.length || f.genres.some(function (g) { return pick.genres.indexOf(g) >= 0; }));
    }).sort(function (a, b) { return score(b) - score(a); });
  }
  function random() { var all = matches(); return all[Math.random() * all.length | 0]; }
  function render() {
    var h = host(), col = el("div", "col"), grid = [];
    h.textContent = ""; h.appendChild(col);
    function title(t) { col.appendChild(el("h2", "", t)); }
    function line(list) {
      var w = el("div", "line"); col.appendChild(w);
      grid.push(list.map(function (o) { w.appendChild(o.el); return o; }));
    }
    function opt(label, fn, sel) { return { el: el("div", "o" + (sel ? " sel" : ""), label), fn: fn }; }
    function go(n) { return function () { pick.step = n; pick.r = pick.c = 0; }; }
    if (pick.step === 0) {
      title("What are you in the mood for?");
      var chip = function (g) { return opt(g, function () { var i = pick.genres.indexOf(g); if (i < 0) pick.genres.push(g); else pick.genres.splice(i, 1); }, pick.genres.indexOf(g) >= 0); };
      line(GENRES.slice(0, 5).map(chip)); line(GENRES.slice(5).map(chip));
      line([opt("Next", go(1)), opt("Surprise me", function () { pick.one = random(); go(3)(); })]);
    } else if (pick.step === 1) {
      title("How much time do you have?");
      line([["About 90 min", 100], ["Up to 2 hours", 122], ["Any length", 999]].map(function (x) { return opt(x[0], function () { pick.mins = x[1]; go(2)(); }); }));
    } else if (pick.step === 2) {
      title("What kind of night is it?");
      line([["Easy", "Light"], ["Edge of my seat", "Tense"], ["Something to think about", "Thoughtful"], ["Anything", null]].map(function (x) { return opt(x[0], function () { pick.tone = x[1]; go(3)(); }); }));
    } else {
      var all = matches();
      if (pick.skip >= all.length) pick.skip = 0;
      var top = pick.one ? [pick.one] : all.slice(pick.skip, pick.skip + 3);
      title(!top.length ? "Nothing fits all of that" : pick.one ? "Tonight's pick" : "Your picks");
      if (top.length) line(top.map(function (f) {
        var hue = f.name.split("").reduce(function (a, c) { return (a * 31 + c.charCodeAt(0)) % 360; }, 7);
        var card = el("div", "film", f.name);
        card.style.background = "linear-gradient(135deg,hsl(" + hue + ",50%,20%),hsl(" + (hue + 50) % 360 + ",55%,38%))";
        card.appendChild(el("small", "", f.year + " · about " + f.mins + " min"));
        return { el: card, fn: function () { markSeen(f.id); if (pick.one) pick.one = random(); } };
      }));
      line([opt(pick.one ? "Spin again" : "Show me others", function () { if (pick.one) pick.one = random(); else pick.skip += 3; }),
        opt("Start over", function () { pick.genres = []; pick.mins = 999; pick.tone = null; pick.skip = 0; pick.one = null; go(0)(); }),
        opt("Close", close)]);
      col.appendChild(el("p", "", "Press OK on a film you've already seen. It's swapped out, and your picks learn from it."));
    }
    pick.grid = grid;
    focus();
  }
  function focus() {
    pick.grid.forEach(function (r) { r.forEach(function (o) { o.el.classList.remove("f"); }); });
    pick.r = Math.max(0, Math.min(pick.r, pick.grid.length - 1));
    pick.c = Math.max(0, Math.min(pick.c, pick.grid[pick.r].length - 1));
    pick.grid[pick.r][pick.c].el.classList.add("f");
  }
  function back() {
    if (pick && pick.step > 0 && pick.step < 3) { pick.step--; pick.r = pick.c = 0; render(); } else close();
  }

  /* ---------- remote: while an extra is open, Couch TV hears nothing ---------- */
  function eat(e) { e.preventDefault(); e.stopImmediatePropagation(); }
  addEventListener("keydown", function (e) {
    last = Date.now();
    var want = CODES[e.keyCode] || (e.key === "MediaFastForward" ? "picker" : e.key === "MediaRewind" ? "city" : null);
    var open = !!(pick || stopCity);
    if (!open && !want) return;
    eat(e); swallowed[e.keyCode] = true;
    if (e.repeat) return;
    if (stopCity) return close();
    if (want === "city") return startCity();
    if (want === "picker") return pick ? close() : openPicker();
    var k = e.key, code = e.keyCode;
    if (k === "Escape" || k === "Backspace" || code === 27 || code === 8) return back();
    if (code === 37) pick.c--; else if (code === 39) pick.c++; else if (code === 38) pick.r--; else if (code === 40) pick.r++;
    else if (code === 13 || code === 23 || k === "Enter") { var o = pick.grid[pick.r][pick.c]; o.fn(); if (pick) render(); return; }
    focus();
  }, true);
  addEventListener("keyup", function (e) {
    if (swallowed[e.keyCode] || pick || stopCity) { delete swallowed[e.keyCode]; eat(e); }
  }, true);

  /* the app calls window.tv for Back, Home and leaving: close the extras first */
  addEventListener("load", function () {
    var tv = window.tv;
    if (!tv) return;
    ["back", "home", "pause", "resume", "settingsKey"].forEach(function (name) {
      var own = tv[name];
      tv[name] = function () {
        var open = !!(pick || stopCity);
        if (name === "back" && open) return back();
        if (open) close();
        last = Date.now();
        if (own) return own.apply(this, arguments);
      };
    });
  });
  setInterval(function () {
    if (IDLE_SECONDS && !stopCity && !pick && !document.hidden && Date.now() - last > IDLE_SECONDS * 1000) startCity();
  }, 2000);
})();
