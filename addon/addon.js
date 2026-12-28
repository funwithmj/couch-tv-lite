/* Extras added on top of Couch TV. Couch TV's own screen and controls are left as they are.
   Fast forward: new shows like the ones you've seen (and a movie picker).  Rewind: city screensaver.  The city also starts when left alone. */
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
    "#lite .poster{width:13vw;margin:0 .9vw 1.4vw;transition:transform .2s}#lite .poster img{display:block;width:13vw;height:18.3vw;object-fit:cover;border-radius:.8vw;background:#222}" +
    "#lite .poster b{display:block;font-size:1.2vw;margin-top:.7vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#lite .poster small{display:block;font-size:.95vw;opacity:.7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
    "#lite .poster.f{transform:scale(1.08)}#lite .poster.f img{box-shadow:0 0 0 .18vw #fff,0 1.4vw 3vw #000}" +
    "#lite p{font-size:1.1vw;opacity:.65;margin:1.6vw 0 0}" +
    "#lite .hud{transition:opacity .8s;position:absolute;left:4.7vw;top:3.6vw;text-align:left;text-shadow:0 .2vw 1vw #000}#lite .hud b{display:block;font:300 7.8vw/1.1 Antonio,sans-serif}#lite .hud span{font-size:1.5vw}";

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
    // the clock changes place every half minute so it cannot burn in
    var spot = 0, spots = [[4.7, 3.6], [70, 3.6], [38, 8], [18, 5]];
    var timer = setInterval(clock, 5000), mover = setInterval(function () { spot = (spot + 1) % spots.length; hud.style.opacity = 0; setTimeout(function () { hud.style.left = spots[spot][0] + "vw"; hud.style.top = spots[spot][1] + "vw"; hud.style.opacity = 1; }, 900); }, 30000), stop = window.City.start(c, false);
    stopCity = function () { clearInterval(timer); clearInterval(mover); stop(); };
    show("");
  }

  /* ---------- movie picker ---------- */
  var GENRES = ["Comedy", "Drama", "Thriller", "Mystery", "Sci-fi", "Action", "Romance", "Family", "Animation", "Horror"];
  /* ---------- new shows like the ones you've seen (show data: TVmaze.com, CC BY-SA 4.0) ---------- */
  var API = "https://api.tvmaze.com", POPULAR = ["Stranger Things", "The Office", "Breaking Bad", "Wednesday", "The Boys", "Friends",
    "Game of Thrones", "Grey's Anatomy", "The Mandalorian", "Squid Game", "Yellowstone", "The Bear", "Criminal Minds", "SpongeBob SquarePants",
    "Family Guy", "Love Island", "The Walking Dead", "Ted Lasso", "Bridgerton", "Reacher", "Only Murders in the Building", "The Last of Us",
    "Rick and Morty", "Brooklyn Nine-Nine"];
  var STOP = " about after again their there these those which while where when with without series follows their lives world story season young other through being first becomes finds himself herself themselves years family friends between people against before every "; 
  var pool = [], loading = false, progress = "", failed = false;
  function load(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function low(n) { return String(n).toLowerCase().trim(); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  var queue = Promise.resolve();                       // one request at a time, under TVmaze's limit
  function get(path, tries) {
    var run = queue.then(function () {
      return fetch(API + path).then(function (r) {
        if (r.status === 404) return null;
        if (r.status === 429 && (tries || 0) < 3) return { again: true };
        if (!r.ok) throw new Error(r.status);
        return r.json();
      });
    });
    queue = run.catch(function () {}).then(function () { return wait(550); });
    return run.then(function (j) { return j && j.again ? wait(3000).then(function () { return get(path, (tries || 0) + 1); }) : j; });
  }
  function slim(x) {
    var text = String(x.summary || "").replace(/<[^>]*>/g, " ").toLowerCase(), k = [];
    (text.match(/[a-z]{5,}/g) || []).forEach(function (w) { if (k.length < 18 && STOP.indexOf(" " + w + " ") < 0 && k.indexOf(w) < 0) k.push(w); });
    var net = x.webChannel || x.network;
    return { i: x.id, n: x.name, g: x.genres || [], t: x.type, l: x.language, y: +String(x.premiered || "").slice(0, 4) || 0, w: x.weight || 0,
      r: (x.rating && x.rating.average) || 0, img: x.image && x.image.medium, net: net ? net.name : "", site: x.officialSite || "", k: k };
  }
  function watched() {
    var list = [];
    try { list = JSON.parse(window.TVOS.watchNext()) || []; } catch (e) {}
    return list.map(function (w) { return String(w.title || "").replace(/\s*[-:|,(]?\s*(\bS\d+|\bSeason\b|\bEpisode\b).*$/i, "").trim(); }).filter(Boolean);
  }
  function marked() {
    var had = seen();
    return films().filter(function (f) { return f.show && had.indexOf(f.id) >= 0; }).map(function (f) { return f.name; });
  }
  function taste() { return load("lite.taste", []); }
  function addTaste(x) { if (!taste().some(function (t) { return t.i === x.i; })) save("lite.taste", taste().concat(x)); }
  function learn(names) {                              // look up shows you watch, once each
    var tried = load("lite.tried", []);
    var todo = names.filter(function (n, i) { return tried.indexOf(low(n)) < 0 && names.indexOf(n) === i; });
    return todo.reduce(function (p, n) {
      return p.then(function () {
        return get("/singlesearch/shows?q=" + encodeURIComponent(n)).then(function (x) {
          if (x && low(x.name) === low(n)) addTaste(slim(x));   // a movie title must not match some other show
          tried.push(low(n)); save("lite.tried", tried);
        });
      });
    }, Promise.resolve());
  }
  function fillPool(onStep) {
    var c = load("lite.pool", null);
    if (c && Date.now() - c.at < 3 * 864e5 && c.shows.length) { pool = c.shows; return Promise.resolve(); }
    var found = {}, year = new Date().getFullYear();
    pool = [];
    return get("/updates/shows?since=week").then(function (u) {
      var last = Math.floor(Math.max.apply(null, Object.keys(u).map(Number)) / 250), pages = [], done = 0, p;
      for (p = last; p > last - 24; p--) pages.push(p);
      pages.splice(4, 0, 0, 1, 2, 3);                  // a few pages of long-running favorites too
      return pages.reduce(function (chain, page) {
        return chain.then(function () {
          return get("/shows?page=" + page).then(function (list) {
            (list || []).forEach(function (x) {
              var s = slim(x);
              if (s.img && !found[s.i] && s.w >= (s.y >= year - 2 ? 55 : 85)) { found[s.i] = 1; pool.push(s); }
            });
            progress = "Looking through new shows… " + (++done) + " of " + pages.length;
            onStep(done);
          });
        });
      }, Promise.resolve());
    }).then(function () {
      pool.sort(function (a, b) { return b.w - a.w; });
      save("lite.pool", { at: Date.now(), shows: pool.slice(0, 1500) });
    });
  }
  function similar() {
    var mine = taste(), had = {}, year = new Date().getFullYear();
    mine.map(function (t) { return t.n; }).concat(watched(), marked()).forEach(function (n) { had[low(n)] = 1; });
    var langs = mine.map(function (t) { return t.l; }).concat("English");
    return pool.filter(function (s) {
      return !had[low(s.n)] && langs.indexOf(s.l) >= 0 && (!pick.newOnly || s.y >= year - 2) && (!s.y || s.y <= year);
    }).map(function (s) {
      var best = 0, like = null;
      mine.forEach(function (t) {
        var both = s.g.filter(function (g) { return t.g.indexOf(g) >= 0; }).length;
        if (!both && !(s.t === t.t && !t.g.length)) return;
        var n = 6 * both / Math.max(1, s.g.length + t.g.length - both) + (s.t === t.t ? 2 : -3) +
          Math.min(4, s.k.filter(function (w) { return t.k.indexOf(w) >= 0; }).length) * 0.7;
        if (n > best) { best = n; like = t; }
      });
      return { s: s, like: like, score: like ? best + s.w / 40 + s.r / 5 : 0 };
    }).filter(function (m) { return m.score > 0; }).sort(function (a, b) { return b.score - a.score; });
  }
  function refresh() {                                 // redraw when something has arrived, without moving the highlight
    if (pick && pick.step === "new") render();
  }
  function findShows() {
    pick.step = "new"; pick.skip = 0;
    if (loading) return;
    loading = true; failed = false; progress = "Checking what you've watched…";
    learn(watched().concat(marked())).then(function () {
      if (!taste().length) { if (pick && pick.step === "new") { pick.step = "taste"; pick.r = pick.c = 0; render(); } return; }
      return fillPool(function (done) { if (done === 8 || done === 16) refresh(); else if (pick && pick.note) pick.note.textContent = progress; });
    }).catch(function () { failed = true; }).then(function () { loading = false; refresh(); });
  }
  function choose(names) {
    var busy = loading;                                // the list may still be downloading: don't start it twice
    pick.step = "new"; failed = false; if (!busy) { loading = true; progress = "Looking up your shows…"; }
    learn(names).then(function () {
      if (!busy) loading = false;
      if (!taste().length) failed = true; else if (!busy && pick) findShows();
      refresh();
    }, function () { if (!busy) loading = false; failed = true; refresh(); });
  }
  function openPicker() {
    close();
    pick = { step: "new", type: "movie", app: null, genres: [], mins: 999, tone: null, skip: 0, one: null, r: 0, c: 0, newOnly: true, chosen: [], page: 0 };
    findShows(); render(); show("dim");
  }

  function films() { return window.FILMS || []; }
  function matches() {
    var had = seen(), liked = {};
    films().forEach(function (f) { if (had.indexOf(f.id) >= 0) f.genres.forEach(function (g) { liked[g] = (liked[g] || 0) + 1; }); });
    var next = [];
    try { next = JSON.parse(window.TVOS.watchNext()) || []; } catch (e) {}
    next.forEach(function (w) { films().forEach(function (f) { if (String(w.title).toLowerCase() === f.name.toLowerCase()) f.genres.forEach(function (g) { liked[g] = (liked[g] || 0) + 2; }); }); });
    function score(f) {
      return f.genres.filter(function (g) { return pick.genres.indexOf(g) >= 0; }).length * 100 +
        f.genres.reduce(function (a, g) { return a + (liked[g] || 0); }, 0) + (pick.tone === f.tone ? 50 : 0);
    }
    return films().filter(function (f) {
      return !!f.show === (pick.type === "show") && had.indexOf(f.id) < 0 && f.mins <= pick.mins && (!pick.genres.length || f.genres.some(function (g) { return pick.genres.indexOf(g) >= 0; }));
    }).sort(function (a, b) { return score(b) - score(a); });
  }
  function watchApps() {
    var all = [];
    try { all = JSON.parse(window.TVOS.apps()) || []; } catch (e) {}
    var net = low(pick && pick.film && pick.film.net || "").replace(/[^a-z]/g, "");
    var own = function (a) { var l = low(a.label).replace(/[^a-z]/g, ""); return net && (l.indexOf(net) >= 0 || net.indexOf(l) >= 0) ? 0 : 1; };
    return all.filter(function (a) { return /netflix|prime video|youtube|tubi|disney|hulu|^max$|hbo|peacock|paramount|pluto|apple ?tv/i.test(a.label); }).sort(function (a, b) { return own(a) - own(b); }).slice(0, 6);
  }
  function openIn(a, f) {
    var q = encodeURIComponent(f.name), link = /netflix/i.test(a.label) ? "https://www.netflix.com/search?q=" + q :
      /youtube/i.test(a.label) ? "https://www.youtube.com/results?search_query=" + q : null;
    var sites = [[/netflix/i, /netflix\.com/], [/hulu/i, /hulu\.com/], [/prime/i, /primevideo\.com|amazon\.com/], [/disney/i, /disneyplus\.com/],
      [/max|hbo/i, /max\.com|hbomax\.com/], [/paramount/i, /paramountplus\.com/], [/peacock/i, /peacocktv\.com/], [/apple/i, /tv\.apple\.com/]];
    var page = f.site && sites.some(function (x) { return x[0].test(a.label) && x[1].test(f.site); }) ? f.site : null;
    close();
    try { if (page && window.TVOS.openLink(page, a.package)) return; if (link && window.TVOS.openLink(link, a.package)) return; window.TVOS.launch(a.package); } catch (e) {}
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
    pick.note = null;
    if (pick.step === "new") {
      var found = taste().length ? similar() : [];
      if (pick.skip >= found.length) pick.skip = 0;
      title(found.length ? (pick.newOnly ? "New shows like yours" : "Shows like yours") : failed ? "Couldn't reach the show list" : loading ? "Finding shows for you" : "Nothing new matched");
      if (found.length) line(found.slice(pick.skip, pick.skip + 5).map(function (m) {
        var card = el("div", "poster"), img = el("img");
        img.src = m.s.img; card.appendChild(img);
        card.appendChild(el("b", "", m.s.n));
        card.appendChild(el("small", "", [m.s.y, m.s.net].filter(Boolean).join(" · ")));
        card.appendChild(el("small", "", "Like " + m.like.n));
        return { el: card, fn: function () { pick.film = { name: m.s.n, net: m.s.net, site: m.s.site, show: true, tv: m.s }; pick.step = 4; pick.r = pick.c = 0; } };
      }));
      var buttons = [];
      if (found.length > 5) buttons.push(opt("Show me more", function () { pick.skip += 5; }));
      if (failed) buttons.push(opt("Try again", function () { findShows(); }));
      else buttons.push(opt(pick.newOnly ? "Include older shows" : "Only new shows", function () { pick.newOnly = !pick.newOnly; pick.skip = 0; }));
      buttons.push(opt("Add shows I've seen", function () { pick.step = "taste"; pick.r = pick.c = 0; }));
      buttons.push(opt("Movies", function () { pick.step = 0; pick.type = "movie"; pick.genres = []; pick.mins = 999; pick.tone = null; pick.skip = 0; pick.one = null; pick.r = pick.c = 0; }));
      buttons.push(opt("Close", close));
      line(buttons);
      pick.note = el("p", "", loading ? progress : "Show info from TVmaze.com (CC BY-SA)");
      col.appendChild(pick.note);
    } else if (pick.step === "taste") {
      title("Which of these have you seen and liked?");
      var names = POPULAR.slice(pick.page * 12, pick.page * 12 + 12);
      var tick = function (n) { return opt(n, function () { var i = pick.chosen.indexOf(n); if (i < 0) pick.chosen.push(n); else pick.chosen.splice(i, 1); }, pick.chosen.indexOf(n) >= 0); };
      for (var i = 0; i < names.length; i += 3) line(names.slice(i, i + 3).map(tick));
      line([opt("Find new shows", function () { if (pick.chosen.length || taste().length) choose(pick.chosen.slice()); }), opt("More choices", function () { pick.page = 1 - pick.page; pick.r = pick.c = 0; }), opt("Close", close)]);
      col.appendChild(el("p", "", "Press OK on each one, then Find new shows."));
    } else if (pick.step === -1) {
      title("Movie or show?");
      line([opt("Movie", function () { pick.type = "movie"; pick.mins = 999; go(0)(); }), opt("TV show", function () { pick.type = "show"; pick.mins = 999; go(0)(); })]);
    } else if (pick.step === 4) {
      var film = pick.film, apps = watchApps();
      title("Where do you want to watch " + film.name + "?");
      if (apps.length) line(apps.map(function (a) { return opt(a.label, function () { openIn(a, film); }); }));
      else col.appendChild(el("p", "", "No streaming apps found on this device."));
      var list = film.tv ? "new" : 3;
      line([opt("I've seen it", function () { if (film.tv) addTaste(film.tv); else markSeen(film.id); if (pick.one) pick.one = random(); go(list)(); }), opt("Back", go(list))]);
      col.appendChild(el("p", "", "I can't tell which app has it. YouTube and Netflix may jump to a search; other apps open to their home."));
    } else if (pick.step === 0) {
      title("What are you in the mood for?");
      var chip = function (g) { return opt(g, function () { var i = pick.genres.indexOf(g); if (i < 0) pick.genres.push(g); else pick.genres.splice(i, 1); }, pick.genres.indexOf(g) >= 0); };
      line(GENRES.slice(0, 5).map(chip)); line(GENRES.slice(5).map(chip));
      line([opt("Next", go(1)), opt("Surprise me", function () { pick.one = random(); go(3)(); })]);
    } else if (pick.step === 1 && pick.type === "show") {
      title("How long should an episode be?");
      line([["About half an hour", 35], ["Any length", 999]].map(function (x) { return opt(x[0], function () { pick.mins = x[1]; go(2)(); }); }));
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
        card.appendChild(el("small", "", f.year + " · about " + f.mins + (f.show ? " min episodes" : " min")));
        return { el: card, fn: function () { pick.film = f; go(4)(); } };
      }));
      line([opt(pick.one ? "Spin again" : "Show me others", function () { if (pick.one) pick.one = random(); else pick.skip += 3; }),
        opt("Start over", function () { pick.genres = []; pick.mins = 999; pick.tone = null; pick.skip = 0; pick.one = null; go(0)(); }),
        opt("Close", close)]);
      col.appendChild(el("p", "", "Press OK on a title to watch it, or to mark it as seen."));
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
    var to = null;
    if (pick && pick.step === 4) to = pick.film.tv ? "new" : 3;
    else if (pick && (pick.step === "taste" || pick.step === 0 || pick.step === 3) && taste().length) to = "new";
    else if (pick && (pick.step === 1 || pick.step === 2)) to = pick.step - 1;
    if (to === null) return close();
    pick.step = to; pick.r = pick.c = 0; render();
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
