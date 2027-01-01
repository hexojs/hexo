'use strict';

const { escapeHTML, stripHTML, unescapeHTML } = require('hexo-util');
const text = value => escapeHTML(String(value ?? ''));
const local = path => text(hexo.config.root + path.replace(/^\//, ''));
const asset = path => /^(?:https?:|\/\/)/i.test(path) ? text(path) : local(path);
const icon = (path, name = '') => `<svg aria-hidden="true" class="${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
const arrow = icon('M4 12h16m-6-6 6 6-6 6', 'arrow');
const turn = icon('M5 19 19 5M6 5h13v13', 'turn');
const pen = icon('M15.5 5.5 18.5 8.5M4 20l4.5-1.5 12-12a2.12 2.12 0 0 0-3-3l-12 12L4 20Zm8 0h8', 'pen');
const brand = '<span class="brand-name">lvery<span class="brand-dot">.</span></span>';

hexo.extend.injector.register('body_begin', '<a class="skip-link" href="#content-inner">跳到正文</a>');

function renderHero(nav) {
  const journal = hexo.theme.config.journal || {};
  return `<header id="page-header" class="full_page journal-header">
    ${nav}
    <div class="journal-hero">
      <div class="hero-copy">
        <p class="eyebrow"><span aria-hidden="true"></span>Lvery’s journal</p>
        <h1 id="site-title">${text(journal.headline_first || '慢一点，')}<br>${text(journal.headline_second || '把日子')}<span>${text(journal.headline_accent || '写下来。')}</span></h1>
        <p class="hero-description">${text(journal.intro)}<span>${text(journal.intro_detail)}</span></p>
        <div class="hero-actions">
          <a class="button-primary" href="#recent-posts">阅读手记 ${arrow}</a>
          <a class="button-text" href="${local('about/')}">关于我 ${turn}</a>
        </div>
        <p class="hero-footnote">生活随笔 <span aria-hidden="true">·</span> 学习记录 <span aria-hidden="true">·</span> 偶然的灵感</p>
      </div>
      <figure class="hero-photo">
        <div class="photo-bed"><img src="${local('img/quiet-room.webp')}" alt="自然光洒进有绿植和木质家具的房间" width="960" height="1200" fetchpriority="high"></div>
        <figcaption><span>给日常，留一点空白。</span><span lang="en">Room for little things.</span></figcaption>
      </figure>
    </div>
  </header>`;
}

function renderEntry(post) {
  const body = post.description || post.excerpt || (post.content || '').split(/<h[1-6]\b/i)[0];
  const description = unescapeHTML(stripHTML(body)).replace(/\s+/g, ' ').trim();
  const excerpt = [...description].slice(0, 100).join('') + ([...description].length > 100 ? '…' : '');
  const category = post.categories.toArray()[0];
  const tags = post.tags?.toArray().slice(0, 3) || [];
  const fallback = local('img/reading-corner.webp');
  const cover = post.cover_type === 'img' && post.cover ? asset(post.cover) : fallback;
  const url = local(post.path);
  const image = post.cover === false ? '' : `<a class="entry-cover" href="${url}" tabindex="-1" aria-hidden="true"><img src="${cover}" data-cover-fallback="${fallback}" alt="" width="1000" height="1000" loading="lazy"></a>`;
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
        <div><p class="section-label" lang="en">Recent notes</p><h2 id="journal-latest">最近写下的</h2></div>
        <a class="section-more" href="${local('archives/')}">所有文章 ${arrow}</a>
      </div>
      <div class="journal-entries">${posts.length ? posts.map(renderEntry).join('') : '<p class="journal-empty">第一篇手记还在路上。</p>'}</div>
      ${pagination}
    </section>
    <section class="journal-discover" aria-label="认识作者与探索内容">
      <a class="about-panel" href="${local('about/')}">
        <div class="panel-top"><img src="${local('img/avatar.svg')}" width="56" height="56" alt="" loading="lazy">${turn}</div>
        <p class="section-label" lang="en">A little about me</p>
        <h2>你好，我是 ${author}。</h2><p>${text(hexo.config.subtitle)}<br>很高兴，在这里遇见你。</p>
        <span class="panel-link">认识一下 ${arrow}</span>
      </a>
      <div class="topics-panel">
        <div class="panel-top"><p class="section-label" lang="en">Find your own pace</p>${icon('M12 20C4 15 1 9 5 6c3-2 6 0 7 2 1-2 4-4 7-2 4 3 1 9-7 14', 'heart')}</div>
        <h2><a href="${local('categories/')}">随处看看 ${turn}</a></h2>
        <nav class="topic-links" aria-label="文章分类">${links.join('') || `<a href="${local('archives/')}">全部文章 ${arrow}</a>`}</nav>
        ${tags.length ? `<nav class="topic-tags" aria-label="文章标签">${tags.map(tag => `<a href="${local(tag.path)}"># ${text(tag.name)}</a>`).join('')}</nav>` : ''}
      </div>
    </section>
    <p class="journal-note">认真生活，也随手记录。<span lang="en">One day, one little note.</span></p>
  </main>`;
}

function renderFooter() {
  return `<footer id="footer" class="journal-footer">
    <div class="footer-main">
      <a class="footer-brand" href="${local('')}" aria-label="Lvery 的博客首页">${brand}</a>
      <p>© ${new Date().getFullYear()} ${text(hexo.config.author)} <span aria-hidden="true">·</span> Powered by Hexo</p>
      <nav aria-label="页脚导航"><a href="${local('archives/')}">归档</a><a href="${local('link/')}">友链</a><a href="https://github.com/lvery" target="_blank" rel="noopener noreferrer">GitHub ${turn}</a></nav>
    </div>
  </footer>`;
}

// Reuse Butterfly's generated navigation, pagination and all article routes.
hexo.extend.filter.register('after_render:html', (html, data) => {
  html = html.replace(/<nav\b[^>]*id="nav"[^>]*>[\s\S]*?<\/nav>/, nav => nav
    .replace(/<span class="site-name">[\s\S]*?<\/span>/, `<span class="site-name">${brand}</span>`)
    .replace(/(<a [^>]*href="https:\/\/app\.pagescms\.org\/"[^>]*>)/, `$1${pen}`)
    .replace(/<i class="[^"]*fa-bars[^"]*"><\/i>/, icon('M4 7h16M4 12h16M4 17h10')));
  html = html.replace(/<footer\b[^>]*id="footer"[^>]*>[\s\S]*?<\/footer>/, renderFooter);
  html = html.replaceAll('<i class="fas fa-arrow-up"></i>', icon('M12 20V4m-6 6 6-6 6 6'))
    .replaceAll('<i class="fas fa-arrows-alt-h"></i>', icon('M3 12h18M7 8l-4 4 4 4m10-8 4 4-4 4'));
  // Butterfly hides headings when top images are disabled. Keep the page title visible.
  html = html.replace(/<header class="not-top-img([^"]*)" id="page-header">([\s\S]*?)<h1 class="title-seo">([\s\S]*?)<\/h1>/,
    '<header class="not-home-page$1" id="page-header">$2<div id="page-site-info"><h1 id="site-title">$3</h1></div>');
  if (!data.page?.__index) return html;
  const nav = html.match(/<nav\b[^>]*id="nav"[^>]*>[\s\S]*?<\/nav>/)?.[0] || '';
  const oldMain = html.match(/<main\b[\s\S]*?<\/main>/)?.[0] || '';
  return html.replace(/<header\b[^>]*id="page-header"[^>]*>[\s\S]*?<\/header>/, () => renderHero(nav))
    .replace(/<main\b[\s\S]*?<\/main>/, () => renderHome(data.page, oldMain));
});
