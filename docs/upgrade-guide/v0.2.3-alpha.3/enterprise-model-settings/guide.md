---
kind: upgrade-guide
description: "Enterprise Desktop builds replace official Models settings and DeepSeek channels with the WANHUA model settings page."
---

# Enterprise Desktop model settings

English | [中文](guide.zh.md)

## Change

Desktop packages built with `DSH_DESKTOP_ENTERPRISE_PATCH=1` replace the official Models settings page with WANHUA model settings. The official DeepSeek API-key and account channels are disabled. The legacy WANHUA provider is not included: historical `wanhua-*` routes in the `wanhua-models` namespace are unavailable and are not automatically migrated. The three `wh-*` presets and custom channels use `llm-pi-ai`. Ordinary builds are unaffected. Existing settings and credentials are retained.

## Migration

1. Open **Settings → 万华模型配置**, enter your company gateway credentials, and discover or add an available model. The installer embeds no API key or default model selection.
2. Select the newly configured model for sessions and defaults that previously used an official DeepSeek model or a historical `wanhua-*` route. Confirm a request succeeds against your gateway; a saved configuration alone does not establish connectivity.
3. Remove any separately enabled WANHUA page or legacy provider bundle from the enterprise profile's enabled bundles; retain existing settings and credentials. The enterprise composition variant from the original distribution loads only the full page. Keep `llm-pi-ai` enabled for the presets and custom channels, and do not restore the legacy provider entry when replacing the page patch. See the [enterprise packaging notes](../../../../enterprise-plugins/README.md).
