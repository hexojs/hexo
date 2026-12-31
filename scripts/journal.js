'use strict';

const { escapeHTML, stripHTML, unescapeHTML } = require('hexo-util');
const text = value => escapeHTML(String(value ?? ''));
const local = path => text(hexo.config.root + path.replace(/^\//, ''));
const asset = path => /^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(path) ? text(path) : local(path);
const icon = (path, name = '') => `<svg aria-hidden="true" class="${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
const arrow = icon('M4 12h16m-6-6 6 6-6 6', 'arrow');
const turn = icon('M5 19 19 5M6 5h13v13', 'turn');
const spark = '<svg viewBox="0 0 24 24" aria-hidden="true" class="spark" fill="currentColor"><path d="M12 0C13 9 15 11 24 12 15 13 13 15 12 24 11 15 9 13 0 12 9 11 11 9 12 0Z"/></svg>';
const brand = `<span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 52 40" fill="currentColor"><path d="M0 23 7 12l6 2 6 6 1-1 6 4 18-23-9 29-10 9-7-7-9-15Zm20-1-6-19 13 13Zm16 4 4-10 12-3Z"/><path d="m19 25 25-25-15 30Z" fill="var(--gilt)"/><path d="m18 25 10 6-3 7Z" fill="var(--paper)"/><path d="m7 12 5 2-3 2Z" fill="#d4553b"/></svg></span><span class="brand-name">Lvery</span>`;
const themeButton = `<button class="theme-switch" type="button" aria-label="切换日夜景色" hidden>
  ${icon('M21 13a9 9 0 1 1-10-10A7 7 0 0 0 21 13Z', 'to-night')}
  ${icon('M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5', 'to-day')}
</button>`;
const pen = icon('M15.5 5.5 18.5 8.5M4 20l4.5-1.5 12-12a2.12 2.12 0 0 0-3-3l-12 12L4 20Zm8 0h8', 'pen');

hexo.extend.injector.register('body_begin', '<a class="skip-link" href="#content-inner">跳到正文</a>');

function renderHero(nav) {
  const journal = hexo.theme.config.journal || {};
  return `<header id="page-header" class="full_page journal-header">
    ${nav}
    <div class="hero-art" aria-hidden="true">
      <div class="panorama">
        <img class="flight" src="${local('img/flight.svg')}" width="1600" height="760" alt="">
        <img class="paper-crane" src="${local('img/crane.svg')}" width="520" height="302" fetchpriority="high" alt="">
      </div>
    </div>
    <div class="journal-hero">
      <div class="hero-copy">
        <p class="eyebrow" lang="en">${spark} Lvery’s Journal</p>
        <div class="hero-title">
          <h1 id="site-title">${text(journal.headline_first || '日常之间，')}<br>${text(journal.headline_second || '自有')}<span>${text(journal.headline_accent || '旷野。')}</span></h1>
          <span class="seal" aria-hidden="true">手记</span>
        </div>
        <p class="hero-description">${text(journal.intro)}<span>${text(journal.intro_detail)}</span></p>
        <div class="hero-actions">
          <a class="button-primary" href="#recent-posts">翻开手记 ${icon('M12 3v17m-6-6 6 6 6-6')}</a>
          <a class="button-text" href="${local('about/')}">关于我 ${turn}</a>
        </div>
      </div>
    </div>
  </header>`;
}

function renderEntry(post) {
  const body = post.description || post.excerpt || (post.content || '').split(/<h[1-6]\b/i)[0];
  const description = unescapeHTML(stripHTML(body)).replace(/\s+/g, ' ').trim();
  const excerpt = [...description].slice(0, 100).join('') + ([...description].length > 100 ? '…' : '');
  const category = post.categories.toArray()[0];
  const tags = post.tags?.toArray().slice(0, 3) || [];
  const fallback = local('img/letter.webp');
  const cover = post.cover_type === 'img' ? asset(post.cover) : fallback;
  const url = local(post.path);
  const image = post.cover === false ? '' : `<a class="entry-cover" href="${url}" tabindex="-1" aria-hidden="true"><img src="${cover}" data-cover-fallback="${fallback}" alt="" width="1212" height="760" loading="lazy"></a>`;
  return `<article class="journal-entry${!image ? ' entry-no-cover' : ''}">
    ${image}
    <div class="entry-content">
      <div class="entry-meta">
        ${category ? `<a class="entry-category" href="${local(category.path)}">${text(category.name)}</a>` : ''}
        <time datetime="${text(post.date.toISOString())}">${post.date.format('YYYY.MM.DD')}</time>
      </div>
      <h3><a href="${url}">${text(post.title)}</a></h3>
      ${excerpt ? `<p>${text(excerpt)}</p>` : ''}
      <div class="entry-end">
        <a class="entry-read" href="${url}">阅读全文 ${arrow}</a>
        <div class="entry-tags">${tags.map(tag => `<a href="${local(tag.path)}"># ${text(tag.name)}</a>`).join('')}</div>
      </div>
    </div>
  </article>`;
}

function renderHome(page, oldMain) {
  const posts = page.posts.toArray();
  const categories = hexo.locals.get('categories').sort('name', 1).toArray();
  const tags = hexo.locals.get('tags').sort('name', 1).toArray();
  const pagination = oldMain.match(/<nav id="pagination"[\s\S]*?<\/nav>/)?.[0] || '';
  const author = text(hexo.config.author);
  const links = categories.map(item => `<a href="${local(item.path)}">${text(item.name)} <span>${item.length} 篇</span>${arrow}</a>`);
  return `<main id="content-inner" class="journal-home-content" tabindex="-1">
    <section id="recent-posts" aria-labelledby="journal-latest">
      <div class="section-heading">
        <h2 id="journal-latest">${spark} 最新手记</h2>
        <span class="heading-rule"></span>
        <a class="section-more" href="${local('archives/')}">所有文章 ${arrow}</a>
      </div>
      <div class="journal-entries">${posts.length ? posts.map(renderEntry).join('') : '<p class="journal-empty">第一篇手记还在路上。</p>'}</div>
      ${pagination}
    </section>
    <section class="journal-discover" aria-label="认识作者与探索内容">
      <a class="about-panel" href="${local('about/')}">
        <img src="${local('img/avatar.svg')}" width="56" height="56" alt="" loading="lazy">
        <div><h2>你好，我是 <em>${author}</em></h2><p>${text(hexo.config.subtitle)}</p></div>
        ${turn}
      </a>
      <div class="topics-panel">
        <h2><a href="${local('categories/')}">文章分类 ${turn}</a></h2>
        <nav class="topic-links" aria-label="文章分类">${links.join('') || `<a href="${local('archives/')}">全部文章 ${arrow}</a>`}</nav>
        ${tags.length ? `<nav class="topic-tags" aria-label="文章标签">${tags.map(tag => `<a href="${local(tag.path)}"># ${text(tag.name)}</a>`).join('')}</nav>` : ''}
      </div>
    </section>
  </main>`;
}

function renderFooter() {
  return `<footer id="footer" class="journal-footer">
    <div class="footer-main">
      <a class="footer-brand" href="${local('')}" aria-label="Lvery 的博客首页">${brand}</a>
      <p>© ${new Date().getFullYear()} ${text(hexo.config.author)} · Powered by Hexo</p>
      <nav aria-label="页脚导航">
        <a href="${local('archives/')}">归档</a><a href="${local('link/')}">友链</a>
        <a href="https://github.com/lvery" target="_blank" rel="noopener noreferrer">GitHub ${turn}</a>
      </nav>
    </div>
  </footer>`;
}

// Preserve Butterfly's normal menu, pagination and page handlers across layouts.
hexo.extend.filter.register('after_render:html', (html, data) => {
  html = html.replace(/<nav\b[^>]*id="nav"[^>]*>[\s\S]*?<\/nav>/, nav => nav
    .replace(/<span class="site-name">[\s\S]*?<\/span>/, `<span class="site-name">${brand}</span>`)
    .replace(/(<a [^>]*href="https:\/\/app\.pagescms\.org\/"[^>]*>)/, `$1${pen}`)
    .replace('<div id="toggle-menu">', `${themeButton}<div id="toggle-menu">`)
    .replace(/<i class="[^"]*fa-bars[^"]*"><\/i>/, icon('M3 6h18M3 12h18M3 18h12')));
  html = html.replace(/<footer\b[^>]*id="footer"[^>]*>[\s\S]*?<\/footer>/, renderFooter);
  if (!data.page?.__index) return html;
  const nav = html.match(/<nav\b[^>]*id="nav"[^>]*>[\s\S]*?<\/nav>/)?.[0] || '';
  const oldMain = html.match(/<main\b[\s\S]*?<\/main>/)?.[0] || '';
  return html.replace(/<header\b[^>]*id="page-header"[^>]*>[\s\S]*?<\/header>/, () => renderHero(nav))
    .replace(/<main\b[\s\S]*?<\/main>/, () => renderHome(data.page, oldMain));
});
