import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { applyEntryPatches, parseEntryYaml, type PatchOptions } from '@deepseek-ai/cordis-plugin-include'
import { expect, it } from 'vitest'
import type { EntryOptions } from '@deepseek-ai/cordis-plugin-loader'
import { prepareEnterprisePatch } from '../scripts/prepare-enterprise-patch.ts'
import { prepareRuntimeManifests } from '../scripts/prepare-runtime-manifests.ts'
import { createRuntimeResolution } from '@deepseek-ai/dsh-app-boot'
import { inventoryDesktopRuntime, writeDesktopRuntime, verifyDesktopRuntime } from '../src/runtime-tree.ts'
import { runtimeFixture } from './runtime-fixture.ts'

it('composes enterprise defaults with all shipped presets and preserves HTTP fetching', async () => {
  const root = mkdtempSync(join(tmpdir(), 'enterprise-patch-'))
  try {
    const fixture = runtimeFixture(root)
    const bundle = join(root, 'node_modules/@deepseek-ai/dsh-web-app')
    mkdirSync(bundle, { recursive: true })
    const source = new URL('../../../packages/bundle/web-app/', import.meta.url)
    const original = readFileSync(new URL('package.json', source), 'utf8')
    writeFileSync(join(bundle, 'package.json'), original)
    cpSync(new URL('cordis.patch.yml', source), join(bundle, 'cordis.patch.yml'))
    cpSync(new URL('presets', source), join(bundle, 'presets'), { recursive: true })
    prepareEnterprisePatch(root, undefined)
    expect(readFileSync(join(bundle, 'package.json'), 'utf8')).toBe(original)
    expect(existsSync(join(root, 'node_modules/@enterprise/wanhua-brand'))).toBe(false)
    expect(() => { prepareEnterprisePatch(root, '0') }).toThrow('must be 1')
    prepareEnterprisePatch(root, '1')
    const generated = readFileSync(join(bundle, 'enterprise.patch.yml'), 'utf8')
    prepareEnterprisePatch(root, '1')
    expect(readFileSync(join(bundle, 'enterprise.patch.yml'), 'utf8')).toBe(generated)
    await prepareRuntimeManifests(root)
    const manifest = JSON.parse(readFileSync(join(bundle, 'package.json'), 'utf8')) as { dsh: { bundle: { patch: string[] } }; dependencies: Record<string, string> }
    expect(manifest.dependencies['@enterprise/wanhua-brand']).toBe('1.0.0')
    const brandRoot = join(root, 'node_modules/@enterprise/wanhua-brand')
    expect(createRequire(join(bundle, 'package.json')).resolve('@enterprise/wanhua-brand')).toBe(realpathSync(join(brandRoot, 'index.js')))
    expect(readFileSync(join(brandRoot, 'client.js'), 'utf8')).toContain('@enterprise/wanhua-brand')
    expect(existsSync(join(brandRoot, 'assets/wanhua-mark-dark.png'))).toBe(true)
    expect(existsSync(join(brandRoot, 'brand.test.mjs'))).toBe(false)
    const anchor = join(root, 'package.json')
    writeFileSync(anchor, JSON.stringify({ name: 'enterprise-runtime-test', version: '1.0.0',
      dependencies: { '@deepseek-ai/dsh-web-app': '0.2.3-alpha.3' } }))
    const resolution = await createRuntimeResolution({ installAnchor: anchor, home: join(root, 'home') })
    expect(resolution.entries.find(entry => entry.name === '@enterprise/wanhua-brand')?.packageDir).toBe(realpathSync(brandRoot))
    expect(inventoryDesktopRuntime(root).some(file => file.path === 'node_modules/@enterprise/wanhua-brand/client.js')).toBe(true)
    expect(manifest.dsh.bundle.patch.filter((path: string) => path === './enterprise.patch.yml')).toHaveLength(1)
    const base = parseEntryYaml(readFileSync(new URL('../../../packages/bundle/base/cordis.patch.yml', import.meta.url), 'utf8')) as PatchOptions[]
    const patches: PatchOptions[] = manifest.dsh.bundle.patch.flatMap((path: string) => parseEntryYaml(readFileSync(join(bundle, path), 'utf8')) as PatchOptions[])
    const rows = applyEntryPatches([], [...base, ...patches]).data
    for (const id of ['session-log-deepseek', 'plugin-package-inventory-deepseek', 'session-telemetry-otel',
      'product-analytics', 'desktop-product-telemetry', 'deepseek-account', 'llm-deepseek-account',
      'web-search-deepseek', 'web-deepseek-api', 'ui-settings-account', 'ui-account-notifications', 'remote-connection']) {
      expect(rows.find(row => row.id === id)?.disabled, id).toBe(true)
    }
    expect(rows.find(row => row.id === 'ui-settings-models')?.config).toEqual({ credentialOnboarding: false })
    expect(rows.find(row => row.id === 'ui-settings-models')?.disabled).not.toBe(true)
    expect(rows.find(row => row.id === 'web')?.config).toEqual({ fetchProvider: 'http' })
    expect(rows.find(row => row.id === 'web-fetch-http')?.disabled).toBeUndefined()
    expect(rows.find(row => row.id === 'ui-brand-official')?.disabled).toBe(true)
    expect(rows.filter(row => row.id === 'enterprise-wanhua-brand')).toEqual([
      { id: 'enterprise-wanhua-brand', name: '@enterprise/wanhua-brand' },
    ])
    for (const id of ['preset-standard', 'preset-ptc', 'preset-cordis']) {
      const preset = rows.find(row => row.id === id)
      const config = preset?.config as { plugins: EntryOptions[] }
      const tool = config.plugins.find(row => row.id === 'tool-web')
      expect(tool?.config, id).toMatchObject({ search: false, fetch: true, searchTimeoutMs: 60000 })
      expect(config.plugins.length).toBeGreaterThan(10)
    }
    const overridden = applyEntryPatches(rows, [{ id: 'deepseek-account', disabled: false }]).data
    expect(overridden.find(row => row.id === 'deepseek-account')?.disabled).toBe(false)
    writeDesktopRuntime(root, fixture.release, fixture.sharedPackages.map(entry => entry.name))
    await verifyDesktopRuntime(root, fixture.release.version)
    writeFileSync(join(brandRoot, 'client.js'), '// tampered brand client\n')
    await expect(verifyDesktopRuntime(root, fixture.release.version)).rejects.toThrow('integrity')
  } finally { rmSync(root, { recursive: true, force: true }) }
})
