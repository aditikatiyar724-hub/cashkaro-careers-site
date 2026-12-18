// "We hustle": the office-life photos as a wall, after the reference collage (localhost:3000 ?v=8),
// turned on its side: three rows of landscape photos drifting sideways, in black and white.
// Each row holds its set three times and slides by exactly one set, so the drift never shows a seam.
// Between the photos sit coloured QUOTE FRAMES (one a row). Hovering a photo pauses its row and
// grows it into colour (styles.css, ".hw-ph:hover").
(() => {
  const wall = document.getElementById("hustleWall");
  if (!wall) return;
  const P = (n) => `assets/life/${n}.jpg`;
  // one from each chapter in turn, as the reference deals them
  const all = ["hustle-1", "celebrate-1", "play-1", "hustle-2", "celebrate-2", "play-2", "hustle-3",
               "celebrate-3", "play-3", "hustle-4", "celebrate-4", "play-4", "celebrate-5", "play-5"];
  const ratios = [1.5, 1.333, 1.6, 1.5, 1.778, 1.333, 1.5];  // all landscape, varied so it reads as a collage
  // the frames: [eyebrow, line, tone]; two per row, dealt after the photo at that index
  const quotes = [
    ["The mission", "Every order should pay you back.", "or"],
    ["How we work", "Small teams. Big ownership. Zero red tape.", "peach"],
    ["Shopper first", "If it doesn’t save a shopper money, we don’t ship it.", "bl"],
    ["Culture", "Ideas win here, not titles.", "sun"],
    ["Life at CashKaro", "Small wins get celebrated as loudly as big ones.", "sky"],
    ["Why we’re here", "Making every rupee go further.", "ink"],
  ];
  // ONE frame a row (owner 2026-12-17: never two text cards in a row on screen at once).
  // A row's set is padded with photos until it is wider than the screen plus a frame, so the
  // next copy of the frame can only arrive after the last one has left.
  const ROW_Q = [quotes[0], quotes[2], quotes[5]];
  const QUOTE_R = 1.15;
  const H = 200, GAP = 16, PX_PER_S = 22, MIN_SET = 1440 + Math.round(H * QUOTE_R) + 2 * GAP + 80;
  const rows = [[], [], []];
  all.forEach((n, i) => rows[i % 3].push({ n, r: ratios[i % ratios.length] }));
  rows.forEach((items, k) => {
    const width = () => items.reduce((s, it) => s + Math.round(H * it.r) + GAP, 0) + Math.round(H * QUOTE_R) + GAP;
    let j = k + 1;  // borrow photos the row does not hold yet, from the other chapters
    while (width() < MIN_SET && j < k + 1 + all.length) {
      const n = all[j % all.length]; j++;
      if (!items.some((it) => it.n === n)) items.push({ n, r: ratios[(j + k) % ratios.length] });
    }
    items.splice([1, 3, 2][k], 0, { q: ROW_Q[k], r: QUOTE_R });
  });
  const tile = (it) => {
    const w = Math.round(H * it.r);
    if (it.q) {
      const [eye, line, tone] = it.q;
      return `<div class="hw-q hw-q-${tone}" style="width:${w}px"><span class="hw-q-mark">“</span>` +
        `<p class="hw-q-line">${line}</p><span class="hw-q-eye">${eye}</span></div>`;
    }
    return `<div class="hw-ph" style="width:${w}px"><img src="${P(it.n)}" alt="" draggable="false"></div>`;
  };
  wall.innerHTML = rows.map((items, k) => {
    const setW = items.reduce((s, it) => s + Math.round(H * it.r) + GAP, 0);
    const set = items.map(tile).join("");
    const secs = Math.round(setW / PX_PER_S * [1, 1.15, 0.92][k]);
    return `<div class="hw-row${k % 2 ? " rev" : ""}"><div class="hw-run" style="--set:${setW}px;--t:${secs}s;--d:${-Math.round(secs * (0.13 + k * 0.21))}s">${set}${set}${set}</div></div>`;
  }).join("");
})();
