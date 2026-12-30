import { describe, expect, it } from 'vitest'
import { directResults, type SearchLink } from '../../src/features/search/direct'
import { searchQuery } from '../../src/features/search/matches'

describe('统一检索词', () => {
  it.each([
    ['计网速记PDF', '计算机网络 速记 pdf'],
    ['  计网   一页速记.ＰＤＦ ', '计算机网络 一页速记 pdf'],
    ['离散数学练习册pdf', '离散数学 练习册 pdf'],
    ['计网判断题', '计算机网络 判断题'],
    ['数据库完整讲义', '数据库 完整讲义'],
    ['ＳＱＬ  ？', 'sql ？'],
  ])('正确识别 %s', (query, expected) => {
    expect(searchQuery(query)).toBe(expected)
  })
  it('输入版本时只直达对应文件，输入课程名时保留原文入口', () => {
    const source: SearchLink[] = [{
      kind: '阅读', title: '网络笔记', note: '计算机网络', url: '/book/',
      editions: [
        { name: '完整讲义', url: '/all.pdf', filename: '完整.pdf' },
        { name: '考前一页速记', url: '/notes.pdf', filename: '速记.pdf' },
      ],
    }]
    const urls = (query: string) => directResults(source, searchQuery(query), '/').map((record) => record.url)
    expect(urls('计网')).toEqual(['/book/'])
    expect(urls('计网速记PDF')).toEqual(['/notes.pdf'])
    expect(urls('计网完整讲义')).toEqual(['/all.pdf'])
  })
})
