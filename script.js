
// MOBILE MENU
const toggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.nav-links');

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

// COPYRIGHT YEAR
document.getElementById('year').textContent = new Date().getFullYear();


// CINEMATIC SCROLL PARTICLES
const particleLayer = document.querySelector('.particles');

let lastScrollY = window.scrollY;
let scrollVelocity = 0;
let animationFrame;

window.addEventListener('scroll', () => {
  const currentScrollY = window.scrollY;
  const difference = currentScrollY - lastScrollY;

  scrollVelocity = Math.max(-30, Math.min(30, difference));

  lastScrollY = currentScrollY;

  cancelAnimationFrame(animationFrame);

  animationFrame = requestAnimationFrame(() => {
    if (!particleLayer) return;

    if (scrollVelocity > 0) {
      // Scrolling down: particles rush towards the viewer
      particleLayer.style.transform =
        `scale(${1 + scrollVelocity * 0.012}) translateY(${scrollVelocity * -2}px)`;

      particleLayer.style.opacity = '1';
    } else {
      // Scrolling up: particles move away
      particleLayer.style.transform =
        `scale(${Math.max(0.7, 1 + scrollVelocity * 0.012)}) translateY(${scrollVelocity * 2}px)`;

      particleLayer.style.opacity = '0.25';
    }
  });
}, { passive: true });
