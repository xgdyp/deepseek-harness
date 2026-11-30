/** Append enterprise defaults to the staged Web bundle without changing source packages. */
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { applyEntryPatches, parseEntryYaml, stringifyEntryYaml, type PatchOptions } from '@deepseek-ai/cordis-plugin-include'
import type { EntryOptions } from '@deepseek-ai/cordis-plugin-loader'

/**
 * Copy the local WANHUA package and add enterprise defaults to the staged Web bundle.
 * The bundle declares the copied package as a dependency for installation-owned module resolution.
 * @param runtimeRoot - Materialized Desktop runtime, before integrity sealing.
 * @param selection - Build-only DSH_DESKTOP_ENTERPRISE_PATCH; omitted means ordinary packaging, '1' enables the overlay.
 * @throws For unsupported selection or an unreadable bundle declaration.
 */
export function prepareEnterprisePatch(runtimeRoot: string, selection: string | undefined): void {
  if (selection === undefined) return
  if (selection !== '1') throw new Error('DSH_DESKTOP_ENTERPRISE_PATCH must be 1 when set')
  const root = join(runtimeRoot, 'node_modules/@deepseek-ai/dsh-web-app')
  const manifestPath = join(root, 'package.json')
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
    dsh?: { bundle?: { patch?: unknown } }
    dependencies?: Record<string, string>
  }
  const bundle = manifest.dsh?.bundle
  const declared = bundle?.patch
  const paths = typeof declared === 'string' ? [declared] : declared
  if (bundle === undefined || !Array.isArray(paths) || !paths.every((path): path is string => typeof path === 'string')) {
    throw new Error('enterprise patch: Web bundle must declare patch paths')
  }
  const brandSource = new URL('../../../enterprise-plugins/wanhua-brand/', import.meta.url)
  const brandManifest = JSON.parse(readFileSync(new URL('package.json', brandSource), 'utf8')) as {
    name: string
    version: string
    files: string[]
  }
  if (brandManifest.name !== '@enterprise/wanhua-brand' || !Array.isArray(brandManifest.files)) {
    throw new Error('enterprise patch: expected the local WANHUA brand package')
  }
  const brandRoot = join(runtimeRoot, 'node_modules/@enterprise/wanhua-brand')
  mkdirSync(brandRoot, { recursive: true })
  for (const file of ['package.json', ...brandManifest.files]) {
    cpSync(new URL(file, brandSource), join(brandRoot, file), { recursive: true })
  }
  manifest.dependencies = { ...manifest.dependencies, [brandManifest.name]: brandManifest.version }
  const output = './enterprise.patch.yml'
  const originals = paths.filter(path => path !== output)
  const patches = originals.flatMap(path => parseEntryYaml(readFileSync(join(root, path), 'utf8')) as PatchOptions[])
  const rows = applyEntryPatches([], patches).data
  const overlay = parseEntryYaml(readFileSync(new URL('../packaging/enterprise.patch.yml', import.meta.url), 'utf8')) as PatchOptions[]
  const fetchOnly = (entries: EntryOptions[]): boolean => {
    let changed = false
    for (const entry of entries) {
      if (entry.name === '@deepseek-ai/dsh-tool-web') {
        entry.config = { ...entry.config as Record<string, unknown>, search: false, fetch: true }
        changed = true
      }
      if (entry.group && Array.isArray(entry.config)) changed = fetchOnly(entry.config as EntryOptions[]) || changed
    }
    return changed
  }
  for (const row of rows) {
    if (row.name !== '@deepseek-ai/dsh-agent-preset') continue
    const config = structuredClone(row.config) as { plugins?: EntryOptions[] }
    if (!Array.isArray(config?.plugins)) throw new Error(`enterprise patch: preset ${row.id} must declare plugins`)
    if (fetchOnly(config.plugins)) overlay.push({ id: row.id, config })
  }
  overlay.push(
    { id: 'ui-brand-official', disabled: true },
    { insert: [{ id: 'enterprise-wanhua-brand', name: '@enterprise/wanhua-brand' }] },
  )
  writeFileSync(join(root, output), stringifyEntryYaml(overlay))
  bundle.patch = [...originals, output]
  writeFileSync(manifestPath, `${JSON.stringify(manifest, undefined, 2)}\n`)
}
