<div align="center">

<a href="https://screenbench.dev/en/">
  <img src="https://screenbench.dev/site/logo.svg" width="80" height="80" alt="ScreenBench Logo" />
</a>

# ScreenBench

### Multi-Screen UI Design Systems, Physics Micro-Motions & Local MCP Visual Workbench for AI Coding Agents

**Make AI-built interfaces stop looking like AI.** Give **Claude Code**, **Cursor**, **OpenAI Codex**, **Windsurf**, and **Antigravity** cohesive multi-screen design tokens, live reference flows, zero-dependency CSS/WebGL2 micro-motions, 1-click Figma export, and Press-`C` click-to-annotate DOM feedback across **Mobile (`390px`) & PC/Web (`1280px`)**.

[![Website](https://img.shields.io/badge/Website-screenbench.dev-111113?style=for-the-badge&logoColor=white)](https://screenbench.dev/en/)
[![Live Studio](https://img.shields.io/badge/Live_Studio-109_Systems_%2B_88_Motions-E4C441?style=for-the-badge&labelColor=111113)](https://screenbench.dev/studio/?lang=en)
[![npm version](https://img.shields.io/npm/v/screenbench?style=for-the-badge&color=2563EB&label=npm)](https://www.npmjs.com/package/screenbench)
[![MCP Tools](https://img.shields.io/badge/MCP_Tools-21_Native_Tools-7C3AED?style=for-the-badge)](https://screenbench.dev/en/guides/connect-mcp-claude-code-cursor.html)
[![Glama MCP Server](https://glama.ai/mcp/servers/xintu1314/screenbench/badges/score.svg)](https://glama.ai/mcp/servers/xintu1314/screenbench)
[![License: MIT](https://img.shields.io/badge/License-MIT-10B981?style=for-the-badge)](./LICENSE)

[**🌐 Official Site**](https://screenbench.dev/en/) · [**✨ Live Studio (109 Styles)**](https://screenbench.dev/studio/?lang=en) · [**⚡ 88 Micro-Motions**](https://screenbench.dev/en/motions/) · [**🎬 8 App Motion Suites**](https://screenbench.dev/en/app-motions/) · [**📖 Changelog**](https://screenbench.dev/en/changelog.html) · [**🇨🇳 简体中文文档**](./README.zh-CN.md)

<br />

<a href="https://screenbench.dev/studio/?lang=en">
  <img src="https://screenbench.dev/site/og-cover-en.png" width="880" alt="ScreenBench — Multi-Screen UI Design Systems & Local MCP Workbench" />
</a>

</div>

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-xintu1314-screenbench-fba8ca1c/badge.svg)](https://www.tensorblock.co/mcp/servers/github-xintu1314-screenbench-fba8ca1c)

---

## Table of Contents

- [Why ScreenBench?](#why-screenbench)
- [Pro Commercial Edition Showcases](#-pro-commercial-edition-showcases)
  - [Flagship Mobile Apps (66 Systems · 41 Pro)](#1--flagship-mobile-apps-66-systems--41-pro)
  - [SaaS Dashboards & PC Consoles (12 Systems · 9 Pro)](#2--saas-dashboards--pc-consoles-12-systems--9-pro)
  - [Interactive 3D Websites & 3D Data Screens (12 Systems · 8 Pro)](#3--interactive-3d-websites--3d-data-screens-12-systems--8-pro)
  - [Playable Mobile Game UI Kits (8 Pro Exclusive Systems)](#4--playable-mobile-game-ui-kits-8-pro-exclusive-systems)
  - [Wearables & Foldable iPhone Duo (11 Systems · 7 Pro)](#5--wearables--foldable-iphone-duo-11-systems--7-pro)
  - [88 Live Physics Micro-Motions & 8 Full-App Motion Suites](#6--88-live-physics-micro-motions--8-full-app-motion-suites)
- [How the MCP Closed Loop Works](#-how-the-mcp-closed-loop-works)
- [30-Second Quickstart](#-30-second-quickstart)
- [MCP Client Configuration](#-mcp-client-configuration)
- [Battle-Tested Agent Prompt Recipes](#-battle-tested-agent-prompt-recipes)
- [21 Built-in MCP Tools Reference](#-21-built-in-mcp-tools-reference)
- [CLI Command Reference](#-cli-command-reference)
- [Open-Core: Community Free (MIT) vs. ScreenBench Pro](#-open-core-community-free-mit-vs-screenbench-pro)
- [FAQ & Guides](#-faq--guides)

---

## Why ScreenBench?

When you prompt an AI coding agent for *"a clean modern app UI"*, screen 1 looks passable — and by screen 3 the border radii, surface contrast, typography scale, spacing rhythm, and navigation bars completely fall apart. Fixing one button requires taking screenshots, drawing red arrows, and re-explaining layout intent in chat.

**ScreenBench** eliminates **AI UI drift** at the architecture level by turning **109 multi-screen design systems**, **88 physics micro-motions**, and a **local Figma-like dual-viewport canvas** into **21 native MCP tools**:

- 🎨 **109 Cohesive Multi-Screen Design Systems (36 Free MIT + 73 Commercial Pro)** — Never single-screen mockups. Every system ships with 4–10 connected real HTML/CSS screens, structured `tokens.css`, typography/surface rules (`guide.md`), and bilingual EN/ZH support across **Mobile, SaaS Dashboards, 3D Websites, Playable Game UIs, Smartwatches, Foldable Duo, and 3D Data Screens**.
- ⚡ **88 Zero-Dependency Micro-Motions + 8 Playable Full-App Motion Packs** — Includes **14 WebGL2 Liquid Glass optical refraction shaders**, Dynamic Island morphing, Gaussian magnetic docks, tactile cocktail pouring, brushed titanium card reveals, and living glass terrarium interactions — ready to copy straight to your agent.
- 🖥️ **v0.2.10 Dual-Viewport Local Workbench (`:4310`)** — Supports both **Mobile (`390×844` titanium frames)** and **PC / Web / SaaS (`1280px` desktop viewports)** with real-time hot reload, trackpad pan/zoom, multi-project workspace switching, and full-page Playwright visual self-check (`screenshot_screen`).
- 🎯 **Press `C` to Click-to-Annotate Any DOM Element (Mobile & PC)** — Stop pasting 10 screenshots into chat. Press `C`, click or box-select any element on any live screen, leave a pin note, and let your agent call `get_feedback()` → patch exact selectors → `resolve_feedback()`.
- 📐 **1-Click Editable Figma Export & Instant LAN Mobile Preview** — Copy any studio screen straight into editable Figma layers, or scan the one-time-token QR code (`--lan`) to swipe through your AI-generated app on a physical iPhone over Wi-Fi.

---

## 📊 Reproducible Benchmark: 6-Screen UI Drift & WebGL2 Runtime

Don't take "zero AI slop" on faith. Clone this repo and run the zero-dependency structural audit (`node benchmarks/6-screen-finance-app/audit.mjs`) across all 12 screens of our **ClearLedger (`390×844`)** controlled benchmark ([full files & methodology →](./benchmarks/6-screen-finance-app/README.md)):

<p align="center">
  <a href="./benchmarks/6-screen-finance-app/README.md">
    <img src="./benchmarks/6-screen-finance-app/benchmark-compare.webp" alt="ClearLedger 6-Screen AI UI Consistency Benchmark" width="960" />
  </a>
</p>

| Metric (6 Screens · `390×844`) | Arm A · Prompt Only | Arm B · ScreenBench MCP |
| --- | ---: | ---: |
| Unique hardcoded hex colors in screens | `53` (`110` total refs) | **`0`** (`0` refs) |
| Design-token (`var(--*)`) compliance | `0%` (`0` refs) | **`100%`** (`51` refs) |
| Distinct backgrounds / nav heights / H1 sizes / font stacks | `6` / `5` / `6` / `6` | **`1` / `1` / `1` / `1`** |
| Per-screen inline CSS duplication | `7,213 B` (`0 B` shared) | **`1,441 B`** (`+ 5,189 B` shared) |

**WebGL2 Liquid Glass Telemetry ([`webgl2-results.json`](./benchmarks/6-screen-finance-app/webgl2-results.json)):** All 14 standalone optical shaders measure **`4.7–5.7 KB` gzipped** (`11.4–14.4 KB` raw, median `5.3 KB`), `0` external deps, `14/14` pool a **single** shared `WebGL2RenderingContext`, and held **`120.5` median FPS (`p95 = 9.3 ms`)** with **6 concurrent shaders** (`1,086` verified `gl.drawArrays` calls / 180 frames) on Apple M1 Pro Chrome 160 *(first-party desktop reference; community mobile & multi-model PRs welcome)*.

---

## 🏆 Pro Commercial Edition Showcases

> All previews below come directly from **ScreenBench Pro** commercial systems. Click any card to inspect its live multi-screen specs, or play with all **109 systems**, **88 micro-motions**, and **8 full-app motion suites** online at **[screenbench.dev/studio](https://screenbench.dev/studio/?lang=en)**.

### 1. 📱 Flagship Mobile Apps (`66 Systems · 41 Pro`)

Cohesive 4–10 screen commercial mobile flows spanning lifestyle, fintech, AI assistants, dining, wellness, and productivity — complete with real lighting, materials, and interactive transitions.

| [Twist · Cocktail Mixing (8p)](https://screenbench.dev/en/styles/twist.html) | [Mosslet · Glass Terrarium (6p)](https://screenbench.dev/en/styles/mosslet.html) | [Morrow · Editorial Planner (6p)](https://screenbench.dev/en/styles/morrow.html) | [Mellow Glass · Fresh Dining (4p)](https://screenbench.dev/en/styles/mellow-glass.html) |
| :---: | :---: | :---: | :---: |
| <a href="https://screenbench.dev/en/styles/twist.html"><img src="https://screenbench.dev/pro-previews/twist/01-mix-negroni.webp?v=bd7bab26" width="205" alt="Twist Pro Mobile App UI" /></a> | <a href="https://screenbench.dev/en/styles/mosslet.html"><img src="https://screenbench.dev/pro-previews/mosslet/01-builder.webp?v=06270e79" width="205" alt="Mosslet Pro Mobile App UI" /></a> | <a href="https://screenbench.dev/en/styles/morrow.html"><img src="https://screenbench.dev/pro-previews/morrow/01-today.webp?v=e7e27ea0" width="205" alt="Morrow Pro Mobile App UI" /></a> | <a href="https://screenbench.dev/en/styles/mellow-glass.html"><img src="https://screenbench.dev/pro-previews/mellow-glass/01-menu.webp?v=faf26392" width="205" alt="Mellow Glass Pro Mobile App UI" /></a> |
| **[Orbit · Night AI Agent (8p)](https://screenbench.dev/en/styles/orbit.html)** | **[Stillbill · Midnight Finance (6p)](https://screenbench.dev/en/styles/stillbill.html)** | **[Pawday · Pet Care & Stamps (6p)](https://screenbench.dev/en/styles/pawday.html)** | **[Fold · Digital Wardrobe (6p)](https://screenbench.dev/en/styles/fold.html)** |
| <a href="https://screenbench.dev/en/styles/orbit.html"><img src="https://screenbench.dev/pro-previews/orbit/01-ask.webp?v=1ac5ed63" width="205" alt="Orbit Pro AI Agent UI" /></a> | <a href="https://screenbench.dev/en/styles/stillbill.html"><img src="https://screenbench.dev/pro-previews/stillbill/01-overview.webp?v=deea75e6" width="205" alt="Stillbill Pro Finance UI" /></a> | <a href="https://screenbench.dev/en/styles/pawday.html"><img src="https://screenbench.dev/pro-previews/pawday/en/01-today.webp?v=86a56517" width="205" alt="Pawday Pro Pet Care UI" /></a> | <a href="https://screenbench.dev/en/styles/fold.html"><img src="https://screenbench.dev/pro-previews/fold/01-today.webp?v=c32ff743" width="205" alt="Fold Pro Wardrobe UI" /></a> |

---

### 2. 💻 SaaS Dashboards & PC Consoles (`12 Systems · 9 Pro`)

Production-grade **1280px desktop consoles** designed for high data density without visual clutter — GPU telemetry, sprint boards, agent workspaces, and agronomy analytics. Browse all at [SaaS Dashboard UI Catalog](https://screenbench.dev/en/styles/saas-dashboard-ui.html).

| [Aether · GPU Compute Cluster Console (4p)](https://screenbench.dev/en/styles/saas-aether.html) | [Forma Board · Product Sprint Workspace (4p)](https://screenbench.dev/en/styles/saas-forma.html) |
| :---: | :---: |
| <a href="https://screenbench.dev/en/styles/saas-aether.html"><img src="https://screenbench.dev/pro-previews/saas-aether/01-cluster-grid.webp?v=b6564974" width="430" alt="Aether Pro SaaS Dashboard UI" /></a> | <a href="https://screenbench.dev/en/styles/saas-forma.html"><img src="https://screenbench.dev/pro-previews/saas-forma/01-board.webp?v=8491540a" width="430" alt="Forma Board Pro SaaS UI" /></a> |
| **[Luma · Ambient AI Agent Workspace (4p)](https://screenbench.dev/en/styles/saas-luma.html)** | **[Meridian · Smart Greenhouse Telemetry (4p)](https://screenbench.dev/en/styles/saas-meridian.html)** |
| <a href="https://screenbench.dev/en/styles/saas-luma.html"><img src="https://screenbench.dev/pro-previews/saas-luma/01-new-chat.webp?v=a7ae0233" width="430" alt="Luma Pro AI Workspace UI" /></a> | <a href="https://screenbench.dev/en/styles/saas-meridian.html"><img src="https://screenbench.dev/pro-previews/saas-meridian/01-dynamics.webp?v=eb6d37fc" width="430" alt="Meridian Pro Agronomy Dashboard UI" /></a> |

---

### 3. 🌐 Interactive 3D Websites & 3D Data Screens (`12 Systems · 8 Pro`)

Award-style editorial landing pages, interactive 3D storytelling websites, and full-bleed real-time 3D digital twin command centers. Explore more at [Web UI & 3D Landing Pages](https://screenbench.dev/en/styles/web-ui.html).

| [Wander Notes 3D · Interactive Travel Journal](https://screenbench.dev/en/styles/web-wander-notes.html) | [Youpo Noodles · Sensory Culinary Flagship](https://screenbench.dev/en/styles/web-youpo.html) |
| :---: | :---: |
| <a href="https://screenbench.dev/en/styles/web-wander-notes.html"><img src="https://screenbench.dev/pro-previews/web-wander-notes/01-fullpage.webp?v=ba0ac3d6" width="430" alt="Wander Notes 3D Interactive Website" /></a> | <a href="https://screenbench.dev/en/styles/web-youpo.html"><img src="https://screenbench.dev/pro-previews/web-youpo/01-fullpage.webp?v=7" width="430" alt="Youpo Noodles Interactive Website" /></a> |
| **[After Hours · Creative Studio Portfolio](https://screenbench.dev/en/styles/web-after-hours.html)** | **[Hangzhou Smart Mobility · 3D Data Screen (3p)](https://screenbench.dev/en/styles/hangzhou-traffic.html)** |
| <a href="https://screenbench.dev/en/styles/web-after-hours.html"><img src="https://screenbench.dev/pro-previews/web-after-hours/01-fullpage.webp?v=5c26d4d6" width="430" alt="After Hours Creative Studio Site" /></a> | <a href="https://screenbench.dev/en/styles/hangzhou-traffic.html"><img src="https://screenbench.dev/pro-previews/hangzhou-traffic/en/01-overview.webp?v=55ba812e" width="430" alt="Hangzhou Traffic 3D Data Screen" /></a> |

---

### 4. 🎮 Playable Mobile Game UI Kits (`8 Pro Exclusive Systems`)

Complete playable casual & roguelike game UI flows — lobby, combat HUD, upgrades, shop, atlas, and victory screens — ready for H5 mini-games and mobile prototypes. Browse all at [Game UI Kits](https://screenbench.dev/en/styles/game-ui.html).

| [Zombie Harbor · Roguelike Tower Defense (6p)](https://screenbench.dev/en/styles/game-zombie-harbor.html) | [Catch Goose · Cozy Farmhouse Match-3 (8p)](https://screenbench.dev/en/styles/game-catch-goose.html) |
| :---: | :---: |
| <a href="https://screenbench.dev/en/styles/game-zombie-harbor.html"><img src="https://screenbench.dev/pro-previews/game-zombie-harbor/en/01-lobby.webp?v=18bd5087" width="430" alt="Zombie Harbor Pro Game UI" /></a> | <a href="https://screenbench.dev/en/styles/game-catch-goose.html"><img src="https://screenbench.dev/pro-previews/game-catch-goose/en/01-home.webp?v=00666320" width="430" alt="Catch Goose Pro Game UI" /></a> |
| **[Deep Sea Salvage · Otter Sub 07 (8p)](https://screenbench.dev/en/styles/game-deep-sea-salvage.html)** | **[Merge Puppy · Crown Bichon Merge (6p)](https://screenbench.dev/en/styles/game-merge-puppy.html)** |
| <a href="https://screenbench.dev/en/styles/game-deep-sea-salvage.html"><img src="https://screenbench.dev/pro-previews/game-deep-sea-salvage/en/01-lobby.webp?v=aaee08fc" width="430" alt="Deep Sea Salvage Pro Game UI" /></a> | <a href="https://screenbench.dev/en/styles/game-merge-puppy.html"><img src="https://screenbench.dev/pro-previews/game-merge-puppy/en/01-home.webp?v=6ab26a43" width="430" alt="Merge Puppy Pro Game UI" /></a> |

---

### 5. ⌚ Smartwatches & Foldable iPhone Duo (`11 Systems · 7 Pro`)

True-black OLED micro-screens for wearables and hinge-aware dual-pane layouts for foldables.

| [Lunar OLED · Moon Phase (4p)](https://screenbench.dev/en/styles/watch-lunar.html) | [Vinyl OLED · Turntable (4p)](https://screenbench.dev/en/styles/watch-vinyl.html) | [Ride OLED · Night Cycling (4p)](https://screenbench.dev/en/styles/watch-ride.html) | [Moment Duo · Polaroid Foldable (7p)](https://screenbench.dev/en/styles/fold-moment-duo.html) |
| :---: | :---: | :---: | :---: |
| <a href="https://screenbench.dev/en/styles/watch-lunar.html"><img src="https://screenbench.dev/pro-previews/watch-lunar/01-moonrise.webp?v=b50575df" width="195" alt="Lunar OLED Watch UI" /></a> | <a href="https://screenbench.dev/en/styles/watch-vinyl.html"><img src="https://screenbench.dev/pro-previews/watch-vinyl/01-now-playing.webp?v=f59824ea" width="195" alt="Vinyl OLED Watch UI" /></a> | <a href="https://screenbench.dev/en/styles/watch-ride.html"><img src="https://screenbench.dev/pro-previews/watch-ride/01-navigation.webp?v=ffaef920" width="195" alt="Ride OLED Watch UI" /></a> | <a href="https://screenbench.dev/en/styles/fold-moment-duo.html"><img src="https://screenbench.dev/pro-previews/fold-moment-duo/en/01-cover.webp?v=1a6e25cd" width="185" alt="Moment Duo Foldable UI" /></a> |

---

### 6. ⚡ 88 Live Physics Micro-Motions & 8 Full-App Motion Suites

Beyond static UI kits, ScreenBench includes **[88 zero-dependency CSS & WebGL2 micro-motions](https://screenbench.dev/en/motions/)** (including **14 real-time WebGL2 Liquid Glass refraction shaders**, Dynamic Island morphing, Gaussian magnetic docks, tactile dials, and AI thinking pills) plus **[8 Playable Full-App Motion Packs](https://screenbench.dev/en/app-motions/)** you can click through directly in your browser and copy as AI implementation prompts:

| Full-App Motion Pack (Pro) | Screens / Stages | Signature Interaction Craft | Live Demo |
| :--- | :---: | :--- | :---: |
| **Twist · Artisanal Cocktail Mixing** | `8 Screens` | Empty crystal glassware → real-time studio jigger pour → ice & garnish reveal | [Play Live →](https://screenbench.dev/en/app-motions/) |
| **Obsidian · Brushed Titanium Pass** | `5 Stages` | Minimalist white-stage metallic card issuance & specular sweep | [Play Live →](https://screenbench.dev/en/app-motions/) |
| **AI Spark · Molten Creation Engine** | `5 Stages` | Dark-stage molten sphere ignition & generative burst choreography | [Play Live →](https://screenbench.dev/en/app-motions/) |
| **Mosslet · Living Glass Terrarium** | `6 Screens` | Direct-manipulation soil layering, moss placement & glass misting | [Play Live →](https://screenbench.dev/en/app-motions/) |
| **Perler Studio · Cozy Bead Craft** | `4 Screens` | Interactive 48-color pegboard placement & ironing craft loop | [Play Live →](https://screenbench.dev/en/app-motions/) |
| **Morrow · Liquid Daily Planner** | `6 Screens` | Soft editorial timeline transitions & fluid focus morphs | [Play Live →](https://screenbench.dev/en/app-motions/) |
| **Orbit · Night-Mode AI Assistant** | `8 Screens` | Voice orb pulse, streaming thought pills & multi-step task cards | [Play Live →](https://screenbench.dev/en/app-motions/) |
| **Stillbill · Midnight Receipt Ledger** | `6 Screens` | Crisp receipt scan choreography & dark-mode micro-feedback | [Play Live →](https://screenbench.dev/en/app-motions/) |

---

## 🔄 How the MCP Closed Loop Works

```mermaid
flowchart LR
    A["1. Agent calls<br/>get_design_context()"] --> B["Reads active tokens.css,<br/>guide.md & reference screens"]
    B --> C["2. Agent calls<br/>write_screen()"]
    C --> D["Live Local Workbench (:4310)<br/>390px Mobile & 1280px PC"]
    D --> E["3. You press C & click<br/>any DOM element to pin note"]
    E --> F["4. Agent calls get_feedback()<br/>→ patches exact DOM → resolve_feedback()"]
    F --> D
    D --> G["5. Ship: 1-Click Figma Export /<br/>LAN iPhone QR / Cloud Share"]
```

1. **Ground the Agent First** — Your agent calls `get_design_context()` before writing code, loading the exact CSS variables, spacing rhythm, typography scale, and reference multi-screen HTML of your selected design system.
2. **Watch Screens Materialize Side-by-Side** — Every `write_screen()` call hot-reloads onto your local canvas at `http://localhost:4310/#project` (automatically switching between **390×844 iPhone frames** and **1280px PC/Web viewports** based on project platform).
3. **Click-to-Annotate Instead of Screenshot Ping-Pong** — Press `C` inside the workbench (works on both Mobile and PC pages!), click or box-select any DOM node, write *"tighten card padding and raise contrast on secondary price"*, and tell your agent to fix annotations.
4. **Visual Self-Verification & Ship** — Agents can inspect their own output via `screenshot_screen()`, extract reusable modules via `save_component()`, sync live review links via `sync_cloud_project()`, or let you export straight to Figma.

---

## ⚡ 30-Second Quickstart

**Requirements:** Node.js `>= 20`

### Step 1: Zero-Install Auto Setup (Recommended)

Run inside any project folder — automatically detects and configures **Claude Code, Cursor, Codex, Windsurf, or Antigravity**:

```bash
npx -y screenbench@latest setup --dir ./design
```

Or install globally so `screenbench` is available everywhere:

```bash
npm i -g screenbench
screenbench setup --dir ./design
```

### Step 2: Launch the Local Visual Workbench

```bash
screenbench serve --dir ./design
# Opens http://localhost:4310/#project (localhost-only by default)
```

> Want to test on your real phone over Wi-Fi? Pass `--lan` to enable a one-time-token QR code:
> ```bash
> screenbench serve --dir ./design --lan
> ```

### Step 3: Unlock Pro Offline (Optional — For Pro Members)

```bash
screenbench activate <YOUR-SCREENBENCH-PRO-KEY>
```

Your key downloads and unlocks all **73 Commercial Pro Design Systems** and **80 Pro Micro-Motions** into `~/.appbench/pro/` so your local MCP server feeds Pro tokens and reference flows directly to Claude Code, Cursor, or Codex offline.

---

## 🔌 MCP Client Configuration

`screenbench setup` writes these configs automatically. Prefer manual setup? Expand your client below:

<details>
<summary><b>Claude Code (CLI one-liner or <code>.mcp.json</code>)</b></summary>

```bash
claude mcp add screenbench -- npx -y screenbench@latest mcp --dir ./design
```

Or add to `.mcp.json` in your project root:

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
<summary><b>Cursor (<code>.cursor/mcp.json</code> or <code>~/.cursor/mcp.json</code>)</b></summary>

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
<summary><b>OpenAI Codex (<code>~/.codex/config.toml</code>)</b></summary>

```toml
[mcp_servers.screenbench]
command = "npx"
args = ["-y", "screenbench@latest", "mcp", "--dir", "./design"]
```
</details>

<details>
<summary><b>Windsurf / Antigravity / Claude Desktop (JSON)</b></summary>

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

## 💡 Battle-Tested Agent Prompt Recipes

**1. Generate a Cohesive 5-Screen Mobile App Flow**
```text
Call get_design_context first to inspect the active ScreenBench design tokens, layout rules, and reference screens. Then build a 5-screen mobile habit-tracker flow in design/ (01-today.html through 05-profile.html) matching the exact border radii, surface hierarchy, and tab bar. Call open_workbench when finished.
```

**2. Build a 1280px PC SaaS Dashboard with Click-to-Annotate Support**
```text
Create a new ScreenBench project with create_project(name="pulse-ops", platform="pc"), pick a clean dashboard style via set_style, call get_design_context, and generate 3 cohesive 1280px desktop screens (Overview, Workflows, Billing) using write_screen. Open the workbench so I can press C to annotate elements.
```

**3. Fix Your Press-`C` Canvas Annotations Automatically**
```text
Call get_feedback to read all unresolved DOM annotations I pinned on the ScreenBench canvas, inspect each target screen with read_screen, apply the exact visual fixes with write_screen, and mark each item done via resolve_feedback.
```

**4. Reuse Shared Navigation & Cards Across Every Screen**
```text
Extract the bottom tab bar and KPI card into reusable templates with save_component (using {{title}} and {{value}} placeholders), then reference them across all screens so future edits stay 100% consistent.
```

---

## 🛠️ 21 Built-in MCP Tools Reference

ScreenBench exposes **21 typed stdio MCP tools** (plus interactive MCP App UI support):

| Category | Tool Name | What It Does |
| :--- | :--- | :--- |
| **Design Context & Styles** | `get_design_context` | **Start here.** Returns active project metadata, full style `guide.md`, `tokens.css`, reference showcase HTML, design rules, workbench URL, and open annotations. |
| | `list_styles` | Lists all installed free and activated Pro design systems with categories & platform tags. |
| | `set_style` | Switches the active project's visual design system (mobile, SaaS, web, watch, foldable, game). |
| **Multi-Screen Canvas** | `list_screens` | Lists all screens in the active project in display order. |
| | `read_screen` | Reads the HTML source of a specific screen before targeted edits. |
| | `write_screen` | Creates or updates a Mobile (`390px`) or PC/Web/SaaS (`1280px`) screen with automatic Press-`C` DOM annotation injection & instant hot reload. |
| | `delete_screen` | Removes a screen from the active project. |
| | `open_workbench` | Opens the local multi-screen workbench (`http://localhost:4310`) in your browser. |
| | `screenshot_screen` | Renders any screen at its exact project viewport (`390×844`, `1280×946`, `1280×800`, or `1280×720`) via Playwright so the agent can visually self-QA. |
| **Multi-Project & Cloud** | `list_projects` | Lists all managed local prototype workspaces, active styles, and screen counts. |
| | `create_project` | Spins up an isolated Mobile, PC/SaaS, Web, or Data Screen workspace and switches the canvas automatically. |
| | `switch_project` | Switches the active workspace and live browser canvas by project name or directory path. |
| | `sync_cloud_project` | Pushes the active multi-screen prototype to your personal ScreenBench Cloud Space and returns a no-login shareable review link. |
| **Press-`C` DOM Feedback** | `get_feedback` | Reads every pinned DOM element annotation (screen, exact CSS selector, bounding box, user note). |
| | `resolve_feedback` | Marks an annotation resolved with an optional summary message visible on the canvas. |
| **Components & Rules** | `list_components` | Lists reusable components stored in `design/components/`. |
| | `read_component` | Inspects a component's HTML/CSS and `{{prop \| default}}` template variables. |
| | `save_component` | Saves a reusable UI block into `design/components/` for `<ab-comp name="...">` inclusion. |
| | `delete_component` | Deletes a saved custom component. |
| | `update_project_rules` | Updates project-level `design/rules.md` and brand overrides in `design/tokens.css`. |
| **Visual Media** | `search_images` | Searches curated high-resolution photography by concise English keywords to populate realistic UI cards (no broken placeholders). |

---

## 💻 CLI Command Reference

```bash
screenbench setup [agent] [--dir ./design]     # Auto-configure claude | cursor | codex | antigravity | windsurf | all
screenbench serve [--dir ./design] [--port 4310] [--lan]
                                               # Start local dual-viewport visual workbench (default 127.0.0.1)
screenbench mcp   [--dir ./design] [--port 4310]
                                               # Start stdio MCP server (auto-starts workbench in background)
screenbench context [--dir ./design] [--style <id>]
                                               # Print full design context (tokens + guide + reference screens)
screenbench projects                           # List all local workspaces & active project
screenbench styles                             # List all installed UI design systems
screenbench update                             # Upgrade CLI to latest npm release (auto-syncs Pro bundle if activated)
screenbench login    <SBSYNC-TOKEN>            # Bind ScreenBench Cloud Space sync token
screenbench activate <SCREENBENCH-PRO-KEY>     # Download & unlock all 73 Pro commercial systems + 80 Pro motions
screenbench install  <screenbench-pro.tar.gz>  # Install an offline Pro bundle into ~/.appbench/pro/
```

---

## 📦 Open-Core: Community Free (MIT) vs. ScreenBench Pro

ScreenBench follows a **local-first Open-Core model**: the entire MCP server, local dual-viewport workbench, Press-`C` annotation engine, and **36 full multi-screen design systems** are 100% free and MIT open source forever. Upgrading to **Pro** unlocks the complete commercial flagship studio with a single one-time payment — **zero subscriptions**.

| Capability | Community Free (MIT) | ScreenBench Pro (Commercial) |
| :--- | :---: | :---: |
| **Local Visual Workbench (`390px` Mobile + `1280px` PC)** | ✅ Forever Free | ✅ Included |
| **All 21 Native MCP Tools & Press-`C` DOM Annotation** | ✅ Forever Free | ✅ Included |
| **LAN Real-Device QR Preview & Playwright `screenshot_screen`** | ✅ Forever Free | ✅ Included |
| **Multi-Screen UI Design Systems** | **36 Free MIT Systems** | **All 109 Systems (+73 Flagship Commercial Pro)** |
| **Device Coverage** | Mobile, Web, SaaS, Watch, Foldable | **+ All 8 Playable Game UI Kits & 3D Data Screen** |
| **Zero-Dependency Physics Micro-Motions** | **8 Free Motions** | **All 88 Motions (incl. 14 WebGL2 Liquid Glass)** |
| **Playable Full-App Interactive Motion Suites** | Online Preview | **All 8 Complete Packs (Twist, Obsidian, Mosslet, etc.)** |
| **1-Click Editable Figma Layer Export** | Free Styles | **All 109 Styles & Screens** |
| **Cloud Project Sync & Public Review Links** | **1 Cloud Project** | **20 Cloud Projects** |
| **Commercial License & Future Drops** | MIT (Free Systems) | **Commercial Rights + Lifetime Updates** |
| **Pricing** | **Free / Open Source** | **One-Time Buyout ($14.90 / ¥99)** · [Get Pro →](https://screenbench.dev/en/#pricing) |

---

## ❓ FAQ & Guides

<details>
<summary><b>Does ScreenBench upload my local project files or send telemetry?</b></summary>

No. By default `screenbench serve` and `screenbench mcp` bind strictly to `127.0.0.1` (localhost-only) with zero telemetry. Your HTML/CSS screens never leave your machine unless you explicitly call `sync_cloud_project` or pass `--lan` (which protects local Wi-Fi previews with a one-time session token).
</details>

<details>
<summary><b>How do I use ScreenBench with PC / SaaS Dashboards vs. Mobile Apps?</b></summary>

Pass `platform: "pc"` (or `"web"` / `"datascreen"`) when calling `create_project`, or drop full `<!doctype html>` desktop screens via `write_screen`. The local workbench automatically switches to a **1280px PC viewport** and still injects the **Press-`C` click-to-annotate & box-select DOM inspector**. Read the full guide: [Click-to-Annotate PC & Mobile UIs in MCP](https://screenbench.dev/en/guides/click-to-annotate-pc-mobile-ui-mcp.html).
</details>

<details>
<summary><b>Do I need to install anything to try the 109 styles and 88 motions?</b></summary>

Not at all. You can browse, click through live screens, copy AI prompts, and test all 88 micro-motions + 8 app motion suites directly in your browser at [screenbench.dev/studio](https://screenbench.dev/studio/?lang=en).
</details>

### Inspect & Try Online on Glama

Browse ScreenBench's 21 MCP tools, verify its quality score, or test the server interactively before installing using [Glama MCP Inspector](https://glama.ai/mcp/inspector):

<a href="https://glama.ai/mcp/servers/xintu1314/screenbench">
  <img width="380" height="200" src="https://glama.ai/mcp/servers/xintu1314/screenbench/badge" alt="ScreenBench MCP server on Glama" />
</a>

### Deep-Dive Guides & Resources

- 🌐 **Website & Style Catalog**: [https://screenbench.dev/en/](https://screenbench.dev/en/)
- ✨ **Interactive Web Studio**: [https://screenbench.dev/studio/?lang=en](https://screenbench.dev/studio/?lang=en)
- ⚡ **88 Micro-Interactions Lab**: [https://screenbench.dev/en/motions/](https://screenbench.dev/en/motions/)
- 🎬 **8 Playable Full-App Motions**: [https://screenbench.dev/en/app-motions/](https://screenbench.dev/en/app-motions/)
- 📘 **Guide — Connect MCP to Claude Code, Cursor & Codex**: [Read Guide](https://screenbench.dev/en/guides/connect-mcp-claude-code-cursor.html)
- 📘 **Guide — Press `C` Click-to-Annotate for Mobile & 1280px PC UI**: [Read Guide](https://screenbench.dev/en/guides/click-to-annotate-pc-mobile-ui-mcp.html)
- 📦 **npm Package**: [https://www.npmjs.com/package/screenbench](https://www.npmjs.com/package/screenbench)
- 𝕏 **Updates & Motion Drops**: [@DZhao63405](https://x.com/DZhao63405)

---

## License

MIT © [ScreenBench](https://screenbench.dev)
