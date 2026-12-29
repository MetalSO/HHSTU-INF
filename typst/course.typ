// 保留原始内容树供网页读取，版面规则只控制打印稿。
#let ink = rgb("#155c49")
// 讲义与练习册共用选项排版。短答案并排放，较长选项单独成行。
#let choices(options) = {
  if options.len() <= 3 and options.all(option => option.clusters().len() <= 10) {
    let cells = ()
    for (i, option) in options.enumerate() {
      cells.push([#strong(numbering("A.", i+1)) #option])
    }
    grid(columns: (1fr,) * cells.len(), column-gutter: 8pt, ..cells)
  } else {
    enum(numbering: "A.", tight: true, ..options)
  }
}

// 练习函数生成含有元数据和纸上排版的内容序列，取题时也要遍历嵌套序列。
#let exercises-in(element) = {
  if element.func() == metadata and element.value.at("kind", default: "") == "exercise" {
    return (element.value,)
  }
  if not element.has("children") { return () }
  element.children.map(child => exercises-in(child)).flatten()
}

// 直接提取正文中的习题及最近的小节标题，题卷不含答案，解析按原顺序回指小节。
#let drill-book(body) = {
  let section = []
  let items = ()
  for element in body.children {
    if element.func() == heading { section = element.body }
    for item in exercises-in(element) { items.push((..item, section: section)) }
  }
  assert(items.len() > 0, message: "练习册中没有随堂题")
  set par(leading: 0.6em, justify: false)
  [#metadata(items.len()) <drill-count>]
  text(fill: ink)[共 #items.len() 题，每题选一项。#h(1fr)#link(<drill-solutions>)[第 #context counter(page).at(<drill-solutions>).first() 页起查看解析]]
  // 末尾三题尽量同页，避免一整页只印一道题或一条答案。
  for (i, item) in items.enumerate() {
    block(width: 100%, breakable: false, sticky: i >= items.len()-3 and i < items.len()-1,
      inset: (x: 8pt, y: 5pt),
      fill: if calc.even(i) { rgb("#f1f7f5") }, radius: 4pt)[
      #text(weight: "bold", fill: ink)[#(i+1).] #item.question

      #choices(item.options)
    ]
  }
  pagebreak()
  [#heading(level: 1, numbering: none)[答案与解析] <drill-solutions>]
  for (i, item) in items.enumerate() {
    block(width: 100%, breakable: false, sticky: i >= items.len()-3 and i < items.len()-1,
      inset: (x: 8pt, y: 5pt),
      fill: if calc.even(i) { rgb("#f1f7f5") }, radius: 4pt)[
      #text(weight: "bold", fill: ink)[#(i+1). #numbering("A", item.answer)]　#text(size: 9.5pt)[回看「#item.section」]
      #linebreak()
      #item.explanation
    ]
  }
}

#let course(info, editions: (:), numbered: true, body) = {
  let version = sys.inputs.at("edition", default: "")
  let title = if version == "" { info.title } else { info.cover.label + " · " + editions.at(version).name }
  [ #metadata((info: info, body: body, editions: editions)) <course-data> ]
  set document(title: title, author: "HHSTU-INF")
  set page(paper: "a4", margin: (x: 20mm, y: 21mm),
    header: text(9pt, fill: ink)[HHSTU-INF  /  课程讲义 #h(1fr) #info.at("cover", default: (label: "学习笔记")).label],
    footer: context align(right, text(9pt, fill: ink)[#counter(page).display("1 / 1", both: true)]))
  set text(lang: "zh", size: 10.5pt, font: ("Libertinus Serif", "Noto Sans CJK SC", "Microsoft YaHei", "New Computer Modern Math"))
  set par(leading: 0.78em, justify: true)
  // 大纲和视频标题已有固定章节号时，不再叠加打印版的自动编号。
  set heading(numbering: if numbered { "1.1" } else { none })
  show heading: set text(fill: ink)
  show link: set text(fill: ink)
  show raw: set text(size: 9pt)
  set table(stroke: 0.5pt + rgb("#bfd6ce"), inset: 5pt,
    fill: (_, y) => if y == 0 { rgb("#def2ea") })
  show quote: it => block(inset: 10pt, stroke: (left: 2pt + ink), fill: rgb("#f2f8f6"), it.body)
  text(size: 21pt, weight: "bold", fill: ink, title)
  v(5pt)
  line(length: 100%, stroke: 1pt + ink)
  if version == "" {
    body
  } else {
    // 选编版只收录指定章节。移除跳往未收录章节的回看链接。
    let edition = editions.at(version)
    set text(size: if "points" in edition { 12pt } else { 10.5pt })
    set enum(tight: false, spacing: edition.at("spacing", default: 11) * 1pt)
    if edition.at("exercises", default: false) {
      drill-book(body)
    } else if "points" in edition {
      // 速记稿独立排列题型与要点，按左列查找即可，不必逐段扫读。
      let cells = ()
      for (i, point) in edition.points.enumerate() {
        let parts = point.split("　")
        assert(parts.len() >= 2, message: "速记条目要用全角空格隔开标题和正文")
        cells.push(text(10pt, fill: ink, if i < 9 { "0" + str(i + 1) } else { str(i + 1) }))
        cells.push(text(11.5pt, fill: ink, weight: "bold", parts.first()))
        cells.push(parts.slice(1).join("　"))
      }
      set par(leading: 0.62em, justify: false)
      table(columns: (27pt, 79pt, 1fr), inset: (x: 5pt, y: 9pt),
        align: (center + horizon, left + horizon, left + horizon),
        stroke: none, fill: (_, row) => if calc.even(row) { rgb("#edf7f3") },
        ..cells)
    } else {
      show link: it => if type(it.dest) == label { [] } else { it }
      let include-section = false
      for element in body.children {
        if element.func() == heading and element.depth == 1 {
          include-section = edition.chapters.contains(str(element.label))
        }
        if include-section { element }
      }
    }
  }
}

// 网页端读取组件参数，打印稿在相同位置保留推演和练习。
#let animation(kind, weights: none, steps: ()) = {
  metadata((kind: "animation", name: kind, weights: weights))
  context if steps.len() > 0 {
    block(width: 100%, inset: 9pt, radius: 4pt, fill: rgb("#edf7f3"))[
      #text(fill: ink, weight: "bold")[分步推演]
      #enum(..steps)
    ]
  }
}

// 一组知识点只写一次。网页可以逐条点选，纸质版按相同顺序列出完整内容。
#let facts(id, title, ..items) = {
  let steps = items.pos()
  assert(steps.len() >= 2)
  metadata((kind: "derive", id: id, title: title, frames: steps, format: "facts"))
  context {
    for (label, value, detail) in steps {
      block(breakable: false)[#text(fill: ink, weight: "bold", label)　#strong(value)。#detail]
    }
  }
}

// 每帧包含上下两行符号与讲解。星号标出本步关注的符号。
#let derive(id, title, diagram: none, index-from: none, rows: none, ..frames) = {
  let steps = frames.pos()
  assert(steps.len() >= 2)
  // 表格例题每步额外给出选区，按正文第一行、第一列为 1 计数。
  let focus = if rows != none {
    assert(diagram == none and index-from == none, message: "表格已有自己的示意图")
    assert(steps.all(frame => frame.len() == 4), message: "表格每步都需要标出选区")
    (rows: rows, areas: steps.map(frame => frame.last()))
  }
  if rows != none { steps = steps.map(frame => frame.slice(0, 3)) }
  // 给定起始下标时，网页把上行当作数组，保留真实下标和空位。
  metadata((kind: "derive", id: id, title: title, frames: steps, diagram: diagram, indexFrom: index-from, focus: focus))
  context block(width: 100%, breakable: false, inset: 9pt, radius: 4pt, fill: rgb("#edf7f3"))[
    #text(fill: ink, weight: "bold", title)
    #if rows != none {
      set text(size: 9pt)
      table(columns: rows.first().len(), align: center, inset: (x: 9pt, y: 3pt),
        ..rows.flatten().map(cell => text(cell)))
    }
    #for (top, bottom, note) in steps {
      par()[#top.replace("*", "")　#strong(bottom.replace("*", ""))　#note]
    }
  ]
}

#let formula(source, alt) = {
  metadata((kind: "formula", source: source, alt: alt))
  context align(center, eval(source, mode: "math"))
}

#let exercise(question, options, answer, explanation) = {
  assert(question.trim() != "" and explanation.trim() != "", message: "练习须给出题干和解析")
  assert(options.len() >= 2 and options.dedup().len() == options.len(), message: "选项不足或重复")
  assert(answer >= 1 and answer <= options.len())
  metadata((kind: "exercise", question: question, options: options, answer: answer, explanation: explanation))
  context block(width: 100%, breakable: false, inset: 10pt, radius: 4pt, fill: rgb("#edf7f3"))[
    #text(weight: "bold", fill: ink)[随堂练习]　#question

    #choices(options)

    #text(fill: ink)[答案 #numbering("A", answer)　#explanation]
  ]
}
