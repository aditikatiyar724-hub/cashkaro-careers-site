/* "The people behind the savings": the site's entrance. The heading is split into words that rise out of
   their own masks (minds.css), the subheading follows, and the cards on screen together rise one after another. */
(() => {
  const head = document.querySelector(".minds-head");
  if (!head) return;
  const h = head.querySelector(".minds-h");
  let k = 0;
  h.innerHTML = h.textContent.trim().split(/\s+/)
    .map((w) => `<span class="minds-w" style="--k:${k++}"><span>${w}</span></span>`).join(" ");
  head.style.setProperty("--words", k);
  const cards = [...document.querySelectorAll(".mind")];
  if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    head.classList.add("is-in"); cards.forEach((c) => c.classList.add("in"));
    return;
  }
  const hio = new IntersectionObserver(([e]) => { if (e.isIntersecting) { head.classList.add("is-in"); hio.disconnect(); } },
    { rootMargin: "0px 0px -15% 0px" });
  hio.observe(head);
  const cio = new IntersectionObserver((entries) => {
    entries.filter((e) => e.isIntersecting).forEach((e, i) => {
      e.target.style.setProperty("--d", `${i * 0.09}s`);
      e.target.classList.add("in");
      cio.unobserve(e.target);
    });
  }, { rootMargin: "0px 0px -10% 0px" });
  cards.forEach((c) => cio.observe(c));
})();
