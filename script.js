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

  /* ---------- Red particle glow background (reacts to cursor + scroll) ---------- */
  var canvas = document.getElementById('particles');
  var ctx = canvas.getContext('2d');
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var W = 0, H = 0, dots = [], embers = [];
  var scrollV = 0, lastScrollY = window.scrollY;

  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var base = Math.max(40, Math.min(90, Math.round(W / 18)));
    dots = [];
    for (var i = 0; i < base; i++) {
      var layer = i % 6 === 0 ? 2 : (i % 3 === 0 ? 1 : 0); // 0 far, 1 mid, 2 near bokeh
      var z = layer === 2 ? 1.5 + Math.random() * 0.6 : (layer === 1 ? 0.9 + Math.random() * 0.4 : 0.35 + Math.random() * 0.4);
      var r = layer === 2 ? 18 + Math.random() * 26 : (layer === 1 ? 4 + Math.random() * 8 : 1.2 + Math.random() * 2.6);
      dots.push({
        x: Math.random() * W, y: Math.random() * H, z: z, layer: layer, r: r,
        vy: (0.05 + Math.random() * 0.28) * z, vx: (Math.random() - 0.5) * 0.18,
        px: 0, py: 0, ph: Math.random() * 6.28,
        a: layer === 2 ? 0.22 + Math.random() * 0.2 : 0.3 + Math.random() * 0.6
      });
    }
    draw(0);
  }

  function draw(t) {
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    var i, d;
    for (i = 0; i < dots.length; i++) {
      d = dots[i];
      var x = d.x + d.px - ptr.cx * 46 * d.z;
      var y = d.y + d.py - ptr.cy * 32 * d.z;
      var dx = x - ptr.x, dy = y - ptr.y;
      var near = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / 260);
      var tw = 0.8 + 0.2 * Math.sin(t * 0.0017 + d.ph);
      var al = Math.min(1, d.a * tw + near * 0.6);
      var rr = d.r * (1 + near * 0.7) * (d.layer === 2 ? 1.6 : 2.6);
      var stretch = Math.min(Math.abs(scrollV) * d.z * 0.05, 1.6);
      var g = ctx.createRadialGradient(x, y, 0, x, y, rr);
      g.addColorStop(0, 'rgba(255,48,64,' + al + ')');
      g.addColorStop(0.4, 'rgba(255,42,60,' + al * 0.42 + ')');
      g.addColorStop(1, 'rgba(255,42,60,0)');
      ctx.fillStyle = g;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, 1 + stretch);
      ctx.beginPath();
      ctx.arc(0, 0, rr, 0, Math.PI * 2);
      ctx.fill();
      if (d.layer === 2) {                       // bokeh ring on the big ones
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = 'rgba(255,120,130,' + (al * 0.55) + ')';
        ctx.beginPath(); ctx.arc(0, 0, d.r * 0.9, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    }
    // sparks thrown off by the cursor
    for (i = 0; i < embers.length; i++) {
      var e = embers[i];
      var life = 1 - (t - e.born) / e.ttl;
      if (life <= 0) continue;
      ctx.strokeStyle = 'rgba(255,' + (120 + 100 * life) + ',' + (110 + 90 * life) + ',' + (life * 0.95) + ')';
      ctx.lineWidth = 1.4 * life + 0.4;
      ctx.beginPath();
      ctx.moveTo(e.x, e.y);
      ctx.lineTo(e.x - e.vx * 4, e.y - e.vy * 4);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  var lastEmX = -9999, lastEmY = -9999;
  function emit(t) {
    if (ptr.x < -9000) return;
    var dx = ptr.x - lastEmX, dy = ptr.y - lastEmY;
    if (dx * dx + dy * dy < 400) return;
    lastEmX = ptr.x; lastEmY = ptr.y;
    for (var k = 0; k < 3; k++) {
      embers.push({
        x: ptr.x + (Math.random() - 0.5) * 8, y: ptr.y + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 3 - dx * 0.04, vy: -0.6 - Math.random() * 2.2 - dy * 0.04,
        born: t, ttl: 500 + Math.random() * 600
      });
    }
    if (embers.length > 90) embers.splice(0, embers.length - 90);
  }

  function step(t) {
    ptr.cx += (ptr.tx - ptr.cx) * 0.06;
    ptr.cy += (ptr.ty - ptr.cy) * 0.06;
    var dyS = window.scrollY - lastScrollY; lastScrollY = window.scrollY;
    scrollV += (dyS - scrollV) * 0.18;
    emit(t);
    var i, d;
    for (i = 0; i < dots.length; i++) {
      d = dots[i];
      d.y -= d.vy + scrollV * d.z * 0.35; d.x += d.vx;
      var dx = d.x + d.px - ptr.x, dy = d.y + d.py - ptr.y;
      var dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 260 && dist > 0.1) {
        var f = Math.pow(1 - dist / 260, 1.5) * 5.5 * (d.layer === 2 ? 0.4 : 1);
        d.px += (dx / dist) * f; d.py += (dy / dist) * f;
      }
      d.px *= 0.955; d.py *= 0.955;
      var m = d.r * 3;
      if (d.y < -m) { d.y = H + m; d.x = Math.random() * W; }
      if (d.y > H + m) { d.y = -m; d.x = Math.random() * W; }
      if (d.x < -50) d.x = W + 50;
      if (d.x > W + 50) d.x = -50;
    }
    for (i = embers.length - 1; i >= 0; i--) {
      var em = embers[i];
      if (t - em.born > em.ttl) { embers.splice(i, 1); continue; }
      em.x += em.vx; em.y += em.vy; em.vy += 0.02;
    }
    draw(t);
    if (!document.hidden) requestAnimationFrame(step);
  }

  resize();
  var rt;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(resize, 150); });
  if (!reduce) {
    requestAnimationFrame(step);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { lastScrollY = window.scrollY; requestAnimationFrame(step); } });
  }

  /* ---------- Glass pieces: shared geometry, bevel + hover lighting ---------- */
  var GV = {
    1: [0, 0], 2: [0.46, 0], 3: [0.78, 0], 4: [1, 0], 5: [1, 0.66], 6: [1, 1],
    7: [0.55, 1], 8: [0, 1], 9: [0, 0.42], 10: [0.30, 0.55], 11: [0.62, 0.50], 12: [0.48, 0.80]
  };
  var GP = [[1, 2, 10, 9], [2, 3, 11, 10], [3, 4, 5, 11], [9, 10, 12, 7, 8], [10, 11, 5, 6, 7, 12]];
  var glassPolys = [];
  var lit = [0, 0, 0, 0, 0], lpx = [0, 0, 0, 0, 0], lpy = [0, 0, 0, 0, 0];
  var SVGNS = 'http://www.w3.org/2000/svg';

  function polyStr(pts) { return 'polygon(' + pts.map(function (q) { return q[0].toFixed(1) + 'px ' + q[1].toFixed(1) + 'px'; }).join(',') + ')'; }
  function svgEl(name, attrs) {
    var el = document.createElementNS(SVGNS, name);
    for (var k in attrs) el.setAttribute(k, attrs[k]);
    return el;
  }

  function buildGlass() {
    var hero = document.getElementById('hero');
    if (!hero) return;
    var old = hero.querySelector('.glass-layer');
    if (old) old.remove();
    var w = hero.offsetWidth, h = hero.offsetHeight;
    var layer = document.createElement('div');
    layer.className = 'glass-layer';
    layer.setAttribute('aria-hidden', 'true');
    var svg = svgEl('svg', { viewBox: '0 0 ' + w + ' ' + h, width: w, height: h, 'class': 'glass-bevel' });
    var defs = svgEl('defs', {});
    svg.appendChild(defs);
    glassPolys = [];
    GP.forEach(function (ids, i) {
      var pts = ids.map(function (id) { return [GV[id][0] * w, GV[id][1] * h]; });
      glassPolys.push(pts);
      var f = document.createElement('div');
      f.className = 'facet f' + (i + 1);
      f.style.clipPath = polyStr(pts);
      layer.appendChild(f);
      var cp = svgEl('clipPath', { id: 'gp' + (i + 1) });
      cp.appendChild(svgEl('polygon', { points: pts.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' ') }));
      defs.appendChild(cp);
      var g = svgEl('g', { 'class': 'bev bev' + (i + 1), 'clip-path': 'url(#gp' + (i + 1) + ')' });
      var cx = 0, cy = 0;
      pts.forEach(function (q) { cx += q[0]; cy += q[1]; });
      cx /= pts.length; cy /= pts.length;
      for (var j = 0; j < pts.length; j++) {
        var a = pts[j], b = pts[(j + 1) % pts.length];
        var onBorder = (a[0] < 0.5 && b[0] < 0.5) || (a[0] > w - 0.5 && b[0] > w - 0.5) || (a[1] < 0.5 && b[1] < 0.5) || (a[1] > h - 0.5 && b[1] > h - 0.5);
        if (onBorder) continue;
        var dx = b[0] - a[0], dy = b[1] - a[1], len = Math.sqrt(dx * dx + dy * dy) || 1;
        var nx = dy / len, ny = -dx / len;
        var mx = (a[0] + b[0]) / 2 - cx, my = (a[1] + b[1]) / 2 - cy;
        if (nx * mx + ny * my < 0) { nx = -nx; ny = -ny; }
        var l = nx * -0.55 + ny * -0.83;
        var cls = l > 0.2 ? 'light' : (l < -0.2 ? 'dark' : 'mid');
        var at = { x1: a[0].toFixed(1), y1: a[1].toFixed(1), x2: b[0].toFixed(1), y2: b[1].toFixed(1) };
        g.appendChild(svgEl('line', { x1: at.x1, y1: at.y1, x2: at.x2, y2: at.y2, 'class': 'band ' + cls }));
        g.appendChild(svgEl('line', { x1: at.x1, y1: at.y1, x2: at.x2, y2: at.y2, 'class': 'edge ' + cls }));
      }
      svg.appendChild(g);
    });
    layer.appendChild(svg);
    hero.appendChild(layer);
  }

  function inPoly(pts, x, y) {
    var inside = false;
    for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      var xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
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
    buildGlass();
    var V = GV;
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

  if (hero && (reduce || !shatter)) buildGlass();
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
    // light up the glass piece under the cursor
    var hr = hero.getBoundingClientRect();
    var hx = (ptr.x - hr.left) * (heroW / (hr.width || 1));
    var hy = (ptr.y - hr.top) * (heroH / (hr.height || 1));
    for (var gi = 0; gi < glassPolys.length; gi++) {
      var inside = ptr.x > -9000 && k > 0.2 && inPoly(glassPolys[gi], hx, hy);
      lit[gi] += ((inside ? 1 : 0) - lit[gi]) * 0.14;
      if (inside) { lpx[gi] += (hx - lpx[gi]) * 0.35; lpy[gi] += (hy - lpy[gi]) * 0.35; }
      if (lit[gi] < 0.002) lit[gi] = 0;
      var n = gi + 1;
      stage.style.setProperty('--lit' + n, lit[gi].toFixed(3));
      stage.style.setProperty('--lx' + n, lpx[gi].toFixed(0) + 'px');
      stage.style.setProperty('--ly' + n, lpy[gi].toFixed(0) + 'px');
    }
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
