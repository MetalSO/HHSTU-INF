export type TreeNode = [label: string, x: number, y: number, parent?: number, bit?: string]
// 多条边可以共用端点。带权边在被检查之前作为候选道路展示。
export type GraphEdge = {
  from: number
  to: number
  step?: number
  weight?: number
  skip?: boolean
  // 跳过候选边时，沿已有路线演示闭环。
  route?: number[]
}
export type Lesson = {
  scene?: 'venn' | 'matrix'
  title: string
  notes: string[]
  tree?: TreeNode[]
  edges?: GraphEdge[]
  showCandidates?: boolean
  visible?: number[]
  highlights?: number[][]
  rows?: string[][]
  bars?: number[][]
  linked?: boolean
}
