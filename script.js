
// =====================================
// MOBILE MENU
// =====================================

const toggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.nav-links');

if (toggle && nav) {
  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
  });

  nav.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      nav.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    });
  });
}

// COPYRIGHT YEAR
const year = document.getElementById('year');
if (year) {
  year.textContent = new Date().getFullYear();
}


// =====================================
// CINEMATIC 3D PARTICLE SYSTEM
// =====================================

const particleLayer = document.querySelector('.particles');

if (particleLayer) {

  const particleCount = window.innerWidth < 768 ? 90 : 180;

  const particles = [];

  const depthMin = -1000;
  const depthMax = 350;
  const depthRange = depthMax - depthMin;

  let mouseX = 0;
  let mouseY = 0;

  let currentMouseX = 0;
  let currentMouseY = 0;

  let lastScrollY = window.scrollY;
  let scrollTimer;

  // CLEAR OLD PARTICLE BACKGROUND
  particleLayer.innerHTML = '';
  particleLayer.style.background = 'none';
  particleLayer.style.animation = 'none';
  particleLayer.style.perspective = '900px';
  particleLayer.style.transformStyle = 'preserve-3d';

  // RANDOM NUMBER GENERATOR
  function random(min, max) {
    return Math.random() * (max - min) + min;
  }

  // CREATE INDIVIDUAL PARTICLES
  for (let i = 0; i < particleCount; i++) {

    const element = document.createElement('span');

    element.className = 'cinematic-particle';

    const size = random(2, 7);

    element.style.width = `${size}px`;
    element.style.height = `${size}px`;

    particleLayer.appendChild(element);

    particles.push({
      element,

      x: random(0, window.innerWidth),
      y: random(0, window.innerHeight),

      z: random(depthMin, depthMax),
      targetZ: 0,

      size: random(0.65, 1.5),

      mouseStrength: random(15, 85),

      speed: random(0.65, 1.4),

      glow: random(0.7, 1.3),

      opacity: random(0.45, 1),

      blur: random(0, 1.2)
    });

    particles[i].targetZ = particles[i].z;
    particles[i].element.style.left =
  `${particles[i].x}px`;

particles[i].element.style.top =
  `${particles[i].y}px`;
  }


  // MOUSE MOVEMENT
  window.addEventListener('pointermove', event => {

    mouseX = (event.clientX / window.innerWidth - 0.5) * 2;

    mouseY = (event.clientY / window.innerHeight - 0.5) * 2;

  }, { passive: true });


  // SCROLL MOVEMENT
  window.addEventListener('scroll', () => {

    const currentScroll = window.scrollY;

    const difference = currentScroll - lastScrollY;

    lastScrollY = currentScroll;

    if (Math.abs(difference) < 1) return;

    // Down = towards camera
    // Up = away from camera

    particles.forEach(particle => {

      particle.targetZ += difference * particle.speed * 1.15;

      // Infinite depth loop
      while (particle.targetZ > depthMax) {
        particle.targetZ -= depthRange;
        particle.x = random(0, window.innerWidth);
        particle.y = random(0, window.innerHeight);
      }

      while (particle.targetZ < depthMin) {
        particle.targetZ += depthRange;
        particle.x = random(0, window.innerWidth);
        particle.y = random(0, window.innerHeight);
      }

    });

    clearTimeout(scrollTimer);

    // Let the particles finish their smooth movement,
    // then freeze their depth until scrolling resumes.
    scrollTimer = setTimeout(() => {
      particles.forEach(particle => {
        particle.targetZ = particle.z;
      });
    }, 180);

  }, { passive: true });


  // RESIZE
  window.addEventListener('resize', () => {

    particles.forEach(particle => {

      particle.x = random(0, window.innerWidth);
      particle.y = random(0, window.innerHeight);

    });

  });


  // ANIMATION LOOP
  function animateParticles() {

    currentMouseX += (mouseX - currentMouseX) * 0.075;
    currentMouseY += (mouseY - currentMouseY) * 0.075;

    particles.forEach(particle => {

      // Smooth depth movement
      particle.z += (particle.targetZ - particle.z) * 0.09;

      // Individual mouse attraction
      const moveX = currentMouseX * particle.mouseStrength;
      const moveY = currentMouseY * particle.mouseStrength;

      // Perspective scale
      const perspectiveScale =
        900 / (900 - particle.z);

      const finalScale =
        perspectiveScale * particle.size;

      // Individual glow and depth
      const depthGlow =
        Math.max(0.5, Math.min(1.8, perspectiveScale));

      const finalOpacity =
        Math.min(1, particle.opacity * depthGlow);

      const finalBlur =
        particle.blur + Math.max(0, particle.z - 100) * 0.003;

      particle.element.style.opacity = finalOpacity;

      particle.element.style.filter =
        `blur(${finalBlur}px) brightness(${1.5 * particle.glow})`;

      particle.element.style.transform =
        `translate3d(
          ${moveX}px,
          ${moveY}px,
          ${particle.z}px
        ) scale(${finalScale})`;

    });

    requestAnimationFrame(animateParticles);
  }

  animateParticles();
}


/* =================================
   SCROLL-TRIGGERED 3D GLASS BREAK
================================= */

const glassShards = document.querySelectorAll('.glass-shards span');

let glassScrollProgress = 0;
let glassCurrentProgress = 0;
let glassScrollTimer;

window.addEventListener('scroll', () => {
  const difference = window.scrollY - glassScrollProgress;
  glassScrollProgress = window.scrollY;

  if (difference > 0) {
    glassCurrentProgress = Math.min(
      1,
      glassCurrentProgress + difference * 0.003
    );
  } else if (difference < 0) {
    glassCurrentProgress = Math.max(
      0,
      glassCurrentProgress + difference * 0.003
    );
  }

  clearTimeout(glassScrollTimer);

  glassScrollTimer = setTimeout(() => {
    glassCurrentProgress = glassCurrentProgress;
  }, 150);

}, { passive: true });

function animateGlassBreak() {
  const progress = glassCurrentProgress;

  glassShards.forEach((shard, index) => {
    const angle = (index / glassShards.length) * Math.PI * 2;
    const distance = progress * 110;

    const x = Math.cos(angle) * distance;
    const y = Math.sin(angle) * distance;

    const rotation = progress * (index % 2 === 0 ? 80 : -80);
    const depth = progress * (40 + index * 8);

    shard.style.transform = `
      translate3d(${x}px, ${y}px, ${depth}px)
      rotate(${rotation}deg)
    `;

    shard.style.opacity = 1 - progress * 0.45;
  });

  requestAnimationFrame(animateGlassBreak);
}

animateGlassBreak();

