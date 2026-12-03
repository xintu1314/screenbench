import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { ROOT, PRO_DIR } from './project.js';

const CACHE_FILE = path.join(os.homedir(), '.appbench', 'update-check.json');
const CHECK_TTL_MS = 1000 * 60 * 30;
const SEMVER_RE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

function resolveNpmCommand(extraArgs) {
  if (process.platform === 'win32') {
    const npmCli = path.join(path.dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js');
    if (fs.existsSync(npmCli)) {
      return { cmd: process.execPath, args: [npmCli, ...extraArgs] };
    }
    return { cmd: 'npm.cmd', args: extraArgs };
  }
  return { cmd: 'npm', args: extraArgs };
}

export function getLocalVersion() {
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    return String(pkg.version || '0.0.0');
  } catch {
    return '0.0.0';
  }
}

export function compareSemver(a, b) {
  const pa = String(a || '0.0.0').replace(/^v/, '').split('-')[0].split('.').map(Number);
  const pb = String(b || '0.0.0').replace(/^v/, '').split('-')[0].split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d !== 0) return d;
  }
  return 0;
}

export async function checkLatestVersion({ force = false, timeoutMs = 2500 } = {}) {
  const current = getLocalVersion();
  if (!force) {
    try {
      if (fs.existsSync(CACHE_FILE)) {
        const cached = JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8'));
        if (cached?.latest && SEMVER_RE.test(cached.latest) && Date.now() - (cached.checkedAt || 0) < CHECK_TTL_MS) {
          return {
            current,
            latest: cached.latest,
            hasUpdate: compareSemver(cached.latest, current) > 0,
            checkedAt: cached.checkedAt,
          };
        }
      }
    } catch {}
  }

  let latest = current;
  const registryBase = 'https://registry.npmjs.org';
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    const res = await fetch(`${registryBase}/screenbench/latest`, {
      headers: { accept: 'application/json' },
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    if (res.ok) {
      const data = await res.json();
      const ver = String(data?.version || '').trim();
      if (SEMVER_RE.test(ver)) {
        latest = ver;
      }
    }
  } catch {}

  const checkedAt = Date.now();
  try {
    fs.mkdirSync(path.dirname(CACHE_FILE), { recursive: true, mode: 0o700 });
    fs.writeFileSync(CACHE_FILE, JSON.stringify({ latest, checkedAt }), { mode: 0o600 });
  } catch {}

  return {
    current,
    latest,
    hasUpdate: compareSemver(latest, current) > 0,
    checkedAt,
  };
}

export async function printCliUpdateBanner() {
  try {
    const info = await checkLatestVersion({ timeoutMs: 1200 });
    if (info.hasUpdate) {
      console.log(
        `  💡 发现新版本 v${info.latest}（当前 v${info.current}），运行 \x1b[36mscreenbench update\x1b[0m 一键升级最新风格与工作台功能\n`,
      );
    }
  } catch {}
}

export async function runCliUpdate({ syncProOnly = false } = {}) {
  const current = getLocalVersion();

  if (!syncProOnly) {
    console.log(`\n  正在检查 npm 最新版本（当前版本 v${current}）…`);
    const info = await checkLatestVersion({ force: true, timeoutMs: 4500 });
    if (!info.hasUpdate || !SEMVER_RE.test(info.latest)) {
      console.log(`  ✓ CLI 已是最新版本 (v${current})`);
    } else {
      console.log(`  → 发现新版本 v${info.latest}，正在通过 npm 安全升级 screenbench@${info.latest} …\n`);
      const { cmd, args } = resolveNpmCommand(['install', '-g', '--ignore-scripts', `screenbench@${info.latest}`]);
      execFileSync(cmd, args, { stdio: 'inherit' });
      try {
        fs.rmSync(CACHE_FILE, { force: true });
      } catch {}
      console.log(`\n  ✓ CLI 已成功升级至 v${info.latest}！`);
    }
  }

  const licPath = path.join(PRO_DIR, 'license.json');
  if (fs.existsSync(licPath)) {
    try {
      const lic = JSON.parse(fs.readFileSync(licPath, 'utf8'));
      if (lic?.licenseKey) {
        console.log(`\n  检测到本机已绑定 Pro 授权，正在同步最新商业 Pro 风格包…`);
        const { activatePro } = await import('./activate-pro.js');
        await activatePro(lic.licenseKey);
        return;
      }
    } catch (err) {
      console.error(`  ⚠ 同步 Pro 风格包跳过：${err?.message || err}`);
    }
  } else if (syncProOnly) {
    console.error('  尚未在本机激活 Pro。请先运行: screenbench activate SCREENBENCH-PRO-XXXXXXXX');
    process.exit(1);
  }
  console.log('');
}

export async function runSelfUpdateAsync() {
  const info = await checkLatestVersion({ force: true, timeoutMs: 4000 });
  if (!info.hasUpdate || !SEMVER_RE.test(info.latest)) {
    return { ok: true, skipped: true, version: info.current };
  }
  const targetVer = info.latest;
  return new Promise((resolve) => {
    const { cmd, args } = resolveNpmCommand(['install', '-g', '--ignore-scripts', `screenbench@${targetVer}`]);
    const child = spawn(cmd, args, {
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let out = '';
    let err = '';
    child.stdout?.on('data', (d) => {
      out += d.toString();
    });
    child.stderr?.on('data', (d) => {
      err += d.toString();
    });
    child.on('error', (e) => resolve({ ok: false, error: e.message }));
    child.on('close', (code) => {
      try {
        fs.rmSync(CACHE_FILE, { force: true });
      } catch {}
      if (code === 0) resolve({ ok: true, output: out.trim() });
      else resolve({ ok: false, error: (err || out || `exit ${code}`).trim().slice(0, 300) });
    });
  });
}
