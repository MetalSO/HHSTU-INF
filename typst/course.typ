// 保留原始内容树供网页读取，版面规则只控制打印稿。
#let ink = rgb("#155c49")
#let course(info, body) = {
  [ #metadata((info: info, body: body)) <course-data> ]
  set document(title: info.title, author: "HHSTU-INF")
  set page(paper: "a4", margin: (x: 20mm, y: 21mm),
    header: text(9pt, fill: ink)[HHSTU-INF  /  课程讲义 #h(1fr) #info.at("cover", default: (label: "学习笔记")).label],
    footer: context align(right, text(9pt, fill: ink)[#counter(page).display("1 / 1", both: true)]))
  set text(lang: "zh", size: 10.5pt, font: ("Libertinus Serif", "Noto Sans CJK SC", "Microsoft YaHei", "New Computer Modern Math"))
  set par(leading: 0.78em, justify: true)
  set heading(numbering: "1.1")
  show heading: set text(fill: ink)
  show link: set text(fill: ink)
  show raw: set text(size: 9pt)
  set table(stroke: 0.5pt + rgb("#bfd6ce"), inset: 5pt,
    fill: (_, y) => if y == 0 { rgb("#def2ea") })
  show quote: it => block(inset: 10pt, stroke: (left: 2pt + ink), fill: rgb("#f2f8f6"), it.body)
  text(size: 21pt, weight: "bold", fill: ink, info.title)
  v(5pt)
  line(length: 100%, stroke: 1pt + ink)
  body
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

#let formula(source, alt) = {
  metadata((kind: "formula", source: source, alt: alt))
  context align(center, eval(source, mode: "math"))
}

#let exercise(question, options, answer, explanation) = {
  assert(answer >= 1 and answer <= options.len())
  metadata((kind: "exercise", question: question, options: options, answer: answer, explanation: explanation))
  context block(breakable: false, inset: 10pt, fill: rgb("#edf7f3"))[
    *随堂练习* #question

    #enum(numbering: "A.", ..options)
    #text(fill: ink)[答案 #numbering("A", answer)　#explanation]
  ]
}
