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
    expect(existsSync(join(root, 'node_modules/@local/wanhua-model-page'))).toBe(false)
    expect(existsSync(join(root, 'node_modules/@local/restart-button'))).toBe(false)
    expect(existsSync(join(root, 'node_modules/@wanhua/skill-center'))).toBe(false)
    expect(existsSync(join(root, 'node_modules/@local/wanhua-model-provider'))).toBe(false)
    expect(() => { prepareEnterprisePatch(root, '0') }).toThrow('must be 1')
    prepareEnterprisePatch(root, '1')
    const generated = readFileSync(join(bundle, 'enterprise.patch.yml'), 'utf8')
    prepareEnterprisePatch(root, '1')
    expect(readFileSync(join(bundle, 'enterprise.patch.yml'), 'utf8')).toBe(generated)
    await prepareRuntimeManifests(root)
    const manifest = JSON.parse(readFileSync(join(bundle, 'package.json'), 'utf8')) as { dsh: { bundle: { patch: string[] } }; dependencies: Record<string, string> }
    expect(manifest.dependencies['@enterprise/wanhua-brand']).toBe('1.0.0')
    expect(manifest.dependencies['@local/wanhua-model-page']).toBe('2.2.1')
    expect(manifest.dependencies['@local/restart-button']).toBe('1.0.0')
    expect(manifest.dependencies['@wanhua/skill-center']).toBe('1.0.0')
    expect(manifest.dependencies).not.toHaveProperty('@local/wanhua-model-provider')
    const pageRoot = join(root, 'node_modules/@local/wanhua-model-page')
    const restartRoot = join(root, 'node_modules/@local/restart-button')
    const skillCenterRoot = join(root, 'node_modules/@wanhua/skill-center')
    const providerRoot = join(root, 'node_modules/@local/wanhua-model-provider')
    const bundleRequire = createRequire(join(bundle, 'package.json'))
    expect(bundleRequire.resolve('@local/wanhua-model-page')).toBe(realpathSync(join(pageRoot, 'index.js')))
    expect(bundleRequire.resolve('@local/restart-button')).toBe(realpathSync(join(restartRoot, 'index.js')))
    expect(bundleRequire.resolve('@wanhua/skill-center')).toBe(realpathSync(join(skillCenterRoot, 'lib/index.js')))
    expect(bundleRequire.resolve('@wanhua/skill-center/client')).toBe(realpathSync(join(skillCenterRoot, 'lib/client.js')))
    expect(JSON.parse(readFileSync(join(skillCenterRoot, 'locale/zh.json'), 'utf8'))).toMatchObject({ meta: { title: '个人技能面板' } })
    expect(JSON.parse(readFileSync(join(skillCenterRoot, 'locale/en.json'), 'utf8'))).toMatchObject({ meta: { title: 'Personal skills panel' } })
    for (const file of ['LICENSE', 'NOTICE', 'icon.svg']) expect(existsSync(join(skillCenterRoot, file))).toBe(true)
    for (const file of ['src', 'build.mjs', 'test.mjs', 'VALIDATION.md']) expect(existsSync(join(skillCenterRoot, file))).toBe(false)
    expect(readFileSync(join(restartRoot, 'locale/zh.json'), 'utf8')).toContain('重启')
    expect(existsSync(join(restartRoot, 'docs/preview.svg'))).toBe(true)
    expect(existsSync(join(pageRoot, 'source'))).toBe(false)
    expect(existsSync(providerRoot)).toBe(false)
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
    expect(resolution.entries.find(entry => entry.name === '@local/wanhua-model-page')?.packageDir).toBe(realpathSync(pageRoot))
    expect(resolution.entries.find(entry => entry.name === '@local/restart-button')?.packageDir).toBe(realpathSync(restartRoot))
    expect(resolution.entries.find(entry => entry.name === '@wanhua/skill-center')?.packageDir).toBe(realpathSync(skillCenterRoot))
    expect(resolution.entries.some(entry => entry.name === '@local/wanhua-model-provider')).toBe(false)
    expect(inventoryDesktopRuntime(root).some(file => file.path === 'node_modules/@enterprise/wanhua-brand/client.js')).toBe(true)
    expect(inventoryDesktopRuntime(root).some(file => file.path === 'node_modules/@local/wanhua-model-page/client.js')).toBe(true)
    expect(inventoryDesktopRuntime(root).some(file => file.path === 'node_modules/@local/restart-button/client.js')).toBe(true)
    expect(inventoryDesktopRuntime(root).some(file => file.path === 'node_modules/@wanhua/skill-center/lib/client.js')).toBe(true)
    expect(inventoryDesktopRuntime(root).some(file => file.path.startsWith('node_modules/@local/wanhua-model-provider/'))).toBe(false)
    expect(manifest.dsh.bundle.patch.filter((path: string) => path === './enterprise.patch.yml')).toHaveLength(1)
    const base = parseEntryYaml(readFileSync(new URL('../../../packages/bundle/base/cordis.patch.yml', import.meta.url), 'utf8')) as PatchOptions[]
    const patches: PatchOptions[] = manifest.dsh.bundle.patch.flatMap((path: string) => parseEntryYaml(readFileSync(join(bundle, path), 'utf8')) as PatchOptions[])
    const rows = applyEntryPatches([], [...base, ...patches]).data
    for (const id of ['session-log-deepseek', 'plugin-package-inventory-deepseek', 'session-telemetry-otel',
      'ui-message-feedback', 'command-feedback', 'message-feedback',
      'product-analytics', 'desktop-product-telemetry', 'deepseek-account', 'llm-deepseek-account', 'llm-deepseek',
      'web-search-deepseek', 'web-deepseek-api', 'ui-settings-account', 'ui-account-notifications', 'remote-connection']) {
      expect(rows.find(row => row.id === id)?.disabled, id).toBe(true)
    }
    expect(rows.find(row => row.id === 'ui-settings-models')?.disabled).toBe(true)
    expect(rows.find(row => row.id === 'session-log-download')?.name).toBe('@deepseek-ai/dsh-session-log-export')
    expect(rows.find(row => row.id === 'session-log-download')?.disabled).not.toBe(true)
    expect(rows.find(row => row.id === 'llm-pi-ai')?.disabled).toBe(false)
    expect(rows.filter(row => row.id === 'wanhua-model-page')).toEqual([
      { id: 'wanhua-model-page', name: '@local/wanhua-model-page', config: {} },
    ])
    expect(rows.filter(row => row.id === 'restart-button')).toEqual([
      { id: 'restart-button', name: '@local/restart-button' },
    ])
    expect(rows.filter(row => row.id === 'wanhua-skill-center')).toEqual([
      { id: 'wanhua-skill-center', name: '@wanhua/skill-center', config: {} },
    ])
    expect(rows.some(row => row.id === 'wanhua-models')).toBe(false)
    expect(rows.some(row => row.name?.startsWith('@local/wanhua-model-provider'))).toBe(false)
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
    for (const path of [join(brandRoot, 'client.js'), join(skillCenterRoot, 'lib/client.js')]) {
      const original = readFileSync(path)
      writeFileSync(path, '// tampered enterprise client\n')
      await expect(verifyDesktopRuntime(root, fixture.release.version)).rejects.toThrow('integrity')
      writeFileSync(path, original)
    }
  } finally { rmSync(root, { recursive: true, force: true }) }
})

it('rejects enterprise model packages pinned to a different staged host version', () => {
  const root = mkdtempSync(join(tmpdir(), 'enterprise-version-'))
  try {
    const bundle = join(root, 'node_modules/@deepseek-ai/dsh-web-app')
    mkdirSync(bundle, { recursive: true })
    writeFileSync(join(bundle, 'package.json'), JSON.stringify({
      version: '0.2.3-alpha.4', dsh: { bundle: { patch: ['./cordis.patch.yml'] } },
    }))
    expect(() => { prepareEnterprisePatch(root, '1') }).toThrow('requires DSH 0.2.3-alpha.3')
  } finally { rmSync(root, { recursive: true, force: true }) }
})
