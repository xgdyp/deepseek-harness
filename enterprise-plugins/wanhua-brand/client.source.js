/** Local WANHUA artwork; only declared brand slots are replaced. */
window.__ModuleLoader__.load({ id: '@enterprise/wanhua-brand', factory(require) {
  const exports = {}
  const { createElement: h } = require('react')
  const images = /* LOCAL_BRAND_IMAGES */{}
  const css = `
    .wanhua-brand-art { display:inline-flex; align-items:center; flex:none; line-height:0; }
    .wanhua-brand-art img { display:block; object-fit:contain; max-width:100%; }
    .wanhua-brand-art .wanhua-dark { display:none; }
    [data-ds-dark-theme] .wanhua-brand-art .wanhua-light { display:none; }
    [data-ds-dark-theme] .wanhua-brand-art .wanhua-dark { display:block; }
    .wanhua-brand-identity { display:inline-flex; align-items:center; gap:7px; min-width:0; }
    .wanhua-brand-badge { display:inline-flex; align-items:center; flex:none; height:14px; padding:0 4px;
      border:1px solid currentColor; border-radius:2px; font-size:9px; font-weight:500; line-height:12px; letter-spacing:.4px; }
  `
  function Art({ kind, height, square = false }) {
    const width = square ? height : height * 476 / 64
    return h('span', { className: 'wanhua-brand-art', 'aria-hidden': true },
      h('img', { className: 'wanhua-light', src: images[`${kind}-light`], width, height, alt: '' }),
      h('img', { className: 'wanhua-dark', src: images[`${kind}-dark`], width, height, alt: '' }))
  }
  function Mark({ size }) { return h(Art, { kind: 'mark', height: size, square: true }) }
  function Identity({ hero = false }) {
    return h('span', { className: 'wanhua-brand-identity', role: 'img', 'aria-label': 'WANHUA HARNESS' },
      h(Art, { kind: 'word', height: hero ? 21 : 15 }),
      h('span', { className: 'wanhua-brand-badge', 'aria-hidden': true }, 'HARNESS'))
  }
  function SidebarIdentity() { return h(Identity) }
  function HeroIdentity({ headline }) {
    return headline === undefined ? h(Identity, { hero: true }) : h('span', null, headline)
  }
  exports.inject = ['slots']
  exports.apply = function (ctx) {
    ctx.effect(() => {
      const style = document.createElement('style')
      style.textContent = css
      document.head.append(style)
      return () => style.remove()
    }, 'WANHUA local brand styles')
    for (const [name, Component] of [
      ['sidebar.brand.mark', Mark],
      ['sidebar.brand.name', SidebarIdentity],
      ['conversation.hero.brand.mark', Mark],
      ['conversation.hero.brand.identity', HeroIdentity],
    ]) {
      ctx.slots.inject(name, () => ctx.slots.register({ name, priority: -1 }, Component))
    }
  }
  return exports
} })
