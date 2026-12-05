/* ======================================================================
   Shared engine for the theme variations.
   EDIT HERE once — every theme reads these details.

   Personal link for a guest:   peacock.html?to=Lakshmi%20Aunty
   ====================================================================== */
const CONFIG = {
  bride: 'Gomathi',                // shown first, as on the printed card
  groom: 'Dinesh Kumar',
  eventStart: '2026-12-13T10:30:00+05:30',   // drives the date shown and the calendar buttons (IST)
  eventEnd:   '2026-12-13T12:00:00+05:30',
  time: '10:30 AM – 12:00 PM',
  venue: 'New Vasantham Mahal',
  venueArea: 'Porur Tollgate',
  address: '1/95 Kandasamy Nagar, 3rd St, Mettukuppam, Vanagaram, Tamil Nadu 600116',
  mapLink: 'https://share.google/QE0iyx9EOcAIR8fhI',   // "Get Directions"
  phone: '97874 77990',            // call buttons (+91 added automatically)
  phone2: '76958 16659',
  music: ''                        // e.g. 'audio/nadaswaram.mp3' — starts when the envelope is opened
};
/* ====================================================================== */

(function () {
  'use strict';
  const C = CONFIG;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const root = document.documentElement;
  const params = new URLSearchParams(location.search);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const thumb = params.has('thumb');
  const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
  const emit = (name, detail) => document.dispatchEvent(new CustomEvent(name, { detail }));

  /* ---------- derived values + text fill ---------- */
  const start = new Date(C.eventStart), end = new Date(C.eventEnd);
  const df = o => new Intl.DateTimeFormat('en-GB', Object.assign({ timeZone: 'Asia/Kolkata' }, o)).format(start);
  C.weekday = df({ weekday: 'long' });
  C.dayNum = df({ day: 'numeric' });
  const d = +C.dayNum;
  C.ord = (d % 100 >= 11 && d % 100 <= 13) ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[d % 10] || 'th');
  C.month = df({ month: 'long' });
  C.year = df({ year: 'numeric' });
  C.monthYear = C.month + ' ' + C.year;
  C.dd = df({ day: '2-digit' });
  C.mm = df({ month: '2-digit' });
  C.dateDots = `${C.dd} · ${C.mm} · ${C.year}`;
  C.brideIni = C.bride.charAt(0);
  C.groomIni = C.groom.charAt(0);
  const guest = (params.get('to') || '').trim().slice(0, 60);
  C.guest = guest;
  C.forWhom = guest ? 'For ' + guest : 'For you & your family';
  const fill = scope => {
    $$('[data-c]', scope).forEach(el => { const v = C[el.dataset.c]; if (v) el.textContent = v; });
    $$('[data-guest]', scope).forEach(el => { el.hidden = !guest; });
  };
  fill(document);
  document.title = `${C.bride} & ${C.groom} · Engagement Invitation`;

  /* ---------- directions, call, calendar ---------- */
  const dirEl = $('#dir');
  if (dirEl) dirEl.href = C.mapLink || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(C.venue + ', ' + C.address)}`;
  $$('a.call').forEach(a => { const digits = String(C[a.dataset.p] || '').replace(/\D/g, '');
    if (digits) a.href = 'tel:+' + (digits.length === 10 ? '91' + digits : digits); else a.remove(); });
  const utc = dt => dt.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const evTitle = `${C.bride} & ${C.groom} — Engagement`;
  const where = `${C.venue}, ${C.venueArea} — ${C.address}`;
  const info = `Engagement ceremony, ${C.time}.`;
  const gcal = $('#gcal');
  if (gcal) gcal.href = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(evTitle)}&dates=${utc(start)}/${utc(end)}&location=${encodeURIComponent(where)}&details=${encodeURIComponent(info)}`;
  const icsBtn = $('#ics');
  if (icsBtn) icsBtn.addEventListener('click', () => {
    const e = s => s.replace(/([,;\\])/g, '\\$1');
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Engagement Invite//EN', 'BEGIN:VEVENT',
      'UID:' + utc(start) + '-engagement@invite', 'DTSTAMP:' + utc(new Date()), 'DTSTART:' + utc(start), 'DTEND:' + utc(end),
      'SUMMARY:' + e(evTitle), 'LOCATION:' + e(where), 'DESCRIPTION:' + e(info), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    a.download = 'engagement-invitation.ics';
    document.body.append(a);
    a.click();
    a.remove();
  });

  const audio = C.music && !thumb ? Object.assign(new Audio(C.music), { loop: true }) : null;

  /* ---------- play each part's animation when it comes on screen ---------- */
  const watchReveals = () => {
    const els = $$('#deck .reveal:not(.in)');
    if (thumb || reduce || !('IntersectionObserver' in window)) { els.forEach(el => el.classList.add('in')); return; }
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    }), { threshold: 0.12, rootMargin: '0px 0px -4% 0px' });
    els.forEach(el => io.observe(el));
  };

  /* ---------- auto scroll (always on, like a video) ---------- */
  const SECONDS_PER_SCREEN = 12;            // time to scroll one screen-height; higher = slower
  const auto = (() => {
    let pos = 0, vel = 0, last = 0, holdUntil = 0, touching = false, running = false;
    const hold = () => { holdUntil = performance.now() + 2500; };
    const frame = now => {
      if (!running) return;
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      const max = document.documentElement.scrollHeight - innerHeight;
      if (touching || now < holdUntil) { vel = 0; pos = scrollY; }
      else {
        if (Math.abs(scrollY - pos) > 2) pos = scrollY;
        const target = innerHeight / SECONDS_PER_SCREEN;
        vel += (target - vel) * Math.min(1, dt * 4);
        const slow = Math.min(1, (max - pos) / 160 + 0.15);
        pos = Math.min(max, pos + vel * slow * dt);
        scrollTo(0, pos);
        if (max - pos < 0.5) { running = false; return; }
      }
      requestAnimationFrame(frame);
    };
    const SCROLL_KEYS = ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' ', 'Home', 'End'];
    addEventListener('touchstart', () => { touching = true; }, { passive: true });
    addEventListener('touchend', () => { touching = false; hold(); }, { passive: true });
    addEventListener('touchcancel', () => { touching = false; hold(); }, { passive: true });
    addEventListener('wheel', hold, { passive: true });
    addEventListener('mousedown', hold);
    addEventListener('keydown', e => { if (SCROLL_KEYS.includes(e.key)) hold(); });
    return {
      start: delay => {
        if (reduce || thumb) return;
        setTimeout(() => { root.style.scrollBehavior = 'auto'; pos = scrollY; vel = 0; last = performance.now(); running = true; requestAnimationFrame(frame); }, delay);
      }
    };
  })();
  const AUTO_DELAY = +(root.dataset.autoDelay || 5600);

  /* ---------- preview mode (used by the comparison page) ---------- */
  if (thumb) {
    root.classList.add('env-built', 'env-done', 'is-thumb');
    watchReveals();
    emit('invite:open');
    return;
  }

  /* ---------- the envelope ---------- */
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  scrollTo(0, 0);
  const tpl = id => { const t = document.getElementById(id); return t ? t.innerHTML : ''; };
  // a theme can open with temple doors instead of the envelope: give it a <template id="envDoors">
  const doorsEl = document.getElementById('envDoors'), doors = !!doorsEl;
  const label = `Open the engagement invitation of ${esc(C.bride)} and ${esc(C.groom)}`;
  const ov = document.createElement('div');
  ov.className = 'env-overlay' + (doors ? ' door-ov' : '');
  ov.innerHTML =
    `<div class="env-scene" aria-hidden="true">${tpl('envScene')}</div>
     <div class="env-inner">
       <p class="env-to">${esc(C.forWhom)}</p>
       ${doors ? `<button class="gate" type="button" aria-label="${label}">${doorsEl.innerHTML}</button>` : `
       <button class="env" type="button" aria-label="${label}">
         <span class="env-back"></span>
         <span class="env-card" aria-hidden="true">${tpl('envCard') || '<span class="ec-t">Engagement Invitation</span><span class="ec-n"><span data-c="bride"></span> &amp; <span data-c="groom"></span></span><span class="ec-d" data-c="dateDots"></span>'}</span>
         <span class="env-pocket"></span>
         <span class="env-flap"></span>
         <span class="env-seal" aria-hidden="true"><span>${esc(C.brideIni)}<i>&amp;</i>${esc(C.groomIni)}</span></span>
       </button>`}
       <p class="env-hint"><span>Tap to open</span><span>${doors ? esc(doorsEl.dataset.hint || 'the doors') : 'the invitation'}</span></p>
     </div>`;
  fill(ov);
  document.body.append(ov);
  root.classList.add('env-built');
  emit('invite:envelope', ov);

  let opened = false;
  $(doors ? '.gate' : '.env', ov).addEventListener('click', () => {
    if (opened) return;
    opened = true;
    if (audio) audio.play().catch(() => {});
    const T = reduce ? { s1: 0, s2: 0, s3: 0, s4: 20, done: 700 }
      : doors ? { s1: 0, s2: 420, s3: 1650, s4: 2500, done: 3400 }   // bell rings, doors swing open, step through
      : { s1: 0, s2: 300, s3: 1020, s4: 2150, done: 3000 };
    ['s1', 's2', 's3'].forEach(c => setTimeout(() => ov.classList.add(c), T[c]));
    setTimeout(() => {
      ov.classList.add('s4');
      root.classList.add('env-done');
      watchReveals();
      emit('invite:open');
      auto.start(AUTO_DELAY);
    }, T.s4);
    setTimeout(() => ov.remove(), T.done);
  });
  // auto-open: <html data-auto-open="ms"> opens it by itself after that long; a tap before then still opens it at once
  const AUTO_OPEN = +(root.dataset.autoOpen || 0);
  if (AUTO_OPEN > 0) setTimeout(() => { if (!opened) $(doors ? '.gate' : '.env', ov).click(); }, AUTO_OPEN);
})();
