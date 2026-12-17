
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


// CINEMATIC SCROLL + MOUSE PARTICLES
const particleLayer = document.querySelector('.particles');

if (particleLayer) {

  let lastScrollY = window.scrollY;
  let returnTimer;

  // Current particle values
  let currentScale = 1;
  let targetScale = 1;

  let currentBlur = 0;
  let targetBlur = 0;

  let currentOpacity = 0.9;
  let targetOpacity = 0.9;

  let currentScrollY = 0;
  let targetScrollY = 0;

  let currentMouseX = 0;
  let currentMouseY = 0;

  let targetMouseX = 0;
  let targetMouseY = 0;

  // Pause background animation initially
  particleLayer.style.animationPlayState = 'paused';

  // MOUSE MOVEMENT
  window.addEventListener('pointermove', (event) => {

    targetMouseX =
      ((event.clientX / window.innerWidth) - 0.5) * 100;

    targetMouseY =
      ((event.clientY / window.innerHeight) - 0.5) * 70;

  }, { passive: true });


  // SCROLL MOVEMENT
  window.addEventListener('scroll', () => {

    const currentPosition = window.scrollY;
    const difference = currentPosition - lastScrollY;

    lastScrollY = currentPosition;

    if (Math.abs(difference) < 1) return;

    clearTimeout(returnTimer);

    particleLayer.style.animationPlayState = 'running';

    if (difference > 0) {

      // SCROLL DOWN: PARTICLES COME TOWARDS VIEWER

      targetScale = 1.65;
      targetBlur = 3.5;
      targetOpacity = 1;
      targetScrollY = -100;

    } else {

      // SCROLL UP: PARTICLES MOVE AWAY

      targetScale = 0.72;
      targetBlur = 0;
      targetOpacity = 0.35;
      targetScrollY = 100;

    }

    // Freeze background animation when scrolling stops
    returnTimer = setTimeout(() => {
      particleLayer.style.animationPlayState = 'paused';
    }, 180);

  }, { passive: true });


  // SMOOTH ANIMATION
  function animateParticles() {

    const smoothness = 0.055;

    currentScale += (targetScale - currentScale) * smoothness;
    currentBlur += (targetBlur - currentBlur) * smoothness;
    currentOpacity += (targetOpacity - currentOpacity) * smoothness;

    currentScrollY +=
      (targetScrollY - currentScrollY) * smoothness;

    currentMouseX +=
      (targetMouseX - currentMouseX) * 0.045;

    currentMouseY +=
      (targetMouseY - currentMouseY) * 0.045;


    particleLayer.style.transform =
      `translate3d(
        ${currentMouseX}px,
        ${currentScrollY + currentMouseY}px,
        0
      ) scale(${currentScale})`;

    particleLayer.style.filter =
      `blur(${currentBlur}px)
       brightness(1.5)
       drop-shadow(0 0 12px rgba(255, 20, 55, 1))
       drop-shadow(0 0 25px rgba(255, 0, 45, 0.9))`;

    particleLayer.style.opacity = currentOpacity;

    requestAnimationFrame(animateParticles);
  }

  animateParticles();
}
