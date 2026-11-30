/** Build the dependency-free client module from reviewed local brand assets. */
import { readFileSync, writeFileSync } from 'node:fs'

const root = new URL('.', import.meta.url)
const images = Object.fromEntries(['mark-light', 'mark-dark', 'word-light', 'word-dark'].map(name => [
  name, `data:image/png;base64,${readFileSync(new URL(`assets/wanhua-${name}.png`, root)).toString('base64')}`,
]))
const source = readFileSync(new URL('client.source.js', root), 'utf8')
writeFileSync(new URL('client.js', root), source.replace('/* LOCAL_BRAND_IMAGES */{}', JSON.stringify(images)))
