import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { it, expect } from 'vitest'

// 直接读取讲义原文，避免在测试里复制一套查询，正文改错却仍然通过。
const content = readFileSync('content/courses/database/database-sql.typ', 'utf8')
const examples = [...content.matchAll(/```sql\r?\n([\s\S]*?)```/g)].map(m => m[1])
function example(fragment: string) {
  const matches = examples.filter(s => s.includes(fragment))
  expect(matches, fragment).toHaveLength(1)
  return matches[0]
}

it('商城原题按商品求和并保留并列结果，单笔门槛只筛单笔', () => {
  const db = new DatabaseSync(':memory:')
  try {
    db.exec(example('CREATE TABLE Goods'))
    db.exec(`
      INSERT INTO Goods VALUES ('G2','智能手机',100,10), ('G3','耳机',50,10);
      INSERT INTO Customer VALUES ('C1','小林',NULL), ('C2','小周',NULL), ('C3','小陈',NULL);
      INSERT INTO Orders VALUES ('G10001','C1',6,NULL), ('G10001','C2',6,NULL),
        ('G2','C2',10,NULL), ('G3','C1',12,NULL);
    `)
    const names = db.prepare(example('SELECT DISTINCT c.Cname')).all()
    expect(names.map(r => r.Cname)).toEqual(['小周'])
    const winners = db.prepare(example('WITH totals')).all()
    expect(winners.map(r => r.Gno).sort()).toEqual(['G10001','G3'])
    db.exec(example('CREATE VIEW Hot_Order'))
    expect(db.prepare('SELECT Num FROM Hot_Order ORDER BY Num').all().map(r => r.Num)).toEqual([10,12])
    expect(() => db.exec("INSERT INTO Orders VALUES ('G2','C2',1,NULL)")).toThrow(/UNIQUE/)
    expect(() => db.exec("INSERT INTO Orders VALUES ('G2','C9',1,NULL)")).toThrow(/FOREIGN KEY/)
    expect(() => db.exec("INSERT INTO Orders VALUES ('G2','C3',0,NULL)")).toThrow(/CHECK/)
  } finally {
    db.close()
  }
})

it('酒店原题统计入住次数包括未退房记录，视图只留下未退房者', () => {
  const db = new DatabaseSync(':memory:')
  try {
    db.exec(example('CREATE TABLE Room'))
    db.exec(`
      INSERT INTO Guest VALUES ('G1','甲',NULL), ('G2','乙',NULL), ('G3','丙',NULL);
      INSERT INTO Room VALUES ('R102','单人间',210,'空闲');
      INSERT INTO CheckIn VALUES ('R101','G1',NULL,NULL), ('R102','G1',NULL,'2026-06-02'),
        ('R101','G2',NULL,'2026-06-01'), ('R102','G2',NULL,'2026-06-02'), ('R102','G3',NULL,'2026-06-01');
    `)
    expect(db.prepare(example('WITH visits')).all().map(r => r.Gname).sort()).toEqual(['乙','甲'])
    db.exec(example('CREATE VIEW Now_View'))
    expect(db.prepare('SELECT Gno FROM Now_View').all().map(r => r.Gno)).toEqual(['G1'])
  } finally {
    db.close()
  }
})
