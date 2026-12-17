// V3: the job-description text entrance on the home page's section headings and lines.
// Headings come in letter by letter (each word kept whole so lines never break
// mid-word), the lines under them word by word: every piece rises a little, tilts
// back upright and comes into focus out of a soft blur, as the section scrolls in.
// The element's own reveal is switched off (.ta) so the two never fight. Counters
// ([data-count]) are moved as one piece, so their count-up keeps working.
(() => {
  if (!document.documentElement.classList.contains("js")) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const HEADS = ".story-header h2, .crew-h, .values h2, .h44, .journey h2, h2.h88";
  const LINES = ".story-intro, .crew-line, .sec-sub, .journey-sub";

  const wrap = (el, letters) => {
    const walk = (n) => [...n.childNodes].forEach((c) => {
      if (c.nodeType === 1) {
        if (c.hasAttribute("data-count")) { c.classList.add("ta-unit"); return; }
        if (c.tagName !== "BR") walk(c);
        return;
      }
      if (c.nodeType !== 3 || !c.textContent.trim()) return;
      const f = document.createDocumentFragment();
      c.textContent.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) { f.append(part); return; }
        const w = document.createElement("span");
        if (letters) {
          w.className = "ta-word";
          [...part].forEach((ch) => { const s = document.createElement("span"); s.className = "ta-unit ta-ch"; s.textContent = ch; w.append(s); });
        } else { w.className = "ta-unit ta-w"; w.textContent = part; }
        f.append(w);
      });
      c.replaceWith(f);
    });
    walk(el);
    el.classList.add("ta");
  };

  const heads = [...new Set(document.querySelectorAll(HEADS))].filter((e) => !e.closest(".hero"));
  const lines = [...new Set(document.querySelectorAll(LINES))].filter((e) => !e.closest(".hero"));
  heads.forEach((h) => wrap(h, true));
  lines.forEach((l) => wrap(l, false));

  const io = new IntersectionObserver((list) => list.forEach((e) => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    const units = [...e.target.querySelectorAll(".ta-unit")];
    const isHead = heads.includes(e.target);
    // a line under a heading waits for the heading to be mostly in
    const lead = isHead ? 0 : 0.35;
    const step = isHead ? Math.min(0.03, 0.75 / units.length) : Math.min(0.035, 0.7 / units.length);
    units.forEach((u, i) => u.style.setProperty("--d", `${lead + i * step}s`));
    requestAnimationFrame(() => e.target.classList.add("ta-in"));
  }), { rootMargin: "0px 0px -12% 0px" });
  [...heads, ...lines].forEach((el) => io.observe(el));
})();
