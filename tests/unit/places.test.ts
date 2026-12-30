import { describe, expect, it } from 'vitest'
import { findPlaces } from '../../src/features/campus/places'

const ids = (query: string) => findPlaces(query).map((place) => place.id)

describe('校园地点检索', () => {
  it('区分同号宿舍、完整数字和常见楼号写法', () => {
    expect(ids('1 号宿舍楼')).toEqual(['arrival-dorm-1', 'arrival-new-dorm-1', 'arrival-vocational-dorm-1'])
    for (const query of ['新１号', '新 1 号楼', '新1寝室', '新1#宿舍', '新1栋']) {
      expect(ids(query)).toEqual(['arrival-new-dorm-1'])
    }
    expect(ids('职院 1 号')).toEqual(['arrival-vocational-dorm-1'])
    expect(ids('新11号')).toEqual(['arrival-new-dorm-11'])
    expect(ids('9号')).not.toContain('services-sf')
  })

  it('地点名称优先于方位描述，支持快递别名和空格分词', () => {
    expect(ids('东门')[0]).toBe('campus-east')
    expect(ids('中通快递')).toEqual(['services-post'])
    expect(ids('EMS 体育训练中心')).toEqual(['services-post'])
    expect(ids('顺丰')).toEqual(['services-sf'])
    expect(ids('  ')).toEqual([])
  })
})
