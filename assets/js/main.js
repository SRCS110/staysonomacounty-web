/* Stay Sonoma County · extras on top of ssr.js (contact form → CRM, analytics consent, carousel) */
(function () {
  'use strict';
  /* contact form → SRCS CRM */
  var form = document.getElementById('contactForm');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var status = form.querySelector('.form-status');
      var btn = form.querySelector('button[type="submit"]');
      status.className = 'form-status';
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var data = {};
      new FormData(form).forEach(function (v, k) { data[k] = typeof v === 'string' ? v.trim() : v; });
      data.site = 'stay-sonoma-county';
      data.page_url = location.href;
      btn.disabled = true; status.textContent = 'Sending…';
      fetch(form.dataset.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (res) {
          if (!res.ok) throw new Error(res.j.error || 'Something went wrong.');
          form.reset();
          status.classList.add('ok');
          status.textContent = 'Thank you. We have your message and will reply by email soon.';
          if (window.gtag) window.gtag('event', 'generate_lead', { method: 'contact_form' });
        })
        .catch(function (err) { status.classList.add('err'); status.textContent = err.message + ' Please try again in a moment.'; })
        .finally(function () { btn.disabled = false; });
    });
  }

  /* analytics consent (GA4 loads only after Accept, and only when an ID is set) */
  var GA_ID = document.documentElement.getAttribute('data-ga') || '';
  var KEY = 'ssc-consent';
  function store(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  function read() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function loadGA() {
    if (!GA_ID || window.gtag) return;
    var s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_ID);
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date()); window.gtag('config', GA_ID, { anonymize_ip: true });
  }
  var banner = document.getElementById('consent');
  if (GA_ID && banner) {
    var c = read();
    if (c === 'yes') loadGA(); else if (!c) banner.hidden = false;
    banner.querySelector('[data-consent="yes"]').addEventListener('click', function () { store('yes'); banner.hidden = true; loadGA(); });
    banner.querySelector('[data-consent="no"]').addEventListener('click', function () { store('no'); banner.hidden = true; });
  }
  var prefs = document.getElementById('cookiePrefs');
  if (prefs) prefs.addEventListener('click', function () { if (banner && GA_ID) banner.hidden = false; });
})();

/* carousel: native scroll-snap + prev/next + bar dots */
(function () {
  document.querySelectorAll('[data-carousel]').forEach(function (root) {
    var track = root.querySelector('[data-carousel-track]');
    var slides = Array.prototype.slice.call(track.querySelectorAll('.slide'));
    var section = root.closest('section') || document;
    var prev = section.querySelector('[data-carousel-prev]');
    var next = section.querySelector('[data-carousel-next]');
    var dotsWrap = root.querySelector('[data-carousel-dots]');
    if (!slides.length) return;
    var dots = slides.map(function () { var d = document.createElement('span'); dotsWrap.appendChild(d); return d; });
    function current() {
      var x = track.scrollLeft, best = 0, bestD = Infinity;
      var pad = parseFloat(getComputedStyle(track).scrollPaddingLeft) || 0;
      slides.forEach(function (s, i) { var d = Math.abs(s.offsetLeft - track.offsetLeft - pad - x); if (d < bestD) { bestD = d; best = i; } });
      return best;
    }
    function go(i) {
      i = Math.max(0, Math.min(slides.length - 1, i));
      var pad = parseFloat(getComputedStyle(track).scrollPaddingLeft) || 0;
      track.scrollTo({ left: Math.max(0, slides[i].offsetLeft - track.offsetLeft - pad), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
    function update() {
      var i = current();
      dots.forEach(function (d, j) { d.classList.toggle('on', j === i); });
      if (prev) prev.disabled = i === 0;
      if (next) next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
    }
    if (prev) prev.addEventListener('click', function () { go(current() - 1); });
    if (next) next.addEventListener('click', function () { go(current() + 1); });
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(current() + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(current() - 1); }
    });
    var t; track.addEventListener('scroll', function () { clearTimeout(t); t = setTimeout(update, 60); }, { passive: true });
    window.addEventListener('resize', update);
    update();
  });
})();
