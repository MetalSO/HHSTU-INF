import type { Lesson } from '../types'
export default {
  title: '发送端如何逐层封装',
  scene: 'layers',
  notes: [
    '应用层生成消息。',
    '传输层加 TCP 首部，端口标识应用。',
    '网络层加 IP 首部，写入源地址与目的地址。',
    '链路层加帧头和帧尾，准备交给下一跳。',
    '物理层通过信号传送比特。图中比特仅作示意。',
  ],
} satisfies Lesson
