/* Skin.Chat returning-user prototype. All answers and scores are scripted.
   Skin.Chat look from skin.chat, the same for every brand; the brand (Pascaud) changes only the accent colours (styles.css, .brand) and brings its logo and catalogue (data.js). */
(() => {
  // ---------- state
  const Q = new URLSearchParams(location.search);
  const S = {
    outcome: ['auto', 'better', 'steady', 'worse'].includes(Q.get('outcome')) ? Q.get('outcome') : 'auto',
    photoIssue: Q.get('photo') === 'issue',
    // The reminder channel chosen on Nov 14, and so where the return starts: email or WhatsApp.
    entry: ['mail', 'wa'].includes(Q.get('entry')) ? Q.get('entry') : 'wa',
    fast: Q.get('fast') === '1',
    answers: {}, out: null, lowMatch: false, attempt: 0,
  };
  let run = 0;
  // On a real phone the browser is already there: no lock screen and no drawn Safari bar.
  const PHONE = matchMedia('(max-width: 560px)').matches;
  class Cancel extends Error {}

  const screen = document.getElementById('screen');
  const $ = (s, r = screen) => r.querySelector(s);
  const P = BRAND.p;
  const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const LOGO = `<img class="logo" src="${BRAND.logo}" alt="${BRAND.name}">`;
  const ORB = '<span class="orb"></span>';

  // ---------- scores
  const label = (s) => (s >= 80 ? 'Great' : s >= 65 ? 'Good' : s >= 45 ? 'Average' : 'Poor');
  const band = () => (S.lowMatch ? 6 : 4);
  const result = () => OUTCOMES[S.out || 'steady'];
  function change(key) {
    const a = BASE[key], b = result()[key], d = b - a;
    return { a, b, d, kind: Math.abs(d) <= band() ? 'steady' : d > 0 ? 'better' : 'lower' };
  }
  // The change as a signed number. Any plus is green; a drop is grey within photo noise, amber beyond it.
  // Rings follow: green when the score went up.
  const upTone = (c, tone = '') => (c.d > 0 ? 'great' : tone);
  function resolveOutcome() {
    if (S.outcome !== 'auto') return S.outcome;
    const f = S.answers.feel;
    return f === 'sting' ? 'worse' : f === 'calmer' ? 'better' : 'steady';
  }
  // Which next check-in applies: a strong reaction and a "photo lower, skin fine" result get their own dates.
  // Today's photo: the one that matches the result (better / steady / lower, or flushed from the cold).
  const nowState = () => (S.mismatch ? 'cold' : { better: 'better', steady: 'steady', worse: 'lower' }[S.out] || 'steady');
  const nextKey = () => (S.redFlag ? 'redflag' : S.mismatch ? 'mismatch' : S.out);

  // ---------- status bar + toast
  let clock = '11:30';
  function setStatus(tone, lock = false) {
    const sb = document.getElementById('sb'); if (sb) { sb.dataset.tone = tone; sb.classList.toggle('on-lock', lock); const t = sb.querySelector('.sb-time'); if (t) t.textContent = clock; }
    const hm = document.getElementById('home'); if (hm) hm.dataset.tone = tone;
    // On a real phone the browser's bars take this colour.
    const tc = document.querySelector('meta[name="theme-color"]');
    if (tc) setTimeout(() => { tc.content = tone === 'light' ? '#8F7A69' : (screen.querySelector('.wa') ? '#F7F7F7' : '#ffffff'); }, 0);
  }
  // iOS 27 lock screen: date, glass clock, notification above the flashlight and camera buttons
  const lockHTML = (time, notif) => `<div class="view lock">
      <div class="lk-date">Saturday, December 12</div>
      <div class="lk-time">${time}</div>
      <div class="lk-bottom">${notif}</div>
      <div class="lk-ctrls"><span class="lk-btn">${ICON.flashlight}</span><span class="lk-btn">${ICON.lockCam}</span></div>
    </div>`;
  let toastT;
  function toast(text, ms = 2600) {
    let t = document.getElementById('toast');
    if (!t) { t = h('div', 'toast'); t.id = 'toast'; screen.parentElement.append(t); }
    t.innerHTML = text; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), ms);
  }

  const OUTCOME0 = S.outcome;
  function startRun() {
    run++;
    Object.assign(S, { answers: {}, out: null, lowMatch: false, attempt: 0, uploaded: false, stopped: false, scheduled: false,
      redFlag: false, mismatch: false, retook: false, outcome: OUTCOME0 });
    document.querySelectorAll('.entry').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.entry === S.entry)));
    if (PHONE) openEntry(); else renderLock();
  }

  // ---------- 1. lock screen
  function renderLock() {
    document.body.dataset.view = 'lock';
    clock = '11:30';
    const nf = {
      wa: [`<span class="nf-app wa-nf">${BRAND_MARK}<i>${ICON.waApp}</i></span>`, BRAND.name,
        `Anna, is your routine working? At week 4 changes are hard to see in the mirror. A new photo shows them.`],
      mail: ['<span class="nf-app"><img src="assets/icons/gmail.svg" alt=""></span>', BRAND.name,
        `<b>Anna, is your routine working?</b><br>At week 4 changes are hard to see in the mirror. A new photo shows them.`],
    }[S.entry];
    screen.innerHTML = lockHTML('11:30', `<button class="notif" id="notif">
        ${nf[0]}
        <span class="nf-body">
          <span class="nf-top"><b>${nf[1]}</b><span>now</span></span>
          <span class="nf-txt">${nf[2]}</span>
        </span>
      </button>`);
    setStatus('light', true);
    $('#notif').onclick = openEntry;
  }
  const openEntry = () => (S.entry === 'mail' ? renderMail : renderWA)();

  // ---------- 2. WhatsApp: the channel Anna chose in the first chat. Nov 14: the opt-in confirmation; today: the check-in.
  // A template message: header image, body, footer, a link button and two quick replies.
  const BRAND_MARK = `<img src="${BRAND.mark}" alt="">`;
  const WA_HERO = `<span class="em-hero brand">
      ${LOGO}<span class="eh-sub">Your skin check-in</span>
      <span class="eh-pair">
        <span class="eh-ph then">${facePhoto({ promo: true })}<i class="eh-tag">Nov 14</i></span>
        <span class="eh-ph now"><svg class="eh-frame" viewBox="0 0 100 120" aria-hidden="true"><path d="M4 26V14a10 10 0 0110-10h12M74 4h12a10 10 0 0110 10v12M96 94v12a10 10 0 01-10 10H74M26 116H14a10 10 0 01-10-10V94" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linecap="round"/></svg><span class="eh-cam">${ICON.camera}</span><i class="eh-tag">Today</i><span class="eh-min">1 minute</span></span>
        <span class="eh-mid">4 weeks<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
      </span>
    </span>`;
  // A bubble without buttons under it ends its group, so it gets the tail.
  const waIn = (body, time, extra = '', side = '') => `<div class="wa-row in${extra ? '' : ' tl'}">${side}<div class="wa-b">${body}<span class="wa-t">${time}</span></div>${extra}</div>`;
  const waOut = (text, time) => `<div class="wa-row out tl"><div class="wa-b">${text}<span class="wa-t">${time}<i class="wa-ticks">${ICON.waTicks}</i></span></div></div>`;

  function renderWA() {
    document.body.dataset.view = 'wa';
    screen.innerHTML = `<div class="view wa">
      <div class="wa-top">
        <button class="wa-back wa-glass" id="waBack" aria-label="Back">${ICON.waBack}</button>
        <span class="wa-chip wa-glass"><span class="wa-av">${BRAND_MARK}</span><span class="wa-who"><b>${BRAND.name}</b><span>Business account</span></span></span>
        <span class="wa-ic wa-glass">${ICON.video}${ICON.waPhone}</span>
      </div>
      <div class="wa-scroll" id="waScroll">
        <div class="wa-sys">${ICON.waShield}This business uses a secure service from Meta to manage this chat. Tap to learn more.</div>
        <div class="wa-day">Sat, Nov 14</div>
        ${waIn(`Hi Anna, you’re subscribed to skin check-ins from ${BRAND.name}: your 12-week plan, with a skin check every 4 weeks. We’ll message you here only when it’s time. Reply STOP any time.`, '16:42')}
        <div class="wa-day">Today</div>
        ${waIn(`<button class="wa-media" id="waHero" aria-label="See what changed">${WA_HERO}</button>
          <b>Anna, is your routine working?</b><br>
          At week 4, changes are hard to see in the mirror. A photo next to your Nov 14 one shows how your redness and hydration moved. Not working? We’ll change the plan, with nothing new to buy.
          <span class="wa-foot">${BRAND.name} · skin check-ins</span>`, '11:30',
          `<div class="wa-btns">
            <button id="waGo">${ICON.waLink}See what changed</button>
            <button data-qr="Remind me next week">${ICON.waReply}Remind me next week</button>
            <button data-qr="Stop check-ins">${ICON.waReply}Stop check-ins</button>
          </div>`, `<span class="wa-fwd" aria-hidden="true">${ICON.waFwd}</span>`)}
      </div>
      <div class="wa-bar"><i>${ICON.waPlus}</i><span class="wa-in">${ICON.waSticker}</span><i>${ICON.camera}</i><i class="wa-mic">${ICON.waMic}</i></div>
    </div>`;
    setStatus('dark');
    const sc = $('#waScroll');
    sc.scrollTo({ top: sc.scrollHeight, behavior: 'instant' });
    const say = (html) => { sc.insertAdjacentHTML('beforeend', html); sc.scrollTo({ top: sc.scrollHeight, behavior: 'smooth' }); };
    // The link opens the brand's site in Safari, with the chat already in check-in mode.
    $('#waGo').onclick = () => renderChat();
    $('#waHero').onclick = () => renderChat();
    $('#waBack').onclick = () => toast('WhatsApp chats list: not part of this prototype.');
    screen.querySelectorAll('[data-qr]').forEach((b) => { b.onclick = () => {
      const q = b.dataset.qr;
      say(waOut(q, '11:31'));
      setTimeout(() => say(waIn(q === 'Stop check-ins'
        ? `Done, check-ins are off. We won’t message you about them again. Your Skin Portrait stays on ${BRAND.site}, so you can compare any time.`
        : 'Sure, Anna. We’ll message you on Sat, Dec 19.', '11:31')), 700);
      if (q === 'Stop check-ins') { S.stopped = true; screen.querySelectorAll('[data-qr]').forEach((x) => { x.disabled = true; }); }
    }; });
  }

  // ---------- 2b. Gmail (iOS app): the same check-in as an email, for shoppers who chose email on Nov 14
  function renderMail() {
    document.body.dataset.view = 'mail';
    screen.innerHTML = `<div class="view gm">
      <div class="gm-top">
        <button class="gm-b" id="gmBack" aria-label="Back to Inbox">${ICON.gmBack}</button>
        <span class="gm-acts"><i>${ICON.gmArchive}</i><i>${ICON.gmTrash}</i><i>${ICON.gmUnread}</i><i>${ICON.gmMore}</i></span>
      </div>
      <div class="gm-scroll">
        <div class="gm-subj"><h1>Anna, is your routine working? <span class="gm-lbl">Inbox</span></h1><i>${ICON.gmStar}</i></div>
        <div class="gm-from">
          <span class="gm-av">${BRAND_MARK}</span>
          <span class="gm-who"><span><b>${BRAND.name}</b> 11:30</span><small>to me</small></span>
          <span class="gm-ic"><i>${ICON.gmSmile}</i><i>${ICON.gmReply}</i><i>${ICON.gmMore}</i></span>
        </div>
        <div class="email">
          <button class="gm-media" id="gmHero" aria-label="See what changed">${WA_HERO}</button>
          <p>Hi Anna,</p>
          <p>At week 4, slow changes are hard to see in the mirror. A new photo next to your Nov 14 one shows how your redness and hydration have moved.</p>
          <p>Skipped a few days? It still counts. Not working for you? We’ll change the plan, with nothing new to buy.</p>
          <button class="btn black block" id="gmGo">See what changed</button>
          <p class="em-links"><button data-ml="remind">Remind me next week</button> · <button data-ml="stop">Stop check-ins</button></p>
          <p class="em-foot">You get this because you started a 12-week skin plan on ${BRAND.site} on Nov 14, with a check every 4 weeks.</p>
        </div>
      </div>
      <div class="gm-bar"><button>${ICON.gmReply}Reply</button><button>${ICON.gmForward}Forward</button><button aria-label="React">${ICON.gmSmile}</button></div>
    </div>`;
    setStatus('dark');
    $('#gmGo').onclick = () => renderChat();
    $('#gmHero').onclick = () => renderChat();
    $('#gmBack').onclick = () => toast('Gmail inbox: not part of this prototype.');
    screen.querySelectorAll('.gm-bar button, .gm-acts i, .gm-ic i').forEach((b) => { b.onclick = () => toast('Tap “See what changed” to open the check-in.'); });
    screen.querySelectorAll('[data-ml]').forEach((b) => { b.onclick = () => {
      const stop = b.dataset.ml === 'stop';
      if (stop) S.stopped = true;
      screen.querySelectorAll('[data-ml]').forEach((x) => { x.disabled = true; });
      toast(stop ? 'Done, check-ins are off. We won’t email you about them again.' : 'Sure, Anna. We’ll email you on Sat, Dec 19.', 3200);
    }; });
  }


  // ---------- 3. the brand's website: Skin.Chat sits on it as a chat widget, like a support chat
  // A screenshot of pascaud.com/en (mobile) stands in for the page; Safari's bar and the launcher are drawn on top.
  const siteHTML = (extra = '') => `<div class="view bsite" id="bsite">
      <img class="bs-shot" src="assets/brand/pascaud-site.jpg" alt="${BRAND.site} home page">
      ${extra}
      <button class="launcher" id="launcher"><span class="orb"></span>Skin assistant</button>
      <div class="bs-bar"><span class="bs-url">${ICON.lockSmall}${BRAND.site}</span></div>
    </div>`;

  // ---------- the first visit (Nov 14), kept in the chat history: above "Today" the shopper sees where they left off
  // ---------- the analysis blocks, as on skin.chat after a photo: skin type, ages and skin tone; the areas that look
  // great and the ones that need care; a card per score. The first chat shows them for Nov 14, the analysis page for any check.
  function profileHTML(age) {
    const F = FIRST;
    return `<div class="fa">
        <div class="fa-r"><span>Skin type</span><b>${F.type}</b></div>
        <div class="fa-r"><span>Perceived age</span><b>${age}</b></div>
        <div class="fa-r"><span>Eye age</span><b>${F.eyeAge}</b></div>
        <div class="fa-r fa-tone"><b>${F.tone}</b><span class="fa-bar"><i style="left:${F.tonePos}%"></i></span><span>Skin tone</span></div>
      </div>`;
  }
  const areasHTML = (good, care) => {
    const chips = (list, cls) => `<div class="fa-chips">${list.map((m) => `<span class="fa-c ${cls}">${m.name}</span>`).join('')}</div>`;
    return `<div class="fa-areas">${good.length ? `<p>These areas are looking great — keep up the good work!</p>${chips(good, 'good')}` : ''}${care.length ? `<p>These areas could benefit from extra care:</p>${chips(care, 'care')}` : ''}</div>`;
  };
  // Nov 14: the two focus areas need care, the rest look great; cards go focus areas first, then from the lowest score.
  const firstSplit = () => {
    const care = METRICS.filter((m) => m.focus), good = METRICS.filter((m) => !m.focus);
    return { care, good, goodByScore: [...good].sort((a, b) => BASE[a.key] - BASE[b.key]) };
  };
  const firstCard = (m) => {
    const v = BASE[m.key], tone = TONE[label(v)];
    return `<div class="mc" data-ana="nov14" data-metric="${m.key}">
        <div class="mc-ph">${facePhoto({ zones: { [m.key]: maskLevel(v) } })}<i class="eh-tag">Nov 14</i></div>
        <div class="mc-meta"><div class="mc-t"><b>${m.name}</b><div class="mc-tags"><span class="mc-st ${tone}">${label(v)}</span></div></div>${ring(v, { tone })}</div>
      </div>`;
  };

  function historyHTML() {
    const AI = (t) => `<div class="msg ai"><span class="orb"></span><div class="ai-text">${t}</div></div>`;
    const ME = (t) => `<div class="msg user"><div class="bubble">${t}</div></div>`;
    const step = (n, kind, tag, ok) => `<div class="mr"><span class="mr-art">${productImg(P[kind])}</span><span class="mr-n">Step ${n}: ${P[kind].name}</span><span class="tag${ok ? ' ok' : ''}">${ok ? ICON.check : ''}${tag}</span></div>`;
    const end = AI('Start the serum tonight. Your plan is 12 weeks, with a skin check every 4 weeks: skin renews about every 4 weeks, so that’s when changes start to show. Hydration usually moves first; redness needs 4–8 weeks.')
      + `<div class="msg block"><div class="card pl-card"><div class="pl-card-h"><b>Your skin checks</b></div>${planPills('nov14')}</div></div>`
      + AI('Want a reminder when it’s time to compare? If something isn’t working by then, we’ll change the plan. I can email you or message you on WhatsApp.')
      + {
        wa: ME('On WhatsApp') + AI('Great. I’ll message you on WhatsApp before each check-in.'),
        mail: ME('By email') + AI('Great. I’ll email you before each check-in.'),
      }[S.entry];
    const BLOCK = (html) => `<div class="msg block">${html}</div>`;
    const F = firstSplit();
    return `<div class="day-sep">Sat, Nov 14</div>
      <div class="msg user"><div class="bubble selfie">${facePhoto({ map: false })}</div></div>
      ${AI('Here’s your skin analysis.')}
      ${BLOCK(profileHTML(FIRST.perceivedAge))}
      ${AI('<b>Your skin has its highs — and some needs</b>')}
      ${BLOCK(areasHTML(F.good, F.care))}
      ${BLOCK(`<div class="card pg-more"><div class="pg-car">${[...F.care, ...F.goodByScore].map(firstCard).join('')}</div></div>`)}
      ${FIRST.breakdown.map((t) => AI(t)).join('')}
      ${ME('Build my skincare routine')}
      ${AI('Based on your analysis, here’s a simple routine of three steps.')}
      <div class="msg block"><div class="card"><div class="mr-list">${step(1, 'cleanser', 'In cart', true)}${step(2, 'serum', 'In cart', true)}${step(3, 'cream', 'Later', false)}</div></div></div>
      ${end}
      <div class="day-sep">Today</div>`;
  }

  // ---------- 4. Skin.Chat widget, opened full screen over the brand's site (mobile)
  function renderChat() {
    document.body.dataset.view = 'chat';
    screen.innerHTML = siteHTML() + `<div class="view chatpage wg" id="site">
      <div class="ch-top wg-top">
        <button class="wg-btn" id="wgBack" aria-label="Back to the store">${ICON.gmBack}</button>
        <img class="wg-logo" src="${BRAND.logo}" alt="${BRAND.name}">
        <span class="wg-r">
          <button class="wg-btn wg-plan" id="wgPlan" aria-label="Your plan: week 4 of 12">${ICON.cal}</button>
          <button class="wg-btn wg-ava" id="wgAva" aria-label="Skin Portrait">${facePhoto()}</button>
        </span>
      </div>
      <div class="msgs" id="msgs"></div>
      <form class="composer" id="composer"><input id="composerIn" placeholder="Ask anything" aria-label="Message" autocomplete="off"><button aria-label="Send">${ICON.up}</button></form>
    </div>`;
    setStatus('dark');
    const msgs = $('#msgs');
    msgs.innerHTML = historyHTML() + '<div class="tail" aria-hidden="true"></div>';
    markTurns(msgs);
    fitTail(msgs);
    msgs.scrollTo({ top: msgs.scrollHeight, behavior: 'instant' });
    const c = makeChat();
    // Back = minimise to the launcher over the store; the conversation keeps its place.
    $('#wgBack').onclick = () => { $('#site').classList.add('min'); };
    $('#wgPlan').onclick = () => openPlan();
    // Skin Portrait, as on skin.chat: her latest photo; it opens the full analysis.
    $('#wgAva').onclick = () => openAnalysis();
    $('#launcher').onclick = () => { $('#site').classList.remove('min'); };
    $('#composer').onsubmit = (e) => {
      e.preventDefault();
      const inp = $('#composerIn'); const v = inp.value.trim(); if (!v) return;
      inp.value = ''; c.user(escapeHtml(v));
      c.ai('This prototype has scripted answers only, so please tap one of the options above.').catch(swallow);
    };
    $('#msgs').addEventListener('click', (e) => {
      const cart = e.target.closest('[data-cart]');
      if (cart && !cart.disabled) { cart.disabled = true; cart.innerHTML = `${ICON.check}Added`; toast('Added to cart'); }
      // Close-up: the before/after photo zooms on the cheeks, so the change is easy to see on a phone.
      const zoom = e.target.closest('[data-zoom]');
      if (zoom) { const on = zoom.closest('.pg-pair').classList.toggle('zoom'); zoom.textContent = on ? 'Whole face' : 'Close-up'; }
      if (e.target.closest('[data-open-plan]')) openPlan();
      // Every result card opens the full analysis (buttons and the before/after handle keep their own action).
      const ana = e.target.closest('[data-ana]');
      if (ana && !e.target.closest('button, .ba-h') && Date.now() - baLast > 400) openAnalysis(ana.dataset.metric || null);
    });
    flowCheckin(c).catch(swallow);
  }

  // The chat opens on Today: a spacer under the last message keeps the Today divider at the top while today's
  // messages are shorter than the screen. The Nov 14 chat is above, for when she scrolls up.
  function fitTail(list) {
    const tail = list.querySelector('.tail'), sep = [...list.querySelectorAll('.day-sep')].pop();
    if (!tail || !sep) return;
    const top = (el) => el.getBoundingClientRect().top - list.getBoundingClientRect().top + list.scrollTop;
    const cs = getComputedStyle(list);
    const hgt = top(sep) - parseFloat(cs.paddingTop) + list.clientHeight - top(tail) - parseFloat(cs.paddingBottom);
    tail.style.height = `${Math.max(0, Math.round(hgt))}px`;
  }

  // One orb per AI turn: a reply that follows another AI message (cards in between) keeps the indent, not the orb.
  function markTurns(list) {
    let turn = false;
    for (const n of list.children) {
      if (n.matches('.msg.user, .day-sep')) turn = false;
      else if (n.matches('.msg.ai')) { n.classList.toggle('cont', turn); turn = true; }
    }
  }

  function swallow(e) { if (!(e instanceof Cancel)) console.error(e); }
  function escapeHtml(s) { return s.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch])); }

  function makeChat() {
    const id = run;
    const list = $('#msgs');
    const w = (ms) => new Promise((r) => setTimeout(r, S.fast ? 5 : ms)).then(() => { if (id !== run) throw new Cancel(); });
    // pin: the result stays on screen while the cards below it arrive; her next answer releases it.
    let pin = null;
    const scroll = () => requestAnimationFrame(() => {
      let top = list.scrollHeight;
      if (pin && pin.isConnected) top = Math.min(top, pin.getBoundingClientRect().top - list.getBoundingClientRect().top + list.scrollTop - parseFloat(getComputedStyle(list).paddingTop));
      list.scrollTo({ top, behavior: 'smooth' });
    });
    const add = (n) => { const tail = list.querySelector('.tail'); list.insertBefore(n, tail); markTurns(list); fitTail(list); scroll(); return n; };
    const text = (html) => html.replace(/<[^>]+>/g, '');
    async function typing(ms) {
      const t = add(h('div', 'msg ai typing', `${ORB}<span class="dots"><i></i><i></i><i></i></span>`));
      await w(ms); t.remove();
    }
    async function ai(html, ms) {
      await typing(ms != null ? ms : Math.min(1300, 420 + text(html).length * 6));
      return add(h('div', 'msg ai', `${ORB}<div class="ai-text">${html}</div>`));
    }
    function user(html, cls = '') { pin = null; return add(h('div', 'msg user ' + cls, `<div class="bubble">${html}</div>`)); }
    const hold = (el) => { pin = el; scroll(); };
    async function block(html, gap = 260) { await w(gap); return add(h('div', 'msg block', html)); }
    function choose(opts, row = false) {
      return new Promise((res) => {
        const box = add(h('div', 'msg choices' + (row ? ' row' : '')));
        opts.forEach((o) => {
          const b = h('button', (o.primary ? 'btn black sm' : 'chip') + (o.cls ? ' ' + o.cls : ''), o.label);
          b.onclick = () => { if (id !== run) return; box.remove(); res(o); };
          box.append(b);
        });
      });
    }
    async function ask(q, opts) { await ai(q); const o = await choose(opts); user(o.label); await w(280); return o.value; }
    const click = (el) => new Promise((r) => el.addEventListener('click', r, { once: true }));
    // While the photo is read: the orb breathes and "Figuring out..." shimmers, as on skin.chat.
    async function think(ms) {
      const t = add(h('div', 'msg ai thinking', `${ORB}<span class="shimmer">Figuring out...</span>`));
      await w(ms); t.remove();
    }
    return { w, ai, user, block, choose, ask, click, list, think, hold };
  }

  // ---------- the 12-week plan: a check-in every 4 weeks, nothing else
  function planPills(asOf = 'today') {
    const nowWeek = asOf === 'nov14' ? 0 : 4;
    const doneToday = asOf === 'nov14' || S.scheduled || S.redFlag;
    return `<div class="pl-pills" translate="no">${PLAN.checks.map((c) => {
      const now = c.week === nowWeek, done = c.week < nowWeek || (now && doneToday);
      return `<span class="pl-pill${now ? ' now' : ''}"><em>${c.mon}</em><b>${done && !now ? ICON.check : c.day}</b></span>`;
    }).join('')}</div>`;
  }
  // The plan as it stands now: the Nov 14 plan, changed by today's check-in once the chat has said so.
  const planChange = () => PLAN_CHANGE[S.planKey] || null;
  const planChecks = () => (planChange() ? [...PLAN.checks.slice(0, 2), ...planChange().checks] : PLAN.checks);
  // Today’s result, as a tag on Skin check 1
  function todayTag() {
    if (S.redFlag) return ['lower', 'Reaction'];
    if (!S.out || !S.attempt) return null;
    if (S.mismatch) return ['new', 'To recheck'];
    return { better: ['better', 'Better'], steady: ['steady', 'Steady'], worse: ['lower', 'Worse'] }[S.out];
  }
  function planHTML() {
    const ch = planChange(), checks = planChecks();
    const doneToday = S.scheduled || S.redFlag || !!ch;
    const nextAt = doneToday ? 2 : -1;
    const rows = checks.map((c, i) => {
      const now = i === 1, done = i === 0 || (now && doneToday), last = i === checks.length - 1;
      const tag = now ? todayTag() : c.paused ? ['paused', 'Paused'] : c.added ? ['new', 'New'] : last ? ['final', 'Final'] : null;
      const sub = [c.date && !c.paused ? c.date : '', now ? 'Today' : '', i === nextAt && !c.paused ? 'Next' : '', c.sub || ''].filter(Boolean).join(' · ');
      // The photo of each check-in done so far: Nov 14, and today's once it's taken.
      const ph = i === 0 ? facePhoto({ map: false })
        : now && S.attempt > 0 && S.out ? facePhoto({ map: false, warm: S.lowMatch, state: nowState() }) : '';
      // The last check-in is the payoff (the before and after), so it gets a Final tag.
      const right = ph ? `<button class="pl-ph sp-ph" data-ana="${i === 0 ? 'nov14' : 'today'}" aria-label="Open the ${i === 0 ? 'Nov 14' : 'today’s'} analysis">${ph}</button>`
        : done || now ? '' : `<i class="pl-ic">${c.paused ? ICON.pause : ICON.lock}</i>`;
      return `<div class="pl-row${done ? ' done' : ''}${now ? ' now' : ''}${last ? ' final' : ''}${c.added ? ' added' : ''}${c.paused ? ' paused' : ''}"><i class="pl-c">${done ? ICON.check : ''}</i><span class="pl-t"><b>${c.title}${tag ? `<em class="pl-tag ${tag[0]}">${tag[1]}</em>` : ''}</b><small>${sub}</small></span>${right}</div>`;
    }).join('');
    return `<div class="pl-top">
        <button class="wg-btn" id="plBack" aria-label="Back to the chat">${ICON.gmBack}</button><b>Your plan</b><span></span>
      </div>
      <div class="pl-scroll">
        <div class="pl-hero"><h2>${ch ? ch.head : 'Week 4 of 12'}</h2><p>${ch ? ch.note : PLAN.note}</p></div>
        ${rows}
        ${protocolHTML()}
      </div>`;
  }
  // Under the skin checks: the routine as a protocol, and the same as a PDF to keep.
  function protocolHTML() {
    const k = PROTOCOL[S.planKey] ? S.planKey : 'base';
    const rows = PROTOCOL[k].map((r) => `<div class="pp-row"><span class="pp-art">${productImg(P[r.p])}</span><span class="pp-t">
        <b>${P[r.p].name}${r.tag ? `<em class="pl-tag ${r.tag === 'Stopped' ? 'lower' : 'paused'}">${r.tag}</em>` : ''}</b>
        <small>${r.how}</small>${r.badges ? `<span class="pp-b">${r.badges.map((b) => `<em>${b}</em>`).join('')}</span>` : ''}</span></div>`).join('');
    return `<h3 class="pl-h">Your protocol</h3>
      <div class="pl-proto">${rows}</div>
      <a class="btn black block pl-pdf" href="assets/protocol/protocol-${k}.pdf" download="${BRAND.name} protocol.pdf">${ICON.download}Download PDF</a>`;
  }
  // When today's check-in changes the plan: one message, the new dates as a week strip (tap → the plan),
  // and a dot on the plan button until the shopper opens it.
  const PLAN_MSG = {
    worse: () => `While the ${P.serum.name} is paused, I’ve added 2 weeks to your plan: a calm-skin check on Dec 26, then a check-in every 4 weeks until Feb 20.`,
    mismatch: () => 'I’ve added a photo check on Dec 26 to your plan. The other dates stay the same.',
    redflag: () => `I’ve paused your plan until your skin settles. I’ll check on you in 3 days, on ${NEXT.redflag.date}: just a few questions, no photo.`,
  };
  async function planUpdate(c, k) {
    S.planKey = k;
    const btn = $('#wgPlan');
    if (btn) { btn.classList.add('upd'); btn.setAttribute('aria-label', `Your plan has changed: ${PLAN_CHANGE[k].head.toLowerCase()}`); }
    await c.ai(PLAN_MSG[k]());
    // Every date of the changed plan: Nov 14 and today done, then the new next date and the rest.
    const pills = [PLAN.checks[0], PLAN.checks[1], ...PLAN_CHANGE[k].checks].map((p, i) => {
      const cls = i < 2 ? '' : i === 2 ? ' now' : p.paused ? ' off' : '';
      return `<span class="pl-pill${cls}"><em>${p.mon}</em><b>${i < 2 ? ICON.check : p.paused ? ICON.pause : p.day}</b></span>`;
    }).join('');
    await c.block(`<button class="card pl-card pl-upd" data-open-plan><span class="pl-card-h"><b>${PLAN_CHANGE[k].card}</b><span>See plan${ICON.chevRight}</span></span><span class="pl-pills" translate="no">${pills}</span></button>`);
  }
  function openPlan() {
    const site = $('#site'); if (!site || $('#plan')) return;
    const p = h('div', 'plan', planHTML()); p.id = 'plan';
    $('#wgPlan')?.classList.remove('upd');
    site.append(p);
    requestAnimationFrame(() => p.classList.add('in'));
    $('#plBack').onclick = () => { p.classList.remove('in'); setTimeout(() => p.remove(), 300); };
    p.addEventListener('click', (e) => { const b = e.target.closest('[data-ana]'); if (b) openAnalysis(null, b.dataset.ana); });
  }

  // ---------- chat cards
  function memoryCard() {
    const row = (kind, status, ok) => `<div class="mr"><span class="mr-art">${productImg(P[kind])}</span><span class="mr-n">${P[kind].name}</span><span class="tag${ok ? ' ok' : ''}">${ok ? ICON.check : ''}${status}</span></div>`;
    return `<div class="card mem">
      <div class="card-h"><b>What I remember</b></div>
      <div class="mem-rows">
        <div><span>Skin type</span><b>Combination</b></div>
        <div><span>Skin note</span><b>Sensitive</b></div>
        <div><span>Focus areas</span><b>Redness, Hydration</b></div>
        <div><span>Last analysis</span><b>Nov 14</b></div>
      </div>
      <div class="mr-list">${row('cleanser', 'Bought Nov 14', true)}${row('serum', 'Bought Nov 14', true)}${row('cream', 'Not bought here', false)}</div>
    </div>`;
  }

  // Product card as on skin.chat: square photo on a 6% grey wash, brand, 2-line title, price button.
  function productCard(kind, { cta = 'Add to Cart' } = {}) {
    const p = P[kind];
    return `<div class="pcard">
      <div class="pc-img">${productImg(p)}</div>
      <div class="pc-txt"><h6>${p.brand}</h6><div class="pc-t">${p.title}</div></div>
      <button class="pc-btn" data-cart>${p.price} · ${cta}</button>
    </div>`;
  }

  // ---------- progress, all in the chat, in two widgets. First: the before/after photo and only the scores that need her
  // attention, each with a verdict badge. Right under it, the other scores as skin.chat's carousel of cards.
  // The timeline (when each change usually appears) comes when the shopper asks for it.
  // One clean photo with the before/after slider, no zones: Nov 14 left of the handle, today right of it.
  // The zones come after it, one metric per card.
  const facesHTML = () => beforeAfter(facePhoto(), facePhoto({ warm: S.lowMatch, state: nowState() }), 'free');
  // Needs her attention: the 2 focus areas, plus any other score that dropped by more than photos usually differ.
  const attention = () => METRICS.filter((m) => m.focus || change(m.key).kind === 'lower');
  // The rest, for the carousel, from the lowest score.
  const others = () => METRICS.filter((m) => !attention().includes(m)).sort((x, y) => result()[x.key] - result()[y.key]);
  // Each focus area gets a verdict and its likely cause: what in her routine, or the weather, moved it.
  // Better, Steady or Worse, the same words as the result in the plan. A photo that disagrees with how the skin feels is To recheck.
  function verdict(key) {
    if (!METRICS.find((m) => m.key === key).focus) return ['lower', 'Worse', 'Lower than on Nov 14, more than photos usually differ.'];
    const { use, moist } = S.answers;
    const red = key === 'redness';
    if (S.mismatch) return ['new', 'To recheck', red ? 'Your skin feels fine, so the photo may be off.' : 'One photo isn’t enough to tell.'];
    if (S.out === 'better') {
      return ['better', 'Better', red
        ? { daily: `Likely the ${P.serum.name}, which you used almost every day.`,
          few: `Likely the ${P.serum.name}, even a few times a week.`,
          stopped: 'Calmer even without the serum: likely your gentle routine.' }[use]
        : moist === 'none' ? `Likely gentle cleansing with the ${P.cleanser.name}. A cream would help you keep this in winter.`
        : `Likely gentle cleansing with the ${P.cleanser.name}, and ${moist === 'bought' ? `the ${P.cream.name}` : 'your cream'}.`];
    }
    if (S.out === 'steady') {
      return ['steady', 'Steady', red
        ? (use === 'stopped' ? 'The serum needs regular use to calm redness.' : 'Redness needs 4–8 weeks to change, and this is week 4.')
        : moist === 'none' ? 'It held through cold weeks. A cream would help it rise.' : 'It held through cold, dry weeks.'];
    }
    return ['lower', 'Worse', red
      ? (use === 'stopped' ? 'Likely cold, dry air, since you’ve stopped the serum.' : 'Likely cold, dry air on sensitive skin, with a new serum.')
      : moist === 'none' ? 'Cold air dries skin, and there’s no moisturizer yet.' : 'Cold, dry air pulls water out of irritated skin.'];
  }
  const TONE = { Great: 'great', Good: 'good', Average: 'average', Poor: 'poor' };
  // Before/after, as in photo editors: Nov 14 on the left, today on the right, a handle to wipe between them.
  // On a card only the handle drags (a swipe elsewhere moves the carousel); with 'free', anywhere on the photo.
  const beforeAfter = (before, after, cls = '') => `<div class="ba ${cls}" style="--pos:50%">
      <div class="ba-l ba-after">${after}</div><div class="ba-l ba-before">${before}</div>
      <i class="eh-tag ba-t">Nov 14</i><i class="eh-tag ba-t now">Today</i>
      <span class="ba-h" role="slider" tabindex="0" aria-label="Compare Nov 14 with today" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50"><i>${ICON.baHandle}</i></span>
    </div>`;
  // One card per metric, as on skin.chat: today's photo with that metric's zone, the rating or verdict, what the score was on Nov 14, and the score ring.
  function scoreCard(m) {
    const c = change(m.key);
    const tone = TONE[label(c.b)];
    const [cls, word, why] = m.focus ? verdict(m.key) : [tone, label(c.b), ''];
    return `<div class="mc" data-ana="today" data-metric="${m.key}">
      <div class="mc-ph">${facePhoto({ zones: { [m.key]: maskLevel(c.b) }, warm: S.lowMatch, state: nowState() })}</div>
      <div class="mc-meta">
        <div class="mc-t"><b>${m.name}</b><div class="mc-tags"><span class="mc-st ${m.focus ? 'verdict' : cls}">${word}</span><span class="mc-st steady">Was ${c.a}</span></div></div>
        ${ring(c.b, { tone: upTone(c, tone) })}
      </div>
      ${why ? `<p class="mc-why">${why}</p>` : ''}
    </div>`;
  }
  // First widget: the before/after photo, then each score that needs attention, as on Haut.AI results: name, verdict badge and likely cause on the left, the score ring on the right.
  function progressCard() {
    const rows = attention().map((m) => {
      const c = change(m.key);
      const [, word, why] = verdict(m.key);
      return `<div class="pg-r"><div class="pg-t"><b class="pg-n">${m.name}</b><span class="mc-st verdict">${word}</span><p class="pg-why">${why}</p></div>${ring(c.b, { tone: upTone(c, TONE[label(c.b)]) })}</div>`;
    }).join('');
    return `<div class="card prog" data-ana="today">
      <div class="pg-pair">${facesHTML()}<button class="pg-zoom" data-zoom>Close-up</button></div>
      ${S.lowMatch ? `<div class="match low">${ICON.warn}Lower photo match · light was warmer</div>` : ''}
      <div class="pg-list">${rows}</div>
    </div>`;
  }
  // Second widget: the other scores as a carousel.
  const moreCard = () => `<div class="card pg-more"><div class="pg-car">${others().map(scoreCard).join('')}</div></div>`;
  const TL_WEEKS = 12;
  // Grey track: the skin is changing but it doesn't show yet; the tinted bar: the change becomes visible. A two-dot key under the axis says so.
  // When the next check is close to today (a worse result, a reaction), the two date labels sit on either side of their lines instead of centred, so they never collide on a narrow phone.
  // withNext: mark the next skin check and explain it. Off before today's check-in, and while a reaction pauses the plan.
  function timelineCard(withNext = true) {
    const k = withNext ? nextKey() : null;
    const n = k && NEXT[k], nextWeek = k && { better: 8, steady: 8, worse: 6, mismatch: 6 }[k];
    const pct = (w) => `${(w / TL_WEEKS * 100).toFixed(1)}%`;
    return `<div class="card tl">
      <div class="pg-h first">When to expect change</div>
      <div class="tl-rows${nextWeek && nextWeek - 4 <= 2 ? ' close' : ''}">
        ${TIMELINE.map((t) => `<div class="tl-row"><div class="tl-l"><b>${t.name}</b><span>from week ${t.from}</span></div><div class="tl-track"><i style="left:${pct(t.from)};width:${pct(TL_WEEKS - t.from)}"></i></div></div>`).join('')}
        <span class="tl-mark now" style="left:${pct(4)}"><em>Today</em></span>
        ${n && nextWeek ? `<span class="tl-mark next" style="left:${pct(nextWeek)}"><em>${n.short}</em></span>` : ''}
      </div>
      <div class="tl-axis">${[0, 4, 8, 12].map((w) => `<span style="left:${pct(w)}">${w === 12 ? '12 weeks' : w}</span>`).join('')}</div>
      <div class="tl-key"><span><i class="hidden"></i>Not visible yet</span><span><i class="seen"></i>Visible change</span></div>
    </div>`;
  }

  // Before/after drag. Pointer capture keeps the drag on the slider; a drag that moved suppresses the tap that follows.
  let baLast = 0, baDrag = null;
  const baSet = (ba, x) => {
    const r = ba.getBoundingClientRect();
    const v = Math.max(0, Math.min(100, ((x - r.left) / r.width) * 100));
    ba.style.setProperty('--pos', `${v.toFixed(1)}%`);
    ba.querySelector('.ba-h')?.setAttribute('aria-valuenow', String(Math.round(v)));
  };
  document.addEventListener('pointerdown', (e) => {
    const hnd = e.target.closest('.ba-h'), ba = e.target.closest('.ba');
    if (!ba || (!hnd && !ba.classList.contains('free'))) return;
    baDrag = { ba, x: e.clientX, y: e.clientY, on: !!hnd, moved: false };
    if (hnd) { e.preventDefault(); ba.setPointerCapture?.(e.pointerId); }
  });
  document.addEventListener('pointermove', (e) => {
    const d = baDrag; if (!d) return;
    // Anywhere on a free photo: start once the finger moves sideways, so a vertical swipe still scrolls the page.
    if (!d.on) {
      if (Math.abs(e.clientX - d.x) < 6) return;
      if (Math.abs(e.clientY - d.y) > Math.abs(e.clientX - d.x)) { baDrag = null; return; }
      d.on = true; d.ba.setPointerCapture?.(e.pointerId);
    }
    d.moved = true; baSet(d.ba, e.clientX);
  });
  const baEnd = () => { if (baDrag?.moved) baLast = Date.now(); baDrag = null; };
  document.addEventListener('pointerup', baEnd);
  document.addEventListener('pointercancel', baEnd);
  document.addEventListener('keydown', (e) => {
    const hnd = e.target.closest?.('.ba-h'); if (!hnd || !/Arrow(Left|Right)/.test(e.key)) return;
    const ba = hnd.closest('.ba'), r = ba.getBoundingClientRect(), now = parseFloat(ba.style.getPropertyValue('--pos')) || 50;
    baSet(ba, r.left + (r.width * (now + (e.key === 'ArrowLeft' ? -5 : 5))) / 100);
    e.preventDefault();
  });

  // ---------- the full analysis, as on skin.chat: from the result widget, a score card, Skin Portrait or a photo on the plan.
  // The photo first (Nov 14 against today, a before/after slider). Under it every skin check by date in a segmented picker:
  // the next ones are greyed out, and each check's photo and scores stay here. Then, for the chosen check:
  // skin type and ages, the areas that look great and need care, a card per score with its photo,
  // the chosen score's details (as skin.chat's metric page), and when to expect change.
  const hasToday = () => S.attempt > 0 && !!S.out;
  function openAnalysis(metric = null, at = null) {
    const site = $('#site'); if (!site || $('#ana')) return;
    const today = hasToday();
    let when = today && at !== 'nov14' ? 'today' : 'nov14';
    let sel = metric;
    const now = () => when === 'today';
    // One photo layer: Nov 14 or today, with the chosen score's zone, or both focus areas when none is chosen.
    // The main photo is the skin as it is, no zone colours: the cards below show each score's zones.
    const layer = (isNow) => facePhoto(isNow ? { map: false, warm: S.lowMatch, state: nowState() } : { map: false });
    const photo = () => (today ? beforeAfter(layer(false), layer(true), 'free') : `${layer(false)}<i class="eh-tag">Nov 14</i>`);
    // Every skin check of the plan as a classic segmented picker. Done ones open their analysis; the rest are greyed out until their date.
    const dates = () => `<div class="an-dates" role="group" aria-label="Skin check date" translate="no">${planChecks().map((c, i) => {
      const k = i === 0 ? 'nov14' : i === 1 && today ? 'today' : '';
      return k ? `<button class="an-seg${k === when ? ' now' : ''}" data-when="${k}" aria-pressed="${k === when}">${c.mon} ${c.day}</button>`
        : `<span class="an-seg off" aria-disabled="true">${c.mon} ${c.day}</span>`;
    }).join('')}</div>`;
    const split = () => (now() ? { care: attention(), cards: [...attention(), ...others()] } : (() => { const f = firstSplit(); return { care: f.care, cards: [...f.care, ...f.goodByScore] }; })());
    const detail = () => {
      const m = sel && METRICS.find((x) => x.key === sel); if (!m) return '';
      const i = METRIC_INFO[m.key];
      const why = now() && attention().includes(m) ? verdict(m.key)[2] : '';
      const sec = (t, p) => (p ? `<div class="an-sec"><h5>${t}</h5><p>${p}</p></div>` : '');
      return `<div class="an-d">
        ${why ? `<div class="an-ai"><h5>${ICON.stars}AI summary</h5><p>${why}</p></div>` : ''}
        <div class="an-what"><h4>What is ${m.name.toLowerCase()}?</h4><p>${i.what}</p>
          <div class="an-extra">${sec('Why it can change', i.change)}${sec('When to pay attention', i.attention)}</div>
          <button class="an-more" data-more>Show more</button></div>
        ${i.factors ? `<div class="an-fac"><h4>${i.factorsTitle}</h4><div class="an-fs">${i.factors.map((f) => `<span>${f}</span>`).join('')}</div></div>` : ''}
      </div>`;
    };
    const body = () => {
      const { care, cards } = split();
      const age = now() ? (FIRST.ageNow[S.out] || FIRST.perceivedAge) : FIRST.perceivedAge;
      return `<div class="an-ph" id="anPh">${photo()}</div>
        ${S.lowMatch && today ? `<div class="match low">${ICON.warn}Lower photo match · light was warmer</div>` : ''}
        <div class="an-sum">${profileHTML(age)}
          <h3 class="an-h">Your skin has its highs — and some needs</h3>
          ${areasHTML(METRICS.filter((m) => !care.includes(m)), care)}</div>
        ${dates()}
        <div class="card pg-more an-cards"><div class="pg-car">${cards.map((m) => (now() ? scoreCard(m) : firstCard(m))).join('')}</div></div>
        <div class="an-det" id="anDet">${detail()}</div>
        ${timelineCard(today && !S.redFlag)}`;
    };
    const p = h('div', 'plan ana');
    p.id = 'ana';
    p.innerHTML = `<div class="pl-top"><button class="wg-btn" id="anBack" aria-label="Back">${ICON.gmBack}</button><b>Your skin analysis</b><span></span></div>
      <div class="pl-scroll" id="anBody"></div>`;
    const sc = p.querySelector('#anBody');
    // The chosen card is outlined; the photo shows its zone; its details sit under the cards.
    const mark = () => p.querySelectorAll('.an-cards .mc').forEach((c) => c.classList.toggle('sel', c.dataset.metric === sel));
    const render = () => { sc.innerHTML = body(); mark(); };
    const repaint = () => {
      const ph = p.querySelector('#anPh');
      if (!today) ph.innerHTML = photo();
      p.querySelector('#anDet').innerHTML = detail(); mark();
    };
    const showCard = (smooth) => {
      const card = sel && p.querySelector(`.an-cards .mc[data-metric="${sel}"]`); if (!card) return;
      const car = card.closest('.pg-car');
      car.scrollTo({ left: card.offsetLeft - car.offsetLeft, behavior: smooth ? 'smooth' : 'instant' });
    };
    p.addEventListener('click', (e) => {
      const more = e.target.closest('[data-more]');
      if (more) { const w = more.closest('.an-what'); const on = w.classList.toggle('full'); more.textContent = on ? 'Show less' : 'Show more'; return; }
      const d = e.target.closest('.an-dates [data-when]');
      if (d) { if (d.dataset.when !== when) { const y = sc.scrollTop; when = d.dataset.when; render(); sc.scrollTop = y; showCard(false); } return; }
      // Tap a card: its details open under the cards; tap it again to close them.
      const card = e.target.closest('.an-cards .mc');
      if (card && !e.target.closest('.ba-h') && Date.now() - baLast > 400) {
        sel = sel === card.dataset.metric ? null : card.dataset.metric;
        repaint();
        if (sel) p.querySelector('#anDet').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
    render();
    site.append(p);
    // Opened from a score card: start at the cards, with that score chosen.
    if (sel) { showCard(false); const cs = p.querySelector('.an-cards'); sc.scrollTop = cs.getBoundingClientRect().top - sc.getBoundingClientRect().top - 12; }
    requestAnimationFrame(() => p.classList.add('in'));
    $('#anBack').onclick = () => { p.classList.remove('in'); setTimeout(() => p.remove(), 300); };
  }

  // ---------- flows
  async function flowCheckin(c) {
    await c.w(400);
    await c.ai('Welcome back, Anna. This is week 4 of your 12-week plan, and your first check-in since the analysis on Nov 14. Here’s what I remember:');
    await c.block(memoryCard());
    await c.ai('Wondering if it’s working? You see your skin every day, so slow changes are easy to miss: a before and after shows them. Three quick questions, then a new photo. About a minute.');
    await checkin(c);
  }

  async function checkin(c) {
    S.answers.use = await c.ask(`How often did you use the ${P.serum.name}?`, [
      { label: 'Almost every day', value: 'daily' },
      { label: 'A few times a week', value: 'few' },
      { label: 'I stopped using it', value: 'stopped' },
    ]);
    const ack = { daily: 'Great, that makes today’s comparison fair.', few: 'Thanks, good to know.', stopped: 'Thanks for telling me.' }[S.answers.use];
    S.answers.feel = await c.ask(`${ack} How does your skin feel lately?`, [
      { label: 'Calmer', value: 'calmer' },
      { label: 'About the same', value: 'same' },
      { label: 'Tight or stinging', value: 'sting' },
    ]);
    // Safety first: before any photo, rule out a reaction that needs a person, not a comparison.
    if (S.answers.feel === 'sting') {
      const flag = await c.ask('Sorry it stings. Is any of this happening?', [
        { label: 'Burning that doesn’t fade', value: 'burn' },
        { label: 'Swelling or a rash', value: 'rash' },
        { label: 'No, just tight or a bit stinging', value: 'mild' },
      ]);
      if (flag !== 'mild') { S.redFlag = true; await redFlag(c); return; }
      await c.ai(S.answers.use === 'stopped' ? 'Thanks. Cold, dry weather alone can do that.' : 'Thanks. That’s common in the first weeks with a new serum, especially in cold weather.');
    }
    S.answers.moist = await c.ask(`Last time I also suggested a day cream, the ${P.cream.name}. Do you use a moisturizer?`, [
      { label: 'Yes, my own cream', value: 'own' },
      { label: 'Not yet', value: 'none' },
      { label: `I bought the ${P.cream.name} elsewhere`, value: 'bought' },
    ]);
    S.out = resolveOutcome();
    S.mismatch = S.out === 'worse' && S.answers.feel !== 'sting';
    await photoStep(c);
  }

  // A strong reaction: stop the product, send to a person, no comparison and nothing to buy.
  async function redFlag(c) {
    await c.ai(`I’m sorry, that needs attention. ${S.answers.use === 'stopped' ? `Please don’t restart the ${P.serum.name} for now.` : `Please stop the ${P.serum.name} for now.`} Until it settles, use only a gentle cleanser and a plain moisturizer.`);
    await c.block(`<div class="card safety alert">${ICON.shield}<span><b>Please see a pharmacist or a dermatologist</b>Burning, swelling or a rash should be checked by a person, today if it’s getting worse. I can’t tell what it is from a photo. If your lips or eyes swell, or breathing feels hard, call 112.</span></div>`);
    await c.ai('We’ll skip the photo comparison today. It wouldn’t help you right now.');
    await shareReaction(c);
    await planUpdate(c, 'redflag');
    await schedule(c);
  }
  // With consent, the brand hears about reactions to its products (useful for its product-safety duties).
  async function shareReaction(c) {
    await c.ai(`Want me to let ${BRAND.name} know about this reaction? They review reactions to their products to keep them safe. Nothing changes for you.`);
    const o = await c.choose([{ label: 'Yes, share', value: 'yes' }, { label: 'No thanks', value: 'no' }], true);
    c.user(o.label);
    await c.ai(o.value === 'yes'
      ? `Thanks. I’ve shared the product, what you felt and when it started with ${BRAND.name}’s care team. No photos. They’ll contact you only if you ask them to.`
      : 'Okay, nothing is shared.');
  }
  // The photo says "lower" but the shopper says her skin feels fine: check the photo before believing it.
  async function mismatchFlow(c) {
    await c.ai('Redness in a photo often comes from cold air, a warm shower or a workout, and fades in about 30 minutes. Did anything like that happen just before?');
    const o = await c.choose([
      { label: 'I just came in from the cold', value: 'cold' },
      { label: 'I just had a warm shower', value: 'shower' },
      { label: 'No, nothing like that', value: 'no' },
    ]);
    c.user(o.label);
    if (o.value !== 'no') {
      await c.ai('That explains it, so let’s not count this photo. Retake it in about 30 minutes, once your skin has settled?');
      const r = await c.choose([{ label: 'Retake photo', value: 'retake', primary: true }, { label: 'Keep this one', value: 'keep' }], true);
      c.user(r.label);
      if (r.value === 'retake') {
        await c.block('<div class="day-sep">30 minutes later</div>', 500);
        Object.assign(S, { out: 'steady', mismatch: false, retook: true, lowMatch: false });
        c.user(`<span class="ph">${facePhoto({ map: false, state: nowState() })}</span>`, 'photo');
        await c.think(2600);
        await results(c);
        return;
      }
    }
    await c.ai(`Then I’ll go with how your skin feels. One photo with more redness isn’t a reason to change your routine, so keep going as you are.`);
    await c.ai(o.value === 'no'
      ? 'If the next photo shows it again, we’ll adjust your routine then.'
      : 'Next time, take the photo before going out, or half an hour after a shower.');
    const w = await c.choose([{ label: 'When should I check again?', value: 'when' }]);
    c.user(w.label);
    await c.ai('A little sooner than usual:');
    await c.block(timelineCard());
    await planUpdate(c, 'mismatch');
    await schedule(c);
  }

  async function photoStep(c) {
    await c.ai('Thanks. Now a new photo. For a fair comparison, take it in light like last time.');
    const card = await c.block(`<div class="card preq">
      <ul class="pr-tips"><li>${ICON.sun}Face the light source, like by a window</li><li>${ICON.face}Remove make-up, move hair back</li><li>${ICON.frame}Place your face inside the frame</li></ul>
      <button class="btn black block" data-go="camera">${ICON.scan}Take a photo</button>
      <button class="btn link block" data-go="upload">Upload photo</button>
    </div>`);
    // An uploaded gallery photo is usually taken in other light, so it gets the light check first.
    const how = await new Promise((r) => card.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => r(b.dataset.go); }));
    S.uploaded = how === 'upload';
    card.querySelectorAll('button').forEach((b) => { b.disabled = true; });
    card.classList.add('used');
    await analyze(c);
  }

  async function analyze(c) {
    S.attempt++;
    const issue = (S.photoIssue || S.uploaded) && S.attempt === 1;
    c.user(`<span class="ph">${facePhoto({ map: false, warm: issue, state: nowState() })}</span>`, 'photo');
    if (issue) {
      await c.think(1400);
      await c.ai('The light is dimmer and warmer than on Nov 14. Warm light makes redness look stronger, so the comparison would be less reliable. Could you retake it facing a window?');
      const o = await c.choose([{ label: 'Retake by a window', value: 'retake', primary: true }, { label: 'Continue anyway', value: 'go' }], true);
      c.user(o.label);
      if (o.value === 'retake') { await c.w(350); return analyze(c); }
      S.lowMatch = true;
      await c.think(1800);
    } else {
      await c.think(2600);
    }
    await results(c);
  }

  function summaryText() {
    const a = S.answers;
    const pre = S.lowMatch ? 'Warm light makes redness look stronger in the photo, so I only count bigger changes this time. ' : '';
    if (S.out === 'better') return `${pre}Nice progress, Anna: your cheeks look calmer and more even, and your skin looks better hydrated.`;
    if (S.out === 'steady' && S.retook) {
      return 'This photo is a fair match, and your scores are steady. The redness earlier came from the cold, not your skin.';
    }
    if (S.out === 'steady') {
      return `${pre}You look about the same as on Nov 14, and that’s expected at week 4. Changes this small come from the photo, not your skin.`;
    }
    if (S.mismatch) {
      return `${pre}Your photo shows more redness and dryness than on Nov 14, but you said your skin feels ${a.feel === 'calmer' ? 'calmer' : 'about the same'}. Let’s check the photo before we read anything into it.`;
    }
    const sting = a.feel === 'sting';
    const real = S.lowMatch
      ? `Part of this may be the warmer light${sting ? ', but it also fits what you told me about tightness and stinging' : ''}.`
      : `The photo matches the last one well, so this is likely a real change${sting ? ', and it fits what you told me about tightness and stinging' : ''}.`;
    return `Your redness and hydration scores are lower this time: more redness and drier skin than on Nov 14. ${real}`;
  }

  // After the scores the chat goes one step at a time: the shopper asks for the next part with a quick reply.
  const NEXT_Q = { label: 'What should I do now?', value: 'next' };
  // A second quick reply after the scores when the result is fine but a few scores are a point or two lower: a minus worries people, the answer calms her down.
  // Not after a worse result: there the drop is real and the chat already says why.
  const DROP_Q = { label: 'Why did some scores drop?', value: 'drop' };
  const DROP_A = 'Nothing to worry about. Scores move by a few points from photo to photo with the light, the time of day, even how you slept. A small minus is that, not your skin getting worse. If something really changes, I’ll tell you.';
  async function results(c) {
    const sum = await c.ai(summaryText());
    await c.block(progressCard());
    const ava = $('#wgAva'); if (ava) ava.innerHTML = facePhoto({ warm: S.lowMatch, state: nowState() });
    if (S.mismatch) { await mismatchFlow(c); return; }
    c.hold(sum);
    if (others().length) {
      await c.ai(`Your other ${others().length} scores, from the lowest. None of them needs attention right now.`);
      await c.block(moreCard());
    }
    if (S.out === 'steady') await stillEarly(c);
    const q = await c.choose(S.out === 'worse' ? [NEXT_Q] : [NEXT_Q, DROP_Q]);
    c.user(q.label);
    if (q.value === 'drop') {
      await c.ai(DROP_A);
      c.user((await c.choose([NEXT_Q])).label);
    }
    await nextSteps(c);
  }

  // No visible change can read as "it doesn't work". Right after a steady result the chat says it's still early,
  // shows when each area usually changes and asks her to keep going, before any quick reply.
  async function stillEarly(c) {
    await c.ai('It’s still early for a visible change: skin renews about every 4 weeks, and redness usually starts to show between weeks 4 and 8.');
    await c.block(timelineCard());
    if (S.answers.use !== 'stopped') await c.ai('The most important thing now is to keep going, so the change has time to show.');
  }

  // ---------- next step + next check-in
  async function moisturizerTip(c, ctx) {
    const m = S.answers.moist;
    if (m === 'none') {
      await c.ai(ctx === 'better'
          ? 'One tip for winter: cold air pulls water out of skin. A moisturizer helps you keep the hydration you’ve gained. Any fragrance-free cream with ceramides works.'
          : 'In winter a moisturizer protects your skin from cold, dry air. Any fragrance-free cream with ceramides works.');
      await c.block(productCard('cream'));
    }
  }

  async function nextSteps(c) {
    const a = S.answers;
    await c.w(300);
    if (S.out === 'better') {
      const stopped = a.use === 'stopped';
      await c.ai(stopped ? 'Whatever you’re doing now is working, so keep it up.' : 'Keep your routine as it is, it’s working.');
      if (a.feel === 'sting' && !stopped) await c.ai(`Since you mentioned stinging, use the ${P.serum.name} every other night for a week, then go back to daily.`);
      // At most one product card per check-in. No refill talk for someone who stopped the serum.
      const runOut = a.use === 'few'
        ? `Heads-up: at a few times a week, your ${P.serum.size} bottle lasts until about the end of January.`
        : `Heads-up: a ${P.serum.size} bottle lasts about 8 weeks with daily use, so yours runs out around Jan 9.`;
      if (stopped) {
        await c.ai(`If you’d like to try the ${P.serum.name} again, start every other night.`);
        await moisturizerTip(c, 'better');
      } else if (a.moist === 'none') {
        await moisturizerTip(c, 'better');
        await c.ai(`${runOut} I’ll remind you a week before.`);
      } else {
        await c.ai(`${runOut} Want a refill to arrive before then?`);
        await c.block(productCard('serum', { cta: 'Reorder' }));
      }
    } else if (S.out === 'steady') {
      await c.ai(a.use === 'stopped' ? 'Your skin held steady. The serum needs regular use to show a change.'
        : a.use === 'few' ? 'Keep the same products, and give them a few more weeks.' : 'No changes to your routine needed. Give it a few more weeks.');
      if (a.use === 'few') await c.ai('One tip: the serum works best every day. Many people keep it next to their toothbrush, so it becomes part of the night routine.');
      if (a.use === 'stopped') await c.ai('If you stopped because of how it felt on your skin, tell me. There are gentler ways to use it, like every other night.');
      if (a.feel === 'sting' && a.use !== 'stopped') await c.ai(`Since you mentioned stinging, use the ${P.serum.name} every other night for a week.`);
      await moisturizerTip(c, 'steady');
    } else {
      const cause = a.use === 'stopped' ? 'Cold, dry air often does this, even without the serum.' : 'Cold, dry air together with a new active often does this.';
      await c.ai(`${cause} It’s common and usually settles in 1–2 weeks. For now, less is more: keep to the basics.`);
      // No product cards on this path: a lower result is never a moment to sell.
      const cream = { bought: `With the ${P.cream.name} you have.`, own: 'With your own cream. Fragrance-free is best for now.', none: 'Any plain fragrance-free cream works, even a simple one from a pharmacy.' }[a.moist] || 'Any plain fragrance-free cream works.';
      await c.block(`<div class="stepc">
        <div class="step">${a.use === 'stopped'
          ? `<b>Step 1: Keep the ${P.serum.name} paused</b>`
          : `<b>Step 1: Stop the ${P.serum.name} for now</b>`}<p>Restart it every other night once your skin has felt calm for a few days.</p><span class="tag">${ICON.drop}To calm redness</span></div>
        <div class="step"><b>Step 2: Cleanse gently</b><p>Your ${P.cleanser.name} with lukewarm water. No scrubs or peels.</p><span class="tag">${ICON.drop}To protect the skin barrier</span></div>
        <div class="step"><b>Step 3: Moisturize morning and night</b><p>${cream}</p><span class="tag">${ICON.drop}To restore hydration</span></div>
      </div>`);
      await c.ai(`${a.moist === 'none' ? 'You don’t need anything from our shop: a simple pharmacy cream is enough.' : 'You don’t need to buy anything.'} When your skin is calm, we’ll bring the serum back step by step.`);
      await c.block(`<div class="card safety">${ICON.shield}<span><b>When to pay attention</b>If redness burns, spreads, or doesn’t calm down within 2 weeks, a dermatologist or a pharmacist can help you understand the cause.</span></div>`);
      // Only a reaction while using the serum goes to the brand: if she had stopped it, the cause is the weather, not the product.
      if (a.use !== 'stopped') await shareReaction(c);
    }
    if (S.out === 'steady') {
      // The chart already came with the result, so the chat goes straight to the date.
      c.user((await c.choose([{ label: 'When is my next check-in?', value: 'when' }])).label);
      await schedule(c);
      return;
    }
    const w = await c.choose([{ label: S.out === 'worse' ? 'When should I check again?' : 'When will I see more change?', value: 'when' }]);
    c.user(w.label);
    await c.ai(S.out === 'worse' ? 'Here’s the usual pace, and why I’d check sooner:' : 'Each area changes at its own pace:');
    await c.block(timelineCard());
    if (S.out === 'worse') await planUpdate(c, 'worse');
    await schedule(c);
  }

  // The reminder channel (email or WhatsApp) is chosen once, in the first chat. At the end of a check-in the chat
  // only offers to put the next date in Google Calendar: a template link that opens the event filled in, one tap to save.
  // Google Calendar-style date tile for the calendar card
  const gcalIcon = (d) => `<svg viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" fill="#fff"/><path d="M0 0h40v7H0z" fill="#4285F4"/><path d="M0 7h6v27H0z" fill="#4285F4"/><path d="M34 7h6v22h-6z" fill="#FBBC04"/><path d="M0 34h29v6H0z" fill="#34A853"/><path d="M29 40V29h11z" fill="#EA4335"/><text x="19" y="27" text-anchor="middle" font-family="Roboto, system-ui, sans-serif" font-size="15" font-weight="500" fill="#1A73E8">${d}</text></svg>`;
  // "Add" opens a Google Calendar template link (calendar.google.com/calendar/render?action=TEMPLATE&…) in a new Safari tab:
  // Google's own new-event form, already filled in. One tap on Save, then back to the chat tab.
  const GC = {
    clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    globe: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3.5 12h17M12 3.5c2.5 2.6 2.5 14.4 0 17M12 3.5c-2.5 2.6-2.5 14.4 0 17" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
    repeat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7h10l-2.5-2.5M17 17H7l2.5 2.5M17 7v4M7 17v-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    bell: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16.5V11a6 6 0 0112 0v5.5l1.5 1.5h-15zM10 20h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg>',
    notes: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 6.5h15M4.5 11h15M4.5 15.5h15M4.5 20h9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  };
  function gcalSheet(n) {
    return new Promise((resolve) => {
      const day = n.date.replace(/^(\w{3}), /, (m, d) => ({ Sat: 'Saturday, ', Tue: 'Tuesday, ' }[d] || m)) + (n.short.startsWith('Jan') ? ', 2027' : ', 2026');
      const desc = {
        redflag: 'How is your skin doing after the reaction? A few questions in the chat, no photo needed.',
        worse: 'Is your skin calming down? A few questions and a new photo, then we plan when to bring the serum back.',
        mismatch: 'A new photo in daylight, to see if it agrees with how your skin feels. About a minute.',
      }[S.planKey] || 'Time to compare your skin with Dec 12: take a new photo in daylight and see what changed. About a minute.';
      const tab = h('div', 'gc');
      tab.innerHTML = `<div class="gc-top"><button class="gc-x" aria-label="Cancel">${ICON.close}</button><button class="gc-save">Save</button></div>
        <div class="gc-body">
          <div class="gc-title">Skin check-in · ${BRAND.name}</div>
          <div class="gc-row"><i>${GC.clock}</i><span>All-day</span><span class="gc-sw"></span></div>
          <div class="gc-row sub"><i></i><span>${day}</span><b>12:30</b></div>
          <div class="gc-row sub"><i></i><span>${day}</span><b>12:45</b></div>
          <div class="gc-row"><i>${GC.globe}</i><span>Central European Standard Time</span></div>
          <div class="gc-row"><i>${GC.repeat}</i><span>Does not repeat</span></div>
          <div class="gc-row line"><i>${GC.bell}</i><span>1 day before<br>1 hour before</span></div>
          <div class="gc-row line"><i>${GC.notes}</i><span class="gc-desc">${desc}<br><a>${BRAND.site}/skin-check</a></span></div>
        </div>
        <div class="bs-bar"><span class="bs-url">${ICON.lockSmall}calendar.google.com</span></div>`;
      screen.append(tab);
      requestAnimationFrame(() => tab.classList.add('in'));
      const close = (saved) => { tab.classList.remove('in'); setTimeout(() => { tab.remove(); resolve(saved); }, 350); };
      tab.querySelector('.gc-x').onclick = () => close(false);
      tab.querySelector('.gc-save').onclick = (e) => {
        e.currentTarget.disabled = true;
        tab.insertAdjacentHTML('beforeend', '<div class="gc-snack">Event saved</div>');
        setTimeout(() => close(true), S.fast ? 300 : 1100);
      };
    });
  }
  // Skin questions offered under the calendar card: short scripted answers about this shopper's skin and season.
  function skinQA() {
    return [
      { label: 'Why does my skin get red in the cold?', a: 'Cold wind and indoor heating dry out the skin barrier, and going from cold air into a warm room makes small blood vessels widen. Wash with lukewarm water, cover your cheeks outdoors and moisturize before you go out.' },
      { label: 'Do I need SPF in winter?', a: S.out === 'worse' || S.redFlag
        ? `Yes. UV is lower in winter but still reaches your skin, and it can make redness worse. ${S.answers.moist === 'bought' ? `The ${P.cream.name} you have already covers it.` : 'Use the SPF you already have. While your skin is irritated, a fragrance-free mineral one is gentlest.'}`
        : `Yes. UV is lower in winter but still reaches your skin, and it can make redness worse. ${S.answers.moist === 'bought' ? `The ${P.cream.name} you have covers both in one step.` : `A day cream with UV protection, like the ${P.cream.name} from your routine, covers both in one step.`}` },
      { label: `How do I use the ${P.serum.name} in winter?`, a: S.redFlag
        ? 'Not for now. Ask the pharmacist or dermatologist before you use it again.'
        : S.out === 'worse' && !S.mismatch
        ? 'For now, follow the gentler plan above. When your skin feels calm, use it every other night: a few drops on clean, dry skin in the evening, then your moisturizer.'
        : S.answers.use === 'stopped'
        ? 'If you start again: a few drops on clean, dry skin in the evening, every other night at first, then your moisturizer.'
        : 'A few drops on clean, dry skin in the evening, then your moisturizer. If your skin feels tight, use it every other night until it settles.' },
      { label: 'What else helps with redness?', a: 'Small things add up: lukewarm water instead of hot, pat your face dry, no scrubs, and moisturizer on slightly damp skin. Very hot showers and alcohol toners make redness worse.' },
      { label: `When does my ${P.serum.name} run out?`, a: S.redFlag || (S.out === 'worse' && !S.mismatch)
        ? 'It’s paused for now, so it will last longer. I’ll let you know a week before it runs out.'
        : S.answers.use === 'stopped' ? 'You’re not using it right now, so it will keep. If you start again, I’ll let you know a week before it runs out.'
        : S.answers.use === 'few' ? 'At a few times a week, around the end of January. I’ll let you know a week before.'
        : 'With daily use, around Jan 9. I’ll let you know a week before.' },
    ];
  }
  async function schedule(c) {
    const k = nextKey(), n = NEXT[k], id = run;
    S.scheduled = true;
    const why = n.why.charAt(0).toLowerCase() + n.why.slice(1);
    const ask = { worse: 'the calm-skin check', mismatch: 'the photo check', redflag: 'the check' }[S.planKey];
    await c.ai(ask ? `Want ${ask} on ${n.date} in your calendar?` : {
      redflag: `I’ll check on you in 3 days, on ${n.date}: just a few questions, no photo. Want it in your calendar?`,
      mismatch: `Let’s check again on ${n.date}, to see if the photo agrees with how your skin feels. Want it in your calendar?`,
      worse: `I’d like to check in sooner this time, on ${n.date}, to make sure your skin is calming down and to plan when to bring the serum back. Want it in your calendar?`,
    }[k] || `Your next check-in is ${n.date}: ${why}. Want it in your calendar?`);
    // One row: the event as it will look in the calendar, one button. No quick replies under it:
    // once she adds the date, the chat confirms it and only then offers skin questions as quick replies.
    const card = await c.block(`<div class="card cal-mini">
        ${gcalIcon(n.short.split(' ')[1])}
        <span class="cm-t"><b>${n.date} · 12:30</b><span>Skin check-in · ${BRAND.name}</span></span>
        <button class="cm-add" data-cal="Google Calendar">Add</button>
      </div>`);
    const add = card.querySelector('.cm-add');
    const qa = skinQA();
    // The end of the chat always keeps useful quick replies: up to 2 skin questions not asked yet,
    // then the two that can be asked again and again: the next date and the plan.
    const keep = [{ label: 'When is my next skin check?', next: true }, { label: 'Show my plan', plan: true }];
    const nextAnswer = () => `Your next skin check is ${n.date} at 12:30${S.redFlag ? ': just a few questions, no photo' : ''}.${add.disabled ? ' It’s in your Google Calendar.' : ''}`;
    const offer = () => {
      if (id !== run) return;
      c.list.querySelectorAll('.msg.choices').forEach((x) => x.remove());
      const opts = [...qa.filter((q) => !q.done).slice(0, 2), ...keep].slice(0, 3).map((q) => ({ label: q.label, value: q }));
      c.choose(opts).then(async (o) => {
        const q = o.value;
        c.user(o.label);
        if (q.plan) { await c.ai('Here’s your plan.'); openPlan(); }
        else if (q.next) await c.ai(nextAnswer());
        else { q.done = true; await c.ai(q.a); }
        offer();
      }).catch(swallow);
    };
    // Closing Google's tab without saving keeps the card as it was.
    add.onclick = async () => {
      if (add.disabled) return;
      const saved = await gcalSheet(n);
      if (id !== run) return;
      if (!saved) { if (!c.list.querySelector('.msg.choices')) offer(); return; }
      add.disabled = true; add.classList.add('done'); add.innerHTML = `${ICON.check}Added`;
      c.list.querySelectorAll('.msg.choices').forEach((x) => x.remove());
      try {
        const ch = S.entry === 'mail' ? 'email' : 'WhatsApp';
        const rest = S.stopped ? ''
          : S.planKey === 'worse' ? ` Your ${ch} check-ins follow the new dates.`
          : S.planKey === 'redflag' ? ` Your ${ch} check-ins are on hold until then.`
          : ` Your ${ch} check-ins stay on too.`;
        await c.ai(`Done. ${n.date} is in your Google Calendar, with a link back to this chat.${rest}`);
      } catch (e) { swallow(e); return; }
      offer();
    };
  }

  function fit() {
    const f = Math.min(1, (window.innerHeight - 80) / 920, (window.innerWidth - 40) / 450);
    document.documentElement.style.setProperty('--fit', f.toFixed(3));
  }
  window.addEventListener('resize', fit);
  fit();

  // Two ways back into the flow, as round app icons left of the phone. Each restarts from its own notification.
  // On a phone: one small round button for the other channel, at the bottom of the message screens.
  const wrap = document.querySelector('.device-wrap');
  if (wrap) {
    const nav = h('nav', 'entries');
    nav.setAttribute('aria-label', 'Start from');
    nav.innerHTML = [['mail', 'Email', 'gmail'], ['wa', 'WhatsApp', 'whatsapp']]
      .map(([k, l, icon]) => `<button class="entry e-${k}" data-entry="${k}" aria-label="Start from ${l}" aria-pressed="false"><img src="assets/icons/${icon}.svg" alt=""><span>${l}</span></button>`).join('');
    nav.onclick = (e) => { const b = e.target.closest('[data-entry]'); if (!b) return; S.entry = b.dataset.entry; startRun(); };
    wrap.append(nav);
  }
  startRun();
})();
