# 重启按钮

[English](DETAIL.md) | 中文

## 为什么需要它

修改配置或插件后，或界面需要刷新时，可以重新加载 Windows Desktop 界面。企业构建预装并默认启用标题栏菜单行右端的按钮，员工无需手动安装。

![重启按钮在标题栏中的位置](preview.svg)

## 点击后发生什么

1. 按钮进入「正在重启…」状态。
2. `window.location.reload()` 重新加载文档。
3. 重新加载启动图和客户端 bundle，并重新建立 Host 连接。

Host 上跑着的 Agent 任务不在渲染层，重载不会中断它们；重载回来后在原会话继续看结果即可。

## 边界

- **仅重新加载渲染层。** Electron 主进程和 DSH Host 都不会退出。需要重启进程时，请退出后重新打开应用。
- **仅限 Windows Desktop。** 普通 Web 和 macOS 界面没有匹配的标题栏菜单行，即使加载插件也不显示按钮。
- **运行时注入。** 插件不修改 `app.asar`。卸载时移除按钮和观察器，并取消尚未触发的重新加载计时器。
- **不依赖公网服务。** 插件不调用公网服务，也不读取凭据。重新加载使用应用已配置的 Host 和资源连接。

## 兼容性

按钮挂在 Desktop preload 注入的 `[data-windows-menu]` → open shadow root → `[role=menubar]` 上。结构缺失或改名时不显示按钮；适配插件时请检查[客户端模块](../client.js)中的选择器。本包声明 `engines.dsh: ^0.2.3-alpha.3`；企业准备检查暂存 Web 版本是否满足该范围。

预览图用于说明位置。视觉验收仍需要真实 Windows Desktop 页面。使用说明和企业组合链接见[包 README](../README.zh.md)。
