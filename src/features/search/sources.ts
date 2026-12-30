import { groups, maps } from '../../lib/campus'
import { posts } from '../../lib/catalog'
import { files, groupFiles } from '../../lib/attachments'
import { courses } from '../../lib/courses'
import { base, courseUrl } from '../../lib/routes'
import { handouts } from '../../lib/handouts'
import type { SearchLink } from './direct'

// 只序列化一份文章标题和标签，多个 PDF 版本引用同一篇讲义。
export const searchIndex: SearchLink[] = [
  ...maps.map(({ id, title, hint }) => ({
    kind: '地图' as const, url: base + 'campus/#' + id, title, note: hint, keywords: '校园导航',
  })),
  ...groups.flatMap(({ items }) => items.map(({ id, question, answer }) => ({
    kind: '答疑' as const, url: base + 'faq/#' + id, title: question, note: answer, keywords: '新生答疑',
  }))),
  ...courses.map(({ url, title, description }) => ({
    kind: '课程' as const, url, title, note: description,
  })),
  ...posts.map((p) => ({
    kind: '阅读' as const, url: p.url, title: p.title, note: p.category, keywords: p.tags.join(' '),
    editions: handouts(p).map(({ name, url, filename }) => ({ name, url, filename })),
  })),
  ...groupFiles(files).flatMap(({ paper, group }): SearchLink[] => {
    // 判断卷与答案页题号不同，两个文件名都通向同一张对照表。
    if (paper?.id === 'net-judge') {
      const file = group[0]
      return [{
        kind: '对照',
        url: courseUrl(file.courseId) + '#net-judge',
        title: file.category + '判断题卷与答案',
        note: '题号不同，按题卷号查答案',
        keywords: group.map((f) => f.name).join(' '),
      }]
    }
    return group.map((f) => ({
      kind: '下载', url: f.url, title: f.name, note: f.category, filename: f.name,
    }))
  }),
]
