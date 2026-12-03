import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { PRO_DIR } from './project.js';
import { renderScreen } from './render.js';
import { rewriteAssetUrls } from './cdn.js';

const TRUSTED_API_HOSTS = new Set(['screenbench.dev', 'www.screenbench.dev']);
const CLOUD_AUTH_FILE = path.join(os.homedir(), '.appbench', 'cloud-auth.json');

const INLINE_MIME = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
};

function resolveCloudOrigin() {
  const raw = (process.env.APPBENCH_API_ORIGIN || 'https://screenbench.dev').trim().replace(/\/+$/, '');
  const u = new URL(raw);
  if (process.env.APPBENCH_DEV_INSECURE === '1') return u.origin;
  if (u.protocol !== 'https:' || !TRUSTED_API_HOSTS.has(u.hostname)) {
    throw new Error(`Untrusted APPBENCH_API_ORIGIN: ${raw}`);
  }
  return u.origin;
}

export function getLocalCloudAuth() {
  let syncToken = '';
  let licenseKey = '';
  try {
    if (fs.existsSync(CLOUD_AUTH_FILE)) {
      const d = JSON.parse(fs.readFileSync(CLOUD_AUTH_FILE, 'utf8'));
      syncToken = String(d?.syncToken || '').trim();
      if (!licenseKey && d?.licenseKey) licenseKey = String(d.licenseKey).trim().toUpperCase();
    }
  } catch {}
  try {
    const licFile = path.join(PRO_DIR, 'license.json');
    if (fs.existsSync(licFile)) {
      const lic = JSON.parse(fs.readFileSync(licFile, 'utf8'));
      if (lic?.licenseKey) licenseKey = String(lic.licenseKey).trim().toUpperCase();
    }
  } catch {}
  return {
    connected: Boolean(syncToken || licenseKey),
    syncToken,
    licenseKey,
  };
}

export function saveCloudSyncCredential(rawInput) {
  const val = String(rawInput || '').trim();
  if (!val) {
    throw new Error('请输入官网云同步口令（SBSYNC-...）或 Pro 授权码');
  }
  fs.mkdirSync(path.dirname(CLOUD_AUTH_FILE), { recursive: true, mode: 0o700 });

  if (/^SBSYNC-[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{32}$/.test(val)) {
    fs.writeFileSync(
      CLOUD_AUTH_FILE,
      JSON.stringify({ syncToken: val, savedAt: new Date().toISOString() }, null, 2),
      { mode: 0o600 },
    );
    return { ok: true, kind: 'sync-token' };
  }

  const upper = val.toUpperCase();
  if (/^(?:SCREENBENCH|APPBENCH)-PRO-[A-Z0-9-]{8,40}$/.test(upper)) {
    const existing = getLocalCloudAuth();
    fs.writeFileSync(
      CLOUD_AUTH_FILE,
      JSON.stringify(
        {
          ...(existing.syncToken ? { syncToken: existing.syncToken } : {}),
          licenseKey: upper,
          savedAt: new Date().toISOString(),
        },
        null,
        2,
      ),
      { mode: 0o600 },
    );
    return { ok: true, kind: 'license-key' };
  }

  throw new Error('口令格式不正确：请前往 https://screenbench.dev/studio/#project 登录并复制「SBSYNC-...」云同步口令');
}

function makeStableProjectSlug(project) {
  const existing = String(project.state?.cloudSlug || '').trim();
  if (/^[a-z0-9][a-z0-9_-]{1,46}$/.test(existing)) return existing;

  const dirAbs = path.resolve(project.dir);
  const dirBase = path.basename(dirAbs);
  const rawHint =
    dirBase.toLowerCase() === 'design'
      ? `${project.state?.project || ''}-${path.basename(path.dirname(dirAbs))}`
      : `${project.state?.project || ''}-${dirBase}`;

  const ascii = rawHint
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  const hash6 = crypto.createHash('sha256').update(dirAbs).digest('hex').slice(0, 6);
  const slug = `${ascii || 'proj'}-${hash6}`;
  try {
    project.setState({ cloudSlug: slug });
  } catch {}
  return slug;
}

function inlineLocalProjectAssets(html, projectDir) {
  const assetsRoot = path.join(projectDir, 'assets');
  if (!fs.existsSync(assetsRoot)) return html;
  let realBase;
  try {
    realBase = fs.realpathSync(assetsRoot);
  } catch {
    return html;
  }

  return html.replace(/(["'(])\/assets\/([^"')?#]+)(["')?#])/g, (full, pfx, relRaw, sfx) => {
    try {
      const decoded = decodeURIComponent(relRaw);
      const candidate = path.resolve(assetsRoot, decoded);
      const ext = path.extname(candidate).toLowerCase();
      const mime = INLINE_MIME[ext];
      if (!mime || !fs.existsSync(candidate)) return full;
      const realFile = fs.realpathSync(candidate);
      if (realFile !== realBase && !realFile.startsWith(realBase + path.sep)) return full;
      const st = fs.statSync(realFile);
      if (!st.isFile() || st.size > 320 * 1024) return full;
      const b64 = fs.readFileSync(realFile).toString('base64');
      return `${pfx}data:${mime};base64,${b64}${sfx === '?' || sfx === '#' ? '' : sfx}`;
    } catch {
      return full;
    }
  });
}

export async function syncProjectToCloud(project, { syncToken: inlineToken = '' } = {}) {
  if (inlineToken && String(inlineToken).trim()) {
    try {
      saveCloudSyncCredential(inlineToken);
    } catch (err) {
      return { ok: false, status: 400, code: 'INVALID_SYNC_TOKEN', error: err.message };
    }
  }

  const auth = getLocalCloudAuth();
  if (!auth.connected) {
    return {
      ok: false,
      status: 401,
      code: 'CLOUD_AUTH_REQUIRED',
      error: '请先连接官网云同步口令（免费注册即可同步 1 个项目，Pro 支持 20 个项目）。',
    };
  }

  const rawScreens = project.screens();
  if (!rawScreens.length) {
    return {
      ok: false,
      status: 400,
      error: '当前项目还没有可同步的页面，请先生成至少 1 张屏幕。',
    };
  }

  const styleId = project.state.style || 'calm';
  const slug = makeStableProjectSlug(project);
  const name = String(project.state.project || slug).trim().slice(0, 80);

  const screens = rawScreens.slice(0, 12).map((sc) => {
    const frag = project.readScreen(sc.name) || '';
    let html = renderScreen({ styleId, fragment: frag, interactive: false, project });
    html = rewriteAssetUrls(html);
    html = inlineLocalProjectAssets(html, project.dir);
    return {
      name: sc.name,
      title: sc.title || sc.name,
      renderedHtml: html,
    };
  });

  const headers = { 'content-type': 'application/json' };
  if (auth.syncToken) headers['x-sync-token'] = auth.syncToken;
  if (auth.licenseKey) headers['x-license-key'] = auth.licenseKey;

  const apiOrigin = resolveCloudOrigin();
  const res = await fetch(`${apiOrigin}/api/pro/projects`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      action: 'sync',
      slug,
      name,
      style: styleId,
      screens,
    }),
    signal: AbortSignal.timeout(20_000),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.ok) {
    return {
      ok: false,
      status: res.status || 500,
      code: data?.code || 'SYNC_FAILED',
      tier: data?.tier || null,
      maxProjects: data?.maxProjects || null,
      error: data?.error || `云端同步失败（HTTP ${res.status}）`,
    };
  }

  try {
    project.setState({
      cloudSlug: data.slug || slug,
      cloudShareUrl: data.shareUrl || '',
      cloudSyncedAt: data.updatedAt || new Date().toISOString(),
    });
  } catch {}

  return {
    ok: true,
    tier: data.tier || 'free',
    maxProjects: data.maxProjects || 1,
    usedProjects: data.usedProjects || 1,
    slug: data.slug || slug,
    name: data.name || name,
    screenCount: data.screenCount || screens.length,
    updatedAt: data.updatedAt,
    boundAccount: data.boundAccount !== false,
    studioUrl: data.studioUrl,
    shareUrl: data.shareUrl,
  };
}
