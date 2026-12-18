// Team section: three dots at the top right switch version 1 (the photo wall), version 2
// (headline over one row of cards) and version 3 (version 2 in a perspective room). The choice is kept for the next visit.
(() => {
  const ev = document.querySelector(".events");
  const v2 = ev && ev.querySelector(".hw2");
  if (!v2) return;
  const dots = [...ev.querySelectorAll(".hw-ver-dot")];
  const v1 = [ev.querySelector(".hw-title"), ev.querySelector(".hw-sub")];
  const set = (v) => {
    const two = v !== "1";  // V3 is V2 on the perspective room (.is-v3), for now
    if (v !== ev.dataset.hwVer) v2.classList.remove("is-in");  // a new version plays its entrance again
    ev.dataset.hwVer = v;
    ev.classList.toggle("is-v3", v === "3");
    ev.classList.toggle("is-v2", two);
    dots.forEach((d) => { const on = d.dataset.v === v; d.classList.toggle("is-on", on); d.setAttribute("aria-pressed", on); });
    v2.toggleAttribute("inert", !two); v2.setAttribute("aria-hidden", !two);
    v1.forEach((el) => el && el.setAttribute("aria-hidden", two));
    try { localStorage.setItem("ck:hw-ver", v); } catch {}
  };
  dots.forEach((d) => d.addEventListener("click", () => set(d.dataset.v)));
  let saved = "1"; try { saved = localStorage.getItem("ck:hw-ver") || "1"; } catch {}
  set(saved);
})();

// V2: each photo card flips to the next photo every 3 seconds, one card at a time, left to right.
// Runs only while V2 is showing, on screen and the tab is visible; stops while a card is hovered.
(() => {
  const ev = document.querySelector(".events");
  const cards = ev ? [...ev.querySelectorAll(".hw2-ph")] : [];
  if (!cards.length || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const P = (n) => `assets/life/${n}.jpg`;
  const pools = [
    ["celebrate-1", "celebrate-2", "celebrate-3", "celebrate-4", "celebrate-5"],
    ["hustle-2", "hustle-1", "hustle-3", "hustle-4"],
    ["play-1", "play-2", "play-3", "play-4", "play-5"],
  ];
  pools.flat().forEach((n) => { const i = new Image(); i.src = P(n); });
  const state = cards.map((card, k) => {
    const img = card.querySelector("img");
    const flip = document.createElement("div"); flip.className = "hw2-flip";
    const front = document.createElement("div"); front.className = "hw2-face front";
    const back = document.createElement("div"); back.className = "hw2-face back";
    front.appendChild(img); back.appendChild(img.cloneNode());
    flip.append(front, back); card.appendChild(flip);
    return { card, flip, faces: [front, back], pool: pools[k % pools.length], at: 0, turns: 0 };
  });
  const flipOne = (s) => {
    if (s.card.matches(":hover")) return;
    s.at = (s.at + 1) % s.pool.length; s.turns++;
    s.faces[s.turns % 2].querySelector("img").src = P(s.pool[s.at]);  // the face that will show next
    s.flip.style.transform = `rotateY(${s.turns * 180}deg)`;
  };
  let onScreen = false, timers = [];
  const live = () => onScreen && ev.classList.contains("is-v2") && !document.hidden;
  const sync = () => {
    timers.forEach(clearTimeout); timers.forEach(clearInterval); timers = [];
    if (!live()) return;
    let i = 0;  // one card at a time, left to right: each card changes every 3 seconds
    timers.push(setInterval(() => { flipOne(state[i]); i = (i + 1) % state.length; }, 3000 / state.length));
  };
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; sync(); }).observe(ev.querySelector(".hw2-row"));
  new MutationObserver(sync).observe(ev, { attributes: true, attributeFilter: ["class"] });
  document.addEventListener("visibilitychange", sync);
})();

// V2 entrance: split the heading into words, then play .is-in each time V2 scrolls into view
// or is switched to (styles.css "V2 entrance").
(() => {
  const ev = document.querySelector(".events");
  const v2 = ev && ev.querySelector(".hw2");
  if (!v2) return;
  const h = v2.querySelector(".hw2-title");
  let i = 0;
  h.innerHTML = h.innerHTML.split(/(<br>)/).map((part) => part === "<br>" ? part :
    part.split(" ").filter(Boolean).map((w) => `<span class="hw2-w"><span style="--i:${i++}">${w}</span></span>`).join(" ")).join("");
  let seen = false;
  const play = () => { v2.classList.remove("is-in"); void v2.offsetWidth; v2.classList.add("is-in"); };
  const check = () => {
    const on = ev.classList.contains("is-v2");
    if (!on) { v2.classList.remove("is-in"); return; }
    if (seen && !v2.classList.contains("is-in")) play();
  };
  // V3, the first time it is scrolled to: bring the section to the middle of the screen and hold the
  // page still until the room has drawn and the cards have landed (LOCK_MS, the end of the entrance)
  const LOCK_MS = 2400;
  let locked = false, lockedOnce = false;
  const block = (e) => { if (locked) e.preventDefault(); };
  const keys = new Set([" ", "PageDown", "PageUp", "ArrowDown", "ArrowUp", "End", "Home"]);
  addEventListener("wheel", block, { passive: false });
  addEventListener("touchmove", block, { passive: false });
  addEventListener("keydown", (e) => { if (locked && keys.has(e.key)) e.preventDefault(); });
  const holdPage = () => {
    if (lockedOnce || !ev.classList.contains("is-v3") || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    lockedOnce = locked = true;
    const r = v2.getBoundingClientRect(), k = r.height / 1175;  // the page is zoomed; 1175 is the block in page px
    const mid = scrollY + r.top + k * 587;                       // the middle of heading to cards
    scrollTo({ top: Math.max(0, mid - innerHeight / 2), behavior: "smooth" });
    setTimeout(() => { locked = false; }, LOCK_MS);
  };
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !seen) { seen = true; check(); if (ev.classList.contains("is-v2")) holdPage(); }
    else if (!e.isIntersecting && e.boundingClientRect.top > 0) { seen = false; v2.classList.remove("is-in"); }
  }, { rootMargin: "0px 0px -40% 0px" }).observe(v2);
  new MutationObserver(check).observe(ev, { attributes: true, attributeFilter: ["class"] });
})();
