// Mobil menü aç/kapa
document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.querySelector('.menu-toggle');
  const links = document.querySelector('nav.links');
  if (toggle && links) {
    toggle.addEventListener('click', () => links.classList.toggle('open'));
    links.querySelectorAll('a').forEach(a =>
      a.addEventListener('click', () => links.classList.remove('open'))
    );
  }

  initHeroCanvas();
  initHeroInteraction();
  initForms();
  initScrollProgress();
  initTabTitleTrick();
});

// Scroll ilerleme çubuğu
function initScrollProgress() {
  const bar = document.createElement('div');
  bar.className = 'scroll-progress';
  document.body.prepend(bar);
  window.addEventListener('scroll', () => {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
    bar.style.width = pct + '%';
  });
}

// Sekme başlığı tuzağı
function initTabTitleTrick() {
  const originalTitle = document.title;
  document.addEventListener('visibilitychange', () => {
    document.title = document.hidden ? 'Seni bekliyoruz!' : originalTitle;
  });
}

// Rezervasyon ve iletişim formları (Web3Forms üzerinden gerçek gönderim)
function initForms() {
  const forms = document.querySelectorAll('#reservationForm, #contactForm');
  forms.forEach((form) => {
    const status = form.querySelector('.form-status') || document.getElementById('formStatus');
    const submitBtn = form.querySelector('.form-submit');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const originalLabel = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.textContent = 'Gönderiliyor...';
      if (status) { status.textContent = ''; status.className = 'form-status'; }

      try {
        const response = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(Object.fromEntries(new FormData(form))),
        });
        const result = await response.json();

        if (result.success) {
          if (status) {
            status.textContent = 'Alındı! En kısa sürede seninle iletişime geçeceğiz.';
            status.classList.add('success');
          }
          form.reset();
        } else {
          throw new Error(result.message || 'Gönderim başarısız');
        }
      } catch (err) {
        if (status) {
          status.textContent = 'Bir hata oluştu, lütfen tekrar dene veya bizi telefonla ara.';
          status.classList.add('error');
        }
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalLabel;
      }
    });
  });
}

// Fareyi takip eden başlık yaklaşması
function initHeroInteraction() {
  const hero = document.querySelector('.hero');
  const title = document.querySelector('.hero h1');
  if (!hero || !title) return;

  // Dokunmatik cihazlarda fare olayı olmadığı için hiç çalıştırma
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  const MAX_OFFSET = 14;   // px — yazının kayabileceği en fazla mesafe
  const MAX_TILT = 5;      // derece — hafif 3B eğilme
  const EASE = 0.08;       // yazının fareyi "yakalama" hızı

  // mousemove SADECE bu iki değeri yazar — hiçbir ölçüm/okuma yapmaz.
  // getBoundingClientRect gibi "layout" tetikleyen sorgular saniyede onlarca
  // kez değil, en fazla kare başına bir kez çalışır (aşağıda, tick içinde).
  let rawX = 0, rawY = 0;
  let hasMoved = false;

  let targetX = 0, targetY = 0;   // -0.5 .. 0.5 aralığında, hero merkezine göre
  let curX = 0, curY = 0;
  let rafId = null;
  let isVisible = true;

  // Geometri önbelleği — sadece resize/scroll sonrası tick başında yeniden hesaplanır
  let rect = hero.getBoundingClientRect();
  let geometryDirty = false;

  const markDirty = () => { geometryDirty = true; };
  window.addEventListener('resize', markDirty, { passive: true });
  window.addEventListener('scroll', markDirty, { passive: true });

  hero.addEventListener('mousemove', (e) => {
    rawX = e.clientX;
    rawY = e.clientY;
    hasMoved = true;
  }, { passive: true });

  hero.addEventListener('mouseleave', () => {
    hasMoved = false;
    targetX = 0;
    targetY = 0;
  }, { passive: true });

  const io = new IntersectionObserver(([entry]) => {
    isVisible = entry.isIntersecting;
    if (isVisible && rafId === null) {
      rafId = requestAnimationFrame(tick);
    }
  });
  io.observe(hero);

  function tick() {
    if (geometryDirty) {
      rect = hero.getBoundingClientRect();
      geometryDirty = false;
    }

    if (hasMoved) {
      targetX = (rawX - rect.left) / rect.width - 0.5;
      targetY = (rawY - rect.top) / rect.height - 0.5;
    }

    curX += (targetX - curX) * EASE;
    curY += (targetY - curY) * EASE;

    title.style.transform =
      `translate3d(${curX * MAX_OFFSET * 2}px, ${curY * MAX_OFFSET}px, 0) ` +
      `rotateX(${-curY * MAX_TILT}deg) rotateY(${curX * MAX_TILT}deg)`;

    rafId = isVisible ? requestAnimationFrame(tick) : null;
  }

  rafId = requestAnimationFrame(tick);
}

// Hero arka planında hologram / parçacık ağı efekti
function initHeroCanvas() {
  const canvas = document.getElementById('hero-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let w, h, particles;

  const colors = ['#ff5533', '#ffc23c', '#3ba55d'];
  const haloColors = ['rgba(255, 85, 51, 0.16)', 'rgba(255, 194, 60, 0.16)', 'rgba(59, 165, 93, 0.16)'];

  function resize() {
    w = canvas.width = canvas.offsetWidth;
    h = canvas.height = canvas.offsetHeight;
  }

  function createParticles() {
    const count = Math.min(70, Math.floor((w * h) / 14000));
    particles = Array.from({ length: count }, () => {
      const colorIndex = Math.floor(Math.random() * colors.length);
      return {
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        r: Math.random() * 1.8 + 0.6,
        color: colors[colorIndex],
        haloColor: haloColors[colorIndex]
      };
    });
  }

  const LINK_DIST = 140;
  const LINK_DIST_SQ = LINK_DIST * LINK_DIST;

  function step() {
    ctx.clearRect(0, 0, w, h);

    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0 || p.x > w) p.vx *= -1;
      if (p.y < 0 || p.y > h) p.vy *= -1;
    }

    ctx.lineWidth = 1;
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const a = particles[i], b = particles[j];
        const dx = a.x - b.x, dy = a.y - b.y;
        const distSq = dx * dx + dy * dy;
        // Önce ucuz karesel mesafeyle ele, gerçek mesafeyi (sqrt) sadece
        // aralık içindeki çiftler için hesapla — her kare binlerce sqrt'ten kaçınır.
        if (distSq < LINK_DIST_SQ) {
          const dist = Math.sqrt(distSq);
          ctx.strokeStyle = `rgba(255, 194, 60, ${0.14 * (1 - dist / LINK_DIST)})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }

    // shadowBlur yerine önceden hazırlanmış (gradient nesnesi kare başına
    // yeniden oluşturulmuyor) ucuz bir "halo" katmanı — canvas'ta shadowBlur
    // en maliyetli çizim efektlerinden biridir ve kasmaya yol açıyordu.
    for (const p of particles) {
      ctx.beginPath();
      ctx.fillStyle = p.haloColor;
      ctx.arc(p.x, p.y, p.r * 2.4, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const p of particles) {
      ctx.beginPath();
      ctx.fillStyle = p.color;
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    requestAnimationFrame(step);
  }

  resize();
  createParticles();
  requestAnimationFrame(step);

  window.addEventListener('resize', () => {
    resize();
    createParticles();
  });
}
