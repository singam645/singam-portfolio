(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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

  /* ---------- Active nav link ---------- */
  var navAnchors = Array.prototype.slice.call(links.querySelectorAll('a'));
  if ('IntersectionObserver' in window) {
    var secObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          navAnchors.forEach(function (a) {
            a.classList.toggle('active', a.getAttribute('href') === '#' + en.target.id);
          });
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ['projects', 'about', 'services', 'skills', 'contact'].forEach(function (id) {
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
  document.documentElement.addEventListener('mouseleave', function () { ptr.x = ptr.y = -9999; ptr.tx = ptr.ty = 0; });

  /* ---------- Red particle glow background (reacts to the cursor) ---------- */
  var canvas = document.getElementById('particles');
  var ctx = canvas.getContext('2d');
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var W = 0, H = 0, dots = [];

  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var count = Math.max(34, Math.min(80, Math.round(W / 20)));
    dots = [];
    for (var i = 0; i < count; i++) {
      var z = 0.3 + Math.random() * 1.1;           // depth: bigger z = closer to the viewer
      dots.push({
        x: Math.random() * W,
        y: Math.random() * H,
        z: z,
        r: (1.2 + Math.pow(Math.random(), 3) * 15) * (0.6 + z * 0.5),
        vy: (0.06 + Math.random() * 0.3) * z,
        vx: (Math.random() - 0.5) * 0.14,
        px: 0, py: 0,                               // push from the cursor
        ph: Math.random() * 6.28,
        a: 0.25 + Math.random() * 0.6
      });
    }
    draw(0);
  }

  function draw(t) {
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < dots.length; i++) {
      var d = dots[i];
      var x = d.x + d.px - ptr.cx * 26 * d.z;
      var y = d.y + d.py - ptr.cy * 18 * d.z;
      var dx = x - ptr.x, dy = y - ptr.y;
      var near = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / 220);
      var tw = 0.82 + 0.18 * Math.sin(t * 0.0016 + d.ph);
      var al = Math.min(1, d.a * tw + near * 0.55);
      var rr = d.r * (1 + near * 0.6) * 2.6;
      var g = ctx.createRadialGradient(x, y, 0, x, y, rr);
      g.addColorStop(0, 'rgba(255,42,60,' + al + ')');
      g.addColorStop(0.35, 'rgba(255,42,60,' + al * 0.45 + ')');
      g.addColorStop(1, 'rgba(255,42,60,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, rr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  function step(t) {
    ptr.cx += (ptr.tx - ptr.cx) * 0.06;
    ptr.cy += (ptr.ty - ptr.cy) * 0.06;
    for (var i = 0; i < dots.length; i++) {
      var d = dots[i];
      d.y -= d.vy; d.x += d.vx;
      // gentle push away from the cursor, then spring back
      var dx = d.x + d.px - ptr.x, dy = d.y + d.py - ptr.y;
      var dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 170 && dist > 0.1) {
        var f = (1 - dist / 170) * 2.2;
        d.px += (dx / dist) * f; d.py += (dy / dist) * f;
      }
      d.px *= 0.96; d.py *= 0.96;
      if (d.y < -d.r * 3) { d.y = H + d.r * 3; d.x = Math.random() * W; }
      if (d.x < -50) d.x = W + 50;
      if (d.x > W + 50) d.x = -50;
    }
    draw(t);
    if (!document.hidden) requestAnimationFrame(step);
  }

  resize();
  var rt;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(resize, 150); });
  if (!reduce) {
    requestAnimationFrame(step);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) requestAnimationFrame(step); });
  }

  /* ---------- Glass shatter on scroll + cursor cracks ---------- */
  var stage = document.getElementById('hero-stage');
  var hero = document.getElementById('hero');
  var shatter = document.getElementById('shatter');
  var fx = document.getElementById('hero-fx');

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  var seed = 11;
  function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }

  var pieces = [];
  var heroW = 0, heroH = 0;

  function buildShatter() {
    shatter.innerHTML = '';
    pieces = [];
    heroW = hero.offsetWidth; heroH = hero.offsetHeight;
    var small = window.innerWidth < 760;
    var k = small ? 0.55 : 1;
    // Five big glass slabs. Points are fractions of the hero box.
    var V = {
      1: [0, 0], 2: [0.46, 0], 3: [0.78, 0], 4: [1, 0], 5: [1, 0.66], 6: [1, 1],
      7: [0.55, 1], 8: [0, 1], 9: [0, 0.42], 10: [0.30, 0.55], 11: [0.62, 0.50], 12: [0.48, 0.80]
    };
    var defs = [
      { v: [1, 2, 10, 9],         tx: -170, ty: -90,  tz: 150, rx: 16,  ry: -30, rz: -7, delay: 0.00, ang: 120 },
      { v: [2, 3, 11, 10],        tx: 10,   ty: -150, tz: 280, rx: 24,  ry: 12,  rz: 5,  delay: 0.04, ang: 160 },
      { v: [3, 4, 5, 11],         tx: 210,  ty: -70,  tz: 130, rx: 14,  ry: 34,  rz: 9,  delay: 0.08, ang: 200 },
      { v: [9, 10, 12, 7, 8],     tx: -130, ty: 170,  tz: -90, rx: -22, ry: -22, rz: 6,  delay: 0.06, ang: 70 },
      { v: [10, 11, 5, 6, 7, 12], tx: 160,  ty: 190,  tz: -60, rx: -16, ry: 26,  rz: -6, delay: 0.10, ang: 300 }
    ];
    defs.forEach(function (d) {
      var poly = d.v.map(function (i) { return V[i]; });
      var cx = 0, cy = 0;
      poly.forEach(function (pt) { cx += pt[0]; cy += pt[1]; });
      cx /= poly.length; cy /= poly.length;
      var wrap = document.createElement('div');
      wrap.className = 'piece';
      var inner = document.createElement('div');
      inner.className = 'piece-in';
      inner.style.setProperty('--ang', d.ang + 'deg');
      inner.style.clipPath = 'polygon(' + poly.map(function (pt) { return (pt[0] * 100).toFixed(2) + '% ' + (pt[1] * 100).toFixed(2) + '%'; }).join(',') + ')';
      var clone = hero.cloneNode(true);
      clone.removeAttribute('id');
      clone.style.width = heroW + 'px';
      clone.style.height = heroH + 'px';
      clone.querySelectorAll('a,button').forEach(function (el) { el.removeAttribute('href'); el.tabIndex = -1; });
      clone.querySelectorAll('img').forEach(function (im) { im.removeAttribute('fetchpriority'); im.alt = ''; });
      inner.appendChild(clone);
      wrap.appendChild(inner);
      wrap.style.transformOrigin = (cx * 100).toFixed(1) + '% ' + (cy * 100).toFixed(1) + '%';
      shatter.appendChild(wrap);
      pieces.push({ el: wrap, inner: inner, tx: d.tx * k, ty: d.ty * k, tz: d.tz, rx: d.rx, ry: d.ry, rz: d.rz, delay: d.delay, ang: d.ang });
    });
    update();
  }

  var lastP = -1;
  function update() {
    if (!pieces.length) return;
    var p = clamp(window.scrollY / (heroH * 0.95), 0, 1);
    if (p === lastP) return;
    lastP = p;
    var broken = p > 0.003;
    stage.classList.toggle('broken', broken);
    shatter.classList.toggle('on', broken);
    if (!broken) return;
    shatter.style.setProperty('--edge', Math.min(p * 25, 1).toFixed(3));
    shatter.style.setProperty('--sheen', clamp(p * 4, 0, 0.9).toFixed(3));
    for (var i = 0; i < pieces.length; i++) {
      var pc = pieces[i];
      var t = smooth((p - pc.delay) / (1 - pc.delay));
      var e = Math.pow(t, 1.35);
      var op = 1 - smooth((t - 0.5) / 0.5);
      pc.el.style.opacity = op.toFixed(3);
      pc.inner.style.setProperty('--ang', (pc.ang + pc.ry * e * 3).toFixed(0) + 'deg');
      pc.el.style.transform = 'translate3d(' + (pc.tx * e).toFixed(1) + 'px,' + (pc.ty * e).toFixed(1) + 'px,' + (pc.tz * e).toFixed(1) + 'px) rotateX(' + (pc.rx * e).toFixed(1) + 'deg) rotateY(' + (pc.ry * e).toFixed(1) + 'deg) rotateZ(' + (pc.rz * e).toFixed(1) + 'deg)';
    }
  }

  if (!reduce && stage && hero && shatter) {
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () { ticking = false; update(); });
    }, { passive: true });
    var st;
    window.addEventListener('resize', function () {
      clearTimeout(st);
      st = setTimeout(function () { lastP = -1; buildShatter(); }, 200);
    });
    buildShatter();
    window.addEventListener('load', function () { lastP = -1; buildShatter(); });
  }

  /* Hero 3D tilt that follows the cursor */
  var tiltOn = !reduce && stage && window.matchMedia('(hover: hover)').matches;
  var tcx = 0, tcy = 0;
  function tiltLoop() {
    var p = clamp(window.scrollY / (heroH * 0.95 || 600), 0, 1);
    var k = 1 - clamp(p * 7, 0, 1);
    tcx += (ptr.tx - tcx) * 0.07;
    tcy += (ptr.ty - tcy) * 0.07;
    stage.style.setProperty('--rx', (-tcy * 3.4 * k).toFixed(3) + 'deg');
    stage.style.setProperty('--ry', (tcx * 5.2 * k).toFixed(3) + 'deg');
    stage.style.setProperty('--px', (tcx * k).toFixed(3));
    stage.style.setProperty('--py', (tcy * k).toFixed(3));
    // lit glass pane brightens as the cursor nears the visor side of the hero
    var r = stage.getBoundingClientRect();
    var hx = (ptr.x - r.left) / (r.width || 1), hy = (ptr.y - r.top) / (r.height || 1);
    var dd = Math.sqrt(Math.pow(hx - 0.42, 2) + Math.pow(hy - 0.3, 2));
    var lit = ptr.x < -9000 ? 0.18 : clamp(0.9 - dd * 1.3, 0.12, 0.9);
    stage.style.setProperty('--pane', lit.toFixed(3));
    requestAnimationFrame(tiltLoop);
  }
  if (tiltOn) requestAnimationFrame(tiltLoop);

  /* Cursor cracks over the hero */
  if (!reduce && fx && window.matchMedia('(hover: hover)').matches) {
    var fctx = fx.getContext('2d');
    var cracks = [];
    var lastX = -999, lastY = -999, running = false;
    function sizeFx() {
      var r = stage.getBoundingClientRect();
      fx.width = r.width * dpr; fx.height = r.height * dpr;
      fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    sizeFx();
    window.addEventListener('resize', sizeFx);
    function spawn(x, y) {
      var branches = 2 + Math.floor(Math.random() * 2);
      for (var b = 0; b < branches; b++) {
        var ang = Math.random() * Math.PI * 2;
        var pts = [[x, y]];
        var px = x, py = y;
        var segs = 4 + Math.floor(Math.random() * 4);
        for (var k = 0; k < segs; k++) {
          ang += (Math.random() - 0.5) * 0.9;
          var len = 8 + Math.random() * 16;
          px += Math.cos(ang) * len; py += Math.sin(ang) * len;
          pts.push([px, py]);
        }
        cracks.push({ pts: pts, born: performance.now() });
      }
      if (cracks.length > 40) cracks.splice(0, cracks.length - 40);
      if (!running) { running = true; requestAnimationFrame(drawFx); }
    }
    function drawFx(now) {
      var w = fx.width / dpr, h = fx.height / dpr;
      fctx.clearRect(0, 0, w, h);
      cracks = cracks.filter(function (c) { return now - c.born < 800; });
      cracks.forEach(function (c) {
        var a = 1 - (now - c.born) / 800;
        fctx.lineJoin = 'round';
        fctx.lineWidth = 2.4;
        fctx.strokeStyle = 'rgba(255,42,60,' + (a * 0.55).toFixed(2) + ')';
        fctx.beginPath();
        c.pts.forEach(function (p, i) { if (i) fctx.lineTo(p[0], p[1]); else fctx.moveTo(p[0], p[1]); });
        fctx.stroke();
        fctx.lineWidth = 0.9;
        fctx.strokeStyle = 'rgba(255,235,235,' + (a * 0.9).toFixed(2) + ')';
        fctx.stroke();
      });
      if (cracks.length) requestAnimationFrame(drawFx); else running = false;
    }
    // sparks when the cursor touches the buttons
    stage.querySelectorAll('.btn-glossy, .btn-ghost').forEach(function (b) {
      var lastB = 0;
      b.addEventListener('mousemove', function (e) {
        var now = performance.now();
        if (now - lastB < 140) return;
        lastB = now;
        var r = stage.getBoundingClientRect();
        spawn(e.clientX - r.left, e.clientY - r.top);
      });
    });

    hero.addEventListener('mousemove', function (e) {
      var r = stage.getBoundingClientRect();
      var x = e.clientX - r.left, y = e.clientY - r.top;
      hero.style.setProperty('--mx', x + 'px');
      hero.style.setProperty('--my', y + 'px');
      var dx = x - lastX, dy = y - lastY;
      if (dx * dx + dy * dy > 3600) { lastX = x; lastY = y; spawn(x, y); }
    });
  }
})();
