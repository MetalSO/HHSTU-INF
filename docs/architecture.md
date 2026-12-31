# 项目架构

站点由 Astro 生成静态文件并部署到 GitHub Pages。页面负责组装，功能模块持有交互状态，共用组件只依赖展示参数和设计变量。URL 一律相对于 BASE_URL 生成。

## 内容与构建

Typst 讲义由 `typst/course.typ` 保存可读正文和教学组件数据。`scripts/compile-courses.mjs` 在构建时生成 Markdown、公式 SVG 和分版 PDF。网页和打印版都读取同一份题目、表格与解析。速记版必须为一页，练习册题数必须与网页相同。输出清单只清理此前生成的文件，原始附件仍由资料清单管理。

1. content.config.ts 校验 Markdown 元数据，lib/courses.ts 校验板块。文章与附件通过 courseId 关联课程，category 仅用于展示和兼容输出。lib/attachments.ts 校验附件路径，lib/catalog.ts 过滤草稿并校验资源 ID 与附件关联。lib/routes.ts 集中维护导航、站点路径和历史分类锚点。
2. scripts/chapters.mjs 在 Markdown 语法树上一次提取固定锚点、正文和演示指令。解析脚本内容参与 Astro 缓存版本，修改插件后会重新解析。
3. catalog.json 包含已发布的章节文本，library.json 提供书签和最近阅读所需的章节标题。二者和阅读页共用 lib/markdown.ts 的章节提取与锚点校验。二者均公开可读，不得写入私有数据。
4. scripts/postbuild.mjs 调度 build-maps、legacy-redirects、validate-links 和 search-index。构建输出 resources.json 保留旧格式。Pagefind 按章节建立索引。链接检查覆盖静态页面、样式和脚本、地图展示图、搜索结果中的链接和讲义版本，以及索引对应的章节锚点。新增页面时同步考虑 sitemap。
5. scripts/build.mjs 将构建、预览图生成和后处理置于同一构建锁内。生产测试读取 dist，测试期间禁止覆盖。

## 页面与状态

- resources/index.astro 生成板块入口，resources/[category].astro 生成各板块及 all 聚合页。旧分类锚点保留查询参数并跳转。入口首次跨板块查询时才按需读取聚合页的 .collection，这个片段由同一个 Shelf 生成。修改片段结构时同步检查 collection.ts 和 controller.ts。
- features/resources/state.ts 实现网址读写、排序和分页边界。collection.ts 通过稳定 ID 关联静态链接与结构化元数据，filter.ts 计算筛选结果和命中章节。controller.ts 收集用户输入，丢弃过期的异步结果，统一更新网址和视图。分类由当前静态路由确定。
- lib/handouts.ts 为课程列表、阅读页和全站搜索生成相同的 PDF 版本链接。features/search/matches.ts 处理课程简称和版本名，engine.ts 负责正文索引、超时和部分失败处理。features/resources/results.ts 将章节命中合并到对应文章下，保留各章链接。
- 资源中心首次检索时并行请求全部资源页和正文索引。features/resources/collection.ts 在独立文档内检查卡片与附件，controller.ts 只挂载当前查询的结果。正文较慢时先开放标题和附件，退出检索时取消目录请求。加载失败可按原条件重试或直接打开全部资源页。
- features/search/sources.ts 从校园信息、答疑、课程和资料生成紧凑的 JSON。direct.ts 同步匹配本地链接，dialog.ts 管理快捷键、焦点与结果列表。静态元数据独立于全文索引，索引失败时仍可按地点、标题、文件名和讲义版本查找。
- features/campus/places.ts 为地图目录和全站搜索提供相同的楼号与地点匹配。navigation.ts 同步地图、分享锚点和浏览历史。viewport.ts 在正向图纸上处理标记、缩放与拖动。构建核对底图尺寸并为 PNG 生成等尺寸 WebP。展示副本加载失败时脚本尝试原图，禁用脚本时保留三张地图、原图下载、地点目录和静态锚点。
- features/reader/reader.ts 按二级标题分章，保留无脚本阅读。reading-bar.ts 管理目录定位和小屏导航，阅读进度与正文锚点使用相同的滚动偏移。切换模式和调整排版时按可见内容的位置变化补偿滚动。长段落优先定位到文字，缺少光标定位接口时按段落对齐。只有章节级进度写入存储。
- scripts/storage.ts 封装浏览器存储，features/reader/storage.ts 管理历史、设置、跨版本书签和旧章节映射。发现阅读历史或书签时，library.ts 才请求 library.json，按全站已发布文章校验记录，再按所在课程筛选。其他标签页首次写入记录也会触发加载。更改 ID 之前先规划迁移。

## 首页阅读插画

`features/home/Landscape.astro` 保留原画、替代文本和摸猫按钮。浅色主题按浏览器本地时间显示晨光（5 点至 9 点前）、晚霞（17 点至 20 点前）或日光。深色主题使用 `Moonlight.astro` 的独立灯光层。月亮和窗灯在静态模式下也可见，萤火虫跟随画布暂停和恢复。

`reading-motion.ts` 在插画进入视口且允许动态效果时加载 PixiJS，负责暂停、恢复和释放资源。`reading-pose.ts` 计算风力、各发束的回弹、肩部起伏和黑猫动作。`reading-scene.ts` 按 1672 × 941 原画坐标绑定网格与关节，`reading-details.ts` 绘制眼睑、书页、落叶、飞鸟、喷泉和光斑。

调整动作时，修改 `reading-garden.ts` 中对应图层的顶点权重。树冠、草丛、人物和前景花朵各有独立网格，人物和前发共用 `hairRoots`。地面树影用透明贴图，底图只在云层和喷泉内部变形。调大风力和呼吸幅度时，检查叶隙、发梢、裙边与袖口，确认地砖、树干和椅背板缝保持稳定。

运行 `npm run dev`，在终端给出的首页地址末尾加 `?motion`，例如 `/HHSTU-INF/?motion`。允许动态效果后可调节风力、发丝弹性与阻尼、呼吸幅度和眨眼间隔。播放时点击动作可立即预览，暂停时点击动作可查看关键帧，再用「前进一帧」检查接缝。刷新页面恢复默认值。生产构建会移除面板。

修改原画、分层轮廓或遮挡区补画 `scripts/reading-background.webp` 后，在仓库根目录运行 `node scripts/reading-atlas.mjs`，一起提交生成的 `reading-atlas.webp` 与 `reading-atlas.json`。补画与原画使用相同坐标，只在生成图集时读取。图层按从前到后的顺序提取，渲染时从底图向前叠放。换图时同步核对按钮命中区、关节坐标和 `tests/reading-scene.spec.ts` 的取样区域。

## 演示扩展

- Typst 的 `#derive`、`#facts` 和 Markdown 的 `lesson` 围栏都交给 `scripts/chapters.mjs` 解析。`registry.ts` 校验图解参数，固定演示则从 `demos/*.ts` 自动加载。算法可参考 `huffman.ts`，把计算与绘制分开。
- `DemoFrame.astro` 按数据选择符号推演、数组、表格、知识点列表或专用图形。新增专用图形时同时在 `types.ts` 和 `DemoFrame.astro` 登记名称和组件。`indexed.ts` 保留数组原始下标，`focus.ts` 校验表格选区。单步、播放、倍速、拖动和键盘操作由 `PlaybackControls.astro` 与 `player.ts` 统一处理。
- 同一节中的符号和示意图共用 GSAP 时间轴。步号从 0 开始，`data-move` 指定逐步位移，`data-regions` 指定选框位置和尺寸，`data-window="1 3"` 表示从第 1 步显示到第 3 步前，`data-draw` 指定路径绘制完成的步号。路径需设置 `pathLength="1"`。用初始坐标和绝对目标表示状态，保证倒放能回到原位。
- 阅读页保留「完整步骤」或「全部释义」，无脚本时可直接阅读。用户启用减少动态效果后可以按步查看。图形中的关键数据和结论也应写进文字。

新增交互类型时先给输入、边界、每步结果写 Vitest，再用 Playwright 从真实文章测试操作、窄屏、键盘和减少动态效果。测试文件分别放在 tests/unit 和 tests 下。`tests/course-coverage.spec.ts` 检查小节覆盖、窄屏回放、练习反馈及下载入口。`tests/course-scenes.spec.ts` 检查具体坐标和往返切换。依次运行 `npm run check`、`npm run build` 和 `npm test`，测试期间保留当前生产构建。

具体内容写法见[贡献指南](../CONTRIBUTING.md)，控件与动画见[设计系统](design-system.md)。
