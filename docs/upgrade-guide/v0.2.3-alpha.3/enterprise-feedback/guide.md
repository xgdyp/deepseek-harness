---
kind: upgrade-guide
description: "Enterprise configurations disable feedback UI, recording services, and the /feedback command."
---

# Enterprise feedback disabled

English | [中文](guide.zh.md)

## Change

Enterprise defaults disable `ui-message-feedback`, `command-feedback`, and `message-feedback`. Session header feedback, message ratings, feedback dialogs, and `/feedback` are unavailable. Existing feedback records are retained. Markdown copy and Session-log download remain available. Ordinary profiles without the enterprise patch are unaffected.

## Migration

1. For source Web testing, restart with the existing `apps/desktop/packaging/enterprise.patch.yml` overlay and refresh the browser. For packaged Desktop, install an enterprise build containing this patch.
2. Confirm the Session menu retains copy and download actions but omits feedback, message ratings are absent, and `/feedback` is no longer offered as a command. No feedback-data migration is required.
