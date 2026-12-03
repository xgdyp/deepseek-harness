---
description: "Reload the Windows Desktop interface from a localized title-bar button included in enterprise builds."
kind: "package-bundle"
---

# Restart button (@local/restart-button)

English | [中文](README.zh.md)

## Summary

Reload the Windows Desktop interface with a **Restart** button beside the Application and Edit menus. Enterprise builds preinstall and enable this package; employees need no manual installation. Ordinary Web and macOS interfaces show no button. Reloading refreshes the renderer and reconnects to the Host; it does not restart Electron or the Host.

## Table of Contents

- [Use the button](#use-the-button)
- [Implementation and compatibility](#implementation-and-compatibility)
- [Model experience](#model-experience)
- [Known limitations](#known-limitations)
- [Dev note](#dev-note)

<a id="use-the-button"></a>

## Use the button

On Windows Desktop, click **Restart** at the right end of the caption menu row. The label follows the interface language: **Restart** or **重启**. The button shows **Restarting…** before `window.location.reload()` reloads the document, fetches the boot graph and client bundles, and reconnects to the Host. Running Host tasks continue; return to the same session to see their results.

The plugin itself calls no public service and reads no credentials. Reloading uses the application's configured Host and asset connections. See the [enterprise packaging notes](../README.md) for default composition and source testing. Illustrated feature details: [English](docs/DETAIL.md) | [中文](docs/DETAIL.zh.md).

<a id="implementation-and-compatibility"></a>

## Implementation and compatibility

<details>
<summary>Implementation details</summary>

The [client module](client.js) appends a button to the Windows Desktop preload's `[data-windows-menu]` open shadow root, inside `[role=menubar]`. It uses the caption row's styling and observes row and locale changes. Unloading removes the button and observers and cancels a pending reload timer. The [bundle patch](cordis.patch.yml) loads the plugin; the Host entry performs no application action.

The package declares `engines.dsh: ^0.2.3-alpha.3`; enterprise preparation requires the staged Web version to satisfy that range. A missing or changed caption structure leaves the button absent. Windows visual acceptance requires a real Windows Desktop page; the preview alone does not establish it.

</details>

<a id="model-experience"></a>

## Model experience

This package adds no tools, prompts, or model-visible context.

<a id="known-limitations"></a>

## Known limitations

The button appears only in the Windows Desktop caption row, including when the plugin is loaded through a source overlay. Ordinary Web and macOS have no matching row. The button does not restart either process or repair a stopped Host; exit and reopen the application when a process restart is needed.

<a id="dev-note"></a>

## Dev note

None.
