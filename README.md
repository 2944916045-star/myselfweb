# 云天明 · 踏屍前行

这是我的个人网站，用来展示个人简介、项目、学习方向和开发动态。网站使用原生 HTML、CSS 和 JavaScript，直接加载静态文件，无需安装依赖或构建。

## 本地预览

双击 [index.html](index.html) 即可打开网站。如果电脑装有 Python，也可以在项目目录运行以下命令，再打开 [http://localhost:8000/](http://localhost:8000/)。

```powershell
python -m http.server 8000
```

底部导航可以切换首页、项目、关注和动态。页面通过 URL 哈希定位栏目，例如 `index.html#v-projects` 可直接打开项目页。动态页进入后会请求 GitHub 公开 API，保存上次成功加载的数据，并在请求失败时提供重试。

## 文件结构

| 文件 | 内容 |
| --- | --- |
| [index.html](index.html) | 四个栏目的内容、底部导航、外部链接和网页元信息 |
| [css/base.css](css/base.css) | 主题变量、基础样式、页面骨架和各栏目的背景 |
| [css/home.css](css/home.css) | 首页布局、人物标记、波形和入场动画 |
| [css/components.css](css/components.css) | 通用栏目标题、玻璃卡片和按钮 |
| [css/sections.css](css/sections.css) | 关注、项目和动态页的专用样式 |
| [css/navigation.css](css/navigation.css) | 底部导航、页脚和自定义滚动条 |
| [css/responsive.css](css/responsive.css) | 全站断点调整、减少动态效果及禁用 JavaScript 时的样式 |
| [js/site.js](js/site.js) | 栏目切换、浏览历史、导航指示器、滚动条和功能初始化 |
| [js/home-effects.js](js/home-effects.js) | 首页方格和粒子画布，以及它们与光标的互动 |
| [js/github-activity.js](js/github-activity.js) | GitHub 公开数据请求、渲染、本地缓存和重试 |
| [avatar.webp](avatar.webp)、[bg-wire.webp](bg-wire.webp)、[assets/](assets/) | 头像、背景线稿和项目预览图 |

## 常用修改

- **改简介、社交链接或页脚**。在 [index.html](index.html) 里搜索 `EDIT:`。更换 GitHub 账号时，同时修改首页链接和动态页的 `ghProfileLink`。
- **添加项目或更新记录**。在 [index.html](index.html) 中找到 `v-projects` 或 `v-pulse`，参考已有卡片或更新条目的结构，预览图放在 [assets/](assets/) 中。
- **改配色、动画或手机布局**。全局颜色和间距从 [css/base.css](css/base.css) 的 `:root` 修改。首页交互动效对应 [js/home-effects.js](js/home-effects.js)，全站断点集中在 [css/responsive.css](css/responsive.css)，部分组件的断点也写在各自样式文件里。
- **改 GitHub 动态数据**。在 [js/github-activity.js](js/github-activity.js) 修改请求或展示逻辑。公开 API 会受联网状态和请求限额影响。

样式按 [index.html](index.html) 中的顺序加载，通用断点和动效偏好在末尾覆盖。页面先加载各功能脚本，最后由 [js/site.js](js/site.js) 初始化。
