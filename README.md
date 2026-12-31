# Lvery Hexo Blog

基于 Hexo 7 / Butterfly 的个人博客，以 Markdown 管理文章。界面采用原创的「山野手记」视觉，包含晨夜山景、金线折纸鹤、湖面纸船封面和中文宋体标题。

## 本地运行

    npm ci
    npm run server

默认预览地址为 http://localhost:4000/。依赖版本记录在 package-lock.json 中。

## 写文章和登录

网页写作从博客导航「写文章」进入 Pages CMS。使用 GitHub 账号登录后，选择有权限的仓库和分支，在「博客文章」中新建或编辑文章。

无需另建博客管理员账号；仓库访问权限由 GitHub 和 Pages CMS 管理。本地分支的界面与配置推送后，托管站点和 Pages CMS 才会读取到。此仓库提供 CMS 配置和入口，实际授权及在线发布需在用户的 GitHub / Pages CMS 账号中完成。

后台支持标题、日期、分类、标签、封面和正文。上传图片保存在 source/uploads/，生成后使用 /uploads/ 路径。未设置封面时采用本地纸页插画，也可以在文章 front matter 中设置 cover: /uploads/文件名.jpg。设置 cover: false 可隐藏该篇文章的封面。

本地写作：

    npx hexo new "文章标题"

文章保存在 source/_posts/。编辑 Markdown 后运行：

    npm run build

生成的网站位于 public/。推送到 GitHub 的生产分支后，已连接的 Vercel 项目可以按仓库配置自动构建和发布。

## 界面定制

全部定制通过主题配置、构建过滤器和独立资源实现，无需修改 node_modules。

| 文件 | 用途 |
| --- | --- |
| _config.butterfly.yml | 导航、首页标题与介绍、默认封面、字体和主题色 |
| scripts/journal.js | 生成首页、真实文章列表、分类统计、共用字标与页脚 |
| source/css/journal.css | 全站视觉、阅读排版、响应式与深色模式 |
| source/js/journal.js | 指针景深、阅读进度、导航当前位置与手机菜单的焦点管理 |
| source/img/crane.svg、source/img/flight.svg | 原创折纸鹤与金线飞行轨迹 |
| source/img/dawn.webp、source/img/night.webp | 原创晨景和夜景，随主题切换 |
| source/img/letter.webp | 原创湖面纸船默认封面 |
| source/fonts/journal.woff2、source/fonts/OFL.txt | 约 14 KB 的中文标题字体子集与开源许可 |
| source/img/avatar.svg、source/img/link.svg | 本地头像与友链图标 |
| source/categories/index.md、source/tags/index.md | 分类与标签汇总页 |
| .pages.yml | Pages CMS 的文章字段与媒体目录配置 |

首页主标题来自主题配置的 journal.headline_first、headline_second、headline_accent；介绍来自 journal.intro、intro_detail。站点名称、作者和 SEO 描述仍在 _config.yml 中管理。修改头像可替换 source/img/avatar.svg。

首页通过实际文章、分类和标签生成内容，支持文章分页和无封面文章。首屏用中文标题、纸鹤和山景构图，手机端重新安排画面。文章页延续晨夜山景，桌面正文为 17px、2 倍行高，手机正文为 16px、1.95 倍行高。

标题轻柔入场，纸鹤提供小幅指针景深。触屏设备保持静态，系统设置减少动效时停用景深和平滑滚动。手机导航支持关闭键、Tab 循环、Esc 关闭与关闭后的焦点恢复。文章页顶部提供阅读进度。

右上角胶囊中的日夜按钮和 Butterfly 右下角的深色模式入口共用同一份主题偏好，刷新后保留。只有右侧导航胶囊悬浮，左侧站名随页面滚动。新增插画和字体全部保存在本地，主题本身的图标、分享等第三方资源仍按原配置加载。

public/、db.json、node_modules/ 和本地检查截图不纳入版本控制。本地预览服务由 hexo-server 提供。
