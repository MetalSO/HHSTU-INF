// Assign explicit anchors before Astro collects headings.
export function chapters() {
  return (tree, file) => {
    const seen = new Set(['intro', 'mode', 'minus', 'plus', 'spacing', 'theme', 'search'])
    function visit(node, parent) {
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
      for (const node of tree.children) {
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
          const derivation = file.data.astro.frontmatter.derivations?.[index]
          if (!derivation || sections.length === 1) throw Error('Invalid derivation ' + index)
          node.data = {hProperties: {'data-demo-slot': String(demos.length)}}
          // 知识点中的标题和关键词也要进入搜索，未开启脚本时保留完整列表。
          const facts = derivation.format === 'facts'
          const notes = derivation.frames.map(([label, value, note]) =>
            facts ? label + '　' + value + '。' + note : note
          )
          if (facts) {
            node.type = 'list'
            node.ordered = false
            node.children = notes.map(value => ({
              type: 'listItem', children: [{type: 'paragraph', children: [{type:'text', value}]}],
            }))
          } else node.children = [{type:'text', value: derivation.title + '。' + notes.join(' ')}]
          sections.at(-1).text += derivation.title + ' ' + notes.join(' ') + ' '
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
