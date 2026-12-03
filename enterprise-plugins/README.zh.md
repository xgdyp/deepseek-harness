# 企业内置插件

[English](README.md) | 中文

Desktop 在 `DSH_DESKTOP_ENTERPRISE_PATCH=1` 时，从本目录复制插件运行文件到暂存安装包，普通构建不携带这些包。加载入口由[企业准备脚本](../apps/desktop/scripts/prepare-enterprise-patch.ts)和[企业覆盖配置](../apps/desktop/packaging/enterprise.patch.yml)组合；无需在员工机器上手动安装。

| 目录 | 包与版本 | 企业加载方式 |
| --- | --- | --- |
| `wanhua-brand` | `@enterprise/wanhua-brand` 1.0.0 | 品牌 Host 和 Client |
| `wanhua-model-page` | `@local/wanhua-model-page` 2.2.1 | 完整模型页面及其 bundle patch |
| `restart-button` | `@local/restart-button` 1.0.0 | 默认启用；Windows Desktop 标题栏菜单行的重新加载按钮 |
| `wanhua-skill-center` | `@wanhua/skill-center` 1.0.0 | 默认启用；侧栏本机技能管理 |

模型页面来自“适配插件至指定新版”会话的 `万华模型配置-2.2.1-DSH-0.2.3-alpha.3-分发包.zip`，其目录保留运行产物、说明和 MIT 许可，不包含开发源码、构建工具或验证脚本。此企业组合变体仅加载页面本身，不包含旧模型后台。企业包会停用官方模型页面及 DeepSeek 渠道，并默认加载完整万华页面。

万华页面的三个 `wh-*` 公司预设及自定义渠道使用共享 `llm-pi-ai` 命名空间，必须保留该适配器、它的依赖、模型调度和凭据服务。默认不携带 API Key、不创建模型配置、不指定会话默认模型。`wanhua-models` 命名空间中的历史 `wanhua-*` 路由不可用且不自动迁移；需在万华页面重新配置模型，并切换受影响的会话和默认配置。已有设置和凭据不会删除。仍选择已停用官方渠道的会话或默认配置也需手动切换。

替换模型页面时，应从完整适配分发包复制 manifest 中列出的运行文件和许可，确保 `files` 不包含开发源码或工具，并保持企业页面 patch 仅含页面入口：不得重新加入旧后台的 `/host` 入口或 Bundle。准备脚本要求模型包的 `engines.dsh` 与暂存 Web 包版本精确一致，升级宿主时必须重新适配。真实网关连通与 Windows 安装、升级仍需在目标环境验收。

[重启按钮](restart-button/README.zh.md)保留 `engines.dsh: ^0.2.3-alpha.3`；准备阶段要求暂存 Web 版本满足该范围。它仅重新加载渲染层并重新连接 Host，不重启 Electron 或 Host。它不调用公网服务，也不读取凭据。普通 Web 和 macOS 不显示按钮。Windows 位置与交互仍须在真实 Windows Desktop 页面验收。

[个人技能面板](wanhua-skill-center/README.zh.md)来自 `万华技能中心-1.0.0.zip`，保留 BSD-3-Clause 许可和上游声明。其 `engines.dsh: ^0.2.3-alpha.3` 范围必须包含暂存 Web 版本。仓库保留源码、构建和测试文件；manifest 仅暂存运行产物、语言资源、bundle patch、图标、README 和许可。插件管理本机技能，不内置远程目录，也不默认安装任何技能。修改源码后执行 `node enterprise-plugins/wanhua-skill-center/build.mjs` 重新构建，再执行 `node --test enterprise-plugins/wanhua-skill-center/test.mjs` 验证。

## 源码 Web 测试

直接启动 Web 不会运行 Desktop 运行时准备。企业默认 patch 会停用官方条目，但不插入万华页面、品牌、重启插件或个人技能面板。从仓库根目录运行时，需同时加载四个本地 overlay 来测试组合：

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

打开 `http://localhost:3081`，检查 **设置 → 万华模型配置**和侧栏的**个人技能面板**入口。本地 overlay 使用相对入口路径，因此源码测试无需安装企业插件包。若只检查配置而不启动服务，将 `--port 3081 --no-open` 替换为 `--dump-config`，检查是否包含 `wanhua-model-page`、`enterprise-wanhua-brand`、`restart-button` 和 `wanhua-skill-center`。普通 Web 会加载重启插件，但因没有 Windows Desktop 标题栏菜单行而不显示按钮。该 UI 测试不执行 Desktop 打包转换，也不代表 EXE 已通过验收。
