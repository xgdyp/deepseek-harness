import { describe, expect, it } from 'vitest'
import { enterpriseLocale, resolveEnterpriseProduct } from '../src/enterprise-product.ts'
import { enterpriseDataPaths } from '../src/enterprise-product-paths.ts'
import { resolveDesktopLocale } from '../src/locale.ts'
import { join } from 'node:path'

describe('installed WanWork identity', () => {
  it('uses only the installed exact product marker', () => {
    expect(resolveEnterpriseProduct({})).toBeUndefined()
    expect(resolveEnterpriseProduct({ name: 'wanwork' })).toBeUndefined()
    expect(resolveEnterpriseProduct({ dshEnterpriseProduct: 'WanWork' })).toEqual({ name: 'WanWork', protocol: 'wanwork' })
    for (const value of [null, [], { dshEnterpriseProduct: 'other' }, { dshEnterpriseProduct: 'WanDSH' }, { dshEnterpriseProduct: false }]) {
      expect(() => resolveEnterpriseProduct(value)).toThrow('desktop product:')
    }
  })

  it('separates default data roots and retains an explicit Harness home', () => {
    expect(enterpriseDataPaths('/user', '/appdata', undefined)).toEqual({
      userData: join('/appdata', 'WanWork'), dshHome: join('/user', '.wanwork'),
    })
    expect(enterpriseDataPaths('/user', '/appdata', '/chosen')).toMatchObject({ dshHome: '/chosen' })
  })

  it.each(['en', 'zh-CN', 'ja', 'es', 'fr', 'de', 'ru', 'pt'])('maps product copy without mutating %s', (id) => {
    const ordinary = resolveDesktopLocale(id)
    const branded = enterpriseLocale(ordinary, { name: 'WanWork', protocol: 'wanwork' })
    expect(branded.messages.aboutProduct).toBe('WanWork')
    expect(branded.messages.welcomeTitle).toBe('WanWork')
    expect(Object.values(branded.messages).some(value => value.includes('DeepSeek Harness'))).toBe(false)
    expect(ordinary.messages.aboutProduct).toBe('DeepSeek Harness')
    expect(enterpriseLocale(ordinary, undefined)).toBe(ordinary)
  })
})
