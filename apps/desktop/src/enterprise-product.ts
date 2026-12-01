/** Installed WanWork product identity, independent of profile and environment overrides. */
import type { DesktopLocale, DesktopMessages } from './locale.ts'

/** Fixed enterprise identity selected by the packaged application's manifest. */
export interface EnterpriseProduct {
  readonly name: 'WanWork'
  readonly protocol: 'wanwork'
}

/**
 * Resolve the installed product marker without accepting user-controlled brand fields.
 * @param manifest - Parsed application manifest; absence of the marker keeps ordinary DSH behavior.
 * @returns WanDSH identity, or undefined for an ordinary installation.
 * @throws For an unsupported explicit product marker or invalid manifest.
 */
export function resolveEnterpriseProduct(manifest: unknown): EnterpriseProduct | undefined {
  if (typeof manifest !== 'object' || manifest === null || Array.isArray(manifest)) {
    throw new Error('desktop product: expected an application manifest object')
  }
  if (!('dshEnterpriseProduct' in manifest)) return undefined
  if (manifest.dshEnterpriseProduct !== 'WanWork') throw new Error('desktop product: unsupported dshEnterpriseProduct')
  return { name: 'WanWork', protocol: 'wanwork' }
}

/**
 * Replace only the product name in locale-owned shell copy; all other translations stay unchanged.
 * @param locale - Resolved language dictionary.
 * @param product - Installed enterprise identity; absence preserves the original object.
 * @returns The same locale with product-specific messages when selected.
 */
export function enterpriseLocale(locale: DesktopLocale, product: EnterpriseProduct | undefined): DesktopLocale {
  if (product === undefined) return locale
  const messages = Object.fromEntries(Object.entries(locale.messages).map(([key, text]) => [
    key, text.replaceAll('DeepSeek Harness', product.name),
  ])) as DesktopMessages
  return { ...locale, messages }
}
