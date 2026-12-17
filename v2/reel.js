// Rewind reel (grey ribbons on white since 2026-12-17): two curved ribbons carry the year's photos past each other.
// Each ribbon is a cubic curve across a 1440 x 640 stage. A strip of rounded photos
// (painted once into an offscreen texture) is laid along the curve in thin slices,
// each slice turned to the curve and scaled by its depth, over the ribbon's own
// gradient and a sheen. The section is pinned (.crew-pin) and works on scroll: the
// photos run along the ribbons (the two in opposite directions) only as the page
// scrolls, and over the last part of the hold the ribbons draw back to the sides
// with swallowtail ends; then a wall of three drifting rows of photos rises in their
// place on its own (.fan.wall); scrolling up plays it backwards. Idle when nothing moves.
(() => {
  const stage = document.querySelector(".reel");
  if (!stage) return;
  const cv = stage.querySelector(".reel-c"), gl = stage.querySelector(".reel-glow");
  const ctx = cv.getContext("2d"), gctx = gl.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SW = 1440, SH = 640, T = 214;          // stage size, ribbon thickness (stage px)
  const OY = 170, OB = 130, CH = SH + OY + OB;  // the canvas runs past the stage so no ribbon is cut by its box
  const SLICE = 2.5;                           // slice length along the curve

  const A = "assets/", L = A + "life/";
  const RIBBONS = [
    { // violet to blue, rising to the right, photos travel up the ribbon
      p: [[-260, 380], [300, 370], [900, 250], [1720, -90]],
      depth: (t) => 0.8 + 0.36 * t + 0.08 * Math.sin(Math.PI * t),
      colors: ["#d6d8de", "#cfd2d9", "#c8cbd3", "#cdd0d7", "#d3d5db", "#dadce1"],
      speed: 34, from: "start",
      photos: [L + "hustle-1.jpg", L + "celebrate-1.jpg", A + "team-rooftop.jpg", L + "play-1.jpg", L + "hustle-2.jpg", L + "celebrate-2.jpg", A + "pol-hustle-a.jpg", L + "play-2.jpg", L + "celebrate-3.jpg"],
    },
    { // green to lime, lower and flatter, photos travel the other way
      p: [[-260, 660], [420, 500], [1000, 460], [1720, 250]],
      depth: (t) => 1.2 - 0.34 * t + 0.06 * Math.sin(Math.PI * t),
      colors: ["#c9ccd4", "#d1d3da", "#d8dadf", "#d0d3d9", "#c7cad2", "#d4d6dc"],
      speed: -30, from: "end",
      photos: [L + "play-3.jpg", L + "hustle-3.jpg", L + "celebrate-4.jpg", A + "pol-play-a.jpg", L + "play-4.jpg", L + "hustle-4.jpg", L + "celebrate-5.jpg", A + "pol-celebrate-c.jpg", L + "play-5.jpg"],
    },
  ];

  // ---- curve geometry: points, angle, depth, arc length and texture length ----
  const bez = (p, t) => {
    const u = 1 - t;
    return [
      u * u * u * p[0][0] + 3 * u * u * t * p[1][0] + 3 * u * t * t * p[2][0] + t * t * t * p[3][0],
      u * u * u * p[0][1] + 3 * u * u * t * p[1][1] + 3 * u * t * t * p[2][1] + t * t * t * p[3][1],
    ];
  };
  const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  RIBBONS.forEach((r) => {
    const N = 1400, pts = [];
    let s = 0, prev = bez(r.p, 0);
    for (let i = 0; i <= N; i++) {
      const t = i / N, q = bez(r.p, t);
      s += Math.hypot(q[0] - prev[0], q[1] - prev[1]);
      pts.push({ t, x: q[0], y: q[1], s });
      prev = q;
    }
    r.len = s;
    // resample every SLICE px of arc length
    const sl = [];
    let j = 0, u = 0;
    const rgb = r.colors.map(hexRgb);
    for (let d = 0; d <= s; d += SLICE) {
      while (j < N && pts[j + 1].s < d) j++;
      const a = pts[j], b = pts[Math.min(N, j + 1)];
      const f = b.s > a.s ? (d - a.s) / (b.s - a.s) : 0;
      const t = a.t + (b.t - a.t) * f;
      const x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f;
      const q1 = bez(r.p, Math.max(0, t - 0.002)), q2 = bez(r.p, Math.min(1, t + 0.002));
      const ang = Math.atan2(q2[1] - q1[1], q2[0] - q1[0]);
      const dep = r.depth(t);
      // gradient along the ribbon by screen position
      const cx = Math.min(1, Math.max(0, x / SW)) * (rgb.length - 1);
      const k = Math.min(rgb.length - 2, Math.floor(cx)), m = cx - k;
      const c = rgb[k].map((v, n) => Math.round(v + (rgb[k + 1][n] - v) * m));
      // light: nearer is brighter
      const shade = Math.max(0, 0.12 - (dep - 0.85) * 0.35);
      sl.push({ d, x, y, ang, dep, u, color: `rgb(${c})`, shade });
      u += SLICE / dep;                          // the texture runs slower where the ribbon is near
    }
    r.slices = sl;
    r.texLen = u;
    r.offset = 0;
  });

  // ---- the photo strip, painted once per ribbon ----
  const RES = 2;                                 // texture px per stage px
  const PH = T * 0.8, PW = PH * 1.42, GAP = T * 0.11, R = 22;
  const load = (src) => new Promise((ok) => {
    const im = new Image();
    im.decoding = "async";
    im.onload = () => ok(im); im.onerror = () => ok(null);
    im.src = src;
  });
  const roundRect = (c, x, y, w, h, r) => {
    c.beginPath();
    c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  };
  const paintStrip = (r, imgs) => {
    const step = PW + GAP, loop = imgs.length * step;
    const pad = 260;                              // extra so a slice never reads past the end
    const tex = document.createElement("canvas");
    tex.width = Math.ceil((loop + pad) * RES); tex.height = Math.ceil(T * RES);
    const c = tex.getContext("2d");
    c.scale(RES, RES);
    for (let x = GAP / 2, i = 0; x < loop + pad; x += step, i++) {
      const im = imgs[i % imgs.length];
      const y = (T - PH) / 2;
      c.save();
      roundRect(c, x, y, PW, PH, R);
      c.clip();
      c.fillStyle = "#111"; c.fillRect(x, y, PW, PH);
      if (im) {
        const s = Math.max(PW / im.naturalWidth, PH / im.naturalHeight);
        const sw = PW / s, sh = PH / s;
        c.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, x, y, PW, PH);
      }
      c.restore();
      // a thin light rim, as the reference's photo edges catch the light
      c.save(); roundRect(c, x + 0.5, y + 0.5, PW - 1, PH - 1, R);
      c.strokeStyle = "rgba(15,20,36,.08)"; c.lineWidth = 1; c.stroke(); c.restore();
    }
    r.tex = tex; r.loop = loop;
  };

  // ---- canvas sizing (the page is zoomed to the window, so read the drawn size) ----
  let k = 1;
  const size = () => {
    const w = stage.getBoundingClientRect().width || SW;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    k = (w / SW) * dpr;
    cv.width = lay.width = Math.round(SW * k); cv.height = lay.height = Math.round(CH * k);
    gl.width = Math.round(SW * k * 0.25); gl.height = Math.round(CH * k * 0.25);
    blurC.width = Math.round(EDGE * k * BL); blurC.height = Math.round(CH * k * BL);
    glowAt = -1;
  };

  // depth of field at the sides: each edge strip is copied small, blurred, and laid back
  // over itself under a fading mask (the sharp ribbon shows through toward the middle)
  const EDGE = 80, BL = 0.25;           // the blur covers only the outer 80px of each side
  const lay = document.createElement("canvas"), lctx = lay.getContext("2d");   // one ribbon at a time, so its notch cuts only itself
  const blurC = document.createElement("canvas"), bctx = blurC.getContext("2d");
  const softEdges = () => {
    const w = blurC.width, h = blurC.height, ew = EDGE * k;
    [0, 1].forEach((side) => {
      const sx = side ? cv.width - ew : 0;
      bctx.globalCompositeOperation = "copy";
      bctx.filter = "blur(" + (10 * (k / (window.devicePixelRatio > 1 ? 2 : 1))).toFixed(1) + "px)";
      bctx.drawImage(cv, sx, 0, ew, cv.height, 0, 0, w, h);
      bctx.filter = "none";
      bctx.globalCompositeOperation = "destination-in";
      const g = bctx.createLinearGradient(side ? w : 0, 0, side ? 0 : w, 0);
      g.addColorStop(0, "#000"); g.addColorStop(0.3, "#000"); g.addColorStop(1, "transparent");
      bctx.fillStyle = g; bctx.fillRect(0, 0, w, h);
      ctx.drawImage(blurC, 0, 0, w, h, sx, 0, ew, cv.height);
    });
    bctx.globalCompositeOperation = "source-over";
  };

  // the visible span of a ribbon for a show amount f (0..1), and the notch depth
  const span = (r, f) => {
    const e = r.len * f;
    return r.from === "start" ? [0, e, "end"] : [r.len - e, r.len, "start"];
  };

  const edge = [];
  const drawRibbon = (c, r, f, scale, withPhotos) => {
    if (f <= 0) return;
    const [a, b, cutAt] = span(r, f);
    const H2 = T / 2;
    for (let pass = withPhotos ? 0 : 1; pass < 2; pass++)
    for (const s of r.slices) {
      if (s.d < a || s.d > b) continue;
      const cs = Math.cos(s.ang) * s.dep * scale, sn = Math.sin(s.ang) * s.dep * scale;
      c.setTransform(cs, sn, -sn, cs, s.x * scale, (s.y + OY) * scale);
      const w = SLICE / s.dep + 0.7;             // overlap a hair so no seams show
      if (withPhotos ? pass === 0 : true) { c.fillStyle = s.color; c.fillRect(0, -H2, w, T); }
      else if (r.tex) {
        let u = (s.u + r.offset) % r.loop; if (u < 0) u += r.loop;
        c.drawImage(r.tex, u * RES, 0, w * RES, T * RES, 0, -H2, w, T);
      }
      if (withPhotos && pass === 1) edge.push(s);
    }
    c.setTransform(scale, 0, 0, scale, 0, 0);
    if (!withPhotos || edge.length < 2) { c.setTransform(1, 0, 0, 1, 0, 0); return; }
    // one pass each for the light, so nothing doubles up where slices overlap
    const at = (s, v) => [s.x - Math.sin(s.ang) * v * s.dep, s.y + OY + Math.cos(s.ang) * v * s.dep];
    const band = (v0, v1, fill) => {
      c.beginPath();
      edge.forEach((s, i) => { const q = at(s, v0); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); });
      for (let i = edge.length - 1; i >= 0; i--) { const q = at(edge[i], v1); c.lineTo(q[0], q[1]); }
      c.closePath(); c.fillStyle = fill; c.fill();
    };
    const shade = c.createLinearGradient(edge[0].x, edge[0].y, edge[edge.length - 1].x, edge[edge.length - 1].y);
    for (let i = 0; i <= 8; i++) { const s = edge[Math.round((edge.length - 1) * i / 8)]; shade.addColorStop(i / 8, `rgba(0,0,0,${s.shade.toFixed(3)})`); }
    band(-H2, H2, shade);
    band(-H2, -H2 + 4, "rgba(255,255,255,.7)");
    band(-H2 + 4, -H2 + 24, "rgba(255,255,255,.18)");
    band(H2 - 22, H2, "rgba(15,20,36,.06)");
    band(H2 - 2, H2, "rgba(15,20,36,.10)");
    if (f < 1) {
      const end = cutAt === "end" ? edge[edge.length - 1] : edge[0];
      const depth = H2 * 1.05 * end.dep;
      const tip = edge.reduce((m, s) => Math.abs(Math.abs(s.d - end.d) - depth) < Math.abs(Math.abs(m.d - end.d) - depth) ? s : m, end);
      const dir = cutAt === "end" ? 1 : -1, ox = Math.cos(end.ang) * 4 * dir, oy = Math.sin(end.ang) * 4 * dir;
      const p1 = at(end, -H2 - 4), p2 = at(end, H2 + 4), p3 = at(tip, 0);
      c.globalCompositeOperation = "destination-out";
      c.beginPath(); c.moveTo(p1[0] + ox, p1[1] + oy); c.lineTo(p3[0], p3[1]); c.lineTo(p2[0] + ox, p2[1] + oy); c.closePath();
      c.fillStyle = "#000"; c.fill();
      c.globalCompositeOperation = "source-over";
    }
    edge.length = 0;
    c.setTransform(1, 0, 0, 1, 0, 0);
  };

  // ---- show amount from scroll: grow in as the stage arrives, draw back as it leaves ----
  const smooth = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  // the pinned track: p runs 0 to 1 while the section is held; below 0 on the way in
  const track = stage.closest(".crew"), pin = stage.closest(".crew-pin");
  const TRAVEL = 1500;                         // how far the photos run along a ribbon over the hold
  const progress = () => {
    const rc = track.getBoundingClientRect(), ph = pin.getBoundingClientRect().height;
    return -rc.top / Math.max(1, rc.height - ph);
  };
  const showAmount = (p) => {
    const rc = stage.getBoundingClientRect(), vh = innerHeight;
    const inn = smooth((vh - rc.top) / (vh * 0.6));          // grow in as the stage arrives
    const out = smooth((p - 0.5) / 0.16);                    // draw back from half way through the hold
    return inn * (1 - out);
  };

  let glowAt = -1, show = 0, shown = 0, last = 0, travel = 0, raf = 0, visible = false;

  // ---- the photo wall: opens on its own once the ribbons have drawn back, closes on the way back up ----
  const fan = stage.closest(".crew-pin").querySelector(".fan");
  let fanOpen = false;
  const fanShow = (on) => {
    if (!fan || on === fanOpen) return;
    fanOpen = on;
    fan.classList.toggle("in", on);
  };
  const frame = (now) => {
    raf = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    const p = progress();
    show = showAmount(p);
    const ease = still ? 1 : Math.min(1, dt * 8 || 1);
    shown += (show - shown) * ease;
    const f = Math.abs(shown - show) < 0.001 ? show : shown;
    // the photos move only with the scroll, eased so a wheel step glides
    const goal = Math.min(1, Math.max(-0.5, p / 0.66)) * TRAVEL;
    travel += (goal - travel) * ease;
    if (Math.abs(goal - travel) < 0.05) travel = goal;
    RIBBONS.forEach((r) => { r.offset = Math.sign(r.speed) * travel; });
    // once the ribbons have drawn back, the fan opens on its own (and closes on the way back up)
    fanShow(p > 0.66);
    // past that point the scroll carries the text and the wall up, one for one, until the wall's top row is 44px from the top
    if (fan) {
      const sc = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--s")) || innerWidth / 1440;
      const cs = getComputedStyle(fan), v = (n) => parseFloat(cs.getPropertyValue(n)) || 0;
      const foot = v("--wy") + 3 * v("--th") + 2 * v("--gap");
      const ph = pin.getBoundingClientRect().height / sc, range = (track.getBoundingClientRect().height - pin.getBoundingClientRect().height) / sc;
      // far enough that the wall's top row sits 64px from the top, the same as View Gallery's distance from the bottom (the heading and subheading leave the screen),
      // and further if the wall's foot would still be below the screen
      const room = Math.max(v("--wy") - 64, foot - (ph - 24));
      const lift = Math.min(room, Math.max(0, (p - 0.66) * range));
      pin.style.setProperty("--lift", lift.toFixed(1));
    }
    const settling = Math.abs(goal - travel) > 0.05 || Math.abs(show - shown) > 0.001;
    ctx.clearRect(0, 0, cv.width, cv.height);
    RIBBONS.forEach((r) => {
      if (f <= 0) return;
      lctx.clearRect(0, 0, lay.width, lay.height);
      drawRibbon(lctx, r, f, k, true);
      ctx.drawImage(lay, 0, 0);
    });
    if (f > 0) softEdges();
    if (Math.abs(glowAt - f) > 0.004) {
      gctx.clearRect(0, 0, gl.width, gl.height);
      RIBBONS.forEach((r) => drawRibbon(gctx, r, f, k * 0.25, false));
      glowAt = f;
    }
    if (visible && settling) raf = requestAnimationFrame(frame);
  };
  const kick = () => { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };

  Promise.all(RIBBONS.map((r) => Promise.all(r.photos.map(load)).then((imgs) => paintStrip(r, imgs)))).then(() => {
    size();
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) kick(); }, { rootMargin: "120px 0px" }).observe(track);
    addEventListener("resize", () => { size(); kick(); });
    addEventListener("scroll", kick, { passive: true });
    kick();
  });
})();
