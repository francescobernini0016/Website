(() => {
  const root = document.documentElement;
  const sections = [...document.querySelectorAll('.project')];
  const projectLinks = [...document.querySelectorAll('.project-index a[href^="#"]')];
  const mobileQuery = matchMedia('(max-width: 700px)');
  const captionStates = new WeakMap();
  sections.forEach(section => {
    captionStates.set(section, { mobile: false, desktop: false });
    section.querySelector('.caption-toggle').addEventListener('click', () => {
      const mode = mobileQuery.matches ? 'mobile' : 'desktop';
      const state = captionStates.get(section);
      state[mode] = !state[mode];
      syncCaptions();
      requestMeasure();
    });
  });
  function syncCaptions() {
    const mode = mobileQuery.matches ? 'mobile' : 'desktop';
    sections.forEach(section => {
      const open = captionStates.get(section)[mode];
      section.dataset.captionOpen = String(open);
      section.querySelector('.caption-toggle').setAttribute('aria-expanded', String(open));
      section.querySelector('.project-caption').hidden = !open;
    });
  }
  syncCaptions();
  let geometry = { foot: 0, stop: 0, travel: 0 };
  let sectionBounds = [];
  let lastShift = -1;
  let activeId;
  let frame = 0;
  let needsMeasure = true;
  let measuredWidth = 0;
  let measuredHeight = 0;

  function render() {
    if (mobileQuery.matches) return;
    const y = Math.max(0, window.scrollY);
    const shift = Math.min(y, geometry.travel);
    // Only the figure and its background cover move. Once stopped, neither is repainted
    // by this script; the captions use the browser's native sticky positioning.
    if (shift !== lastShift) {
      root.style.setProperty('--figure-shift', `${shift}px`);
      lastShift = shift;
    }
    const cutoff = geometry.foot - shift + geometry.gap;
    // Keep outgoing labels below the bio mask while blending above the figure.
    sectionBounds.forEach(section => {
      const top = Math.min(Math.max(section.top - y, geometry.stop + geometry.gap),
        section.bottom - y - section.detailsHeight);
      const clip = Math.min(section.detailsHeight, Math.max(0, cutoff - top));
      if (clip !== section.clip) {
        section.details.style.clipPath = `inset(${clip}px 0 0)`;
        section.clip = clip;
      }
    });
    const active = sectionBounds.find(section =>
      section.top <= y + cutoff + 12 && section.bottom > y + cutoff);
    const nextId = active?.id;
    if (nextId !== activeId) {
      activeId = nextId;
      projectLinks.forEach(link => {
        if (link.hash === `#${activeId}`) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
    }
  }

  function measure() {
    if (mobileQuery.matches) return;
    const mobile = mobileQuery.matches;
    measuredWidth = root.clientWidth;
    measuredHeight = window.innerHeight;
    const scale = measuredWidth / (mobile ? 393 : 1635.56);
    const foot = (mobile ? 580.1 : 730.1) * scale;
    const gap = mobile ? parseFloat(getComputedStyle(sections[0]).rowGap) || 0 : parseFloat(getComputedStyle(root).getPropertyValue('--mask-gap')) || 0;
    const start = foot + gap;
    const selectors = mobile
      ? ['.introduction']
      : ['.name', '.bio', '.project-index', '.contacts'];
    const informationBottom = Math.max(...selectors.map(selector =>
      document.querySelector(selector).getBoundingClientRect().bottom));
    // On mobile the sole stops just below the final line of the biography.
    const stop = mobile
      ? Math.min(foot, informationBottom + 12)
      : Math.min(foot, Math.max(260 * scale, informationBottom + 18));
    geometry = { foot, stop, gap, travel: Math.max(0, foot - stop) };
    const details = sections.map(section => section.querySelector('.project-details'));
    const tall = details.map(detail => mobile && detail.offsetHeight > (measuredHeight - stop) * .7);

    root.style.setProperty('--project-start', `${start}px`);
    root.style.setProperty('--figure-foot', `${foot}px`);
    root.style.setProperty('--figure-travel', `${geometry.travel}px`);
    root.style.setProperty('--caption-top', `${stop + gap}px`);
    details.forEach((detail, i) => { detail.dataset.tall = String(tall[i]); });

    // Cache document coordinates after the layout change, never during scroll.
    const y = window.scrollY;
    sectionBounds = sections.map(section => {
      const box = section.getBoundingClientRect();
      const details = section.querySelector('.project-details');
      return { id: section.id, top: box.top + y, bottom: box.bottom + y, details, detailsHeight: details.offsetHeight };
    });
  }

  function update() {
    frame = 0;
    if (needsMeasure) {
      needsMeasure = false;
      measure();
    }
    render();
  }
  function requestRender() {
    if (mobileQuery.matches) return;
    if (!frame) frame = requestAnimationFrame(update);
  }
  function requestMeasure() {
    needsMeasure = true;
    requestRender();
  }
  window.addEventListener('scroll', requestRender, { passive: true });
  window.addEventListener('resize', () => {
    // Safari's collapsing address bar changes height during scroll. Keeping the
    // mobile stop stable avoids jumping captions while the bar animates.
    if (root.clientWidth !== measuredWidth ||
        (!mobileQuery.matches && window.innerHeight !== measuredHeight)) requestMeasure();
  }, { passive: true });
  window.addEventListener('orientationchange', requestMeasure, { passive: true });
  mobileQuery.addEventListener('change', () => { syncCaptions(); requestMeasure(); });
  document.fonts.ready.then(requestMeasure);
  window.addEventListener('load', requestMeasure, { once: true });
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', event => {
      if (mobileQuery.matches) return;
      const target = document.getElementById(link.hash.slice(1));
      if (!target) return;
      event.preventDefault();
      if (needsMeasure) update();
      const top = window.scrollY + target.getBoundingClientRect().top - geometry.stop - geometry.gap;
      window.scrollTo({ top: Math.max(0, top), behavior: 'auto' });
      target.focus({ preventScroll: true });
    });
  });
  update();
})();
