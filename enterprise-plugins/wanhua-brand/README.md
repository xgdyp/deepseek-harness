# WANHUA enterprise branding plugin

English | [中文](README.zh.md)

A standalone UI bundle that uses the WANHUA icon and wordmark from the supplied `dsh-supos-studio` plugin to replace the upper-left branding and the brand title on the new-session home page. Light and dark themes use separate local images and load no external resources. It does not include the original plugin's Git login, supOS platform, project creation, publishing, or update features; it does not change the input box, question body, model prompts, or credentials.

## Host requirements

Requires the `conversation.hero.brand.identity` slot added in this source checkout. An older, unmodified host can still replace the sidebar and home page icons, but cannot replace the home page title; a matching version number alone does not establish that the slot exists. Existing explicit `headline` values remain unchanged in embedded conversations.

## Build and install

Run `node enterprise-plugins/wanhua-brand/build.mjs` from the repository root to generate client files. This package has no install scripts or third-party runtime dependencies. Install the local package or packaged tgz through the target client's plugin management page, then enable it. Do not install the reference plugin as a dependency.

Desktop enterprise packaging integrates this directory: when `DSH_DESKTOP_ENTERPRISE_PATCH=1` is set, the preparation stage copies the package's runtime files, declares it as a dependency of the staged Web bundle, and enables it by default, so employees need neither installation nor access to public registries. Regular builds do not include this plugin. Generate client artifacts before packaging; the packaging machine does not need the reference package from Downloads.

The plugin's patch disables `ui-brand-official` in the current profile and inserts the enterprise branding plugin, which also disables the official home page's whale decoration. Uninstalling or disabling the entire enterprise bundle restores the original branding if no other user overrides apply. Do not enable other branding replacement plugins at the same time.

## Debug Web from source

Rebuild the host first to include the new slot. A separate overlay can insert the absolute entry point of the local plugin directory; the example file `web.overlay.yml` locates the plugin through the Host entry point in this directory. The CLI `--patch` option must precede Web arguments such as `--port`. The development server must run this source checkout; changes to source do not automatically update an installed older Desktop version.

## Testing and acceptance

`node --test enterprise-plugins/wanhua-brand/brand.test.mjs` verifies slot registration, output content, theme images, and style cleanup. A complete page still needs checks for light and dark themes, expanded and collapsed sidebar states, narrow screens, and focus in the home page question input; standalone rendering is not complete host acceptance testing.

## Brand assets

Four PNG images are extracted from the user-supplied local reference package with their original bytes preserved. Confirm authorization to use WANHUA brand assets before enterprise distribution. Plugin metadata can be changed in `locale/`; brand files are in `assets/`. Styles and all visible branding use local resources.
