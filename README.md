<div align="center">

<img src="https://screenbench.dev/site/logo.svg" width="76" height="76" alt="ScreenBench Logo" />

# ScreenBench

**Multi-Screen UI Design Systems & Local MCP Visual Workbench for AI Coding Agents**

Stop getting generic purple-gradient AI templates. Give **Claude Code**, **Cursor**, **Codex**, and **Antigravity** real multi-screen design tokens, reference flows, spring micro-motions, and click-to-annotate DOM feedback.

[![Website](https://img.shields.io/badge/Website-screenbench.dev-111113?style=for-the-badge&logoColor=white)](https://screenbench.dev/en/)
[![Live Studio](https://img.shields.io/badge/Live_Studio-68_Styles_%26_50_Motions-E4C441?style=for-the-badge&labelColor=111113)](https://screenbench.dev/studio/?lang=en)
[![npm version](https://img.shields.io/npm/v/screenbench?style=for-the-badge&color=2563EB&label=npm)](https://www.npmjs.com/package/screenbench)
[![License: MIT](https://img.shields.io/badge/License-MIT-10B981?style=for-the-badge)](./LICENSE)

[**🌐 English Site (screenbench.dev/en)**](https://screenbench.dev/en/) · [**✨ Live Studio (68 Styles + 50 Motions)**](https://screenbench.dev/studio/?lang=en) · [**📚 Style Catalog**](https://screenbench.dev/en/styles/) · [**🇨🇳 简体中文文档**](./README.zh-CN.md)

</div>

---

## Why ScreenBench?

When you ask an AI agent for *"a clean modern app UI"*, screen 1 looks passable — and by screen 3 the border radii, colors, typography hierarchy, and tab bars fall apart.

**ScreenBench** fixes AI UI drift at the architecture level by turning curated design systems and a live multi-screen iPhone canvas into **18 native MCP tools**:

- 🎨 **29 Free Multi-Screen Design Systems** included out of the box (4–14 cohesive screens per style across Mobile Apps, Websites, Foldable Duo, Smartwatch, SaaS Dashboards, and 3D Data Screens + `tokens.css` + `guide.md`), plus [39 Commercial Pro Systems](https://screenbench.dev/studio/?lang=en).
- ⚡ **50 Live Physics Micro-Motions (14 WebGL2 Liquid Glass)** — Zero-dependency optical refraction shaders, Dynamic Island morphing, Gaussian magnetic dock, AI thought pill, plus **3 Full-App Interactive Motion Packs (20 live screens)**.
- 🖼️ **Local Figma-Like Multi-Screen Canvas (`:4310`)** — Watch your agent write `design/*.html` side-by-side in real time with trackpad pan/zoom, light/dark titanium frames, and multi-project switching.
- 🎯 **Press `C` to Click-to-Annotate Any DOM Element** — Stop pasting 10 screenshots into chat. Click any button or card on the canvas, leave a note, and tell your agent to call `get_feedback()`.
- 📱 **Instant LAN Mobile Preview** — Scan the built-in QR code to test your AI-generated flow on a real iPhone over Wi-Fi.

---

## Visual Preview (Included Free Styles)

> Explore all **68 multi-screen UI systems**, **50 interactive micro-motions (14 WebGL2 Liquid Glass)** & **3 full-app motion packs** live at **[screenbench.dev/studio](https://screenbench.dev/studio/?lang=en)**.

| Waylight Mist | Aurora Sleep | Frosted Pocket | Color Bento |
| :---: | :---: | :---: | :---: |
| <img src="https://screenbench.dev/free-previews/waylight.webp" width="200" alt="Waylight Mist" /> | <img src="https://screenbench.dev/free-previews/aurora.webp" width="200" alt="Aurora Sleep" /> | <img src="https://screenbench.dev/free-previews/paper.webp" width="200" alt="Frosted Pocket" /> | <img src="https://screenbench.dev/free-previews/bento.webp" width="200" alt="Color Bento" /> |
| **Crystal Travel** | **Porcelain Craft** | **PureAI Agent** | **Soft Aura** |
| <img src="https://screenbench.dev/free-previews/crystal.webp" width="200" alt="Crystal Travel" /> | <img src="https://screenbench.dev/free-previews/porcelain.webp" width="200" alt="Porcelain Craft" /> | <img src="https://screenbench.dev/free-previews/pureai.webp" width="200" alt="PureAI Agent" /> | <img src="https://screenbench.dev/free-previews/calm.webp" width="200" alt="Soft Aura" /> |

---

## 30-Second Quickstart

### 1. Zero-Install Setup (Recommended, No `sudo` Needed)

Run inside your project directory:

```bash
# Auto-detect & configure Claude Code, Cursor, Codex, Windsurf, or Antigravity
npx -y screenbench@latest setup --dir ./design
```

Or install globally:

```bash
npm i -g screenbench
screenbench setup --dir ./design
```

### 3. Launch the Local Multi-Screen Workbench

```bash
screenbench serve --dir ./design
# Opens http://localhost:4310/#project
```

### 4. Prompt Your Agent

```text
Call get_design_context first to read the active ScreenBench design tokens and reference screens, then design a 4-screen mobile app flow into design/ and call open_workbench when ready.
```

---

## Manual MCP Configuration

<details>
<summary><b>Claude Code / Cursor / Windsurf / Antigravity (JSON)</b></summary>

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

<details>
<summary><b>OpenAI Codex (<code>~/.codex/config.toml</code>)</b></summary>

```toml
[mcp_servers.screenbench]
command = "screenbench"
args = ["mcp", "--dir", "./design"]
```
</details>

---

## 18 Built-in MCP Tools

| Category | MCP Tools |
| :--- | :--- |
| **Design Context & Styles** | `get_design_context`, `list_styles`, `set_style`, `open_studio` |
| **Multi-Screen Canvas** | `list_screens`, `read_screen`, `write_screen`, `delete_screen`, `screenshot_screen`, `open_workbench` |
| **Multi-Project Workspace** | `list_projects`, `create_project`, `switch_project`, `sync_cloud_project` |
| **Annotations & System** | `get_feedback`, `resolve_feedback`, `update_project_rules`, `list_components`, `save_component` |

---

## CLI Reference

```bash
screenbench setup [agent] [--dir ./design]   # Register MCP server for your AI agent
screenbench serve [--dir ./design]           # Launch local visual workbench (:4310)
screenbench mcp   [--dir ./design]           # Start stdio MCP server
screenbench projects                         # List & inspect managed local projects
screenbench styles                           # List all installed UI design systems
screenbench update                           # Upgrade CLI to latest npm release
screenbench activate <PRO-KEY>               # Unlock all 39 Pro commercial styles & 42 Pro motions offline
```

---

## Open-Core: Community Free vs. ScreenBench Pro

| Feature | Community Free (MIT) | ScreenBench Pro |
| :--- | :--- | :--- |
| **Local Visual Workbench & 18 MCP Tools** | ✅ Included forever | ✅ Included forever |
| **Click-to-Annotate (`C`) & Mobile QR** | ✅ Included | ✅ Included |
| **Cloud Project Sync & Live Share** | **1 Cloud Project** | **20 Cloud Projects** |
| **Multi-Screen UI Design Systems** | **29 Free Systems** | **All 68 Systems (+39 Flagship Commercial Pro)** |
| **Native Physics Micro-Motions** | **8 Free Motions** | **All 50 Motions (14 WebGL2 Liquid Glass) + 3 Full-App Motion Packs** |
| **Pricing** | **Free / Open Source** | **One-Time Buyout ($14.90 / ¥99)** at [**screenbench.dev**](https://screenbench.dev/#pricing) |

---

## Links & Community

- 🌐 **Website & Docs**: [https://screenbench.dev](https://screenbench.dev)
- ✨ **Interactive Web Studio**: [https://screenbench.dev/studio/](https://screenbench.dev/studio/)
- 📦 **npm Package**: [https://www.npmjs.com/package/screenbench](https://www.npmjs.com/package/screenbench)
- 𝕏 **X (Twitter)**: [@DZhao63405](https://x.com/DZhao63405)

## License

MIT © [ScreenBench](https://screenbench.dev)
