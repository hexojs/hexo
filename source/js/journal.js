(() => {
  'use strict';

  let sidebarObserver;
  let removeMenuKeyboardHandler;
  let pageController;

  const enhance = () => {
    pageController?.abort();
    pageController = new AbortController();
    const signal = pageController.signal;
    const main = document.getElementById('content-inner');
    if (main) main.tabIndex = -1;
    document.querySelectorAll('img[data-cover-fallback]').forEach(image => {
      const fallback = () => { image.src = image.dataset.coverFallback; };
      image.addEventListener('error', fallback, { once: true, signal });
      if (image.complete && !image.naturalWidth) fallback();
    });

    let progress = document.querySelector('.reading-progress');
    if (document.getElementById('post')) {
      if (!progress) {
        progress = document.createElement('div');
        progress.className = 'reading-progress';
        progress.setAttribute('aria-hidden', 'true');
        document.body.append(progress);
      }
      let frame;
      const updateProgress = () => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          const article = document.getElementById('article-container');
          if (!article) return;
          const bottom = article.getBoundingClientRect().bottom + window.scrollY;
          const lastScroll = document.documentElement.scrollHeight - window.innerHeight;
          const distance = Math.min(lastScroll, Math.max(bottom - window.innerHeight * .75, 180));
          const value = distance > 0 ? Math.min(1, Math.max(0, window.scrollY / distance)) : 1;
          progress.style.setProperty('--reading-progress', String(value));
        });
      };
      window.addEventListener('scroll', updateProgress, { passive: true, signal });
      window.addEventListener('resize', updateProgress, { passive: true, signal });
      signal.addEventListener('abort', () => cancelAnimationFrame(frame), { once: true });
      updateProgress();
    } else {
      progress?.remove();
    }
    document.querySelectorAll('button[title]:not([aria-label])').forEach(button => {
      button.setAttribute('aria-label', button.title);
    });

    const normalize = path => decodeURI(path).replace(/index\.html$/, '').replace(/\/?$/, '/');
    const currentPath = normalize(window.location.pathname);
    const navigation = document.querySelectorAll('.menus_items a.site-page');

    navigation.forEach(link => {
      link.removeAttribute('aria-current');
      const destination = new URL(link.href, window.location.href);
      if (destination.origin !== window.location.origin) return;
      const linkPath = normalize(destination.pathname);
      if (currentPath === linkPath) {
        link.setAttribute('aria-current', 'page');
      } else if (linkPath !== '/' && currentPath.startsWith(linkPath)) {
        link.setAttribute('aria-current', 'location');
      }
    });

    const toggle = document.querySelector('#toggle-menu .site-page');
    const sidebar = document.getElementById('sidebar-menus');
    const mask = document.getElementById('menu-mask');
    if (!toggle || !sidebar || !mask) return;

    let button = toggle;
    if (toggle.tagName !== 'BUTTON') {
      button = document.createElement('button');
      button.type = 'button';
      button.className = toggle.className;
      button.innerHTML = toggle.innerHTML;
      toggle.replaceWith(button);
      button.addEventListener('click', event => {
        if (sidebar.classList.contains('open')) {
          event.stopPropagation();
          mask.click();
        }
      });
    }
    button.setAttribute('aria-label', '打开导航菜单');
    button.setAttribute('aria-controls', sidebar.id);
    sidebar.setAttribute('aria-label', '站点导航');
    sidebar.setAttribute('role', 'navigation');

    let close = sidebar.querySelector('.menu-close');
    if (!close) {
      close = document.createElement('button');
      close.type = 'button';
      close.className = 'menu-close';
      close.setAttribute('aria-label', '关闭导航菜单');
      close.textContent = '×';
      sidebar.prepend(close);
    }
    close.addEventListener('click', () => mask.click(), { signal });

    const syncMenu = () => {
      const open = sidebar.classList.contains('open');
      button.setAttribute('aria-expanded', String(open));
      button.setAttribute('aria-label', open ? '关闭导航菜单' : '打开导航菜单');
      const returnFocus = !open && sidebar.contains(document.activeElement);
      sidebar.inert = !open;
      if (open) close.focus({ preventScroll: true });
      if (returnFocus) button.focus({ preventScroll: true });
    };

    sidebarObserver?.disconnect();
    sidebarObserver = new MutationObserver(syncMenu);
    sidebarObserver.observe(sidebar, { attributes: true, attributeFilter: ['class'] });
    syncMenu();

    removeMenuKeyboardHandler?.();
    const handleMenuKey = event => {
      if (!sidebar.classList.contains('open')) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        mask.click();
        button.focus();
      } else if (event.key === 'Tab') {
        const links = [...sidebar.querySelectorAll('a[href], button')];
        const first = links[0];
        const last = links[links.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener('keydown', handleMenuKey);
    removeMenuKeyboardHandler = () => document.removeEventListener('keydown', handleMenuKey);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', enhance, { once: true });
  } else {
    enhance();
  }
  document.addEventListener('pjax:complete', enhance);
})();
