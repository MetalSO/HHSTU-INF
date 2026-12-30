import { join } from 'node:path'
import sharp from 'sharp'

// 核对原始像素尺寸，避免替换底图后所有标记无声偏移。只对 PNG 生成展示副本。
export async function buildMaps(dir, maps) {
  for (const { id, ext, width, height, sideways } of maps) {
    const source = sharp(join(dir, id + '.' + ext))
    const info = await source.metadata()
    const [w, h] = sideways ? [height, width] : [width, height]
    if (info.width !== w || info.height !== h) {
      throw Error(`地图 ${id} 的实际尺寸为 ${info.width}×${info.height}，期望 ${w}×${h}。请核对方向和地点坐标。`)
    }
    if (ext === 'png') {
      await source.webp({ quality: 95, smartSubsample: true, effort: 5 }).toFile(join(dir, id + '-display.webp'))
    }
  }
}
