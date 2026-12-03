import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { assertSafeProjectDir } from './project.js';

function resolveBinPath() {
  try {
    const cmd = process.platform === 'win32' ? 'where' : 'which';
    const out = execFileSync(cmd, ['screenbench'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
      .split(/\r?\n/)[0]
      .trim();
    if (out && fs.existsSync(out)) return out;
  } catch {}
  return 'screenbench';
}

function buildGuiEnv() {
  if (process.platform === 'win32') return undefined;
  const parts = new Set([
    path.dirname(process.execPath),
    '/opt/homebrew/bin',
    '/usr/local/bin',
    '/usr/bin',
    '/bin',
  ]);
  return { PATH: [...parts].filter(Boolean).join(':') };
}

function mergeJsonMcp(filePath, entryName, serverCfg, { restrictMode = false } = {}) {
  let data = {};
  if (fs.existsSync(filePath)) {
    if (fs.lstatSync(filePath).isSymbolicLink()) {
      throw new Error(`配置文件 ${filePath} 是符号链接，出于安全考虑已跳过自动写入`);
    }
    const raw = fs.readFileSync(filePath, 'utf8').trim();
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          throw new Error('Root JSON value must be an object');
        }
        data = parsed;
      } catch (err) {
        throw new Error(`配置文件 ${filePath} 包含非标准 JSON，已中止自动覆盖以保护原有配置：${err.message}`);
      }
    }
  }
  if (!data.mcpServers || typeof data.mcpServers !== 'object' || Array.isArray(data.mcpServers)) {
    data.mcpServers = {};
  }
  data.mcpServers[entryName] = serverCfg;
  fs.mkdirSync(path.dirname(filePath), restrictMode ? { recursive: true, mode: 0o700 } : { recursive: true });
  const writeOpts = restrictMode ? { encoding: 'utf8', mode: 0o600 } : 'utf8';
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + '\n', writeOpts);
}

/** Line-by-line TOML section merger — avoids invalid JS `\z` regex bug and preserves all other sections intact (REM-14). */
function mergeCodexToml(filePath, absDir, binCmd, guiEnv) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true, mode: 0o700 });
  if (fs.existsSync(filePath) && fs.lstatSync(filePath).isSymbolicLink()) {
    throw new Error(`配置文件 ${filePath} 是符号链接，出于安全考虑已跳过自动写入`);
  }
  const cur = fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : '';
  const newSectionLines = [
    '[mcp_servers.screenbench]',
    `command = ${JSON.stringify(binCmd)}`,
    `args = ["mcp", "--dir", ${JSON.stringify(absDir)}]`,
  ];
  if (guiEnv?.PATH) {
    newSectionLines.push('', '[mcp_servers.screenbench.env]', `PATH = ${JSON.stringify(guiEnv.PATH)}`);
  }

  const lines = cur.split(/\r?\n/);
  const out = [];
  let skipping = false;
  let replaced = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (/^\[.+\]$/.test(trimmed)) {
      const isSbSection =
        trimmed === '[mcp_servers.screenbench]' || trimmed.startsWith('[mcp_servers.screenbench.');
      if (isSbSection) {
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

  const finalToml = out.join('\n').trimEnd() + '\n';
  fs.writeFileSync(filePath, finalToml, { encoding: 'utf8', mode: 0o600 });
}

export function runSetup({ target = 'all', dirArg = './design' } = {}) {
  const home = os.homedir();
  const norm = String(target || 'all').toLowerCase().trim();
  const relOrAbsDir = dirArg || './design';
  const absDir = assertSafeProjectDir(path.resolve(relOrAbsDir));
  const binCmd = resolveBinPath();
  const guiEnv = buildGuiEnv();

  const projCfg = {
    command: binCmd,
    args: ['mcp', '--dir', relOrAbsDir],
    ...(guiEnv ? { env: guiEnv } : {}),
  };
  const globalCfg = {
    command: binCmd,
    args: ['mcp', '--dir', absDir],
    ...(guiEnv ? { env: guiEnv } : {}),
  };

  const safeRun = (label, fn) => {
    try {
      fn();
    } catch (err) {
      console.error(`  ⚠ ${label} 配置跳过：${err?.message || err}`);
    }
  };

  const setupCursor = () =>
    safeRun('Cursor', () => {
      const globalCursorFile = path.join(home, '.cursor', 'mcp.json');
      mergeJsonMcp(globalCursorFile, 'screenbench', globalCfg, { restrictMode: true });
      const projFile = path.resolve('.cursor', 'mcp.json');
      mergeJsonMcp(projFile, 'screenbench', projCfg);
      console.log(`  ✓ Cursor 全局与项目配置已自动写入: ${globalCursorFile}（请在 Cursor Settings -> MCP 确认绿灯开启并新开对话）`);
    });

  const setupAntigravity = () =>
    safeRun('Antigravity', () => {
      const agyFile = path.join(home, '.gemini', 'config', 'mcp_config.json');
      mergeJsonMcp(agyFile, 'screenbench', globalCfg, { restrictMode: true });
      console.log(`  ✓ Antigravity 已自动接入: ${agyFile}`);
    });

  const setupWindsurf = () =>
    safeRun('Windsurf', () => {
      const wsFile = path.join(home, '.codeium', 'windsurf', 'mcp_config.json');
      mergeJsonMcp(wsFile, 'screenbench', globalCfg, { restrictMode: true });
      console.log(`  ✓ Windsurf 已自动接入: ${wsFile}`);
    });

  const setupClaude = () =>
    safeRun('Claude Code', () => {
      try {
        execFileSync('claude', ['mcp', 'add', 'screenbench', '--', binCmd, 'mcp', '--dir', relOrAbsDir], {
          stdio: 'ignore',
        });
        console.log('  ✓ Claude Code 已通过 claude mcp add 自动挂载');
      } catch {
        const mcpJson = path.resolve('.mcp.json');
        mergeJsonMcp(mcpJson, 'screenbench', projCfg);
        console.log(`  ✓ Claude Code 已自动写入项目配置: ${mcpJson}`);
      }
    });

  const setupCodex = () =>
    safeRun('Codex', () => {
      const tomlFile = path.join(home, '.codex', 'config.toml');
      mergeCodexToml(tomlFile, absDir, binCmd, guiEnv);
      console.log(`  ✓ Codex 已自动写入全局配置: ${tomlFile}`);
    });

  console.log('\n  ScreenBench Agent 自动接入向导\n');

  if (norm === 'cursor') {
    setupCursor();
  } else if (norm === 'antigravity' || norm === 'agy') {
    setupAntigravity();
  } else if (norm === 'claude' || norm === 'claude-code') {
    setupClaude();
  } else if (norm === 'codex') {
    setupCodex();
  } else if (norm === 'windsurf' || norm === 'trae') {
    setupWindsurf();
  } else if (norm === 'all' || !norm) {
    setupCursor();
    if (fs.existsSync(path.join(home, '.gemini'))) setupAntigravity();
    if (fs.existsSync(path.join(home, '.codex'))) setupCodex();
    setupClaude();
    if (fs.existsSync(path.join(home, '.codeium'))) setupWindsurf();
  } else {
    console.error(`  未知目标 Agent: ${target}（支持: claude | cursor | codex | antigravity | windsurf | all）\n`);
    process.exit(1);
  }

  console.log(`\n  完成！请新开一个 Agent 对话窗口（旧对话不会自动加载新 MCP），直接说：\n  「调用 open_studio 启动内置工作台」或「调用 get_design_context 帮我设计 4 屏 App」\n`);
}
