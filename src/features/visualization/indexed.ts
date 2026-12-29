// 上行完整时，各值按当时位置排。折半查找缩短区间时，仍沿用原数组坐标。
export function indexedLayout(frames: string[][], start: 0 | 1) {
  const rows = frames.map(([line]) => line.trim().split(/\s+/).map(s => s.replace(/^\*/, '')))
  const first = rows[0]
  const count = first.length
  if (count < 2 || count > 8) throw Error('数组图需要 2 到 8 个位置')
  const pitch = Math.min(80, 350 / count)
  const cells = first.map((_, i) => ({
    x: 180 + (i - (count - 1) / 2) * pitch,
    index: start + i,
  }))
  const columns = rows.map(row => {
    if (row.length === count) return cells.map(cell => cell.x)
    const matches = first.flatMap((_, i) => row.every((v, j) => v === first[i + j]) ? [i] : [])
    if (matches.length !== 1) throw Error('缩短后的区间应能在原数组中唯一定位 ' + row.join(' '))
    return cells.slice(matches[0], matches[0] + row.length).map(cell => cell.x)
  })
  return { cells, columns, pitch }
}
