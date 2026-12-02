# WANHUA 企业品牌插件

[English](README.md) | 中文

独立 UI bundle，使用提供的 `dsh-supos-studio` 插件中的 WANHUA 图标和字标，替换左上角品牌及新会话首页品牌标题。浅色与深色主题分别使用本地图片，不加载外部资源。不包含原插件的 Git 登录、supOS 平台、项目创建、发布或更新功能；不改变输入框、提问正文、模型提示词或凭据。

## 宿主要求

需要本次源码中新增的 `conversation.hero.brand.identity` 插槽。旧版未修改宿主仍可替换侧栏和首页图标，但不会替换首页标题；不能仅凭相同版本号判断插槽已存在。原有显式 `headline` 在嵌入会话中保持原样。

## 构建与安装

在仓库根目录执行 `node enterprise-plugins/wanhua-brand/build.mjs` 生成客户端文件。该包无安装脚本和第三方运行依赖。通过目标客户端的插件管理页面安装本地包或打包后的 tgz，然后启用。不要安装参考插件作为依赖。

Desktop 企业打包已接入此目录：设置 `DSH_DESKTOP_ENTERPRISE_PATCH=1` 时，准备阶段复制包的运行文件，声明为暂存 Web bundle 的依赖，并默认启用，无需员工安装或访问公网源。普通构建不携带此插件。生成客户端产物后再打包；打包机不需要 Downloads 中的参考包。

插件的 patch 禁用当前 profile 中的 `ui-brand-official` 并插入企业品牌插件，因此官方首页鲸鱼装饰也会停用。卸载或关闭整个企业 bundle 后，若没有其他用户覆盖，原品牌会恢复。不要同时启用其他品牌替换插件。

## Web 源码调试

先重建宿主以包含新增插槽。可用独立 overlay 插入本地插件目录的绝对入口；示例文件 `web.overlay.yml` 从此目录内的 Host 入口定位插件。CLI 的 `--patch` 必须放在 `--port` 等 Web 参数之前。开发服务器需运行本次源码；已安装的旧 Desktop 不会因为源码修改自动更新。

## 测试与验收

`node --test enterprise-plugins/wanhua-brand/brand.test.mjs` 验证插槽注册、输出内容、主题图片及样式清理。仍需在完整页面中检查浅深色、侧栏展开/折叠、窄屏及首页提问输入框焦点；单独渲染不是完整宿主验收。

## 品牌资源

四张 PNG 从用户提供的本地参考包中提取，保留原始字节。企业分发前请确认 WANHUA 品牌素材的使用授权。插件元信息可从 `locale/` 修改；品牌文件在 `assets/`。样式和所有可见品牌均为本地资源。
