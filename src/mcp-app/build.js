import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const OUT_DIR = path.join(ROOT, 'dist-mcp-app');

export async function buildMcpApp() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const css = fs.readFileSync(path.join(__dirname, 'studio.css'), 'utf8');
  const bundled = await esbuild.build({
    entryPoints: [path.join(__dirname, 'studio-ui.js')],
    bundle: true,
    write: false,
    format: 'iife',
    target: 'es2022',
    minify: true,
  });
  const js = bundled.outputFiles[0].text;

  const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>AppBench Studio</title>
<style>${css}</style>
</head>
<body>
<div id="root"></div>
<script>${js.replaceAll('</script>', '<\\/script>')}</script>
</body>
</html>`;

  const outPath = path.join(OUT_DIR, 'studio.html');
  fs.writeFileSync(outPath, html, 'utf8');
  const kb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
  console.log(`Built MCP App -> ${outPath} (${kb} KB)`);
  return outPath;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await buildMcpApp();
}
