# Wanhua model configuration

English | [中文](README.zh.md)

Configure company and custom model channels through a full copy of the DSH `@deepseek-ai/dsh-client-ui-settings-models` page. Version 2.2.1 targets **DSH 0.2.3-alpha.3**. This enterprise composition variant comes from the original distribution and loads only the page itself.

## 2.2.1 compatibility updates

- The host version requirement is an exact match for `0.2.3-alpha.3`; no version exemption is needed.
- React 19 support: Tooltip reads the ref from `props.ref` and forwards callback ref cleanup functions; React and ReactDOM continue to use the host instances.
- The page entry point and slot types use the new `/client` exports; the required UI components are still inlined at build time.
- Model settings reads and writes, credential storage, model discovery, and event subscription interfaces have been checked against the target version.
- The page uses the shared `llm-pi-ai` adapter for company presets and custom channels; it requires no legacy model provider.

## Entry point and differences

Enterprise packaging enables this page by default and disables the official Models page and both official DeepSeek channels; the shared `llm-pi-ai` adapter remains enabled. The bundle patch loads only this page.

- Entry point: **Settings → Wanhua model configuration**.
- Retains the original provider cards, key input, model discovery, model editing, reasoning and retry options, deletion confirmation, and other interactions.
- The page title and settings navigation use “Wanhua model configuration”. Since 2.0.2, the page has no built-in provider directory or switch between ways to add providers; adding a provider opens custom model API configuration directly. Configured providers remain editable, and no underlying configuration or keys are deleted.
- The default official DeepSeek API and account entries are hidden on this page; enterprise packaging also disables their channels.
- Enterprise packaging disables the original “Settings → Models” page. This page uses the same DSH model configuration and credentials; saving affects actual model connections.
- Does not create duplicate adapters, copy keys, or migrate or delete original configuration. Credentials are still stored through the DSH credentials service, and model discovery runs through the original adapters.
- Historical `wanhua-*` routes in the `wanhua-models` namespace are unavailable and are not automatically migrated. Reconfigure models on this page and switch affected sessions and defaults. Existing settings and credentials are retained; do not enable the old simplified bundle or restore its backend entry in this enterprise patch.
- Does not register duplicate first-run onboarding or welcome dialogs.
- Page extension slots have separate names; extra cards and footers that third parties register only for the original page do not automatically appear in this copy.

## Default providers (2.1.0)

| Name | Channel ID | Fixed address |
| --- | --- | --- |
| Wanhua office environment | `wh-default` | `https://aiapi.cloud.whchem.com/v1` |
| Wanhua classified environment | `wh-rd` | `http://aiapi.rdai.whchem.com/v1` |
| Wanhua external models | `wh-external` | `https://aiapi.whchem.com/v1` |

All three presets use OpenAI-compatible Chat Completions (`openai-completions`) through `llm-pi-ai`, which also handles custom channels. By default, they are displayed only: the page does not prefill keys, guess models, send requests automatically, or persist model configuration automatically. Users can click Edit, enter a key as needed, discover or manually add models, and save. An empty key does not create a placeholder credential; the gateway determines whether requests without a key are allowed. Model discovery sends requests only when the user clicks it.

The Wanhua page makes the addresses of these three entries read-only, fixes their protocols and display names, and uses the fixed addresses for saves and discovery requests. This lock is an interaction constraint on the Wanhua page, not a global security policy for the original model page, configuration files, or other plugins. Do not modify these channel addresses through other entry points. HTTP in the classified environment is unencrypted and should be used only on an approved, trusted network; the plugin does not automatically fall back between environments.

## Confirmation for adding non-company channels (2.2.0)

Each click on “Add model provider” first shows an information security risk notice; users must select “I have read and understand the risks above” before confirming. They then enter an access password, and the new configuration form opens only after the password is accepted. The default password is `WHAIAI`, matched exactly and case-sensitively; an incorrect entry, cancellation, or dismissal does not grant access. Neither confirmation nor the password is remembered after dismissal, so users must confirm again the next time they add a provider. Password input is held only in this page's temporary memory and is not written to logs, configuration, or browser storage. Editing existing providers is unchanged.

This is a frontend action confirmation, not company security authorization that cannot be bypassed: the known default password is included in frontend code, and the original model page, other plugins, and configuration interfaces are not subject to this requirement. It cannot serve as a data leakage control or replace enterprise permissions, network policies, or data security policies.

## Implementation and licensing

Source code for the original page and its required UI dependencies is inlined at build time; the browser does not import internal DSH Client packages at runtime. React uses the instance supplied by the host module table. Upstream MIT licensing and copyright notices are retained; the icon is original artwork for this plugin.

This plugin targets the current DSH version. Recheck components and Remote interfaces after upgrading the host. There are no additional promotional images; the plugin detail page uses this document.
