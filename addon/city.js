/* The night city screensaver, drawn at full 1080p. Everything detailed is painted once into wide
   strips (buildings, their water reflections, cars); each frame only slides them. */
"use strict";
window.City = (() => {
  const W = 1920, H = 1080, STRIP = 3840, BASE = 860, DECK = 860, WATER = 930;
  let art = null;
  const make = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  function rng(seed) { return () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296; }
  const rgb = a => `rgb(${a[0] | 0},${a[1] | 0},${a[2] | 0})`;
  const mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  function grad(g, x0, y0, x1, y1, stops) { const l = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(s => l.addColorStop(s[0], s[1])); return l; }

  /* one tower: lit front, shaded side, floor lines and a regular window grid */
  function tower(g, r, x, w, h, p) {
    const y = BASE - h, side = Math.round(w * .2), front = w - side;
    const tiers = h > p.tall ? [[0, .72], [.11, .9], [.22, 1]] : [[0, 1]];
    let from = 0;
    tiers.forEach(([inset, to]) => {
      const tx = x + Math.round(front * inset), fw = front - Math.round(front * inset * 2), sw = Math.round(side * (1 - inset));
      const bottom = BASE - Math.round(h * from), top = BASE - Math.round(h * to);
      g.fillStyle = grad(g, 0, y, 0, BASE, [[0, rgb(p.lit)], [1, rgb(mixc(p.lit, p.haze, .55))]]); g.fillRect(tx, top, fw, bottom - top);
      g.fillStyle = grad(g, 0, y, 0, BASE, [[0, rgb(p.dark)], [1, rgb(mixc(p.dark, p.haze, .55))]]); g.fillRect(tx + fw, top, sw, bottom - top);
      g.fillStyle = p.rim; g.fillRect(tx, top, 1.5, bottom - top); g.fillRect(tx, top, fw + sw, 2);
      g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(tx - 3, top + 2, fw + sw + 6, 4);
      from = to;
    });
    const gx = p.gx, gy = p.gy, glass = r() < .35, warm = r() < .7 ? [255, 211, 140] : [180, 222, 255];
    const inset = tiers.length > 1 ? .22 : 0, cols = Math.floor((front * (1 - inset * 2) - 12) / gx), rows = Math.floor((h - 46) / gy);
    const wx0 = x + Math.round(front * inset + (front * (1 - inset * 2) - cols * gx + 4) / 2);
    for (let j = 0; j < rows; j++) {
      const wy = y + 18 + j * gy, floorLit = r() < .08;
      let run = 0;
      for (let i = 0; i < cols; i++) {
        if (run <= 0 && r() < p.density / 2.2) run = 1 + (r() * 3 | 0);
        const on = floorLit || run-- > 0;
        g.fillStyle = on ? `rgba(${warm},${(.45 + r() * .55) * p.glow})` : "rgba(150,185,235,.07)";
        g.fillRect(wx0 + i * gx, wy, glass ? gx - 1.5 : gx * .5, gy * (glass ? .42 : .6));
      }
    }
    if (h > p.tall && r() < .6) {
      const mx = x + front / 2, top = y - 40 - r() * 60;
      g.strokeStyle = rgb(p.lit); g.lineWidth = 3; g.beginPath(); g.moveTo(mx, y); g.lineTo(mx, top); g.stroke();
      g.fillStyle = "#ff8a80"; g.fillRect(mx - 2, top - 3, 4, 4);
    }
  }
  /* the one landmark: an art deco spire with a lit crown */
  function spire(g, cx) {
    [[170, 0, 360], [126, 360, 480], [86, 480, 550], [48, 550, 600]].forEach(([w, a, b]) => {
      const y = BASE - b;
      g.fillStyle = grad(g, cx - w / 2, 0, cx + w / 2, 0, [[0, "#35507c"], [.55, "#243a62"], [.56, "#172845"], [1, "#101d35"]]); g.fillRect(cx - w / 2, y, w, b - a);
      g.fillStyle = "rgba(255,214,150,.85)"; for (let x = cx - w / 2 + 10; x < cx + w / 2 - 8; x += 14) g.fillRect(x, y + 10, 3, b - a - 20);
      g.fillStyle = "rgba(190,215,255,.6)"; g.fillRect(cx - w / 2, y, w, 2);
    });
    g.fillStyle = grad(g, 0, 130, 0, 260, [[0, "#ffe9b8"], [1, "#6a84b4"]]); g.beginPath(); g.moveTo(cx - 14, 260); g.lineTo(cx, 120); g.lineTo(cx + 14, 260); g.fill();
  }
  function cinema(g, x) {
    g.fillStyle = grad(g, 0, 650, 0, BASE, [[0, "#2b2144"], [1, "#46305a"]]); g.fillRect(x, 690, 360, 170);
    for (let i = 0; i <= 360; i += 60) { g.fillStyle = "rgba(255,220,170,.18)"; g.fillRect(x + i - 3, 690, 6, 100); }
    g.fillStyle = "#1a1230"; g.fillRect(x + 95, 630, 170, 62); g.fillStyle = "#ffd58a"; g.fillRect(x + 95, 630, 170, 2);
    g.textAlign = "center"; g.textBaseline = "middle"; g.font = "800 30px Inter,sans-serif";
    g.save(); g.shadowColor = "#ffb454"; g.shadowBlur = 18; g.fillStyle = "#ffe4b0"; g.fillText("COUCH TV", x + 180, 662); g.restore();
    g.fillStyle = "#fff1d2"; g.fillRect(x - 18, 768, 396, 42); g.fillStyle = "#2a1c36"; g.font = "700 19px Inter,sans-serif"; g.fillText("N O W   S H O W I N G", x + 180, 790);
    g.fillStyle = "#ffc46b"; for (let i = -10; i < 372; i += 13) { g.beginPath(); g.arc(x + i, 773, 2.2, 0, 7); g.arc(x + i, 805, 2.2, 0, 7); g.fill(); }
    g.fillStyle = grad(g, 0, 812, 0, BASE, [[0, "#ffedc4"], [1, "#d99a5b"]]); g.fillRect(x + 60, 812, 240, 48);
    g.fillStyle = "#2b2144"; for (let i = 60; i <= 300; i += 40) g.fillRect(x + i - 1.5, 812, 3, 48);
  }
  /* nods to old, public domain stories, built into the front street */
  function stories(g) {
    g.textAlign = "center"; g.textBaseline = "middle";
    const box = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const tri = (x1, y1, x2, y2, x3, y3, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineTo(x3, y3); g.fill(); };
    const oval = (x, y, rx, ry, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
    const tag = (text, x, y, col) => { g.font = "700 18px Inter,sans-serif"; const w = g.measureText(text).width + 22; box(x - w / 2, y - 15, w, 30, "#0b0f1e"); g.fillStyle = col; g.fillText(text, x, y + 1); };
    // Dracula's castle
    box(1240, 660, 300, 200, "#120e24");
    [[1220, 70, 560], [1350, 80, 500], [1500, 60, 600]].forEach(([x, w, y]) => { box(x, y, w, BASE - y, "#17112c"); tri(x - 8, y, x + w / 2, y - 80, x + w + 8, y, "#241a44"); box(x + w / 2 - 6, y + 34, 12, 26, "#ffb14a"); });
    for (let x = 1300; x < 1500; x += 44) box(x, 710, 14, 34, "#ffb14a");
    g.strokeStyle = "#0a0814"; g.lineWidth = 3; [[1290, 470], [1440, 430], [1475, 500]].forEach(([x, y]) => { g.beginPath(); g.moveTo(x - 18, y); g.quadraticCurveTo(x - 9, y - 12, x, y); g.quadraticCurveTo(x + 9, y - 12, x + 18, y); g.stroke(); });
    // 221B Baker Street, with a detective in the window
    box(1800, 640, 190, 220, "#2a1c28"); box(1848, 672, 94, 100, "#ffd58a");
    oval(1895, 716, 17, 20, "#1a1018"); oval(1895, 699, 27, 8, "#1a1018"); oval(1895, 692, 17, 10, "#1a1018"); box(1870, 734, 50, 38, "#1a1018");
    g.strokeStyle = "#1a1018"; g.lineWidth = 5; g.beginPath(); g.moveTo(1910, 722); g.lineTo(1928, 732); g.lineTo(1928, 721); g.stroke();
    tag("221B BAKER ST", 1895, 804, "#ffd58a");
    // the Emerald City and its yellow brick road
    [[2230, 190], [2262, 260], [2300, 340], [2342, 240], [2376, 170]].forEach(([x, h]) => { box(x - 17, BASE - h, 34, h, "#14715c"); tri(x - 20, BASE - h, x, BASE - h - 56, x + 20, BASE - h, "#35d6a0"); box(x - 3, BASE - h + 22, 6, h - 60, "#8dffd0"); });
    for (let i = 0; i < 34; i++) box(2160 + i * 8.5, 848 + (i % 2) * 5, 8, 6, "#ffd23f");
    // Frankenstein's laboratory
    box(3000, 640, 150, 220, "#1c2230"); box(2990, 628, 170, 14, "#2b3448");
    box(3030, 570, 6, 60, "#6d7a99"); box(3114, 570, 6, 60, "#6d7a99"); oval(3033, 566, 9, 9, "#9fe8ff"); oval(3117, 566, 9, 9, "#9fe8ff");
    box(3047, 676, 56, 66, "#b8ff8a"); box(3073, 676, 4, 66, "#1c2230"); box(3047, 706, 56, 4, "#1c2230");
    // the Time Machine's clock shop
    box(120, 700, 170, 160, "#33244a"); g.strokeStyle = "#e8c46a"; g.lineWidth = 6; g.beginPath(); g.arc(205, 752, 38, 0, 7); g.stroke();
    g.lineWidth = 3; g.beginPath(); g.moveTo(205, 752); g.lineTo(205, 724); g.moveTo(205, 752); g.lineTo(226, 762); g.stroke(); tag("THE TIME MACHINE", 205, 822, "#e8c46a");
  }
  function strip(depth) {
    const c = make(STRIP, BASE), g = c.getContext("2d"), r = rng([7, 23, 41][depth]);
    const p = [
      { lit: [52, 78, 122], dark: [42, 64, 104], haze: [112, 105, 145], rim: "rgba(170,195,245,.25)", glow: .5, density: .22, tall: 400, gx: 11, gy: 14, w: [60, 70], h: [240, 250] },
      { lit: [32, 52, 90], dark: [22, 38, 68], haze: [86, 76, 118], rim: "rgba(160,190,245,.35)", glow: .75, density: .3, tall: 300, gx: 13, gy: 17, w: [84, 90], h: [150, 230] },
      { lit: [20, 33, 60], dark: [11, 21, 42], haze: [55, 46, 78], rim: "rgba(150,185,245,.45)", glow: 1, density: .34, tall: 230, gx: 15, gy: 20, w: [110, 110], h: [90, 180] }
    ][depth];
    for (let x = 0; x < STRIP;) {
      let w = Math.round(p.w[0] + r() * p.w[1]); if (STRIP - x - w < p.w[0]) w = STRIP - x;
      const inCinema = depth === 2 && [[560, 980], [1200, 1580], [1780, 2010], [2140, 2420], [2640, 3060], [2980, 3170], [100, 310]].some(([a, b]) => x + w > a && x < b);
      tower(g, r, x, Math.min(w, STRIP - x) - (depth ? 6 : 2), inCinema ? 100 : p.h[0] + r() * r() * p.h[1] * 1.6, p);
      x += w;
    }
    if (depth === 1) { spire(g, 1500); spire(g, 3300); }
    if (depth === 2) { cinema(g, 580); cinema(g, 2660); stories(g); }
    return c;
  }
  /* a soft, rippled mirror image, painted once */
  function mirror(src) {
    const c = make(STRIP, H - WATER), g = c.getContext("2d");
    for (let y = 0; y < H - WATER; y += 3) {
      g.globalAlpha = .5 * (1 - y / (H - WATER));
      const off = Math.sin(y * .45) * (1 + y / 30);
      g.drawImage(src, 0, BASE - 8 - y * 2.2, STRIP, 4, off, y, STRIP, 2);
    }
    return c;
  }
  function car(body) {
    const c = make(230, 50), g = c.getContext("2d");
    g.fillStyle = grad(g, 116, 0, 230, 0, [[0, "rgba(255,240,200,.35)"], [1, "rgba(255,240,200,0)"]]); g.beginPath(); g.moveTo(112, 29); g.lineTo(230, 18); g.lineTo(230, 46); g.fill();
    g.fillStyle = body; g.beginPath(); g.moveTo(18, 38); g.quadraticCurveTo(16, 24, 32, 23); g.quadraticCurveTo(48, 8, 70, 8); g.quadraticCurveTo(90, 9, 98, 22); g.quadraticCurveTo(118, 24, 117, 38); g.closePath(); g.fill();
    g.fillStyle = "#0c1730"; g.beginPath(); g.moveTo(42, 23); g.quadraticCurveTo(52, 12, 68, 12); g.quadraticCurveTo(84, 12, 91, 23); g.closePath(); g.fill();
    g.fillStyle = body; g.fillRect(65, 12, 3, 11);
    g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(24, 27, 88, 1.5);
    for (const x of [38, 96]) { g.fillStyle = "#04060c"; g.beginPath(); g.arc(x, 38, 8, 0, 7); g.fill(); g.fillStyle = "#6d7894"; g.beginPath(); g.arc(x, 38, 3, 0, 7); g.fill(); }
    g.fillStyle = "#fff4cf"; g.fillRect(113, 28, 4, 4); g.fillStyle = "#ff4d5e"; g.fillRect(17, 28, 4, 4);
    return c;
  }
  function sky(stars) {
    const c = make(W, H), g = c.getContext("2d"), r = rng(99);
    g.fillStyle = grad(g, 0, 0, 0, BASE, [[0, "#050b1f"], [.4, "#132553"], [.7, "#4a4a80"], [.86, "#a5688a"], [1, "#e89a78"]]); g.fillRect(0, 0, W, H);
    for (let i = 0; i < stars; i++) { g.fillStyle = `rgba(225,235,255,${.2 + r() * .6})`; const s = r() < .94 ? 1.4 : 2.6; g.fillRect(r() * W, r() * r() * 520, s, s); }
    return c;
  }
  function build() {
    const layers = [0, 1, 2].map(i => ({ img: strip(i), speed: [14, 28, 55][i] }));
    layers.forEach(l => l.mirror = mirror(l.img));
    art = { layers, sky: sky(260), cars: ["#d85a6a", "#4f8fd0", "#dfe5f2", "#d9a94f", "#4fae9c"].map(car) };
  }

  function start(canvas, calm) {
    if (!art) build();
    canvas.width = W; canvas.height = H;
    const g = canvas.getContext("2d"), r = rng(5);
    const glints = Array.from({ length: calm ? 25 : 70 }, () => [r() * W, WATER + 8 + r() * 140, 12 + r() * 46, r() * 7]);
    let raf = 0, last = 0, t0 = 0;
    const disc = (x, y, rx, ry, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
    function drawMoon(s) {
      const x = ((s * 6 + 1500) % (W + 300)) - 150, y = 190 + Math.sin(s / 40) * 50;
      disc(x, y, 96, 96, "rgba(255,232,205,.07)"); disc(x, y, 58, 58, "#f8ecd8");
      disc(x - 20, y - 16, 12, 12, "#e2d0b6"); disc(x + 12, y + 24, 8, 8, "#e2d0b6");
      // A Trip to the Moon: the capsule lands in the moon's eye
      g.save(); g.translate(x + 22, y - 10); g.rotate(-.5); g.fillStyle = "#59647d"; g.fillRect(0, -9, 40, 18); disc(40, 0, 7, 9, "#8a96b3"); disc(0, 0, 9, 13, "#c9b596"); g.restore();
    }
    function story(s) {
      // a War of the Worlds tripod striding behind the streets
      const tx = W + 200 - (s * 22 % (W + 900)), step = Math.sin(s * 1.6) * 16;
      g.strokeStyle = "#0e1830"; g.lineWidth = 7; g.beginPath();
      [[-44 + step, 0], [0, -step], [44 - step, step / 2]].forEach(([a]) => { g.moveTo(tx, 470); g.lineTo(tx + a * .5, 600); g.lineTo(tx + a * 1.6, 850); });
      g.stroke(); disc(tx, 460, 54, 24, "#16233f"); disc(tx - 14, 458, 8, 8, "#ff6b5e");
      // the White Rabbit, late, hopping along with his watch
      const rx = (s * 80) % (W + 200) - 100, ry = 846 - Math.abs(Math.sin(s * 5)) * 26;
      disc(rx, ry, 18, 13, "#f4f4fb"); disc(rx + 17, ry - 12, 10, 10, "#f4f4fb"); disc(rx + 13, ry - 30, 4, 14, "#f4f4fb"); disc(rx + 22, ry - 29, 4, 14, "#f4f4fb"); disc(rx - 18, ry - 3, 6, 6, "#f4f4fb"); disc(rx + 28, ry + 2, 6, 6, "#e8c46a");
    }
    function river(s) {
      // Treasure Island's pirate ship
      const px = (s * 26 + 300) % (W + 500) - 250, py = 1000 + Math.sin(s * 1.3) * 4;
      g.fillStyle = "#2b1a16"; g.beginPath(); g.moveTo(px - 90, py - 14); g.lineTo(px + 100, py - 26); g.lineTo(px + 70, py + 18); g.lineTo(px - 70, py + 18); g.fill();
      g.fillStyle = "#4a3226"; g.fillRect(px - 36, py - 130, 6, 116); g.fillRect(px + 34, py - 150, 6, 130);
      g.fillStyle = "#e9dfc8"; [[-33, -118, 34], [37, -138, 42], [37, -84, 36]].forEach(([a, b, w]) => { g.beginPath(); g.moveTo(px + a - w, py + b); g.quadraticCurveTo(px + a + 14, py + b + 20, px + a - w, py + b + 42); g.lineTo(px + a + w, py + b + 42); g.quadraticCurveTo(px + a + w + 16, py + b + 20, px + a + w, py + b); g.fill(); });
      g.fillStyle = "#111"; g.fillRect(px + 40, py - 166, 30, 18); disc(px + 55, py - 157, 5, 5, "#fff");
      // Moby Dick surfacing
      const wx = W - ((s * 34 + 200) % (W + 600)) + 200, up = Math.sin(s / 3) * 12;
      disc(wx, 1052 - up, 110, 30, "#dfe7f2"); disc(wx - 70, 1044 - up, 6, 6, "#1a2540");
      g.fillStyle = "#dfe7f2"; g.beginPath(); g.moveTo(wx + 96, 1052 - up); g.lineTo(wx + 160, 1022 - up); g.lineTo(wx + 148, 1054 - up); g.fill();
      if (Math.sin(s * .8) > .3) { g.strokeStyle = "rgba(220,240,255,.8)"; g.lineWidth = 3; g.beginPath(); g.moveTo(wx - 40, 1024 - up); g.quadraticCurveTo(wx - 45, 975 - up, wx - 72, 992 - up); g.moveTo(wx - 40, 1024 - up); g.quadraticCurveTo(wx - 35, 975 - up, wx - 8, 992 - up); g.stroke(); }
    }
    const slide = (img, x, y) => { x = Math.round(x); g.drawImage(img, x, y); if (x + STRIP < W) g.drawImage(img, x + STRIP, y); };
    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (now - last < 32) return; last = now; t0 = t0 || now;
      const s = (now - t0) / 1000, pace = calm ? .5 : 1;
      const dx = 0, dy = Math.round(Math.sin(s / 23) * 14);
      g.setTransform(1.03, 0, 0, 1.03, -29 + dx, -16 + dy);
      g.drawImage(art.sky, 0, 0);
      drawMoon(s);
      const xs = art.layers.map(l => -((s * l.speed * pace) % STRIP));
      art.layers.forEach((l, i) => slide(l.img, xs[i], 0));
      // elevated line and a sleek train
      g.fillStyle = "#0a1228"; g.fillRect(0, 838, W, 5);
      const tx = (s * 150 * pace) % 4200 - 900;
      g.fillStyle = "#c3d2ee"; g.beginPath(); g.moveTo(tx, 810); g.lineTo(tx + 600, 810); g.quadraticCurveTo(tx + 648, 814, tx + 660, 838); g.lineTo(tx, 838); g.fill();
      g.fillStyle = "#14213f"; g.fillRect(tx + 8, 817, 606, 11); g.fillStyle = "#ffe4ad"; for (let i = 16; i < 600; i += 34) g.fillRect(tx + i, 818, 24, 9);
      story(s);
      // road
      g.fillStyle = grad(g, 0, DECK, 0, WATER, [[0, "#0c1228"], [1, "#151b36"]]); g.fillRect(0, DECK, W, WATER - DECK);
      g.fillStyle = "rgba(170,190,240,.35)"; g.fillRect(0, DECK, W, 2);
      for (let i = 0; i < 6; i++) {
        const right = i % 2 === 0, x = ((s * (90 + i * 14) * pace + i * 430) % 2500) - 280;
        g.save(); if (!right) { g.translate(W, 0); g.scale(-1, 1); } g.drawImage(art.cars[i % 5], x, right ? 882 : 857); g.restore();
      }
      g.fillStyle = "rgba(160,185,240,.4)"; g.fillRect(0, WATER - 3, W, 3);
      // river
      g.fillStyle = grad(g, 0, WATER, 0, H, [[0, "#1a2550"], [1, "#040816"]]); g.fillRect(0, WATER, W, H - WATER);
      art.layers.forEach((l, i) => slide(l.mirror, xs[i], WATER));
      river(s);
      for (const [x, y, w, p] of glints) { g.fillStyle = `rgba(255,214,160,${.1 + .2 * Math.abs(Math.sin(s * 1.2 + p))})`; g.fillRect((x + Math.sin(s * .6 + p) * 18), y, w, 1.5); }
    }
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }
  return { start };
})();
