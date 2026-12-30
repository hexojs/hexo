# Lvery Hexo Blog

基于 Hexo 7 / Butterfly 的个人博客，以 Markdown 管理文章。界面采用原创的「展开的纸页」视觉：纸白、墨黑、孔雀蓝，大字号排版与连续折页雕塑。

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
| source/img/fold.svg | 原创连续折页主视觉 |
| tools/create-art.cjs | 无第三方依赖的 SVG 折页生成器，可用 node tools/create-art.cjs 重新生成 |
| source/img/page-study.svg | 原创纸页默认封面 |
| source/img/avatar.svg、source/img/link.svg | 本地头像与友链图标 |
| source/categories/index.md、source/tags/index.md | 分类与标签汇总页 |
| .pages.yml | Pages CMS 的文章字段与媒体目录配置 |

首页主标题来自主题配置的 journal.headline_first、headline_second、headline_accent；介绍来自 journal.intro、intro_detail。站点名称、作者和 SEO 描述仍在 _config.yml 中管理。修改头像可替换 source/img/avatar.svg。

首页通过实际文章、分类和标签生成内容，支持文章分页和无封面文章；未加入虚构文章或访问统计。首屏是非对称的文字与折页构图，手机端重新安排图片和字号。内页使用纸色标题区，正文为 16px、1.95 行高（手机端 1.9）。

动效采用柔和档：标题入场 500ms、主视觉入场 600ms，指针景深最多平移 7px / 5px、旋转 1°。触屏设备保持静态；系统设置减少动效时停用景深和平滑滚动。手机导航支持 Tab 循环、Esc 关闭与关闭后的焦点恢复。文章页顶部提供阅读进度。

深色模式沿用 Butterfly 的右下角「设置 → 深色模式」入口。界面素材全部来自本地 SVG，没有新增远程图片或字体请求。主题本身的图标、分享等第三方资源仍按原配置加载。

public/、db.json、node_modules/ 和本地检查截图不纳入版本控制。本地预览服务由 hexo-server 提供。
