/** Append enterprise defaults to the staged Web bundle without changing source packages. */
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { applyEntryPatches, parseEntryYaml, stringifyEntryYaml, type PatchOptions } from '@deepseek-ai/cordis-plugin-include'
import type { EntryOptions } from '@deepseek-ai/cordis-plugin-loader'

/**
 * Add the enterprise overlay and fetch-only preset copies to the staged Web bundle.
 * @param runtimeRoot - Materialized Desktop runtime, before integrity sealing.
 * @param selection - Build-only DSH_DESKTOP_ENTERPRISE_PATCH; omitted means ordinary packaging, '1' enables the overlay.
 * @throws For unsupported selection or an unreadable bundle declaration.
 */
export function prepareEnterprisePatch(runtimeRoot: string, selection: string | undefined): void {
  if (selection === undefined) return
  if (selection !== '1') throw new Error('DSH_DESKTOP_ENTERPRISE_PATCH must be 1 when set')
  const root = join(runtimeRoot, 'node_modules/@deepseek-ai/dsh-web-app')
  const manifestPath = join(root, 'package.json')
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as { dsh?: { bundle?: { patch?: unknown } } }
  const bundle = manifest.dsh?.bundle
  const declared = bundle?.patch
  const paths = typeof declared === 'string' ? [declared] : declared
  if (bundle === undefined || !Array.isArray(paths) || !paths.every((path): path is string => typeof path === 'string')) {
    throw new Error('enterprise patch: Web bundle must declare patch paths')
  }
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
  writeFileSync(join(root, output), stringifyEntryYaml(overlay))
  bundle.patch = [...originals, output]
  writeFileSync(manifestPath, `${JSON.stringify(manifest, undefined, 2)}\n`)
}
