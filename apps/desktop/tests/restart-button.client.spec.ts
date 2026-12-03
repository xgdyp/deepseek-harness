// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { runInNewContext } from 'node:vm'
import { afterEach, beforeEach, expect, it, onTestFinished, vi } from 'vitest'
import { installWindowsMenu } from '../src/preload-menu.ts'

vi.mock('electron', () => ({ ipcRenderer: { invoke: vi.fn(async () => {}) } }))

interface RestartContext {
  effect(setup: () => () => void, label: string): void
  locale: {
    register(namespace: string, language: string, dictionary: Record<string, string>): () => void
    bind(namespace: string): (key: string) => string
    subscribe(listener: () => void): () => void
  }
}

interface RestartPlugin {
  inject: string[]
  apply(ctx: RestartContext): void
}

function loadRestart() {
  let plugin: RestartPlugin | undefined
  const reload = vi.fn()
  runInNewContext(readFileSync(resolve(import.meta.dirname, '../../../enterprise-plugins/restart-button/client.js'), 'utf8'), {
    document,
    MutationObserver,
    window: {
      __ModuleLoader__: {
        load(registration: { id: string; factory(): RestartPlugin }) {
          expect(registration.id).toBe('@local/restart-button')
          plugin = registration.factory()
        },
      },
      location: { reload },
      setTimeout: (callback: () => void, delay: number) => window.setTimeout(callback, delay),
      clearTimeout: (id: number) => { window.clearTimeout(id) },
    },
  })
  if (plugin === undefined) throw new Error('Restart client did not register')
  expect(plugin.inject).toEqual(['locale'])
  const dictionaries = new Map<string, Record<string, string>>()
  const listeners = new Set<() => void>()
  const cleanups: (() => void)[] = []
  let language = 'en'
  const dispose = () => {
    for (const cleanup of cleanups.splice(0).reverse()) cleanup()
  }
  onTestFinished(dispose)
  plugin.apply({
    effect: (setup) => { cleanups.push(setup()) },
    locale: {
      register(namespace, locale, dictionary) {
        const key = `${namespace}:${locale}`
        dictionaries.set(key, dictionary)
        return () => { dictionaries.delete(key) }
      },
      bind: namespace => key => dictionaries.get(`${namespace}:${language}`)?.[key] ?? key,
      subscribe(listener) {
        listeners.add(listener)
        return () => { listeners.delete(listener) }
      },
    },
  })
  return {
    reload, dispose, dictionaries, listeners,
    setLanguage(value: string) {
      language = value
      for (const listener of listeners) listener()
    },
  }
}

function caption() {
  const menu = installWindowsMenu()
  onTestFinished(() => { menu.dispose() })
  return menu
}

function button(): HTMLButtonElement | null {
  return document.querySelector('[data-windows-menu]')?.shadowRoot?.querySelector('[data-dsh-restart-button]') ?? null
}

beforeEach(() => { document.documentElement.lang = 'en' })

afterEach(() => {
  document.body.replaceChildren()
  document.documentElement.lang = ''
  vi.useRealTimers()
  vi.restoreAllMocks()
})

it('waits for the real caption, localizes the action and removes it when disabled', async () => {
  const runtime = loadRestart()
  expect(button()).toBeNull()
  caption()
  const seat = document.createElement('div')
  seat.dataset.shellOverlay = ''
  document.body.append(seat)
  await vi.waitFor(() => { expect(button()?.textContent).toBe('Restart') })
  const bar = document.querySelector('[data-windows-menu]')!.shadowRoot!.querySelector('[role=menubar]')!
  expect([...bar.querySelectorAll('button')].map(item => item.textContent)).toEqual(['Application', 'Edit', 'Restart'])
  runtime.setLanguage('zh')
  expect(button()?.textContent).toBe('重启')
  expect(button()?.getAttribute('aria-label')).toBe('重启')
  runtime.dispose()
  expect(button()).toBeNull()
  expect(bar.querySelectorAll('button')).toHaveLength(2)
  expect(runtime.listeners.size).toBe(0)
  expect(runtime.dictionaries.size).toBe(0)
})

it('reloads only once after showing the busy label and preserves pointer focus', async () => {
  const runtime = loadRestart()
  const seat = document.createElement('div')
  seat.dataset.shellOverlay = ''
  document.body.append(seat)
  caption()
  await vi.waitFor(() => { expect(button()).not.toBeNull() })
  const input = document.createElement('textarea')
  document.body.append(input)
  input.focus()
  const pointer = new MouseEvent('pointerdown', { cancelable: true })
  button()!.dispatchEvent(pointer)
  expect(pointer.defaultPrevented).toBe(true)
  expect(document.activeElement).toBe(input)
  vi.useFakeTimers()
  button()!.click()
  button()!.click()
  expect(button()?.disabled).toBe(true)
  expect(button()?.textContent).toBe('Restarting…')
  runtime.setLanguage('zh')
  expect(button()?.textContent).toBe('正在重启…')
  expect(runtime.reload).not.toHaveBeenCalled()
  vi.runAllTimers()
  expect(runtime.reload).toHaveBeenCalledOnce()
})

it('cancels a pending reload when the plugin is disabled', async () => {
  const runtime = loadRestart()
  const seat = document.createElement('div')
  seat.dataset.shellOverlay = ''
  document.body.append(seat)
  caption()
  await vi.waitFor(() => { expect(button()).not.toBeNull() })
  vi.useFakeTimers()
  button()!.click()
  runtime.dispose()
  vi.runAllTimers()
  expect(runtime.reload).not.toHaveBeenCalled()
  expect(button()).toBeNull()
})
