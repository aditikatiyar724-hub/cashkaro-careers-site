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
  document.querySelector(".hero-bg")?.classList.toggle("is-office", !!slides[i]?.classList.contains("is-office-slide")); // its own colour grade (from version 1)
  document.querySelector(".hero-bg")?.classList.toggle("is-v3", !!slides[i]?.classList.contains("is-v3-slide")); // v3's look for the CashKaro-wall clip (from version 1)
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
  { year: "2009", box: [151.49, 539.9, 348.448, 440.301], rot: 4, img: "802ff41fe0ac1581", panel: "#ffe6e3", tape: "#f28b82e0", numC: "#e0574a",
    num: "{01}", label: "THE SPARK", title: "It all started with a honeymoon.",
    body: "While planning their honeymoon, our founders, Rohan and Swati Bhargava, discovered something remarkable: they could actually earn money back on their bookings." },
  { year: "2011", box: [810, 853.04, 344.86, 435.758], rot: -3.5, img: "6437740d4e0c13e3", panel: "#ddf3f7", tape: "#6cc5d3e0", numC: "#1f9aae",
    num: "{02}", label: "TAKING THE LEAP", title: "From an idea to a business.",
    body: "Leaving behind successful careers in finance, Rohan and Swati launched Pouring Pounds, a cashback platform in the UK. What began as an experiment soon became a business with the potential to change everyday shopping." },
  { year: "2015–16", box: [200, 1380.71, 338.844, 452.54], rot: -2.5, img: "7132cfac862a3f5a", panel: "#fff3cf", tape: "#edc85be0", numC: "#b98300",
    num: "{03}", label: "A BIGGER BELIEF", title: "When others believed in our dream.",
    body: "Our vision found support from Kalaari Capital and one of India's most respected business leaders, Mr. Ratan Tata. Their belief strengthened our ambition to build something that could make a difference in millions of lives." },
  { year: "Today", box: [768.6, 1739.9, 343.584, 475.118], rot: 3, img: "12243b2d06f20619", panel: "#e0f4e5", tape: "#6bc48ae0", numC: "#2e9e55",
    num: "{04}", label: "THE NEXT CHAPTER", title: "And we're just getting started.",
    body: "From a single idea to an ecosystem of products, we're building new ways for India to shop, save, earn and make better financial decisions. The opportunity ahead is bigger than ever. And we're looking for people who want to build that future with us." },
];
// v2 timeline: milestones alternate left and right of one centre line (copy from the reference site).
const milestones = [
  { year: "2011", label: "The idea", img: "2011-idea", caption: "Swati and Rohan Bhargava earn cashback on their honeymoon bookings in London, and start Pouring Pounds." },
  { year: "2013", label: "Day one", img: "2013-day-one", caption: "They move home and launch CashKaro in Gurugram, so India can earn on every order." },
  { year: "2015", label: "Series A", img: "2015-series-a", caption: "Kalaari Capital leads a ₹25 crore Series A." },
  { year: "2016", label: "Mr Tata", img: "2016-mr-tata", caption: "Ratan Tata backs the company in his personal capacity." },
  { year: "2019", label: "EarnKaro", img: "2019-earnkaro", caption: "EarnKaro launches: share a link, earn when your friends shop." },
  { year: "2022", label: "Series C", img: "2022-series-c", caption: "Affle leads a ₹130 crore Series C." },
  { year: "Today", label: "Four products", img: "today", caption: "CashKaro, EarnKaro, BankKaro and CashKaro Stores, built by one team." },
];
const TL_TAPES = ["#f28b82e0", "#6cc5d3e0", "#edc85be0", "#6bc48ae0"]; // v1's tape colours, in turn
const TL_STEP = 300;                       // vertical step between milestones
const TL_DOT = 60;                         // dot height from a card top
const tl = document.getElementById("timeline");
tl.insertAdjacentHTML("beforeend", milestones.map((c, i) => {
  const side = i % 2 ? "right" : "left";
  const tape = TL_TAPES[i % TL_TAPES.length];
  return `
  <div class="tl-item ${side}" style="top:${i * TL_STEP}px">
    <div class="tdots${side === "left" ? " flip" : ""}" aria-hidden="true">
      <i style="--x:40%;--y:-5%;--s:20px;--c:#f2c94c"></i>
      <i style="--x:108%;--y:81%;--s:20px;--c:#7b5ea7"></i>
    </div>
    <article class="tl-card" style="rotate:${side === "left" ? 2 : -2}deg">
      <div class="tape-box"><div class="tape" style="background:${tape}"></div></div>
      <div class="tl-photo"><img src="assets/tl/${c.img}-800.webp" srcset="assets/tl/${c.img}-800.webp 800w, assets/tl/${c.img}-1200.webp 1200w" sizes="(min-width: 2000px) 560px, 400px" width="800" height="429" alt="" decoding="async" fetchpriority="low"></div>
      <div class="tl-text">
        <div class="tl-copy">
          <h3 class="tl-title">${c.label}</h3>
          <p class="tl-body">${c.caption}</p>
        </div>
      </div>
    </article>
    <span class="tl-arm"></span>
    <p class="tl-year${c.year === "Today" ? " now" : ""}">${c.year}</p>
  </div>
  <span class="tl-dot" style="top:${i * TL_STEP + TL_DOT - 10}px"></span>`;
}).join(""));
tl.style.height = `${(milestones.length - 1) * TL_STEP + 560}px`;
Object.assign(tl.querySelector(".tl-track").style, { top: `${TL_DOT}px`, height: `${(milestones.length - 1) * TL_STEP}px` }); // first dot to last dot // ends at the last dot
{
  // The tracker (2026-12-17): the fill FOLLOWS the scroll on a spring (eased toward two thirds
  // down the screen, never jumping), a light runs down the lit line, and a comet head with a
  // halo leads it. A milestone switches on as the head passes its dot (the dot ripples, the arm
  // draws out to the card, the photo colours, the year's letters roll in).
  // Separately, each card APPEARS as it scrolls into view (.seen): it rises out of a blur, the
  // photo wipes up, the title and text follow, the tape slaps on and the dots pop.
  const track = tl.querySelector(".tl-track"), fill = tl.querySelector(".tl-fill");
  fill.insertAdjacentHTML("beforeend", '<span class="tl-shine"></span>');
  track.insertAdjacentHTML("beforeend", '<span class="tl-head"><i></i></span>');
  const head = track.querySelector(".tl-head");
  const dots = [...tl.querySelectorAll(".tl-dot")], items = [...tl.querySelectorAll(".tl-item")];
  // the year's letters, each in its own box so they can roll in one after another
  items.forEach((it) => {
    const y = it.querySelector(".tl-year");
    y.setAttribute("aria-label", y.textContent);
    y.innerHTML = [...y.textContent].map((ch, k) => `<span aria-hidden="true" style="--k:${k}">${ch}</span>`).join("");
  });
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Smooth and cheap (2026-12-17): ONE rect read a frame; the fill is drawn full length and
  // uncovered by a clip, and the head moves by transform, so nothing re-lays out while it runs.
  // The follow is time based (the same feel at 60 and 120Hz). A dot lights at its own share of
  // the line (the dots sit evenly along it), so no per-dot measuring.
  let cur = 0, target = 0, raf = 0, last = 0, wasOn = -1;
  const frame = (now = performance.now()) => {
    raf = 0;
    const dt = last ? Math.min(64, now - last) : 16; last = now;
    const r = track.getBoundingClientRect();
    target = still ? 1 : Math.max(0, Math.min(1, (innerHeight * 0.66 - r.top) / r.height));
    cur = still ? target : cur + (target - cur) * (1 - Math.exp(-dt / 110));
    if (Math.abs(target - cur) < 0.0003) cur = target;
    tl.style.setProperty("--p", cur.toFixed(4));
    head.style.transform = `translate3d(0,${(cur * track.offsetHeight).toFixed(2)}px,0)`; // the track's own px: the page is zoomed to the window
    tl.classList.toggle("is-started", cur > 0.001 && cur < 0.999);
    tl.classList.toggle("is-moving", Math.abs(target - cur) > 0.002);
    const lit = Math.floor(cur * (items.length - 1) + 0.002);
    if (lit !== wasOn) {
      wasOn = lit;
      items.forEach((it, i) => { const on = i <= lit && cur > 0; it.classList.toggle("on", on); dots[i].classList.toggle("on", on); });
    }
    if (cur !== target) raf = requestAnimationFrame(frame); else last = 0;
  };
  const ask = () => { if (!raf) raf = requestAnimationFrame(frame); };
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", ask);
  frame();
  if (still) items.forEach((it) => it.classList.add("seen"));
  else {
    const seen = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("seen"); seen.unobserve(e.target); }
    }), { rootMargin: "0px 0px -10% 0px" });
    items.forEach((it) => seen.observe(it));
  }
}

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
mark(".hashtag", ["rv"]);
{
  const hdr = storyEl.querySelector(".story-header"), h = hdr.querySelector(".h88");
  let n = 0;
  const wrap = (node) => [...node.childNodes].forEach((c) => {
    if (c.nodeType === 3) {
      const frag = document.createDocumentFragment();
      c.textContent.split(/(\s+)/).forEach((w) => {
        if (!w) return;
        if (/^\s+$/.test(w)) { frag.append(w); return; }
        const sp = document.createElement("span"); sp.className = "sw"; sp.style.setProperty("--k", n++);
        sp.innerHTML = `<span>${w}</span>`; frag.append(sp);
      });
      c.replaceWith(frag);
    } else wrap(c);
  });
  wrap(h);
  hdr.style.setProperty("--words", n);
  hdr.classList.add("sh");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) hdr.classList.add("in");
  else {
    const hio = new IntersectionObserver(([e]) => { if (e.isIntersecting) { hdr.classList.add("in"); hio.disconnect(); } }, { rootMargin: "0px 0px -15% 0px" });
    hio.observe(hdr);
  }
}
mark(":scope > .tilt", ["rv", "pop"]);
const io = new IntersectionObserver((entries) => {
  entries.filter((e) => e.isIntersecting).forEach((e, i) => {
    e.target.style.setProperty("--d", `${i * 0.12}s`);
    e.target.classList.add("in");
    io.unobserve(e.target);
  });
}, { rootMargin: "0px 0px -12% 0px" });
storyEl.querySelectorAll(".rv").forEach((el) => io.observe(el));
// Each floating piece gets its own pace, phase and drift; cards (big) move less.
storyEl.querySelectorAll(".tilt > *").forEach((el, i) => {
  const card = el.classList.contains("tcard");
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

// ---------- Our team: rises in as it is seen; the numbers count up once ----------
{
  const crew = document.getElementById("crew");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (crew) {
    const items = [...crew.querySelectorAll("[data-reveal]")];
    if (still) items.forEach((el) => el.classList.add("in"));
    else {
      const io = new IntersectionObserver((es) => es.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      }), { threshold: 0.2 });
      items.forEach((el) => io.observe(el));
    }
    // the heading and line arrive word by word: each heading word rises out of its own mask
    // as its blur clears; the line's words then fade up from a blur (styles.css "type in")
    const split = (el, cls, from) => {
      let i = from;
      el.innerHTML = el.innerHTML.split(/(<br>)/).map((part) => part === "<br>" ? part :
        part.split(" ").filter(Boolean).map((w) => `<span class="${cls}"><span style="--i:${i++}">${w}</span></span>`).join(" ")).join("");
      return i;
    };
    const head = crew.querySelector(".crew-h"), line = crew.querySelector(".crew-line");
    if (head) { const n = split(head, "tw", 0); head.style.setProperty("--n", n); }
    if (line) split(line, "tl-w", 0);
    // the stickers round the heading pop in once the heading is seen
    const icsIo = new IntersectionObserver(([en]) => { if (en.isIntersecting) { crew.classList.add("ics-in"); icsIo.disconnect(); } }, { threshold: 0.25 });
    icsIo.observe(crew.querySelector(".crew-h"));
    const box = crew.querySelector("[data-counts]");
    const nums = [...box.querySelectorAll("[data-count]")];
    if (!still) {
      nums.forEach((n) => { n.textContent = "0" + (n.dataset.suffix || ""); });
      const co = new IntersectionObserver(([en]) => {
        if (!en.isIntersecting) return;
        co.disconnect();
        nums.forEach((n, i) => {
          const to = +n.dataset.count, suf = n.dataset.suffix || "";
          const t0 = performance.now() + i * 120, dur = 1100;
          const tick = (t) => {
            const p = Math.min(1, Math.max(0, (t - t0) / dur)), k = 1 - Math.pow(1 - p, 4);
            n.textContent = Math.round(to * k) + suf;
            if (p < 1) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        });
      }, { threshold: 0.5 });
      co.observe(box);
    }
  }
}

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

// ---------- We love what we do: the header lines, then the four tiles, rise in ----------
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

// ---------- values bento (as V1): the arrow opens a card's copy, and closes it again ----------
document.querySelectorAll(".bento .vgo").forEach((btn) => {
  btn.addEventListener("click", () => {
    const card = btn.closest(".vcard");
    const open = card.classList.toggle("open");
    btn.setAttribute("aria-expanded", String(open));
    btn.setAttribute("aria-label", open ? "Show less" : "Read more");
  });
});

// ---------- Our team photo: one picture breaks into pixels, five assemble as a bento ----------
// The swap loops while the photo is on screen: one (HOLD) → dissolve → bento (HOLD) → dissolve → one.
// Each pixel of the outgoing state drifts up, shrinks and fades on a noisy left-to-right wave;
// the incoming state's pixels pop in on the same wave, slightly behind. Paused off screen.
{
  const box = document.querySelector(".crew-swap");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (box) {
    const canvas = box.querySelector(".cs-px");
    const ctx = canvas.getContext("2d");
    const one = box.querySelector(".cs-one img");
    const tiles = [...box.querySelectorAll(".cs-t")];
    const HOLD_ONE = 3200, HOLD_BENTO = 5200, DUR = 1500, CELL = 14, R = 16;
    let W = 0, H = 0, dpr = 1, frames = null, cells = [], state = "one", timer = 0, visible = false, raf = 0;

    const loaded = (img) => img.complete && img.naturalWidth ? Promise.resolve() : img.decode().catch(() => {});
    const cover = (c, img, x, y, w, h) => {
      const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const sw = w / s, sh = h / s;
      const [px, py] = getComputedStyle(img).objectPosition.split(" ").map((v) => (parseFloat(v) || 50) / 100); // honour the CSS crop
      c.drawImage(img, (img.naturalWidth - sw) * px, (img.naturalHeight - sh) * py, sw, sh, x, y, w, h);
    };
    const paint = (draw) => {
      const c = document.createElement("canvas");
      c.width = W * dpr; c.height = H * dpr;
      const x = c.getContext("2d"); x.scale(dpr, dpr); draw(x);
      return c;
    };
    // the two resting states, painted at the stage's size from the DOM's own layout
    const build = () => {
      W = box.offsetWidth; H = box.offsetHeight; dpr = Math.min(2, Math.max(1.5, devicePixelRatio || 1));
      canvas.width = W * dpr; canvas.height = H * dpr;
      const A = paint((x) => { x.beginPath(); x.roundRect(0, 0, W, H, R); x.clip(); cover(x, one, 0, 0, W, H); });
      const B = paint((x) => tiles.forEach((t) => {
        x.save(); x.beginPath(); x.roundRect(t.offsetLeft, t.offsetTop, t.offsetWidth, t.offsetHeight, R); x.clip();
        cover(x, t.querySelector("img"), t.offsetLeft, t.offsetTop, t.offsetWidth, t.offsetHeight); x.restore();
      }));
      frames = { one: A, bento: B };
      cells = [];
      for (let y = 0; y < H; y += CELL) for (let x = 0; x < W; x += CELL) {
        const wave = x / W * 0.55 + (1 - y / H) * 0.1 + Math.random() * 0.35; // 0..1, left first
        cells.push({ x, y, t: wave, dx: (Math.random() - 0.5) * 30, dy: -20 - Math.random() * 50 });
      }
    };

    const ease = (p) => 1 - Math.pow(1 - p, 3);
    const play = (from, to) => new Promise((done) => {
      const A = frames[from], B = frames[to], t0 = performance.now(), d = dpr;
      box.dataset.state = "moving";
      const step = (now) => {
        const p = Math.min(1, (now - t0) / DUR);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (const c of cells) {
          // outgoing pixel: leaves over a 0.32 slice of the timeline starting at its wave
          const o = Math.min(1, Math.max(0, (p * 1.45 - c.t * 1.0) / 0.32));
          if (o < 1) {
            const k = ease(o), s = CELL * (1 - k * 0.85);
            ctx.globalAlpha = 1 - k;
            ctx.drawImage(A, c.x * d, c.y * d, CELL * d, CELL * d,
              (c.x + (CELL - s) / 2 + c.dx * k) * d, (c.y + (CELL - s) / 2 + c.dy * k) * d, (s + 0.6) * d, (s + 0.6) * d);
          }
          // incoming pixel: arrives 0.18 behind on the same wave, growing from a dot
          const i = Math.min(1, Math.max(0, (p * 1.45 - c.t * 1.0 - 0.18) / 0.27));
          if (i > 0) {
            const k = ease(i), s = CELL * (0.3 + k * 0.7);
            ctx.globalAlpha = Math.min(1, k * 1.8);
            ctx.drawImage(B, c.x * d, c.y * d, CELL * d, CELL * d,
              (c.x + (CELL - s) / 2) * d, (c.y + (CELL - s) / 2 + (1 - k) * 10) * d, (s + 0.6) * d, (s + 0.6) * d);
          }
        }
        ctx.globalAlpha = 1;
        if (p < 1) raf = requestAnimationFrame(step);
        else { box.dataset.state = to; ctx.clearRect(0, 0, canvas.width, canvas.height); done(); }
      };
      raf = requestAnimationFrame(step);
    });

    const next = () => {
      clearTimeout(timer);
      if (!visible) return;
      timer = setTimeout(async () => {
        if (!visible) return;
        const to = state === "one" ? "bento" : "one";
        if (!frames || W !== box.offsetWidth) build();
        await play(state, to);
        state = to;
        next();
      }, state === "one" ? HOLD_ONE : HOLD_BENTO);
    };

    if (!still) {
      Promise.all([one, ...tiles.map((t) => t.querySelector("img"))].map((img) => { img.loading = "eager"; return loaded(img); }))
        .then(() => {
          new IntersectionObserver(([en]) => {
            visible = en.isIntersecting;
            if (visible) next(); else clearTimeout(timer);
          }, { threshold: 0.4 }).observe(box);
          addEventListener("resize", () => { frames = null; });
        });
    }
  }
}

// ---------- Search bars go to the job list, carrying what was typed ----------
document.querySelectorAll("form.search").forEach((f) => f.addEventListener("submit", (e) => {
  e.preventDefault();
  const q = f.querySelector("input").value.trim();
  location.href = q ? `jobs.html?q=${encodeURIComponent(q)}` : "jobs.html";
}));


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
