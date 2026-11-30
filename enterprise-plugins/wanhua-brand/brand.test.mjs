import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { createRequire } from 'node:module'
const require = createRequire(new URL('../../apps/desktop/package.json', import.meta.url))
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

test('brand bundle replaces only four brand slots and removes its style on disposal', () => {
  let plugin
  const nodes = []
  const sandbox = {
    window: { __ModuleLoader__: { load({ id, factory }) {
      assert.equal(id, '@enterprise/wanhua-brand')
      plugin = factory(name => { assert.equal(name, 'react'); return React })
    } } },
    document: {
      createElement(tag) {
        assert.equal(tag, 'style')
        return { textContent: '', remove() { nodes.splice(nodes.indexOf(this), 1) } }
      },
      head: { append(node) { nodes.push(node) } },
    },
  }
  vm.runInNewContext(readFileSync(new URL('client.js', import.meta.url), 'utf8'), sandbox)
  const entries = new Map()
  const cleanups = []
  const ctx = {
    effect(fn) { cleanups.push(fn()) },
    slots: {
      inject(name, fn) { cleanups.push(fn()) },
      register(options, Component) {
        entries.set(options.name, Component)
        return () => entries.delete(options.name)
      },
    },
  }
  plugin.apply(ctx)
  assert.equal(entries.size, 4)
  assert.equal(nodes.length, 1)
  assert.match(nodes[0].textContent, /data-ds-dark-theme/)
  const sidebar = renderToStaticMarkup(React.createElement(entries.get('sidebar.brand.name')))
  const hero = renderToStaticMarkup(React.createElement(entries.get('conversation.hero.brand.identity')))
  assert.match(sidebar, /WANHUA HARNESS/)
  assert.match(hero, /height="21"/)
  assert.match(hero, /data:image\/png;base64/)
  assert.doesNotMatch(hero, /https?:\/\//)
  assert.equal(renderToStaticMarkup(React.createElement(entries.get('conversation.hero.brand.identity'), { headline: 'Custom title' })), '<span>Custom title</span>')
  const mark = renderToStaticMarkup(React.createElement(entries.get('sidebar.brand.mark'), { size: 24 }))
  assert.match(mark, /width="24" height="24"/)
  for (const cleanup of cleanups.reverse()) cleanup()
  assert.equal(entries.size, 0)
  assert.equal(nodes.length, 0)
})
