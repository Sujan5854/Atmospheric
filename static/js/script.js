

'use strict';


(function initTheme() {
  const toggleBtn = document.getElementById('themeToggle');
  if (!toggleBtn) return;

  const currentTheme = localStorage.getItem('theme') || 'dark';
  document.documentElement.setAttribute('data-theme', currentTheme);
  toggleBtn.textContent = currentTheme === 'light' ? '🌙' : '☀️';

  toggleBtn.addEventListener('click', () => {
    let theme = document.documentElement.getAttribute('data-theme');
    if (theme === 'dark') {
      theme = 'light';
      toggleBtn.textContent = '🌙';
    } else {
      theme = 'dark';
      toggleBtn.textContent = '☀️';
    }
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  });
})();

(function initLiveClock() {
  const clockEl = document.getElementById('liveClock');
  if (!clockEl) return;
  const tz = clockEl.getAttribute('data-timezone');
  if (!tz) return;

  setInterval(() => {
    const now = new Date();
    try {
      const timeString = new Intl.DateTimeFormat('en-US', {
        timeZone: tz,
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      }).format(now);
      clockEl.textContent = timeString;
    } catch(e) {}
  }, 1000);
})();



(function initCanvas() {
  const canvas = document.getElementById('bgCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  let W, H, clouds;
  const CLOUD_COUNT = 12;

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }

  function createCloud(xOverride) {
    const scale = Math.random() * 1.5 + 0.5;
    return {
      x: xOverride !== undefined ? xOverride : Math.random() * W,
      y: Math.random() * H * 0.7, 
      speed: (Math.random() * 0.4 + 0.1) * scale,
      scale: scale,
      opacity: Math.random() * 0.4 + 0.5, 
      parts: [
        { cx: 0, cy: 0, r: 40 },
        { cx: 35, cy: -20, r: 50 },
        { cx: 75, cy: -5, r: 40 },
        { cx: 25, cy: 15, r: 35 },
        { cx: 55, cy: 15, r: 35 }
      ]
    };
  }

  function initClouds() {
    clouds = Array.from({ length: CLOUD_COUNT }, () => createCloud());
  }

  function update() {
    clouds.forEach(c => {
      c.x += c.speed;
      if (c.x - 120 * c.scale > W) {
        Object.assign(c, createCloud(-150 * c.scale));
      }
    });
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);

    clouds.forEach(c => {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(c.scale, c.scale);
      ctx.fillStyle = `rgba(255, 255, 255, ${c.opacity})`;
      
      ctx.beginPath();
      c.parts.forEach(p => {
        ctx.moveTo(p.cx + p.r, p.cy);
        ctx.arc(p.cx, p.cy, p.r, 0, Math.PI * 2);
      });
      ctx.fill();
      ctx.restore();
    });
  }

  let raf;
  function loop() {
    update();
    draw();
    raf = requestAnimationFrame(loop);
  }

  resize();
  initClouds();
  loop();
  window.addEventListener('resize', () => { resize(); initClouds(); });
})();


// ── Autocomplete ─────────────────────────────

(function initAutocomplete() {
  const input = document.getElementById('cityInput');
  const dropdown = document.getElementById('autocompleteList');
  if (!input || !dropdown) return;

  let debounceTimer;
  let activeIndex = -1;
  let items = [];

  function getItems() {
    return dropdown.querySelectorAll('.autocomplete-item');
  }

  function setActive(idx) {
    items = getItems();
    items.forEach((el, i) => el.classList.toggle('active', i === idx));
    activeIndex = idx;
  }

  function closeDropdown() {
    dropdown.classList.remove('open');
    dropdown.innerHTML = '';
    activeIndex = -1;
  }

  async function fetchSuggestions(query) {
    try {
      const res = await fetch(`/autocomplete?q=${encodeURIComponent(query)}`);
      const data = await res.json();
      return data;
    } catch (e) {
      return [];
    }
  }

  function renderDropdown(results) {
    dropdown.innerHTML = '';
    if (!results.length) { closeDropdown(); return; }

    results.slice(0, 6).forEach(place => {
      const item = document.createElement('div');
      item.className = 'autocomplete-item';
      const name = place.name || '';
      const region = place.region || '';
      const country = place.country || '';
      const label = [name, region, country].filter(Boolean).join(', ');
      item.textContent = label;
      item.addEventListener('mousedown', e => {
        e.preventDefault();
        input.value = label;
        closeDropdown();
        input.closest('form').submit();
      });
      dropdown.appendChild(item);
    });

    dropdown.classList.add('open');
    activeIndex = -1;
  }

  input.addEventListener('input', () => {
    const val = input.value.trim();
    clearTimeout(debounceTimer);
    if (val.length < 2) { closeDropdown(); return; }
    debounceTimer = setTimeout(async () => {
      const results = await fetchSuggestions(val);
      renderDropdown(results);
    }, 280);
  });

  input.addEventListener('keydown', e => {
    items = getItems();
    if (!items.length) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive(Math.min(activeIndex + 1, items.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive(Math.max(activeIndex - 1, 0));
    } else if (e.key === 'Enter' && activeIndex >= 0) {
      e.preventDefault();
      input.value = items[activeIndex].textContent;
      closeDropdown();
      input.closest('form').submit();
    } else if (e.key === 'Escape') {
      closeDropdown();
    }
  });

  document.addEventListener('click', e => {
    if (!e.target.closest('.search-wrapper')) closeDropdown();
  });
})();


// ── Entrance Animations for stat cards ───────

(function animateCards() {
  const cards = document.querySelectorAll('.stat-card, .forecast-card, .stat-pill');
  if (!cards.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry, i) => {
      if (entry.isIntersecting) {
        entry.target.style.animationDelay = `${i * 0.07}s`;
        entry.target.classList.add('in-view');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  // Add base animation style
  const style = document.createElement('style');
  style.textContent = `
    .stat-card, .forecast-card, .stat-pill {
      opacity: 0;
      transform: translateY(16px);
      transition: opacity 0.55s ease, transform 0.55s ease, border-color 0.35s ease, box-shadow 0.35s ease;
    }
    .stat-card.in-view, .forecast-card.in-view, .stat-pill.in-view {
      opacity: 1;
      transform: translateY(0);
    }
  `;
  document.head.appendChild(style);

  cards.forEach(card => observer.observe(card));
})();
