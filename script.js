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
  var glassPolys = [], GVp = null, photoMode = false, breakH = 600;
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
    var w = hero.offsetWidth, H = hero.offsetHeight, h = H;
    var ph = hero.querySelector('.hero-photo');
    var photoOnly = window.innerWidth <= 760 && ph && ph.offsetHeight && ph.offsetHeight < H - 40;
    photoMode = !!photoOnly;
    if (photoOnly) h = ph.offsetHeight;          // phone: glass lives on the photo card only
    var frac = h / H;
    GVp = {};
    for (var vk in GV) GVp[vk] = [GV[vk][0], GV[vk][1] >= 1 ? 1 : GV[vk][1] * frac];
    var layer = document.createElement('div');
    layer.className = 'glass-layer';
    if (photoOnly) layer.style.height = h + 'px';
    layer.setAttribute('aria-hidden', 'true');
    var svg = svgEl('svg', { viewBox: '0 0 ' + w + ' ' + H, width: w, height: H, 'class': 'glass-bevel' });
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
    shatter.classList.toggle('lite', small);
    buildGlass();
    var V = photoMode ? GV : (GVp || GV);
    var geomH = photoMode ? hero.querySelector('.hero-photo').offsetHeight : heroH;
    breakH = geomH;
    stage.classList.toggle('photo-break', photoMode);
    var defs = [
      { v: [1, 2, 10, 9],         tx: -170, ty: -90,  tz: 150, rx: 16,  ry: -30, rz: -7, delay: 0.00, ang: 120 },
      { v: [2, 3, 11, 10],        tx: 10,   ty: -150, tz: 280, rx: 24,  ry: 12,  rz: 5,  delay: 0.04, ang: 160 },
      { v: [3, 4, 5, 11],         tx: 210,  ty: -70,  tz: 130, rx: 14,  ry: 34,  rz: 9,  delay: 0.08, ang: 200 },
      { v: [9, 10, 12, 7, 8],     tx: -130, ty: 170,  tz: -90, rx: -22, ry: -22, rz: 6,  delay: 0.06, ang: 70 },
      { v: [10, 11, 5, 6, 7, 12], tx: 160,  ty: 190,  tz: -60, rx: -16, ry: 26,  rz: -6, delay: 0.10, ang: 300 }
    ];
    defs.forEach(function (d) {
      var poly = d.v.map(function (i) { return V[i]; });
      // each piece only occupies its own bounding box (much less GPU memory on phones)
      var pp = poly.map(function (pt) { return [pt[0] * heroW, pt[1] * geomH]; });
      var minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9;
      pp.forEach(function (q) { minx = Math.min(minx, q[0]); miny = Math.min(miny, q[1]); maxx = Math.max(maxx, q[0]); maxy = Math.max(maxy, q[1]); });
      minx = Math.floor(minx); miny = Math.floor(miny); maxx = Math.ceil(maxx); maxy = Math.ceil(maxy);
      var cx = 0, cy = 0;
      pp.forEach(function (q) { cx += q[0] - minx; cy += q[1] - miny; });
      cx /= pp.length; cy /= pp.length;
      var wrap = document.createElement('div');
      wrap.className = 'piece';
      wrap.style.cssText = 'left:' + minx + 'px;top:' + miny + 'px;width:' + (maxx - minx) + 'px;height:' + (maxy - miny) + 'px;inset:auto;left:' + minx + 'px;top:' + miny + 'px';
      var inner = document.createElement('div');
      inner.className = 'piece-in';
      inner.style.setProperty('--ang', d.ang + 'deg');
      inner.style.clipPath = 'polygon(' + pp.map(function (q) { return (q[0] - minx).toFixed(1) + 'px ' + (q[1] - miny).toFixed(1) + 'px'; }).join(',') + ')';
      var clone = hero.cloneNode(true);
      clone.removeAttribute('id');
      clone.style.width = heroW + 'px';
      clone.style.height = geomH + 'px';
      if (photoMode) { var hc = clone.querySelector('.hero-copy'); if (hc) hc.remove(); }
      clone.style.left = (-minx) + 'px';
      clone.style.top = (-miny) + 'px';
      if (small) { var gl = clone.querySelector('.glass-layer'); if (gl) gl.remove(); }
      clone.querySelectorAll('a,button').forEach(function (el) { el.removeAttribute('href'); el.tabIndex = -1; });
      clone.querySelectorAll('img').forEach(function (im) { im.removeAttribute('fetchpriority'); im.alt = ''; });
      inner.appendChild(clone);
      wrap.appendChild(inner);
      wrap.style.transformOrigin = cx.toFixed(1) + 'px ' + cy.toFixed(1) + 'px';
      shatter.appendChild(wrap);
      pieces.push({ el: wrap, inner: inner, tx: d.tx * k, ty: d.ty * k, tz: d.tz, rx: d.rx, ry: d.ry, rz: d.rz, delay: d.delay, ang: d.ang });
    });
    lastP = -1; pTarget = pDisp = clamp(window.scrollY / (photoMode ? breakH : heroH * 0.95), 0, 1); apply(pDisp);
  }

  var lastP = -1, pDisp = 0, pTarget = 0, driving = false;
  function update() {                       // called on scroll / rebuild: set the target
    if (!pieces.length) return;
    pTarget = clamp(window.scrollY / (photoMode ? breakH : heroH * 0.95), 0, 1);
    if (!driving) { driving = true; requestAnimationFrame(drive); }
  }
  var lastDrive = 0;
  function drive(now) {                     // eases the pieces toward the scroll, always lands exactly
    var dt = lastDrive ? Math.min(now - lastDrive, 64) : 16; lastDrive = now;
    pDisp += (pTarget - pDisp) * (1 - Math.exp(-dt / 55));
    if (Math.abs(pTarget - pDisp) < 0.004) pDisp = pTarget;
    apply(pDisp);
    if (pDisp !== pTarget) requestAnimationFrame(drive); else { driving = false; lastDrive = 0; }
  }
  function apply(p) {
    if (p === lastP) return;
    lastP = p;
    var broken = p > 0.003;
    stage.classList.toggle('broken', broken);
    shatter.classList.toggle('on', broken);
    if (!broken) {                          // fully reassembled: reset every piece
      for (var j = 0; j < pieces.length; j++) { pieces[j].el.style.transform = ''; pieces[j].el.style.opacity = ''; }
      return;
    }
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
    window.addEventListener('scroll', update, { passive: true });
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
  var _vc = {};
  function setv(n, v) { if (_vc[n] !== v) { _vc[n] = v; stage.style.setProperty(n, v); } }
  function tiltLoop() {
    var p = clamp(window.scrollY / (heroH * 0.95 || 600), 0, 1);
    var k = 1 - clamp(p * 7, 0, 1);
    tcx += (ptr.tx - tcx) * 0.07;
    tcy += (ptr.ty - tcy) * 0.07;
    setv('--rx', (-tcy * 3.4 * k).toFixed(3) + 'deg');
    setv('--ry', (tcx * 5.2 * k).toFixed(3) + 'deg');
    setv('--px', (tcx * k).toFixed(3));
    setv('--py', (tcy * k).toFixed(3));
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
      setv('--lit' + n, lit[gi].toFixed(3));
      setv('--lx' + n, lpx[gi].toFixed(0) + 'px');
      setv('--ly' + n, lpy[gi].toFixed(0) + 'px');
    }
    requestAnimationFrame(tiltLoop);
  }
  if (tiltOn) requestAnimationFrame(tiltLoop);

  /* Cursor cracks over the hero */
  if (!reduce && fx) {
    var fctx = fx.getContext('2d');
    // ---- slicing: a blade cut follows the cursor and fades ----
    var cuts = [];                       // {x1,y1,x2,y2,born}
    var lastX = null, lastY = null, running = false;
    var LIFE = 520;
    function sizeFx() {
      var r = stage.getBoundingClientRect();
      fx.width = r.width * dpr; fx.height = r.height * dpr;
      fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    sizeFx();
    window.addEventListener('resize', sizeFx);
    function addCut(x, y) {
      if (lastX !== null) {
        var dx = x - lastX, dy = y - lastY, len = Math.sqrt(dx * dx + dy * dy);
        if (len > 3) {
          // stretch the cut slightly ahead of the cursor for a sharper blade
          var ex = x + dx / len * 10, ey = y + dy / len * 10;
          cuts.push({ x1: lastX, y1: lastY, x2: ex, y2: ey, born: performance.now() });
          if (cuts.length > 60) cuts.shift();
          lastX = x; lastY = y;
          if (!running) { running = true; requestAnimationFrame(drawFx); }
        }
      } else { lastX = x; lastY = y; }
    }
    function drawFx(now) {
      var w = fx.width / dpr, h = fx.height / dpr;
      fctx.clearRect(0, 0, w, h);
      cuts = cuts.filter(function (c) { return now - c.born < LIFE; });
      fctx.lineCap = 'round';
      fctx.globalCompositeOperation = 'lighter';
      cuts.forEach(function (c) {
        var a = 1 - (now - c.born) / LIFE;
        a = a * a;
        var nx = -(c.y2 - c.y1), ny = (c.x2 - c.x1), nl = Math.sqrt(nx * nx + ny * ny) || 1;
        nx /= nl; ny /= nl;
        var gap = 1.6 + (1 - a) * 3;           // the cut opens up as it fades
        function seg(off, wd, col) {
          fctx.lineWidth = wd; fctx.strokeStyle = col;
          fctx.beginPath();
          fctx.moveTo(c.x1 + nx * off, c.y1 + ny * off);
          fctx.lineTo(c.x2 + nx * off, c.y2 + ny * off);
          fctx.stroke();
        }
        seg(0, 9, 'rgba(255,42,60,' + (a * 0.22).toFixed(3) + ')');      // glow
        seg(gap, 1.3, 'rgba(255,90,100,' + (a * 0.9).toFixed(3) + ')');   // red lips
        seg(-gap, 1.3, 'rgba(255,90,100,' + (a * 0.9).toFixed(3) + ')');
        seg(0, 1.6, 'rgba(255,255,255,' + (a * 0.95).toFixed(3) + ')');   // bright blade
      });
      fctx.globalCompositeOperation = 'source-over';
      if (cuts.length) requestAnimationFrame(drawFx); else running = false;
    }
    hero.addEventListener('mousemove', function (e) {
      var r = stage.getBoundingClientRect();
      var x = e.clientX - r.left, y = e.clientY - r.top;
      hero.style.setProperty('--mx', x + 'px');
      hero.style.setProperty('--my', y + 'px');
      addCut(x, y);
    });
    hero.addEventListener('mouseleave', function () { lastX = lastY = null; });
    hero.addEventListener('touchmove', function (e) {       // finger slices on phones
      var t = e.touches[0]; if (!t) return;
      var r = stage.getBoundingClientRect();
      addCut(t.clientX - r.left, t.clientY - r.top);
    }, { passive: true });
    hero.addEventListener('touchend', function () { lastX = lastY = null; }, { passive: true });
  }
})();
