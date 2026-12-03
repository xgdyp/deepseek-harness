# Enterprise built-in plugins

English | [中文](README.zh.md)

Desktop copies plugin runtime files from this directory into the staged installer when `DSH_DESKTOP_ENTERPRISE_PATCH=1`; ordinary builds omit these packages. The [enterprise preparation script](../apps/desktop/scripts/prepare-enterprise-patch.ts) composes their entries with the [enterprise overlay](../apps/desktop/packaging/enterprise.patch.yml). Employees do not need to install them manually.

| Directory | Package and version | Enterprise loading |
| --- | --- | --- |
| `wanhua-brand` | `@enterprise/wanhua-brand` 1.0.0 | Brand Host and Client |
| `wanhua-model-page` | `@local/wanhua-model-page` 2.2.1 | Full Models page and its bundle patch |
| `restart-button` | `@local/restart-button` 1.0.0 | Enabled by default; reload button in the Windows Desktop caption row |
| `wanhua-skill-center` | `@wanhua/skill-center` 1.0.0 | Enabled by default; local skill management in the sidebar |

The model page comes from `万华模型配置-2.2.1-DSH-0.2.3-alpha.3-分发包.zip` in the “适配插件至指定新版” session. Its directory retains runtime artifacts, documentation and MIT licenses, without development sources, build tools or verification scripts. This enterprise composition variant loads only the page itself; it does not include the legacy model provider. Enterprise packaging disables the official Models page and DeepSeek channels and loads the full WANHUA page by default.

The WANHUA page's three `wh-*` company presets and custom channels use the shared `llm-pi-ai` namespace. Keep that adapter, its dependencies, model dispatch and credential services. Packaging embeds no API key, creates no model settings and selects no default session model. Historical `wanhua-*` routes in the `wanhua-models` namespace are unavailable and are not automatically migrated; reconfigure models on the WANHUA page and switch affected sessions and defaults. Existing settings and credentials are not deleted. Sessions or defaults that select disabled official channels also require a manual switch.

When replacing the model page, copy the manifest-listed runtime files and licenses from the complete adapted distribution. Keep development sources and tools out of `files`, and keep the enterprise page patch limited to the page entry: do not restore the legacy provider's `/host` entry or bundle. Preparation requires the model package's `engines.dsh` to match the staged Web package version exactly; host upgrades require renewed adaptation. Real gateway connectivity and Windows installation and upgrades still require acceptance in the target environment.

The [Restart button](restart-button/README.md) keeps `engines.dsh: ^0.2.3-alpha.3`; preparation requires the staged Web version to satisfy that range. It reloads only the renderer and reconnects to the Host, without restarting Electron or the Host. It calls no public service and reads no credentials. Ordinary Web and macOS show no button. Windows placement and interaction still require acceptance on a real Windows Desktop page.

The [Personal skills panel](wanhua-skill-center/README.md) comes from `万华技能中心-1.0.0.zip` and retains its BSD-3-Clause license and upstream notice. Its `engines.dsh: ^0.2.3-alpha.3` range must include the staged Web version. The repository retains source, build and test files; its manifest stages only runtime artifacts, locales, the bundle patch, icon, README and licenses. It manages local skills without embedding a remote catalog or installing any skill by default. Rebuild with `node enterprise-plugins/wanhua-skill-center/build.mjs` and verify with `node --test enterprise-plugins/wanhua-skill-center/test.mjs` after source edits.

## Source Web testing

Direct Web launches skip Desktop runtime preparation. The enterprise defaults patch disables official entries but does not insert the WANHUA page, brand, Restart plugin, or Personal skills panel. From the repository root, load all four local overlays to test their composition:

```bash
export DSH_HOME="$PWD/.enterprise-web-test-home"

pnpm dsh \
  --profile web \
  --patch "$PWD/apps/desktop/packaging/enterprise.patch.yml" \
  --patch "$PWD/enterprise-plugins/wanhua-brand/web.overlay.yml" \
  --patch "$PWD/enterprise-plugins/wanhua-model-page/web.overlay.yml" \
  --patch "$PWD/enterprise-plugins/restart-button/web.overlay.yml" \
  --patch "$PWD/enterprise-plugins/wanhua-skill-center/web.overlay.yml" \
  --port 3081 \
  --no-open
```

Open `http://localhost:3081` and check **Settings → Wanhua model configuration** and the **Personal skills panel** sidebar entry. The local overlays use relative entry paths so the source test does not need installed enterprise packages. To inspect configuration without starting a server, replace `--port 3081 --no-open` with `--dump-config` and check for `wanhua-model-page`, `enterprise-wanhua-brand`, `restart-button`, and `wanhua-skill-center`. Ordinary Web loads the Restart plugin without displaying its button because it has no Windows Desktop caption row. This UI test does not run the Desktop packaging transformations or qualify an EXE.
