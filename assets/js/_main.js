/* ==========================================================================
   Various functions that we want to use within the template
   ========================================================================== */

const browserPref = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
// Explicit choices still take precedence when persistent storage is unavailable.
let sessionTheme = null;

const getStoredTheme = () => {
  try {
    const storedTheme = localStorage.getItem('theme');
    return storedTheme === 'light' || storedTheme === 'dark' ? storedTheme : null;
  } catch (error) {
    return null;
  }
};

const storeTheme = (theme) => {
  try {
    localStorage.setItem('theme', theme);
  } catch (error) {
    // The visual theme still changes when storage is unavailable.
  }
};

const updateThemeColor = (theme) => {
  const themeColor = document.getElementById('theme-color');
  if (!themeColor) return;

  const attribute = theme === 'dark' ? 'data-dark' : 'data-light';
  themeColor.setAttribute('content', themeColor.getAttribute(attribute));
};

const setTheme = (theme) => {
  const root = document.documentElement;
  const icon = document.getElementById('theme-icon');
  const useTheme = theme || sessionTheme || getStoredTheme() || root.getAttribute('data-theme') || browserPref;
  const useDarkTheme = useTheme === 'dark';

  if (useDarkTheme) {
    root.setAttribute('data-theme', 'dark');
    updateThemeColor('dark');
  } else {
    root.removeAttribute('data-theme');
    updateThemeColor('light');
  }

  icon.classList.toggle('fa-moon', useDarkTheme);
  icon.classList.toggle('fa-sun', !useDarkTheme);
  document.querySelector('#theme-toggle a').setAttribute('aria-pressed', String(useDarkTheme));
};

const toggleTheme = () => {
  const currentTheme = document.documentElement.getAttribute('data-theme');
  const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
  sessionTheme = newTheme;
  storeTheme(newTheme);
  setTheme(newTheme);
};

const formatVisitCount = (count) => {
  try {
    return new Intl.NumberFormat(document.documentElement.lang || 'en-US').format(count);
  } catch (error) {
    return String(count);
  }
};

const updateVisitCount = () => {
  const counter = document.querySelector('[data-visit-count]');
  if (!counter) return;

  const legacyCount = Number.parseInt(counter.getAttribute('data-legacy-count'), 10) || 0;
  const countUrl = counter.getAttribute('data-count-url');
  counter.textContent = formatVisitCount(legacyCount);

  if (!countUrl || !window.fetch) return;

  window.fetch(countUrl, {
    credentials: 'omit',
    mode: 'cors',
  })
    .then((response) => {
      if (!response.ok) throw new Error('Visit count request failed');
      return response.json();
    })
    .then((data) => {
      const currentCount = Number.parseInt(String(data.count || '').replace(/[^0-9]/g, ''), 10);
      if (Number.isFinite(currentCount)) {
        counter.textContent = formatVisitCount(legacyCount + currentCount);
      }
    })
    .catch(() => {
      // Keep showing the historical count when the service is unavailable or blocked.
    });
};

/* ==========================================================================
   Module scripts run after the document has been parsed.
   ========================================================================== */

(() => {
  updateVisitCount();

  // If the user hasn't chosen a theme, follow the OS preference
  setTheme();
  window.matchMedia('(prefers-color-scheme: dark)')
        .addEventListener("change", (e) => {
          if (!sessionTheme && !getStoredTheme()) {
            setTheme(e.matches ? "dark" : "light");
          }
        });

  // Enable the theme toggle
  const themeButton = document.querySelector('#theme-toggle a');
  themeButton.addEventListener('click', toggleTheme);
  themeButton.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!event.repeat) toggleTheme();
    }
  });

  const contactButton = document.querySelector('.author__contact-toggle');
  const contactLinks = document.getElementById('author-links');
  if (!contactButton || !contactLinks) return;

  const contactWrapper = contactButton.closest('.author__urls-wrapper');
  const scssLarge = '57.8125em'; // Matches $large in _sass/_themes.scss.
  const desktopContact = window.matchMedia(`(min-width: ${scssLarge})`);
  const wechatRow = contactLinks.querySelector('.author__wechat');
  const wechatButton = wechatRow?.querySelector('.author__wechat-trigger');
  const wechatPopover = wechatRow?.querySelector('#wechat-qr');
  let wechatPinned = false;

  const setWechatOpen = (open) => {
    if (!wechatButton || !wechatPopover || wechatPopover.hidden === !open) return;
    if (open) {
      const image = wechatPopover.querySelector('img[data-src]');
      if (image) {
        image.src = image.dataset.src;
        image.removeAttribute('data-src');
      }
    } else {
      wechatPinned = false;
    }
    wechatButton.setAttribute('aria-expanded', String(open));
    wechatPopover.hidden = !open;
  };

  const setContactOpen = (open) => {
    if (!open) setWechatOpen(false);
    if (contactWrapper.classList.contains('is-open') === open) return;
    contactWrapper.classList.toggle('is-open', open);
    contactButton.setAttribute('aria-expanded', String(open));
  };

  if (wechatButton && wechatPopover) {
    wechatButton.addEventListener('click', () => {
      // A click keeps a hover preview open; the next click closes it.
      wechatPinned = !wechatPinned;
      setWechatOpen(wechatPinned);
    });
    wechatRow.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'mouse') setWechatOpen(true);
    });
    wechatRow.addEventListener('pointerleave', () => {
      if (!wechatPinned && !wechatRow.contains(document.activeElement)) setWechatOpen(false);
    });
  }

  contactButton.addEventListener('click', () => {
    setContactOpen(contactButton.getAttribute('aria-expanded') !== 'true');
  });

  const dismissOutside = (target) => {
    if (!contactWrapper.contains(target)) setContactOpen(false);
    else if (!wechatRow?.contains(target)) setWechatOpen(false);
  };
  document.addEventListener('click', (event) => dismissOutside(event.target));

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || event.repeat || event.defaultPrevented) return;
    if (wechatPopover && !wechatPopover.hidden) {
      event.preventDefault();
      setWechatOpen(false);
    } else if (contactWrapper.classList.contains('is-open')) {
      event.preventDefault();
      setContactOpen(false);
      contactButton.focus();
    }
  });

  let desktopLayout = desktopContact.matches;
  const syncContactLayout = (focused) => {
    if (desktopLayout === desktopContact.matches) return;
    desktopLayout = desktopContact.matches;
    setContactOpen(false);
    if (!desktopLayout && contactLinks.contains(focused)) contactButton.focus();
    if (desktopLayout && focused === contactButton) contactLinks.querySelector('a, button')?.focus();
  };
  contactWrapper.addEventListener('focusout', (event) => {
    // Hiding a control at the breakpoint can blur it before matchMedia fires.
    if (!event.relatedTarget) syncContactLayout(event.target);
    dismissOutside(event.relatedTarget);
  });
  desktopContact.addEventListener('change', () => syncContactLayout(document.activeElement));
})();
