// Builds the calm landing pages, one per flavour, from one template.
//   node website-tools/landing.js        -> writes docs/start.html (+ any flavours under docs/for/)
// Each flavour only changes words and screenshots. Only claim what Kronara really does today.
const fs = require('fs');
const path = require('path');
const DOCS = path.join(__dirname, '..', 'docs');

const ICON_VIDEO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 10l4.55-2.28A1 1 0 0 1 21 8.62v6.76a1 1 0 0 1-1.45.9L15 14"/><rect x="3" y="6" width="12" height="12" rx="2"/></svg>';
const ICON_CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

const flavours = [
  {
    out: 'start.html',
    url: 'https://kronara.app/start',
    title: 'Kronara: Studio Software for Fitness & Dance Studios',
    desc: 'Booking, memberships, staff, payroll prep and your website in one calm system. Built by a studio owner to run his own three locations. $150 CAD a month.',
    h1: 'You run the studio. <span>We&rsquo;ll run the rest.</span>',
    lede: 'Booking, memberships, your team, pay and your website in one system, built by a studio owner to run his own three locations.',
    heroImg: '/assets/screenshots/mobile-app-dark.webp',
    heroAlt: 'The Kronara member app: home screen, drop-in class list with spots left, and the member community feed',
    rows: [
      {
        h: 'Your whole schedule, in one view',
        p: 'Drop-ins, multi-week courses, privates and workshops live side by side. Change a class and everyone booked hears about it.',
        li: ['Courses and drop-ins on one calendar', 'Waitlists that fill the spot on their own', 'Memberships and class packs that count themselves'],
        img: '/assets/screenshots/booking-schedule-dark.webp',
        alt: 'The Kronara staff schedule: a month of classes colour-coded by type',
      },
      {
        h: 'Staff schedules that build themselves',
        p: 'No more chasing everyone&rsquo;s availability in a group chat and piecing next month together by hand. Hours of admin, back.',
        li: ['Staff keep their availability up to date, from the app or their own calendar', 'A draft schedule from who&rsquo;s free, what they love teaching and the hours they want. You approve it', 'Shift swaps and fair weekend rotations without the texts', 'Hours and class pay add up for payroll as they go'],
        img: '/assets/screenshots/staff-shifts-dark.webp',
        alt: 'The Kronara staff shifts page with open shifts to claim',
      },
      {
        h: 'One link in your bio that books',
        p: 'Front Door replaces Linktree. People from Instagram see your next classes with spots left, and one tap books.',
        li: ['Live classes, passes, gift cards and parties', 'Questions answered on the spot', 'Every tap counted, plus a QR code for the front desk'],
        img: '/assets/images/front-door-kronara-full.png',
        alt: 'Front Door for an example studio: a Boxing Day sale with a promo code, next classes with spots left, first class and pass offers, class types, events, privates, parties, gift cards, shop, ask a question, instructors, a custom link and newsletter sign-up',
        scroll: true,
      },
    ],
  },
  // Spin / cycling (Jud, 2026-12-30). Niche pages live under /for/.
  // Pick your bike is lib/spots.js in aradia-time (on for the spin type).
  // Real screenshots from spin-demo.kronara.app in Kronara Gold dark (2026-12-30).
  {
    out: 'for/spin-studios.html',
    url: 'https://kronara.app/for/spin-studios',
    title: 'Kronara: Spin &amp; Cycling Studio Software',
    desc: 'Riders pick their bike when they book. Memberships, class packs, instructor schedules and payroll prep in one system, built by a studio owner. $150 CAD a month.',
    h1: 'Fill every bike. <span>Skip the admin.</span>',
    lede: 'Booking with bike selection, memberships and class packs, your instructors and their pay, all in one system built by a studio owner to run his own three locations.',
    heroImg: '/assets/screenshots/spin-dashboard-dark.webp',
    heroAlt: 'The Kronara booking dashboard for a spin studio: today&rsquo;s rides with bikes booked, two of them full, and new riders this week',
    rows: [
      {
        h: 'Riders pick their bike when they book',
        p: 'Lay out your room bike by bike. Riders tap a free bike as they book, or Kronara saves them the one they had last time. Instructors see every bike number on the roster.',
        li: ['Your room&rsquo;s real layout, numbered your way', 'Their usual bike, kept for them when it&rsquo;s free', 'Mark a bike out of service and it&rsquo;s never handed out', 'Staff can move riders to another bike in a tap'],
        img: '/assets/screenshots/spin-bike-map-dark.webp',
        alt: 'Picking a bike in Kronara: the staff bike map with each rider&rsquo;s name on their bike, and a rider&rsquo;s phone showing &ldquo;You&rsquo;re on Bike 3&rdquo; with the free bikes to switch to',
      },
      {
        h: 'Instructor schedules that build themselves',
        p: 'No more chasing everyone&rsquo;s availability in a group chat to cover the 6 am ride. Instructors post the shifts they can&rsquo;t make, and someone else picks them up.',
        li: ['Instructors keep their availability up to date, from the app or their own calendar', 'A draft schedule from who&rsquo;s free and the rides they want. You approve it', 'Cover requests and swaps without the texts'],
        img: '/assets/screenshots/spin-shifts-dark.webp',
        alt: 'The Kronara shift board: a month of rides instructors have posted for cover, ready for someone to pick up',
      },
      {
        h: 'Instructor pay, added up for you',
        p: 'Every ride an instructor teaches counts toward their pay as it happens, so pay day is a review, not an afternoon with a spreadsheet.',
        li: ['Hours and class pay for each pay period', 'Corrections and flags before you send it', 'A report ready for your payroll'],
        img: '/assets/screenshots/spin-payroll-dark.webp',
        alt: 'The Kronara payroll page: a pay period calendar with hours and pay for each day, and each instructor&rsquo;s shifts, hours and total',
      },
    ],
    closeH: 'See it with a ride schedule like yours.',
    closeP: 'Book a free video call and we&rsquo;ll walk you through Kronara set up for a spin studio.',
  },
];

function rowHtml(r, i) {
  const fig = r.scroll
    ? `<figure class="rise"><div class="ps-wrap">
            <div class="phone-scroll"><div class="ps-view" tabindex="0" role="region" aria-label="Front Door example. Scroll to see every item a studio can add."><img src="/assets/images/front-door-kronara-full.png" alt="${r.alt}" width="780" height="4040" loading="lazy" decoding="async"></div></div>
            <span class="ps-hint"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg>Scroll to see everything you can add</span>
          </div></figure>`
    : `<figure class="rise${r.phone ? ' phone' : ''}"><img src="${r.img}" alt="${r.alt}" loading="lazy" decoding="async"></figure>`;
  const copy = `<div class="copy">
          <h2>${r.h}</h2>
          <p>${r.p}</p>
          <ul>${r.li.map(x => `<li>${ICON_CHECK}<span>${x}</span></li>`).join('')}</ul>
        </div>`;
  return `      <section class="row${i % 2 ? ' flip' : ''}">
        ${copy}
        ${fig}
      </section>`;
}

function page(f) {
  const ld = {
    '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: 'Kronara', applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web, iOS, Android', description: f.desc, url: f.url,
    offers: { '@type': 'Offer', price: '150', priceCurrency: 'CAD' },
  };
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${f.title}</title>
  <meta name="description" content="${f.desc}">
  <meta name="theme-color" content="#0A0A0A">
  <link rel="canonical" href="${f.url}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${f.title}">
  <meta property="og:description" content="${f.desc}">
  <meta property="og:url" content="${f.url}">
  <meta property="og:image" content="https://kronara.app/assets/og-image.jpg">
  <link rel="icon" href="/favicon.ico" sizes="any">
  <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/landing/landing.css">
  <link rel="stylesheet" href="/assets/phone-scroll.css">
  <script>document.documentElement.classList.add('js')</script>
  <script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body>
  <header class="top">
    <div class="wrap">
      <a href="/" aria-label="Kronara home"><img src="/assets/images/logo-customos.png" alt="Kronara"></a>
      <a class="btn btn-gold btn-small" href="/book">${ICON_VIDEO}Book a free call</a>
    </div>
  </header>

  <main>
    <section class="hero">
      <div class="wrap">
        <h1>${f.h1}</h1>
        <p class="lede">${f.lede}</p>
        <div class="actions">
          <a class="btn btn-gold" href="/book">${ICON_VIDEO}Book a free video call</a>
          <a class="link-quiet" href="/#features">See everything it does</a>
        </div>
        <p class="note">A real person shows you around. No pressure, no credit card.</p>
      </div>
      <div class="shot-hero rise"><img src="${f.heroImg}" alt="${f.heroAlt}" width="1920" height="1080" fetchpriority="high"></div>
    </section>

    <div class="rows wrap">
${f.rows.map(rowHtml).join('\n')}
    </div>

    <section class="proof">
      <div class="wrap">
        <blockquote>
          <p>&ldquo;Before Kronara, at Aradia, we spent <b>15+ hours a week</b> on these tasks alone.&rdquo;</p>
          <footer><strong>Jud Beasley</strong>, owner of Aradia Fitness for 15 years &middot; Edmonton, St. Albert and Spruce Grove</footer>
        </blockquote>
      </div>
    </section>

    <section class="price">
      <div class="wrap">
        <div class="box">
          <div class="amount">$150<small>CAD / month</small></div>
          <p class="what">Everything included, with unlimited staff. Extra locations are $50 a month each. Setup is a one-time fee, and we do the work.</p>
          <p class="guarantee">If Kronara doesn&rsquo;t save you at least what you pay us over your first six months, we refund all of it, setup included.</p>
        </div>
      </div>
    </section>

    <section class="close">
      <div class="wrap">
        <h2>${f.closeH || 'See it with a schedule like yours.'}</h2>
        <p>${f.closeP || 'Book a free video call and we&rsquo;ll walk you through Kronara set up for a studio like yours.'}</p>
        <a class="btn btn-gold" href="/book">${ICON_VIDEO}Book a free video call</a>
      </div>
    </section>
  </main>

  <footer class="foot">
    <div class="wrap">
      <span>&copy; 2026 Kronara, operated by 1569534 Alberta Ltd.</span>
      <nav aria-label="Footer"><a href="/">Home</a><a href="/blog/">Blog</a><a href="/security">Security</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/support">Support</a></nav>
    </div>
  </footer>

  <script src="/assets/ref.js"></script>
  <script src="/assets/phone-scroll.js" defer></script>
  <script>
    (function () {
      var top = document.querySelector('.top');
      var onScroll = function () { top.classList.toggle('scrolled', window.scrollY > 8); };
      window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
      var els = document.querySelectorAll('.rise');
      if (!('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('in'); }); return; }
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
      }, { rootMargin: '0px 0px -10% 0px' });
      els.forEach(function (e) { io.observe(e); });
    })();
  </script>
</body>
</html>
`;
}

for (const f of flavours) {
  const file = path.join(DOCS, f.out);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, page(f).replace(/\r?\n/g, '\r\n'));
  console.log('wrote', path.relative(DOCS, file));
}
