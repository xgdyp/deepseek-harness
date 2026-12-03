---
description: "通过企业构建内置的本地化标题栏按钮，重新加载 Windows Desktop 界面。"
kind: "package-bundle"
---

# 重启按钮（@local/restart-button）

[English](README.md) | 中文

## 概述

通过“应用”和“编辑”菜单旁的**重启**按钮，重新加载 Windows Desktop 界面。企业构建预装并默认启用本包，员工无需手动安装。普通 Web 和 macOS 界面不显示按钮。重新加载会刷新渲染层并重新连接 Host，不会重启 Electron 或 Host。

## 目录

- [使用按钮](#use-the-button)
- [实现与兼容性](#implementation-and-compatibility)
- [模型体验](#model-experience)
- [已知限制](#known-limitations)
- [开发备注](#dev-note)

<a id="use-the-button"></a>

## 使用按钮

在 Windows Desktop 中，点击标题栏菜单行右端的**重启**。文案跟随界面语言显示为 **Restart** 或**重启**。按钮先显示**正在重启…**，再通过 `window.location.reload()` 重新加载文档、拉取启动图和客户端 bundle，并重新连接 Host。Host 上正在执行的任务继续运行；回到原会话即可查看结果。

插件本身不调用公网服务，也不读取凭据。重新加载使用应用已配置的 Host 和资源连接。默认组合和源码测试见[企业打包说明](../README.zh.md)。带图功能详情：[English](docs/DETAIL.md) | [中文](docs/DETAIL.zh.md)。

<a id="implementation-and-compatibility"></a>

## 实现与兼容性

<details>
<summary>实现详情</summary>

[客户端模块](client.js)在 Windows Desktop preload 的 `[data-windows-menu]` open shadow root 内，向 `[role=menubar]` 追加按钮。按钮使用标题栏菜单行的样式，并观察菜单行及语言变化。卸载时移除按钮和观察器，并取消尚未触发的重新加载计时器。[Bundle patch](cordis.patch.yml) 加载插件；Host 入口不执行应用操作。

本包声明 `engines.dsh: ^0.2.3-alpha.3`；企业准备要求暂存 Web 版本满足该范围。标题栏结构缺失或变化时不显示按钮。Windows 视觉验收需要真实 Windows Desktop 页面，不能仅凭预览图认定完成。

</details>

<a id="model-experience"></a>

## 模型体验

本包不添加工具、提示词或模型可见上下文。

<a id="known-limitations"></a>

## 已知限制

按钮仅出现在 Windows Desktop 标题栏菜单行中，通过源码 overlay 加载时也受此限制。普通 Web 和 macOS 没有匹配的菜单行。按钮不会重启任一进程，也不能恢复已停止的 Host；需要重启进程时，请退出后重新打开应用。

<a id="dev-note"></a>

## 开发备注

无。
