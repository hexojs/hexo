'use strict';

const { escapeHTML, stripHTML } = require('hexo-util');
const text = value => escapeHTML(String(value ?? ''));
const local = path => text(hexo.config.root + path.replace(/^\//, ''));
const asset = path => /^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(path) ? text(path) : local(path);
const arrow = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const brand = '<span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 36 36" fill="none"><path d="M9 6v24h19M16 6v17h12" stroke="currentColor" stroke-width="3.2"/></svg></span><span class="brand-name">Lvery<span class="brand-dot">.</span></span>';

hexo.extend.injector.register('body_begin', '<a class="skip-link" href="#content-inner">跳到正文</a>');

function renderHero(nav) {
  const journal = hexo.theme.config.journal || {};
  return '<header id="page-header" class="full_page journal-header">' + nav +
    '<div class="journal-hero"><div class="hero-copy">' +
    '<p class="eyebrow"><span class="status-dot" aria-hidden="true"></span>LVERY’S PERSONAL JOURNAL</p>' +
    '<h1 id="site-title">' + text(journal.headline_first || '日常之间，') + '<br>' +
    text(journal.headline_second || '自有') + '<span>' + text(journal.headline_accent || '旷野。') + '</span></h1>' +
    '<p class="hero-description">' + text(journal.intro || '记录生活的切片，也收集思考的回响。') +
    '<br><span>' + text(journal.intro_detail || '写给此刻，也留给未来。') + '</span></p>' +
    '<div class="hero-actions"><a class="button-primary" href="#recent-posts">翻开这一页' + arrow + '</a>' +
    '<a class="button-text" href="' + local('about/') + '">认识一下<span aria-hidden="true">↗</span></a></div>' +
    '<div class="hero-footnote"><span class="fine-line" aria-hidden="true"></span>保持好奇，保持记录。</div></div>' +
    '<figure class="hero-art" aria-label="原创折页主视觉"><div class="art-guides" aria-hidden="true"><span>FIG. 01</span><span>A PAGE, UNFOLDING</span></div>' +
    '<div class="art-orbit" aria-hidden="true"></div><div class="art-sculpture"><img src="' + local('img/fold.svg') +
    '" width="760" height="680" alt="一张连续扭转的纸页，在光线中呈现银绿与孔雀蓝" fetchpriority="high"></div>' +
    '<figcaption><span class="art-caption-line" aria-hidden="true"></span><span>一页之间，无限可能。<small>THE ART OF EVERYDAY</small></span></figcaption></figure></div>' +
    '<div class="hero-bottom"><span>生活 · 学习 · 灵感</span><a href="#recent-posts">向下探索 <span aria-hidden="true">↓</span></a><span class="hero-edition">A LITTLE SPACE FOR BIG THOUGHTS</span></div></header>';
}

function renderEntry(post, index) {
  const date = post.date.format('YYYY.MM.DD');
  const description = stripHTML(post.description || post.excerpt || post.content || '').replace(/\s+/g, ' ').trim();
  const excerpt = [...description].slice(0, 105).join('') + ([...description].length > 105 ? '…' : '');
  const category = post.categories.toArray()[0];
  const cover = post.cover_type === 'img' ? asset(post.cover) : local('img/page-study.svg');
  const image = post.cover === false ? '' : '<a class="entry-cover" href="' + local(post.path) + '" tabindex="-1" aria-hidden="true">' +
    '<img src="' + cover + '" data-cover-fallback="' + local('img/page-study.svg') + '" alt="" width="900" height="680" loading="lazy"></a>';
  return '<article class="journal-entry' + (!image ? ' entry-no-cover' : '') + '">' + image +
    '<div class="entry-content"><div class="entry-kicker"><span>' + (index === 0 ? '最新随笔' : '往日记录') + '</span><span class="entry-index">' + String(index + 1).padStart(2, '0') + '</span></div>' +
    '<div class="entry-meta"><time datetime="' + text(post.date.toISOString()) + '">' + date + '</time>' + (category ? '<span aria-hidden="true">/</span><a href="' + local(category.path) + '">' + text(category.name) + '</a>' : '') + '</div>' +
    '<h3><a href="' + local(post.path) + '">' + text(post.title) + '</a></h3><p>' + text(excerpt) + '</p>' +
    '<a class="entry-read" href="' + local(post.path) + '">阅读全文<span class="round-arrow">' + arrow + '</span></a></div></article>';
}

function renderHome(page, oldMain) {
  const posts = page.posts.toArray();
  const postCount = hexo.locals.get('posts').length;
  const categories = hexo.locals.get('categories').sort('name', 1).toArray();
  const tags = hexo.locals.get('tags').sort('name', 1).toArray();
  const categoryLinks = categories.map(category => '<a href="' + local(category.path) + '"><span>' + text(category.name) + '</span><span class="topic-count">' + category.length + ' 篇</span>' + arrow + '</a>').join('');
  const tagLinks = tags.map(tag => '<a href="' + local(tag.path) + '"># ' + text(tag.name) + '</a>').join('');
  const pagination = oldMain.match(/<nav id="pagination"[\s\S]*?<\/nav>/)?.[0] || '';
  const author = text(hexo.config.author);
  return '<main id="content-inner" class="journal-home-content" tabindex="-1"><section id="recent-posts" aria-labelledby="journal-latest">' +
    '<div class="section-heading"><div><p class="eyebrow">THE LATEST CHAPTER</p><h2 id="journal-latest">新的一页<span class="heading-dot">.</span><sup>' + String(postCount).padStart(2, '0') + '</sup></h2></div>' +
    '<a class="section-more" href="' + local('archives/') + '">所有文章' + arrow + '</a></div>' +
    '<div class="journal-entries">' + (posts.length ? posts.map(renderEntry).join('') : '<p class="journal-empty">第一篇故事，正在酝酿中。</p>') + '</div>' + pagination + '</section>' +
    '<section class="journal-discover" aria-label="认识作者与探索内容"><div class="about-panel"><div class="panel-topline"><span class="eyebrow">THE PERSON BEHIND THE PAGES</span><span class="panel-star" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none"><path d="M16 2v28M2 16h28M6 6l20 20M6 26 26 6" stroke="currentColor" stroke-width="1"/></svg></span></div>' +
    '<div class="about-panel-content"><img src="' + local('img/avatar.svg') + '" width="72" height="72" alt="' + author + ' 的头像" loading="lazy"><div><h2>你好，我是 ' + author + '<span class="heading-dot">.</span></h2><p>在日常里发现有趣，在记录中留下自己。</p></div></div>' +
    '<div class="about-panel-bottom"><span>这个小站，装着我的生活与思考。</span><a href="' + local('about/') + '" aria-label="了解更多关于 ' + author + '">' + arrow + '</a></div></div>' +
    '<div class="topics-panel"><div class="panel-topline"><h2>循着兴趣，随处走走</h2><span class="eyebrow">EXPLORE</span></div>' +
    '<nav class="topic-links" aria-label="文章分类">' + (categoryLinks || '<a href="' + local('archives/') + '">全部文章' + arrow + '</a>') + '</nav><div class="topic-tags">' + tagLinks + '</div></div></section>' +
    '<div class="journal-closing"><span class="closing-mark" aria-hidden="true">L.</span><p>有些瞬间，<span>值得多停留一会儿。</span></p><span class="eyebrow">THANKS FOR STOPPING BY</span></div></main>';
}

function renderFooter() {
  return '<footer id="footer" class="journal-footer"><div class="footer-main"><a class="footer-brand" href="' + local('') + '" aria-label="Lvery 的博客首页">' + brand + '</a>' +
    '<p>给生活留白，给想法一个去处。</p><nav aria-label="页脚导航"><a href="' + local('archives/') + '">文章归档</a><a href="' + local('link/') + '">朋友们</a><a href="https://github.com/lvery" target="_blank" rel="noopener noreferrer">GitHub <span aria-hidden="true">↗</span></a></nav></div>' +
    '<div class="footer-bottom"><span>© ' + new Date().getFullYear() + ' ' + text(hexo.config.author) + ' · 记录，持续发生。</span><span>CRAFTED WITH CURIOSITY <span class="footer-small-dot" aria-hidden="true"></span> POWERED BY HEXO</span></div></footer>';
}

hexo.extend.filter.register('after_render:html', (html, data) => {
  html = html.replace(/<span class="site-name">[\s\S]*?<\/span>/, '<span class="site-name">' + brand + '</span>');
  html = html.replace(/<footer\b[^>]*id="footer"[^>]*>[\s\S]*?<\/footer>/, renderFooter());
  if (!data.page?.__index) return html;
  const nav = html.match(/<nav\b[^>]*id="nav"[^>]*>[\s\S]*?<\/nav>/)?.[0] || '';
  const oldMain = html.match(/<main\b[\s\S]*?<\/main>/)?.[0] || '';
  return html.replace(/<header\b[^>]*id="page-header"[^>]*>[\s\S]*?<\/header>/, () => renderHero(nav))
    .replace(/<main\b[\s\S]*?<\/main>/, () => renderHome(data.page, oldMain));
});
