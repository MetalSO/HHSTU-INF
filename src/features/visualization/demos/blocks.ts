import type { Lesson } from '../types'
export default {
  title: '172.16.7.131 落在哪个地址块？',
  scene: 'blocks',
  notes: [
    '从 /24 开始，最后 8 位共有 256 个地址。',
    '借 1 位变成 /25。131 在后半段。',
    '再借 1 位变成 /26。网络地址为 .128，广播地址为 .191，可用主机范围为 .129–.190。',
  ],
} satisfies Lesson
