/* Scripted data for the prototype. Nothing here is real AI output. */

// Brand layer. The example brand is Pascaud (pascaud.com, NL), a real Haut.AI client that already runs Haut.AI's
// skin analysis on its site. The chat is the same for every brand; the brand changes only the accent colours and brings its logo and catalogue.
// Concept for a test assignment, not made with Pascaud.
const BRAND = {
  name: 'Pascaud',
  site: 'pascaud.com',
  logo: 'assets/brand/pascaud-logo.png',
  mark: 'assets/brand/pascaud-mark.jpg',   // the brand's favicon: WhatsApp avatar and notification icon
  // Three products from the Pascaud catalogue for redness and hydration on sensitive skin. Names, sizes, prices and photos
  // as on pascaud.com/en (Dec 3, 2026).
  p: {
    cleanser: { name: 'Cleansing Balm', brand: 'Pascaud', title: 'Cleansing Balm for dry, dehydrated and sensitive skin, 150 ml', size: '150 ml', price: '€51.20', img: 'assets/products/cleanser.jpg' },
    serum: { name: 'Serum Code C', brand: 'Pascaud', title: 'Serum Code C, concentrated serum with a soothing effect, 30 ml', size: '30 ml', price: '€120.60', img: 'assets/products/serum.jpg' },
    cream: { name: 'UV Defense', brand: 'Pascaud', title: 'UV Defense, moisturizing day cream and UV protection in one, 50 ml', size: '50 ml', price: '€91.80', img: 'assets/products/cream.jpg' },
  },
};

// Skin scores 0–100, higher is better (Haut.AI convention). Names match skin.chat.
const METRICS = [
  { key: 'redness', name: 'Redness', focus: true },
  { key: 'hydration', name: 'Hydration', focus: true },
  { key: 'uniformness', name: 'Uniformness' },
  { key: 'pores', name: 'Pores' },
  { key: 'lines', name: 'Lines' },
  { key: 'pigmentation', name: 'Pigmentation' },
  { key: 'acne', name: 'Acne' },
  { key: 'eye', name: 'Eye Area Condition' },
  { key: 'translucency', name: 'Translucency' },
];

// The full analysis page: what each score means, word for word from skin.chat's own interface strings
// (saas.haut.ai/api/v3/i18n/sc, en.json). On skin.chat, Hydration has only a description, so it takes the Dryness texts.
const METRIC_INFO = {
  redness: {
    what: 'Our skin has a natural pink color because of our blood vessels. Increased skin redness can be associated with allergic reactions and inflammatory processes. The most common environmental factors leading to facial redness are cold air or ultraviolet radiation. A higher skin redness level is associated with a lower value for this parameter.',
    change: 'Redness can appear due to irritation, temperature changes, friction, or sun exposure. Sensitive skin may react more easily.',
    attention: 'Redness is usually temporary and harmless. If it lasts long, becomes painful, or spreads, a specialist can help you understand the cause.',
    factorsTitle: 'Factors that can cause skin redness',
    factors: ['Inflammation', 'Sensitive skin', 'Rosacea', 'Allergies', 'Environmental factors', 'Sun exposure'],
  },
  hydration: {
    what: 'The hydration parameter reflects how skin suffers from a lack of water. Problems with hydration can be identified through indirect skin features, such as fine lines or cracks, irritation, flaking, scaling, or peeling. The higher parameter values are associated with better hydration levels.',
    change: 'Skin can become dry when it loses moisture faster than it can restore it. This often happens due to cold or dry weather, frequent washing, hot showers, harsh skincare products, or dehydration. Stress and some treatments can also weaken the skin barrier and increase dryness.',
    attention: 'Dryness is usually harmless and easy to manage with proper skincare. If your skin becomes very itchy, cracked, painful, or does not improve over time, it may be a sign that your skin barrier needs extra care or professional advice.',
    factorsTitle: 'Factors that can cause skin dryness',
    factors: ['Disrupted skin barrier', 'Improper skincare routine', 'Harsh skincare regimen', 'Insufficient hydration', 'Environmental factors', 'Air pollutants', 'Ageing process'],
  },
  uniformness: {
    what: 'The uniformness metric shows how smooth and even your skin is. It takes into account eruption, age spots, freckles, and blood vessels close to the surface, along with texture-associated skin features. The higher the value of this parameter, the more uniform and smooth your skin is.',
    change: 'Texture can change due to sun exposure, pigmentation, redness, or past irritation. These factors can make some areas look darker or more noticeable.',
    attention: 'Uneven tone is usually harmless. If changes appear suddenly or become more noticeable over time, a specialist can help you understand what’s happening with your skin.',
    factorsTitle: 'Factors that can cause uneven skin',
    factors: ['Sun exposure', 'Inflammation', 'Injury', 'Rosacea', 'Environmental factors', 'Air pollutants'],
  },
  pores: {
    what: 'Skin usually has pores in different conditions. They contain tiny ostia from either pilosebaceous follicles (with sebaceous glands) or sweat glands that affect their condition. Enlarged, filamented, or black-headed pores require care. The algorithm calculates the size of each pore and the number of pores. The pores are classified into small and large pores. The higher the value of this parameter, the less large pores you have.',
  },
  lines: {
    what: 'Lines, also known as wrinkles, appear as a sign of the aging process. As we age and are exposed to adverse environmental factors, the collagen and hyaluronic acid content of our skin decreases, causing the loss of moisture and elasticity. Over time, our lines become more prominent, developing from fine lines into deep lines. The higher the value of this parameter, the less prominent lines you have.',
    change: 'Lines can become more visible as skin loses moisture and elasticity. This may happen with sun exposure, dehydration, or natural aging.',
    attention: 'These changes are usually harmless. If lines change very quickly or look unusual, a specialist can help you better understand your skin.',
    factorsTitle: 'Factors that can cause skin lines',
    factors: ['Sun exposure', 'Ageing process', 'Smoking', 'Insufficient hydration', 'Environmental factors', 'Air pollutants', 'Genetics'],
  },
  pigmentation: {
    what: 'Pigmentation refers to the coloring of the skin and is determined mainly by the brown pigment melanin. Pigmentation takes into account the prominence of dark spots, moles and freckles. Hyperpigmentation is usually harmless but can sometimes be caused by an underlying medical condition. The higher the value of this parameter, the fewer pigmented spots you have.',
    change: 'Sometimes the skin produces more pigment than usual, which can lead to hyperpigmentation. This may happen after sun exposure, hormonal changes, or inflammation.',
    attention: 'These changes are usually harmless. If dark spots look unusual or change noticeably over time, a specialist can help you better understand your skin.',
    factorsTitle: 'Factors that can cause skin dark spots',
    factors: ['Sun exposure', 'Hormones', 'Inflammation', 'Injury', 'Genetics', 'Ageing process', 'Environmental factors', 'Air pollutants'],
  },
  acne: {
    what: 'Acne is a disorder of the skin that has many variances in its appearance between genders. Acne areas are detected and the ratio of skin area covered by detected acne is calculated. Also for each acne spot the local irritation is estimated. The higher the value of this parameter, the fewer acne spots and pimples you have.',
  },
  eye: {
    what: 'Eye bags are formed because of the loss of skin elasticity of lower eyelid. Eye bags progression is associated with the aging process, but it can be a sign of lack of sleep. The higher value in this parameter is associated with less prominent eye bags, lacrimal grooves, and dark circles.',
  },
  translucency: {
    what: 'Translucency describes how bright, clear, and radiant your skin looks. This effect comes from the way light reflects off the surface of your skin. Several factors influence this reflection, such as skin firmness, evenness of pigmentation, oil levels, and hydration. Higher translucency values indicate better skin radiance and clarity.',
  },
};

// First visit: Sat, Nov 14. Return: Sat, Dec 12 (day 28).
const BASE = { redness: 58, hydration: 52, uniformness: 71, pores: 66, lines: 77, pigmentation: 74, acne: 83, eye: 70, translucency: 69 };

const OUTCOMES = {
  better: { redness: 66, hydration: 63, uniformness: 73, pores: 67, lines: 77, pigmentation: 75, acne: 84, eye: 69, translucency: 71 },
  steady: { redness: 60, hydration: 51, uniformness: 70, pores: 66, lines: 78, pigmentation: 74, acne: 82, eye: 70, translucency: 69 },
  worse:  { redness: 49, hydration: 45, uniformness: 68, pores: 65, lines: 76, pigmentation: 74, acne: 83, eye: 69, translucency: 67 },
};

// Typical time to a visible change, in weeks (from the routine's ingredients; scripted).
// The plan made on Nov 14: 12 weeks, a skin check every 4 weeks, when skin has renewed once (all Saturdays).
const PLAN = {
  weeks: 12,
  note: 'Your plan from Nov 14, 2026. Goal: less redness and better skin overall.',
  checks: [
    { week: 0, mon: 'Nov', day: 14, date: 'Sat, Nov 14', title: 'Skin analysis', sub: 'Your starting point' },
    { week: 4, mon: 'Dec', day: 12, date: 'Sat, Dec 12', title: 'Skin check 1', sub: 'Hydration first' },
    { week: 8, mon: 'Jan', day: 9, date: 'Sat, Jan 9', title: 'Skin check 2', sub: 'Redness shows' },
    { week: 12, mon: 'Feb', day: 6, date: 'Sat, Feb 6', title: 'Final skin check', sub: 'Your before and after, every photo in a row' },
  ],
};

// How today's check-in changes the plan. Weeks off the serum move the later check-ins.
// Better and Steady keep the plan as it is.
const PLAN_CHANGE = {
  worse: {
    head: 'Week 4 of 14', note: 'Nov 14 – Feb 20 · 2 weeks added while the serum is paused', card: 'Skin checks · 2 weeks added',
    checks: [
      { mon: 'Dec', day: 26, date: 'Sat, Dec 26', title: 'Calm-skin check', sub: 'Is your skin calming down?', added: true },
      { mon: 'Jan', day: 23, date: 'Sat, Jan 23', title: 'Skin check 2', sub: 'Moved from Jan 9' },
      { mon: 'Feb', day: 20, date: 'Sat, Feb 20', title: 'Final skin check', sub: 'Your 14-week before and after, every photo in a row' },
    ],
  },
  mismatch: {
    head: 'Week 4 of 12', note: 'Nov 14 – Feb 6 · one extra photo check on Dec 26', card: 'Skin checks · 1 added',
    checks: [
      { mon: 'Dec', day: 26, date: 'Sat, Dec 26', title: 'Photo check', sub: 'A new photo in daylight', added: true },
      ...PLAN.checks.slice(2),
    ],
  },
  redflag: {
    head: 'Plan paused', note: 'Week 4 of 12 · until your skin settles', card: 'Skin checks · paused',
    checks: [
      { mon: 'Dec', day: 15, date: 'Tue, Dec 15', title: 'Reaction check', sub: 'A few questions, no photo', added: true },
      ...PLAN.checks.slice(2).map((c) => ({ ...c, sub: 'New date after Dec 15', paused: true })),
    ],
  },
};

// The routine from Nov 14 as a protocol: when and how to use each product. A changed plan changes some lines.
// Each version is also a PDF in assets/protocol/, printed from assets/protocol/protocol.html.
const PROTOCOL = {
  base: [
    { p: 'cleanser', badges: ['Every day', 'Morning', 'Evening'], how: 'Massage onto dry skin, then rinse with lukewarm water.' },
    { p: 'serum', badges: ['Every day', 'Evening'], how: 'A few drops on clean, dry skin, then a moisturizer.' },
    { p: 'cream', badges: ['Every day', 'Morning'], how: 'The last step. Protects from UV, even in winter.' },
  ],
  worse: [
    { p: 'cleanser', badges: ['Every day', 'Morning', 'Evening'], how: 'With lukewarm water. No scrubs or peels.' },
    { p: 'serum', tag: 'Paused', how: 'Restart every other night once your skin has felt calm for a few days.' },
    { p: 'cream', badges: ['Every day', 'Morning', 'Evening'], how: 'Or any plain, fragrance-free cream while your skin calms down.' },
  ],
  redflag: [
    { p: 'cleanser', badges: ['Every day', 'Morning', 'Evening'], how: 'With lukewarm water. No scrubs or peels.' },
    { p: 'serum', tag: 'Stopped', how: 'Ask a pharmacist or a dermatologist before you use it again.' },
    { p: 'cream', badges: ['Every day', 'Morning', 'Evening'], how: 'Or any plain, fragrance-free moisturizer until your skin settles.' },
  ],
};

// The first chat (Nov 14): the full analysis, as skin.chat gives it after a photo, then what the two focus areas mean for her.
const FIRST = {
  type: 'Combination',
  perceivedAge: 27,
  ageNow: { better: 26, steady: 27, worse: 27 },  // perceived age at the check-in, by result
  eyeAge: 28,
  tone: 'Light',
  tonePos: 22,
  breakdown: [
    '<b>Redness, 58.</b> It sits on your cheeks and around your nose, the pattern of sensitive skin rather than breakouts. Cold air, hot water and harsh cleansers make it flare.',
    '<b>Hydration, 52.</b> Your skin holds too little water, so it can feel tight after washing and look dull by evening. A weak barrier also lets redness in, so the two are linked: calm and hydrate together.',
    '<b>Your strengths:</b> acne 83, lines 77 and pigmentation 74. Nothing to fix there; daily SPF keeps them that way.',
  ],
};

// From which week a change usually becomes visible. Once it shows, it keeps going, so each bar runs to the end of the plan.
const TIMELINE = [
  { name: 'Hydration', from: 1 },
  { name: 'Redness', from: 4 },
  { name: 'Pores & texture', from: 8 },
];

const NEXT = {
  better: { date: 'Sat, Jan 9', short: 'Jan 9', week: 'Week 8', why: 'Skin check 2 of your plan, while redness keeps improving' },
  steady: { date: 'Sat, Jan 9', short: 'Jan 9', week: 'Week 8', why: 'Skin check 2 of your plan, inside the 4–8 weeks redness needs' },
  worse:  { date: 'Sat, Dec 26', short: 'Dec 26', week: 'In 2 weeks', why: 'A short check that your skin is calming down' },
  mismatch: { date: 'Sat, Dec 26', short: 'Dec 26', week: 'In 2 weeks', why: 'To see if the photo agrees with how your skin feels' },
  redflag: { date: 'Tue, Dec 15', short: 'Dec 15', week: 'In 3 days', why: 'A short check on how your skin is doing' },
};
