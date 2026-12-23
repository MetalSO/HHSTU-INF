import sharp from 'sharp'
import { build } from 'astro'
import { createServer } from 'node:net'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { once } from 'node:events'

// Keep the lock through indexing. The OS releases the endpoint when the process exits.
const id = 'hhstu-' + createHash('sha256').update(process.cwd()).digest('hex').slice(0, 20)
const endpoint =
  process.platform === 'win32'
    ? '\\\\.\\pipe\\' + id
    : process.platform === 'linux'
      ? '\0' + id
      : join(tmpdir(), id + '.sock')
const lock = createServer((socket) => socket.end())
try {
  lock.listen(endpoint)
  await once(lock, 'listening')
} catch (error) {
  if (error.code !== 'EADDRINUSE') throw error
  throw Error('Another build is already running in this directory.')
}
try {
  await build({})
  await sharp('public/maps/campus.png')
    .resize({ width: 960 })
    .webp({ quality: 80 })
    .toFile('dist/maps/campus-preview.webp')
  await import('./postbuild.mjs')
} finally {
  lock.close()
}
