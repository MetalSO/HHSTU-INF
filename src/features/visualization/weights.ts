import { generateHuffman } from './huffman'
import type { Lesson } from './types'
export function bindWeights(
  figure: HTMLElement,
  load: (model: Lesson) => void,
  trace: (path: number[], text: string) => void,
) {
  const form = figure.querySelector('form')!
  const input = form.querySelector('input')!
  const error = figure.querySelector('[role=alert]')!
  const paths = figure.querySelector('.paths')!
  const template = paths.querySelector('template')!
  function generate() {
    let result
    try {
      result = generateHuffman(input.value)
    } catch (e) {
      error.textContent = (e as Error).message
      return
    }
    error.textContent = ''
    load(result.lesson)
    paths.querySelectorAll('button').forEach((button) => button.remove())
    for (const { path, weight, code } of result.leaves) {
      const button = template.content.firstElementChild!.cloneNode(true) as HTMLButtonElement
      button.textContent = String(weight)
      button.onclick = () => {
        trace(
          path,
          `权值 ${weight} 的编码是 ${code}。从根出发经过 ${code.length} 条边，对 WPL 的贡献为 ${weight} × ${code.length} = ${weight * code.length}。`,
        )
        button.setAttribute('aria-pressed', 'true')
      }
      paths.append(button)
    }
  }
  form.onsubmit = (e) => {
    e.preventDefault()
    generate()
  }
  generate()
}
