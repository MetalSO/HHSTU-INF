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
// 每个名称都对应一幅与下方推导同步的示意图。
export const diagrams = ['closure', 'chain', 'mapping', 'heap', 'topology', 'entity', 'project', 'join',
  'handshake', 'latency', 'pipeline', 'fragments', 'hops', 'prefix', 'udp', 'ack', 'cwnd', 'arq', 'wave', 'dns-path',
  'implication', 'complement', 'subsets', 'set-pair', 'pairs', 'relation-cells', 'residues', 'upper', 'degree', 'degree-seq', 'reach', 'leaves',
  'parallel', 'workshop', 'risk-grid', 'candidates', 'threshold', 'work-files',
  'queue-gap', 'pop-order', 'bracket', 'insert-node',
  'restore-tree', 'tree-height', 'forest', 'cut-leaf', 'directed-edges', 'components', 'kruskal-cycle',
  'dhcp', 'tcp-close', 'ftp-data', 'tcp-sides',
  'stuff', 'unstuff', 'mask-and',
  'tcp-gap', 'send-room', 'send-rounds', 'web-rounds', 'collision-time',
  'crc-division',
  'school', 'library',
  'db-system', 'dependency', 'staff-join', 'jdbc',
  'number-line', 'truth-tree', 'scope', 'backward', 'same-witness', 'conditional-proof',
  'degrees-matrix',
  'quadratic', 'tail-list', 'block-lookup',
  'branch-count', 'prefix-route',
  'in-flight', 'stop-wait', 'channel-cap', 'sixteen-states', 'chip-product', 'window-rate',
  'ethernet-size', 'udp-size', 'host-pair',
  'switch-mode', 'learn-mac', 'routing-path', 'recovery', 'peer-layers', 'journey', 'layer-map',
  'ipv6-three', 'ipv6-five', 'domain', 'url-parts',
] as const
export type Diagram = typeof diagrams[number]

export type Lesson = {
  scene?: 'venn' | 'matrix' | 'queue' | 'delete' | 'reverse' | 'blocks' | 'layers'
    | 'maximum' | 'keys' | 'normal' | 'evals'
  title: string
  notes: string[]
  tree?: TreeNode[]
  edges?: GraphEdge[]
  showCandidates?: boolean
  visible?: number[]
  // 沿现有边描出的当前访问路径，空数组表示回到起点。
  routes?: number[][]
  highlights?: number[][]
  chart?: { labels: string[]; values: number[][] }
}
