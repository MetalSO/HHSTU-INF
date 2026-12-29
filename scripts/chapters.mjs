// Assign explicit anchors before Astro collects headings.
export function chapters() {
  return (tree, file) => {
    const seen = new Set(['intro', 'mode', 'minus', 'plus', 'spacing', 'theme', 'search'])
    function visit(node, parent) {
      if (node.type === 'code' && node.lang === 'lesson' && parent !== tree)
        throw Error('Place a lesson directly in a chapter.')
      if (node.type === 'html')
        throw Error('Use Markdown instead of raw HTML: ' + node.value.slice(0, 60))
      if (node.url && !/^(https?:|mailto:|[^:]+$)/i.test(node.url))
        throw Error('Unsupported URL: ' + node.url)
      if (node.type === 'heading' && node.depth === 2) {
        if (parent !== tree)
          throw Error('Chapter headings must be top-level. Use ### inside lists or quotes.')
        const last = node.children.at(-1)
        const match = last?.value?.match(/\s+\{#([a-z][a-z0-9-]*)\}$/)
        if (!match || seen.has(match[1]) || /^s\d+$/.test(match[1]))
          throw Error('Expected unique chapter {#id}: ' + (last?.value ?? ''))
        seen.add(match[1])
        last.value = last.value.slice(0, match.index)
        node.data = { hProperties: { id: match[1] } }
      }
      node.children?.forEach((child) => visit(child, node))
    }
    visit(tree)
    if (file) {
      const demos = []
      const sections = [{ anchor: 'intro', chapter: '', text: '' }]
      const derivations = [...(file.data.astro.frontmatter.derivations ?? [])]
      const lessonIds = new Set()
      for (const node of tree.children) {
        // 文章将图解就近写在正文中。与 Typst 共用校验、索引、无脚本正文和播放器。
        if (node.type === 'code' && node.lang === 'lesson') {
          const [title, ...rows] = node.value.trim().split(/\r?\n/)
          const frames = rows.map(row => row.split('|').map(part => part.trim()))
          const [id, mode, extra] = (node.meta ?? '').trim().split(/\s+/)
          if (!id || !mode || extra || !title || frames.length < 2 ||
              frames.some(row => row.length !== 3 || row.some(value => !value)))
            throw Error('Expected lesson id, format, title and rows of three fields: ' + title)
          const diagram = mode === 'derive' || mode === 'facts' ? null : mode
          const format = mode === 'facts' ? mode : undefined
          const index = derivations.push({ id, title, frames, diagram, format }) - 1
          node.type = 'paragraph'
          delete node.value
          delete node.meta
          delete node.lang
          node.children = [{ type: 'text', value: '::derive{' + index + '}' }]
        }
        if (node.type === 'heading' && node.depth === 2) {
          sections.push({ anchor: node.data.hProperties.id, chapter: plainText(node), text: '' })
        } else if (node.type === 'paragraph' && plainText(node).startsWith('::exercise')) {
          const index = /^::exercise\{(\d+)\}$/.exec(plainText(node))?.[1]
          const quiz = file.data.astro.frontmatter.exercises?.[index]
          if (!quiz || sections.length === 1) throw Error('Invalid exercise ' + index)
          node.data = { hProperties: { 'data-exercise': JSON.stringify(quiz) } }
          node.children = [{type:'text', value: quiz.question + '　' + quiz.options.join(' / ') +
            '。答案为' + quiz.options[quiz.answer - 1] + '。' + quiz.explanation}]
          sections.at(-1).text += quiz.question + ' '
        } else if (node.type === 'paragraph' && plainText(node).startsWith('::derive')) {
          const index = /^::derive\{(\d+)\}$/.exec(plainText(node))?.[1]
          const derivation = derivations[index]
          if (!derivation || sections.length === 1) throw Error('Invalid derivation ' + index)
          if (lessonIds.has(derivation.id)) throw Error('Duplicate lesson: ' + derivation.id)
          lessonIds.add(derivation.id)
          // 同一份逐步说明用于无脚本正文、搜索和播放器的文字版。仅去掉词首的高亮标记。
          const facts = derivation.format === 'facts'
          const clean = text => text.replace(/(^|\s)\*(?=\S)/g, '$1')
          const notes = derivation.frames.map(([top, bottom, note]) => {
            const label = facts ? top + '　' + bottom : clean(top) + '　' + clean(bottom)
            return { label, note }
          })
          const strong = value => ({ type: 'strong', children: [{ type: 'text', value }] })
          node.type = 'blockquote'
          node.data = { hName: 'div', hProperties: { 'data-demo-slot': String(demos.length) } }
          node.children = [
            { type: 'paragraph', children: [strong(derivation.title)] },
            {
              type: 'list', ordered: !facts, start: facts ? null : 1, spread: false,
              children: notes.map(({ label, note }) => ({
                type: 'listItem', children: [{
                  type: 'paragraph',
                  children: [strong(label), { type: 'text', value: '。' + note }],
                }],
              })),
            },
          ]
          if (derivation.focus) {
            // 纯文本模式在题目下保留原始数据，读者可跟着每一步自己查表。
            const { rows } = derivation.focus
            node.children.splice(1, 0, {
              type: 'table', align: rows[0].map(() => null),
              children: rows.map(row => ({
                type: 'tableRow', children: row.map(value => ({
                  type: 'tableCell', children: [{ type: 'text', value }],
                })),
              })),
            })
            sections.at(-1).text += rows.flat().join(' ') + ' '
          }
          sections.at(-1).text += derivation.title + ' ' + notes.map(row => row.label + '。' + row.note).join(' ') + ' '
          demos.push({chapter: sections.at(-1).anchor, type: 'derive', derivation})
        } else if (node.type === 'paragraph' && plainText(node).startsWith('::demo')) {
          const match = /^::demo\{type="([a-z][a-z0-9-]*)"(?: weights="([^"]+)")?\}$/.exec(
            plainText(node).replace(/[“”]/g,'"'),
          )
          if (!match || sections.length === 1) throw Error('Invalid demo directive: ' + plainText(node))
          const chapter = sections.at(-1).anchor
          node.data = { hProperties: { 'data-demo-slot': String(demos.length) } }
          node.children = []
          demos.push({ chapter, type: match[1], weights: match[2] })
        } else sections.at(-1).text += plainText(node) + ' '
      }
      file.data.astro.frontmatter.demos = demos
      file.data.astro.frontmatter.searchSections = sections
    }
  }
}

function plainText(node) {
  if (node.value != null) return node.value
  const inline = ['paragraph', 'heading', 'link', 'strong', 'emphasis', 'tableCell'].includes(node.type)
  return node.children?.map(plainText).join(inline ? '' : ' ') ?? node.alt ?? ''
}
