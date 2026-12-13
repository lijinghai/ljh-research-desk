# Research Desk · 学术文献工作台

**把收藏夹里的论文，读成自己的理解。**

[English](README.md) · [下载插件](https://github.com/lijinghai/ljh-research-desk/releases/latest) · [20 张实机功能截图](docs/SCREENSHOTS.md) · [使用指南](docs/GUIDE.md)

![Obsidian 中实际运行的文献阅读主页](docs/images/screenshots/01-overview.png)

> 全部截图由我们在独立演示 Vault 中实际操作 Obsidian 截取，没有使用用户提供的图片。演示论文、笔记和进度都是虚构数据，不是研究结果，也不包含私人文献。

## 不只是好看的主页

每天打开文献库，最难的可能不是找到 PDF，而是回答：

**今天看哪篇？带着什么问题读？上次停在哪里？这次留下什么证据？**

Research Desk 把论文库、阅读记录和时间线放在同一个本地工作台。它面向**所有学科的学术文献**，不再把研究主题写死为 VLN；分类来自你的文件夹或元数据。无需 Xove、Dataview、账号、API Key 或云端模型。

## 核心功能

- **文献库**：索引本地 PDF，关联 Markdown 阅读任务、笔记、本地配图和可选图解。
- **三种视图**：图文卡片、紧凑列表、阅读阶段看板。
- **搜索与筛选**：搜索标题、方法概述、问题和证据；按主题、阶段、笔记或配图筛选。不是 PDF 正文全文搜索。
- **本人阅读记录**：阶段、百分比、页码、停留位置、问题、关键证据、收获、下一步。
- **继续阅读**：按你手动登记的页码打开 Obsidian 原生 PDF 阅读器，不自动监控翻页。
- **阅读安排**：保留原 Markdown 时间线，也可生成独立计划、导出 Markdown、恢复原计划。
- **任意研究主线**：默认按年份和标题推荐，归档不进入默认队列。可在设置里置顶一篇待读 PDF，标为已读完后自动换下一篇；已读仍可在馆藏查询。
- **暖橙色界面**：浅色、深色和窄分屏；可选启动主页，复用已有标签，不删除其他插件。

**打开过不等于读过；AI 预备稿不等于本人精读；进度 100% 不会自动标为已读。** 旧任务中证据不足的“已完成”单独待复核。

### 从“正在读”，到“留下了什么”

![完整阅读记录表单](docs/images/screenshots/09-reading-record.png)

### 从“有空再看”，到可执行的时间线

![原 Markdown 时间线](docs/images/screenshots/02-timeline.png)

工作日每天 60–90 分钟，周末复盘。生成器按每篇固定 180 分钟安排第一轮阅读，跳过已读、暂缓和待复核论文；论文多时会延长周期，不强行塞进四周。**不是论文难度预测，也不会按日期自动增加阅读进度。**

### 用适合当前任务的方式浏览

![跨学科图文论文库](docs/images/screenshots/03-library.png)

[列表](docs/images/screenshots/06-compact-list.png) · [看板](docs/images/screenshots/07-stage-board.png) · [深色模式](docs/images/screenshots/15-dark-mode.png) · [路径与启动设置](docs/images/screenshots/13-library-settings.png)

## 安装

这是 **v0.3.0 早期桌面版**，尚未进入 Obsidian 社区插件商店。

1. 从 [Releases](https://github.com/lijinghai/ljh-research-desk/releases/latest) 下载三个文件：`main.js`、`manifest.json`、`styles.css`，或解压安装包。
2. 放进 Vault 的 `.obsidian/plugins/ljh-vln-research-desk/` 文件夹，三个文件应直接位于该层。
3. 重载 Obsidian，在第三方插件中启用 **Research Desk**。
4. 点击侧边栏文献图标或命令 **Research Desk: 打开文献阅读工作台**，进入“设置”，保存你的 PDF 根目录。任务、笔记、时间线都可留空。

内部 ID 保留 `ljh-vln-research-desk` 是为了兼容旧安装的阅读记录，不代表仅支持 VLN。不要改 ID 重装成第二份。

当前 UI 为中文，支持英文元数据。声明最低 Obsidian 1.8.0，实际原生验收平台为 Windows / Obsidian 1.14.5；未声称所有系统和旧版本都已通过测试。

## 接入现有库

例如将 `Papers` 作为 PDF 根目录，下面按 `心理学`、`生命科学`、`历史学` 等分类；也可在阅读任务中用 `topic` 指定主题。

任务笔记只需包含一个指向 PDF 的 wikilink；可用 `title`、`year`、`summary`、`question` 等字段补充信息。[可复制示例](examples/) 和 [详细行为规格](docs/GUIDE.md) 已提供。

## 本地优先与边界

新记录只写插件自己的 `data.json`，不覆盖原 PDF、任务、笔记或时间线；导出需要你主动操作。插件运行时代码不发起外网请求，不内置遥测。Obsidian Sync 和其他插件的行为不在本插件控制范围内。

目前不含下载论文、OCR、Zotero 同步、DOI 补全、参考文献排版、AI 摘要或自动难度评估。PDF 移动/改名后，独立阅读记录尚不能自动迁移。卸载时删除插件文件夹也会删除其中的独立记录，请自行私密备份。[隐私说明](docs/PRIVACY.md)

## 已验证与下一步

**2026-10-31**：39 项核心/插件测试、15 项共享界面交互、12 项样式检查通过。独立 Obsidian 演示库中验证了保存并重载恢复阅读记录、9 篇工作日计划及恢复原表、自动识别路径、复用单一主页标签、原生 PDF 第 7 页续读。窄屏截图是桌面分屏，不是移动端认证。

未验证完整退出重启、macOS/Linux、移动端及所有最低版本兼容；无完整读屏器/WCAG 认证。[测试说明](docs/TESTING.md)

开发：`npm ci` → `npm run typecheck` → `npm test` → `npm run test:ui` → `npm run test:style` → `npm run package`。

欢迎提出可复现问题与贡献。英文界面、文件改名迁移和参考文献管理器集成为后续方向，尚未实现。

## 致谢与许可

参考 [Apex Dashboard](https://github.com/PandoraReads/apex-dashboard)、[Hearth](https://github.com/ondreu/Hearth)、[Obsidian Dashboard Gallery](https://github.com/InlitX/Obsidian-Dashboard-Gallery) 的展示组织：先讲使用价值，再展示真实截图，再给最短安装路径。不把点赞数量当作效果证据，也没有复制其代码、截图或品牌。

独立 TypeScript / Obsidian ItemView 实现，界面借鉴现代 Vue 后台的视觉层次，**并未引入 Vue**。作者 [Lijinghai](https://github.com/lijinghai)，[MIT](LICENSE) 开源。如果它对你有用，欢迎点 Star、反馈或贡献。
