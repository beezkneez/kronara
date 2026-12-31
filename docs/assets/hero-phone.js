// Phone loop in the hero (below lg): the member booking app in a phone frame,
// with the same motion as the desktop screens: each screen slides and zooms in,
// drifts slowly, a soft light sweeps it, and a gold line shows the time left.
// The buttons under it pick a screen. Hover/touch/focus pauses it; reduced
// motion = no autoplay, no movement. Runs only while the phone is on show, so
// on a computer it costs nothing (its images are lazy and never shown there).
(function () {
  const g = window.gsap;
  const frame = document.getElementById('heroPhone');
  const box = document.getElementById('heroPhoneScreen');
  if (!frame || !box) return;
  const shots = [...box.querySelectorAll('.phone-shot')];
  const tabs = [...document.querySelectorAll('.phone-tab')];
  const phoneOnly = window.matchMedia('(max-width: 1023.98px)');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const HOLD = 4.5;
  const ON = ['border-kronara-gold', 'bg-kronara-gold', 'text-kronara-ink', 'font-semibold'];
  const OFF = ['border-kronara-ink-border', 'text-kronara-text-secondary'];
  let cur = 0, started = false, timer = null, drift = null, paused = false, bar = null, sweep = null;

  const setTabs = () => tabs.forEach((t, i) => {
    const on = i === cur;
    ON.forEach(c => t.classList.toggle(c, on)); OFF.forEach(c => t.classList.toggle(c, !on));
    t.setAttribute('aria-pressed', on ? 'true' : 'false');
  });

  // Without GSAP (or with reduced motion): a plain swap.
  const plain = n => {
    cur = (n + shots.length) % shots.length;
    shots.forEach((s, i) => { s.style.opacity = i === cur ? '1' : '0'; s.setAttribute('aria-hidden', i === cur ? 'false' : 'true'); });
    setTabs();
  };

  function show(n) {
    if (!g || still) return plain(n);
    const next = (n + shots.length) % shots.length;
    if (next === cur) { startTimer(); return; }
    const out = shots[cur], inn = shots[next];
    cur = next; setTabs();
    out.setAttribute('aria-hidden', 'true'); inn.setAttribute('aria-hidden', 'false');
    if (drift) drift.kill();
    g.set(inn, { zIndex: 1 }); g.set(out, { zIndex: 0 });
    g.timeline({ defaults: { overwrite: 'auto' } })
      .to(out, { autoAlpha: 0, scale: 0.94, x: -24, duration: 0.6, ease: 'power2.in' }, 0)
      .fromTo(inn, { autoAlpha: 0, scale: 1.1, x: 30, yPercent: 0 },
        { autoAlpha: 1, scale: 1, x: 0, duration: 0.9, ease: 'power3.out', onComplete: () => startDrift(inn) }, 0.12)
      .fromTo(sweep, { xPercent: -130 }, { xPercent: 130, duration: 1.1, ease: 'power2.inOut' }, 0.2)
      .add(startTimer, 0.5);
  }
  function startDrift(s) {
    if (drift) drift.kill();
    drift = g.fromTo(s, { scale: 1, yPercent: 0 }, { scale: 1.04, yPercent: -1.5, duration: HOLD + 1.5, ease: 'none' });
    if (paused) drift.pause();
  }
  function startTimer() {
    if (timer) timer.kill();
    timer = g.fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: HOLD, ease: 'none', onComplete: () => show(cur + 1) });
    if (paused || document.hidden) timer.pause();
  }

  function start() {
    if (started) return; started = true;
    shots.forEach(s => { s.loading = 'eager'; });
    if (!g || still) { plain(0); return; }
    box.style.isolation = 'isolate';
    sweep = document.createElement('div'); sweep.setAttribute('aria-hidden', 'true');
    sweep.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:2;background:linear-gradient(105deg,transparent 35%,rgba(242,215,150,.22) 50%,transparent 65%);';
    box.appendChild(sweep);
    bar = document.createElement('div'); bar.setAttribute('aria-hidden', 'true');
    bar.style.cssText = 'position:absolute;left:12%;right:12%;bottom:8px;height:3px;border-radius:3px;z-index:3;background:linear-gradient(90deg,#B8862F,#E9C77B);transform-origin:0 50%;';
    box.appendChild(bar);
    shots.forEach((s, i) => { s.style.opacity = ''; g.set(s, { autoAlpha: i === 0 ? 1 : 0, transformOrigin: '50% 0%' }); });
    g.set(bar, { scaleX: 0 });
    setTabs();
    g.fromTo(frame, { autoAlpha: 0, y: 24, scale: 0.96 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.9, ease: 'power3.out' });
    g.fromTo(shots[0], { scale: 1.08 }, { scale: 1, duration: 1.1, ease: 'power3.out', onComplete: () => startDrift(shots[0]) });
    g.fromTo(sweep, { xPercent: -130 }, { xPercent: 130, duration: 1.2, delay: 0.4, ease: 'power2.inOut' });
    startTimer();
  }

  const pause = () => { paused = true; if (timer) timer.pause(); if (drift) drift.pause(); };
  const resume = () => { paused = false; if (timer && !document.hidden) timer.resume(); if (drift) drift.resume(); };
  tabs.forEach(t => t.addEventListener('click', () => show(Number(t.dataset.i))));
  [frame, ...tabs].forEach(el => {
    el.addEventListener('mouseenter', pause); el.addEventListener('mouseleave', resume);
    el.addEventListener('focusin', pause); el.addEventListener('focusout', resume);
  });
  frame.addEventListener('touchstart', pause, { passive: true });
  frame.addEventListener('touchend', () => setTimeout(resume, 2500), { passive: true });
  document.addEventListener('visibilitychange', () => { if (!timer) return; if (document.hidden) timer.pause(); else if (!paused) timer.resume(); });

  const begin = () => {
    if (!phoneOnly.matches) return;
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); start(); } }, { threshold: 0.2 });
      io.observe(frame);
    } else start();
  };
  begin();
  if (phoneOnly.addEventListener) phoneOnly.addEventListener('change', begin);
})();
