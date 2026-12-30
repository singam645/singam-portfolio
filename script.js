(function () {
  'use strict';
  var reduce = false; // hero glass + particles always run (the design depends on them)

  /* ---------- Mobile menu ---------- */
  var btn = document.getElementById('menu-btn');
  var links = document.getElementById('nav-links');
  function closeMenu() {
    links.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', 'Open menu');
  }
  btn.addEventListener('click', function () {
    var open = links.classList.toggle('open');
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  links.addEventListener('click', function (e) { if (e.target.tagName === 'A') closeMenu(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });

  /* ---------- Nav background once the page scrolls ---------- */
  var navEl = document.getElementById('nav');
  function navState() { navEl.classList.toggle('scrolled', window.scrollY > 40); }
  window.addEventListener('scroll', navState, { passive: true }); navState();

  /* ---------- Active nav link ---------- */
  var navAnchors = Array.prototype.slice.call(links.querySelectorAll('a'));
  if ('IntersectionObserver' in window) {
    var secObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          navAnchors.forEach(function (a) {
            a.classList.toggle('active', a.getAttribute('href') === (en.target.id === 'hero2' ? '#top' : '#' + en.target.id));
          });
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ['hero2', 'projects', 'about', 'services', 'skills', 'contact'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) secObs.observe(el);
    });
  }

  /* ---------- Scroll reveal ---------- */
  var revealEls = document.querySelectorAll('.reveal, .reveal-3d');
  if (!('IntersectionObserver' in window) || reduce) {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  } else {
    var revObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          var el = en.target;
          var sibs = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
          el.style.transitionDelay = Math.min(sibs, 5) * 90 + 'ms';
          el.classList.add('in');
          revObs.unobserve(el);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(function (el) { revObs.observe(el); });
  }

  /* ---------- Count-up stats ---------- */
  // Set data-count="108" in index.html (and the text to 0) to animate a number.
  document.querySelectorAll('[data-count]').forEach(function (el) {
    var target = parseFloat(el.getAttribute('data-count'));
    if (!target || reduce) { if (target) el.textContent = target; return; }
    var started = false;
    var obs = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting || started) return;
      started = true;
      var t0 = performance.now(), dur = 1600;
      (function tick(now) {
        var p = Math.min((now - t0) / dur, 1);
        el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(tick);
      })(t0);
      obs.disconnect();
    }, { threshold: 0.6 });
    obs.observe(el);
  });

  /* ---------- Card tilt ---------- */
  if (!reduce && window.matchMedia('(hover: hover)').matches) {
    document.querySelectorAll('.card').forEach(function (card) {
      card.addEventListener('mousemove', function (e) {
        var r = card.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5;
        var y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transitionDelay = '0ms';
        card.style.transform = 'perspective(900px) rotateY(' + x * 8 + 'deg) rotateX(' + (-y * 8) + 'deg) translateY(-4px)';
      });
      card.addEventListener('mouseleave', function () { card.style.transform = ''; });
    });
  }

  /* ---------- Contact form: opens an email draft ---------- */
  var form = document.getElementById('contact-form');
  var note = document.getElementById('form-note');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = form.elements.name.value.trim();
    var email = form.elements.email.value.trim();
    var msg = form.elements.message.value.trim();
    if (!name || !email || !msg) {
      note.textContent = 'Please fill in your name, email and message.';
      return;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      note.textContent = 'That email address does not look right.';
      return;
    }
    var subject = 'Project enquiry from ' + name;
    var body = msg + '\n\n' + name + '\n' + email;
    note.textContent = 'Opening your email app. You can also message on WhatsApp: +91 70137 73517.';
    window.location.href = 'mailto:chakrapani.visuals@gmail.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  });

  /* ---------- Shared pointer (for tilt + particles) ---------- */
  var ptr = { x: -9999, y: -9999, nx: 0, ny: 0, tx: 0, ty: 0, cx: 0, cy: 0, active: false };
  window.addEventListener('mousemove', function (e) {
    ptr.x = e.clientX; ptr.y = e.clientY;
    ptr.tx = (e.clientX / window.innerWidth - 0.5) * 2;
    ptr.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    ptr.active = true;
  }, { passive: true });
  window.addEventListener('touchmove', function (e) {        // phones: finger drag drives the particle parallax
    var t = e.touches[0]; if (!t) return;
    ptr.tx = (t.clientX / window.innerWidth - 0.5) * 2;
    ptr.ty = (t.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });
  window.addEventListener('touchend', function () { ptr.tx = ptr.ty = 0; }, { passive: true });
  document.documentElement.addEventListener('mouseleave', function () { ptr.x = ptr.y = -9999; ptr.tx = ptr.ty = 0; });

  /* ---------- Red particle glow background: a real depth field ----------
     Every particle has its own depth (z), size, glow, speed and parallax.
     Scroll down = fly toward the camera, scroll up = drift away. Depth wraps
     (fades out at one end, fades in at the other) so the field never ends.
     When scrolling stops the motion eases out and the particles hold still. */
  var canvas = document.getElementById('particles');
  var ctx = canvas.getContext('2d');
  var phone = window.matchMedia('(max-width:760px)').matches;
  var dpr = phone ? 1 : Math.min(window.devicePixelRatio || 1, 2);
  var W = 0, H = 0, dots = [];
  var Z_MIN = 0.4, Z_MAX = 1.9, Z_RANGE = Z_MAX - Z_MIN;
  var scrollV = 0, lastScrollY = window.scrollY;

  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var count = phone ? 130 : Math.max(160, Math.min(380, Math.round(W / 4.5)));
    dots = [];
    for (var i = 0; i < count; i++) {
      dots.push({
        x: (Math.random() * 2 - 1) * 1.7,            // world position, centre = 0
        y: (Math.random() * 2 - 1) * 1.7,
        z: Z_MIN + Math.random() * Z_RANGE,          // own depth
        r: 1.5 + Math.pow(Math.random(), 3) * 15,    // own size
        a: 0.3 + Math.random() * 0.6,                // own glow
        spd: 0.55 + Math.random() * 1.1,             // own scroll speed
        ease: 0.05 + Math.random() * 0.09,           // own inertia
        par: 0.5 + Math.random() * 1.2,              // own mouse parallax
        vz: 0, ph: Math.random() * 6.28
      });
    }
    draw(0);
  }

  var sprite = document.createElement('canvas');
  sprite.width = sprite.height = 128;
  (function () {
    var sc = sprite.getContext('2d');
    var g = sc.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,42,60,1)');
    g.addColorStop(0.35, 'rgba(255,42,60,0.45)');
    g.addColorStop(1, 'rgba(255,42,60,0)');
    sc.fillStyle = g; sc.fillRect(0, 0, 128, 128);
  })();

  function smooth01(t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }

  function draw(t) {
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    var cx = W / 2, cy = H / 2, half = Math.max(W, H) / 2;
    for (var i = 0; i < dots.length; i++) {
      var d = dots[i];
      var s = 1 / d.z;                                 // perspective scale
      var fade = smooth01((d.z - Z_MIN) / 0.28) * smooth01((Z_MAX - d.z) / 0.45);
      if (fade < 0.01) continue;
      var x = cx + (d.x * half) * s - ptr.cx * 55 * d.par * s;
      var y = cy + (d.y * half) * s - ptr.cy * 38 * d.par * s;
      var rr = d.r * Math.pow(s, 0.85) * 2.6;
      if (x < -rr || x > W + rr || y < -rr || y > H + rr) continue;
      var al = d.a * fade * (0.85 + 0.15 * Math.sin(t * 0.0015 + d.ph));
      ctx.globalAlpha = al > 1 ? 1 : al;
      ctx.drawImage(sprite, x - rr, y - rr, rr * 2, rr * 2);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  function step(t) {
    ptr.cx += (ptr.tx - ptr.cx) * 0.06;
    ptr.cy += (ptr.ty - ptr.cy) * 0.06;
    var dyS = window.scrollY - lastScrollY; lastScrollY = window.scrollY;
    scrollV += (dyS - scrollV) * 0.12;                // eases in and out
    if (Math.abs(scrollV) < 0.005) scrollV = 0;
    for (var i = 0; i < dots.length; i++) {
      var d = dots[i];
      // down (+) -> z shrinks -> closer to camera; up (-) -> farther away
      var target = -scrollV * d.spd * 0.0032;
      d.vz += (target - d.vz) * d.ease;
      if (Math.abs(d.vz) < 0.000002 && target === 0) d.vz = 0;
      d.z += d.vz;
      if (d.z < Z_MIN) d.z += Z_RANGE;                // wrap, continuous field
      else if (d.z > Z_MAX) d.z -= Z_RANGE;
    }
    draw(t);
    if (!document.hidden) requestAnimationFrame(step);
  }

  resize();
  var rt;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(resize, 150); });
  if (window.__glOK) { canvas.style.display = 'none'; }
  if (!reduce && !window.__glOK) {
    requestAnimationFrame(step);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { lastScrollY = window.scrollY; requestAnimationFrame(step); } });
  }

})();
