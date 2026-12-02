---
kind: upgrade-guide
description: "企业 Desktop 构建使用万华模型设置页面替换官方模型设置及 DeepSeek 渠道。"
---

# 企业 Desktop 模型设置

[English](guide.md) | 中文

## 变更

使用 `DSH_DESKTOP_ENTERPRISE_PATCH=1` 构建的 Desktop 安装包以万华模型设置替换官方模型设置页面。官方 DeepSeek API-key 和账号渠道被停用。不包含旧万华后台：`wanhua-models` 命名空间中的历史 `wanhua-*` 路由不可用且不自动迁移。三个 `wh-*` 预设及自定义渠道使用 `llm-pi-ai`。普通构建不受影响。已有设置和凭据保留。

## 迁移

1. 打开 **设置 → 万华模型配置**，输入公司网关凭据，发现或添加可用模型。安装包不内置 API Key 或默认模型选择。
2. 为此前使用官方 DeepSeek 模型或历史 `wanhua-*` 路由的会话和默认配置选择新配置的模型。确认网关请求成功；仅保存配置不能证明连通。
3. 从企业 profile 的已启用 bundles 中移除单独启用的万华页面或旧后台 Bundle；保留已有设置和凭据。来自原分发包的企业组合变体仅加载完整页面。保持 `llm-pi-ai` 启用以支持预设和自定义渠道，替换页面 patch 时不得恢复旧后台入口。参见[企业打包说明](../../../../enterprise-plugins/README.zh.md)。
