# 添加资料

在 content 下任意子目录创建 UTF-8 Markdown 文件。文件名可用中文，网址使用固定 id。示例可保存为 content/courses/math/复习.md。

```markdown
---
id: calculus-review
title: 微积分复习
category: 高等数学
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

- 必填字段为 id、title、category、date。日期用带引号的年月日。发布前删除 draft 或设为 false。公开仓库中的草稿仍可被他人查看。
- layout 默认 article，按章展示使用 book。可选封面写作 `cover: {type: 1, label: 微积分}`，样式编号为 0、1、2。
- 二级标题仅用于顶层章节，引用块和列表内请使用三级或更低级标题。每个二级标题以空格和 `{#固定标识}` 结束。标识以小写英文字母开头，仅使用小写字母、数字和短横线。保留 intro、mode、minus、plus、spacing、theme、search 和 s 加数字的格式给系统。改标题或调整顺序时保留标识，已有文章的 legacy 与 legacyChapters 用于迁移旧链接，勿按新顺序重排。
- 不需要再写一级标题。正文使用 Markdown，图片可用相对路径引用同目录文件。站内文章链接可写成 `[极限](../calculus-review/#limits)`。请勿嵌入原始 HTML。
- 附件放在 public 下，并在 content/files.json 添加记录，如 `{"id":"math-pdf","category":"高等数学","file":"高等数学/大纲.pdf"}`。在相关文章头部添加 `attachments: [math-pdf]`。未关联的记录仍在首页展示。public 的文件会直接公开。
- 确认资料允许公开分享，标明作者、来源和授权信息。提交前按 README 运行检查、构建与测试。

## 交互组件

页面操作使用 `src/components/ui/Button.astro`。传入 `href` 会生成链接，支持下载和新窗口。省略它会生成默认类型为 `button` 的按钮。正文和导航中的普通链接直接用 `<a>`。

```astro
<Button variant="primary" size="lg" href={base + 'resources/'}>浏览资源</Button>
<Button variant="outline" aria-pressed="false" data-filter="复习">复习</Button>
<Button variant="ghost" size="sm" iconOnly aria-label="关闭" data-close-search>×</Button>
```

- 主操作用 `primary`，次操作默认 `secondary`，强对比入口用 `contrast`，筛选和分页用 `outline`，轻量工具用 `ghost`。尺寸为 `sm`、`md`（默认）、`lg`。
- 图标按钮必须提供 `aria-label`。切换状态使用 `aria-pressed`，当前分类使用 `aria-current="true"`，不可用的按钮使用 `disabled`。事件绑定使用稳定的属性，避免依赖元素顺序。
- 搜索框使用 `SearchField.astro`，通过 `label` 提供可访问名称，默认插槽可以放结果计数或关闭按钮。
