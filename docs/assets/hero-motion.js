// Hero screens with motion (GSAP). The old crossfade in index.html stays as the
// fallback: it runs only when this file or GSAP didn't load (window.heroMotion unset).
// Each screen slides and zooms in, then drifts slowly like a camera; a light
// sweep crosses it; the two floating cards pop out and back with the new
// figures counting up; a gold line shows the time left on this screen.
// Hover or focus pauses it. Reduced motion: no autoplay and no movement.
(function () {
  const g = window.gsap;
  const box = document.getElementById('heroShots');
  if (!g || !box) return;
  const shots = [...box.querySelectorAll('.hero-shot')];
  const tabs = [...document.querySelectorAll('.hero-tab')];
  if (!shots.length) return;
  window.heroMotion = true;
  // The desktop box shows from lg up; on phones the phone loop (hero-phone.js)
  // takes its place, so wait until the box is actually on show.
  const wide = window.matchMedia('(min-width: 1024px)');
  if (!wide.matches) { const go = () => { if (wide.matches) { wide.removeEventListener('change', go); run(); } }; if (wide.addEventListener) wide.addEventListener('change', go); return; }
  run();
  function run() {
  // Keeps the screens' z-index inside the box, so the floating cards stay on top.
  box.style.isolation = 'isolate';

  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const HOLD = 5.5;
  const ON = ['border-kronara-gold', 'bg-kronara-gold', 'text-kronara-ink', 'font-semibold'];
  const OFF = ['border-kronara-ink-border', 'text-kronara-text-secondary', 'hover:text-white', 'hover:border-kronara-gold/60'];
  const cardA = document.getElementById('heroCardA');
  const cardB = document.getElementById('heroCardB');
  const $ = (id) => document.getElementById(id);

  // GSAP owns opacity and movement now, not the CSS classes.
  shots.forEach((s, i) => {
    s.classList.remove('transition-opacity', 'duration-700', 'opacity-0', 'opacity-100');
    s.loading = 'eager';
    g.set(s, { autoAlpha: i === 0 ? 1 : 0, transformOrigin: '50% 0%' });
  });

  // A soft light that crosses the screen on each change, and the timer line.
  const sweep = document.createElement('div');
  sweep.setAttribute('aria-hidden', 'true');
  sweep.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:2;border-radius:inherit;' +
    'background:linear-gradient(105deg,transparent 35%,rgba(242,215,150,.22) 50%,transparent 65%);';
  box.appendChild(sweep);
  g.set(sweep, { xPercent: -120 });
  const bar = document.createElement('div');
  bar.setAttribute('aria-hidden', 'true');
  bar.style.cssText = 'position:absolute;left:0;bottom:0;height:2px;width:100%;z-index:3;' +
    'background:linear-gradient(90deg,#B8862F,#E9C77B);transform-origin:0 50%;';
  box.appendChild(bar);
  g.set(bar, { scaleX: 0 });

  // "$3,149" -> counts up from 0 keeping the $, the commas, decimals and %.
  const countUp = (el, text) => {
    if (!el) return;
    const m = /^([^0-9]*)([0-9][0-9,]*(?:\.[0-9]+)?)(.*)$/.exec(text || '');
    if (!m || still) { el.textContent = text || ''; return; }
    const [, pre, num, post] = m;
    const target = Number(num.replace(/,/g, ''));
    const dec = (num.split('.')[1] || '').length;
    const comma = num.includes(',') || target >= 10000;
    const o = { v: 0 };
    g.to(o, {
      v: target, duration: 1.1, ease: 'power2.out',
      onUpdate: () => {
        const n = o.v.toFixed(dec);
        el.textContent = pre + (comma ? Number(n).toLocaleString('en-CA', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : n) + post;
      },
    });
  };

  let cur = 0, drift = null, timer = null, paused = false;

  const setTabs = () => tabs.forEach((t, i) => {
    const on = i === cur;
    ON.forEach((c) => t.classList.toggle(c, on));
    OFF.forEach((c) => t.classList.toggle(c, !on));
    t.setAttribute('aria-pressed', on ? 'true' : 'false');
  });

  const startDrift = (s) => {
    if (drift) drift.kill();
    if (still) return;
    drift = g.fromTo(s, { scale: 1 }, { scale: 1.05, yPercent: -2, duration: HOLD + 1.5, ease: 'none' });
  };

  const startTimer = () => {
    if (timer) timer.kill();
    if (still) return;
    timer = g.fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: HOLD, ease: 'none', onComplete: () => show(cur + 1) });
    if (paused || document.hidden) timer.pause();
  };

  function show(n) {
    const next = (n + shots.length) % shots.length;
    if (next === cur) { startTimer(); return; }
    const out = shots[cur], inn = shots[next];
    cur = next;
    setTabs();
    out.setAttribute('aria-hidden', 'true');
    inn.setAttribute('aria-hidden', 'false');
    const s = inn.dataset;

    if (still) {
      g.set(out, { autoAlpha: 0 });
      g.set(inn, { autoAlpha: 1, scale: 1, x: 0, yPercent: 0 });
      $('heroAL').textContent = s.a; $('heroAV').textContent = s.av;
      $('heroBL').textContent = s.b; $('heroBV').textContent = s.bv;
      return;
    }

    if (drift) drift.kill();
    g.set(inn, { zIndex: 1 }); g.set(out, { zIndex: 0 });
    const tl = g.timeline({ defaults: { overwrite: 'auto' } });
    tl.to(out, { autoAlpha: 0, scale: 0.94, x: -30, duration: 0.7, ease: 'power2.in' }, 0)
      .fromTo(inn, { autoAlpha: 0, scale: 1.12, x: 40, yPercent: 0 },
        { autoAlpha: 1, scale: 1, x: 0, duration: 0.95, ease: 'power3.out', onComplete: () => startDrift(inn) }, 0.15)
      .fromTo(sweep, { xPercent: -120 }, { xPercent: 120, duration: 1.1, ease: 'power2.inOut' }, 0.25);
    // Cards: out, new words, back in with a little bounce and the numbers counting.
    const cards = [cardA, cardB].filter(Boolean);
    if (cards.length) {
      tl.to(cards, { autoAlpha: 0, scale: 0.85, y: 8, duration: 0.25, ease: 'power2.in', stagger: 0.06 }, 0)
        .add(() => {
          $('heroAL').textContent = s.a; $('heroBL').textContent = s.b;
          countUp($('heroAV'), s.av); countUp($('heroBV'), s.bv);
        }, 0.55)
        .to(cards, { autoAlpha: 1, scale: 1, y: 0, duration: 0.6, ease: 'back.out(1.8)', stagger: 0.14 }, 0.55);
    }
    tl.add(startTimer, 0.6);
  }

  // First screen: the same entrance once the hero is on screen.
  const intro = () => {
    setTabs();
    if (still) return;
    const s = shots[0].dataset;
    g.fromTo(shots[0], { autoAlpha: 0, scale: 1.08, y: 20 },
      { autoAlpha: 1, scale: 1, y: 0, duration: 1.1, ease: 'power3.out', onComplete: () => startDrift(shots[0]) });
    g.fromTo(sweep, { xPercent: -120 }, { xPercent: 120, duration: 1.2, delay: 0.4, ease: 'power2.inOut' });
    const cards = [cardA, cardB].filter(Boolean);
    if (cards.length) g.fromTo(cards, { autoAlpha: 0, scale: 0.8, y: 12 }, { autoAlpha: 1, scale: 1, y: 0, duration: 0.7, delay: 0.6, ease: 'back.out(1.8)', stagger: 0.15 });
    countUp($('heroAV'), s.av); countUp($('heroBV'), s.bv);
    startTimer();
  };

  const pause = () => { paused = true; if (timer) timer.pause(); if (drift) drift.pause(); };
  const resume = () => { paused = false; if (timer && !document.hidden) timer.resume(); if (drift) drift.resume(); };
  tabs.forEach((t) => t.addEventListener('click', () => show(Number(t.dataset.i))));
  [box, ...tabs].forEach((el) => {
    el.addEventListener('mouseenter', pause); el.addEventListener('mouseleave', resume);
    el.addEventListener('focusin', pause); el.addEventListener('focusout', resume);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (timer) timer.pause(); } else if (!paused && timer) timer.resume();
  });

  // Start when the hero scrolls into view (it's at the top, so usually at once).
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); intro(); } }, { threshold: 0.2 });
    io.observe(box);
  } else intro();
  }
})();
