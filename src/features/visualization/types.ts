export type TreeNode = [label: string, x: number, y: number, parent?: number, bit?: string]
// 多条边可以共用端点。带权边在被检查之前作为候选道路展示。
export type GraphEdge = {
  from: number
  to: number
  step?: number
  weight?: number
  skip?: boolean
}
export type Lesson = {
  title: string
  notes: string[]
  tree?: TreeNode[]
  edges?: GraphEdge[]
  visible?: number[]
  highlights?: number[][]
  rows?: string[][]
  bars?: number[][]
  linked?: boolean
}
