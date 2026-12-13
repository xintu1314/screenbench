import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import QRCode from 'qrcode';
import {
  Project,
  assertSafeProjectDir,
  listStyles,
  listShowcase,
  readShowcase,
  showcaseAsset,
  styleFile,
  FREE_MOTIONS,
  PRO_DIR,
  ROOT,
  REGISTRY_FILE,
  registerProjectDir,
  setActiveProjectDir,
  removeRegisteredProject,
  createManagedProject,
  listRegisteredProjects,
} from './project.js';
import { renderScreen, renderComponent } from './render.js';
import { MOTIONS, renderMotion, motionPrompt, motionStandaloneCode } from './motions.js';
import { rewriteAssetUrls } from './cdn.js';
import { getLocalVersion, checkLatestVersion, runSelfUpdateAsync } from './updater.js';
import { syncProjectToCloud, saveCloudSyncCredential, getLocalCloudAuth } from './cloud-sync.js';

export function lanIp() {
  for (const list of Object.values(os.networkInterfaces())) {
    for (const a of list || []) if (a.family === 'IPv4' && !a.internal) return a.address;
  }
  return 'localhost';
}

export function mcpConfig(dir) {
  return { command: 'screenbench', args: ['mcp', '--dir', dir] };
}

const STATIC = {
  '/': 'index.html',
  '/app.js': 'app.js',
  '/app-motions.js': 'app-motions.js',
  '/app.css': 'app.css',
  '/supabase.min.js': 'supabase.min.js',
  '/qrcode.esm.js': 'qrcode.esm.js',
  '/m': 'mobile.html',
};
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff2': 'font/woff2',
};

const SAFE_ASSET_EXTS = new Set([
  '.png', '.jpg', '.jpeg', '.webp', '.gif', '.avif', '.svg', '.ico', '.mp4', '.webm', '.ttf', '.otf', '.woff2',
]);

function isLoopbackAddress(addr = '') {
  return addr === '127.0.0.1' || addr === '::1' || addr === '::ffff:127.0.0.1';
}

function parseCookies(cookieHeader = '') {
  const out = {};
  for (const part of String(cookieHeader || '').split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      out[part.slice(0, idx).trim()] = part.slice(idx + 1).trim();
    }
  }
  return out;
}

function maskLocalKey(rawKey) {
  const k = String(rawKey || '').trim();
  if (!k) return '';
  return k.length > 14 ? `${k.slice(0, 16)}••••${k.slice(-4)}` : 'SCREENBENCH-PRO-••••';
}

function resolveContainedAsset(baseDir, relPath) {
  if (!relPath || !fs.existsSync(baseDir)) return null;
  const candidate = path.resolve(baseDir, relPath);
  const ext = path.extname(candidate).toLowerCase();
  if (!SAFE_ASSET_EXTS.has(ext)) return null;
  if (!fs.existsSync(candidate)) return null;
  try {
    const realBase = fs.realpathSync(baseDir);
    const realFile = fs.realpathSync(candidate);
    if (realFile !== realBase && !realFile.startsWith(realBase + path.sep)) return null;
    if (!fs.statSync(realFile).isFile()) return null;
    return realFile;
  } catch {
    return null;
  }
}

export function startServer({ dir: initialDir, port, quiet = false, autoPort = false, lan = false, onReady = null }) {
  let curDir = assertSafeProjectDir(initialDir);
  registerProjectDir(curDir, { setActive: true });
  let project = new Project(curDir);
  const clients = new Set();
  let activePort = port;
  let dirWatcher = null;
  let pollInterval = null;
  const bindHost = undefined; // Dual-stack (::1 + 127.0.0.1 for macOS/Cursor localhost; non-loopback sockets destroyed on TCP connect unless --lan)
  const lanToken = lan ? crypto.randomBytes(16).toString('hex') : '';
  const csrfToken = crypto.randomBytes(16).toString('hex');
  const PREVIEW_CSP = "sandbox allow-scripts; default-src 'self' 'unsafe-inline' data: blob: https://fonts.googleapis.com https://fonts.gstatic.com https://cdn.screenbench.dev; connect-src 'none'";
  const SHELL_CSP = "frame-ancestors 'self' vscode-webview: https://*.vscode-cdn.net";

  const send = (res, code, body, type = 'application/json', extraHeaders = {}) => {
    res.writeHead(code, {
      'content-type': `${type}; charset=utf-8`,
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      ...extraHeaders,
    });
    res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
  };

  const readJsonBody = (req, maxBytes = 2 * 1024 * 1024) =>
    new Promise((resolve, reject) => {
      const ct = String(req.headers['content-type'] || '').toLowerCase();
      if (!ct.includes('application/json')) {
        reject(new Error('Content-Type must be application/json'));
        return;
      }
      const chunks = [];
      let size = 0;
      req.on('data', (c) => {
        const buf = Buffer.isBuffer(c) ? c : Buffer.from(c);
        size += buf.length;
        if (size > maxBytes) {
          reject(new Error('Payload too large'));
          req.destroy();
          return;
        }
        chunks.push(buf);
      });
      req.on('end', () => {
        try {
          const raw = Buffer.concat(chunks).toString('utf8');
          const parsed = JSON.parse(raw || '{}');
          if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
            reject(new Error('JSON body must be an object'));
            return;
          }
          resolve(parsed);
        } catch {
          reject(new Error('Malformed JSON body'));
        }
      });
      req.on('error', reject);
    });

  const broadcast = (msg) => {
    for (const c of clients) {
      const payload = c.__isLoopback ? msg : { ...msg, dir: msg.dir ? path.basename(msg.dir) : '' };
      c.write(`data: ${JSON.stringify(payload)}\n\n`);
    }
  };

  const server = http.createServer(async (req, res) => {
    const allowedHosts = new Set([
      `localhost:${activePort}`,
      `127.0.0.1:${activePort}`,
      `[::1]:${activePort}`,
    ]);
    if (lan) allowedHosts.add(`${lanIp()}:${activePort}`);

    // 1. Strict Host allowlist — blocks DNS Rebinding attacks against 127.0.0.1
    const hostHeader = String(req.headers.host || '').trim().toLowerCase();
    if (!allowedHosts.has(hostHeader)) {
      return send(res, 403, { error: 'Forbidden host' });
    }

    // 2. Origin, Referer & CSRF Token guard — blocks external websites & cross-port localhost (:3000)
    //    while keeping VS Code / Cursor Simple Browser (`vscode-webview://`) 100% functional!
    const rawOrigin = String(req.headers.origin || '').trim();
    if (rawOrigin && !rawOrigin.startsWith('vscode-webview://')) {
      if (rawOrigin === 'null') {
        return send(res, 403, { error: 'Sandboxed opaque origin forbidden' });
      }
      try {
        const originHost = new URL(rawOrigin).host.toLowerCase();
        if (!allowedHosts.has(originHost)) {
          return send(res, 403, { error: 'Untrusted Origin' });
        }
      } catch {
        return send(res, 403, { error: 'Malformed Origin' });
      }
    }
    const rawRef = String(req.headers.referer || '').trim();
    if (rawRef && /^https?:\/\//i.test(rawRef)) {
      try {
        const refHost = new URL(rawRef).host.toLowerCase();
        if (!allowedHosts.has(refHost)) {
          return send(res, 403, { error: 'Cross-origin referer forbidden' });
        }
      } catch {}
    }

    // Per-instance CSRF token check on all mutating / sensitive POST & DELETE requests (REM-07)
    if (req.method === 'POST' || req.method === 'DELETE' || req.method === 'PUT' || req.method === 'PATCH') {
      const hdrTok = String(req.headers['x-sb-token'] || '');
      if (hdrTok.length !== csrfToken.length || !crypto.timingSafeEqual(Buffer.from(hdrTok), Buffer.from(csrfToken))) {
        return send(res, 403, { error: 'Missing or invalid X-SB-Token' });
      }
    }

    const url = new URL(req.url, `http://${hostHeader}`);
    const p = url.pathname;
    const secSite = String(req.headers['sec-fetch-site'] || '').toLowerCase();
    if (secSite === 'cross-site' && !rawOrigin.startsWith('vscode-webview://') && (p.startsWith('/api/') || p === '/events')) {
      return send(res, 403, { error: 'Cross-site API access forbidden' });
    }
    const isLoopback = isLoopbackAddress(req.socket?.remoteAddress || '');

    // 3. When `--lan` is active, non-loopback peers MUST present the one-time QR token (`?t=` or HttpOnly cookie)
    let setLanCookie = null;
    if (!isLoopback) {
      if (!lan) {
        return send(res, 403, { error: 'Loopback only' });
      }
      const queryTok = url.searchParams.get('t') || '';
      const cookies = parseCookies(req.headers.cookie || '');
      const cookieTok = cookies.sb_lan || '';
      const validQuery = queryTok.length === lanToken.length && crypto.timingSafeEqual(Buffer.from(queryTok), Buffer.from(lanToken));
      const validCookie = cookieTok.length === lanToken.length && crypto.timingSafeEqual(Buffer.from(cookieTok), Buffer.from(lanToken));
      if (!validQuery && !validCookie) {
        return send(res, 403, '局域网预览需要通过工作台二维码扫码授权访问', 'text/plain');
      }
      if (validQuery && !validCookie) {
        setLanCookie = `sb_lan=${lanToken}; HttpOnly; SameSite=Strict; Path=/`;
      }
    }

    const privilegedPaths = new Set([
      '/api/self-update',
      '/api/local-activate',
      '/api/local-key',
      '/api/cloud-auth',
      '/api/cloud-sync',
      '/api/projects',
      '/api/projects/create',
      '/api/projects/switch',
      '/api/projects/rename',
      '/api/projects/remove',
      '/api/rules',
      '/api/style',
      '/api/component',
      '/api/feedback',
    ]);
    if (!isLoopback && (privilegedPaths.has(p) || p.startsWith('/api/component/') || p.startsWith('/api/feedback/'))) {
      return send(res, 403, { error: 'Privileged actions are restricted to localhost' });
    }

    try {
      if (req.method === 'GET' && p === '/api/sites/catalog') {
        const catPath = path.join(ROOT, 'api/sites/catalog.json');
        if (!fs.existsSync(catPath)) return send(res, 200, { ok: true, sites: [] });
        const raw = JSON.parse(fs.readFileSync(catPath, 'utf8'));
        const sites = (raw.sites || []).map((site) => ({
          id: site.id,
          sku: site.sku,
          name: site.name,
          nameEn: site.nameEn,
          summary: site.summary,
          pitch: site.pitch || '',
          audience: site.audience || '',
          valueNote: site.valueNote || '',
          demoUrl: site.demoUrl || '',
          outcomes: Array.isArray(site.outcomes) ? site.outcomes : [],
          stats: Array.isArray(site.stats) ? site.stats : [],
          points: Array.isArray(site.points) ? site.points : [],
          customize: Array.isArray(site.customize) ? site.customize : [],
          tech: Array.isArray(site.tech) ? site.tech : [],
          seoReport: site.seoReport && typeof site.seoReport === 'object' ? site.seoReport : null,
          faqs: Array.isArray(site.faqs) ? site.faqs : [],
          en: site.en && typeof site.en === 'object' ? site.en : null,
          stack: site.stack,
          pages: site.pages,
          priceCny: site.priceCny,
          priceUsd: (Number(site.priceUsdCents || 0) / 100).toFixed(2),
          proAddonCny: typeof site.proAddonCny === 'number' ? site.proAddonCny : 9.8,
          proAddonUsd: ((typeof site.proAddonUsdCents === 'number' ? site.proAddonUsdCents : 150) / 100).toFixed(2),
          bundleSku: `${site.sku}-pro`,
          bundlePriceCny: Number((Number(site.priceCny || 0) + (typeof site.proAddonCny === 'number' ? site.proAddonCny : 9.8)).toFixed(1)),
          bundlePriceUsd: ((Number(site.priceUsdCents || 0) + (typeof site.proAddonUsdCents === 'number' ? site.proAddonUsdCents : 150)) / 100).toFixed(2),
          includes: site.includes || [],
          outline: Array.isArray(site.outline) ? site.outline : [],
          gallery: Array.isArray(site.gallery) ? site.gallery : [],
          tint: site.tint || '#3C4A74',
          cover: site.cover || '',
          archiveReady: Boolean(site.archiveUrl || site.archiveObject),
        }));
        return send(res, 200, { ok: true, sites });
      }
      if (req.method === 'GET' && (p === '/site' || p === '/site/')) {
        const f = path.join(ROOT, 'site', 'index.html');
        if (!fs.existsSync(f)) return send(res, 404, 'not found', 'text/plain');
        const html = fs.readFileSync(f, 'utf8').replaceAll('/studio/', '/');
        return send(res, 200, html, 'text/html');
      }
      if (req.method === 'GET' && p.startsWith('/site/')) {
        const f = path.join(ROOT, 'site', path.basename(decodeURIComponent(p.slice(6))));
        if (!fs.existsSync(f)) return send(res, 404, 'not found', 'text/plain');
        const type = TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream';
        res.writeHead(200, { 'content-type': type, 'cache-control': 'public, max-age=3600', 'x-content-type-options': 'nosniff' });
        return res.end(fs.readFileSync(f));
      }
      if (req.method === 'GET' && STATIC[p]) {
        const f = STATIC[p];
        const extra = { 'content-security-policy': SHELL_CSP, ...(setLanCookie ? { 'set-cookie': setLanCookie } : {}) };
        if (p === '/') {
          const html = fs
            .readFileSync(path.join(ROOT, 'workbench', f), 'utf8')
            .replace(
              '<script type="module" src="/app.js"></script>',
              `<script>window.__SB_CSRF__=${JSON.stringify(csrfToken)};</script>\n<script type="module" src="/app.js"></script>`,
            );
          return send(res, 200, html, 'text/html', extra);
        }
        const fp = path.join(ROOT, 'workbench', f);
        if (p === '/app-motions.js' && !fs.existsSync(fp)) {
          return send(res, 200, 'export const APP_MOTIONS = [];\n', 'text/javascript', extra);
        }
        return send(res, 200, fs.readFileSync(fp), TYPES[path.extname(f)], extra);
      }
      if (p === '/api/motions' && req.method === 'GET') {
        return send(
          res,
          200,
          MOTIONS.map((m) => ({
            id: m.id,
            num: m.num,
            orig: !!m.orig,
            defaultTheme: m.defaultTheme || 'dark',
            tier: FREE_MOTIONS.has(m.id) ? 'free' : 'pro',
            name: m.name,
            en: m.en,
            category: m.category,
            desc: m.desc,
            html: m.html,
            css: m.css,
            js: m.js,
            code: motionStandaloneCode(m),
            claude: motionPrompt(m, 'Claude Code'),
            codex: motionPrompt(m, 'Codex / Cursor'),
          })),
        );
      }
      if (p.startsWith('/motion/') && req.method === 'GET') {
        const id = decodeURIComponent(p.slice(8));
        const html = renderMotion(id, url.searchParams.get('theme') || undefined);
        if (!html) return send(res, 404, 'not found', 'text/plain');
        return send(res, 200, html, 'text/html', { 'content-security-policy': PREVIEW_CSP });
      }
      if (p === '/api/version' && req.method === 'GET') {
        const info = await checkLatestVersion({ force: url.searchParams.get('force') === '1' });
        return send(res, 200, info);
      }
      if (p === '/api/self-update' && req.method === 'POST') {
        await readJsonBody(req);
        const result = await runSelfUpdateAsync();
        if (!result.ok) {
          return send(res, 500, {
            ok: false,
            error: result.error || '自动升级需要管理员权限，请在终端执行 screenbench update',
          });
        }
        const licPath = path.join(PRO_DIR, 'license.json');
        if (fs.existsSync(licPath)) {
          try {
            const lic = JSON.parse(fs.readFileSync(licPath, 'utf8'));
            if (lic?.licenseKey) {
              const { activatePro } = await import('./activate-pro.js');
              await activatePro(lic.licenseKey);
            }
          } catch {}
        }
        return send(res, 200, { ok: true });
      }
      if (p === '/api/local-activate' && req.method === 'POST') {
        const b = await readJsonBody(req);
        try {
          const { activatePro } = await import('./activate-pro.js');
          const result = await activatePro(b.licenseKey, { throwOnError: true, silent: true });
          notifyChange('pro-activated');
          return send(res, 200, {
            ok: true,
            count: result.count,
            devicesUsed: result.devicesUsed,
            maxDevices: result.maxDevices,
            maskedKey: maskLocalKey(result.licenseKey),
          });
        } catch (err) {
          return send(res, 400, { ok: false, error: err?.message || '激活失败' });
        }
      }
      // Loopback-only POST to copy the local user's own activate command on demand (never exposed in GET /api/state!)
      if (p === '/api/local-key' && req.method === 'POST') {
        await readJsonBody(req);
        const licFile = path.join(PRO_DIR, 'license.json');
        if (!fs.existsSync(licFile)) return send(res, 404, { ok: false, error: '未激活本地 Pro' });
        const lic = JSON.parse(fs.readFileSync(licFile, 'utf8'));
        return send(res, 200, { ok: true, licenseKey: String(lic?.licenseKey || '') });
      }
      if (p === '/api/cloud-auth' && req.method === 'POST') {
        const b = await readJsonBody(req);
        try {
          const out = saveCloudSyncCredential(b.token || '');
          return send(res, 200, out);
        } catch (err) {
          return send(res, 400, { ok: false, error: err?.message || '绑定口令失败' });
        }
      }
      if (p === '/api/cloud-sync' && req.method === 'POST') {
        const b = await readJsonBody(req);
        try {
          const out = await syncProjectToCloud(project, { syncToken: b.token || '' });
          return send(res, out.ok ? 200 : out.status || 400, out);
        } catch (err) {
          return send(res, 500, { ok: false, error: err?.message || '云端同步失败' });
        }
      }
      if (p === '/api/state' && req.method === 'GET') {
        const st = project.state;
        const licFile = path.join(PRO_DIR, 'license.json');
        let localPro = null;
        if (fs.existsSync(licFile)) {
          try {
            const lic = JSON.parse(fs.readFileSync(licFile, 'utf8'));
            const proCount = fs.existsSync(path.join(PRO_DIR, 'styles'))
              ? fs.readdirSync(path.join(PRO_DIR, 'styles')).length
              : 0;
            // Security: Never expose plaintext licenseKey in /api/state!
            localPro = {
              installed: proCount > 0,
              count: proCount,
              maskedKey: maskLocalKey(lic?.licenseKey),
            };
          } catch {}
        }
        return send(res, 200, {
          ...st,
          version: getLocalVersion(),
          localPro,
          cloudConnected: isLoopback ? getLocalCloudAuth().connected : false,
          dir: isLoopback ? curDir : path.basename(curDir),
          projects: isLoopback ? listRegisteredProjects(curDir) : [],
          styles: listStyles().map((s) => {
            if (s.previewImg) return s;
            const fp = path.join(ROOT, 'previews-free', `${s.id}.webp`);
            return fs.existsSync(fp) ? { ...s, previewImg: `/free-previews/${encodeURIComponent(s.id)}.webp?v=6` } : s;
          }),
          screens: project.screens(),
          components: project.listComponents(),
          customRules: isLoopback ? project.customRules() : '',
          customTokens: isLoopback ? project.customTokens() : '',
          showcase: listShowcase(st.style),
          feedback: project.feedback(),
          lan: lan ? `http://${lanIp()}:${activePort}/m?t=${lanToken}` : null,
          lanEnabled: lan,
          mcp: isLoopback ? mcpConfig(curDir) : null,
        });
      }
      if (p === '/api/projects' && req.method === 'GET') {
        return send(res, 200, { activeDir: curDir, projects: listRegisteredProjects(curDir) });
      }
      if (p === '/api/projects/create' && req.method === 'POST') {
        const b = await readJsonBody(req);
        try {
          const created = createManagedProject({
            name: b.name,
            style: b.style,
            customDir: b.dir,
          });
          switchActiveDir(created.dir);
          return send(res, 200, { ok: true, dir: created.dir, projects: listRegisteredProjects(curDir) });
        } catch (err) {
          return send(res, 400, { ok: false, error: err?.message || '新建项目失败' });
        }
      }
      if (p === '/api/projects/switch' && req.method === 'POST') {
        const b = await readJsonBody(req);
        if (!b.dir) return send(res, 400, { ok: false, error: '缺少项目目录路径 dir' });
        const target = String(b.dir).trim().replace(/^~(?=$|\/|\\)/, os.homedir());
        const safeDir = assertSafeProjectDir(target);
        switchActiveDir(safeDir);
        return send(res, 200, { ok: true, dir: curDir, projects: listRegisteredProjects(curDir) });
      }
      if (p === '/api/projects/rename' && req.method === 'POST') {
        const b = await readJsonBody(req);
        const name = String(b.name || '').trim();
        if (!name) return send(res, 400, { ok: false, error: '项目名称不能为空' });
        const targetDir = b.dir ? assertSafeProjectDir(String(b.dir).trim()) : curDir;
        const pInst = targetDir === curDir ? project : new Project(targetDir);
        pInst.setState({ project: name });
        notifyChange('project-renamed');
        return send(res, 200, { ok: true, projects: listRegisteredProjects(curDir) });
      }
      if (p === '/api/projects/remove' && req.method === 'POST') {
        const b = await readJsonBody(req);
        if (!b.dir) return send(res, 400, { ok: false, error: '缺少 dir' });
        const targetAbs = path.resolve(String(b.dir).trim());
        const reg = removeRegisteredProject(targetAbs);
        if (targetAbs === curDir && reg.activeDir && fs.existsSync(reg.activeDir)) {
          switchActiveDir(reg.activeDir);
        } else {
          notifyChange('project-removed');
        }
        return send(res, 200, { ok: true, dir: curDir, projects: listRegisteredProjects(curDir) });
      }
      if (p === '/api/rules' && req.method === 'POST') {
        const b = await readJsonBody(req);
        if (typeof b.rules === 'string') project.writeCustomRules(b.rules);
        if (typeof b.tokens === 'string') project.writeCustomTokens(b.tokens);
        return send(res, 200, { ok: true });
      }
      if (p === '/api/component' && req.method === 'POST') {
        const b = await readJsonBody(req);
        if (!b.name || !b.html) return send(res, 400, { error: '需要 name 和 html' });
        project.writeComponent(b.name, { title: b.title || b.name, desc: b.desc || '', html: b.html, css: b.css || '' });
        return send(res, 200, { ok: true, name: b.name });
      }
      if (p.startsWith('/api/component/') && req.method === 'DELETE') {
        const name = decodeURIComponent(p.slice(15));
        project.deleteComponent(name);
        return send(res, 200, { ok: true });
      }
      if (p.startsWith('/component/') && req.method === 'GET') {
        const comp = project.readComponent(decodeURIComponent(p.slice(11)));
        if (!comp) return send(res, 404, 'not found', 'text/plain');
        const styleId = url.searchParams.get('style') || project.state.style;
        return send(res, 200, renderComponent({ styleId, component: comp, project }), 'text/html', {
          'content-security-policy': PREVIEW_CSP,
        });
      }
      if (p.startsWith('/api/style-prompt/') && req.method === 'GET') {
        const styleId = decodeURIComponent(p.slice(18));
        const style = listStyles().find((s) => s.id === styleId);
        if (!style) return send(res, 404, { error: '未知风格' });
        const screenName = url.searchParams.get('screen');
        const scList = listShowcase(styleId);
        const targetName = screenName || style.cover || scList[0]?.name;
        const guide = styleFile(styleId, 'guide.md') || '';
        const tokens = rewriteAssetUrls(styleFile(styleId, 'tokens.css') || '');
        const html = rewriteAssetUrls(targetName ? readShowcase(styleId, targetName) || '' : '');
        const targetTitle = scList.find((x) => x.name === targetName)?.title || targetName || '首页';
        const prompt = `请严格参考以下 ScreenBench 移动端 UI 风格「${style.name} (${style.en || style.id})」的完整视觉规范与复刻代码，用我当前项目的技术栈（React / Next.js / Tailwind / Vue / SwiftUI / 原生 HTML 均可）1:1 复刻出同等质感的页面。

### 复刻硬性要求
1. **先读当前项目自身规范**：动手前先检查并遵守本项目已有的规范与组件约定（如 \`AGENTS.md\` / \`.cursorrules\` / \`CLAUDE.md\` / \`design/rules.md\`），不要破坏原有工程结构。
2. **视觉严格对齐下方风格**：保留色板、圆角、阴影、字重级差、留白密度与底栏形态；禁止内联硬编码杂色、禁止用系统 Emoji 充当 UI 图标、使用真实具体业务文案。
3. 参考代码中的图片已托管在公网 CDN（可直接加载预览，无需本地图片文件）；正式上线前按实际业务替换。
4. 基础布局语义类速查：\`.page\`(纵向内边距主容器)、\`.stack\`(纵向 flex，间距 \`--gap\`)、\`.row\`(横向居中 flex)、\`.spread\`(两端对齐 flex)、\`.grid-2/.grid-3/.grid-4\`(等宽栅格)、\`.panel/.card\`(卡片容器)、\`.img\`(cover 背景图，比例 \`--ar\`)、\`.chip/.tag\`(胶囊标签)、\`.tabbar\`(贴底导航栏)。

---

### 一、设计规范说明（guide.md）
${guide.trim()}

---

### 二、完整 Design Tokens 与风格样式（tokens.css）
\`\`\`css
${tokens.trim()}
\`\`\`

---

### 三、目标页面完整参考源码（${targetTitle} · ${targetName || 'home'}）
\`\`\`html
${html.trim()}
\`\`\`
${!screenName && scList.length > 1 ? `\n（该风格共含 ${scList.length} 张关联页面：${scList.map((x) => x.title).join(' / ')}。如需继续生成其他页面，请保持上述同一套 tokens 与组件语言。）` : ''}`;
        return send(res, 200, { style: style.name, screen: targetTitle, prompt });
      }
      if (p.startsWith('/api/showcase/') && req.method === 'GET') {
        const styleId = decodeURIComponent(p.slice(14));
        const style = listStyles().find((s) => s.id === styleId);
        if (!style) return send(res, 404, { error: '未知风格' });
        const sc = listShowcase(styleId);
        return send(res, 200, { style, screens: sc.length ? sc : project.screens(), isShowcase: sc.length > 0 });
      }
      if (p === '/api/style' && req.method === 'POST') {
        const { style } = await readJsonBody(req);
        if (!listStyles().some((s) => s.id === style)) return send(res, 400, { error: '未知风格' });
        project.setState({ style });
        return send(res, 200, { ok: true });
      }
      if (p.startsWith('/free-previews/') && req.method === 'GET') {
        const name = path.basename(decodeURIComponent(p.slice(15)));
        const file = path.join(ROOT, 'previews-free', name);
        if (!fs.existsSync(file)) return send(res, 404, 'not found', 'text/plain');
        res.writeHead(200, { 'content-type': 'image/webp', 'cache-control': 'public, max-age=86400', 'x-content-type-options': 'nosniff' });
        return res.end(fs.readFileSync(file));
      }
      if (p.startsWith('/style-assets/') && req.method === 'GET') {
        const parts = p.slice(14).split('/');
        const [styleId, ...restParts] = parts.map(decodeURIComponent);
        const file = showcaseAsset(styleId, restParts.join('/'));
        if (!fs.existsSync(file)) return send(res, 404, 'not found', 'text/plain');
        const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
        res.writeHead(200, { 'content-type': type, 'cache-control': 'public, max-age=3600', 'x-content-type-options': 'nosniff' });
        return res.end(fs.readFileSync(file));
      }
      if (p.startsWith('/showcase/') && req.method === 'GET') {
        const [styleId, name] = p.slice(10).split('/').map(decodeURIComponent);
        const frag = readShowcase(styleId, name);
        if (frag == null) return send(res, 404, 'not found', 'text/plain');
        return send(res, 200, renderScreen({ styleId, fragment: frag, interactive: false }), 'text/html', {
          'content-security-policy': PREVIEW_CSP,
        });
      }
      if (p.startsWith('/app-fonts/') && req.method === 'GET') {
        const name = path.basename(decodeURIComponent(p.slice(11)));
        const proFont = path.join(PRO_DIR, 'fonts', name);
        const file = fs.existsSync(proFont) ? proFont : path.join(ROOT, 'fonts', name);
        if (!fs.existsSync(file)) return send(res, 404, 'not found', 'text/plain');
        const type = TYPES[path.extname(name).toLowerCase()] || 'application/octet-stream';
        res.writeHead(200, { 'content-type': type, 'cache-control': 'public, max-age=604800', 'access-control-allow-origin': '*', 'x-content-type-options': 'nosniff' });
        return res.end(fs.readFileSync(file));
      }
      if (p.startsWith('/fonts/') && req.method === 'GET') {
        const name = path.basename(decodeURIComponent(p.slice(7)));
        const file = resolveContainedAsset(path.join(project.dir, 'fonts'), name);
        if (!file) return send(res, 404, 'not found', 'text/plain');
        const type = TYPES[path.extname(name).toLowerCase()] || 'application/octet-stream';
        res.writeHead(200, { 'content-type': type, 'cache-control': 'public, max-age=86400', 'access-control-allow-origin': '*', 'x-content-type-options': 'nosniff' });
        return res.end(fs.readFileSync(file));
      }
      // Strict asset containment: ONLY `<project>/assets` or `<project>/.appbench/assets` (no rootFile arbitrary file read!)
      if ((p.startsWith('/assets/') || p.startsWith('/design/assets/')) && req.method === 'GET') {
        const prefixLen = p.startsWith('/design/assets/') ? 15 : 8;
        const rel = decodeURIComponent(p.slice(prefixLen))
          .split('/')
          .filter((seg) => seg && seg !== '.' && seg !== '..')
          .join(path.sep);
        if (!rel) return send(res, 404, 'not found', 'text/plain');
        const file =
          resolveContainedAsset(path.join(project.dir, 'assets'), rel) ||
          resolveContainedAsset(path.join(project.metaDir, 'assets'), rel);
        if (!file) return send(res, 404, 'not found', 'text/plain');
        const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
        res.writeHead(200, { 'content-type': type, 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' });
        return res.end(fs.readFileSync(file));
      }
      if (p.startsWith('/screen/') && req.method === 'GET') {
        const frag = project.readScreen(decodeURIComponent(p.slice(8)));
        if (frag == null) return send(res, 404, 'not found', 'text/plain');
        const styleId = url.searchParams.get('style') || project.state.style;
        return send(res, 200, renderScreen({ styleId, fragment: frag, interactive: url.searchParams.has('edit'), project }), 'text/html', {
          'content-security-policy': PREVIEW_CSP,
        });
      }
      if (p === '/api/qr' && req.method === 'GET') {
        const qrUrl = lan
          ? `http://${lanIp()}:${activePort}/m?t=${lanToken}`
          : `http://localhost:${activePort}/m`;
        const svg = await QRCode.toString(qrUrl, { type: 'svg', margin: 1, color: { dark: '#111111', light: '#ffffff' } });
        return send(res, 200, svg, 'image/svg+xml');
      }
      if (p === '/api/feedback' && req.method === 'POST') {
        const b = await readJsonBody(req);
        if (!b.text || !b.screen) return send(res, 400, { error: '需要 screen 和 text' });
        const rawBox = b.box && typeof b.box === 'object' ? b.box : null;
        const box = rawBox && [rawBox.x, rawBox.y, rawBox.w, rawBox.h].every((v) => Number.isFinite(Number(v)))
          ? {
              x: Math.max(0, Math.min(390, Math.round(Number(rawBox.x)))),
              y: Math.max(0, Math.min(5000, Math.round(Number(rawBox.y)))),
              w: Math.max(4, Math.min(390, Math.round(Number(rawBox.w)))),
              h: Math.max(4, Math.min(5000, Math.round(Number(rawBox.h)))),
            }
          : null;
        const fb = project.addFeedback({
          screen: String(b.screen).slice(0, 80),
          selector: b.selector ? String(b.selector).slice(0, 240) : null,
          target: String(b.target || '整屏').slice(0, 120),
          snippet: String(b.snippet || '').slice(0, 600),
          ...(box ? { box } : {}),
          text: String(b.text).slice(0, 2000),
        });
        return send(res, 200, fb);
      }
      const m = p.match(/^\/api\/feedback\/(\d+)(\/resolve)?$/);
      if (m) {
        if (req.method === 'DELETE') {
          project.deleteFeedback(Number(m[1]));
          return send(res, 200, { ok: true });
        }
        if (m[2] && req.method === 'POST') {
          await readJsonBody(req);
          project.resolveFeedback(Number(m[1]));
          return send(res, 200, { ok: true });
        }
        if (!m[2] && req.method === 'PATCH') {
          const b = await readJsonBody(req);
          const text = String(b.text || '').trim().slice(0, 2000);
          if (!text) return send(res, 400, { error: '需要 text' });
          const fb = project.updateFeedback(Number(m[1]), text);
          return fb ? send(res, 200, fb) : send(res, 404, { error: 'not found' });
        }
      }
      if (p === '/events' && req.method === 'GET') {
        res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' });
        res.write('retry: 1000\n\n');
        res.__isLoopback = isLoopback;
        clients.add(res);
        req.on('close', () => clients.delete(res));
        return;
      }
      send(res, 404, { error: 'not found' });
    } catch (e) {
      const msg = String(e?.message || e);
      const isClientErr = /Content-Type|Malformed JSON|JSON body|Payload too large|安全保护/.test(msg);
      send(res, isClientErr ? 400 : 500, { error: msg });
    }
  });

  let timer;
  const lastAssetMtime = () => {
    let max = 0;
    for (const sub of [path.join(curDir, 'assets'), path.join(curDir, '.appbench', 'assets')]) {
      try {
        for (const f of fs.readdirSync(sub)) {
          const st = fs.statSync(path.join(sub, f));
          if (st.mtimeMs > max) max = st.mtimeMs;
        }
      } catch {}
    }
    return max;
  };
  const notifyChange = (file) => {
    clearTimeout(timer);
    timer = setTimeout(() => broadcast({ type: 'change', file: file ? String(file) : null, dir: curDir, assetTs: lastAssetMtime() }), 80);
  };
  const startPolling = (watchDir) => {
    if (pollInterval) clearInterval(pollInterval);
    const snap = (d, base = '') => {
      const m = new Map();
      let entries = [];
      try { entries = fs.readdirSync(d, { withFileTypes: true }); } catch { return m; }
      for (const e of entries) {
        const rel = base ? `${base}/${e.name}` : e.name;
        const full = path.join(d, e.name);
        if (e.isDirectory()) {
          for (const [k, v] of snap(full, rel)) m.set(k, v);
        } else {
          try { const st = fs.statSync(full); m.set(rel, `${st.mtimeMs}:${st.size}`); } catch {}
        }
      }
      return m;
    };
    let prev = snap(watchDir);
    pollInterval = setInterval(() => {
      const next = snap(watchDir);
      let changed = null;
      if (next.size !== prev.size) {
        for (const k of next.keys()) if (!prev.has(k)) { changed = k; break; }
        if (!changed) for (const k of prev.keys()) if (!next.has(k)) { changed = k; break; }
      } else {
        for (const [k, v] of next) if (prev.get(k) !== v) { changed = k; break; }
      }
      prev = next;
      if (changed) notifyChange(changed);
    }, 600);
    pollInterval.unref();
  };
  const bindDirWatcher = (watchDir) => {
    if (dirWatcher) { try { dirWatcher.close(); } catch {} dirWatcher = null; }
    if (pollInterval) { clearInterval(pollInterval); pollInterval = null; }
    try {
      dirWatcher = fs.watch(watchDir, { recursive: true }, (_ev, file) => notifyChange(file));
      dirWatcher.on('error', () => {
        try { dirWatcher?.close(); } catch {}
        dirWatcher = null;
        startPolling(watchDir);
      });
    } catch {
      startPolling(watchDir);
    }
  };
  const switchActiveDir = (nextDir, { updateRegistry = true } = {}) => {
    const abs = assertSafeProjectDir(nextDir);
    if (updateRegistry) setActiveProjectDir(abs);
    if (abs === curDir) {
      notifyChange('project-refreshed');
      return;
    }
    curDir = abs;
    project = new Project(curDir);
    bindDirWatcher(curDir);
    notifyChange('project-switched');
  };
  bindDirWatcher(curDir);

  try {
    fs.mkdirSync(path.dirname(REGISTRY_FILE), { recursive: true, mode: 0o700 });
    if (!fs.existsSync(REGISTRY_FILE)) setActiveProjectDir(curDir);
    fs.watch(path.dirname(REGISTRY_FILE), (_ev, fname) => {
      if (fname && fname !== path.basename(REGISTRY_FILE)) return;
      try {
        const reg = JSON.parse(fs.readFileSync(REGISTRY_FILE, 'utf8'));
        if (reg?.activeDir && path.resolve(reg.activeDir) !== curDir && fs.existsSync(reg.activeDir)) {
          switchActiveDir(reg.activeDir, { updateRegistry: false });
        } else {
          notifyChange('registry-updated');
        }
      } catch {}
    }).unref?.();
  } catch {}

  setInterval(() => { for (const c of clients) c.write(': ping\n\n'); }, 25000).unref();

  let attempts = 0;
  server.on('error', (e) => {
    if (e.code === 'EADDRINUSE' && autoPort && attempts < 15) {
      attempts++;
      activePort++;
      server.listen(activePort);
      return;
    }
    if (quiet) {
      console.error(`[screenbench] Workbench server error on port ${activePort}: ${e.message || e}`);
      return;
    }
    console.error(e.code === 'EADDRINUSE' ? `端口 ${activePort} 已被占用，可用 --port 指定其他端口` : e);
    process.exit(1);
  });
  server.listen(activePort, () => {
    if (onReady) onReady(activePort);
    if (quiet) {
      console.error(`[screenbench] Visual Workbench running at http://localhost:${activePort}/#project`);
      return;
    }
    console.log(`\n  ScreenBench 可视化工作台已启动\n`);
    console.log(`  ★ 多屏项目画布 (AI 网页预览请务必指向此链接，勿指向单个 /screen/xxx):`);
    console.log(`    http://localhost:${activePort}/#project\n`);
    console.log(`  风格总览: http://localhost:${activePort}`);
    if (lan) {
      console.log(`  手机预览: http://${lanIp()}:${activePort}/m?t=${lanToken} （同一 Wi-Fi 一次性令牌保护）`);
    } else {
      console.log(`  本机隔离: 默认仅绑定 127.0.0.1（如需手机真机扫码预览，请加 --lan 参数启动）`);
    }
    console.log(`  当前项目: ${curDir} （可在工作台顶栏随时新建/切换多个项目）\n`);
    console.log(`  MCP 配置（加到你的 Agent 里）:`);
    console.log(JSON.stringify({ mcpServers: { screenbench: mcpConfig(curDir) } }, null, 2).replace(/^/gm, '  '));
    console.log('');
    checkLatestVersion({ timeoutMs: 1500 })
      .then((info) => {
        if (info?.hasUpdate) {
          console.log(`  💡 发现新版本 v${info.latest}（当前 v${info.current}），运行 screenbench update 一键升级！\n`);
        }
      })
      .catch(() => {});
  });
  return server;
}
