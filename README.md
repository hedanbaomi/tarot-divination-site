[简体中文](./README.md) | [English](./README.en.md)

# Quareia 占卜站点

这是一个非官方的纯前端占卜网站。主牌桌支持**塔罗牌**、**Mystagogus（M 牌）** 与 **LXXXI 魔法牌（奎瑞亚）**，另有独立的[雷诺曼牌桌](lenormand.html)。两张牌桌都支持**简体中文 / English** 切换。左右滑动牌堆、轻点任意一张牌抽出，翻牌解读；塔罗支持正位/逆位模式、大小阿卡那筛选与第六章牌阵，M 牌与 LXXXI 魔法牌固定全正位（说明书未提供逆位含义）。为手机端优化，单手轻点即可完成占卜。

本项目与 Quareia、Josephine McCarthy、相关艺术家和出版方不存在隶属、赞助或背书关系。

## 为什么会有这个项目

昨天想用占星猫占卜，发现全正位模式要付费，大阿卡那和小阿卡那分开抽牌的功能也没找到。考虑到我不想付钱,所以就做了一个

## 在线使用

访问地址：

https://hedanbaomi.github.io/tarot-divination-site/

核心占卜体验为静态前端。公告、可关闭的匿名使用统计和 Cloudflare Web Analytics 需要网络；AI 对话需要连接你配置的模型服务。

## 雷诺曼

网页版和 Android 版都从「牌组」选择「雷诺曼」。新版在「高级设置」里，旧版在「抽牌设置」里。牌桌沿用主站的语言和八套主题，单独记住最近一次选择的牌阵。经典小雷诺曼共 36 张，只读正位。牌面取自法国国家图书馆收藏的 Geûens-Seaux 版，见[逐张来源与版本说明](assets/cards/lenormand/SOURCE.md)。

- 每日一牌、双牌组合、三张线阵、五张线阵、九宫格，以及 8×4＋4 和 9×4 两种大牌阵。可手选或一键抽齐。大牌阵可放大、找牌、查看落宫和邻牌。
- 点开已翻开的牌或进入图鉴，可以查中英文牌意、感情与人际、工作与资源及宫位。每对不同的牌有一个连读示例，共 630 组。交换顺序可以比较同一对牌作主题和修饰时的侧重点。
- 全部翻开后，问题和牌序保存在本机的雷诺曼历史中。它与主牌桌的抽牌统计、笔记、历史备份分开。清除站点或应用数据会清除本地记录。
- 结果和历史都可进入 AI 解牌。AI 对话会保留所附记录的副本，删除原记录不会删除该副本。发送消息时，所选模型服务会收到问题和牌阵上下文。可关闭的匿名统计仅为完成事件增加牌组和张数，不含问题、牌名或牌序。

## 占星

点主站顶部的「占星」进入[星象仪](astrology.html)。Android 版入口在应用菜单里。星象仪有独立的夜空和纸色主题，与主站共用语言和全量备份。

- 首次进入显示实时天象盘。优先用已保存的默认地点，未保存时在线按 IP 估算城市。点击地点可临时切换、保存或清除默认地点。
- 盘型和宫制在首屏及「跳转」里都能直接修改。选择「随盘辅助」后，点星体、宫位或相位可看当前盘面的解读和方法出处。古典方式合读《占星学》上下册。资料不全可以选「时间未知」。
- 在「研习室」切换 Quareia 学徒 M1 L8 的新旧两版练习，或打开五个分类的参考书目。选「古典医学占星」可分别使用医学卜卦、疾运盘和医学本命工作页。这里只做象征观察，不能用来诊断、治疗或安排就医。
- 星盘、备注、观察与五芒星图保存在本机。主站「全量备份与恢复」会默认选中已保存的星盘和默认参考地，也可取消。备份是明文文件，请妥善保管。详见[操作与计算说明](docs/astrology.md)。

## Web PWA 与 iOS 主屏幕

在 iPhone 或 iPad 上用 Safari 打开本站，从「分享」菜单选择「添加到主屏幕」。如果看到「作为网页 App 打开」，将它开启后点「添加」。首次从主屏幕打开时请保持联网，让浏览器保存离线资源。

资源就绪后，现代版和经典版都可以离线抽牌、翻牌，查看三套牌的完整牌意与牌阵，也可以使用本机历史、抽牌统计和卡牌笔记。塔罗、Mystagogus 与雷诺曼牌面按浏览记录共同缓存，最多保留 96 张，清理网站数据会移除缓存。LXXXI 牌面图片和 AI 模型回复需要联网；离线时仍可打开 AI 工作台查看本机对话。

## 界面改版（2026-11）

页面结构、牌桌、主题与自由画板都做了一次重做：抽牌与牌阵合并成一块「牌桌」，牌堆改为环抱牌阵的扇形、可拖动翻看并在两端硬停；设置收进顶栏弹出的面板，下拉框换成多档开关；主题扩到八套，轻点角落的月亮即可切换；「牌阵设置」里可以设计或导入牌阵，也可以打开自由画板：点一张牌落到牌桌上，可拖动摆位、点一下翻面，配撤销/重做，牌桌下方留出大片空白。

想使用原来的横向牌堆，可以在「高级设置 → 页面版本」选择「切回旧版」。旧版的「抽牌设置」里可以切回新版。两版共用本地占卜历史。详见[界面改版说明](docs/ui-refresh.md)。

## Android 应用

本项目提供免费的 Android 离线版（`android-demo/`），将网站封装为适合手机使用的离线体验：

- 主牌桌的三套牌组和独立的雷诺曼牌桌都支持中英文切换与本地历史
- 主要功能完全离线，不需要登录；匿名使用统计（可在「关于 / 版权」页随时关闭）、公告/更新检查与外部链接需要网络
- 系统要求：Android 7.0（API 24）及以上，正式签名 APK 从 GitHub Releases 下载：

**[下载 Android 正式版 APK](https://github.com/hedanbaomi/tarot-divination-site/releases)**

构建与发布说明见 [`android-demo/README.md`](android-demo/README.md)。开源仓库包含应用完整源代码（不含 LXXXI 牌面加密实现与密钥材料，详见 `.gitignore` 与 android-demo 的「开源边界」一节）；完整牌面功能仅随正式 APK 提供。

## iPhone / iPad（IPA 自签安装）

如果 Release 中提供 `.ipa` 文件，可以通过自己的 Apple 账户自签安装到 iPhone / iPad，无需越狱。

面向第一次接触 iOS 自签的用户，我们准备了从零开始的详细教程，包含 **SideStore、AltStore Classic、Sideloadly** 三种方法，以及开发者信任、Developer Mode、免费账户 7 天续签、自动刷新、覆盖更新与常见报错排查：

**[iPhone / iPad IPA 自签安装超详细教程](docs/ios-sideloading.md)**

> **默认推荐 SideStore**：首次配置完成后，它可以在设备端定期后台刷新自签 App，尽量避免每 7 天手动连接电脑重签。免费 Apple 账户的个人开发签名通常仍只有 7 天有效期；所谓“自动续签”是自动刷新这 7 天有效期，并不是永久签名。

## 功能

- **三牌组**：塔罗 78 张 / Mystagogus（M 牌）78 张 / LXXXI 魔法牌 81 张，可在设置中切换
- **双语界面**：主界面一键切换 `zh-CN` / `en`；选择会保存在当前浏览器，界面、牌名、关键词、牌义、牌阵说明、历史记录与无障碍文案同步切换
- 三套牌组可互相使用兼容牌阵；四季牌阵因牌位限定花色与大阿卡那，仅在塔罗牌组中提供
- 网页会在当前浏览器记住最后打开的牌阵与牌组，刷新、关闭后重新打开，或切换新旧版页面均可恢复；自定义牌阵会保留最后使用的那一个，清除网站数据后恢复默认。
- 塔罗：大阿卡那、小阿卡那、混合、先大后小 / 先小后大筛选
- 塔罗支持全正位或正逆位混合模式；M 牌与 LXXXI 魔法牌固定全正位（「正逆位混合」选项在非塔罗牌组下自动禁用）
- 新版牌堆围绕牌阵呈扇形，旧版为横向牌堆；均可浏览并轻点任意一张牌抽出，也可长按洗牌。
- 抽到的牌自动排列成牌阵，无需拖拽
- 塔罗可预先选择 16 种牌阵：第六章收录的 14 种布局，以及额外的横向三张牌阵和四季牌阵
- 四季牌阵按权杖、圣杯、宝剑、星币、大阿卡那依次提供五个独立牌池，确保每个牌位只能抽到符合限制的牌
- 概览布局支持教材中的分牌叠放／叠牌法：先铺 13 张大阿卡那作为原因与力量，再叠放 13 张小阿卡那作为具体表现
- M 牌自带 Mystagogus 布局（18 张）
- LXXXI 魔法牌自带说明书第十章 4 种牌阵：基础／神秘学地图（16 张）、生命之树（神秘学方法 / 简易方法）、四方位
- 每张牌自动进入对应牌位，牌位编号、名称与含义会同步显示
- 固定牌位不会因移除其他牌而错位；重新抽牌会补回空缺位置
- 轻点任意一张牌单独翻开，或一键「开牌解读」全部翻开
- 逆位牌面自动旋转，翻牌带 3D 动画
- 每张牌可随手移除并放回牌堆
- 移动端优先：大号点击区域、单手可用、适配刘海屏安全区
- 开牌后展示关键词与解读（M 牌按琢璞简体中文版压缩牌意，LXXXI 牌意译自繁体中文版说明书）
- 点击「开牌解读」后，可直接轻点牌阵中的任意牌，在牌面与牌意之间翻转，无需滚动到下方结果区

## v1.6.0 的解牌与记录功能

- **雷诺曼与占星**。在雷诺曼牌桌上可查看 36 张牌的中英文牌意，翻牌后可带着牌阵进入 AI 工作台。星象仪默认打开天象盘，优先使用你保存的地点。占星记录和抽牌记录可在主站一起备份。

- **AI 辅助解牌**。在 [AI 工作台](ai.html) 填入自己的 API Key，设备即可直连 OpenAI 兼容接口、Anthropic 或 Gemini 等服务。你可以带着内置牌义和预设牌阵的位置说明提问，分别保存多段对话，导入或导出会话 JSON，也可导出 Markdown 阅读。工作台在本机保存密钥和聊天记录。发送消息时，工作台用你的密钥向所选服务商验证身份，并把问题及相关对话和牌阵上下文发给该服务商。开启匿名用量统计后，项目后台可统计模型、Token 用量和请求次数，问题、回答、服务地址和密钥不在上报内容中。
- **本地卡牌笔记**。三套牌中的每张牌都有独立笔记。可按牌名或笔记内容搜索，筛选写过笔记的牌，再用独立的 JSON 文件备份和恢复。清空占卜历史会保留笔记。AI 工作台的「附带我的卡牌笔记」默认关闭。开启后可以看到本次牌阵命中的笔记张数，发送消息时，这些笔记会随请求发给你配置的模型服务商。
- **占卜问题与导出**。可以在抽牌前写下问题，也可以稍后在历史详情中补写问题和事后复盘。两者都可搜索。历史列表可按「待复盘」或「已复盘」筛选，数量会随搜索和牌组筛选更新。在待复盘列表点「补写复盘」，保存并返回后可继续查看下一条。复盘也会出现在单条和批量导出的 Markdown 里。预设牌阵开牌后，可在结果区直接进入 AI 解牌，或导出图片和 Markdown。导出高清牌阵图时，可预览当前主题或浅色羊皮纸笔记版。图片底部附有来源署名、项目地址和 Quareia 官网水印。
- **抽牌统计**。历史中心分为「占卜记录」和「抽牌统计」两个标签页。可合并查看全部 237 张牌，也可按牌组查看塔罗大小阿卡那与四花色、Mystagogus 官方七章、LXXXI 四大领域的分布。图中可对照牌库基准占比，时间范围可选全部、近 30、90 或 365 天。在高频牌旁点「笔记」可打开该牌笔记，点「查看记录」可筛出抽到这张牌的占卜。自由画板只计入已翻开的牌。
- **全量备份与恢复**。用一个本地 JSON 文件备份占卜历史、卡牌笔记、自定义牌阵、AI 对话和主题语言偏好。导入时可预览并勾选要合并的项目。换设备后，请在 AI 设置中重新填写密钥和服务商配置。
- **领域边框**。LXXXI 用红、蓝、绿、黑表示四大领域，跨领域牌采用双色边框。在深暗主题下，色带内外各有一条细线，黑边也能从牌面和桌面中分辨出来。

## 本地打开

直接用浏览器打开 `index.html` 即可运行。

## 使用牌阵

1. 在「抽牌设置」中选择预设牌阵、牌位模式与牌组筛选。
2. 按页面提示依次抽牌；每张牌会自动进入图示对应的固定牌位。
3. 抽满后按「开牌解读」，翻开全部牌；轻点牌阵中的牌可直接查看牌意，再次轻点返回牌面，也可以展开「查看牌位说明」对照每个位置的含义。

教材第六章牌阵包括：简单的是/否、生命之树、概览、事件、方向/位置、资源、时机、表现/因果、解决方案、健康、命运模式、天使、景观与自我地图布局。网站另提供横向三张牌阵。

M 牌提供 Mystagogus 布局（18 张）。LXXXI 魔法牌提供说明书第十章收录的 4 种牌阵：基础／神秘学地图（16 张）、生命之树（神秘学方法与简易方法各一）、四方位。

## 文件结构

```text
.
├── index.html / classic.html / ai.html   # 新版牌桌、经典版与 AI 工作台
├── lenormand.html                       # 雷诺曼牌桌，逻辑与双语内容在 js/lenormand*.js
├── css/
│   ├── styles.css / redesign.css          # 基础样式与新版主题
│   └── ai-chat.css / card-notes.css / reading-image.css 等
├── js/
│   ├── app.js / classic/      # 新版与旧版页面
│   ├── ai-*.js                # AI 配置、上下文、会话与界面
│   ├── card-notes*.js         # 卡牌笔记与本地存储
│   ├── history-*.js           # 历史记录、统计和 Markdown 导出
│   ├── reading-image*.js      # 牌阵图片生成与界面
│   ├── custom-spread*.js / free-board-*.js
│   ├── deck-*.js / shuffle-gesture.js / theme.js
│   ├── spreads.js / *-data.js # 牌阵和牌组数据
│   └── i18n*.js               # 中英文界面
├── assets/                    # 牌面、图标及来源说明
├── tests/                     # 牌组、历史、AI、主题与缓存戳单元测试
├── tools/                     # test-*-browser.py 浏览器验收及公告同步工具
├── scripts/check-asset-versions.mjs
├── android-demo/              # Android 应用、测试和构建说明
├── backend/                   # 可选配套 API 服务
└── telemetry-worker/          # 匿名使用统计 Worker
```

## 开发检查

推送到 `main` 或提交面向 `main` 的 PR 时，CI 会并行检查 Web 和 Android。在仓库根目录使用 Node 22 运行以下命令。修改 `js/` 或 `css/` 后，用 `--fix` 按文件内容刷新三个 Web 页面的缓存戳。

```bash
node --test tests/*.test.js android-demo/tests/*.test.js
node scripts/check-asset-versions.mjs
# 需要更新资源版本引用时
node scripts/check-asset-versions.mjs --fix
```

Android 单元测试与 lint：

```bash
cd android-demo && ./gradlew :app:testDebugUnitTest :app:lintDebug
```

## 说明

- **塔罗**牌意文本为面向本网站的整理与改写，参考《21世纪的塔罗技能》和 Quareia 训练语境。
- **M 牌**的中文牌名与 18 个宫位依据 Josephine McCarthy《Mystagogus》琢璞（Grind Uncut Jade）汉化第一版，英文牌名沿用原版关键词索引。中文牌意结合“占卜”一节和关键词精简。旧译名仍可在卡牌笔记与历史记录中搜索。牌面图像和由第三方出版物整理或翻译的内容不在 AGPL/MPL 开源许可范围内。
- **LXXXI 魔法牌**牌意译自《LXXXI 奎瑞亚魔法牌·牌意说明书》（繁体中文版）并转写为简体中文；牌阵译自说明书第十章。LXXXI 牌面与相关文本为 Josephine McCarthy、Stuart Littlejohn、Cassandra Beanland 的作品，经作者书面许可按受保护材料的非商业条件使用，不在 AGPL/MPL 开源许可范围内；相关视觉素材仅用于获授权的产品展示，不随公开源码仓库分发，也不向访问者授予复制、再分发或其他开源权利。
- **英文支持**以本地 `en/` 中的英文资料为依据，对用于网页展示的牌名、关键词、牌义与牌阵说明进行简明整理和改写；不会在网页中逐页转载整本资料，原始 PDF 也不作为网站运行资源发布。据其整理的文本不属于 AGPL/MPL 开源许可。
- 健康布局仅用于记录牌阵结构与个人反思，不能替代医生诊断、治疗或其他专业医疗建议。

## Card Image Source

- Tarot: 78 Rider–Waite–Smith faces are local 420px derivatives from Wikimedia Commons' public-domain "Roses & Lilies" set. See `assets/cards/SOURCE.md`.
- Mystagogus: local JPEG display derivatives (`assets/cards/m/`) and shared card back `m-back.jpeg`. Source materials © Josephine McCarthy. See `assets/cards/m/SOURCE.md`.
- LXXXI Magician's Deck: visual assets are available only for the site's runtime presentation and are not distributed in this public source repository. Source art is attributed to Josephine McCarthy, Stuart Littlejohn, and Cassandra Beanland. See `assets/cards/LXXXI_SOURCE.md`.

完整的权利边界与来源说明见 [`ATTRIBUTIONS.md`](ATTRIBUTIONS.md) 与 [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md)。

## 贡献者 ✨

感谢以下伙伴对项目做出的贡献

<!-- ALL-CONTRIBUTORS-LIST:START - Do not remove or modify this section -->
<table>
  <tr>
    <td align="center" valign="top" width="14.28%">
      <a href="https://github.com/WeirdCorn">
        <img src="https://github.com/WeirdCorn.png" width="100px;" alt="WeirdCorn"/><br />
        <sub><b>WeirdCorn</b></sub>
      </a><br />
      <span title="LXXXI 魔法牌实体卡扫描">📷</span>
    </td>
  </tr>
</table>
<!-- ALL-CONTRIBUTORS-LIST:END -->

<sub>📷 LXXXI 魔法牌实体卡扫描</sub>

## 授权与署名

本项目为非官方工具，不暗示 Quareia 或相关作者为项目背书。Josephine McCarthy 的书面许可已明确覆盖 GitHub Pages 网站和 Android 应用；2026-08-05 又单独同意将相同的受保护材料使用范围扩展到微信小程序。Mystagogus/LXXXI 牌面、牌意、翻译、牌阵及相关授权材料必须保持非商业、防止滥用，并排除在 AGPL、MPL 和小程序 proprietary 软件许可之外。第三方牌面与文本不适用 AGPL-3.0-only 或 MPL-2.0：

- **Mystagogus**：© Josephine McCarthy。
- **LXXXI 魔法牌**：© Josephine McCarthy、Stuart Littlejohn、Cassandra Beanland。

Quareia 官网：<https://www.quareia.com>。完整权利边界见 [`ATTRIBUTIONS.md`](ATTRIBUTIONS.md) 与 [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md)。

> “while digital tools for readings can be useful in an emergency, the interaction between the physical hands of the reader touching and shuffling the deck is safer, a lot more accurate and far more powerful” — Josephine McCarthy
>
> （中文参考译文：「虽然数字占卜工具在紧急情况下可能会有用，但占卜师用双手亲自接触和洗牌的互动更安全，准确度也更高，且力量强大得多。」原文以英文为准。）

## Android 边界（仅文档说明）

Josephine McCarthy 的书面许可已明确覆盖 GitHub Pages 网站和 Android 应用（`android-demo/`）；微信小程序于 2026-08-05 单独获得扩展同意。该非商业条件只针对 Mystagogus/LXXXI 牌面、牌意、翻译、牌阵及相关授权材料，不是对用户原创软件、基础设施或无关独立服务的一般性商业禁令。授权材料不得出售、设置付费墙或付费解锁、单独商业分发、转授权，也不得纳入 AGPL、MPL 或小程序 proprietary 软件许可；涉及这些材料的商业利用必须另行取得权利人授权。本文不声称 Josephine 已批准任何具体商业模式。LXXXI 牌面加密实现与密钥材料不随开源仓库发布，完整牌面仅通过正式 APK 提供。

## License

本仓库采用文件/目录级许可地图：根网站、`backend/` 与 `telemetry-worker/` 的原创软件为 `AGPL-3.0-only`；`android-demo/` 的公开 Android 原生代码和 Android 分发的软件资产为 `MPL-2.0`。第三方牌面、牌意、翻译、改编内容以及私有 LXXXI provider/Vault/material/qv 均不进入上述开源许可。`v1.2.0` 及以前已取得的历史 MIT 授权继续有效。完整范围见 [`LICENSE.md`](LICENSE.md)、[`ATTRIBUTIONS.md`](ATTRIBUTIONS.md) 与 [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md)。
