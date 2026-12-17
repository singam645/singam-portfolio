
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
   SCROLL-TRIGGERED 3D GLASS SHATTER
================================= */

const glassContainer = document.querySelector('.glass-shards');
const glassPieces = document.querySelectorAll('.glass-shards span');

let glassProgress = 0;
let glassTarget = 0;
let previousScroll = window.scrollY;

const glassDirections = [
  [-1, -1], [0.5, -1], [1, -0.6], [1, 0.4],
  [0.6, 1], [-0.5, 1], [-1, 0.5], [-1, -0.3]
];

window.addEventListener('scroll', () => {
  const currentScroll = window.scrollY;
  const delta = currentScroll - previousScroll;
  previousScroll = currentScroll;

  if (delta > 0) {
    glassTarget = Math.min(1, glassTarget + delta * 0.004);
  } else if (delta < 0) {
    glassTarget = Math.max(0, glassTarget + delta * 0.004);
  }
}, { passive: true });

function animateGlassBreak() {
  glassProgress += (glassTarget - glassProgress) * 0.12;

  glassPieces.forEach((piece, index) => {
    const [directionX, directionY] = glassDirections[index];

    const distance = glassProgress * 260;
    const x = directionX * distance;
    const y = directionY * distance;

    const rotation = glassProgress * (index % 2 ? -180 : 180);
    const depth = glassProgress * 180;

    piece.style.transform = `
      translate3d(${x}px, ${y}px, ${depth}px)
      rotate(${rotation}deg)
    `;

    piece.style.opacity = 1 - glassProgress * 0.85;
  });

  requestAnimationFrame(animateGlassBreak);
}

animateGlassBreak();

animateGlassBreak();
