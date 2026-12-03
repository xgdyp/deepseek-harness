---
kind: upgrade-guide
description: "企业配置停用反馈界面、记录服务及 /feedback 命令。"
---

# 企业反馈功能停用

[English](guide.md) | 中文

## 变更

企业默认配置停用 `ui-message-feedback`、`command-feedback` 和 `message-feedback`。会话右上角反馈、消息点赞/踩、反馈弹窗及 `/feedback` 不可用。已有反馈记录保留。Markdown 复制和会话日志下载仍可用。未加载企业 patch 的普通 profile 不受影响。

## 迁移

1. 源码 Web 测试时，使用现有 `apps/desktop/packaging/enterprise.patch.yml` overlay 重启，并刷新浏览器。Desktop 安装版需安装包含此 patch 的企业构建。
2. 确认会话菜单保留复制和下载操作但不再显示反馈，消息点赞/踩消失，命令列表不再提供 `/feedback`。无需迁移反馈数据。
