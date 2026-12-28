# 添加资料

## 编写课程

同一组符号需要移项或逐步化简时，可使用 `#derive`。每步依次填写上行、下行、讲解。用空格分隔符号，用星号前缀高亮。同名符号按出现顺序移动，纸质版保留分步推导。

```typst
#derive("implication", "去掉蕴含箭头",
  ("P → Q", "先看前件", "找出箭头左边的 P。"),
  ("*¬P ∨ Q", "否定前件", "把箭头改为或，后件不变。"),
)
```

在 `course.with` 中可选传入 `editions` 指定分版 PDF。每个版本用小写英文键、中文 name 和章节标识列表 chapters 或速记条目列表 points 定义。完整示例见 `content/courses/discrete-math/discrete-review.typ`。

讲义源文件放在 `content/courses/<课程 id>/<文章 id>.typ`，可参考离散数学。运行 `npm ci` 后，在 Windows 使用微软雅黑，在 Linux 安装 fonts-noto-cjk。开发预览、检查和构建会自动调用 Typst，生成的 `content/generated/` 与 `public/handouts/` 由编译器独占管理。单独调试可执行 `node scripts/compile-courses.mjs`。

```typst
#import "/typst/course.typ": *
#show: course.with((
  id: "math-review", courseId: "discrete-math",
  title: "容斥练习", date: "2026-12-28", layout: "book",
))

先在纸上画两个圆。

= 容斥原理 <sets>

#formula("abs(A union B) = abs(A) + abs(B) - abs(A inter B)", "两集合容斥公式")

#animation("inclusion", steps: ("写下交集人数。", "从两边分别扣除交集。"))

#exercise("两人都参加了两项活动，并集有几人？", ("2 人", "4 人"), 1, "每人只计算一次。")
```

每个一级标题都要带固定标识。支持二级小标题、强调、链接、代码、引文、等宽列数的表格以及显式 `#list`、`#enum` 列表。公式第一个参数使用 Typst 数学语法，第二个参数是替代文字。练习答案从 1 开始计数。动画名对应演示文件，steps 是打印稿中的步骤。新内容优先复用现有组件，超出支持范围的语法需同步扩展网页转换器。技术文章仍可按下文编写 Markdown。

新增板块时，在 `content/courses.json` 的数组中插入一条记录。数组顺序决定卡片顺序。例如：

```json
{"id":"math","title":"高等数学","description":"微积分与例题","color":"#86e0ab","icon":"book"}
```

id 使用小写英文字母开头的稳定短名，允许数字和连字符，保留 all。title 与 id 分别唯一，文章及附件的 courseId 填 id。图标可选 tree、database、globe、book、spark、venn。发布后地址为 `resources/math/`，修改标题时把旧标题加入该课程的 legacyTitles 数组，保留历史链接。

在 content 下任意子目录创建 UTF-8 Markdown 文件。文件名可用中文，网址使用固定 id。示例可保存为 content/courses/math/复习.md。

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
- 确认资料允许公开分享，标明作者、来源和授权信息。提交前按 README 运行检查、构建与测试。

## 在文章中插入图解

在二级标题后独立成段，指令前后各空一行。例如：

```markdown
## 哈夫曼树 {#example}

每轮选出最小的一对权值。

::demo{type="huffman" weights="2,3,4,7"}
```

哈夫曼树支持 2 到 6 个 1–99 的整数。固定演示只写 `::demo{type="queue"}`，type 是 `src/features/visualization/demos/` 下的文件名。现有类型包括 tree、graph、queue、delete、reverse、blocks、layers、keys、maximum、exam、evals、verification。保留正文中的解题过程，让禁用脚本的读者也能理解。

新增固定演示可复制同类文件，默认导出符合 Lesson 的数据。notes 的长度决定步数，rows、bars、visible、highlights 若存在就必须逐步对应。自定义算法和测试见[架构说明](docs/architecture.md)。

离散数学可参考 normal（真值表）、inclusion（容斥）、walks（走法计数）、hasse（哈斯图）、kruskal（最小生成树）。图解用 tree 放置顶点，用 edges 连接任意两个顶点。from、to 是从 0 开始的顶点下标，step 是从 0 开始的选边步骤。设置 weight 的边会先显示为候选，省略 step 表示一直未选，最后一步清除候选。skip 为 true 的边在指定步骤显示虚线，之后隐藏。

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

- `maps.json` 维护地图标题、提示和扩展名。图片放在 `public/maps/`，文件名为地图 ID 加扩展名。保留现有地图 ID 和顺序，第一张为默认地图。特殊旋转或宽高比在校园页设置。
- `stations.json` 每项按顺序填写快递公司和取件地点。
- `faq.json` 按组维护问答。每个问题使用全页唯一且稳定的 id，path 是站点子路径下的相对地址，例如 `campus/#arrival`。
