import { describe, expect, it } from 'vitest'
import { enterpriseLocale, resolveEnterpriseProduct } from '../src/enterprise-product.ts'
import { enterpriseDataPaths } from '../src/enterprise-product-paths.ts'
import { resolveDesktopLocale } from '../src/locale.ts'
import { join } from 'node:path'

describe('installed WanDSH identity', () => {
  it('uses only the installed exact product marker', () => {
    expect(resolveEnterpriseProduct({})).toBeUndefined()
    expect(resolveEnterpriseProduct({ name: 'wandsh' })).toBeUndefined()
    expect(resolveEnterpriseProduct({ dshEnterpriseProduct: 'WanDSH' })).toEqual({ name: 'WanDSH', protocol: 'wandsh' })
    for (const value of [null, [], { dshEnterpriseProduct: 'other' }, { dshEnterpriseProduct: false }]) {
      expect(() => resolveEnterpriseProduct(value)).toThrow('desktop product:')
    }
  })

  it('separates default data roots and retains an explicit Harness home', () => {
    expect(enterpriseDataPaths('/user', '/appdata', undefined)).toEqual({
      userData: join('/appdata', 'WanDSH'), dshHome: join('/user', '.wandsh'),
    })
    expect(enterpriseDataPaths('/user', '/appdata', '/chosen')).toMatchObject({ dshHome: '/chosen' })
  })

  it.each(['en', 'zh-CN', 'ja', 'es', 'fr', 'de', 'ru', 'pt'])('maps product copy without mutating %s', (id) => {
    const ordinary = resolveDesktopLocale(id)
    const branded = enterpriseLocale(ordinary, { name: 'WanDSH', protocol: 'wandsh' })
    expect(branded.messages.aboutProduct).toBe('WanDSH')
    expect(branded.messages.welcomeTitle).toBe('WanDSH')
    expect(Object.values(branded.messages).some(value => value.includes('DeepSeek Harness'))).toBe(false)
    expect(ordinary.messages.aboutProduct).toBe('DeepSeek Harness')
    expect(enterpriseLocale(ordinary, undefined)).toBe(ordinary)
  })
})
