/* Illustrations and icons. The portrait is a stand-in for the shopper's selfie. */

let __svgId = 0;

// Score → mask strength (higher score = calmer / better hydrated skin).
function maskLevel(score) {
  return Math.max(0.1, Math.min(1, (80 - score) / 30));
}

// Zones on the 480×480 portrait. All face photos (assets/face-*.jpg) are aligned by the eyes, so one set of zones fits them all.
const ell = (cx, cy, rx, ry) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
const FACE = 'M240 42C320 42 378 92 384 170C390 250 372 320 336 362C306 396 274 408 240 408C206 408 174 396 144 362C108 320 90 250 96 170C102 92 160 42 240 42Z';
// How each metric is drawn, as on haut.ai's skin metrics: soft blotches for redness and the under-eyes,
// glitter for hydration, sparks for evenness, fine dots for pores, glowing lines for lines, small rings on spots.
const ZONES = {
  redness: { kind: 'blob', d: [ell(160, 270, 40, 33), ell(322, 270, 40, 33), ell(244, 264, 14, 18)] },
  hydration: { kind: 'glitter', d: [ell(242, 100, 98, 36), ell(160, 230, 36, 11), ell(322, 230, 36, 11), ell(242, 384, 50, 16)] },
  eye: { kind: 'blob', d: [ell(164, 228, 34, 13), ell(318, 228, 34, 13)] },
  uniformness: { kind: 'spark', d: [ell(242, 104, 100, 42), ell(165, 284, 50, 46), ell(318, 284, 50, 46)] },
  translucency: { kind: 'spark', d: [ell(242, 104, 92, 38), ell(165, 280, 48, 42), ell(318, 280, 48, 42)] },
  pores: { kind: 'dots', d: [FACE] },
  lines: { kind: 'line', d: ['M128 222Q165 242 200 226', 'M352 222Q318 242 282 226', 'M206 288Q190 310 186 336', 'M274 288Q290 310 294 336'] },
  pigmentation: { kind: 'ring', d: [[170, 262, 7], [196, 292, 5], [304, 252, 6]] },
  acne: { kind: 'ring', d: [[154, 330, 6], [322, 348, 5]] },
};

// Stand-ins for the shopper's selfies: Nov 14 (then) and today's check-in (now), AI-generated portraits of one woman, same backdrop,
// with the zones of a metric drawn over them (zoneArt). promo: skin.chat's own marketing face, for the brand's email,
// where a mass mailing shows a model rather than the shopper's selfie.
// One photo per state of the skin; a state without its own photo yet falls back to Nov 14.
// Nov 14 is the starting problem: red cheeks and nose, dull dry skin. Each result on Dec 12 has its own photo.
const FACES = { then: 'face-then.jpg', steady: 'face-steady.jpg', better: 'face-better.jpg', lower: 'face-lower.jpg', cold: 'face-cold.jpg', warm: 'face-warm.jpg' };
// The zones of one or more metrics over a photo. levels: { metric: 0–1 }; a higher level (a lower score) shows stronger.
// Colours come from styles.css (--zone-*), the same for every brand.
function zoneArt(levels) {
  const id = 'z' + (++__svgId);
  const col = (m) => `var(--zone-${m}, var(--zone-other))`;
  // Organic edges: every filled zone is pushed out of its ellipse by low-frequency noise.
  const wobble = (seed) => `<feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="${seed}" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="26" xChannelSelector="R" yChannelSelector="G" result="shape"/>`;
  // Sparkles: fine noise cut down to bright specks inside the zone, then a glow around them.
  const specks = (m, freq, cut, seed) => `<feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="1" seed="${seed}" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 9 0 0 0 ${-9 * cut}" result="sp"/>
      <feComposite in="sp" in2="soft" operator="in" result="spa"/>
      <feFlood style="flood-color: ${col(m)}"/><feComposite in2="spa" operator="in" result="spl"/>
      <feGaussianBlur in="spl" stdDeviation="1.8" result="glow"/>
      <feFlood flood-color="#fff"/><feComposite in2="spa" operator="in" result="spc"/>`;
  const defs = [], art = [];
  Object.entries(levels).forEach(([m, lv], i) => {
    const z = ZONES[m]; if (!z) return;
    const f = `${id}${i}`, op = (0.25 + lv * 0.75).toFixed(2);
    if (z.kind === 'blob') {
      defs.push(`<radialGradient id="${f}g"><stop offset="0" style="stop-color: ${col(m)}" stop-opacity=".9"/><stop offset="1" style="stop-color: ${col(m)}" stop-opacity=".35"/></radialGradient>
        <filter id="${f}" x="-30%" y="-30%" width="160%" height="160%">${wobble(4 + i)}<feGaussianBlur in="shape" stdDeviation="4"/></filter>`);
      art.push(`<g filter="url(#${f})" opacity="${op}">${z.d.map((d) => `<path d="${d}" fill="url(#${f}g)"/>`).join('')}</g>`);
    } else if (z.kind === 'glitter' || z.kind === 'spark' || z.kind === 'dots') {
      const [freq, cut, tint] = { glitter: [0.5, 0.6, 0.55], spark: [0.28, 0.66, 0], dots: [0.22, 0.7, 0] }[z.kind];
      defs.push(`<filter id="${f}" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
        ${wobble(9 + i)}<feGaussianBlur in="shape" stdDeviation="3" result="soft"/>
        <feFlood style="flood-color: ${col(m)}" flood-opacity="${tint}"/><feComposite in2="soft" operator="in" result="tint"/>
        ${specks(m, freq, cut, 2 + i)}
        <feMerge><feMergeNode in="tint"/><feMergeNode in="glow"/><feMergeNode in="glow"/><feMergeNode in="spc"/></feMerge></filter>`);
      art.push(`<g filter="url(#${f})" opacity="${op}">${z.d.map((d) => `<path d="${d}" fill="#fff"/>`).join('')}</g>`);
    } else {
      defs.push(`<filter id="${f}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur in="SourceGraphic" stdDeviation="2.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`);
      const shapes = z.kind === 'line'
        ? z.d.map((d) => `<path d="${d}" fill="none" stroke-width="3" stroke-linecap="round"/>`)
        : z.d.map(([cx, cy, r]) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke-width="2.2"/>`);
      art.push(`<g filter="url(#${f})" style="stroke: ${col(m)}" opacity=".9">${shapes.join('')}</g>`);
    }
  });
  return `<svg class="mask zones" viewBox="0 0 480 480" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>${defs.join('')}</defs>${art.join('')}</svg>`;
}

function facePhoto({ zones = null, warm = false, contain = false, state = 'then', promo = false } = {}) {
  if (promo) return '<span class="fp promo"><img src="assets/face-promo.jpg" alt="" draggable="false"></span>';
  // warm: the shot taken in dim, warm evening light (the light check), whatever the result.
  const src = warm ? FACES.warm : FACES[state] || FACES.then;
  return `<span class="fp${contain ? ' contain' : ''}"><img src="assets/${src}" alt="" draggable="false">${zones ? zoneArt(zones) : ''}</span>`;
}

// Product photo (catalogue image, as on skin.chat).
function productImg(p) {
  return `<img src="${p.img}" alt="${p.brand} ${p.name}" loading="lazy" draggable="false">`;
}

// Score ring, as on skin.chat: the arc in the rating's colour, the score over a line over 100.
// prev (Nov 14) shows before and now on the same arc: up to Nov 14's score in a light tint, the gain in full colour;
// after a drop, the lost part in a light amber.
function ring(score, { prev = null, size = 52, tone = '' } = {}) {
  const R = 22, C = 2 * Math.PI * R, W = 4;
  const col = tone ? `var(--ring-${tone})` : 'var(--blue)';
  const seg = (a, b, stroke, op = 1) => (b > a ? `<circle cx="26" cy="26" r="${R}" fill="none" stroke="${stroke}" stroke-opacity="${op}" stroke-width="${W}" stroke-dasharray="${(C * (b - a) / 100).toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-C * a / 100).toFixed(2)}" transform="rotate(-90 26 26)"/>` : '');
  const end = (v) => { const a = (v / 100) * 2 * Math.PI - Math.PI / 2; return `<circle cx="${(26 + R * Math.cos(a)).toFixed(2)}" cy="${(26 + R * Math.sin(a)).toFixed(2)}" r="${W / 2}" fill="${col}"/>`; };
  let arcs;
  if (prev == null || prev === score) arcs = seg(0, score, col);
  else if (prev < score) arcs = seg(0, prev, col, 0.3) + seg(prev, score, col);
  else arcs = seg(score, prev, 'var(--lower)', 0.3) + seg(0, score, col);
  return `<span class="ring" style="width:${size}px;height:${size}px"><svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="${R}" fill="#fff" stroke="#ECEDEF" stroke-width="${W}"/>${arcs}${score > 0 ? end(score) : ''}</svg><b class="ring-v">${score}</b><i class="ring-of">100</i></span>`;
}

// Menu icons: Lucide paths (ISC), 24 grid, round caps, one stroke weight
const LU = (inner) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
const ICON = {
  // WhatsApp (iOS) glyphs for the touchpoint mock-up
  waApp: `<svg viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="9" fill="#25D366"/><path d="M20 9.5a10.5 10.5 0 00-9 15.9L9.6 30.5l5.3-1.4A10.5 10.5 0 1020 9.5z" fill="none" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/><path d="M16.2 15.2c.3-.6.6-.6.9-.6h.7c.2 0 .5.1.7.6l.9 2.1c.1.3 0 .6-.2.8l-.7.8c.8 1.5 2 2.7 3.5 3.4l.8-.8c.2-.2.5-.3.8-.2l2.1.9c.4.2.6.4.6.7v.8c0 .4-.3 1.3-1.6 1.6-1.4.3-4.6-.6-6.8-3.3-2-2.4-1.9-4.2-1.4-4.9z" fill="#fff"/></svg>`,
  waBack: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4.5L7.5 12l7.5 7.5" stroke="currentColor" stroke-width="2.3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  waPhone: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.2 3.8l2.4.3 1.3 3.7-1.7 1.5a11 11 0 005.5 5.5l1.5-1.7 3.7 1.3.3 2.4c.1.9-.6 1.8-1.6 1.9A15.5 15.5 0 015.3 5.4c.1-1 1-1.7 1.9-1.6z" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linejoin="round"/></svg>`,
  waPlus: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4.5v15M4.5 12h15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
  waSticker: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12.5V7a3 3 0 00-3-3H7a3 3 0 00-3 3v10a3 3 0 003 3h5.5zM20 12.5L12.5 20M20 12.5h-4.5a3 3 0 00-3 3V20" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linejoin="round"/></svg>`,
  waMic: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3.5" width="6" height="11" rx="3" stroke="currentColor" stroke-width="1.7" fill="none"/><path d="M5.5 11.5a6.5 6.5 0 0013 0M12 18v2.5" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round"/></svg>`,
  waLink: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 5h6v6M19 5l-8 8M17 14v4a1.5 1.5 0 01-1.5 1.5h-9A1.5 1.5 0 015 18V8.5A1.5 1.5 0 016.5 7H10" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  waReply: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 6L4.5 11.5 10 17M5 11.5h8.5a6 6 0 016 6V19" stroke="currentColor" stroke-width="1.9" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  waTicks: `<svg viewBox="0 0 18 11" aria-hidden="true"><path d="M1 6l3 3 6.5-7.5M7 9l1 1 6.5-8" stroke="currentColor" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  waFwd: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 5.5v3.6C7.6 9.8 4.6 13.6 4 19c2.1-3 5-4.4 9.5-4.4v3.9L20.5 12z" fill="currentColor"/></svg>`,
  waShield: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 3v5.5c0 4.5-3 8-7 9.5-4-1.5-7-5-7-9.5V6z" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linejoin="round"/></svg>`,
  lockSmall: `<svg viewBox="0 0 12 14" aria-hidden="true"><rect x="1.5" y="6" width="9" height="7" rx="1.6" fill="currentColor"/><path d="M3.5 6V4.4a2.5 2.5 0 015 0V6" stroke="currentColor" stroke-width="1.5" fill="none"/></svg>`,
  gmBack: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4.5L7.5 12l7.5 7.5" stroke="currentColor" stroke-width="2.3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  gmArchive: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.6" y="3.6" width="16.8" height="16.8" rx="2.2" stroke="currentColor" stroke-width="2" fill="none"/><path d="M3.6 8.6h16.8M12 11.2v6.2M9 14.6l3 3 3-3" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  gmTrash: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 6.2h15M9.2 6.2V4h5.6v2.2M6.4 6.2v13.3c0 .4.3.7.7.7h9.8c.4 0 .7-.3.7-.7V6.2M10.2 9.8v7M13.8 9.8v7" stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round"/></svg>`,
  gmUnread: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.2 5.2H4.6c-.6 0-1 .4-1 1v12.4c0 .6.4 1 1 1h14.8c.6 0 1-.4 1-1v-7.4" stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round"/><path d="M3.9 6.6l8.1 5.6 3.6-2.5" stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round"/><circle cx="19.2" cy="5" r="2.7" fill="currentColor"/></svg>`,
  gmMore: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5.5" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="18.5" cy="12" r="2" fill="currentColor"/></svg>`,
  gmStar: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.6l2.5 5.6 6.1.6-4.6 4.1 1.3 6L12 16.8l-5.3 3.1 1.3-6-4.6-4.1 6.1-.6z" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linejoin="miter"/></svg>`,
  gmReply: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 6L4.5 11l5 5" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 11h9a5.5 5.5 0 015.5 5.5V18" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`,
  gmForward: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6l5 5-5 5" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M19 11h-9a5.5 5.5 0 00-5.5 5.5V18" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`,
  gmSmile: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.6" stroke="currentColor" stroke-width="1.9" fill="none"/><circle cx="9" cy="10" r="1.25" fill="currentColor"/><circle cx="15" cy="10" r="1.25" fill="currentColor"/><path d="M8.3 13.8a4.3 4.3 0 007.4 0" stroke="currentColor" stroke-width="1.9" fill="none" stroke-linecap="round"/></svg>`,
  flashlight: `<svg viewBox="15 7 58 58" aria-hidden="true"><path d="M37.3145 22.9331V22.5537C37.3145 20.6875 38.2271 19.7544 40.0522 19.7544H47.9478C49.7729 19.7544 50.6855 20.6875 50.6855 22.5537V22.9331H37.3145ZM42.7593 51.439C41.8638 51.439 41.1836 51.1997 40.7188 50.7212C40.2539 50.2427 40.0215 49.5454 40.0215 48.6294V33.2588C40.0215 32.541 39.9463 31.9326 39.7959 31.4336C39.6455 30.9277 39.4438 30.4766 39.1909 30.0801L38.4219 28.9009C38.1006 28.3882 37.834 27.8857 37.6221 27.3936C37.417 26.8945 37.3145 26.3408 37.3145 25.7324V24.6763H50.6855V25.7324C50.6855 26.3408 50.5796 26.8945 50.3677 27.3936C50.1626 27.8857 49.896 28.3882 49.5679 28.9009L48.8091 30.0801C48.5562 30.4766 48.3545 30.9277 48.2041 31.4336C48.0537 31.9326 47.9785 32.541 47.9785 33.2588V48.6294C47.9785 49.5454 47.7427 50.2427 47.271 50.7212C46.8062 51.1997 46.1294 51.439 45.2407 51.439H42.7593ZM41.5698 34.4277V38.6421C41.5698 39.3257 41.8022 39.8999 42.2671 40.3647C42.7388 40.8296 43.3198 41.062 44.0103 41.062C44.4614 41.062 44.8682 40.9561 45.2305 40.7441C45.5996 40.5322 45.8901 40.2451 46.1021 39.8828C46.3208 39.5137 46.4302 39.1001 46.4302 38.6421V34.4277C46.4302 33.9766 46.3208 33.5698 46.1021 33.2075C45.8901 32.8384 45.5996 32.5479 45.2305 32.3359C44.8682 32.1172 44.4614 32.0078 44.0103 32.0078C43.3198 32.0078 42.7388 32.2437 42.2671 32.7153C41.8022 33.1802 41.5698 33.751 41.5698 34.4277ZM44.0103 40.2109C43.5591 40.2109 43.1831 40.064 42.8823 39.77C42.5815 39.4692 42.4312 39.0933 42.4312 38.6421C42.4312 38.2114 42.5815 37.8457 42.8823 37.5449C43.1899 37.2373 43.5659 37.0835 44.0103 37.0835C44.4409 37.0835 44.8101 37.2373 45.1177 37.5449C45.4253 37.8457 45.5791 38.2114 45.5791 38.6421C45.5791 39.0933 45.4287 39.4692 45.1279 39.77C44.8271 40.064 44.4546 40.2109 44.0103 40.2109Z" fill="currentColor"/></svg>`,
  lockCam: `<svg viewBox="267 7 58 58" aria-hidden="true"><path d="M306.982 32.8691C307.474 32.8691 307.891 32.6982 308.233 32.3564C308.582 32.0078 308.756 31.5874 308.756 31.0952C308.756 30.6167 308.582 30.2031 308.233 29.8545C307.884 29.5059 307.467 29.3315 306.982 29.3315C306.497 29.3315 306.08 29.5059 305.731 29.8545C305.382 30.2031 305.208 30.6167 305.208 31.0952C305.208 31.5874 305.382 32.0078 305.731 32.3564C306.08 32.6982 306.497 32.8691 306.982 32.8691ZM284.095 48.1167C282.632 48.1167 281.515 47.7339 280.742 46.9683C279.97 46.2026 279.583 45.0918 279.583 43.6357V29.7109C279.583 28.2617 279.97 27.1543 280.742 26.3887C281.515 25.623 282.632 25.2402 284.095 25.2402H287.294C287.636 25.2402 287.917 25.2197 288.135 25.1787C288.361 25.1309 288.566 25.0488 288.75 24.9326C288.935 24.8096 289.14 24.6318 289.366 24.3994L290.412 23.333C290.658 23.0869 290.907 22.8887 291.16 22.7383C291.42 22.5879 291.707 22.4751 292.021 22.3999C292.343 22.3247 292.722 22.2871 293.16 22.2871H298.758C299.196 22.2871 299.575 22.3247 299.896 22.3999C300.218 22.4751 300.505 22.5879 300.758 22.7383C301.011 22.8887 301.257 23.0869 301.496 23.333L302.542 24.3994C302.774 24.6318 302.983 24.8096 303.167 24.9326C303.352 25.0488 303.554 25.1309 303.772 25.1787C303.998 25.2197 304.282 25.2402 304.624 25.2402H307.905C309.361 25.2402 310.475 25.623 311.248 26.3887C312.02 27.1543 312.406 28.2617 312.406 29.7109V43.6357C312.406 45.0918 312.02 46.2026 311.248 46.9683C310.475 47.7339 309.361 48.1167 307.905 48.1167H284.095ZM296 43.769C296.978 43.769 297.894 43.5845 298.748 43.2153C299.603 42.853 300.351 42.3506 300.994 41.708C301.643 41.0586 302.149 40.3066 302.511 39.4521C302.88 38.5908 303.065 37.668 303.065 36.6836C303.065 35.6992 302.884 34.7798 302.521 33.9253C302.159 33.0708 301.653 32.3188 301.004 31.6694C300.361 31.02 299.609 30.5142 298.748 30.1519C297.894 29.7827 296.978 29.5981 296 29.5981C295.022 29.5981 294.103 29.7827 293.242 30.1519C292.387 30.5142 291.635 31.02 290.986 31.6694C290.343 32.3188 289.841 33.0708 289.479 33.9253C289.116 34.7798 288.935 35.6992 288.935 36.6836C288.935 37.668 289.116 38.5908 289.479 39.4521C289.841 40.3066 290.343 41.0586 290.986 41.708C291.635 42.3506 292.387 42.853 293.242 43.2153C294.103 43.5845 295.022 43.769 296 43.769ZM296 41.0825C295.392 41.0825 294.821 40.9697 294.288 40.7441C293.761 40.5117 293.296 40.1973 292.893 39.8008C292.497 39.3975 292.182 38.9292 291.95 38.396C291.724 37.8628 291.611 37.292 291.611 36.6836C291.611 36.0752 291.724 35.5044 291.95 34.9712C292.182 34.438 292.497 33.9697 292.893 33.5664C293.296 33.1631 293.761 32.8486 294.288 32.623C294.821 32.3975 295.392 32.2847 296 32.2847C296.608 32.2847 297.176 32.3975 297.702 32.623C298.235 32.8486 298.7 33.1631 299.097 33.5664C299.5 33.9697 299.814 34.438 300.04 34.9712C300.266 35.5044 300.378 36.0752 300.378 36.6836C300.378 37.292 300.266 37.8628 300.04 38.396C299.814 38.9292 299.5 39.3975 299.097 39.8008C298.7 40.1973 298.235 40.5117 297.702 40.7441C297.176 40.9697 296.608 41.0825 296 41.0825Z" fill="currentColor"/></svg>`,
  pencil: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19h3.2L18.5 8.7 15.3 5.5 5 15.8z" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round"/></svg>`,
  video: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="6.5" width="12" height="11" rx="2" stroke="currentColor" stroke-width="1.7" fill="none"/><path d="M15.5 10.5l5-3v9l-5-3" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linejoin="round"/></svg>`,
  edit: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19h3.5L18 9.5 14.5 6 5 15.5z" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linejoin="round"/></svg>`,
  scan: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V6a2 2 0 012-2h3M15 4h3a2 2 0 012 2v3M20 15v3a2 2 0 01-2 2h-3M9 20H6a2 2 0 01-2-2v-3M8 12h8" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>`,
  drop: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5c3 3.6 6 7 6 10.3A6 6 0 016 13.8c0-3.3 3-6.7 6-10.3z" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round"/></svg>`,
  close: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
  menu: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  up: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V6M6 11l6-6 6 6" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  check: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  warn: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4l9 16H3z" fill="currentColor"/><path d="M12 10v4.5M12 17v.5" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>`,
  sun: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" fill="currentColor"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>`,
  face: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" stroke="currentColor" stroke-width="1.7" fill="none"/><circle cx="9" cy="10.5" r="1.1" fill="currentColor"/><circle cx="15" cy="10.5" r="1.1" fill="currentColor"/><path d="M8.8 14.6c1.8 1.6 4.6 1.6 6.4 0" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`,
  frame: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V5h4M16 5h4v4M20 15v4h-4M8 19H4v-4" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/><circle cx="12" cy="12" r="3.2" stroke="currentColor" stroke-width="1.6" fill="none"/></svg>`,
  camera: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8.5A1.5 1.5 0 015.5 7h2.2l1.5-2h5.6l1.5 2h2.2A1.5 1.5 0 0120 8.5v9a1.5 1.5 0 01-1.5 1.5h-13A1.5 1.5 0 014 17.5z" stroke="currentColor" stroke-width="1.7" fill="none"/><circle cx="12" cy="12.5" r="3.3" stroke="currentColor" stroke-width="1.7" fill="none"/></svg>`,
  lock: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5" stroke="currentColor" stroke-width="1.7" fill="none"/><path d="M8.5 10.5V8a3.5 3.5 0 017 0v2.5" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round"/></svg>`,
  cal: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5.5" width="16" height="14" rx="2.5" stroke="currentColor" stroke-width="1.7" fill="none"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>`,
  chevRight: LU('<path d="m9 18 6-6-6-6"/>'),
  chevDown: LU('<path d="m6 9 6 6 6-6"/>'),
  baHandle: LU('<path d="m9 7-5 5 5 5M15 7l5 5-5 5"/>'),
  // "AI summary" on skin.chat's metric page: their stars glyph
  stars: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 3.5c.5 3.6 2.4 5.5 6 6-3.6.5-5.5 2.4-6 6-.5-3.6-2.4-5.5-6-6 3.6-.5 5.5-2.4 6-6zM17.5 13.5c.3 2 1.3 3 3.3 3.3-2 .3-3 1.3-3.3 3.3-.3-2-1.3-3-3.3-3.3 2-.3 3-1.3 3.3-3.3z" fill="currentColor"/></svg>',
  pause: LU('<rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/>'),
  download: LU('<path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M5 21h14"/>'),
  shield: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l7 2.6v5.4c0 4.4-3 7.7-7 9-4-1.3-7-4.6-7-9V6.1z" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linejoin="round"/><path d="M12 8.5v4.5M12 15.6v.4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
};
