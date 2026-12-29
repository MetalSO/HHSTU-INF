# HHSTU-INF · 黄科大一站式公共服务平台

HHSTU-INF 是面向黄河科技学院（黄科大）师生的一站式公共服务平台，汇集校园生活信息与学习资源，方便大家找地点、查攻略、备考试。

[访问站点](https://metalso.github.io/HHSTU-INF/) · [贡献指南](CONTRIBUTING.md) · [架构说明](docs/architecture.md) · [设计系统](docs/design-system.md)

## 平台服务

- **校园地图**：查找教学楼、宿舍、食堂和其他校园设施。
- **快递与食堂**：按快递公司查找取件点，查看食堂位置。
- **新生路线图**：查看报到点和进出校园路线。
- **新生答疑**：解答报到、住宿、选课和校园生活中的常见问题。
- **公共课复习资料库**：按课程整理复习大纲、考试要求、课程笔记和配套课件。

## 当前版本

「主页」汇总站点服务，可直接进入地图、报到路线、生活指南和学习资料。从顶部「校园导航」可查看校园地图、新生路线图、快递站点和食堂位置。「新生答疑」整理了报到和校园生活常见问题。

「资源中心」按课程列出文章和配套资料。打开讲义可下载完整 PDF 和一页速记。理科每节附随堂题，选答后即可看解析。也可以先做练习册，再点击首页的页码核对答案。毛概按大纲分节，点选关键词可看释义。

图解可逐步查看、调速、拖动回放或展开完整文字。哈夫曼树可输入自己的权值。AI 文章中的本站导读与译文分开标注。

按 K 搜索校园地图、快递公司、新生答疑、文章、章节和附件名，用上下方向键选择结果，按 Enter 打开，按 Esc 关闭。多个关键词用空格分隔，搜索结果会高亮正文摘要中的匹配词。校园信息和资源标题可以在全文索引加载失败时继续检索。打开失效链接时，也可以在 404 页直接搜索。

在校园地图上双击想查看的位置即可放大，放大后可用鼠标拖动或在触摸屏上滑动。用 Tab 聚焦地图后，可用方向键平移，按 + 或 - 缩放，按 0 恢复原始比例。

资源中心将关键词、标签、排序和分类写入网址，复制链接即可分享当前筛选条件。清空筛选时保留排序。全站搜索框的输入不会写入网址。

「我的书签」汇总各篇文章已收藏的章节，回到对应章节可取消书签。阅读页可切换连续与分章模式。书签、字号、最近十篇文章和上次阅读章节仅保存在当前浏览器中。清除历史会一并清除阅读位置，保留书签和阅读偏好。

## 运行

使用 Node.js 24 和 npm，在仓库根目录执行以下命令。

```sh
npm ci
npm run check
npm run build
npm run preview
```

打开 http://localhost:4321/HHSTU-INF/ 。开发页面时可用 `npm run dev`，完整搜索索引和旧地址跳转在生产构建阶段生成，验证它们请使用 preview。

## 测试和发布

构建后运行 `npm test`，自动先跑 Vitest，再跑 Playwright。只测纯逻辑时可运行 `npm run test:unit`。Windows 使用本机 Edge，其他平台先执行 `npx playwright install chromium`。测试会启动独立的预览服务，从 14321 开始选择可用端口，结束后自动关闭。

GitHub Actions 在拉取请求和 main 分支执行检查、构建与浏览器测试。只有 main 的非拉取请求任务可以部署 Pages。站点域名与子路径见 astro.config.mjs。

## 项目目录

```text
content/             校园信息、文章、课程清单 courses.json 和附件清单 files.json
typst/               课程排版与教学组件
public/              原样发布的图片、校园地图和下载附件
scripts/             Node.js 构建脚本、Markdown 插件和构建后处理
src/
  pages/             页面路由、RSS 和站点地图
  layouts/           全站布局与导航
  components/        全站页脚、公共插画与可复用界面组件
  features/          按功能组织组件、交互与专属样式
    home/            首页与课程预览
    about/           关于页插画与文章列表
    contact/         联系页插画与交互
    resources/       资源卡片、筛选、排序与分页
    search/          全站搜索与搜索框
    reader/          阅读器、历史与书签
    visualization/   交互式教学演示
  lib/               校园数据、资源目录和搜索分词
  scripts/           浏览器交互和本地存储
  styles/            全局样式和共享样式
  content.config.ts  内容集合与字段校验
tests/               Vitest 单元测试、Playwright 回归测试和预览服务
.github/workflows/   自动检查和发布
```

新增资料请参阅 [贡献指南](CONTRIBUTING.md)。修改已有附件路径时，请同步检查下载链接和旧地址跳转。

## 数据流

- content/campus/ 存放地图、取件点和答疑内容，由 src/lib/campus.ts 校验。答疑条目的 id 用于分享链接，请保持稳定。生产构建用 Sharp 生成首页地图预览，校园导航保留原图。
- Astro 从 content 递归读取 Markdown，按 src/content.config.ts 校验元数据。src/lib/catalog.ts 关联附件、生成路径并排除草稿。
- scripts/compile-courses.mjs 从同一份 Typst 源稿生成网页课程、完整讲义、速记和练习册。新资料的录入方式见[贡献指南](CONTRIBUTING.md)。
- scripts/chapters.mjs 解析固定章节 ID、演示插槽及索引文本，catalog.json 输出已发布内容。正文在静态 HTML 中完整可读，脚本在浏览器端增强交互。
- scripts/postbuild.mjs 检查静态链接、创建旧地址跳转和 resources.json，向 Pagefind 写入分章记录。中文使用相邻双字和单字检索，再以原文核对命中结果。PDF、PPTX 仅按文件名和分类检索。
- dist 是可重建产物，包含 rss.xml 和 sitemap.xml。同一目录只允许一个 npm run build 运行。构建会清理此目录，请勿手工存放资料。
