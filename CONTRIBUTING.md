# 添加资料

## 编写课程

期末讲义按原资料拆到小节。理科每节先交代题设和符号读法，再用同一组数推演，最后留一道带解析的随堂题。题干要能单独作答，写清初值、单位、编号起点和用到的表项。若配套答案与题面矛盾，保留题号并写明复算依据。文科每节用关键词和简明释义，不加判分题。

### 逐步推演与知识点

图解标识在文章内唯一，以小写英文字母开头，只用小写英文字母和连字符。每个分步图解至少两步。

同一组符号需要移项或逐步化简时，可使用 `#derive`。每步依次填写上行、下行、讲解。用空格分隔符号，用星号前缀高亮。同名符号按出现顺序移动，纸质版保留分步推导。

```typst
#derive("implication", "去掉蕴含箭头",
  ("P → Q", "先看前件", "找出箭头左边的 P。"),
  ("*¬P ∨ Q", "否定前件", "把箭头改为或，后件不变。"),
)
```

- 数组题给 `#derive` 指定 `index-from: 0` 或 `index-from: 1`。首行用空格隔开 2 到 8 个值。缩小查找区间时只保留能在原数组中唯一定位的连续片段。
- 查表题指定 `rows`，第一行是表头，下面放 2 到 4 行数据，每行 2 到 4 列。每步的第四项依次为起始行、起始列、行数、列数。行列从 1 开始，表头不计入。例子中的选框先覆盖成绩列，再移到第二行。
- 需要专用图形时用 `diagram` 指定已注册的图形。核对图形内的题设、数据和步数。数组、表格和专用图形三者选一。

```typst
#derive("scores", "找出最高分对应的学生",
  rows: (("姓名", "成绩"), ("甲", "72"), ("乙", "91")),
  ("72 *91", "最高分 91", "先在成绩列中比较。", (1, 2, 2, 1)),
  ("乙 *91", "学生 乙", "回到最高分所在行，向左读姓名。", (2, 1, 1, 2)),
)
```

知识点用 `#facts`。每条依次写关键词、一句话结论和补充释义。读者可点选、连续播放或展开「全部释义」。纸质稿保留全部内容。

```typst
#facts("principles", "工作方法",
  ("实事求是", "从实际出发", "研究事物的内部联系和规律。"),
  ("群众路线", "从群众中来，到群众中去", "集中群众意见，再回到群众实践中检验。"),
)
```

### 打印版

`course.with` 的 `editions` 定义分版 PDF。每个版本有小写英文键和中文 `name`，从 `chapters`、`points`、`exercises: true` 中选一个来源。标题自带大纲序号时可传 `numbered: false`。完整配置可参考 `content/courses/discrete-math/discrete-review.typ`。

- `chapters` 按固定标识筛选原章节。
- `notes` 版本的 `points` 每条用一个全角空格分隔主题和正文，如 `"队列　先入先出。"`。构建会检查是否恰好一页。
- `drills` 版本设置 `exercises: true`，练习册按正文顺序提取全部 `#exercise`。答案与解析另起一页，各题附原小节名。无需抄写第二份题目。

### 完整讲义示例

讲义源文件放在 `content/courses/<课程 id>/<文章 id>.typ`，可参考离散数学。运行 `npm ci` 后，在 Windows 使用微软雅黑，在 Linux 安装 fonts-noto-cjk。开发预览、检查和构建会自动调用 Typst，生成的 `content/generated/` 与 `public/handouts/` 由编译器独占管理。单独调试可执行 `node scripts/compile-courses.mjs`。

```typst
#import "/typst/course.typ": *
#show: course.with((
  id: "math-review", courseId: "discrete-math",
  title: "容斥练习", date: "2026-12-28", layout: "book",
  summary: "从两个集合的人数扣除重复计算的交集。", tags: ("集合",),
  cover: (type: 1, label: "离散数学"),
), editions: (
  drills: (name: "逐节练习册", exercises: true),
  notes: (name: "考前一页速记", points: ("并集　两个集合人数相加，再减去交集人数。",)),
))

先在纸上画两个圆。

= 容斥原理 <sets>

== 至少会一种解法的有多少人

100 人中有 47 人会甲解法，35 人会乙解法，其中 23 人两种都会。用 A 表示会甲解法的人组成的集合，用 B 表示会乙解法的人组成的集合。

#formula("abs(A union B) = abs(A) + abs(B) - abs(A inter B)", "两集合容斥公式")

竖线表示数人数，∪ 表示合在一起，∩ 表示两组共有。左边是至少会一种解法的人数。右边两组相加时，交集算了两次，要减掉一次。

#animation("inclusion", steps: (
  "先记下会甲、乙解法的各有 47 人、35 人。",
  "两种都会的 23 人在两个圆的重叠处。",
  "只会甲的有 24 人，只会乙的有 12 人。",
  "至少会一种的有 24 + 23 + 12 = 59 人。",
  "两种都不会的有 100 − 59 = 41 人。",
))

#exercise("30 人会甲解法，24 人会乙解法，其中 14 人两种都会。至少会一种的有多少人？",
  ("40 人", "54 人"), 1, "30 加 24，再减掉重复的 14 人，得到 40 人。")
```

每个一级标题都要带固定标识。支持二级小标题、强调、链接、代码、引文、各行列数相同的表格以及显式 `#list`、`#enum` 列表。公式第一个参数使用 Typst 数学语法，第二个参数是替代文字。练习答案从 1 开始计数。动画名对应演示文件，steps 是打印稿中的步骤。新增内容优先复用现有组件。超出支持范围时，同步扩展网页转换器。技术文章仍可按下文编写 Markdown。

### 课程目录与阅读顺序

一门课只有一篇讲义时，课程页直接展开目录。可在 `course.with` 的文章信息中添加 `topics`，把相关章节归在同一主题下。以下配置取自离散数学，`chapters` 中填写正文标题的固定标识，网页沿用原来的章号和顺序。

```typst
topics: (
  (name: "图论", chapters: ("graphs", "walks", "trees", "mst")),
  (name: "考前自测", chapters: ("quiz", "answers")),
),
```

同一门课有多篇文章时，每篇都有独立目录。可用非负整数 `courseOrder` 指定课程页的默认顺序，数值小的排在前面，省略时为 0。例如计网专项复习设为 1，就会排在五层模型讲义之后。标题中的全角 `｜` 可分隔主标题与副标题，小屏会在这里换行。

### 新增板块与 Markdown 文章

新增板块时，在 `content/courses.json` 的数组中插入一条记录。数组顺序决定卡片顺序。例如：

```json
{"id":"math","title":"高等数学","description":"微积分与例题","color":"#86e0ab","icon":"book"}
```

id 使用小写英文字母开头的稳定短名，允许数字和连字符，保留 all。title 与 id 分别唯一，文章及附件的 courseId 填 id。图标可选 tree、database、globe、book、spark、venn。发布后地址为 `resources/math/`，修改标题时把旧标题加入该课程的 legacyTitles 数组，保留历史链接。

在 `content` 下的自建子目录中创建 UTF-8 Markdown 文件。文件名可用中文，网址使用固定 id。示例可保存为 `content/articles/math/复习.md`。

```markdown
---
id: calculus-review
title: 微积分复习
courseId: math
date: "2026-12-12"
summary: 极限、导数和积分的复习要点。
tags: [期末复习, 微积分]
layout: book
draft: true
---

介绍写在第一章之前。

## 函数极限 {#limits}

在这里写正文。
```

- 必填字段为 id、title、courseId、date。日期用带引号的年月日。发布前删除 draft 或设为 false。公开仓库中的草稿仍可被他人查看。
- layout 默认 article，按章展示使用 book。可选封面写作 `cover: {type: 1, label: 微积分}`，样式编号为 0、1、2。
- 二级标题仅用于顶层章节，引用块和列表内请使用三级或更低级标题。每个二级标题以空格和 `{#固定标识}` 结束。标识以小写英文字母开头，仅使用小写字母、数字和短横线。保留 intro、mode、minus、plus、spacing、theme、search 和 s 加数字的格式给系统。改标题或调整顺序时保留标识，已有文章的 legacy 与 legacyChapters 用于迁移旧链接，勿按新顺序重排。
- 不需要再写一级标题。正文使用 Markdown，图片可用相对路径引用同目录文件。站内文章链接可写成 `[极限](../calculus-review/#limits)`。请勿嵌入原始 HTML。
- 附件放在 public 下，并在 content/files.json 添加记录，如 `{"id":"math-pdf","courseId":"math","file":"高等数学/大纲.pdf"}`。在相关文章头部添加 `attachments: [math-pdf]`。未关联的记录仍在所属板块展示。public 的文件会直接公开。
- 题卷和答案分别登记。给题卷记录添加 `"paper": { "title": "选择题", "count": 108, "answer": "net-choice-key" }`，其中 `answer` 是同一课程的答案附件 ID。若要在阅读页成组展示，把两个附件 ID 都加入文章的 `attachments`。
- 计网判断题的原卷顺序与答案卷不同。更换原件时按题干逐条核对 `content/courses/computer-networks/judgments.json` 中的题卷号、答案卷号、考点和正误。网页查询和打印讲义共用这份数据。
- 确认资料允许公开分享，标明作者、来源和授权信息。提交前按 README 运行检查、构建与测试。

## 在文章中插入图解

Markdown 正文中的分步图解放在章节内、列表和引用外。代码围栏第一行在 `lesson` 后写标识及模式。正文首行是标题，余下每行用两个半角竖线分隔三个字段。模式可以是 `derive`、`facts` 或已注册的图形名。编辑补充的导读请与原文明确分开。

```lesson task-review facts
检查一份报告
数据来源 | 核对本月表格 | 标明统计区间和单位。
结论 | 对照原始数据 | 找出每个结论对应的记录。
```

固定演示在二级标题后独立成段，指令前后各空一行。

```markdown
## 哈夫曼树 {#example}

每轮选出最小的一对权值。

::demo{type="huffman" weights="2,3,4,7"}
```

哈夫曼树支持 2 到 6 个 1–99 的整数。固定演示只写 `::demo{type="queue"}`，type 是 `src/features/visualization/demos/` 下的文件名。现有类型包括 tree、graph、queue、delete、reverse、blocks、layers、keys、maximum、exam、evals、verification。保留正文中的解题过程，让禁用脚本的读者也能理解。

新增固定演示可复制同类文件，默认导出符合 Lesson 的数据。`notes` 的长度决定步数。按内容选用 `scene`、`tree` 或 `chart`，让每一步的图形、标记与讲解对应。自定义算法和测试见[架构说明](docs/architecture.md)。

离散数学可参考 normal（真值表）、inclusion（容斥）、walks（走法计数）、hasse（哈斯图）、kruskal（最小生成树）。图解用 tree 放置顶点，用 edges 连接任意两个顶点。from、to 是从 0 开始的顶点下标，step 是从 0 开始的选边步骤。设置 weight 的边会先显示为候选，省略 step 表示一直未选，最后一步清除候选。`skip` 为 true 的边在指定步骤显示为虚线。若需指出形成的环，在 `route` 中给出连接两端的已有路径。

## 交互组件

页面操作使用 `src/components/ui/Button.astro`。传入 `href` 会生成链接，支持下载和新窗口。省略它会生成默认类型为 `button` 的按钮。正文和导航中的普通链接直接用 `<a>`。

```astro
<Button variant="primary" size="lg" href={base + 'resources/'}>浏览资源</Button>
<Button variant="outline" aria-pressed="false" data-filter="复习">复习</Button>
<Button variant="ghost" size="sm" iconOnly aria-label="关闭" data-close-search>×</Button>
```

- 主操作用 `primary`，次操作默认 `secondary`，强对比入口用 `contrast`，筛选和分页用 `outline`，轻量工具用 `ghost`。尺寸为 `sm`、`md`（默认）、`lg`。
- 图标按钮必须提供 `aria-label`。切换状态使用 `aria-pressed`，当前导航使用 `aria-current="page"`，不可用的按钮使用 `disabled`。事件绑定使用稳定的属性，避免依赖元素顺序。
- 搜索框使用 `SearchField.astro`，通过 `label` 提供可访问名称，默认插槽可以放结果计数或关闭按钮。

## 更新校园信息

在 `content/campus/` 编辑 JSON。地图、答疑页和搜索共用同一份内容，构建时会检查字段和链接。

- `maps.json` 维护地图标题、提示、扩展名和正向显示的宽高。图片放在 `public/maps/`，文件名为地图 ID 加扩展名。保留现有地图 ID 和顺序，第一张为默认地图。需要逆时针旋转 90 度的原图设 `sideways: true`。
- 构建会核对每张原图的像素尺寸。PNG 的展示副本由构建写入 `dist/maps/`，无需提交。更换相同尺寸的地图仍需人工核对地点标记。
- `places.json` 按地图和用途分组，快递取件点也在这里维护。每个地点填写稳定的 `id`、名称 `name` 和原图像素坐标 `at: [x, y]`，可用 `note` 补充方位、`aliases` 补充搜索别名。坐标从转正后的图片左上角向右、向下量取。更换地图后对照原图核实各点，避免用示意图推断实时路线。地点分享链接使用 `campus/#地图ID-地点ID`，例如 `campus/#services-sf`。
- `faq.json` 按组维护问答。每个问题使用全页唯一且稳定的 id，path 是站点子路径下的相对地址，例如 `campus/#arrival`。
