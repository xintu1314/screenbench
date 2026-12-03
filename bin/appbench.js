#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    dir: { type: 'string' },
    port: { type: 'string' },
    style: { type: 'string' },
    lan: { type: 'boolean' },
    version: { type: 'boolean', short: 'v' },
    help: { type: 'boolean', short: 'h' },
  },
});

const rawCmd = positionals[0] || '';
const cwd = process.cwd();
const home = os.homedir();
const inBareHomeOrDesktop =
  !rawCmd &&
  !values.dir &&
  !process.env.APPBENCH_DIR &&
  (cwd === home || cwd === path.join(home, 'Desktop')) &&
  !fs.existsSync(path.join(cwd, 'package.json')) &&
  !fs.existsSync(path.join(cwd, 'design'));

const cmd = values.version ? 'version' : inBareHomeOrDesktop ? 'quickstart' : rawCmd || 'serve';
const dir = path.resolve(values.dir || process.env.APPBENCH_DIR || 'design');
const hasExplicitDir = Boolean(values.dir || process.env.APPBENCH_DIR);
const rawPort = Number(values.port || process.env.APPBENCH_PORT || 4310);
const port = Number.isInteger(rawPort) && rawPort >= 1024 && rawPort <= 65535 ? rawPort : 4310;

const HELP = `ScreenBench — 面向 AI Agent 的多屏 UI 设计系统与 MCP 可视化工作台

用法:
  screenbench setup    [claude|cursor|codex|antigravity|windsurf|all] [--dir ./design]  一行命令自动接入你的 AI Agent
  screenbench serve    [--dir ./design] [--port 4310] [--lan]  启动本地多屏可视化工作台（默认仅监听 127.0.0.1）
  screenbench mcp      [--dir ./design] [--port 4310]          以 MCP(stdio) 运行（自动在后台启动工作台）
  screenbench context  [--dir ./design] [--style <id>]         输出完整设计上下文（tokens.css + 标杆参考源码 + 多屏规范，Agent 动笔前必读）
  screenbench projects                                         列出工作区中管理的全部多屏项目与当前激活项目
  screenbench styles                                           列出全部可用视觉风格与适用场景
  screenbench update                                           一键升级 CLI 到最新 npm 版本（若已激活 Pro 自动同步最新商业包）
  screenbench login    <SBSYNC-TOKEN>                          绑定官网云空间同步口令（免费版支持同步 1 个项目，Pro 支持 20 个）
  screenbench activate <SCREENBENCH-PRO-KEY>                   输入激活码一键下载并解锁商业 Pro 风格库
  screenbench install  <screenbench-pro.tar.gz>                离线安装 Pro 资产包到 ~/.appbench/pro/

--dir    设计文件所在目录（默认 ./design）
--port   工作台端口（默认 4310）
--lan    开启同一 Wi-Fi 手机扫码预览（附带一次性令牌鉴权）
--style  在 context 命令中同时切换项目当前风格（如 editorial / waylight / calm / studio）`;

if (values.help || cmd === 'help') {
  console.log(HELP);
  const { printCliUpdateBanner } = await import('../src/updater.js');
  await printCliUpdateBanner();
} else if (cmd === 'quickstart') {
  const { getLocalVersion, printCliUpdateBanner } = await import('../src/updater.js');
  console.log(`\n  ScreenBench v${getLocalVersion()} — AI 多屏 UI 设计系统与本地 MCP 工作台\n`);
  console.log(`  检测到你当前位于主目录/桌面 (${cwd})，为避免误建空目录，请先进入你的项目文件夹执行：\n`);
  console.log(`    1. 一键接入你的 AI Agent：  screenbench setup --dir ./design`);
  console.log(`    2. 启动本地多屏可视化画布： screenbench serve --dir ./design`);
  console.log(`    3. 查看全部子命令帮助：     screenbench --help\n`);
  await printCliUpdateBanner();
} else if (cmd === 'version' || cmd === '-v' || cmd === '--version') {
  const { getLocalVersion, printCliUpdateBanner } = await import('../src/updater.js');
  console.log(`screenbench v${getLocalVersion()}`);
  await printCliUpdateBanner();
} else if (cmd === 'update' || cmd === 'upgrade') {
  const { runCliUpdate } = await import('../src/updater.js');
  await runCliUpdate();
} else if (cmd === 'sync-pro') {
  const { runCliUpdate } = await import('../src/updater.js');
  await runCliUpdate({ syncProOnly: true });
} else if (cmd === 'setup' || cmd === 'init') {
  const { runSetup } = await import('../src/setup.js');
  runSetup({ target: positionals[1] || 'all', dirArg: values.dir || './design' });
  const { printCliUpdateBanner } = await import('../src/updater.js');
  await printCliUpdateBanner();
} else if (cmd === 'serve') {
  const { startServer } = await import('../src/server.js');
  startServer({ dir, port, autoPort: !values.port, lan: Boolean(values.lan) });
} else if (cmd === 'mcp') {
  const { startMcp } = await import('../src/mcp.js');
  await startMcp({ dir, port, explicitDir: hasExplicitDir });
} else if (cmd === 'context') {
  const { Project, listStyles, getActiveProjectDir } = await import('../src/project.js');
  const { buildDesignContextText } = await import('../src/mcp.js');
  const targetDir = values.dir || process.env.APPBENCH_DIR ? dir : getActiveProjectDir(dir);
  const project = new Project(targetDir);
  if (values.style) {
    if (!listStyles().some((s) => s.id === values.style)) {
      console.error(`未知风格: ${values.style}。运行 screenbench styles 查看可用风格。`);
      process.exit(1);
    }
    project.setState({ style: values.style });
  }
  console.log(buildDesignContextText(project, `http://localhost:${port}/#project`));
} else if (cmd === 'projects') {
  const { listRegisteredProjects, getActiveProjectDir } = await import('../src/project.js');
  const list = listRegisteredProjects(getActiveProjectDir(dir));
  for (const p of list) {
    console.log(`${p.active ? '★' : ' '} ${p.name} (${p.screenCount} 屏 · ${p.styleName}) -> ${p.dir}`);
  }
} else if (cmd === 'styles') {
  const { listStyles } = await import('../src/project.js');
  for (const s of listStyles()) {
    console.log(`${s.id.padEnd(14)} ${s.name}（${s.category || ''}） — ${s.scene || s.summary}`);
  }
} else if (cmd === 'login') {
  const { saveCloudSyncCredential } = await import('../src/cloud-sync.js');
  try {
    saveCloudSyncCredential(positionals[1]);
    console.log('\n  ✓ 官网云空间同步口令绑定成功！现在可在本地工作台点击「☁️ 同步云端」或让 Agent 调用 sync_cloud_project 上传项目。\n');
  } catch (err) {
    console.error(`绑定失败：${err?.message || err}`);
    process.exit(1);
  }
} else if (cmd === 'activate') {
  const { activatePro } = await import('../src/activate-pro.js');
  await activatePro(positionals[1]);
} else if (cmd === 'install') {
  const { installPro } = await import('../src/activate-pro.js');
  installPro(positionals[1]);
} else {
  console.error(`未知命令: ${cmd}\n\n${HELP}`);
  process.exit(1);
}
