<div align="center">

<a href="https://screenbench.dev/">
  <img src="https://screenbench.dev/site/logo.svg" width="80" height="80" alt="ScreenBench Logo" />
</a>

# ScreenBench

### 面向 AI 编程智能体的多屏 UI 设计系统、物理微动效与本地 MCP 可视化工作台

**让 AI 做的界面，不再像 AI 做的。** 为 **Claude Code**、**Cursor**、**OpenAI Codex**、**Windsurf** 与 **Antigravity** 提供真实的多屏 Design Tokens、标杆业务流源码、零依赖物理/WebGL2 微动效、一键导出可编辑 Figma 图层，以及同时覆盖 **移动端（`390px`）与 PC/Web（`1280px`）** 的按 `C` 键点选元素批注闭环。

[![官方网站](https://img.shields.io/badge/官方网站-screenbench.dev-111113?style=for-the-badge)](https://screenbench.dev)
[![在线工作台](https://img.shields.io/badge/在线工作台-109_套风格_%2B_88_个微动效-E4C441?style=for-the-badge&labelColor=111113)](https://screenbench.dev/studio/)
[![npm version](https://img.shields.io/npm/v/screenbench?style=for-the-badge&color=2563EB&label=npm)](https://www.npmjs.com/package/screenbench)
[![MCP Tools](https://img.shields.io/badge/MCP_工具-21_个原生工具-7C3AED?style=for-the-badge)](https://screenbench.dev/guides/click-to-annotate-pc-mobile-ui-mcp.html)
[![License: MIT](https://img.shields.io/badge/开源协议-MIT-10B981?style=for-the-badge)](./LICENSE)

[**🌐 访问官网**](https://screenbench.dev) · [**✨ 在线工作台（109 套风格）**](https://screenbench.dev/studio/) · [**⚡ 88 个微动效实验室**](https://screenbench.dev/motions/) · [**🎬 8 套全应用动效**](https://screenbench.dev/app-motions/) · [**📖 更新日志**](https://screenbench.dev/changelog.html) · [**🇺🇸 English README**](./README.md)

<br />

<a href="https://screenbench.dev/studio/">
  <img src="https://screenbench.dev/site/og-cover.png" width="880" alt="ScreenBench — 多屏 UI 设计系统与本地 MCP 可视化工作台" />
</a>

</div>

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-xintu1314-screenbench-fba8ca1c/badge.svg)](https://www.tensorblock.co/mcp/servers/github-xintu1314-screenbench-fba8ca1c)

---

## 目录导航

- [为什么需要 ScreenBench？](#为什么需要-screenbench)
- [Pro 商业版精选案例实景预览](#-pro-商业版精选案例实景预览)
  - [旗舰移动端 App（66 套 · 含 41 套 Pro）](#1--旗舰移动端-app66-套--含-41-套-pro)
  - [SaaS 后台与 PC 桌面工作台（12 套 · 含 9 套 Pro）](#2--saas-后台与-pc-桌面工作台12-套--含-9-套-pro)
  - [3D 交互官网与数字孪生大屏（12 套 · 含 8 套 Pro）](#3--3d-交互官网与数字孪生大屏12-套--含-8-套-pro)
  - [可玩移动端游戏 UI 套装（8 套 Pro 专属）](#4--可玩移动端游戏-ui-套装8-套-pro-专属)
  - [智能手表 OLED 与折叠屏双屏（11 套 · 含 7 套 Pro）](#5--智能手表-oled-与折叠屏双屏11-套--含-7-套-pro)
  - [88 个物理/液态玻璃微动效 & 8 套完整 App 动效包](#6--88-个物理液态玻璃微动效--8-套完整-app-动效包)
- [MCP 可视化闭环如何工作](#-mcp-可视化闭环如何工作)
- [30 秒快速上手](#-30-秒快速上手)
- [各 AI 编程客户端 MCP 配置](#-各-ai-编程客户端-mcp-配置)
- [高频实战 Prompt 模板](#-高频实战-prompt-模板)
- [21 个内置 MCP 工具全览](#-21-个内置-mcp-工具全览)
- [CLI 命令速查](#-cli-命令速查)
- [社区开源版 (MIT) vs. ScreenBench Pro 商业买断版](#-社区开源版-mit-vs-screenbench-pro-商业买断版)
- [常见问题与进阶教程](#-常见问题与进阶教程)

---

## 为什么需要 ScreenBench？

平时对 AI 说「帮我写个高级感的 App 或后台」，往往第一屏勉强能看，写到第三屏圆角、材质、字重层级和导航栏就彻底漂移散架；想改一个卡片间距或按钮颜色，还得反复截图画红框发回对话框解释半天。

**ScreenBench** 从底层架构彻底解决 **AI UI 漂移**，把 **109 套多屏设计系统**、**88 个物理微动效** 与 **类 Figma 本地双视口画布** 封装为 **21 个原生 MCP 工具**：

- 🎨 **109 套连贯多屏设计系统（36 套 MIT 免费 + 73 套 Pro 商业旗舰）** —— 拒绝单张概念图，每套均含 4–10 张完整业务流 HTML/CSS 源码、标准 `tokens.css`、排版材质指南 `guide.md` 与中英双语支持，横跨 **移动端 App、SaaS 后台、3D 官网、可玩小游戏 UI、智能手表、折叠屏与 3D 数据大屏**。
- ⚡ **88 个零依赖微动效 + 8 套全应用可玩动效包** —— 内含 **14 个 WebGL2 光学折射液态玻璃 Shader**、灵动岛多态变形、高斯磁吸底栏，以及实拍级调酒倾倒、拉丝钛金开卡、苔藓生态瓶直操作等完整全屏交互动效，一键复制即可交给 AI 1:1 融合进项目。
- 🖥️ **v0.2.10 移动端（`390px`）+ PC/Web（`1280px`）双视口本地工作台（`:4310`）** —— AI 每写入一屏代码毫秒级热更新到多屏画布，支持多项目隔离切换、触控板缩放平移、浅色/暗黑钛金边框，并支持 Agent 调用 `screenshot_screen` 自行视觉验收。
- 🎯 **全端按 `C` 键点选/框选任意 DOM 留批注** —— 手机屏与 PC 网页均可按 `C` 键直接点中任意元素写修改意见，让 AI 调用 `get_feedback()` 精准定位 selector 修改并自动标记完成，彻底告别截图沟通。
- 📐 **一键导出可编辑 Figma 图层 + 手机扫码真机预览** —— 官网工作台支持一键复制进 Figma 成为可编辑图层；本地加 `--lan` 参数即可生成一次性口令二维码，同一 Wi-Fi 下直接在真机 iPhone 上滑动体验完整流程。

---

## 📊 可复现开源基准实测：6 屏漂移审计 & WebGL2 帧率遥测

不用只看口号——直接克隆本仓库，执行零依赖脚本 `node benchmarks/6-screen-finance-app/audit.mjs`，即可在 1 秒内复验 **ClearLedger 6 屏移动端金融 App（`390×844`）** 的结构一致性数据（[查看全部源码与实测详情 →](./benchmarks/6-screen-finance-app/README.md)）：

<p align="center">
  <a href="./benchmarks/6-screen-finance-app/README.md">
    <img src="./benchmarks/6-screen-finance-app/benchmark-compare.webp" alt="ClearLedger 6 屏 AI UI 一致性对比实测" width="960" />
  </a>
</p>

| 实测指标（6 屏 · `390×844`） | Arm A · 纯 Prompt 基线 | Arm B · ScreenBench MCP |
| --- | ---: | ---: |
| 屏幕内硬编码 Hex 颜色种类 | `53` 种（共 `110` 处） | **`0`**（共 `0` 处） |
| Design Tokens（`var(--*)`）合规率 | `0%`（`0` 处引用） | **`100%`**（`51` 处引用） |
| 页面背景 / 底栏高度 / H1 字号 / 字体栈种类 | `6` / `5` / `6` / `6` | **`1` / `1` / `1` / `1`** |
| 单屏重复内联 CSS 体积 | `7,213 B`（共享 `0 B`） | **`1,441 B`**（共享 `5,189 B`） |

**WebGL2 液态玻璃实机遥测（[`webgl2-results.json`](./benchmarks/6-screen-finance-app/webgl2-results.json)）：** 全部 14 个独立光学组件 **Gzip 仅 `4.7–5.7 KB`**（原始 `11.4–14.4 KB`，中位数 `5.3 KB`）、`0` 外部依赖、`14/14` 复用 **1 个**共享离屏 `WebGL2RenderingContext`；在 Apple M1 Pro Chrome 160 上 **6 个液态玻璃并行拖拽**（180 帧实证 `1,086` 次 `gl.drawArrays`）中位帧率 **`120.5 FPS`（`p95 = 9.3 ms`）** *（官方可复现桌面基准，欢迎提交多模型与真机移动端 PR）*。

---

## 🏆 Pro 商业版精选案例实景预览

> 以下全部展示案例均取自 **ScreenBench Pro 商业版** 真实作品。点击任意卡片可直接查看该套设计系统的多屏详情与规范，或前往 **[screenbench.dev/studio](https://screenbench.dev/studio/)** 在线交互体验全部 **109 套风格**、**88 个微动效** 与 **8 套全应用动效**。

### 1. 📱 旗舰移动端 App（`66 套 · 含 41 套 Pro`）

覆盖生活方式、金融账单、AI 助手、轻食餐饮、宠物照护、潮玩穿搭等商业高频品类，每套均含 4–10 张风格完全统一的高完成度页面。

| [微醺调酒 · Twist（8 屏）](https://screenbench.dev/styles/twist.html) | [苔屿 · Mosslet（6 屏）](https://screenbench.dev/styles/mosslet.html) | [晨语日程 · Morrow（6 屏）](https://screenbench.dev/styles/morrow.html) | [Mellow 柔光轻食（4 屏）](https://screenbench.dev/styles/mellow-glass.html) |
| :---: | :---: | :---: | :---: |
| <a href="https://screenbench.dev/styles/twist.html"><img src="https://screenbench.dev/pro-previews/twist/zh/01-mix-negroni.webp?v=b1be9127" width="205" alt="微醺调酒 Twist Pro 商业版" /></a> | <a href="https://screenbench.dev/styles/mosslet.html"><img src="https://screenbench.dev/pro-previews/mosslet/zh/01-builder.webp?v=b7249fc0" width="205" alt="苔屿 Mosslet Pro 商业版" /></a> | <a href="https://screenbench.dev/styles/morrow.html"><img src="https://screenbench.dev/pro-previews/morrow/zh/01-today.webp?v=0241750a" width="205" alt="晨语日程 Morrow Pro 商业版" /></a> | <a href="https://screenbench.dev/styles/mellow-glass.html"><img src="https://screenbench.dev/pro-previews/mellow-glass/zh/01-menu.webp?v=759f5711" width="205" alt="Mellow 柔光轻食 Pro 商业版" /></a> |
| **[夜轨助手 · Orbit（8 屏）](https://screenbench.dev/styles/orbit.html)** | **[暗夜票据 · Stillbill（6 屏）](https://screenbench.dev/styles/stillbill.html)** | **[爪伴宠护 · Zhuaban（6 屏）](https://screenbench.dev/styles/zhuaban.html)** | **[上车局 · GoSquad（6 屏）](https://screenbench.dev/styles/shangcheju.html)** |
| <a href="https://screenbench.dev/styles/orbit.html"><img src="https://screenbench.dev/pro-previews/orbit/zh/01-ask.webp?v=0a5b1a20" width="205" alt="夜轨助手 Orbit Pro 商业版" /></a> | <a href="https://screenbench.dev/styles/stillbill.html"><img src="https://screenbench.dev/pro-previews/stillbill/zh/01-overview.webp?v=335aa60b" width="205" alt="暗夜票据 Stillbill Pro 商业版" /></a> | <a href="https://screenbench.dev/styles/zhuaban.html"><img src="https://screenbench.dev/pro-previews/zhuaban/01-care.webp?v=174d729c" width="205" alt="爪伴宠护 Pro 商业版" /></a> | <a href="https://screenbench.dev/styles/shangcheju.html"><img src="https://screenbench.dev/pro-previews/shangcheju/01-playmates.webp?v=45e94da0" width="205" alt="上车局 Pro 商业版" /></a> |

---

### 2. 💻 SaaS 后台与 PC 桌面工作台（`12 套 · 含 9 套 Pro`）

面向 **1280px 桌面视口** 精雕的高信息密度商业控制台——涵盖 GPU 算力集群、产品冲刺看板、AI 智能体工作区、智慧农艺遥测与海上风电运维。查看全部：[SaaS 后台 UI 专题](https://screenbench.dev/styles/saas-dashboard-ui.html)。

| [声境算力 · Aether 集群控制台（4 屏）](https://screenbench.dev/styles/saas-aether.html) | [形境冲刺 · Forma Board 看板（4 屏）](https://screenbench.dev/styles/saas-forma.html) |
| :---: | :---: |
| <a href="https://screenbench.dev/styles/saas-aether.html"><img src="https://screenbench.dev/pro-previews/saas-aether/zh/01-cluster-grid.webp?v=170ac69d" width="430" alt="声境算力 Aether Pro SaaS 后台" /></a> | <a href="https://screenbench.dev/styles/saas-forma.html"><img src="https://screenbench.dev/pro-previews/saas-forma/zh/01-board.webp?v=4b19ac7d" width="430" alt="形境冲刺 Forma Board Pro" /></a> |
| **[雾光智能体 · Luma 工作空间（4 屏）](https://screenbench.dev/styles/saas-luma.html)** | **[温室农艺台 · Meridian 数据台（4 屏）](https://screenbench.dev/styles/saas-meridian.html)** |
| <a href="https://screenbench.dev/styles/saas-luma.html"><img src="https://screenbench.dev/pro-previews/saas-luma/zh/01-new-chat.webp?v=afe979eb" width="430" alt="雾光智能体 Luma Pro" /></a> | <a href="https://screenbench.dev/styles/saas-meridian.html"><img src="https://screenbench.dev/pro-previews/saas-meridian/zh/01-dynamics.webp?v=6c69958a" width="430" alt="温室农艺台 Meridian Pro" /></a> |

---

### 3. 🌐 3D 交互官网与数字孪生大屏（`12 套 · 含 8 套 Pro`）

Awwwards 级品牌交互落地页、3D 手帐翻页叙事官网与城市交通数字孪生数据大屏。浏览更多：[3D 网站与落地页专题](https://screenbench.dev/styles/web-ui.html)。

| [旅途手帐 · Wander Notes 3D 交互官网](https://screenbench.dev/styles/web-wander-notes.html) | [油泼面 · 一碗关中风味交互品牌站](https://screenbench.dev/styles/web-youpo.html) |
| :---: | :---: |
| <a href="https://screenbench.dev/styles/web-wander-notes.html"><img src="https://screenbench.dev/pro-previews/web-wander-notes/01-fullpage.webp?v=ba0ac3d6" width="430" alt="旅途手帐 Wander Notes 3D" /></a> | <a href="https://screenbench.dev/styles/web-youpo.html"><img src="https://screenbench.dev/pro-previews/web-youpo/01-fullpage.webp?v=7" width="430" alt="油泼面品牌交互官网" /></a> |
| **[朝朝的工作室 · AFTER HOURS 作品集](https://screenbench.dev/styles/web-after-hours.html)** | **[杭城智行 · 3D 数字孪生数据大屏（3 屏）](https://screenbench.dev/styles/hangzhou-traffic.html)** |
| <a href="https://screenbench.dev/styles/web-after-hours.html"><img src="https://screenbench.dev/pro-previews/web-after-hours/01-fullpage.webp?v=5c26d4d6" width="430" alt="AFTER HOURS 创意工作室官网" /></a> | <a href="https://screenbench.dev/styles/hangzhou-traffic.html"><img src="https://screenbench.dev/pro-previews/hangzhou-traffic/01-overview.webp?v=4f9cb67c" width="430" alt="杭城智行 3D 数据大屏" /></a> |

---

### 4. 🎮 可玩移动端游戏 UI 套装（`8 套 Pro 专属`）

含完整大厅、实时战斗/玩法局内、肉鸽三选一升级、图鉴、商店与结算页的 4–8 屏可玩游戏界面套装，直接适配微信小游戏 / 抖音小站 / H5 互动原型。浏览全部：[游戏 UI 套装专题](https://screenbench.dev/styles/game-ui.html)。

| [向僵尸开炮 · 旧港码头肉鸽塔防（6 屏）](https://screenbench.dev/styles/game-zombie-harbor.html) | [鹅在这儿 · 农家菜园三消找物（8 屏）](https://screenbench.dev/styles/game-catch-goose.html) |
| :---: | :---: |
| <a href="https://screenbench.dev/styles/game-zombie-harbor.html"><img src="https://screenbench.dev/pro-previews/game-zombie-harbor/01-lobby.webp?v=1a6f35ed" width="430" alt="向僵尸开炮 Pro 游戏 UI" /></a> | <a href="https://screenbench.dev/styles/game-catch-goose.html"><img src="https://screenbench.dev/pro-previews/game-catch-goose/01-home.webp?v=3662138a" width="430" alt="鹅在这儿 Pro 游戏 UI" /></a> |
| **[深海打捞 · 海獭号 07 寻宝（8 屏）](https://screenbench.dev/styles/game-deep-sea-salvage.html)** | **[合成小狗 · 皇冠比熊合成消除（6 屏）](https://screenbench.dev/styles/game-merge-puppy.html)** |
| <a href="https://screenbench.dev/styles/game-deep-sea-salvage.html"><img src="https://screenbench.dev/pro-previews/game-deep-sea-salvage/01-lobby.webp?v=cb0af2a4" width="430" alt="深海打捞 Pro 游戏 UI" /></a> | <a href="https://screenbench.dev/styles/game-merge-puppy.html"><img src="https://screenbench.dev/pro-previews/game-merge-puppy/01-home.webp?v=3ae7af66" width="430" alt="合成小狗 Pro 游戏 UI" /></a> |

---

### 5. ⌚ 智能手表 OLED 与折叠屏双屏（`11 套 · 含 7 套 Pro`）

纯黑 OLED 高对比微屏表盘与折叠屏双栏翻页布局，满足全硬件生态设计参考。

| [月相微屏 · Lunar（4 屏）](https://screenbench.dev/styles/watch-lunar.html) | [黑胶微屏 · Vinyl（4 屏）](https://screenbench.dev/styles/watch-vinyl.html) | [夜骑微屏 · Ride（4 屏）](https://screenbench.dev/styles/watch-ride.html) | [复古拍立得 · Moment Duo（7 屏）](https://screenbench.dev/styles/fold-moment-duo.html) |
| :---: | :---: | :---: | :---: |
| <a href="https://screenbench.dev/styles/watch-lunar.html"><img src="https://screenbench.dev/pro-previews/watch-lunar/zh/01-moonrise.webp?v=bd70b891" width="195" alt="月相微屏 Watch UI" /></a> | <a href="https://screenbench.dev/styles/watch-vinyl.html"><img src="https://screenbench.dev/pro-previews/watch-vinyl/zh/01-now-playing.webp?v=bcee8408" width="195" alt="黑胶微屏 Watch UI" /></a> | <a href="https://screenbench.dev/styles/watch-ride.html"><img src="https://screenbench.dev/pro-previews/watch-ride/zh/01-navigation.webp?v=bc75a922" width="195" alt="夜骑微屏 Watch UI" /></a> | <a href="https://screenbench.dev/styles/fold-moment-duo.html"><img src="https://screenbench.dev/pro-previews/fold-moment-duo/01-cover.webp?v=fc88131e" width="185" alt="复古拍立得折叠屏 UI" /></a> |

---

### 6. ⚡ 88 个物理/液态玻璃微动效 & 8 套完整 App 动效包

除了静态设计系统，ScreenBench 还内置 **[88 个零依赖原生 CSS & WebGL2 微动效](https://screenbench.dev/motions/)**（含 **14 个实时光学折射 WebGL2 液态玻璃 Shader**、灵动岛多态变形、高斯磁吸底栏、精密旋钮与 AI 思考胶囊），以及 **[8 套可直接上手点玩的完整 App 交互动效包](https://screenbench.dev/app-motions/)**，一键复制 AI 复刻提示词直接落地：

| 全应用交互动效包（Pro） | 屏幕 / 阶段数 | 核心动效亮点 | 在线试玩 |
| :--- | :---: | :--- | :---: |
| **微醺调酒 · Twist 空杯实拍调酒** | `8 屏` | 实拍空水晶杯 → 钢制量酒器高位倾倒 → 冰块与橙皮点缀全流程 | [点击试玩 →](https://screenbench.dev/app-motions/) |
| **Obsidian · 白底拉丝钛金开卡** | `5 阶段` | 极简纯白舞台 + 拉丝黑金卡扫光与微立体入场 | [点击试玩 →](https://screenbench.dev/app-motions/) |
| **AI Spark · 熔岩灵感创作动效** | `5 阶段` | 暗夜熔岩球充能引爆 + 灵感粒子生成仪式感 | [点击试玩 →](https://screenbench.dev/app-motions/) |
| **苔屿 · Mosslet 玻璃生态瓶直操作** | `6 屏` | 铺土、植苔、点石、喷雾全流程可手搓微景观交互 | [点击试玩 →](https://screenbench.dev/app-motions/) |
| **云拼豆小站 · 治愈手工工坊** | `4 屏` | 48 色拼豆自由摆放、加热熨烫与纪念卡片生成 | [点击试玩 →](https://screenbench.dev/app-motions/) |
| **晨语日程 · Morrow 全套液态动效** | `6 屏` | 柔光玻璃日程流转与专注计时无缝转场 | [点击试玩 →](https://screenbench.dev/app-motions/) |
| **夜轨助手 · Orbit 全套 AI 动效** | `8 屏` | 语音光球脉动、流式思考胶囊与多步卡片展开 | [点击试玩 →](https://screenbench.dev/app-motions/) |
| **暗夜票据 · Stillbill 全套动效** | `6 屏` | 极简票据扫描、汇总动效与暗黑微反馈 | [点击试玩 →](https://screenbench.dev/app-motions/) |

---

## 🔄 MCP 可视化闭环如何工作

```mermaid
flowchart LR
    A["1. Agent 调用<br/>get_design_context()"] --> B["读取当前风格 tokens.css、<br/>guide.md 与多屏标杆源码"]
    B --> C["2. Agent 调用<br/>write_screen()"]
    C --> D["本地多屏工作台 (:4310)<br/>390px 移动端 & 1280px PC 端"]
    D --> E["3. 你按 C 键点选/框选<br/>任意 DOM 元素留下批注"]
    E --> F["4. Agent 调用 get_feedback()<br/>→ 精准修改源码 → resolve_feedback()"]
    F --> D
    D --> G["5. 交付：一键导出 Figma /<br/>局域网扫码真机 / 云端分享"]
```

1. **动笔先定规范**：Agent 在写代码前调用 `get_design_context()`，一次性拿到完整 CSS 变量、间距节奏、排版规范与多屏标杆参考代码。
2. **多屏画布实时可见**：Agent 每次调用 `write_screen()` 都会毫秒级热更新到 `http://localhost:4310/#project`，按项目类型自动匹配 **390×844 手机样机** 或 **1280px PC 桌面视口**。
3. **按 `C` 键指哪改哪**：无需截图画箭头！移动端和 PC 端页面均支持按 `C` 点选或框选任意 DOM 节点写批注，告诉 AI 处理批注即可自动闭环。
4. **视觉自检与交付**：支持 Agent 调用 `screenshot_screen()` 截图自查对齐与层级、`save_component()` 沉淀复用组件、`sync_cloud_project()` 一键生成云端评审链接，或在官网一键导出可编辑 Figma 图层。

---

## ⚡ 30 秒快速上手

**环境要求：** Node.js `>= 20`

### 第 1 步：一行命令零安装自动接入（推荐）

进入你的项目目录执行，自动识别并配置 **Claude Code / Cursor / Codex / Windsurf / Antigravity**：

```bash
npx -y screenbench@latest setup --dir ./design
```

或全局安装以便随时调用：

```bash
npm i -g screenbench
screenbench setup --dir ./design
```

### 第 2 步：启动本地多屏可视化工作台

```bash
screenbench serve --dir ./design
# 浏览器打开 http://localhost:4310/#project（默认仅监听 127.0.0.1）
```

> 如需同一 Wi-Fi 下手机扫码真机预览，加上 `--lan` 即可开启一次性口令鉴权二维码：
> ```bash
> screenbench serve --dir ./design --lan
> ```

### 第 3 步：离线解锁 Pro 商业版（Pro 会员专属）

```bash
screenbench activate <你的-SCREENBENCH-PRO-激活码>
```

激活后会自动将全部 **73 套 Pro 商业多屏风格** 与 **80 个 Pro 微动效** 下载至 `~/.appbench/pro/`，此后你的本地 MCP 服务可直接向 Claude Code / Cursor / Codex 离线输送全套商业级设计系统与参考源码。

---

## 🔌 各 AI 编程客户端 MCP 配置

执行 `screenbench setup` 会自动写入对应配置；如需手动配置，可展开下方代码直接粘贴：

<details>
<summary><b>Claude Code（一行命令或 <code>.mcp.json</code>）</b></summary>

```bash
claude mcp add screenbench -- npx -y screenbench@latest mcp --dir ./design
```

或在项目根目录创建 `.mcp.json`：

```json
{
  "mcpServers": {
    "screenbench": {
      "command": "npx",
      "args": ["-y", "screenbench@latest", "mcp", "--dir", "./design"]
    }
  }
}
```
</details>

<details>
<summary><b>Cursor（<code>.cursor/mcp.json</code> 或 <code>~/.cursor/mcp.json</code>）</b></summary>

```json
{
  "mcpServers": {
    "screenbench": {
      "command": "npx",
      "args": ["-y", "screenbench@latest", "mcp", "--dir", "./design"]
    }
  }
}
```
</details>

<details>
<summary><b>OpenAI Codex（<code>~/.codex/config.toml</code>）</b></summary>

```toml
[mcp_servers.screenbench]
command = "npx"
args = ["-y", "screenbench@latest", "mcp", "--dir", "./design"]
```
</details>

<details>
<summary><b>Windsurf / Antigravity / Claude Desktop（JSON）</b></summary>

```json
{
  "mcpServers": {
    "screenbench": {
      "command": "screenbench",
      "args": ["mcp", "--dir", "./design"]
    }
  }
}
```
</details>

---

## 💡 高频实战 Prompt 模板

**1. 一次生成 5 屏高度统一的商业级移动端 App**
```text
请先调用 get_design_context 读取当前选定的 ScreenBench 设计规范、tokens.css 与标杆参考源码，再为我的项目规划并生成 5 张连贯的高密度移动端页面（01-today.html 到 05-profile.html）写入 design/，严格对齐圆角、材质与底部导航栏，完成后调用 open_workbench 打开多屏画布。
```

**2. 新建 1280px PC 端 SaaS 后台并支持按 `C` 点选批注**
```text
请调用 create_project(name="pulse-ops", platform="pc") 新建一个 PC 后台项目，通过 set_style 切换一套高定 SaaS 后台风格并读取 get_design_context，再用 write_screen 生成 3 张 1280px 桌面端页面（总览、工作流、账单），最后打开本地工作台方便我按 C 键点选元素提改稿意见。
```

**3. 自动读取并修复画布上的按 `C` 批注**
```text
请调用 get_feedback 读取我在 ScreenBench 工作台上留下的全部未处理批注，结合 read_screen 精准修改对应 DOM 元素并通过 write_screen 写回，逐条改完后调用 resolve_feedback 标记完成。
```

**4. 沉淀可复用组件，防止多页改版漏改**
```text
把当前项目的底部导航栏和数据统计卡通过 save_component 沉淀到 design/components/（使用 {{title}} 和 {{value}} 占位符），并在其余页面里统一通过 <ab-comp> 复用。
```

---

## 🛠️ 21 个内置 MCP 工具全览

ScreenBench 提供 **21 个标准 stdio MCP 工具**（同时兼容 MCP Apps 交互面板）：

| 能力分类 | 工具名 | 功能说明 |
| :--- | :--- | :--- |
| **设计规范与风格** | `get_design_context` | **首选入口。** 返回当前激活项目、完整风格指南 `guide.md`、`tokens.css`、多屏标杆参考源码、团队规则、画布地址与待处理批注。 |
| | `list_styles` | 列出全部已安装的免费与 Pro 商业视觉风格、品类与设备标签。 |
| | `set_style` | 切换当前项目的视觉设计系统（支持移动端、SaaS 后台、官网、手表、折叠屏与游戏 UI）。 |
| **多屏可视化画布** | `list_screens` | 按展示顺序列出当前项目的全部页面。 |
| | `read_screen` | 修改前读取某一屏的完整 HTML 源码。 |
| | `write_screen` | 创建或更新移动端（`390px`）或 PC/Web/SaaS（`1280px`）页面，自动注入按 `C` 键点选/框选批注层并毫秒级热更新。 |
| | `delete_screen` | 删除当前项目中的指定页面。 |
| | `open_workbench` | 在默认浏览器打开本地多屏可视化工作台（`http://localhost:4310`）。 |
| | `screenshot_screen` | 通过 Playwright 按当前项目视口（`390×844` / `1280×946` / `1280×800` / `1280×720`）整页截图，供 Agent 视觉自查。 |
| **多项目与云同步** | `list_projects` | 列出本地工作台管理的全部原型项目、当前风格与屏幕数量。 |
| | `create_project` | 新建独立的移动端 / PC 后台 / 网站 / 数据大屏原型项目并自动切换画布，不覆盖旧项目。 |
| | `switch_project` | 按项目名或目录路径一键切换项目与浏览器画布。 |
| | `sync_cloud_project` | 一键同步当前多屏项目到官网云空间，生成免登录可公开转发的评审链接。 |
| **按 `C` 键 DOM 批注** | `get_feedback` | 读取用户在画布上点选或框选留下的批注（含页面名、精确 DOM selector 与修改意见）。 |
| | `resolve_feedback` | 修改完成后将批注标记为已解决，并可附一句改动说明展示给用户。 |
| **组件库与团队规则** | `list_components` | 列出当前项目 `design/components/` 下沉淀的可复用组件。 |
| | `read_component` | 读取组件源码与可用的 `{{prop \| 默认值}}` 参数。 |
| | `save_component` | 将高质量模块沉淀为可复用组件，支持在各页面通过 `<ab-comp name="...">` 引用。 |
| | `delete_component` | 删除指定自定义组件。 |
| | `update_project_rules` | 写入或更新项目级 `design/rules.md` 与 `design/tokens.css` 品牌覆盖变量。 |
| **高质量视觉素材** | `search_images` | 用简短英文关键词检索高审美真实摄影图，避免 AI 页面出现破图或廉价占位符。 |

---

## 💻 CLI 命令速查

```bash
screenbench setup [agent] [--dir ./design]     # 一键接入 claude | cursor | codex | antigravity | windsurf | all
screenbench serve [--dir ./design] [--port 4310] [--lan]
                                               # 启动本地双视口多屏工作台（默认仅监听 127.0.0.1）
screenbench mcp   [--dir ./design] [--port 4310]
                                               # 以标准 stdio MCP 模式运行（自动后台拉起工作台）
screenbench context [--dir ./design] [--style <id>]
                                               # 输出当前项目的完整设计上下文（tokens + 规范 + 参考源码）
screenbench projects                           # 查看全部本地原型项目与当前激活状态
screenbench styles                             # 列出当前已安装的全部视觉风格
screenbench update                             # 一键升级至最新 npm 版本（若已激活 Pro 自动同步最新商业包）
screenbench login    <SBSYNC-TOKEN>            # 绑定官网云空间同步口令
screenbench activate <SCREENBENCH-PRO-KEY>     # 输入 Pro 激活码一键下载并解锁 73 套商业风格与 80 个 Pro 动效
screenbench install  <screenbench-pro.tar.gz>  # 离线安装 Pro 资产包到 ~/.appbench/pro/
```

---

## 📦 社区开源版 (MIT) vs. ScreenBench Pro 商业买断版

ScreenBench 坚持 **Local-First Open-Core** 模式：完整的本地双视口工作台、21 个原生 MCP 工具、按 `C` 键 DOM 批注引擎以及 **36 套完整多屏设计系统** 永久 MIT 开源免费；升级 **Pro** 即可一次买断解锁全站商业旗舰库，**无订阅费、终身免费更新**。

| 能力对比 | 社区开源免费版 (MIT) | ScreenBench Pro 商业买断版 |
| :--- | :---: | :---: |
| **本地双视口多屏画布（`390px` 移动端 + `1280px` PC 端）** | ✅ 永久免费 | ✅ 永久包含 |
| **全部 21 个 MCP 工具 + 全端按 `C` 键 DOM 批注** | ✅ 永久免费 | ✅ 永久包含 |
| **局域网扫码真机预览 + Playwright 整页视觉自查** | ✅ 永久免费 | ✅ 永久包含 |
| **多屏 UI 设计系统源码** | **36 套完整免费风格** | **全部 109 套风格（含 73 套商业旗舰 Pro）** |
| **覆盖终端形态** | 移动端 / 网站 / SaaS / 手表 / 折叠屏 | **+ 全部 8 套可玩游戏 UI 套装 & 3D 数据大屏** |
| **零依赖物理 & 液态玻璃微动效** | **8 个精选免费动效** | **全部 88 个微动效（含 14 个 WebGL2 液态玻璃）** |
| **完整 App 交互动效包** | 官网在线试玩 | **全部 8 套完整包（调酒 / 钛金卡 / 苔藓瓶等）** |
| **一键导出可编辑 Figma 图层** | 免费风格可用 | **全部 109 套风格与页面可用** |
| **官网云空间同步与公开评审链接** | **免费同步 1 个项目** | **扩容至 20 个云端项目** |
| **商用授权与后续持续上新** | MIT 开源协议 | **商业项目使用权 + 终身免费同步新套系** |
| **获取方式** | `npx -y screenbench@latest` | **一次买断（¥99 / $14.90）** · [升级 Pro →](https://screenbench.dev/#pricing) |

---

## ❓ 常见问题与进阶教程

<details>
<summary><b>本地运行会上传我的项目代码或收集隐私数据吗？</b></summary>

不会。`screenbench serve` 与 `screenbench mcp` 默认仅监听本机 `127.0.0.1`，零埋点、不上传任何本地 HTML/CSS 代码。只有在你主动调用 `sync_cloud_project` 或显式加 `--lan`（带一次性会话令牌）时才会对外提供预览。
</details>

<details>
<summary><b>本地工作台现在支持做 PC 后台 / 网站并按 C 键批注吗？</b></summary>

支持（自 `v0.2.10` 起已原生支持）。新建项目时让 Agent 传入 `platform: "pc"`（或 `"web"` / `"datascreen"`），通过 `write_screen` 写入后工作台会自动以 **1280px PC 视口**渲染，并完整支持按 `C` 键点选元素/框选区域留批注。详见：[移动端 & 1280px PC 端按 C 键批注实战教程](https://screenbench.dev/guides/click-to-annotate-pc-mobile-ui-mcp.html)。
</details>

<details>
<summary><b>不安装命令行可以直接体验全部 109 套商业风格和 88 个微动效吗？</b></summary>

可以！直接访问 [screenbench.dev/studio](https://screenbench.dev/studio/)，即可免安装在线交互预览、试玩全部 88 个微动效与 8 套完整 App 动效，并一键复制给 AI 或导出到 Figma。
</details>

### 官网入口与深度文档

- 🌐 **官方网站与交流社群二维码**：[https://screenbench.dev](https://screenbench.dev)
- ✨ **在线交互预览工作台**：[https://screenbench.dev/studio/](https://screenbench.dev/studio/)
- ⚡ **88 个微动效实验室**：[https://screenbench.dev/motions/](https://screenbench.dev/motions/)
- 🎬 **8 套全应用交互动效**：[https://screenbench.dev/app-motions/](https://screenbench.dev/app-motions/)
- 📘 **教程：将 ScreenBench MCP 接入 Claude Code / Cursor / Codex**：[查看文档](https://screenbench.dev/guides/connect-mcp-claude-cursor.html)
- 📘 **教程：1280px PC 端 & 移动端按 C 键点击批注闭环**：[查看文档](https://screenbench.dev/guides/click-to-annotate-pc-mobile-ui-mcp.html)
- 📦 **npm 官方包**：[https://www.npmjs.com/package/screenbench](https://www.npmjs.com/package/screenbench)
- 𝕏 **作者 X（最新动效与上新播报）**：[@DZhao63405](https://x.com/DZhao63405)

---

## 开源协议

MIT © [ScreenBench](https://screenbench.dev)
