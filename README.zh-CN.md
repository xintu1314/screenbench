<div align="center">

<img src="https://screenbench.dev/site/logo.svg" width="76" height="76" alt="ScreenBench Logo" />

# ScreenBench

**面向 AI 编程智能体的多屏 UI 设计系统与本地 MCP 可视化工作台**

告别千篇一律的「紫蓝渐变塑料感 AI 界面」。为 **Claude Code**、**Cursor**、**Codex** 与 **Antigravity** 提供真实的多屏 Design Tokens、标杆业务流源码、苹果级物理微动效与点选元素批注闭环。

[![官方网站](https://img.shields.io/badge/官方网站-screenbench.dev-111113?style=for-the-badge)](https://screenbench.dev)
[![在线工作台](https://img.shields.io/badge/在线工作台-68_套风格_%2B_50_个微动效-E4C441?style=for-the-badge&labelColor=111113)](https://screenbench.dev/studio/)
[![npm version](https://img.shields.io/npm/v/screenbench?style=for-the-badge&color=2563EB&label=npm)](https://www.npmjs.com/package/screenbench)
[![License: MIT](https://img.shields.io/badge/开源协议-MIT-10B981?style=for-the-badge)](./LICENSE)

[**🌐 访问官网 (screenbench.dev)**](https://screenbench.dev) · [**✨ 在线交互预览工作台**](https://screenbench.dev/studio/) · [**🇺🇸 English README**](./README.md)

</div>

---

## 为什么需要 ScreenBench？

平时对 AI 说「帮我写个极简高级风 App」，往往第一屏勉强能看，写到第三屏圆角、配色、字重层级和底部导航栏就彻底散架了；想改一个按钮样式，还得反复截图贴进对话框解释半天。

**ScreenBench** 把高颜值多屏设计规范与类 Figma 本地多屏画布封装成了 **18 个标准 MCP 工具**：

- 🎨 **开箱内置 29 套免费多屏设计系统** —— 拒绝单张概念图，每套均含首页、列表、详情、个人中心等 4–14 张连贯屏幕与标准 `tokens.css`（另可在 [screenbench.dev](https://screenbench.dev/studio/) 预览全部 **68 套**风格，覆盖移动端、网站、手表、折叠屏、SaaS 与 3D 数据大屏）。
- ⚡ **50 个原生弹簧与 WebGL2 液态玻璃微动效** —— 含 14 个零依赖 WebGL2 光学折射液态玻璃、灵动岛多态变形、高斯磁吸底栏等，外加 **3 套全屏 App 交互动效（20 屏）**，一键复制给 AI 1:1 融合进项目。
- 🖼️ **本地多项目可视化多屏画布（`:4310`）** —— AI 每生成一屏页面毫秒级实时热更新，支持多项目一键新建/切换、触控板缩放平移、浅色与暗黑钛金边框切换。
- 🎯 **按 `C` 键直接点选任意元素留批注** —— 不用再截图沟通！点中手机里的任意按钮写修改意见，让 AI 调用 `get_feedback` 自动精准修改对应 DOM 节点。
- 📱 **手机扫码真机预览** —— 同一局域网扫码即刻在真机 iPhone 上滑动体验完整流程。

---

## 部分内置免费风格实机预览

> 前往 **[screenbench.dev/studio](https://screenbench.dev/studio/)** 可在线交互体验全部 **68 套多屏风格**、**50 个实时微动效（含 14 个 WebGL2 液态玻璃）** 与 **3 套 App 交互动效**。

| 雾蓝寻光 Waylight | 彩色便当盒 Bento | 触觉街机 Gamify | 黑金航旅 Crystal |
| :---: | :---: | :---: | :---: |
| <img src="https://screenbench.dev/free-previews/waylight.webp?v=5" width="200" alt="雾蓝寻光" /> | <img src="https://screenbench.dev/free-previews/bento.webp?v=5" width="200" alt="彩色便当盒" /> | <img src="https://screenbench.dev/free-previews/gamify.webp?v=5" width="200" alt="触觉街机" /> | <img src="https://screenbench.dev/free-previews/crystal.webp?v=5" width="200" alt="黑金航旅" /> |
| **柔光治愈 Calm** | **纯净画廊 Hera** | **磨砂收纳 Paper** | **露营社群 LimeClub** |
| <img src="https://screenbench.dev/free-previews/calm.webp?v=5" width="200" alt="柔光治愈" /> | <img src="https://screenbench.dev/free-previews/hera.webp?v=5" width="200" alt="纯净画廊" /> | <img src="https://screenbench.dev/free-previews/paper.webp?v=5" width="200" alt="磨砂收纳" /> | <img src="https://screenbench.dev/free-previews/limeclub.webp?v=5" width="200" alt="露营社群" /> |

---

## 30 秒快速上手

### 第 1 步：一行命令全局安装

```bash
npm i -g screenbench
```

### 第 2 步：一键自动挂载到你的 AI 编程工具

进入你的项目目录执行：

```bash
# 自动识别并写入 Claude Code / Cursor / Codex / Windsurf / Antigravity 配置
screenbench setup --dir ./design

# 或指定单独挂载某个工具：
screenbench setup claude --dir ./design
screenbench setup codex --dir ./design
screenbench setup cursor --dir ./design
```

### 第 3 步：启动本地多屏可视化画布

```bash
screenbench serve --dir ./design
# 浏览器打开 http://localhost:4310/#project
```

### 第 4 步：向你的 AI 发送生成指令

```text
请先调用 get_design_context 读取当前选定的 ScreenBench 设计规范与参考源码，为我的项目规划并生成 4 张连贯的高密度移动端页面写入 design/，完成后调用 open_workbench 打开多屏画布。
```

---

## 常用 CLI 命令

```bash
screenbench setup [agent] [--dir ./design]   # 一键配置 MCP 到你的 AI 编程工具
screenbench serve [--dir ./design]           # 启动本地多屏可视化工作台 (:4310)
screenbench mcp   [--dir ./design]           # 启动标准 stdio MCP 服务
screenbench projects                         # 查看与管理本地多个独立原型项目
screenbench styles                           # 列出当前已安装的全部视觉风格
screenbench update                           # 一键升级至最新 npm 版本
screenbench activate <PRO-KEY>               # 输入专属授权码离线解锁全部 39 套商业 Pro 风格与 42 个 Pro 动效
```

---

## 社区免费版 vs. ScreenBench Pro

| 能力对比 | 社区开源免费版 (MIT) | ScreenBench Pro 商业买断版 |
| :--- | :--- | :--- |
| **本地多屏画布 + 18 个 MCP 工具** | ✅ 永久免费 | ✅ 永久包含 |
| **多项目管理 / 按 `C` 批注 / 扫码真机** | ✅ 永久免费 | ✅ 永久包含 |
| **官网云空间同步与在线分享链接** | **免费同步 1 个项目** | **扩容至 20 个云端项目** |
| **多屏 UI 设计系统源码** | **29 套完整免费风格** | **全部 68 套风格（含 39 套高定商业旗舰 Pro）** |
| **原生弹簧物理 & 液态玻璃微动效** | **8 个精选免费动效** | **全部 50 个微动效（含 14 个 WebGL2 液态玻璃）+ 3 套 App 动效** |
| **获取方式** | `npx -y screenbench@latest` | 前往 [**screenbench.dev**](https://screenbench.dev/#pricing) 一次买断（¥99 / $14.90）终身更新 |

---

## 官网与交流社群

- 🌐 **官方网站 & 社群二维码**：[https://screenbench.dev](https://screenbench.dev)
- ✨ **在线工作台（免安装直接复制给 AI）**：[https://screenbench.dev/studio/](https://screenbench.dev/studio/)
- 📦 **npm 官方包**：[https://www.npmjs.com/package/screenbench](https://www.npmjs.com/package/screenbench)

## 开源协议

MIT © [ScreenBench](https://screenbench.dev)
