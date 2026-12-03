/** Origin allowlist validation at Inspector option resolution. */

import { describe, expect, it } from 'vitest'
import { resolveInspectorOptions } from '../src/host/bridge/controller.ts'

describe('Inspector client origins', () => {
  it.each([
    'http://localhost', 'http://127.0.0.1:3080', 'https://example.com', 'dsh-app://app', 'dsh-app://app:1234',
  ])('accepts the canonical origin %s', (origin) => {
    expect(resolveInspectorOptions({ clientOrigins: [origin] }).clientOrigins).toEqual([origin])
  })

  it.each([
    'dsh-app://', 'dsh-app://app/', 'dsh-app://app/path', 'DSH-APP://app',
    'dsh-app://app?query', 'dsh-app://app#fragment', 'dsh-app://user:password@app',
    'file://', 'data://', 'http://example.com/', 'http://example.com:80',
  ])('rejects the noncanonical origin %s', (origin) => {
    expect(() => resolveInspectorOptions({ clientOrigins: [origin] }))
      .toThrow(`inspector: client origin must be canonical: ${origin}`)
  })

  it.each(['null', 'data:text/plain,hello', 'not a URL'])('rejects the origin without an authority %s', (origin) => {
    expect(() => resolveInspectorOptions({ clientOrigins: [origin] })).toThrow()
  })
})
