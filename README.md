# Lvery Hexo Blog

基于 Hexo 7 / Butterfly 的个人博客，以 Markdown 管理文章。界面采用用户提供的「韩式极简」规范：暖白画布、石板蓝文字、藕粉与鼠尾草绿细节、自然光摄影、24px 卡片圆角和大留白。

## 本地运行

    npm ci
    npm run server

默认预览地址为 http://localhost:4000/。构建命令：

    npm run clean
    npm run build

产物位于 public/。已连接的 Vercel 项目从生产分支 main 构建；Vercel 的 Production Branch 应配置为 main。重新部署时应检查对应提交，而不是重新构建旧提交。

## 写文章与登录

从导航「写文章」进入 Pages CMS，使用 GitHub 账号登录，选择有权限的仓库及分支，然后在「博客文章」中新建或编辑文章。无需另建博客管理员账号，实际授权由 GitHub 与 Pages CMS 管理。

后台支持标题、日期、分类、标签、封面和正文。图片上传至 source/uploads/，生成后使用 /uploads/ 路径。文章未设置封面时采用本地阅读角照片；使用 cover: /uploads/文件名.jpg 可替换，使用 cover: false 可隐藏封面。失效的首页封面会自动回退到默认图片。

本地写作：

    npx hexo new "文章标题"

文章保存在 source/_posts/。编辑 Markdown 后构建并推送至 main。文章内容、现有路由、分类统计、友链与 CMS 配置沿用原项目。

## 界面定制

| 文件 | 用途 |
| --- | --- |
| _config.butterfly.yml | 导航、首页文案、默认封面、字体栈与主题色 |
| scripts/journal.js | 首页、真实文章列表、分类统计、共用字标与页脚 |
| source/css/journal.css | 配色、字号、间距、阅读排版、响应式与浅色表面 |
| source/js/journal.js | 失效图片回退、阅读进度、导航当前位置与手机菜单键盘交互 |
| source/img/quiet-room.webp | 首页自然光室内照片 |
| source/img/reading-corner.webp | 默认文章封面 |
| source/img/avatar.svg、source/img/link.svg | 原创字母头像和友链图标 |
| docs/photography.md | 摄影来源及处理记录 |
| .pages.yml | Pages CMS 字段与媒体目录 |

全站最大内容宽度为 1040px，桌面区块间距 128px，卡片内边距 32px。字体栈为 Pretendard、Apple SD Gothic Neo、PingFang SC、system-ui、sans-serif；未安装 Pretendard 的设备使用规范允许的系统回退，不额外请求远程字体。正文为 16px / 1.75，显示标题为 34px / 1.3，字体权重采用 300–500。英文辅助文案使用正常大小写及字距。

浅色是本次设计的明确约束，因此已关闭日夜切换和自动深色模式。旧浏览器主题偏好也不会改变页面的浅色表面。右侧导航胶囊单独悬浮，左侧字标随页面滚动；手机端使用折叠菜单，支持关闭按钮、Tab 循环、Esc 关闭及焦点恢复。减少动态效果设置生效时停用卡片位移、图片缩放和平滑滚动。

所有定制均在主题配置、构建过滤器与 source 资源中实现，不修改 node_modules，也不添加新的运行依赖。页面摄影为本地 WebP；主题的图标和分享功能仍遵循 Butterfly 自身的资源配置。

public/、db.json、node_modules/ 和 tmp/ 中的本地验证脚本、截图不纳入版本控制。
