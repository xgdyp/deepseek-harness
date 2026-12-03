/** Append enterprise defaults to the staged Web bundle without changing source packages. */
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { satisfies } from 'semver'
import { applyEntryPatches, parseEntryYaml, stringifyEntryYaml, type PatchOptions } from '@deepseek-ai/cordis-plugin-include'
import type { EntryOptions } from '@deepseek-ai/cordis-plugin-loader'

/**
 * Copy local enterprise packages and add defaults to the staged Web bundle.
 * The bundle declares copied packages as dependencies for installation-owned module resolution.
 * @param runtimeRoot - Materialized Desktop runtime, before integrity sealing.
 * @param selection - Build-only DSH_DESKTOP_ENTERPRISE_PATCH; omitted means ordinary packaging, '1' enables the overlay.
 * @throws For unsupported selection, an unreadable bundle declaration, or incompatible plugin packages.
 */
export function prepareEnterprisePatch(runtimeRoot: string, selection: string | undefined): void {
  if (selection === undefined) return
  if (selection !== '1') throw new Error('DSH_DESKTOP_ENTERPRISE_PATCH must be 1 when set')
  const root = join(runtimeRoot, 'node_modules/@deepseek-ai/dsh-web-app')
  const manifestPath = join(root, 'package.json')
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
    version: string
    dsh?: { bundle?: { patch?: unknown } }
    dependencies?: Record<string, string>
  }
  const bundle = manifest.dsh?.bundle
  const declared = bundle?.patch
  const paths = typeof declared === 'string' ? [declared] : declared
  if (bundle === undefined || !Array.isArray(paths) || !paths.every((path): path is string => typeof path === 'string')) {
    throw new Error('enterprise patch: Web bundle must declare patch paths')
  }
  const pluginPatches: PatchOptions[] = []
  for (const [directory, name] of [
    ['wanhua-brand', '@enterprise/wanhua-brand'],
    ['wanhua-model-page', '@local/wanhua-model-page'],
    ['restart-button', '@local/restart-button'],
    ['wanhua-skill-center', '@wanhua/skill-center'],
  ]) {
    const source = new URL(`../../../enterprise-plugins/${directory}/`, import.meta.url)
    const local = JSON.parse(readFileSync(new URL('package.json', source), 'utf8')) as {
      name: string
      version: string
      files: string[]
      engines?: { dsh?: string }
      dsh?: { bundle?: { patch?: string } }
    }
    if (local.name !== name || !Array.isArray(local.files)) {
      throw new Error(`enterprise patch: expected the local ${name} package`)
    }
    if (directory !== 'wanhua-brand' && (local.engines?.dsh === undefined || !satisfies(manifest.version, local.engines.dsh))) {
      throw new Error(`enterprise patch: ${name} requires DSH ${local.engines?.dsh}, staged Web version is ${manifest.version}`)
    }
    const target = join(runtimeRoot, 'node_modules', name)
    mkdirSync(target, { recursive: true })
    for (const file of ['package.json', ...local.files]) {
      cpSync(new URL(file, source), join(target, file), { recursive: true })
    }
    manifest.dependencies = { ...manifest.dependencies, [local.name]: local.version }
    if (directory !== 'wanhua-brand') {
      const patch = local.dsh?.bundle?.patch
      if (!patch) throw new Error(`enterprise patch: ${name} must declare its bundle patch`)
      pluginPatches.push(...parseEntryYaml(readFileSync(new URL(patch, source), 'utf8')) as PatchOptions[])
    }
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
  overlay.push(
    { id: 'ui-brand-official', disabled: true },
    { insert: [{ id: 'enterprise-wanhua-brand', name: '@enterprise/wanhua-brand' }] },
    ...pluginPatches,
  )
  writeFileSync(join(root, output), stringifyEntryYaml(overlay))
  bundle.patch = [...originals, output]
  writeFileSync(manifestPath, `${JSON.stringify(manifest, undefined, 2)}\n`)
}
