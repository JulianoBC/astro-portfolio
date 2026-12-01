// Hero: efeito de digitacao + parallax/particulas.
// Roda em DOMContentLoaded + astro:page-load (ViewTransitions reconstroi o DOM).

const SKILLS = [
  "FullStack Developer",
  "Go & Microserviços",
  "Astro & TypeScript",
  "C# & .NET",
  "RESTful APIs & SQLite",
  "Tailwind CSS & React"
];

let skillIdx = 0;
let charIdx = 0;
let typing = true;
let typeTimer: ReturnType<typeof setTimeout> | null = null;
let cursorInterval: ReturnType<typeof setInterval> | null = null;
let heroInitialized = false;

function typeSkill() {
  const typedSkill = document.getElementById("typed-skill");
  if (!typedSkill) return;
  if (typing) {
    if (charIdx < SKILLS[skillIdx].length) {
      typedSkill.textContent += SKILLS[skillIdx][charIdx];
      charIdx++;
      typeTimer = setTimeout(typeSkill, 70);
    } else {
      typing = false;
      typeTimer = setTimeout(typeSkill, 1400);
    }
  } else {
    if (charIdx > 0) {
      typedSkill.textContent = SKILLS[skillIdx].slice(0, charIdx - 1);
      charIdx--;
      typeTimer = setTimeout(typeSkill, 35);
    } else {
      typing = true;
      skillIdx = (skillIdx + 1) % SKILLS.length;
      typeTimer = setTimeout(typeSkill, 300);
    }
  }
}

function initTyping() {
  if (!document.getElementById("typed-skill") || typeTimer) return;
  setTimeout(() => {
    if (!typeTimer) typeSkill();
    if (!cursorInterval) {
      cursorInterval = setInterval(() => {
        const cursor = document.querySelector(".typing-cursor");
        if (cursor) cursor.style.opacity = cursor.style.opacity === "0" ? "1" : "0";
      }, 500);
    }
  }, 400);
}

interface Particle {
  x: number;
  y: number;
  r: number;
  dx: number;
  dy: number;
  opacity: number;
}

function initBackground() {
  const parallax = document.getElementById('hero-bg-parallax');
  const canvas = document.getElementById('hero-particles') as HTMLCanvasElement | null;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.innerWidth <= 768;

  if (prefersReducedMotion || isMobile) {
    if (canvas) canvas.style.display = 'none';
    return;
  }

  if (parallax) {
    window.addEventListener('mousemove', (e) => {
      const x = (e.clientX / window.innerWidth - 0.5) * 12;
      const y = (e.clientY / window.innerHeight - 0.5) * 12;
      parallax.style.transform = `translate(${x}px, ${y}px)`;
    }, { passive: true });
  }

  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const particles: Particle[] = Array.from({ length: 10 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    r: 1.5 + Math.random() * 1,
    dx: (Math.random() - 0.5) * 0.4,
    dy: (Math.random() - 0.5) * 0.4,
    opacity: 0.2 + Math.random() * 0.25
  }));

  let lastTime = 0;
  const frameInterval = 1000 / 30; // 30 FPS cap
  let animationId: number | undefined;

  const drawParticles = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of particles) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, 2 * Math.PI);
      ctx.fillStyle = `rgba(59, 130, 246, ${p.opacity})`;
      ctx.fill();
    }
  };

  const updateParticles = () => {
    for (const p of particles) {
      p.x += p.dx;
      p.y += p.dy;
      if (p.x < 0 || p.x > canvas.width) p.dx *= -1;
      if (p.y < 0 || p.y > canvas.height) p.dy *= -1;
    }
  };

  const animate = (currentTime: number) => {
    if (currentTime - lastTime >= frameInterval) {
      updateParticles();
      drawParticles();
      lastTime = currentTime;
    }
    animationId = requestAnimationFrame(animate);
  };

  setTimeout(() => animate(0), 800);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (animationId) cancelAnimationFrame(animationId);
    } else {
      animate(performance.now());
    }
  });
}

function initHero() {
  if (heroInitialized && !document.getElementById('hero-particles')) return;
  heroInitialized = true;
  initTyping();
  initBackground();
}

document.addEventListener('DOMContentLoaded', initHero);
document.addEventListener('astro:page-load', initHero);
