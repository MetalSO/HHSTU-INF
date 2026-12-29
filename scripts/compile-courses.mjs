import { NodeCompiler } from '@myriaddreamin/typst-ts-node-compiler'
import { globSync, mkdirSync, readFileSync, writeFileSync, unlinkSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const generated = 'content/generated'
const assets = 'public/handouts'

// 使用现有的 Astro 内容管道生成目录、搜索片段和链接，遇到未知结构立即报错。
function toMarkdown(node, component) {
  const render = child => toMarkdown(child, component)
  const body = () => render(node.body)
  switch (node.func) {
    case 'sequence': return node.children.map(render).join('')
    case 'space': return ' '
    case 'parbreak': return '\n\n'
    case 'linebreak': return '  \n'
    case 'symbol':
    case 'text': return node.text.replace(/([\\`*_[\]<>])/g, '\\$1')
    case 'strong': return '**' + body() + '**'
    case 'emph': return '*' + body() + '*'
    case 'raw': return node.block ? '```' + (node.lang || '') + '\n' + node.text + '\n```' : '`' + node.text + '`'
    case 'heading': {
      const anchor = node.label?.slice(1, -1)
      if (node.depth === 1 && !anchor) throw Error('章节缺少固定标识 ' + body())
      return '#'.repeat(node.depth + 1) + ' ' + body() + (anchor ? ' {#' + anchor + '}' : '')
    }
    case 'link': return '[' + body() + '](' + node.dest.replace(/^<(.+)>$/, '#$1') + ')'
    case 'quote': return body().split('\n').map(line => '> ' + line).join('\n')
    case 'enum':
    case 'list': return node.children.map((item, i) =>
      (node.func === 'enum' ? (i + 1) + '. ' : '- ') + render(item.body).replaceAll('\n', '\n    ')
    ).join('\n')
    case 'table': {
      const width = node.columns.length
      const cells = node.children.map(cell => render(cell.body).replaceAll('|', '\\|'))
      const lines = []
      for (let i = 0; i < cells.length; i += width)
        lines.push('| ' + cells.slice(i, i + width).join(' | ') + ' |')
      lines.splice(1, 0, '| --- '.repeat(width) + '|')
      return lines.join('\n')
    }
    case 'metadata': return component(node.value)
    case 'context': return ''
    default: throw Error('尚不支持的课程元素 ' + node.func + ' ' + JSON.stringify(node).slice(0, 100))
  }
}

export function compileCourses() {
  const compiler = NodeCompiler.create({workspace: process.cwd()})
  const outputs = new Map()
  function compile(input) {
    const result = compiler.compile(input)
    if (!result.result) {
      result.printDiagnostics()
      throw Error('课程编译失败 ' + (input.mainFilePath ?? input.mainFileContent))
    }
    return result.result
  }
  for (const path of globSync('content/courses/*/*.typ')) {
    const doc = compile({mainFilePath: resolve(path)})
    const [{value: {info, body, editions}}] = compiler.query(doc, {selector: '<course-data>'})
    const id = info.id
    if (!/^[a-z][a-z0-9-]*$/.test(id) || outputs.has(generated + '/' + id + '.md'))
      throw Error('无效或重复的课程编号 ' + id)
    if (info.draft) continue
    const exercises = []
    const derivations = []
    let formula = 0
    const markdown = toMarkdown(body, data => {
      if (data.kind === 'derive') return '::derive{' + (derivations.push(data) - 1) + '}'
      if (data.kind === 'animation')
        return '::demo{type="' + data.name + '"' + (data.weights ? ' weights="' + data.weights + '"' : '') + '}'
      if (data.kind === 'exercise') {
        exercises.push(data)
        return '::exercise{' + (exercises.length - 1) + '}'
      }
      if (data.kind === 'formula') {
        const file = id + '-' + (++formula) + '.svg'
        const math = compile({mainFileContent: '#set page(width:auto,height:auto,margin:4pt,fill:none)\n#set text(size:16pt)\n$ ' + data.source + ' $'})
        outputs.set(assets + '/' + file, compiler.plainSvg(math))
        return '![' + data.alt + '](/HHSTU-INF/handouts/' + file + ')'
      }
      throw Error('未知教学组件 ' + data.kind)
    })
    const variants = []
    const chapters = new Set(body.children.filter(n => n.func === 'heading').map(n => n.label))
    for (const [key, edition] of Object.entries(editions)) {
      const isWorkbook = edition.exercises === true
      const sources = [isWorkbook, edition.points?.length, edition.chapters?.length].filter(Boolean)
      if (!/^[a-z]+$/.test(key) || sources.length !== 1 || (isWorkbook && !exercises.length))
        throw Error('无效讲义版本 ' + key)
      for (const chapter of edition.chapters ?? [])
        if (!chapters.has('<' + chapter + '>')) throw Error('找不到选编章节 ' + chapter)
      const pdf = compile({mainFilePath:resolve(path), inputs:{edition:key}})
      // 速记版供考前单页打印。增补内容时及时指出发生溢出的讲义。
      if (key === 'notes' && pdf.numOfPages !== 1)
        throw Error(id + ' 的一页速记排成了 ' + pdf.numOfPages + ' 页')
      if (isWorkbook) {
        const count = compiler.query(pdf, {selector:'<drill-count>'})[0]?.value
        if (count !== exercises.length) throw Error(id + ' 的练习册与网页题数不一致')
        if (pdf.numOfPages < 2) throw Error(id + ' 的题目与解析需要分开排版')
      }
      outputs.set(assets + '/' + id + '.' + key + '.pdf', compiler.pdf(pdf))
      variants.push({ key, name: edition.name })
    }
    const front = {...info, handout: true, variants, exercises, derivations}
    outputs.set(generated + '/' + id + '.md', '---\n' + JSON.stringify(front) + '\n---\n\n' + markdown + '\n')
    outputs.set(assets + '/' + id + '.pdf', compiler.pdf(doc))
  }
  // 全部课程成功后再发布，清除改名或撤稿留下的派生文件。
  for (const dir of [generated, assets]) mkdirSync(dir, {recursive:true})
  const manifest = generated + '/outputs.json'
  const previous = existsSync(manifest) ? JSON.parse(readFileSync(manifest, 'utf8')) : []
  for (const [file, content] of outputs) {
    if (!existsSync(file) || !readFileSync(file).equals(Buffer.from(content))) writeFileSync(file, content)
  }
  // 仅清理由上次构建登记的派生文件。
  for (const file of previous) {
    if (!/^(content\/generated|public\/handouts)\/[a-z0-9.-]+\.(md|svg|pdf)$/.test(file)) continue
    if (!outputs.has(file) && existsSync(file)) unlinkSync(file)
  }
  writeFileSync(manifest, JSON.stringify([...outputs.keys()]))
}
if (process.argv[1] === fileURLToPath(import.meta.url)) compileCourses()
