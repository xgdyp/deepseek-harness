window.__ModuleLoader__.load({
  id: '@local/restart-button',
  factory(require) {
    const NS = 'restart-button'
    /** The Desktop preload mounts its caption menubar under this attribute. */
    const MENUBAR_HOST_SELECTOR = '[data-windows-menu]'
    const MENUBAR_SELECTOR = '[role="menubar"]'
    /** Keep the pressed state on screen long enough to read before the document goes away. */
    const RELOAD_DELAY_MS = 140

    const en = {
      action: 'Restart',
      busy: 'Restarting…',
      hint: 'Reload the whole application interface',
    }

    const zh = {
      action: '重启',
      busy: '正在重启…',
      hint: '重新加载整个应用界面',
    }

    /**
     * The Desktop caption menubar row, or null when this document has none.
     * The preload attaches the host with an open shadow root, so the row is reachable
     * from the page; a plain Web document never gets the host at all.
     */
    function findMenubar() {
      const host = document.querySelector(MENUBAR_HOST_SELECTOR)
      if (host === null || host.shadowRoot === null) return null
      return host.shadowRoot.querySelector(MENUBAR_SELECTOR)
    }

    /** Reload the whole document: boot graph, every Client bundle and the Host session are taken up again. */
    function reloadApplication() {
      window.location.reload()
    }

    /**
     * Mount the Restart button as the last cell of the Desktop caption row and keep its
     * copy in the active locale. The Desktop style block already owns the look of that
     * row, so the button carries no styling of its own beyond the separating offset.
     * @returns the disposer removing the button and every observer it installed.
     */
    function installCaptionButton(ctx, t) {
      let bar = null
      let button = null
      let reloadTimer

      const label = () => {
        if (button === null) return
        button.textContent = t(button.disabled ? 'busy' : 'action')
        button.setAttribute('aria-label', t(button.disabled ? 'busy' : 'action'))
        button.title = t('hint')
      }

      const dropButton = () => {
        if (button !== null) button.remove()
        button = null
        bar = null
      }

      const createButton = () => {
        const element = document.createElement('button')
        element.type = 'button'
        element.dataset.dshRestartButton = ''
        element.tabIndex = 0
        element.style.marginLeft = '6px'
        // The caption row must never steal the caret from the composer.
        element.addEventListener('pointerdown', (event) => { event.preventDefault() })
        element.addEventListener('mousedown', (event) => { event.preventDefault() })
        element.addEventListener('click', () => { restart() })
        return element
      }

      const restart = () => {
        if (button === null || button.disabled) return
        button.disabled = true
        label()
        reloadTimer = window.setTimeout(() => {
          reloadTimer = undefined
          reloadApplication()
        }, RELOAD_DELAY_MS)
      }

      const mount = () => {
        const next = findMenubar()
        if (next === null) {
          dropButton()
          return
        }
        if (next === bar) return
        dropButton()
        bar = next
        button = createButton()
        label()
        bar.append(button)
      }

      // The preload mounts its menubar only after the shell overlay exists, which is
      // after this module activates; childList observation covers that wait and a
      // later teardown of the caption row.
      const observer = new MutationObserver(mount)
      observer.observe(document.documentElement, { childList: true, subtree: true })

      const locale = ctx.locale
      const offLocale = typeof locale.subscribe === 'function'
        ? locale.subscribe(label)
        : (typeof ctx.on === 'function' ? ctx.on('locale/change', label) : undefined)

      mount()

      return () => {
        if (reloadTimer !== undefined) window.clearTimeout(reloadTimer)
        observer.disconnect()
        if (typeof offLocale === 'function') offLocale()
        dropButton()
      }
    }

    return {
      inject: ['locale'],
      apply(ctx) {
        const t = ctx.locale.bind(NS)
        ctx.effect(() => ctx.locale.register(NS, 'en', en), 'restart-button: en dictionary')
        ctx.effect(() => ctx.locale.register(NS, 'zh', zh), 'restart-button: zh dictionary')
        ctx.effect(() => installCaptionButton(ctx, t), 'restart-button: caption button')
      },
    }
  },
})
