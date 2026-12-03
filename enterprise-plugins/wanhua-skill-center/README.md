# Personal skills panel

English | [中文](README.zh.md)

Local skill management for Wanhua Desktop, package `@wanhua/skill-center`, version `1.0.0`.
Supports DSH `^0.2.3-alpha.3`; the current Wanhua Desktop runtime version is `0.2.3-alpha.3`.

## Installation

1. Extract `万华技能中心-1.0.0.zip`.
2. Open **Plugins → Add plugin** in Wanhua Desktop and select a local directory.
3. Select the extracted `wanhua-skill-center` directory containing package.json.
4. Once enabled, **Personal skills panel** appears in the sidebar. Refresh the existing page if needed.

The archive includes built artifacts; installation needs no dependency download or build script.
The original skill center uses a different identifier and can coexist; disable it manually if you want one entry.
The distribution does not change existing plugin configuration, migrate old view preferences or modify skill files.

This repository's enterprise Desktop includes and enables the plugin when `DSH_DESKTOP_ENTERPRISE_PATCH=1`; employees need no manual installation. Source, build and test files remain in the repository; Desktop staging copies only the runtime files and licenses listed in the manifest's `files`.

## Features

- Browse built-in, project, user, custom-directory and runtime skills.
- Search names and descriptions; filter by source, status, tags and workspace.
- Create, edit, copy as a template and enable or disable local skills; deletion moves them to `.trash`.
- Import from local directories or ZIP files without overwriting existing skills with the same name.
- Use native sidebar and main panels with English, Chinese and host themes.
- Use the independent `/api/wanhua-skill-center/` API prefix without external installation heartbeats.

## Skill locations and limitations

The user root follows plugin configuration `dshHome`, then `DSH_HOME`, defaulting to `~/.dsh`.
WanWork enterprise Desktop defaults `DSH_HOME` to `~/.wanwork`, so its user skills are in `~/.wanwork/skills` unless overridden.
The shared agent root follows `agentsHome`, then `DSH_AGENTS_HOME`, defaulting to `~/.agents`.
Project skills use project `.dsh/skills` and `.agents/skills` with host source precedence.
Configure `customSkillDirs` in the plugin; it also reads mounted filesystem skill provider configuration.

Bundled skill toggles affect this panel's view only; they do not remove skills from the model's actual loading directories.
Runtime skills without local files cannot be edited or deleted here. Linked skills cannot be edited or deleted.
Directory import reads one level; ZIP import copies skill instruction files without scripts, images or other resources.
Import limits: 4 MB ZIP, 512 entries, 64 KB per skill and 4 MB total decompressed text.
Skill directories supplied only by a session preset may not all appear in this panel.

## Source and build

Requires Node.js with ES modules and node:test support; Node.js 22 or later is recommended. No npm build dependencies.

```sh
node build.mjs
node --test test.mjs
```

`src/host.js` implements host routes and file operations; `src/client.cjs` contains the browser module factory,
and `src/panel.css` contains panel styles. The build generates `lib/index.js` and `lib/client.js`.
The client uses host-provided React and the module loader, without bundling another React copy.

## Source and license

Adapted from the locally installed `@linxin666/dsh-client-ui-skill-explorer` 0.4.22, retaining its feature implementation.
The Wanhua version defines its own package manifest, build entry, display metadata and namespace, removes external telemetry,
and corrects user-root hints and path resolution. Original copyright and BSD-3-Clause terms are in LICENSE and NOTICE.
