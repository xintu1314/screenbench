// ScreenBench Open-Source Motion Library (8 Free Native Physics Micro-Motions)
// Additional 42 commercial Pro micro-motions unlock automatically via `screenbench activate` or at https://screenbench.dev/studio/
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const BASE_MOTIONS = [
  {
    "id": "ai-thought-pill",
    "num": "01",
    "orig": true,
    "name": "AI 思考流光胶囊",
    "en": "AI Thought Pill",
    "category": "AI 原生",
    "desc": "AppBench 原创：旋转银白流光边框 + 呼吸状态点 + 垂直翻转多阶段推理提示，专为 Agent 对话打造。",
    "html": "<div class=\"atp\"><div class=\"atp-in\"><span class=\"atp-dot\" id=\"atpD\"></span><div class=\"atp-vp\"><div class=\"atp-tr\" id=\"atpT\"><span>Reading tokens...</span><span>Composing UI...</span><span>✓ 3 screens ready</span></div></div></div></div>",
    "css": ".atp{position:relative;padding:1.5px;border-radius:999px;overflow:hidden;background:var(--border)}\n.atp::before{content:\"\";position:absolute;inset:-140%;background:conic-gradient(from 0deg,transparent 0 260deg,rgba(255,255,255,.85) 315deg,transparent 360deg);animation:atpSpin 2.6s linear infinite}\n@keyframes atpSpin{to{transform:rotate(360deg)}}\n.atp-in{position:relative;z-index:1;height:36px;padding:0 15px;border-radius:999px;background:var(--bg);display:flex;align-items:center;gap:9px}\n.atp-dot{width:7px;height:7px;border-radius:50%;background:var(--fg);box-shadow:0 0 10px var(--fg);animation:atpB 1.2s ease-in-out infinite}\n@keyframes atpB{0%,100%{transform:scale(.75);opacity:.45}50%{transform:scale(1.18);opacity:1}}\n.atp-vp{height:16px;overflow:hidden}\n.atp-tr{display:flex;flex-direction:column;transition:transform .52s var(--spring)}\n.atp-tr span{height:16px;line-height:16px;font-size:11.5px;font-weight:600;color:var(--fg);white-space:nowrap}",
    "js": "const tr=root.getElementById('atpT');let i=0;\nsetInterval(()=>{i=(i+1)%3;tr.style.transform='translateY(-'+(i*16)+'px)';},1650);"
  },
  {
    "id": "dynamic-island-morph",
    "num": "02",
    "orig": true,
    "name": "灵动岛多态变形",
    "en": "Dynamic Island",
    "category": "AI 原生",
    "desc": "AppBench 原创：紧凑态 → 声纹聆听态 → 支付确认态三段弹簧宽高过冲变形，点击可手动切换。",
    "html": "<button class=\"dim\" id=\"dim\"><span class=\"dim-d\"></span><span class=\"dim-t\" id=\"dimT\">AppBench AI</span><span class=\"dim-w\"><i></i><i></i><i></i><i></i></span></button>",
    "css": ".dim{height:30px;width:112px;padding:0 12px;border-radius:999px;background:#000;border:1px solid rgba(255,255,255,.16);color:#fff;display:flex;align-items:center;justify-content:space-between;gap:8px;overflow:hidden;box-shadow:0 14px 28px -10px rgba(0,0,0,.85);transition:width .54s var(--spring),height .54s var(--spring),border-radius .54s var(--spring)}\n.dim.s1{width:154px;height:40px;border-radius:20px}\n.dim.s2{width:134px;height:34px;background:#f4f4f5;color:#0d0d0f;border-color:#fff}\n.dim-d{width:7px;height:7px;border-radius:50%;background:#fff;flex:none;transition:background .3s}\n.dim.s2 .dim-d{background:#0d0d0f}\n.dim-t{font-size:11px;font-weight:600;white-space:nowrap;flex:1;text-align:left}\n.dim-w{display:none;align-items:center;gap:2.5px;height:14px}\n.dim.s1 .dim-w{display:flex}\n.dim-w i{width:2.5px;border-radius:99px;background:#fff;animation:dimW .55s ease-in-out infinite alternate}\n.dim-w i:nth-child(1){height:5px}.dim-w i:nth-child(2){height:14px;animation-delay:.12s}.dim-w i:nth-child(3){height:9px;animation-delay:.24s}.dim-w i:nth-child(4){height:12px;animation-delay:.08s}\n@keyframes dimW{0%{height:4px}100%{height:14px}}",
    "js": "const d=root.getElementById('dim'),t=root.getElementById('dimT');let s=0;\nconst labels=['AppBench AI','Listening...','✓ Paid ¥38'];\nfunction next(){s=(s+1)%3;d.className='dim'+(s===1?' s1':s===2?' s2':'');t.textContent=labels[s];}\nd.onclick=next;setInterval(next,1900);"
  },
  {
    "id": "magnetic-dock",
    "num": "04",
    "orig": true,
    "name": "桌面磁吸放大底栏",
    "en": "Magnetic Dock",
    "category": "移动手势",
    "desc": "AppBench 原创：高斯钟形曲线驱动的 5 图标底栏，光标掠过或自动巡航时邻近图标顺滑抬升放大。",
    "html": "<div class=\"md-bar\" id=\"mdBar\"><i>⌘</i><i>✦</i><i>◎</i><i>⚡</i><i>★</i></div>",
    "css": ".md-bar{display:flex;align-items:flex-end;gap:7px;padding:8px 10px;border-radius:16px;background:var(--surface);border:1px solid var(--border);height:48px}\n.md-bar i{width:24px;height:24px;border-radius:8px;background:rgba(255,255,255,.12);border:1px solid var(--border);font-style:normal;font-size:11px;color:var(--fg);display:grid;place-items:center;transform-origin:bottom center;will-change:transform;transition:background .2s}\n.md-bar i.is-hot{background:var(--fg);color:var(--bg)}",
    "js": "const bar=root.getElementById('mdBar'),items=[...bar.querySelectorAll('i')];\nlet hover=false,pos=2,t=0;\nbar.addEventListener('pointerenter',()=>hover=true);\nbar.addEventListener('pointerleave',()=>hover=false);\nbar.addEventListener('pointermove',e=>{const r=bar.getBoundingClientRect();pos=((e.clientX-r.left)/r.width)*(items.length-1);});\nfunction loop(){\n  if(!hover){t+=0.035;pos=(Math.sin(t)+1)/2*(items.length-1);}\n  items.forEach((el,i)=>{\n    const d=Math.abs(i-pos),g=Math.exp(-d*d*1.35);\n    const sc=1+g*0.48,ty=-g*8;\n    el.style.transform='translateY('+ty.toFixed(1)+'px) scale('+sc.toFixed(3)+')';\n    el.classList.toggle('is-hot',g>0.75);\n  });\n  requestAnimationFrame(loop);\n}\nloop();"
  },
  {
    "id": "six-dot-orbit",
    "num": "13",
    "name": "六点轨道加载",
    "en": "Six Dot Orbit",
    "category": "加载",
    "desc": "6 颗渐变半径的纯白圆点沿轨道匀速追逐，尾迹按指数衰减，极简优雅。",
    "html": "<div class=\"sdo\"><i style=\"--i:0\"></i><i style=\"--i:1\"></i><i style=\"--i:2\"></i><i style=\"--i:3\"></i><i style=\"--i:4\"></i><i style=\"--i:5\"></i></div>",
    "css": ".sdo{position:relative;width:54px;height:54px;animation:sdoSpin 1.25s linear infinite}\n.sdo i{position:absolute;left:50%;top:50%;width:9px;height:9px;margin:-4.5px;border-radius:50%;background:var(--fg);transform:rotate(calc(var(--i)*38deg)) translateY(-22px) scale(calc(1 - var(--i)*0.12));opacity:calc(1 - var(--i)*0.15)}\n@keyframes sdoSpin{to{transform:rotate(360deg)}}",
    "js": ""
  },
  {
    "id": "copy-button",
    "num": "22",
    "name": "一键复制变态按钮",
    "en": "Copy Button",
    "category": "按钮",
    "desc": "暗色「Copy link」胶囊点击后弹性切换为高亮纯白「✓ Copied」，图标与文案丝滑交错。",
    "html": "<button class=\"cp-b\" id=\"cpB\"><span class=\"cp-ic\" id=\"cpIc\">⧉</span><span id=\"cpTx\">Copy link</span></button>",
    "css": ".cp-b{height:38px;padding:0 18px;border-radius:999px;background:var(--surface);border:1px solid var(--border);color:var(--fg);font-size:12.5px;font-weight:600;display:inline-flex;align-items:center;gap:8px;transition:background .3s var(--ease),color .3s var(--ease),transform .38s var(--spring),border-color .3s}\n.cp-b.is-ok{background:var(--fg);color:var(--bg);border-color:var(--fg);transform:scale(1.05)}\n.cp-b:active{transform:scale(.93)}\n.cp-ic{font-size:13px;display:inline-block;transition:transform .35s var(--spring)}\n.cp-b.is-ok .cp-ic{transform:scale(1.15)}",
    "js": "const b=root.getElementById('cpB'),ic=root.getElementById('cpIc'),tx=root.getElementById('cpTx');\nlet lock=false;\nfunction fire(){\n  if(lock)return;lock=true;\n  b.classList.add('is-ok');ic.textContent='✓';tx.textContent='Copied';\n  setTimeout(()=>{b.classList.remove('is-ok');ic.textContent='⧉';tx.textContent='Copy link';lock=false;},1450);\n}\nb.onclick=fire;setInterval(fire,3000);"
  },
  {
    "id": "cart-badge",
    "num": "23",
    "name": "购物车角标弹跳",
    "en": "Cart Badge",
    "category": "按钮",
    "desc": "点击「+」加入商品时，购物袋轻弹且右上角纯白计数角标发生弹性缩放跃升。",
    "html": "<div class=\"cb-row\"><div class=\"cb-bag\" id=\"cbBag\"><svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z\"/><line x1=\"3\" y1=\"6\" x2=\"21\" y2=\"6\"/><path d=\"M16 10a4 4 0 0 1-8 0\"/></svg><span class=\"cb-num\" id=\"cbNum\">1</span></div><button class=\"cb-add\" id=\"cbAdd\">+</button></div>",
    "css": ".cb-row{display:flex;align-items:center;gap:10px}\n.cb-bag{position:relative;width:48px;height:44px;border-radius:14px;background:var(--surface);border:1px solid var(--border);display:grid;place-items:center;color:var(--fg);transition:transform .42s var(--spring)}\n.cb-bag.is-hop{transform:scale(1.12) translateY(-3px)}\n.cb-num{position:absolute;top:-7px;right:-7px;min-width:20px;height:20px;padding:0 5px;border-radius:999px;background:var(--fg);color:var(--bg);font-size:11px;font-weight:800;display:grid;place-items:center;transition:transform .38s var(--spring)}\n.cb-num.is-pop{transform:scale(1.38)}\n.cb-add{width:34px;height:34px;border-radius:11px;background:var(--fg);color:var(--bg);font-size:18px;font-weight:600;display:grid;place-items:center;transition:transform .25s var(--spring)}\n.cb-add:active{transform:scale(.85)}",
    "js": "const bag=root.getElementById('cbBag'),num=root.getElementById('cbNum'),add=root.getElementById('cbAdd');\nlet n=1;\nfunction bump(){\n  n=n>=9?1:n+1;num.textContent=n;\n  bag.classList.add('is-hop');num.classList.add('is-pop');\n  setTimeout(()=>{bag.classList.remove('is-hop');num.classList.remove('is-pop');},260);\n}\nadd.onclick=bump;setInterval(bump,2100);"
  },
  {
    "id": "text-reveal",
    "num": "26",
    "name": "逐字波浪揭示",
    "en": "Text Reveal",
    "category": "卡片",
    "desc": "字符级遮罩上下波浪翻转，以 45ms 错峰交错进入，点击可随时触发重播。",
    "html": "<div class=\"trv\" id=\"trv\"></div>",
    "css": ".trv{display:flex;overflow:hidden;padding:4px 2px;cursor:pointer;font-size:22px;font-weight:700;letter-spacing:-.02em;color:var(--fg)}\n.trv span{display:inline-block;transform:translateY(115%);opacity:0;transition:transform .58s var(--spring),opacity .35s ease}\n.trv.is-in span{transform:translateY(0);opacity:1}\n.trv.is-out span{transform:translateY(-115%);opacity:0}",
    "js": "const el=root.getElementById('trv');\nconst word='Moments';\nel.innerHTML=word.split('').map((c,i)=>'<span style=\"transition-delay:'+(i*42)+'ms\">'+c+'</span>').join('');\nfunction play(){\n  el.classList.remove('is-in','is-out');void el.offsetWidth;\n  el.classList.add('is-in');\n  setTimeout(()=>{el.classList.remove('is-in');el.classList.add('is-out');},1800);\n}\nplay();el.onclick=play;setInterval(play,2700);"
  },
  {
    "id": "breath-orb",
    "num": "33",
    "name": "呼吸引导光球",
    "en": "Breath Orb",
    "category": "加载",
    "desc": "纯白核心随正弦呼吸曲线舒缓缩放，外层双圈光环错峰跟随，适合冥想与语音对话态。",
    "html": "<div class=\"bo\"><i class=\"bo-r2\"></i><i class=\"bo-r1\"></i><b></b></div>",
    "css": ".bo{position:relative;width:82px;height:82px;display:grid;place-items:center}\n.bo b{width:34px;height:34px;border-radius:50%;background:var(--fg);animation:boCore 3.2s ease-in-out infinite}\n.bo i{position:absolute;border-radius:50%;border:1px solid rgba(255,255,255,.22)}\n.bo-r1{width:54px;height:54px;animation:boRing 3.2s ease-in-out infinite .15s}\n.bo-r2{width:74px;height:74px;opacity:.45;animation:boRing 3.2s ease-in-out infinite .3s}\n@keyframes boCore{0%,100%{transform:scale(.76)}50%{transform:scale(1.38)}}\n@keyframes boRing{0%,100%{transform:scale(.78);opacity:.15}50%{transform:scale(1.12);opacity:.48}}",
    "js": ""
  }
];

function loadAllMotions() {
  const proFile = path.join(os.homedir(), '.appbench', 'pro', 'motions.json');
  if (fs.existsSync(proFile)) {
    try {
      const extra = JSON.parse(fs.readFileSync(proFile, 'utf8'));
      if (Array.isArray(extra)) {
        const map = new Map(BASE_MOTIONS.map((m) => [m.id, m]));
        for (const m of extra) if (m?.id) map.set(m.id, m);
        return [...map.values()];
      }
    } catch {}
  }
  return BASE_MOTIONS;
}

export const MOTIONS = loadAllMotions();

export function motionStandaloneCode(m, headerComment) {
  const hdr = headerComment || `${m.name} (${m.en})`;
  const css = m.css.replace(/:host\(:not\(\.is-light\)\)\s*/g, '.is-dark ');
  const isOptics = m.category === '液态玻璃';
  const scriptBody = isOptics
    ? `(() => {\nconst root = document.currentScript?.previousElementSibling || document;\n${m.js}\n})();`
    : `(() => {\nconst root = document;\n${m.js}\n})();`;
  return `<!-- ${hdr} -->\n<style>\n${css}\n</style>\n${m.html}${m.js ? `\n<script>\n${scriptBody}\n</script>` : ''}`;
}

export function renderMotion(id, theme) {
  const m = MOTIONS.find((x) => x.id === id);
  if (!m) return null;
  const effectiveTheme = theme || m.defaultTheme || 'dark';
  const dark = effectiveTheme !== 'light';
  return `<!doctype html>
<html lang="zh-CN" class="${dark ? 'is-dark' : 'is-light'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
:root{
  --ease:cubic-bezier(.16,1,.3,1);
  --spring:cubic-bezier(.34,1.56,.64,1);
  --bg:${dark ? '#0c0c0e' : '#f5f5f3'};
  --fg:${dark ? '#f4f4f5' : '#111113'};
  --surface:${dark ? '#1b1b1f' : '#e8e8e4'};
  --muted:${dark ? '#71717a' : '#71717a'};
  --border:${dark ? 'rgba(255,255,255,.1)' : 'rgba(17,17,19,.1)'};
}
*{box-sizing:border-box;margin:0;padding:0}
html,body{height:100%;background:var(--bg);color:var(--fg);font-family:'Inter','Alibaba PuHuiTi 3.0',-apple-system,'PingFang SC',sans-serif;-webkit-font-smoothing:antialiased;display:grid;place-items:center;overflow:hidden}
button{font:inherit;color:inherit;background:none;border:0;cursor:pointer}
${m.css.replaceAll(':host(:not(.is-light))', 'html.is-dark')}
</style></head>
<body>${m.html}<script>const root=document;${m.js}</script></body></html>`;
}

export function motionPrompt(m, agent = 'Claude') {
  const isOptics = m.category === '液态玻璃';
  const head = isOptics
    ? `请将下面的「WebGL2 液态玻璃动效」组件「${m.name} (${m.en})」按我当前项目的技术栈（React / Vue / CSS / Tailwind / SwiftUI / Motion）1:1 无缝复刻，严格保留真实二阶欠阻尼弹簧物理（X/Y 异频弹簧产生液态晃动）、原生 WebGL2 SDF 曲率折射着色器（Snell 折射 + smin 液滴融合 + 菲涅尔反光边）与纯净素白/素灰极简舞台：`
    : `请将下面的极简物理微交互组件「${m.name} (${m.en})」按我当前项目的技术栈（React / Vue / CSS / Tailwind / Motion）1:1 无缝复刻，严格保留弹簧曲线（--spring: cubic-bezier(.34,1.56,.64,1)）、状态节奏与可交互细节：`;
  return `${head}

组件说明：${m.desc}

--- 基础变量（请保留） ---
:root { --ease: cubic-bezier(.16,1,.3,1); --spring: cubic-bezier(.34,1.56,.64,1); --bg: ${m.defaultTheme === 'light' ? '#f5f5f7' : '#0d0d0f'}; --fg: ${m.defaultTheme === 'light' ? '#1d1d1f' : '#f4f4f5'}; --surface: ${m.defaultTheme === 'light' ? '#e8e8ed' : '#1b1b1f'}; --muted: #71717a; --border: ${m.defaultTheme === 'light' ? 'rgba(255,255,255,.78)' : 'rgba(255,255,255,.10)'}; }

--- 参考 HTML ---
${m.html}

--- 参考 CSS ---
${m.css.replace(/:host\(:not\(\.is-light\)\)\s*/g, '.is-dark ')}

--- 参考交互逻辑（root 为组件容器 .lg-wrap 或 document） ---
${m.js || '// 纯 CSS 物理关键帧驱动，零 JS 开销'}

（由 ScreenBench Motion 为 ${agent} 生成）`;
}
