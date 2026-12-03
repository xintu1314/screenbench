import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const STYLES_DIR = path.join(ROOT, 'styles');
export const APPBENCH_HOME = path.join(os.homedir(), '.appbench');
export const PRO_DIR = path.join(APPBENCH_HOME, 'pro');
export const REGISTRY_FILE = path.join(APPBENCH_HOME, 'projects.json');
export const WORKSPACE_PROJECTS_DIR = path.join(APPBENCH_HOME, 'projects');
export const FREE_STYLES = new Set(['calm', 'waylight', 'hera', 'studio', 'editorial', 'matcha', 'pureai']);
export const FREE_MOTIONS = new Set([
  'ai-thought-pill',
  'dynamic-island-morph',
  'magnetic-dock',
  'six-dot-orbit',
  'copy-button',
  'cart-badge',
  'text-reveal',
  'breath-orb',
]);

const FORBIDDEN_SYSTEM_PREFIXES = [
  '/etc',
  '/private/etc',
  '/usr',
  '/bin',
  '/sbin',
  '/System',
  '/Library',
  '/proc',
  '/sys',
  '/dev',
];

const FORBIDDEN_HOME_SUBDIRS = [
  '.ssh',
  '.gnupg',
  '.aws',
  '.kube',
  '.npm',
  '.docker',
  '.config',
  'Library',
  'AppData',
  '.gemini',
  '.claude',
  '.cursor',
  '.codex',
  '.codeium',
];

function resolveWithExistingAncestor(absPath) {
  let cur = absPath;
  const tail = [];
  while (!fs.existsSync(cur)) {
    const parent = path.dirname(cur);
    if (parent === cur) break;
    tail.unshift(path.basename(cur));
    cur = parent;
  }
  let realBase = cur;
  try {
    if (fs.existsSync(cur)) realBase = fs.realpathSync(cur);
  } catch {}
  return tail.length > 0 ? path.join(realBase, ...tail) : realBase;
}

/**
 * Validates that a project directory is never a system root, bare $HOME, or sensitive credential directory
 * (resolves ancestor symlinks even before the target leaf folder exists — REM-10).
 */
export function assertSafeProjectDir(rawDir) {
  if (!rawDir || typeof rawDir !== 'string') {
    throw new Error('无效的项目目录路径');
  }
  const abs = path.resolve(rawDir);
  const real = resolveWithExistingAncestor(abs);

  const parsed = path.parse(real);
  if (real === parsed.root) {
    throw new Error(`安全保护：禁止将文件系统根目录 (${real}) 作为项目目录`);
  }

  for (const sysPrefix of FORBIDDEN_SYSTEM_PREFIXES) {
    if (real === sysPrefix || real.startsWith(sysPrefix + path.sep)) {
      throw new Error(`安全保护：禁止访问系统受保护目录 (${real})`);
    }
  }

  const home = os.homedir();
  let realHome = home;
  try {
    if (fs.existsSync(home)) realHome = fs.realpathSync(home);
  } catch {}

  if (real === home || real === realHome) {
    throw new Error('安全保护：禁止直接将用户主目录 (~) 作为设计目录，请使用子目录（如 ./design）');
  }

  const realAppbenchHome = resolveWithExistingAncestor(APPBENCH_HOME);
  const realManagedProjects = resolveWithExistingAncestor(WORKSPACE_PROJECTS_DIR);
  if (
    (real === realAppbenchHome || real.startsWith(realAppbenchHome + path.sep)) &&
    !real.startsWith(realManagedProjects + path.sep)
  ) {
    throw new Error('安全保护：禁止将 ~/.appbench 内部配置或授权目录作为项目目录');
  }

  for (const sub of FORBIDDEN_HOME_SUBDIRS) {
    const p1 = path.join(home, sub);
    const p2 = path.join(realHome, sub);
    if (real === p1 || real.startsWith(p1 + path.sep) || real === p2 || real.startsWith(p2 + path.sep)) {
      throw new Error(`安全保护：禁止访问敏感配置目录 (~/${sub})`);
    }
  }

  return abs;
}

export function styleDir(id) {
  const safeId = slug(id);
  if (!safeId) return path.join(STYLES_DIR, '_invalid_');
  // Built-in free styles can never be shadowed/overwritten by ~/.appbench/pro/styles (REM-12)
  const builtinPath = path.join(STYLES_DIR, safeId);
  const builtinMeta = path.join(builtinPath, 'meta.json');
  if (fs.existsSync(builtinMeta)) {
    try {
      const m = JSON.parse(fs.readFileSync(builtinMeta, 'utf8'));
      if (m.tier !== 'pro') return builtinPath;
    } catch {}
  }
  const proPath = path.join(PRO_DIR, 'styles', safeId);
  if (fs.existsSync(path.join(proPath, 'meta.json'))) return proPath;
  return builtinPath;
}

export const slug = (s) =>
  String(s ?? '')
    .toLowerCase()
    .trim()
    .replace(/\.html$/, '')
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');

export function listShowcase(id) {
  const dir = path.join(styleDir(id), 'showcase');
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.html'))
    .sort()
    .map((f) => {
      const html = fs.readFileSync(path.join(dir, f), 'utf8');
      const m = html.match(/<!--\s*title:\s*(.*?)\s*-->/);
      const name = f.slice(0, -5);
      return { name, title: m ? m[1] : name, mtime: fs.statSync(path.join(dir, f)).mtimeMs };
    });
}

export function readShowcase(id, name) {
  const file = path.join(styleDir(id), 'showcase', `${slug(name)}.html`);
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
}

export function showcaseAsset(id, file) {
  return path.join(styleDir(id), 'showcase', 'assets', path.basename(file));
}

export function listStyles() {
  const seen = new Map();
  for (const base of [STYLES_DIR, path.join(PRO_DIR, 'styles')]) {
    if (!fs.existsSync(base)) continue;
    for (const d of fs.readdirSync(base, { withFileTypes: true })) {
      if (!d.isDirectory()) continue;
      const metaPath = path.join(base, d.name, 'meta.json');
      if (!fs.existsSync(metaPath)) continue;
      const sc = listShowcase(d.name);
      const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
      seen.set(d.name, {
        id: d.name,
        tier: meta.tier === 'pro' ? 'pro' : 'free',
        hasShowcase: sc.length > 0,
        showcaseCount: sc.length,
        cover: sc[0]?.name || null,
        ...meta,
      });
    }
  }
  const all = [...seen.values()].sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
  // Interleave commercial Pro styles (newest flagship first) with Free styles 1:1 so Pro shines in the first rows
  const pros = all.filter((s) => s.tier === 'pro').reverse();
  const frees = all.filter((s) => s.tier !== 'pro');
  const mixed = [];
  const maxLen = Math.max(pros.length, frees.length);
  for (let i = 0; i < maxLen; i++) {
    if (i < pros.length) mixed.push(pros[i]);
    if (i < frees.length) mixed.push(frees[i]);
  }
  return mixed;
}

export function styleFile(id, file) {
  const safeFile = path.basename(String(file || ''));
  const fp = path.join(styleDir(id), safeFile);
  if (!fs.existsSync(fp)) throw new Error(`未知风格文件: ${id}/${safeFile}`);
  return fs.readFileSync(fp, 'utf8');
}

export const readDoc = (name) => fs.readFileSync(path.join(ROOT, 'docs', path.basename(name)), 'utf8');
export const baseCss = () => fs.readFileSync(path.join(STYLES_DIR, '_base.css'), 'utf8');

/* ---- 全局多项目注册表 (~/.appbench/projects.json) ---- */
function readRegistryRaw() {
  try {
    if (!fs.existsSync(REGISTRY_FILE)) return { activeDir: '', projects: [] };
    const d = JSON.parse(fs.readFileSync(REGISTRY_FILE, 'utf8'));
    return {
      activeDir: typeof d?.activeDir === 'string' ? d.activeDir : '',
      projects: Array.isArray(d?.projects) ? d.projects : [],
    };
  } catch {
    return { activeDir: '', projects: [] };
  }
}

function writeRegistryRaw(data) {
  fs.mkdirSync(APPBENCH_HOME, { recursive: true, mode: 0o700 });
  fs.writeFileSync(REGISTRY_FILE, JSON.stringify(data, null, 2), { mode: 0o600 });
}

function defaultProjectName(absDir) {
  const base = path.basename(absDir);
  if (base === 'design' || base === '.design' || base === 'screens') {
    return path.basename(path.dirname(absDir)) || base || '未命名项目';
  }
  return base || '未命名项目';
}

export function registerProjectDir(dir, { name = '', setActive = false } = {}) {
  const absDir = assertSafeProjectDir(dir);
  const reg = readRegistryRaw();
  let entry = reg.projects.find((p) => path.resolve(p.dir || '') === absDir);
  const now = Date.now();
  if (!entry) {
    entry = { dir: absDir, name: name || '', updatedAt: now };
    reg.projects.unshift(entry);
  } else {
    entry.updatedAt = now;
    if (name) entry.name = name;
  }
  if (setActive || !reg.activeDir) reg.activeDir = absDir;
  writeRegistryRaw(reg);
  return absDir;
}

export function getActiveProjectDir(fallbackDir) {
  const reg = readRegistryRaw();
  if (reg.activeDir && fs.existsSync(reg.activeDir)) {
    try {
      return assertSafeProjectDir(reg.activeDir);
    } catch {}
  }
  if (fallbackDir) {
    const abs = assertSafeProjectDir(fallbackDir);
    registerProjectDir(abs, { setActive: true });
    return abs;
  }
  return assertSafeProjectDir('design');
}

export function setActiveProjectDir(dir) {
  const absDir = assertSafeProjectDir(dir);
  fs.mkdirSync(path.join(absDir, '.appbench'), { recursive: true });
  return registerProjectDir(absDir, { setActive: true });
}

export function removeRegisteredProject(dir) {
  const absDir = path.resolve(dir);
  const reg = readRegistryRaw();
  reg.projects = reg.projects.filter((p) => path.resolve(p.dir || '') !== absDir);
  if (reg.activeDir && path.resolve(reg.activeDir) === absDir) {
    reg.activeDir = reg.projects[0]?.dir || '';
  }
  writeRegistryRaw(reg);
  return reg;
}

export function createManagedProject({ name, style = '', customDir = '' } = {}) {
  const cleanTitle = String(name || '').trim() || '新产品原型';
  let targetDir = '';
  if (customDir && String(customDir).trim()) {
    const raw = String(customDir).trim().replace(/^~(?=$|\/|\\)/, os.homedir());
    targetDir = assertSafeProjectDir(raw);
  } else {
    const folderSlug = slug(cleanTitle) || `proj-${Date.now().toString(36)}`;
    let candidate = path.join(WORKSPACE_PROJECTS_DIR, folderSlug);
    let idx = 2;
    while (fs.existsSync(candidate) && fs.readdirSync(candidate).some((f) => f.endsWith('.html'))) {
      candidate = path.join(WORKSPACE_PROJECTS_DIR, `${folderSlug}-${idx++}`);
    }
    targetDir = assertSafeProjectDir(candidate);
  }
  const proj = new Project(targetDir);
  const styles = listStyles();
  const chosenStyle = styles.some((s) => s.id === style) ? style : styles[0]?.id || 'calm';
  proj.setState({ project: cleanTitle, style: chosenStyle });
  registerProjectDir(targetDir, { name: cleanTitle, setActive: true });
  return proj;
}

export function listRegisteredProjects(currentDir = '') {
  const reg = readRegistryRaw();
  const styles = listStyles();
  const curAbs = currentDir ? path.resolve(currentDir) : reg.activeDir ? path.resolve(reg.activeDir) : '';
  if (curAbs && !reg.projects.some((p) => path.resolve(p.dir || '') === curAbs) && fs.existsSync(curAbs)) {
    try {
      assertSafeProjectDir(curAbs);
      reg.projects.unshift({ dir: curAbs, name: '', updatedAt: Date.now() });
      writeRegistryRaw(reg);
    } catch {}
  }
  const out = [];
  const seen = new Set();
  for (const item of reg.projects) {
    if (!item?.dir) continue;
    let abs = '';
    try {
      abs = assertSafeProjectDir(item.dir);
    } catch {
      continue;
    }
    if (seen.has(abs) || !fs.existsSync(abs)) continue;
    seen.add(abs);
    let st = {};
    try {
      st = JSON.parse(fs.readFileSync(path.join(abs, '.appbench', 'state.json'), 'utf8')) || {};
    } catch {}
    let screenCount = 0;
    try {
      screenCount = fs.readdirSync(abs).filter((f) => f.endsWith('.html')).length;
    } catch {}
    const styleObj = styles.find((s) => s.id === st.style) || styles[0];
    const projName = st.project || item.name || defaultProjectName(abs);
    out.push({
      dir: abs,
      name: projName,
      style: styleObj?.id || 'calm',
      styleName: styleObj?.name || st.style || '柔光治愈',
      swatch: styleObj?.swatch || [],
      screenCount,
      active: abs === curAbs,
      updatedAt: item.updatedAt || 0,
    });
  }
  return out.sort((a, b) => Number(b.active) - Number(a.active) || b.updatedAt - a.updatedAt);
}

export class Project {
  constructor(dir) {
    this.dir = assertSafeProjectDir(dir);
    this.metaDir = path.join(this.dir, '.appbench');
    fs.mkdirSync(this.metaDir, { recursive: true });
    registerProjectDir(this.dir);
  }

  readJSON(file, fallback) {
    try {
      return JSON.parse(fs.readFileSync(path.join(this.metaDir, file), 'utf8'));
    } catch {
      return fallback;
    }
  }

  writeJSON(file, data) {
    fs.writeFileSync(path.join(this.metaDir, file), JSON.stringify(data, null, 2));
  }

  get state() {
    const s = this.readJSON('state.json', {});
    const styles = listStyles();
    if (!styles.some((x) => x.id === s.style)) s.style = styles[0]?.id;
    if (!s.project) s.project = defaultProjectName(this.dir);
    return s;
  }

  setState(patch) {
    const next = { ...this.state, ...patch };
    this.writeJSON('state.json', next);
    registerProjectDir(this.dir, { name: next.project || '' });
    return next;
  }

  screens() {
    let assetMax = 0;
    for (const sub of [path.join(this.dir, 'assets'), path.join(this.metaDir, 'assets')]) {
      try {
        for (const f of fs.readdirSync(sub)) {
          const st = fs.statSync(path.join(sub, f));
          if (st.mtimeMs > assetMax) assetMax = st.mtimeMs;
        }
      } catch {}
    }
    return fs
      .readdirSync(this.dir)
      .filter((f) => f.endsWith('.html'))
      .sort()
      .map((f) => {
        const full = path.join(this.dir, f);
        const html = fs.readFileSync(full, 'utf8');
        const m = html.match(/<!--\s*title:\s*(.*?)\s*-->/);
        const name = f.slice(0, -5);
        const fileMtime = fs.statSync(full).mtimeMs;
        return { name, title: m ? m[1] : name, mtime: Math.max(fileMtime, assetMax) };
      });
  }

  readScreen(name) {
    const file = path.join(this.dir, `${slug(name)}.html`);
    return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
  }

  writeScreen(name, title, html) {
    const n = slug(name);
    if (!n) throw new Error('name 无效：请使用小写字母、数字和连字符，例如 01-home');
    const cleanTitle = String(title || n).replace(/-->/g, '').trim();
    const body = String(html ?? '').replace(/^\s*<!--\s*title:.*?-->\s*/, '').trim();
    fs.writeFileSync(path.join(this.dir, `${n}.html`), `<!-- title: ${cleanTitle} -->\n${body}\n`);
    return n;
  }

  deleteScreen(name) {
    const file = path.join(this.dir, `${slug(name)}.html`);
    const existed = fs.existsSync(file);
    fs.rmSync(file, { force: true });
    return existed;
  }

  feedback() {
    return this.readJSON('feedback.json', []);
  }

  addFeedback(item) {
    const list = this.feedback();
    const id = list.reduce((m, x) => Math.max(m, x.id), 0) + 1;
    const fb = { id, created: new Date().toISOString(), resolved: false, ...item };
    list.push(fb);
    this.writeJSON('feedback.json', list);
    return fb;
  }

  resolveFeedback(id, note) {
    const list = this.feedback();
    const fb = list.find((x) => x.id === id);
    if (!fb) return null;
    fb.resolved = true;
    fb.resolvedAt = new Date().toISOString();
    if (note) fb.note = note;
    this.writeJSON('feedback.json', list);
    return fb;
  }

  deleteFeedback(id) {
    this.writeJSON('feedback.json', this.feedback().filter((x) => x.id !== id));
  }

  updateFeedback(id, text) {
    const list = this.feedback();
    const fb = list.find((x) => x.id === id);
    if (!fb) return null;
    fb.text = text;
    fb.edited = new Date().toISOString();
    this.writeJSON('feedback.json', list);
    return fb;
  }

  /* ---- 私有设计规范 / 品牌 Tokens / 组件库 ---- */
  get componentsDir() {
    return path.join(this.dir, 'components');
  }

  customTokens() {
    const f = path.join(this.dir, 'tokens.css');
    return fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '';
  }

  writeCustomTokens(css) {
    fs.writeFileSync(path.join(this.dir, 'tokens.css'), String(css ?? ''));
  }

  customRules() {
    const f = path.join(this.dir, 'rules.md');
    return fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '';
  }

  writeCustomRules(md) {
    fs.writeFileSync(path.join(this.dir, 'rules.md'), String(md ?? ''));
  }

  listComponents() {
    if (!fs.existsSync(this.componentsDir)) return [];
    return fs
      .readdirSync(this.componentsDir)
      .filter((f) => f.endsWith('.html'))
      .sort()
      .map((f) => {
        const full = path.join(this.componentsDir, f);
        const html = fs.readFileSync(full, 'utf8');
        const name = f.slice(0, -5);
        const title = (html.match(/<!--\s*title:\s*(.*?)\s*-->/) || [])[1] || name;
        const desc = (html.match(/<!--\s*desc:\s*(.*?)\s*-->/) || [])[1] || '';
        const hasCss = fs.existsSync(path.join(this.componentsDir, `${name}.css`));
        return { name, title, desc, hasCss, mtime: fs.statSync(full).mtimeMs };
      });
  }

  readComponent(name) {
    const n = slug(name);
    const htmlFile = path.join(this.componentsDir, `${n}.html`);
    if (!fs.existsSync(htmlFile)) return null;
    const cssFile = path.join(this.componentsDir, `${n}.css`);
    const raw = fs.readFileSync(htmlFile, 'utf8');
    const title = (raw.match(/<!--\s*title:\s*(.*?)\s*-->/) || [])[1] || n;
    const desc = (raw.match(/<!--\s*desc:\s*(.*?)\s*-->/) || [])[1] || '';
    const html = raw
      .replace(/^\s*<!--\s*title:.*?-->\s*/m, '')
      .replace(/^\s*<!--\s*desc:.*?-->\s*/m, '')
      .trim();
    const css = fs.existsSync(cssFile) ? fs.readFileSync(cssFile, 'utf8') : '';
    return { name: n, title, desc, html, css };
  }

  writeComponent(name, { title, desc, html, css } = {}) {
    const n = slug(name);
    if (!n) throw new Error('组件名无效：请使用小写字母、数字和连字符，例如 vip-card');
    fs.mkdirSync(this.componentsDir, { recursive: true });
    const cleanTitle = String(title || n).replace(/-->/g, '').trim();
    const cleanDesc = desc ? String(desc).replace(/-->/g, '').trim() : '';
    const clean = String(html ?? '')
      .replace(/^\s*<!--\s*title:.*?-->\s*/m, '')
      .replace(/^\s*<!--\s*desc:.*?-->\s*/m, '')
      .trim();
    const header = `<!-- title: ${cleanTitle} -->\n${cleanDesc ? `<!-- desc: ${cleanDesc} -->\n` : ''}`;
    fs.writeFileSync(path.join(this.componentsDir, `${n}.html`), `${header}${clean}\n`);
    const cssFile = path.join(this.componentsDir, `${n}.css`);
    if (css != null) {
      if (String(css).trim()) fs.writeFileSync(cssFile, String(css));
      else fs.rmSync(cssFile, { force: true });
    }
    return n;
  }

  deleteComponent(name) {
    const n = slug(name);
    const htmlFile = path.join(this.componentsDir, `${n}.html`);
    const cssFile = path.join(this.componentsDir, `${n}.css`);
    const existed = fs.existsSync(htmlFile);
    fs.rmSync(htmlFile, { force: true });
    fs.rmSync(cssFile, { force: true });
    return existed;
  }
}
