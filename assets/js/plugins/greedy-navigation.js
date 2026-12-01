/* Priority navigation: move links into the overflow menu when space is limited. */
(() => {
  const nav = document.getElementById('site-nav');
  if (!nav) return;

  const button = nav.querySelector('button');
  const visibleLinks = nav.querySelector('.visible-links');
  const hiddenLinks = nav.querySelector('.hidden-links');
  const themeToggle = document.getElementById('theme-toggle');
  const masthead = document.querySelector('.masthead');
  const currentItem = visibleLinks.querySelector('.selected') || visibleLinks.querySelector('.persist');
  const breaks = [];

  const setNavOpen = (open) => {
    hiddenLinks.classList.toggle('hidden', !open);
    button.classList.toggle('close', open);
    button.setAttribute('aria-expanded', String(open));
  };

  const availableSpace = (showButton) => {
    const gap = parseFloat(getComputedStyle(nav).columnGap) || 0;
    return nav.getBoundingClientRect().width - themeToggle.getBoundingClientRect().width - gap * 2
      - (showButton ? button.getBoundingClientRect().width : 0);
  };

  const updateNav = () => {
    const focusedElement = document.activeElement;
    const showButton = !button.classList.contains('hidden');
    if (visibleLinks.getBoundingClientRect().width > availableSpace(showButton)) {
      button.classList.remove('hidden');
      while (visibleLinks.getBoundingClientRect().width > availableSpace(true)) {
        const last = visibleLinks.lastElementChild;
        const link = last === currentItem ? last?.previousElementSibling : last;
        if (!link) break;
        // The current section can stay to the right of an item we collapse.
        breaks.push({ width: visibleLinks.getBoundingClientRect().width, next: link.nextElementSibling });
        hiddenLinks.prepend(link);
      }
    } else {
      while (breaks.length && availableSpace(breaks.length > 1) >= breaks[breaks.length - 1].width) {
        visibleLinks.insertBefore(hiddenLinks.firstElementChild, breaks.pop().next);
      }
    }

    if (!breaks.length) {
      button.classList.add('hidden');
      setNavOpen(false);
    }
    // Moving a focused link can blur it, or place it inside the closed menu.
    if (nav.contains(focusedElement)) {
      if (focusedElement === button && button.classList.contains('hidden')) {
        visibleLinks.querySelector('a').focus({ preventScroll: true });
      } else if (hiddenLinks.contains(focusedElement) && hiddenLinks.classList.contains('hidden')) {
        button.focus({ preventScroll: true });
      } else if (document.activeElement !== focusedElement) {
        focusedElement.focus({ preventScroll: true });
      }
    }

    // CSS uses this value for the fixed masthead and sticky sidebar.
    document.documentElement.style.setProperty('--masthead-height', masthead.getBoundingClientRect().height + 'px');
  };

  let pendingFrame = 0;
  const scheduleNav = () => {
    if (pendingFrame) return;
    pendingFrame = requestAnimationFrame(() => {
      pendingFrame = 0;
      updateNav();
    });
  };
  window.addEventListener('resize', scheduleNav);
  if (window.screen && screen.orientation && screen.orientation.addEventListener) {
    screen.orientation.addEventListener('change', scheduleNav);
  } else {
    window.addEventListener('orientationchange', scheduleNav);
  }

  button.addEventListener('click', (event) => {
    const open = button.getAttribute('aria-expanded') !== 'true';
    setNavOpen(open);
    if (open && event.detail === 0) hiddenLinks.querySelector('a')?.focus();
  });
  nav.addEventListener('focusout', () => {
    if (hiddenLinks.classList.contains('hidden')) return;
    // Resizing may move a link and restore its focus within the same frame.
    requestAnimationFrame(() => {
      const focus = document.activeElement;
      if (focus !== button && !hiddenLinks.contains(focus)) setNavOpen(false);
    });
  });
  nav.addEventListener('click', (event) => {
    if (event.target.closest('a[href]')) setNavOpen(false);
  });
  window.addEventListener('pageshow', () => {
    setNavOpen(false);
    scheduleNav();
  });
  document.addEventListener('click', (event) => {
    if (!nav.contains(event.target)) setNavOpen(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && button.getAttribute('aria-expanded') === 'true') {
      setNavOpen(false);
      button.focus();
    }
  });

  updateNav();
})();
