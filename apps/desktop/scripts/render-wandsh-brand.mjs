/** Rasterize the supplied enterprise concept SVG into self-contained Desktop resources. */
import sharp from 'sharp'
import { readFile, writeFile } from 'node:fs/promises'

const resources = new URL('../resources/', import.meta.url)
const mark = await readFile(new URL('wanhua-dsh-logo.svg', resources))
const white = await readFile(new URL('wanhua-dsh-logo-white.svg', resources))
await sharp(mark).resize(1024, 1024).png().toFile(new URL('wandsh-icon.png', resources).pathname)
const icon = await sharp(mark).resize(256, 256).png().toBuffer()
const header = Buffer.alloc(22)
header.writeUInt16LE(1, 2)
header.writeUInt16LE(1, 4)
header[8] = 0
header.writeUInt16LE(1, 10)
header.writeUInt16LE(32, 12)
header.writeUInt32LE(icon.length, 14)
header.writeUInt32LE(22, 18)
await writeFile(new URL('wandsh-tray.ico', resources), Buffer.concat([header, icon]))

for (const [name, width, height] of [
  ['brand', 600, 196], ['brand-2x', 1200, 392],
  ['brand-dark', 600, 196], ['brand-dark-2x', 1200, 392],
  ['uninstaller-sidebar', 164, 314], ['welcome', 600, 180],
]) {
  const dark = name.includes('dark')
  const sidebar = name === 'uninstaller-sidebar'
  const size = sidebar ? 132 : Math.round(height * 0.85)
  const left = Math.round((width - size) / 2)
  const top = Math.round((height - size) / 2)
  const image = await sharp(dark ? white : mark).resize(size, size).png().toBuffer()
  const output = name === 'welcome' ? new URL('../renderer/assets/wandsh-brand.png', import.meta.url)
    : new URL(`../installer/assets/wandsh/${name}.png`, import.meta.url)
  await sharp({ create: { width, height, channels: 4, background: name === 'welcome' ? '#00000000' : dark ? '#151517' : '#fff' } })
    .composite([{ input: image, left, top }]).png().toFile(output.pathname)
}
