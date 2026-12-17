/* "Different minds, one big team.": the heading and each print come in as they reach the screen. */
(() => {
  const els = document.querySelectorAll(".minds-h, .mind");
  if (!els.length) return;
  if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    els.forEach((el) => el.classList.add("in"));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -12% 0px" });
  els.forEach((el) => io.observe(el));
})();
