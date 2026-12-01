import { existsSync } from 'node:fs'
import { expect, it } from 'vitest'
import { createElectronBuilderConfig } from '../scripts/electron-builder-config.mjs'
import { resolveDesktopAppId } from '../scripts/desktop-release-environment.mjs'
import { validateDesktopPackageEnvironment } from '../scripts/desktop-package-environment.mjs'

it('builds WanDSH as an independent product without official update services', () => {
  const environment = { DSH_DESKTOP_ENTERPRISE_PATCH: '1', DSH_DESKTOP_UNSIGNED: '1' }
  const config = createElectronBuilderConfig(environment, 'win32', 'x64')
  expect(config.appId).toBe('com.whchem.wanwork')
  expect(config.productName).toBe('WanWork')
  expect(config.executableName).toBe('WanWork')
  expect(config.extraMetadata).toMatchObject({ name: 'wanwork', dshEnterpriseProduct: 'WanWork' })
  expect(config.extraMetadata).not.toHaveProperty('dshMandatoryUpdatePolicy')
  expect(config.protocols).toEqual([{ name: 'WanWork', schemes: ['wanwork'] }])
  expect(config.nsis.shortcutName).toBe('WanWork')
  expect(config.publish).toEqual([{ provider: 'generic', url: 'http://10.10.104.22:9000/wanwork-updates', channel: 'latest' }])
  expect(config.win.verifyUpdateCodeSignature).toBe(false)
  expect(config.win.icon).toMatch(/wandsh-icon\.png$/u)
  expect(existsSync(new URL('../resources/wandsh-icon.png', import.meta.url))).toBe(true)
  expect(config.extraResources.find(entry => entry.to === 'icon.png')?.from).toBe(config.win.icon)
  expect(() => { validateDesktopPackageEnvironment(environment, { platform: 'win32', arch: 'x64' }, { unsigned: true }) }).not.toThrow()
})

it('does not accept malformed enterprise selections or change ordinary identity', () => {
  expect(() => resolveDesktopAppId({ DSH_DESKTOP_ENTERPRISE_PATCH: '0' })).toThrow('must be 1')
  expect(resolveDesktopAppId({ DSH_DESKTOP_APP_ID: 'com.example.original' })).toBe('com.example.original')
})
