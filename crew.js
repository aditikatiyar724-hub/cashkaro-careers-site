// V1's team section = V2's (2026-12-18): the reveal, the word-by-word heading, the stickers, the counts. Copied from v2/main.js.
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

