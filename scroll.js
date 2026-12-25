(() => {
  const root = document.documentElement;
  const figure = document.querySelector('.figure');
  const start = document.querySelector('.scroll-start');
  const fixed = matchMedia('(min-width:1001px) and (min-height:630px)');
  const sections = [...document.querySelectorAll('.project')];
  const links = [...document.querySelectorAll('.project-index a')];
  let foot = 0, travel = 0, pending = false, current = null;
  let lastY = scrollY, settleTimer;
  // Snap the nominal 1 CSS px rule to whole device pixels at fractional zoom.
  function sizeDividers() {
    const ratio = window.devicePixelRatio || 1;
    const pixels = Math.max(1, Math.round(ratio));
    root.style.setProperty('--divider-width', pixels / ratio + 'px');
    matchMedia('(resolution: ' + ratio + 'dppx)').addEventListener('change', sizeDividers, {once:true});
  }
  sizeDividers();
  function showDividers() {
    clearTimeout(settleTimer);
    if (root.dataset.dividers === 'hidden') root.dataset.dividers = 'restore';
  }
  function onScroll() {
    requestPaint();
    if (!fixed.matches) return;
    const y = Math.max(0, Math.min(scrollY, root.scrollHeight - innerHeight));
    if (y === lastY) return;
    // Fade back in over the last few pixels of a snap, in either direction.
    // Skip intermediate projects during fast jumps through the index.
    const delta = y - lastY;
    const remaining = current ? current.getBoundingClientRect().top - (foot - travel) : Infinity;
    const settling = Math.abs(delta) <= 9 && Math.abs(remaining) <= 9 &&
      (Math.abs(remaining) <= 1 || delta * remaining > 0);
    if (y <= travel + 1 || settling) {
      showDividers();
    } else {
      if (root.dataset.dividers !== 'hidden') root.dataset.dividers = 'hidden';
      // Some trackpads delay scrollend after the page stops moving.
      clearTimeout(settleTimer);
      settleTimer = setTimeout(showDividers, 55);
    }
    lastY = y;
  }
  function requestPaint() {
    if (!pending) { pending = true; requestAnimationFrame(paint); }
  }
  function updateIndex(top) {
    // Count only the part of each project visible below the moving header.
    const bottom = window.innerHeight;
    let active = sections[0], largest = 0;
    for (const section of sections) {
      const box = section.getBoundingClientRect();
      const visible = Math.min(bottom, box.bottom) - Math.max(top, box.top);
      if (visible > largest + .5) {
        active = section;
        largest = visible;
      }
    }
    if (scrollY > 0 && scrollY + bottom >= root.scrollHeight - 1) {
      active = sections[sections.length - 1];
    }
    if (current === active) return;
    current = active;
    for (const link of links) {
      if (link.hash === '#' + active.id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }
  function paint() {
    pending = false;
    const shift = Math.min(travel, Math.max(0, scrollY));
    updateIndex(fixed.matches ? foot - shift : 0);
    root.style.setProperty('--shift', shift + 'px');
  }
  function measure() {
    lastY = scrollY;
    delete root.dataset.dividers;
    if (fixed.matches) {
      document.querySelector('.project-mask').after(figure);
    } else start.append(figure);
    const bottom = Math.max(...['.information','.navigation-layer'].map(s => {
      const rect = document.querySelector(s).getBoundingClientRect();
      return rect.bottom + (fixed.matches ? 0 : scrollY);
    }));
    root.style.setProperty('--header-size', bottom + 32 + 'px');
    foot = root.clientWidth * 681.105 / 1635.56;
    root.style.setProperty('--foot', foot + 'px');
    const stop = fixed.matches ? Math.min(foot, bottom + root.clientWidth * .017) : 0;
    travel = fixed.matches ? foot - stop : 0;
    root.style.setProperty('--stop', stop + 'px');
    paint();
  }
  window.addEventListener('scroll', onScroll, {passive:true});
  document.addEventListener('scrollend', showDividers);
  window.addEventListener('resize',measure);
  document.fonts.ready.then(measure);
  measure();
  sections.forEach(section => {
    const btn = section.querySelector('.caption-toggle');
    const caption = section.querySelector('.project-caption');
    btn.addEventListener('click', () => {
      const open = caption.hidden;
      section.dataset.captionOpen = String(open);
      btn.setAttribute('aria-expanded',String(open));
      btn.textContent = open ? '[−]' : '[...]';
      caption.hidden = !open;
    });
  });
  const observer = new ResizeObserver(requestPaint);
  sections.forEach(section => observer.observe(section));
  window.addEventListener('pageshow', requestPaint);
})();
