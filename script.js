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

  /* ---------- Red particle glow background ---------- */
  var canvas = document.getElementById('particles');
  var ctx = canvas.getContext('2d');
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var W = 0, H = 0, dots = [];

  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var count = Math.max(28, Math.min(70, Math.round(W / 22)));
    dots = [];
    for (var i = 0; i < count; i++) {
      dots.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: 1.5 + Math.pow(Math.random(), 3) * 16,
        vy: 0.08 + Math.random() * 0.35,
        vx: (Math.random() - 0.5) * 0.15,
        a: 0.25 + Math.random() * 0.6
      });
    }
    draw();
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < dots.length; i++) {
      var d = dots[i];
      var g = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r * 2.6);
      g.addColorStop(0, 'rgba(255,42,60,' + d.a + ')');
      g.addColorStop(0.35, 'rgba(255,42,60,' + d.a * 0.45 + ')');
      g.addColorStop(1, 'rgba(255,42,60,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r * 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function step() {
    for (var i = 0; i < dots.length; i++) {
      var d = dots[i];
      d.y -= d.vy; d.x += d.vx;
      if (d.y < -d.r * 3) { d.y = H + d.r * 3; d.x = Math.random() * W; }
      if (d.x < -50) d.x = W + 50;
      if (d.x > W + 50) d.x = -50;
    }
    draw();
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
    seed = 11;
    heroW = hero.offsetWidth; heroH = hero.offsetHeight;
    var small = window.innerWidth < 760;
    var cols = small ? 3 : 5, rows = small ? 4 : 3;
    var pts = [];
    for (var r = 0; r <= rows; r++) {
      pts[r] = [];
      for (var c = 0; c <= cols; c++) {
        var x = c / cols, y = r / rows;
        var jx = (c > 0 && c < cols) ? (rnd() - 0.5) * 0.7 / cols : 0;
        var jy = (r > 0 && r < rows) ? (rnd() - 0.5) * 0.7 / rows : 0;
        if (c === 0 || c === cols) jy = (r > 0 && r < rows) ? (rnd() - 0.5) * 0.5 / rows : 0;
        if (r === 0 || r === rows) jx = (c > 0 && c < cols) ? (rnd() - 0.5) * 0.5 / cols : 0;
        pts[r][c] = [x + jx, y + jy];
      }
    }
    var tris = [];
    for (var rr = 0; rr < rows; rr++) {
      for (var cc = 0; cc < cols; cc++) {
        var a = pts[rr][cc], b = pts[rr][cc + 1], d = pts[rr + 1][cc], e = pts[rr + 1][cc + 1];
        if ((rr + cc) % 2 === 0) { tris.push([a, b, e]); tris.push([a, e, d]); }
        else { tris.push([a, b, d]); tris.push([b, e, d]); }
      }
    }
    var impact = [0.66, 0.36];
    tris.forEach(function (t) {
      var cx = (t[0][0] + t[1][0] + t[2][0]) / 3;
      var cy = (t[0][1] + t[1][1] + t[2][1]) / 3;
      var dx = cx - impact[0], dy = cy - impact[1];
      var dist = Math.sqrt(dx * dx + dy * dy) || 0.01;
      var nx = dx / dist, ny = dy / dist;
      var power = 0.6 + rnd() * 0.8;
      var wrap = document.createElement('div');
      wrap.className = 'piece';
      var inner = document.createElement('div');
      inner.className = 'piece-in';
      inner.style.setProperty('--ang', Math.round(rnd() * 360) + 'deg');
      inner.style.clipPath = 'polygon(' + t.map(function (p) { return (p[0] * 100).toFixed(2) + '% ' + (p[1] * 100).toFixed(2) + '%'; }).join(',') + ')';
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
      pieces.push({
        el: wrap,
        tx: nx * (160 + 520 * power) * (small ? 0.5 : 1),
        ty: ny * (80 + 260 * power) + (260 + rnd() * 520) * (small ? 0.6 : 1),
        tz: (rnd() - 0.35) * 520,
        rx: (rnd() - 0.5) * 80,
        ry: (rnd() - 0.5) * 80,
        rz: (rnd() - 0.5) * 70,
        delay: 0.02 + dist * 0.22
      });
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
      var e = t * t;
      var op = 1 - smooth((t - 0.45) / 0.55);
      pc.el.style.opacity = op.toFixed(3);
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
