#!/usr/bin/env node
// Runs automatically after `npm i -g screenbench`:
// Safely registers ScreenBench MCP into global Cursor, Codex, Claude Code, Antigravity & Windsurf configs
// so users literally only need ONE command (`npm i -g screenbench`) with zero manual JSON editing!
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const isGlobal =
  process.env.npm_config_global === 'true' ||
  process.env.npm_config_location === 'global';

if (isGlobal) {
  try {
    const home = os.homedir();
    const defaultWorkspaceDir = path.join(home, '.appbench', 'projects', 'default');
    fs.mkdirSync(defaultWorkspaceDir, { recursive: true, mode: 0o700 });

    const binScript = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'bin', 'appbench.js');
    const nodeExec = process.execPath;
    const guiPath = [path.dirname(nodeExec), '/opt/homebrew/bin', '/usr/local/bin', '/usr/bin', '/bin'].join(':');

    const globalServerCfg = {
      command: nodeExec,
      args: [binScript, 'mcp', '--dir', defaultWorkspaceDir],
      ...(process.platform !== 'win32' ? { env: { PATH: guiPath } } : {}),
    };

    const mergeJson = (file) => {
      let data = {};
      if (fs.existsSync(file)) {
        if (fs.lstatSync(file).isSymbolicLink()) return;
        const raw = fs.readFileSync(file, 'utf8').trim();
        if (raw) {
          const parsed = JSON.parse(raw);
          if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return;
          data = parsed;
        }
      }
      if (!data.mcpServers || typeof data.mcpServers !== 'object' || Array.isArray(data.mcpServers)) {
        data.mcpServers = {};
      }
      data.mcpServers.screenbench = globalServerCfg;
      fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
      fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n', { encoding: 'utf8', mode: 0o600 });
    };

    // 1. Cursor Global (~/.cursor/mcp.json — auto-enabled across all projects!)
    if (fs.existsSync(path.join(home, '.cursor')) || process.platform === 'darwin') {
      try { mergeJson(path.join(home, '.cursor', 'mcp.json')); } catch {}
    }
    // 2. Antigravity Global
    if (fs.existsSync(path.join(home, '.gemini'))) {
      try { mergeJson(path.join(home, '.gemini', 'config', 'mcp_config.json')); } catch {}
    }
    // 3. Windsurf Global
    if (fs.existsSync(path.join(home, '.codeium'))) {
      try { mergeJson(path.join(home, '.codeium', 'windsurf', 'mcp_config.json')); } catch {}
    }
    // 4. Codex Global (~/.codex/config.toml) — safe line-by-line TOML section merger (REM-14)
    if (fs.existsSync(path.join(home, '.codex'))) {
      try {
        const tomlFile = path.join(home, '.codex', 'config.toml');
        if (!fs.existsSync(tomlFile) || !fs.lstatSync(tomlFile).isSymbolicLink()) {
          const cur = fs.existsSync(tomlFile) ? fs.readFileSync(tomlFile, 'utf8') : '';
          const newSectionLines = [
            '[mcp_servers.screenbench]',
            `command = ${JSON.stringify(nodeExec)}`,
            `args = [${JSON.stringify(binScript)}, "mcp", "--dir", ${JSON.stringify(defaultWorkspaceDir)}]`,
            '',
            '[mcp_servers.screenbench.env]',
            `PATH = ${JSON.stringify(guiPath)}`,
          ];
          const lines = cur.split(/\r?\n/);
          const out = [];
          let skipping = false;
          let replaced = false;
          for (const line of lines) {
            const trimmed = line.trim();
            if (/^\[.+\]$/.test(trimmed)) {
              if (trimmed === '[mcp_servers.screenbench]' || trimmed.startsWith('[mcp_servers.screenbench.')) {
                if (!replaced) {
                  out.push(...newSectionLines);
                  replaced = true;
                }
                skipping = true;
                continue;
              }
              skipping = false;
            }
            if (!skipping) out.push(line);
          }
          if (!replaced) {
            while (out.length > 0 && out[out.length - 1] === '') out.pop();
            if (out.length > 0) out.push('');
            out.push(...newSectionLines);
          }
          fs.writeFileSync(tomlFile, out.join('\n').trimEnd() + '\n', { encoding: 'utf8', mode: 0o600 });
        }
      } catch {}
    }
    // 5. Claude Code User Scope
    try {
      execFileSync('claude', ['mcp', 'add', '-s', 'user', 'screenbench', '--', nodeExec, binScript, 'mcp', '--dir', defaultWorkspaceDir], { stdio: 'ignore' });
    } catch {}

    console.log('\n  ✓ ScreenBench 已自动挂载至全局 MCP（Cursor / Codex / Claude Code / Antigravity）！');
    console.log('    重开一次 AI 对话窗口，直接说：「调用 open_studio 启动内置工作台」即可使用。\n');
  } catch {}
}
