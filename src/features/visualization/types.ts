export type TreeNode = [label: string, x: number, y: number, parent?: number, bit?: string]
export type Lesson = {
  title: string
  notes: string[]
  tree?: TreeNode[]
  visible?: number[]
  highlights?: number[][]
  rows?: string[][]
  bars?: number[][]
  linked?: boolean
}
