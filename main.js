// Scale the 1440px Figma canvas to the window width.
function fit() {
  document.documentElement.style.setProperty("--s", String(window.innerWidth / 1440));
}
fit();
window.addEventListener("resize", fit);

// Hero videos play one after another, then the list starts again.
// Shortly before a clip ends it is pushed out to the left while the next one
// (already loaded, waiting off the right edge) slides in, both still playing.
const videos = [...document.querySelectorAll(".hero-video")];
const video = videos[0];
const slides = videos.map((v) => v.closest(".hero-slide"));
// One dot per clip: a dot with no video behind it would be a dead control.
const dotHost = document.getElementById("heroDots");
if (dotHost && videos.length < 2) dotHost.style.display = "none"; // one clip: nothing to choose
if (dotHost) dotHost.innerHTML = videos.map((_, i) =>
  `<span class="dot${i ? "" : " active"}" role="button" tabindex="0" aria-label="Video ${i + 1}"></span>`).join("");
const dots = [...document.querySelectorAll("#heroDots .dot")];
const SLIDE = 1.2; // seconds, matches the CSS transition
let current = 0;
let sliding = false;
const playV = (v) => v.play().catch(() => {});

function setDot(i) {
  dots.forEach((d, k) => {
    d.classList.toggle("active", k === i % dots.length);
    d.style.setProperty("--p", "0");
  });
}

// Each clip has its own heading. As the new clip pushes in from the right,
// the old words leave to the left and the new ones arrive from the left.
const copies = [...document.querySelectorAll(".hero-copy .hc")];
function setCopy(i) {
  document.querySelector(".hero-bg")?.classList.toggle("is-office", !!slides[i]?.classList.contains("is-office-slide")); // its own colour grade
  document.querySelector(".hero-bg")?.classList.toggle("is-v3", !!slides[i]?.classList.contains("is-v3-slide")); // v3's look for the CashKaro-wall clip
  copies.forEach((c, k) => {
    const on = k === i;
    if (!on && c.classList.contains("is-on")) {
      c.classList.add("is-leaving");
      setTimeout(() => c.classList.remove("is-leaving"), 700);
    }
    c.classList.toggle("is-on", on);
    c.setAttribute("aria-hidden", String(!on));
  });
}

function advance(to = (current + 1) % videos.length) {
  if (sliding || videos.length < 2 || to === current) return;
  sliding = true;
  const outV = videos[current], out = slides[current];
  const next = to;
  const incV = videos[next], inc = slides[next];
  inc.classList.add("no-anim");
  inc.classList.remove("is-out", "is-on"); // park it off the right edge
  incV.currentTime = 0;
  void inc.offsetWidth;
  inc.classList.remove("no-anim");
  playV(incV);
  out.classList.replace("is-on", "is-out");
  inc.classList.add("is-on");
  current = next;
  setDot(current);
  setCopy(current);
  setTimeout(() => {
    outV.pause();
    out.classList.add("no-anim");
    out.classList.remove("is-out"); // back to the waiting spot, unseen
    void out.offsetWidth;
    out.classList.remove("no-anim");
    sliding = false;
  }, SLIDE * 1000 + 50);
}

videos.forEach((v, i) => {
  v.addEventListener("timeupdate", () => {
    if (i === current && v.duration && v.duration - v.currentTime <= SLIDE) advance();
  });
  v.addEventListener("ended", () => {
    if (i !== current) return;
    if (videos.length < 2) { v.currentTime = 0; playV(v); } else advance();
  });
});

// A dot pressed jumps to its clip. The whole strip takes the press and the
// nearest dot wins, so a 12px dot is not a 12px target.
const dotBar = document.getElementById("heroDots");
if (dotBar) dotBar.addEventListener("click", (e) => {
  let best = 0, gap = Infinity;
  dots.forEach((d, k) => {
    const r = d.getBoundingClientRect(), dx = Math.abs(e.clientX - (r.left + r.width / 2));
    if (dx < gap) { gap = dx; best = k; }
  });
  if (best < videos.length) advance(best);
});
dots.forEach((d, k) => d.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (k < videos.length) advance(k); }
}));

// Pause the falling notes while the hero is off screen.
const heroBg = document.querySelector(".hero-bg");
if (heroBg && "IntersectionObserver" in window) {
  new IntersectionObserver(([e]) => heroBg.classList.toggle("offscreen", !e.isIntersecting)).observe(heroBg);
}

// The long dot fills as the current clip plays.
(function tick() {
  const v = videos[current];
  const d = dots[current % dots.length];
  if (v && d && v.duration) d.style.setProperty("--p", String(Math.min(1, v.currentTime / v.duration)));
  // Slow zoom: each clip grows from 100% to 126% over its own running time.
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) slides.forEach((sl, i) => {
    const vv = videos[i];
    if (vv.duration) sl.style.setProperty("--zoom", String(1 + 0.26 * Math.min(1, vv.currentTime / vv.duration)));
  });
  requestAnimationFrame(tick);
})();

if (video) {
  playV(video);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) playV(videos[current]); });
}

// Start the landing entrance once the fonts and the video's first frame are in
// (or after 1.5s at most, so a slow video never holds the page back).
let started = false;
const onReady = [];
const start = () => {
  if (started) return;
  started = true;
  requestAnimationFrame(() => {
    document.documentElement.classList.add("ready");
    onReady.forEach((f) => f());
  });
};
const videoReady = new Promise((r) => {
  if (!video || video.readyState >= 2) return r();
  video.addEventListener("loadeddata", r, { once: true });
});
Promise.all([document.fonts.ready, videoReady]).then(start);
setTimeout(start, 1500);

// ---------- Job cards (two rows of three) ----------
// Icons: 24px line glyphs (stroke = currentColor), drawn in the avatar's grey disc.
const ICON = {
  server: '<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01M11 7.5h6M11 16.5h6"/>',
  pen: '<path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="M2 2l7.586 7.586"/><circle cx="11" cy="11" r="2"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5 5-2z"/>',
  chart: '<path d="M3 3v18h18"/><path d="M8 17v-5M13 17V8M18 17v-8"/>',
  megaphone: '<path d="M3 11v2a1 1 0 0 0 1 1h3l6 4V6L7 10H4a1 1 0 0 0-1 1z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19.5 5.5a9 9 0 0 1 0 13"/>',
  handshake: '<path d="M11 17l2 2a1.4 1.4 0 0 0 2-2"/><path d="M14 14l2.5 2.5a1.4 1.4 0 0 0 2-2l-3.9-3.9a2.8 2.8 0 0 0-4 0l-.9.9a1.4 1.4 0 0 1-2-2l2.8-2.8a3.9 3.9 0 0 1 4.6-.6l.5.3a2 2 0 0 0 1.4.2L21 6"/><path d="M21 5l1 9h-2"/><path d="M3 5l-1 9 6.5 6.5a1.4 1.4 0 0 0 2-2"/><path d="M3 6h8"/>',
};
const JOBS = [
  { icon: "server", dept: "Engineering", role: "Senior Backend Engineer", exp: "4-5 Years" },
  { icon: "pen", dept: "Design", role: "Senior Product Designer", exp: "4-6 Years" },
  { icon: "compass", dept: "Product", role: "Product Manager", exp: "3-5 Years" },
  { icon: "chart", dept: "Analytics", role: "Senior Data Analyst", exp: "2-4 Years" },
  { icon: "megaphone", dept: "Marketing", role: "Performance Marketer", exp: "3-5 Years" },
  { icon: "handshake", dept: "Partnerships", role: "Brand Partnerships Lead", exp: "5-7 Years" },
];
const job = (j) => `
  <div class="job-wrap" data-href="job.html?role=${j.role.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}">
  <span class="job-plate p2"></span><span class="job-plate p1"></span>
  <article class="job">
    <div class="job-top">
      <div class="avatar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[j.icon]}</svg></div>
      <div class="job-meta">
        <div class="job-names">
          <p class="job-dept">${j.dept}</p>
          <p class="job-role">${j.role}</p>
        </div>
        <div class="tags">
          <span class="tag" style="background:#dedede8c">FULL TIME</span>
          <span class="tag" style="background:#e6f7fc">GURUGRAM</span>
        </div>
      </div>
    </div>
    <div class="job-foot">
      <div class="dash"><div class="dash-in"><img src="assets/01d2639cc21dc723.svg" alt=""></div></div>
      <div class="job-row">
        <p class="job-exp">${j.exp}</p>
        <a class="apply" href="job.html?role=${j.role.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}"><span class="apply-label">Apply Now</span><svg class="apply-arrow" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8h11M8.5 3.5 13 8l-4.5 4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></a>
      </div>
    </div>
  </article>
  </div>`;
document.getElementById("positions").innerHTML = JOBS.map(job).join("");
document.getElementById("positions").addEventListener("click", (e) => {
  const w = e.target.closest(".job-wrap");
  if (w && !e.target.closest("a")) location.href = w.dataset.href;
});

// ---------- Brand trail ----------
const brands = [
  ["Nykaa", "ba6798422fd314dc"], ["Cleartrip Flights", "41bfe1ca2f23610f"], ["MakeMyTrip Hotels", "47ba078b994fd21a"],
  ["AJIO", "44724ef41470ed06"], ["Times Prime", "1fb0bbcbb91fcc51"], ["Myntra", "10a1478fc9b8962c"],
  ["Agoda", "0e18cf8639e4b0b2"], ["Amazon", "5e89a547bce5ec42"], ["Flipkart", "ec3220d9529a8293"], ["Libas", "9cbf5ea328ba93d7"],
];
const brandSet = (hidden) => `<div class="brand-set"${hidden ? ' aria-hidden="true"' : ""}>${brands
  .map(([n, f]) => `<div class="brand"><img src="assets/${f}.webp" alt="${hidden ? "" : n}"></div>`).join("")}</div>`;
document.getElementById("brands").innerHTML = `<div class="brand-track">${brandSet(false)}${brandSet(true)}</div>`;

// ---------- Our Story taped cards ----------
const story = [
  { box: [151.49, 539.9, 348.448, 440.301], rot: 4, img: "802ff41fe0ac1581", panel: "#ffe6e3", tape: "#f28b82e0", numC: "#e0574a",
    num: "{01}", label: "THE SPARK", title: "It all started with a honeymoon.",
    body: "Planning their honeymoon, Rohan and Swati Bhargava found they could earn money back on their bookings." },
  { box: [810, 853.04, 344.86, 435.758], rot: -3.5, img: "6437740d4e0c13e3", panel: "#ddf3f7", tape: "#6cc5d3e0", numC: "#1f9aae",
    num: "{02}", label: "TAKING THE LEAP", title: "From an idea to a business.",
    body: "Rohan and Swati left finance to launch Pouring Pounds, a cashback platform in the UK." },
  { box: [200, 1380.71, 338.844, 452.54], rot: -2.5, img: "7132cfac862a3f5a", panel: "#fff3cf", tape: "#edc85be0", numC: "#b98300",
    num: "{03}", label: "A BIGGER BELIEF", title: "When others believed in our dream.",
    body: "Kalaari Capital and Mr. Ratan Tata backed our vision to make a difference in millions of lives." },
  { box: [768.6, 1739.9, 343.584, 475.118], rot: 3, img: "story-today-diwali", panel: "#e0f4e5", tape: "#6bc48ae0", numC: "#2e9e55",
    num: "{04}", label: "THE NEXT CHAPTER", title: "And we're just getting started.",
    body: "From one idea to a family of products helping India shop, save and earn. Come build what comes next with us." },
];
document.getElementById("storyCards").innerHTML = story.map((c) => `
  <div class="tilt" style="left:${c.box[0]}px;top:${c.box[1]}px;width:${c.box[2]}px;height:${c.box[3]}px">
    <div class="tstack"><div class="tdots${c.rot < 0 ? " flip" : ""}" aria-hidden="true">
      <svg class="tdot-arc" viewBox="0 0 60 60"><path d="M6 54 C6 30 18 12 40 6" fill="none" stroke="#cfdde0" stroke-width="7" stroke-linecap="round"/></svg>
      <i style="--x:95%;--y:-7%;--s:100px;--c:#93d2b9"></i>
      <i style="--x:40%;--y:-5%;--s:20px;--c:#f2c94c"></i>
      <i style="--x:-12%;--y:36%;--s:21px;--c:#e8668a"></i>
      <i style="--x:108%;--y:81%;--s:20px;--c:#7b5ea7"></i>
      <i style="--x:-2%;--y:104%;--s:84px;--c:#ef8045"></i>
    </div>
    <article class="tcard" style="rotate:${c.rot}deg">
      <div class="tphoto"><img src="assets/${c.img}.webp" alt=""></div>
      <div class="tpanel" style="background:${c.panel}">
        <div class="tspace"></div>
        <h3 class="ttitle">${c.title}</h3>
        <p class="tbody">${c.body}</p>
      </div>
      <div class="tape-box"><div class="tape" style="background:${c.tape}"></div></div>
    </article></div>
  </div>`).join("");

// ---------- Team cards ----------
const team = [
  { name: "Yogesh Nandarapu", role: "Senior Engineering Manager", img: "b67da8ac86f4bbb1", size: 320, top: -27,
    quote: "Working here is like a dream come true. At CashKaro, my ideas actually ship, my teammates cheer each other on, and every day I learn something that makes me better.\"" },
  { name: "Mohsin Fazal Dingankar", role: "Senior Director", img: "70e4ab15d8c03a2d", size: 288.831, top: -27,
    quote: "From my first week, CashKaro felt like home. Leaders listen, small teams move fast, and I own real projects that reach millions of shoppers. I look forward to Mondays noW." },
  { name: "Devendra", role: "Senior Design Director", img: "4dc73139459059aa", size: 289.602, top: -10.94,
    quote: "I joined CashKaro to grow, and I have grown faster than I imagined. The learning sessions, the mentors, and the freedom to experiment have shaped my career in every way." },
  { name: "Harmeet", role: "Product Manager", img: "1b199d6ca25ae305", size: 287.598, top: -23.6,
    quote: "CashKaro is where work and fun truly meet. We celebrate wins together, laugh through movie nights and holiday parties, and still build products that save people money ." },
];
const teamCard = (t, clone) => `
  <article class="tm"${clone ? ' aria-hidden="true"' : ""}>
    <div class="tm-photo"><img style="width:${t.size}px;height:${t.size}px;top:${t.top}px" src="assets/${t.img}.webp" alt="${clone ? "" : t.name}"></div>
    <div class="tm-text">
      <div class="tm-head">
        <p class="tm-name">${t.name}</p>
        <div class="tm-rule"><img src="assets/d43899dd7777eaf3.svg" alt=""></div>
      </div>
      <p class="tm-quote"><span class="tm-qmark" aria-hidden="true">&ldquo;</span>${t.quote}</p>
    </div>
  </article>`;
// ---------- Team stories: an open card in the middle, framed portraits stepping back on each side ----------
// Two copies of the set ride one loop of 8 places, so each side always shows two portraits.
{
  const stage = document.getElementById("teamStage");
  const dotsEl = document.getElementById("teamDots");
  const carousel = stage.parentElement;
  const AUTO = 1300; // the 0.8s slide, then each card rests half a second before the next
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const N = team.length, LOOP = N * 2;
  let cur = 0, timer = 0, hover = false, visible = false;
  // Signed distance of item k from the open card on the loop: -3..4 (shown -2..2).
  const off = (k) => { let d = (((k - cur) % LOOP) + LOOP) % LOOP; if (d > LOOP / 2) d -= LOOP; return d; };
  const items = team.concat(team).map((t, k) => {
    const el = document.createElement("button");
    el.type = "button";
    el.className = "ts";
    el.innerHTML = `
      <div class="ts-text"><div class="ts-text-in">
        <p class="ts-name">${t.name}</p>
        <p class="ts-quote"><span class="ts-qmark" aria-hidden="true">&ldquo;</span>${t.quote.replace(/"$/, "")}</p>
        <p class="ts-role">${t.role}</p>
      </div></div>
      <div class="ts-photo"><img src="assets/${t.img}.webp" alt="" draggable="false"></div>`;
    el.addEventListener("click", () => { if (moved) return; const d = off(k); if (d) go(cur + d); });
    stage.appendChild(el);
    return el;
  });
  dotsEl.style.setProperty("--ts-auto", AUTO + "ms");
  const dots = team.map((t, i) => {
    const d = document.createElement("button");
    d.type = "button"; d.className = "ts-dot"; d.setAttribute("role", "tab");
    d.setAttribute("aria-label", t.name); d.innerHTML = "<i></i>";
    d.addEventListener("click", () => { let s = ((i - cur) % N + N) % N; if (s > N / 2) s -= N; go(cur + s); });
    dotsEl.appendChild(d);
    return d;
  });
  const render = () => {
    items.forEach((el, k) => {
      const d = off(k), on = d === 0, shown = Math.abs(d) <= 2;
      el.dataset.slot = Math.max(-3, Math.min(3, d));
      el.tabIndex = shown ? 0 : -1;
      el.setAttribute("aria-hidden", shown ? "false" : "true");
      el.setAttribute("aria-label", on ? `${team[k % N].name}, ${team[k % N].role}: ${team[k % N].quote}` : `Show ${team[k % N].name}`);
    });
    const a = ((cur % N) + N) % N;
    dots.forEach((d, i) => {
      d.setAttribute("aria-selected", i === a ? "true" : "false");
      const fill = d.firstChild; fill.style.animation = "none"; void fill.offsetWidth; fill.style.animation = "";
    });
  };
  const schedule = () => { clearTimeout(timer); if (!reduce && !hover && visible) timer = setTimeout(() => go(cur + 1), AUTO); };
  const hold = () => dotsEl.classList.toggle("held", hover || !visible);
  const go = (to) => { cur = to; render(); schedule(); };
  carousel.addEventListener("mouseenter", () => { hover = true; hold(); clearTimeout(timer); });
  carousel.addEventListener("mouseleave", () => { hover = false; hold(); render(); schedule(); });
  carousel.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); go(cur + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); go(cur - 1); }
  });
  // Swipe or drag sideways to step.
  let sx = null, moved = false;
  stage.addEventListener("pointerdown", (e) => { sx = e.clientX; moved = false; });
  addEventListener("pointerup", (e) => {
    if (sx === null) return;
    const dx = e.clientX - sx; sx = null;
    if (Math.abs(dx) > 40) { moved = true; go(cur + (dx < 0 ? 1 : -1)); setTimeout(() => (moved = false)); }
  });
  if ("IntersectionObserver" in window)
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; hold(); schedule(); }).observe(carousel);
  else visible = true;
  render(); hold(); schedule();
}

// ---------- Our Story: pieces appear as they scroll into view ----------
// Text and cards rise in; stickers, the coin and the star pop in. Pieces that
// enter together are staggered so they arrive one after another.
const storyEl = document.querySelector(".story");
const mark = (sel, cls) => storyEl.querySelectorAll(sel).forEach((el) => el.classList.add(...cls));
[".hashtag", ".story-header > *", ".year", "#storyCards > .tilt"].forEach((s) => mark(s, ["rv"]));
mark(":scope > .tilt", ["rv", "pop"]);
// Chapters 2 to 4 (card, year, sticker) wait for the timeline to reach them: the
// scroll observer leaves them alone and the timeline below shows them.
const chapters = (() => {
  const cardsEls = [...storyEl.querySelectorAll("#storyCards > .tilt")];
  const years = [...storyEl.querySelectorAll(".year")];
  const sticker = (txt) => [...storyEl.querySelectorAll(":scope > .tilt")].find((t) => t.textContent.trim() === txt);
  return [
    [cardsEls[1], years[1], sticker("London, UK")],
    [cardsEls[2], years[2], sticker("#believers")],
    [cardsEls[3], years[3], sticker("#nextchapter")],
  ].map((els) => els.filter(Boolean));
})();
const gated = new Set(chapters.flat());
const io = new IntersectionObserver((entries) => {
  entries.filter((e) => e.isIntersecting).forEach((e, i) => {
    e.target.style.setProperty("--d", `${i * 0.12}s`);
    e.target.classList.add("in");
    io.unobserve(e.target);
  });
}, { rootMargin: "0px 0px -12% 0px" });
storyEl.querySelectorAll(".rv").forEach((el) => { if (!gated.has(el)) io.observe(el); });

// ---------- Our Story timeline: the dashed line draws itself as the reader scrolls ----------
// The line's head follows a point 62% down the window. When it reaches a node, the
// node pops in and glows; when it reaches a card, that card (with its year and
// sticker) appears. Scrolling back up runs it all in reverse.
{
  const pathBox = storyEl.querySelector(".path");
  const nodes = [...storyEl.querySelectorAll(".node")];
  const dots = [...storyEl.querySelectorAll(".node-dot")];
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const show = (els, on) => els.forEach((el) => el.classList.toggle("in", on));
  fetch(pathBox.querySelector("img").src).then((r) => r.text()).then((svgText) => {
    pathBox.innerHTML = svgText;
    const svg = pathBox.querySelector("svg");
    svg.removeAttribute("style");
    const dashed = svg.querySelector("path");
    const H = svg.viewBox.baseVal.height;
    // The dashes are separate pieces in no particular order; chain them from the
    // top into one continuous spine the reveal can run along.
    const segs = dashed.getAttribute("d").split("M").filter(Boolean).map((s) => {
      const n = s.trim().split(/[C ,]+/).map(Number);
      return [[n[0], n[1]], [n[n.length - 2], n[n.length - 1]]];
    });
    const spine = [];
    let at = [1, 1];
    while (segs.length) {
      let bi = 0, bd = Infinity, flip = false;
      segs.forEach(([a, b], i) => {
        const da = Math.hypot(a[0] - at[0], a[1] - at[1]), db = Math.hypot(b[0] - at[0], b[1] - at[1]);
        if (da < bd) { bd = da; bi = i; flip = false; }
        if (db < bd) { bd = db; bi = i; flip = true; }
      });
      const [a, b] = segs.splice(bi, 1)[0];
      const [p, q] = flip ? [b, a] : [a, b];
      spine.push(p, q); at = q;
    }
    const lens = [0];
    for (let i = 1; i < spine.length; i++) lens.push(lens[i - 1] + Math.hypot(spine[i][0] - spine[i - 1][0], spine[i][1] - spine[i - 1][1]));
    const total = lens[lens.length - 1];
    // Mask: a thick stroke along the spine, drawn up to the head, uncovers the dashes.
    const NS = "http://www.w3.org/2000/svg";
    const defs = document.createElementNS(NS, "defs");
    const mask = document.createElementNS(NS, "mask");
    mask.id = "storyLineMask";
    mask.setAttribute("maskUnits", "userSpaceOnUse");
    const reveal = document.createElementNS(NS, "path");
    reveal.setAttribute("d", "M" + spine.map((p) => p.join(" ")).join("L"));
    Object.entries({ fill: "none", stroke: "#fff", "stroke-width": "16", "stroke-linecap": "round", "stroke-linejoin": "round",
      "stroke-dasharray": `${total} ${total}`, "stroke-dashoffset": total }).forEach(([k, v]) => reveal.setAttribute(k, v));
    mask.appendChild(reveal); defs.appendChild(mask); svg.prepend(defs);
    // The line itself, redrawn as one continuous dashed path so it can be bolder and
    // its dashes can FLOW toward the head: a darker base, and a blue copy that only
    // shows in a soft spotlight round the cursor. A glowing head leads the drawing.
    const el = (tag, attrs, parent) => { const n = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v)); parent?.appendChild(n); return n; };
    const spineD = reveal.getAttribute("d");
    const spot = el("mask", { id: "storyLineSpot", maskUnits: "userSpaceOnUse" }, defs);
    const spotGrad = el("radialGradient", { id: "storySpotGrad" }, defs);
    el("stop", { offset: "0", "stop-color": "#fff" }, spotGrad);
    el("stop", { offset: ".45", "stop-color": "#fff", "stop-opacity": ".7" }, spotGrad);
    el("stop", { offset: "1", "stop-color": "#fff", "stop-opacity": "0" }, spotGrad);
    const spotC = el("circle", { cx: -999, cy: -999, r: 150, fill: "url(#storySpotGrad)" }, spot);
    const headGrad = el("radialGradient", { id: "storyHeadGrad" }, defs);
    el("stop", { offset: "0", "stop-color": "#1631ff", "stop-opacity": ".55" }, headGrad);
    el("stop", { offset: "1", "stop-color": "#1631ff", "stop-opacity": "0" }, headGrad);
    const lineG = el("g", { mask: "url(#storyLineMask)" });
    dashed.replaceWith(lineG);
    const DASH = { fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round", "stroke-dasharray": "10 11", d: spineD };
    el("path", { ...DASH, class: "story-dash", stroke: "#6f7a9c", "stroke-width": "3.4" }, lineG);
    el("path", { ...DASH, class: "story-dash hot", stroke: "#1631ff", "stroke-width": "4.4", mask: "url(#storyLineSpot)" }, lineG);
    const head = el("g", { class: "story-head" }, svg);
    el("circle", { r: 22, fill: "url(#storyHeadGrad)", class: "story-head-glow" }, head);
    el("circle", { r: 5.5, fill: "#1631ff", stroke: "#fff", "stroke-width": "2.5" }, head);
    const pointAt = (l) => {
      let i = lens.findIndex((v) => v >= l); if (i <= 0) i = 1;
      const f = (l - lens[i - 1]) / ((lens[i] - lens[i - 1]) || 1), a = spine[i - 1], b = spine[i];
      return [a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1])];
    };
    // the spotlight follows the cursor over the section (in the line's own units)
    let spotRaf = 0, px = 0, py = 0;
    storyEl.addEventListener("pointermove", (e) => {
      px = e.clientX; py = e.clientY;
      if (spotRaf) return;
      spotRaf = requestAnimationFrame(() => {
        spotRaf = 0;
        const m = svg.getScreenCTM(); if (!m) return;
        const p = new DOMPoint(px, py).matrixTransform(m.inverse());
        spotC.setAttribute("cx", p.x); spotC.setAttribute("cy", p.y);
      });
    });
    storyEl.addEventListener("pointerleave", () => { spotC.setAttribute("cx", -999); spotC.setAttribute("cy", -999); });
    // Where things sit along the line, in path units (the box starts at 410, 800 in the section).
    const OX = 410, OY = 800;
    const lenNear = (x, y) => {
      let bi = 0, bd = Infinity;
      spine.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; bi = i; } });
      return lens[bi];
    };
    const lenEnter = ([l, t, w, h]) => {
      const i = spine.findIndex(([x, y]) => x >= l - OX && x <= l + w - OX && y >= t - OY && y <= t + h - OY);
      return i < 0 ? total : lens[i];
    };

    const chapterAt = story.slice(1).map((c) => lenEnter(c.box) - 30);
    // Pair each node with its dot (the dot sits 9px inside the node's box).
    const dotOf = nodes.map((n) => dots.find((d) => Math.abs(parseFloat(d.style.top) - parseFloat(n.style.top) - 9) < 2));
    // Each node glows in its dot's colour.
    const GLOW = { "5b5e2caa4f588a49": "108 197 211", "51d8bd2ffd6d94f4": "237 200 91", "0a4da29a7ec5a6a6": "107 196 138" };
    nodes.forEach((n, i) => { const g = GLOW[(dotOf[i]?.src.match(/(\w+)\.svg$/) || [])[1]]; if (g) { n.style.setProperty("--glow", g); dotOf[i].style.setProperty("--dot-glow", `rgb(${g})`); } });
    // Each card wears its node on its top-left corner, in the card's tape colour, so the
    // node rides with the card as it floats. Card 1 gets a coral one of its own.
    const tcards = [...storyEl.querySelectorAll("#storyCards .tcard")];
    const byGlow = (g) => nodes.findIndex((n) => n.style.getPropertyValue("--glow") === g);
    const first = nodes[0].cloneNode(true), firstDot = document.createElement("span");
    first.style.setProperty("--glow", "242 139 130");
    firstDot.className = "node-dot node-dot-solid";
    firstDot.style.cssText = "background:#f28b82;border-radius:50%;--dot-glow:rgb(242 139 130)";
    const cardNodes = [[first, firstDot], ...["108 197 211", "237 200 91", "107 196 138"].map((g) => { const k = byGlow(g); return [nodes[k], dotOf[k]]; })];
    cardNodes.forEach(([n, d], i) => {
      n.removeAttribute("style"); d.style.left = d.style.top = "";
      n.style.setProperty("--glow", ["242 139 130", "108 197 211", "237 200 91", "107 196 138"][i]);
      n.classList.add("card-node"); d.classList.add("card-node");
      tcards[i].append(n, d);
    });
    const card1Wrap = tcards[0].parentElement;
    const lenAtY = (y) => {
      if (y <= 0) return 0;
      const i = spine.findIndex((p) => p[1] >= y);
      if (i <= 0) return i < 0 ? total : 0;
      const [a, b] = [spine[i - 1], spine[i]];
      const f = b[1] === a[1] ? 1 : (y - a[1]) / (b[1] - a[1]);
      return lens[i - 1] + f * (lens[i] - lens[i - 1]);
    };
    let drawn = 0, target = 0, raf = 0;
    // Cards cover the line: each card's outline (as it rests, in the line's units) is cut
    // out of the line's mask, so no dash shows through a card that is fading in or
    // pokes past its edge, and the line ends where it goes under the last card.
    const cardPolys = [...storyEl.querySelectorAll("#storyCards .tcard")].map((card, i) => {
      const [bx, by, bw, bh] = story[i].box, a = story[i].rot * Math.PI / 180;
      const cx = bx + bw / 2 - OX, cy = by + bh / 2 - OY, w = card.offsetWidth / 2, h = card.offsetHeight / 2;
      return [[-w, -h], [w, -h], [w, h], [-w, h]].map(([x, y]) => [cx + x * Math.cos(a) - y * Math.sin(a), cy + x * Math.sin(a) + y * Math.cos(a)]);
    });
    // inside a convex outline, grown by pad
    const inPoly = (p, q, pad = 0) => q.every((a, i) => {
      const b = q[(i + 1) % q.length], ex = b[0] - a[0], ey = b[1] - a[1];
      return (ex * (p[1] - a[1]) - ey * (p[0] - a[0])) / Math.hypot(ex, ey) >= -pad;
    });
    cardPolys.forEach((q) => el("polygon", { points: q.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" "), fill: "#000" }, mask));
    const lastIn = spine.findIndex((p) => inPoly(p, cardPolys[cardPolys.length - 1], -6));
    const lineEnd = lastIn < 0 ? total : lens[lastIn] + 40;
    const apply = () => {
      reveal.setAttribute("stroke-dashoffset", total - Math.min(drawn, lineEnd));
      const [hx, hy] = pointAt(drawn);
      head.setAttribute("transform", `translate(${hx.toFixed(1)} ${hy.toFixed(1)})`);
      head.classList.toggle("on", drawn > 4 && drawn < lineEnd - 4 && !cardPolys.some((q) => inPoly([hx, hy], q, 16)));
      cardNodes.forEach(([n, d], i) => { const on = i ? drawn >= chapterAt[i - 1] : card1Wrap.classList.contains("in"); n.classList.toggle("lit", on); d.classList.toggle("lit", on); });
      chapters.forEach((els, i) => show(els, drawn >= chapterAt[i]));
    };
    const measure = () => {
      const r = pathBox.getBoundingClientRect();
      target = lenAtY(((innerHeight * 0.62 - r.top) / r.height) * H);
    };
    const tick = () => {
      // Keeps up with the scroll: a quick ease toward it, capped only to stop a jump looking like a cut.
      const SPEED = 90, step = (target - drawn) * 0.2;
      drawn += Math.sign(step) * Math.min(Math.abs(step), SPEED);
      if (Math.abs(target - drawn) < 0.5) drawn = target;
      apply();
      raf = drawn === target ? 0 : requestAnimationFrame(tick);
    };
    const onScroll = () => { measure(); if (!raf) raf = requestAnimationFrame(tick); };
    if (still) { drawn = total; apply(); return; }
    measure(); drawn = target; apply();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
  });
}
// Each floating piece gets its own pace, phase and drift; cards (big) move less.
storyEl.querySelectorAll(".tilt > *").forEach((el, i) => {
  const card = el.classList.contains("tcard") || el.classList.contains("tstack");
  const sign = i % 2 ? -1 : 1;
  const amp = card ? 12 : 16 + (i % 3) * 3;
  el.style.setProperty("--sf-dur", `${(card ? 7 : 5.2) + ((i * 0.73) % 1.8)}s`);
  el.style.setProperty("--sf-delay", `${-((i * 1.37) % 5)}s`);
  el.style.setProperty("--sf-x", `${sign * (card ? 4 : 6)}px`);
  el.style.setProperty("--sf-y", `${-amp}px`);
  el.style.setProperty("--sf-r", `${-sign * (card ? 1 : 2.4)}deg`);
});

// ---------- Job cards: rise in as they scroll into view ----------
// The cards on screen at load are the LAST beat of the landing entrance: they wait
// for the page to be ready and for the hero to arrive, then rise left to right.
// Cards further down rise as they are scrolled to.
const LOAD_BASE = 1.1; // seconds after .ready, once the hero lines are in
const cards = [...document.querySelectorAll(".jobs > .job-wrap")];
cards.forEach((el) => el.classList.add("rv"));
const reveal = (el, delay) => { el.style.setProperty("--d", `${delay}s`); el.classList.add("in"); };
const cardIo = new IntersectionObserver((entries) => {
  entries.filter((e) => e.isIntersecting).forEach((e, i) => { reveal(e.target, i * 0.12); cardIo.unobserve(e.target); });
}, { rootMargin: "0px 0px -8% 0px" });
// At load, a card counts as on screen if ANY of it is inside the window, even a
// sliver at the foot. Its box is still 48px low (the rise starts there), hence the margin.
const watchCards = () => {
  const firstLook = new IntersectionObserver((entries) => {
    firstLook.disconnect();
    let n = 0;
    entries.forEach((e) => {
      if (e.isIntersecting) reveal(e.target, LOAD_BASE + n++ * 0.12);
      else cardIo.observe(e.target);
    });
  }, { rootMargin: "0px 0px 60px 0px" });
  cards.forEach((el) => firstLook.observe(el));
};
if (started) watchCards(); else onReady.push(watchCards);

// ---------- We hustle / We celebrate / We play: three slides side by side ----------
// The long dot fills over SLIDE_MS, then the slide on screen leaves to the left and
// the next comes in from the right. A dot jumps to its slide (from the left when it
// is an earlier one). Plays only while the section is on screen.
{
  const SLIDE_MS = 6000;
  const track = document.getElementById("hustleTrack");
  const slideEls = [...track.querySelectorAll(".hustle-slide")];
  const dotEls = [...document.querySelectorAll("#hustleDots .dot")];
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SLIDE_T = 1100; // the slides' transform transition in styles.css
  // the Polaroids: one shared set; on a change each flips over to its photo for the next slide
  const flips = [...document.querySelectorAll("#hustlePols .pol-flip")].map((el) => ({
    el, imgs: el.dataset.imgs.split(","), front: el.querySelector(".pol-front img"),
    back: el.querySelector(".pol-back img"), anim: null }));
  flips.forEach((f) => f.imgs.forEach((src) => { new Image().src = src; }));
  const flipTo = (i) => flips.forEach((f, k) => {
    if (f.anim) f.anim.finish();
    const src = f.imgs[i];
    if (still) { f.front.src = src; return; }
    f.back.src = src;
    f.anim = f.el.animate([
      { transform: "rotateY(0deg) scale(1)" },
      { transform: "rotateY(90deg) scale(1.08)", offset: 0.5 },
      { transform: "rotateY(180deg) scale(1)" },
    ], { duration: 950, delay: 150 + k * 140, easing: "cubic-bezier(.65,0,.35,1)" });
    f.anim.onfinish = () => { f.front.src = src; f.anim.cancel(); f.anim = null; };
  });
  // the two people: hidden while their slide travels in, then grow from 60% once it settles
  const grow = (slide) => {
    const p = slide.querySelector(".hustle-people");
    if (!p || still) return;
    p.getAnimations().forEach((a) => a.cancel());
    // starts as the slide is easing to a stop, so it never pops in after a pause;
    // a long expo-out with no overshoot, a soft focus-in, and the fade done early
    const delay = SLIDE_T * 0.62;
    p.animate([
      { transform: "scale(.6)", filter: "blur(10px)" },
      { transform: "scale(1)", filter: "blur(0px)" },
    ], { duration: 1500, delay, easing: "cubic-bezier(.16,1,.3,1)", fill: "backwards" });
    p.animate([{ opacity: 0 }, { opacity: 1 }],
      { duration: 900, delay, easing: "cubic-bezier(.33,0,.2,1)", fill: "backwards" });
  };
  let cur = 0, elapsed = 0, last = 0, visible = false, raf = 0;
  const show = (i, dir = i > cur ? 1 : -1) => {
    if (i === cur) return;
    const out = slideEls[cur], inc = slideEls[i];
    grow(inc);
    flipTo(i);
    // place the incoming slide off the side it enters from, with no transition
    inc.classList.add("no-anim");
    inc.classList.toggle("is-left", dir < 0);
    void inc.offsetWidth;
    inc.classList.remove("no-anim");
    out.classList.remove("is-active");
    out.classList.toggle("is-left", dir > 0);
    inc.classList.remove("is-left");
    inc.classList.add("is-active");
    out.setAttribute("aria-hidden", "true"); out.inert = true;
    inc.removeAttribute("aria-hidden"); inc.inert = false;
    cur = i; elapsed = 0;
    dotEls.forEach((d, k) => { d.classList.toggle("active", k === i); d.style.setProperty("--p", 0); });
  };
  const tick = (t) => {
    if (last) elapsed += t - last;
    last = t;
    dotEls[cur].style.setProperty("--p", Math.min(1, elapsed / SLIDE_MS).toFixed(4));
    if (elapsed >= SLIDE_MS) show((cur + 1) % slideEls.length, 1);
    raf = visible ? requestAnimationFrame(tick) : 0;
  };
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf) { last = 0; raf = requestAnimationFrame(tick); }
  }, { threshold: 0.35 }).observe(track);
  dotEls.forEach((d, k) => {
    d.addEventListener("click", () => show(k));
    d.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); show(k); } });
  });
}

// ---------- We hustle: parallax ----------
// Three depths, one damped follower: the cursor over the section (−1..1 from its
// centre) and how far the section has scrolled through the screen. Far = the card's
// texture (against the cursor), middle = the people, near = the Polaroids. The loop
// runs only while the layers are still settling, and only while the section is on screen.
{
  const track = document.getElementById("hustleTrack");
  const pols = document.getElementById("hustlePols");
  if (track && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const target = { x: 0, y: 0, s: 0 }, now = { x: 0, y: 0, s: 0 };
    let raf = 0, onScreen = false;
    const set = (el, k, v) => el && el.style.setProperty(k, v.toFixed(2) + "px");
    const frame = () => {
      let moving = false;
      for (const k of ["x", "y", "s"]) {
        const d = target[k] - now[k];
        if (Math.abs(d) > 0.001) { now[k] += d * 0.07; moving = true; } else now[k] = target[k];
      }
      // people: 22px with the cursor (sideways only, see styles.css)
      set(track, "--pp-x", now.x * 22);
      // texture: 14px against the cursor
      set(track, "--pt-x", now.x * -14);
      // Polaroids: nearest, 34px with the cursor, and fastest through the scroll
      set(pols, "--po-x", now.x * 34);
      set(pols, "--po-y", now.y * 20 + now.s * -60);
      raf = moving ? requestAnimationFrame(frame) : 0;
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
    const readScroll = () => {
      const r = track.getBoundingClientRect();
      // −1 as the section enters at the foot, 0 centred, 1 as it leaves at the top
      target.s = Math.max(-1, Math.min(1, (r.top + r.height / 2 - innerHeight / 2) / -(innerHeight / 2 + r.height / 2)));
    };
    addEventListener("pointermove", (e) => {
      if (!onScreen || e.pointerType === "touch") return;
      const r = track.getBoundingClientRect();
      target.x = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width / 2)));
      target.y = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height / 2)));
      kick();
    }, { passive: true });
    document.documentElement.addEventListener("pointerleave", () => { target.x = target.y = 0; kick(); });
    addEventListener("scroll", () => { if (onScreen) { readScroll(); kick(); } }, { passive: true });
    new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) { readScroll(); kick(); } }).observe(track);
  }
}

// ---------- We hustle: the card grows from 80% to its full size as it scrolls in ----------
// Starts small as the card's top meets the foot of the screen, full size once its
// middle reaches the middle of the screen. The scale is about the card's centre,
// so the centre read below is the same at every scale.
// --hs is set on the track, so all three slides' stages scale together.
const hustleStage = document.getElementById("hustleTrack");
const hustlePols = document.getElementById("hustlePols");
const hustleCard = hustleStage && hustleStage.querySelector(".hustle-slide.is-active .hustle-card");
if (hustleCard && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const MIN = 0.8;
  let queued = false;
  const update = () => {
    queued = false;
    const r = hustleCard.getBoundingClientRect();
    const vh = window.innerHeight;
    const mid = r.top + r.height / 2;
    const h = r.height / (parseFloat(hustleStage.style.getPropertyValue("--hs")) || 1);
    const from = vh + h / 2, to = vh / 2;
    const p = Math.min(1, Math.max(0, (from - mid) / (from - to)));
    const e = 1 - Math.pow(1 - p, 2);
    const hs = (MIN + (1 - MIN) * e).toFixed(4);
    hustleStage.style.setProperty("--hs", hs);
    if (hustlePols) hustlePols.style.setProperty("--hs", hs);
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  hustleStage.style.setProperty("--hs", String(MIN));
  if (hustlePols) hustlePols.style.setProperty("--hs", String(MIN));
  update();
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", queue);
}

// Our Team: the blue panel rises in, then the eyebrow, title, line and the cards.
{
  const panel = document.querySelector(".team");
  const parts = [panel, ...panel.querySelectorAll(".team-header > *"), panel.querySelector(".team-carousel")];
  parts.forEach((el) => el.classList.add("rv"));
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    parts.forEach((el, i) => reveal(el, i ? 0.25 + (i - 1) * 0.12 : 0));
    io.disconnect();
  }, { rootMargin: "0px 0px -15% 0px" });
  io.observe(panel);
}

// Journey section: appear when it scrolls in, then the photo's slow zoom.
{
  const parts = [document.querySelector(".journey"), document.querySelector(".journey-img")];
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    parts.forEach(el => el.classList.add("in"));
    io.disconnect();
  }, { threshold: 0.2 });
  io.observe(parts[1]);
}

// Over the hero the pointer becomes a "scroll down" badge; a click scrolls on.
if (matchMedia("(hover:hover) and (pointer:fine)").matches) {
  const cur = document.getElementById("scrollCursor");
  const zone = document.querySelector(".hero-clip");
  const skip = ".search, .job, .hero-dots, a, button, input";
  let x = 0, y = 0, cx = 0, cy = 0, on = false, raf = 0;
  const follow = () => {
    cx += (x - cx) * 0.25; cy += (y - cy) * 0.25;
    cur.style.translate = `${cx}px ${cy}px`;
    raf = Math.abs(x - cx) + Math.abs(y - cy) > 0.3 ? requestAnimationFrame(follow) : 0;
  };
  const inZone = (e) => {
    const r = zone.getBoundingClientRect();
    return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom
      && !(e.target instanceof Element && e.target.closest(skip));
  };
  const set = (v, e) => {
    if (v && !on) { cx = x = e.clientX; cy = y = e.clientY; cur.style.translate = `${cx}px ${cy}px`; }
    on = v; cur.classList.toggle("on", v); zone.closest(".hero-bg").classList.toggle("hide-cursor", v);
    document.querySelector(".hero").classList.toggle("hide-cursor", v);
  };
  addEventListener("pointermove", (e) => {
    const v = inZone(e); if (v !== on) set(v, e);
    x = e.clientX; y = e.clientY; if (on && !raf) raf = requestAnimationFrame(follow);
  }, { passive: true });
  document.addEventListener("pointerleave", () => on && set(false));
  addEventListener("scroll", () => { if (on) { const r = zone.getBoundingClientRect(); if (y > r.bottom) set(false); } }, { passive: true });
  addEventListener("pointerdown", (e) => { if (on && inZone(e)) cur.classList.add("press"); });
  addEventListener("pointerup", () => cur.classList.remove("press"));
  addEventListener("click", (e) => {
    if (!on || !inZone(e)) return;
    const top = document.querySelector(".jobs").getBoundingClientRect().top + scrollY - 40;
    scrollTo({ top, behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
  });
}

// ---------- We love what we do: the header lines, then the four bento cards, rise in ----------
{
  const values = document.querySelector(".values");
  if (values && "IntersectionObserver" in window) {
    const head = [...values.querySelectorAll(".values-header > *")];
    const vcards = [...values.querySelectorAll(".bento > .vcard")];
    head.forEach((el) => el.classList.add("rv"));
    vcards.forEach((el) => el.classList.add("vrv"));
    const vio = new IntersectionObserver((entries) => {
      entries.filter((e) => e.isIntersecting).forEach((e, i) => {
        e.target.style.setProperty("--d", `${i * 0.12}s`);
        e.target.classList.add("in");
        vio.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -12% 0px" });
    head.forEach((el) => vio.observe(el));
    // the bento arrives as one piece, its cards in reading order (tall left, the two wide, tall right)
    const bento = values.querySelector(".bento");
    if (bento) {
      const bio = new IntersectionObserver((entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        vcards.forEach((el, i) => { el.style.setProperty("--d", `${i * 0.12}s`); el.classList.add("in"); });
        bio.disconnect();
      }, { rootMargin: "0px 0px -18% 0px" });
      bio.observe(bento);
    }
  }
}

// ---------- Search bars go to the job list, carrying what was typed ----------
document.querySelectorAll("form.search").forEach((f) => f.addEventListener("submit", (e) => {
  e.preventDefault();
  const q = f.querySelector("input").value.trim();
  location.href = q ? `jobs.html?q=${encodeURIComponent(q)}` : "jobs.html";
}));


// Our Team: the blue panel rises in, then the eyebrow, title, line and the cards.
{
  const panel = document.querySelector(".team");
  const parts = [panel, ...panel.querySelectorAll(".team-header > *")];
  const deck = panel.querySelector(".team-carousel");
  parts.forEach((el) => el.classList.add("rv"));
  deck.classList.add("cards-wait");
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    parts.forEach((el, i) => reveal(el, i ? 0.25 + (i - 1) * 0.12 : 0));
    // then the cards: the open one first, the portraits after it, outward; its name and quote rise in
    const at = 0.25 + (parts.length - 1) * 0.12;
    deck.querySelectorAll(".ts").forEach((el) => el.style.setProperty("--k", Math.abs(+el.dataset.slot || 0)));
    panel.style.setProperty("--in-at", at + "s");
    deck.classList.replace("cards-wait", "cards-in");
    // later card changes animate their text straight away
    setTimeout(() => panel.style.setProperty("--in-at", "0s"), (at + 1.6) * 1000);
    io.disconnect();
  }, { rootMargin: "0px 0px 10% 0px" }); // starts just before it enters, so it is never seen empty
  io.observe(panel);
}

// Our Team: grows in as it arrives, then shrinks as it leaves.
// Coming in: from 50%, corners rounded, when its top meets the foot of the screen to the full
// window width (no side margin, square corners) when its middle reaches the
// middle of the screen. Going on: back down to 80% by the time its middle
// reaches the top, the corners rounding again. The scale is about its centre.
//
// Where the browser has scroll timelines (Chrome, Edge, Safari 26) the scale is a scroll-linked
// animation: the compositor runs it and draws the panel once at its largest size. Setting the
// scale from a scroll handler made Chrome redraw the panel at every new size, and on a fast
// scroll its lower half was missing for a moment (the page showed through under the cards).
{
  const panel = document.querySelector(".team");
  if (panel && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const START = 0.5, MIN = 0.8, FULL = 1440 / 1388; // 1388 wide with 26px each side: FULL fills the 1440 canvas
    const R = 36; // the corner on screen while it is rounded
    const SMOOTH = "cubic-bezier(.45,0,.55,1)", SQUARE = "cubic-bezier(.333,0,.667,.333)"; // ~smoothstep, exactly p²
    if ("ViewTimeline" in window) {
      let anims = [];
      const build = () => {
        anims.forEach((x) => x.cancel());
        const vh = window.innerHeight;
        const h = panel.getBoundingClientRect().height; // no animation running here, so this is the unscaled height
        const D = vh + h; // the cover range: its top meets the foot, to its foot leaving the top
        const mid = 0.5, top = Math.min(1, (vh + h / 2) / D); // its middle at the screen's middle, at the screen's top
        const timeline = new ViewTimeline({ subject: panel, axis: "block" });
        const opt = { timeline, rangeStart: "cover 0%", rangeEnd: "cover 100%", fill: "both" };
        anims = [
          panel.animate([
            { offset: 0, scale: START, easing: SMOOTH },
            { offset: mid, scale: FULL, easing: SQUARE },
            { offset: top, scale: MIN },
            { offset: 1, scale: MIN },
          ], opt),
          panel.animate([
            { offset: 0, borderRadius: `${(R / START).toFixed(2)}px`, easing: SMOOTH },
            { offset: mid, borderRadius: "0px", easing: SQUARE },
            { offset: top, borderRadius: `${(R / MIN).toFixed(2)}px` },
            { offset: 1, borderRadius: `${(R / MIN).toFixed(2)}px` },
          ], opt),
        ];
      };
      build();
      let t; window.addEventListener("resize", () => { clearTimeout(t); t = setTimeout(build, 150); });
    } else {
      // Older browsers: the same curve from a scroll handler.
      let queued = false, cur = 1;
      const update = () => {
        queued = false;
        const r = panel.getBoundingClientRect();
        const h = r.height / cur;
        const mid = r.top + r.height / 2;
        const vh = window.innerHeight, from = vh / 2;
        let sc, round;
        if (mid > from) {
          const p = Math.min(1, Math.max(0, (vh + h / 2 - mid) / (from + h / 2)));
          const e = p * p * (3 - 2 * p);
          sc = START + (FULL - START) * e; round = 1 - e;
        } else {
          const p = Math.min(1, Math.max(0, (from - mid) / from));
          const e = p * p;
          sc = FULL - (FULL - MIN) * e; round = e;
        }
        cur = sc;
        panel.style.setProperty("--tsc", sc.toFixed(4));
        panel.style.setProperty("--tsr", (round / sc).toFixed(4));
      };
      const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
      update();
      window.addEventListener("scroll", queue, { passive: true });
      window.addEventListener("resize", queue);
    }
  }
}

// ---------- We love what we do: the arrow opens a card's copy, and closes it again ----------
document.querySelectorAll(".bento .vgo").forEach((btn) => {
  btn.addEventListener("click", () => {
    const card = btn.closest(".vcard");
    const open = card.classList.toggle("open");
    btn.setAttribute("aria-expanded", String(open));
    btn.setAttribute("aria-label", open ? "Show less" : "Read more");
  });
});
