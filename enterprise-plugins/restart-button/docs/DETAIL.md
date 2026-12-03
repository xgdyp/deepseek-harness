# Restart button

English | [中文](DETAIL.zh.md)

## Why

Reload the Windows Desktop interface after changing settings or plugins, or when the interface needs a refresh. Enterprise builds preinstall and enable the button at the right end of the title-bar menu row; employees need no manual installation.

![Where the Restart button sits in the title bar](preview.svg)

## What a click does

1. The button switches to "Restarting…".
2. `window.location.reload()` reloads the document.
3. The boot graph and client bundles are loaded again, and the Host connection is re-established.

Agent tasks run on the Host, not in the renderer, so a reload does not interrupt them; reopen the same session to see the result.

## Limits

- **Renderer reload only.** Neither the Electron main process nor the DSH Host exits. Exit and reopen the application when a process restart is needed.
- **Windows Desktop only.** Ordinary Web and macOS interfaces have no matching caption row and show no button, even when the plugin is loaded.
- **Runtime injection.** The plugin does not modify `app.asar`. Unloading removes the button and observers and cancels a pending reload timer.
- **No public-service dependency.** The plugin calls no public service and reads no credentials. Reloading uses the application's configured Host and asset connections.

## Compatibility

The button attaches to `[data-windows-menu]` → open shadow root → `[role=menubar]`, injected by the Desktop preload. A missing or renamed structure leaves the button absent; check the selectors in [the client module](../client.js) when adapting the plugin. The package declares `engines.dsh: ^0.2.3-alpha.3`; enterprise preparation checks that the staged Web version satisfies this range.

The preview illustrates placement. Visual acceptance still requires a real Windows Desktop page. See the [package README](../README.md) for usage and enterprise composition links.
