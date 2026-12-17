
// MOBILE MENU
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
if (year) year.textContent = new Date().getFullYear();


// SMOOTH CINEMATIC SCROLL PARTICLES
const particleLayer = document.querySelector('.particles');

if (particleLayer) {
  let lastScrollY = window.scrollY;

  let currentScale = 1;
  let targetScale = 1;

  let currentBlur = 0;
  let targetBlur = 0;

  let currentOpacity = 0.9;
  let targetOpacity = 0.9;

  let targetY = 0;
  let currentY = 0;

  let lastDirection = 0;
  let returnTimer;

  function animateParticles() {
    currentScale += (targetScale - currentScale) * 0.07;
    currentBlur += (targetBlur - currentBlur) * 0.07;
    currentOpacity += (targetOpacity - currentOpacity) * 0.07;
    currentY += (targetY - currentY) * 0.07;

    particleLayer.style.transform =
      `translateY(${currentY}px) scale(${currentScale})`;

    particleLayer.style.filter =
      `blur(${currentBlur}px) drop-shadow(0 0 8px rgba(255, 20, 55, 0.8))`;

    particleLayer.style.opacity = currentOpacity;

    requestAnimationFrame(animateParticles);
  }

  window.addEventListener('scroll', () => {
    const currentScrollY = window.scrollY;
    const difference = currentScrollY - lastScrollY;

    lastScrollY = currentScrollY;

    if (Math.abs(difference) < 1) return;

    clearTimeout(returnTimer);

    if (difference > 0) {
      // SCROLL DOWN: particles approach the camera
      lastDirection = 1;
      targetScale = 1.65;
      targetBlur = 3;
      targetOpacity = 1;
      targetY = -100;
    } else {
      // SCROLL UP: particles move away from the camera
      lastDirection = -1;
      targetScale = 0.72;
      targetBlur = 0;
      targetOpacity = 0.35;
      targetY = 100;
    }

    returnTimer = setTimeout(() => {
      targetScale = 1;
      targetBlur = 0;
      targetOpacity = 0.9;
      targetY = 0;
    }, 250);
  }, { passive: true });

  animateParticles();
}
