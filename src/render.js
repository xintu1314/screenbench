import { baseCss, styleFile } from './project.js';
import { ICONS } from './icons.js';

const STATUSBAR = `<div class="statusbar"><span class="t-num">9:41</span><span class="sb-island" aria-hidden="true"><i></i></span><span class="sb-icons"><svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor"><rect x="0" y="8" width="3" height="4" rx=".7"/><rect x="5" y="5.5" width="3" height="6.5" rx=".7"/><rect x="10" y="3" width="3" height="9" rx=".7"/><rect x="15" y="0" width="3" height="12" rx=".7"/></svg><svg width="16" height="12" viewBox="0 0 16 12" fill="currentColor"><path d="M8 2.2c2.4 0 4.6.9 6.3 2.5l1.2-1.3A10.6 10.6 0 0 0 8 .4C5.2.4 2.5 1.5.5 3.4l1.2 1.3A9 9 0 0 1 8 2.2Zm0 3.6c1.4 0 2.7.5 3.7 1.4l1.2-1.3A7.2 7.2 0 0 0 8 4c-1.8 0-3.5.7-4.9 1.9l1.2 1.3c1-.9 2.3-1.4 3.7-1.4Zm0 3.6c-.5 0-1 .2-1.4.5L8 11.6l1.4-1.7c-.4-.3-.9-.5-1.4-.5Z"/></svg><svg width="27" height="13" viewBox="0 0 27 13" fill="none"><rect x=".5" y=".5" width="23" height="12" rx="3.5" stroke="currentColor" opacity=".4"/><rect x="2" y="2" width="20" height="9" rx="2" fill="currentColor"/><path d="M25 4.5v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2Z" fill="currentColor" opacity=".45"/></svg></span></div>`;
const HOMEBAR = `<div class="home-indicator" aria-hidden="true"></div>`;

// 手机预览微交互：让组件在预览里真实可点（开关/分段/杯型/步进器/收藏/底栏/日历/选项），批注模式下自动让位
const MICRO_JS = `<script>(()=>{document.addEventListener('click',e=>{if(window.__abCommenting)return;const t=e.target;
const sw=t.closest('.switch');if(sw){sw.classList.toggle('is-on');return}
const ck=t.closest('.check');if(ck){ck.classList.toggle('is-on');if(ck.classList.contains('is-on')&&!ck.querySelector('svg'))ck.innerHTML='<svg class="icon" viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7"/></svg>';else if(!ck.classList.contains('is-on'))ck.innerHTML='';return}
const fav=t.closest('.img-fav');if(fav){fav.classList.toggle('is-liked');return}
const duo=t.closest('.duo-tile');if(duo){duo.classList.toggle('is-picked');return}
const seg=t.closest('.segmented > *');if(seg){[...seg.parentElement.children].forEach(n=>n.classList.toggle('is-active',n===seg));return}
for(const cls of ['.chip','.opt-card','.tab','.paper-tab','.volt-tab','.aurora-tab','.optic-tab','.neu-tab','.wl-tab','.wl-day','.sv-tab','.black-dock-btn','.glass-dock-btn','.duo-nav-btn','.range-pill','.cat-sq','.day-col','.week-day']){
  const el=t.closest(cls);if(el&&el.parentElement){[...el.parentElement.querySelectorAll(cls)].forEach(n=>n.classList.toggle('is-active',n===el));return}
}
const stBtn=t.closest('.stepper > button');if(stBtn){const sp=stBtn.parentElement.querySelector('span');if(sp){const v=parseInt(sp.textContent,10)||1;const isPlus=stBtn===stBtn.parentElement.lastElementChild;sp.textContent=String(Math.max(1,v+(isPlus?1:-1)));sp.classList.remove('is-pop');void sp.offsetWidth;sp.classList.add('is-pop')}return}
})})()</script>`;

// 工作台批注模式：在 iframe 内支持悬停高亮（带元素名与尺寸标签）、单击点选元素（回传祖先链与位置）、
// 按住拖拽框选任意区域（.__ab-marquee），并向父级 .pin-layer 实时回传各批注元素/区域的屏幕坐标
const INSPECTOR = `<style>
.__ab-hover{outline:2px solid #2f6bff!important;outline-offset:-2px;cursor:crosshair!important}
.__ab-sel{outline:2px solid #2f6bff!important;outline-offset:-2px;box-shadow:0 0 0 5px rgba(47,107,255,.2)!important}
.__ab-flash{animation:__abfl 1.6s ease 1!important}
@keyframes __abfl{0%,100%{box-shadow:0 0 0 0 rgba(47,107,255,0)}25%,65%{box-shadow:0 0 0 4px #2f6bff,0 0 0 10px rgba(47,107,255,.22)}}
.__ab-tag{position:fixed;z-index:10001;pointer-events:none;padding:2px 7px;border-radius:6px;background:#2f6bff;color:#fff;font:600 11px/17px -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;white-space:nowrap;box-shadow:0 2px 8px rgba(47,107,255,.35)}
.__ab-marquee,.__ab-box-hl{position:fixed;z-index:10002;pointer-events:none;border:2px dashed #2f6bff;background:rgba(47,107,255,.12);border-radius:8px;box-sizing:border-box}
.__ab-box-hl{border-style:solid;box-shadow:0 0 0 4px rgba(47,107,255,.18)}
</style>
<script>(()=>{let on=false,cur=null,picked=null,pinItems=[],drag=null,suppressClick=false,syncT=0;
const tag=document.createElement('div');tag.className='__ab-tag';tag.style.display='none';document.body.appendChild(tag);
const marq=document.createElement('div');marq.className='__ab-marquee';marq.style.display='none';document.body.appendChild(marq);
const boxHl=document.createElement('div');boxHl.className='__ab-box-hl';boxHl.style.display='none';document.body.appendChild(boxHl);
const cls=el=>[...el.classList].filter(x=>!x.startsWith('__ab'));
const sel=el=>{const parts=[];while(el&&el.nodeType===1&&!el.classList.contains('screen')&&el!==document.body){let s=el.tagName.toLowerCase();const p=el.parentElement;if(p){const same=[...p.children].filter(c=>c.tagName===el.tagName);if(same.length>1)s+=':nth-of-type('+(same.indexOf(el)+1)+')'}const c=cls(el)[0];if(c)s+='.'+c;parts.unshift(s);el=p}return parts.length?'.screen > '+parts.join(' > '):'.screen'};
const short=el=>{const c=cls(el)[0];return el.tagName.toLowerCase()+(c?'.'+c:'')};
const label=el=>{const t=(el.innerText||el.getAttribute('aria-label')||el.getAttribute('alt')||'').split(/\\s+/).join(' ').trim();const c=cls(el).join('.');return (c?'.'+c:el.tagName.toLowerCase())+(t?' 「'+t.slice(0,40)+'」':'')};
const isRoot=el=>!el||el===document.body||el===document.documentElement||el.classList.contains('screen');
const info=el=>{const had=[el.classList.contains('__ab-hover'),el.classList.contains('__ab-sel')];el.classList.remove('__ab-hover','__ab-sel');const o={selector:sel(el),target:label(el),short:short(el),snippet:el.outerHTML.slice(0,400)};if(had[0])el.classList.add('__ab-hover');if(had[1])el.classList.add('__ab-sel');return o};
const chain=el=>{const out=[];let n=el;while(!isRoot(n)&&out.length<5){out.push(info(n));n=n.parentElement}return out};
const find=s=>{try{return s?document.querySelector(s):null}catch(_){return null}};
const setSel=el=>{if(picked)picked.classList.remove('__ab-sel');picked=el||null;if(picked)picked.classList.add('__ab-sel')};
const showBoxHl=b=>{if(!b){boxHl.style.display='none';return}boxHl.style.left=b.x+'px';boxHl.style.top=(b.y-scrollY)+'px';boxHl.style.width=b.w+'px';boxHl.style.height=b.h+'px';boxHl.style.display='block'};
const hideTag=()=>{tag.style.display='none';if(cur)cur.classList.remove('__ab-hover');cur=null};
const emitPinRects=()=>{const rects=[];for(const it of pinItems){if(it.box){const y=it.box.y-scrollY;if(y+it.box.h>=0&&y<=innerHeight)rects.push({id:it.n,x:Math.max(12,Math.min(innerWidth-12,it.box.x+it.box.w-4)),y:Math.max(12,Math.min(innerHeight-12,y+4)),box:{x:it.box.x,y,w:it.box.w,h:it.box.h}})}else if(it.selector){const el=find(it.selector);if(!el)continue;const r=el.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)continue;rects.push({id:it.n,x:Math.max(14,Math.min(innerWidth-14,r.left+10)),y:Math.max(14,Math.min(innerHeight-14,r.top+10)),rect:{x:r.left,y:r.top,w:r.width,h:r.height}})}else{rects.push({id:it.n,x:innerWidth-26,y:56,whole:true})}}parent.postMessage({__ab:'pin-rects',rects},'*')};
const schedPins=()=>{clearTimeout(syncT);syncT=setTimeout(emitPinRects,24)};
addEventListener('scroll',schedPins,{passive:true});
addEventListener('resize',schedPins,{passive:true});
addEventListener('mouseover',e=>{if(!on||drag)return;const t=e.target;if(cur)cur.classList.remove('__ab-hover');cur=t;if(isRoot(t)){tag.style.display='none';return}t.classList.add('__ab-hover');const r=t.getBoundingClientRect();tag.textContent=short(t)+'  '+Math.round(r.width)+'×'+Math.round(r.height);tag.style.display='block';tag.style.top=(r.top>22?r.top-21:Math.min(innerHeight-20,r.bottom+3))+'px';tag.style.left=Math.max(2,Math.min(innerWidth-tag.offsetWidth-2,r.left))+'px'});
document.addEventListener('mouseleave',hideTag);
addEventListener('pointerdown',e=>{if(!on||e.button!==0)return;drag={x0:e.clientX,y0:e.clientY,x1:e.clientX,y1:e.clientY,moved:false,target:e.target};e.preventDefault()},true);
addEventListener('pointermove',e=>{if(!drag)return;drag.x1=e.clientX;drag.y1=e.clientY;const dx=drag.x1-drag.x0,dy=drag.y1-drag.y0;if(!drag.moved&&Math.hypot(dx,dy)>10){drag.moved=true;hideTag()}if(!drag.moved)return;const x=Math.min(drag.x0,drag.x1),y=Math.min(drag.y0,drag.y1),w=Math.abs(dx),h=Math.abs(dy);marq.style.left=x+'px';marq.style.top=y+'px';marq.style.width=w+'px';marq.style.height=h+'px';marq.style.display='block';tag.textContent='区域  '+Math.round(w)+'×'+Math.round(h);tag.style.display='block';tag.style.left=Math.max(2,Math.min(innerWidth-90,x))+'px';tag.style.top=(y>22?y-21:y+h+4)+'px'},true);
addEventListener('pointerup',e=>{if(!drag)return;const d=drag;drag=null;marq.style.display='none';if(!d.moved)return;suppressClick=true;setTimeout(()=>{suppressClick=false},80);const x=Math.max(0,Math.round(Math.min(d.x0,d.x1))),y=Math.max(0,Math.round(Math.min(d.y0,d.y1))),w=Math.max(12,Math.round(Math.abs(d.x1-d.x0))),h=Math.max(12,Math.round(Math.abs(d.y1-d.y0)));tag.style.display='none';const box={x,y:Math.round(y+scrollY),w,h};const cx=x+w/2,cy=y+h/2;const midEl=document.elementFromPoint(cx,cy);const snip=(midEl&&!isRoot(midEl))?midEl.outerHTML.slice(0,400):'';setSel(null);showBoxHl(box);parent.postMessage({__ab:'pick',selector:null,target:'框选区域 ('+x+','+Math.round(y+scrollY)+' · '+w+'×'+h+')',snippet:snip,chain:[],box,rect:{x,y,w,h},vw:innerWidth},'*')},true);
addEventListener('click',e=>{if(!on)return;e.preventDefault();e.stopPropagation();if(suppressClick)return;const el=e.target;if(isRoot(el))return;showBoxHl(null);const o=info(el);const ch=chain(el);setSel(el);tag.style.display='none';const r=el.getBoundingClientRect();parent.postMessage({__ab:'pick',selector:o.selector,target:o.target,snippet:o.snippet,chain:ch,rect:{x:r.left,y:r.top,w:r.width,h:r.height},vw:innerWidth},'*')},true);
addEventListener('message',e=>{const d=e.data||{};
if(d.__ab==='mode'){on=!!d.on;window.__abCommenting=on;if(!on){hideTag();marq.style.display='none';drag=null}}
if(d.__ab==='pins'){pinItems=Array.isArray(d.items)?d.items:[];emitPinRects()}
if(d.__ab==='select'){setSel(find(d.selector));showBoxHl(d.box||null)}
if(d.__ab==='flash'){if(d.box){window.scrollTo({top:Math.max(0,d.box.y-120),behavior:'smooth'});showBoxHl(d.box);boxHl.classList.remove('__ab-flash');void boxHl.offsetWidth;boxHl.classList.add('__ab-flash');setTimeout(()=>{boxHl.classList.remove('__ab-flash');showBoxHl(null)},1700)}else{const el=find(d.selector);if(el){el.scrollIntoView({block:'nearest',behavior:'smooth'});el.classList.remove('__ab-flash');void el.offsetWidth;el.classList.add('__ab-flash');setTimeout(()=>el.classList.remove('__ab-flash'),1700)}}}
});
parent.postMessage({__ab:'ready'},'*');})()</script>`;

// 在内嵌多屏画布 (iframe) 中：将横向双指滑动、Ctrl/Cmd 捏合缩放（附带光标坐标，便于父级以光标为中心缩放）、竖向滚到底时的滚轮以及 Esc 透传给父级画布
const CANVAS_BRIDGE = `<script>(()=>{if(window.self===window.top)return;
addEventListener('wheel',e=>{
  if(e.ctrlKey||e.metaKey){e.preventDefault();parent.postMessage({__ab:'canvas-wheel',dx:e.deltaX,dy:e.deltaY,x:e.clientX,y:e.clientY,zoom:true},'*');return}
  const ax=Math.abs(e.deltaX),ay=Math.abs(e.deltaY);
  if(ax>ay&&ax>0.5){e.preventDefault();parent.postMessage({__ab:'canvas-wheel',dx:e.deltaX,dy:0,x:e.clientX,y:e.clientY,zoom:false},'*');return}
  const sc=document.scrollingElement||document.documentElement;
  const maxY=Math.max(0,sc.scrollHeight-sc.clientHeight);
  const atTop=sc.scrollTop<=0&&e.deltaY<0;
  const atBot=sc.scrollTop>=maxY-1&&e.deltaY>0;
  if(maxY<=2||atTop||atBot){parent.postMessage({__ab:'canvas-wheel',dx:e.deltaX,dy:e.deltaY,x:e.clientX,y:e.clientY,zoom:false},'*')}
},{passive:false});
addEventListener('keydown',e=>{if(e.key==='Escape'){parent.postMessage({__ab:'esc'},'*');return}if(e.code==='Space'&&!e.target.closest('input,textarea,[contenteditable]')){parent.postMessage({__ab:'space',down:true},'*')}});
addEventListener('keyup',e=>{if(e.code==='Space'){parent.postMessage({__ab:'space',down:false},'*')}});
})()</script>`;

export function renderIcons(html) {
  return html.replace(/<i\s+data-icon="([a-z0-9-]+)"([^>]*)>\s*<\/i>/g, (m, name, rest) => {
    const p = ICONS[name];
    if (!p) return m;
    const cls = (rest.match(/class="([^"]*)"/) || [])[1] || '';
    const style = (rest.match(/style="([^"]*)"/) || [])[1];
    return `<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true"${style ? ` style="${style}"` : ''}>${p}</svg>`;
  });
}

function parseAttrs(str) {
  const out = {};
  const re = /([a-zA-Z0-9_-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let m;
  while ((m = re.exec(str))) out[m[1]] = m[2] ?? m[3] ?? '';
  return out;
}

export function expandComponents(html, project) {
  if (!project) return { html, css: '' };
  const usedCss = new Map();
  const re = /<ab-comp\s+([^>]*?)(?:\/>|>([\s\S]*?)<\/ab-comp>)/g;
  let out = html;
  for (let pass = 0; pass < 3 && re.test(out); pass++) {
    re.lastIndex = 0;
    out = out.replace(re, (m, attrStr, inner = '') => {
      const attrs = parseAttrs(attrStr);
      const comp = attrs.name ? project.readComponent(attrs.name) : null;
      if (!comp) return m;
      if (comp.css && !usedCss.has(comp.name)) usedCss.set(comp.name, comp.css);
      let tpl = comp.html;
      tpl = tpl.replace(/\{\{\s*([a-zA-Z0-9_-]+)(?:\s*\|\s*([^}]*))?\s*\}\}/g, (_, k, fallback = '') => {
        if (k === 'slot') return inner || fallback.trim();
        return attrs[k] != null ? attrs[k] : fallback.trim();
      });
      return tpl;
    });
  }
  return { html: out, css: [...usedCss.values()].join('\n') };
}

export function sanitizeCssBlock(css) {
  return String(css || '')
    .replace(/<\/style/gi, '<\\/style')
    .replace(/@import\s+(?:url\()?(['"]?)(?!https:\/\/fonts\.googleapis\.com\/)[^)'";]+\1\)?\s*;?/gi, '/* blocked external @import */');
}

function splitFontImports(css) {
  const links = [];
  const cleaned = String(css || '').replace(/@import\s+url\((['"]?)(https?:\/\/[^)'"]+)\1\)\s*;/gi, (_, _q, url) => {
    try {
      const u = new URL(url);
      if (u.protocol === 'https:' && u.hostname === 'fonts.googleapis.com') {
        const safeHref = u.toString().replace(/"/g, '&quot;');
        links.push(`<link rel="stylesheet" href="${safeHref}" media="print" onload="this.media='all'">`);
      }
    } catch {}
    return '';
  });
  return { links: links.join('\n'), css: sanitizeCssBlock(cleaned) };
}

// 当用户在桌面浏览器（如 Codex 内置网页预览）直接打开单个 /screen/xxx 时，自动套上 390×844 手机样机框并提供进入完整多屏工作台的悬浮入口；在工作台 iframe 内嵌或手机窄屏下保持原样。
const STANDALONE_SHELL = `<style>
html.__ab-standalone,html.__ab-standalone body{background:#ECEDF2!important;min-height:100vh;margin:0}
html.__ab-standalone body{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;padding:64px 20px 44px}
html.__ab-standalone .screen{width:390px!important;min-height:844px!important;max-width:390px!important;border-radius:44px;overflow:hidden;background:var(--bg);box-shadow:0 0 0 10px #18181B,0 0 0 11.5px rgba(255,255,255,.22),0 32px 70px -18px rgba(0,0,0,.32);transform:translateZ(0)}
.__ab-wb-bar{position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:99999;display:flex;align-items:center;gap:12px;height:38px;padding:0 8px 0 14px;border-radius:999px;background:rgba(20,20,24,.92);color:#F5F5F7;font:600 12.5px/1 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;box-shadow:0 10px 28px -10px rgba(0,0,0,.35);backdrop-filter:blur(14px)}
.__ab-wb-bar a{height:26px;padding:0 12px;border-radius:999px;background:#E4C441;color:#111113;font-weight:700;font-size:12px;display:inline-flex;align-items:center;gap:4px;text-decoration:none}
.__ab-wb-bar a:hover{opacity:.92}
</style>
<script>(()=>{try{if(window.self===window.top&&window.innerWidth>=520&&!location.search.includes('raw=1')){document.documentElement.classList.add('__ab-standalone');addEventListener('DOMContentLoaded',()=>{const en=localStorage.getItem('ab-lang')==='en';const b=document.createElement('div');b.className='__ab-wb-bar';b.innerHTML=en?'<span>ScreenBench Single Screen</span><a href="/#project">Open Full Multi-Screen Workbench (41 Styles / Annotate / QR) →</a>':'<span>ScreenBench 单屏预览</span><a href="/#project">打开完整多屏工作台（换风格 / 批注 / 扫码）→</a>';document.body.appendChild(b)});}}catch(_){}})()</script>`;

export function renderScreen({ styleId, fragment, interactive = false, project = null }) {
  const raw = String(fragment).replace(/^\s*<!--\s*title:.*?-->\s*/, '');
  const expanded = expandComponents(raw, project);
  const body = renderIcons(expanded.html);
  const customTokens = sanitizeCssBlock(project ? project.customTokens() : '');
  const tok = splitFontImports(styleFile(styleId, 'tokens.css'));
  const safeStyleComment = String(styleId || '').replace(/[^a-z0-9_-]/gi, '');
  let platform = 'mobile';
  let viewport = '';
  try {
    const metaRaw = styleFile(styleId, 'meta.json');
    if (metaRaw) {
      const parsed = JSON.parse(metaRaw);
      platform = parsed?.platform || 'mobile';
      viewport = parsed?.viewport || '';
    }
  } catch {}
  if (platform === 'watch') {
    return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
${tok.links}
<style>${sanitizeCssBlock(baseCss())}
/* ---- style: ${safeStyleComment} (watch) ---- */
${tok.css}
/* ---- project custom tokens ---- */
${customTokens}
/* ---- components css ---- */
${sanitizeCssBlock(expanded.css)}
html,body{width:410px;height:502px;overflow:hidden;margin:0;padding:0}</style></head>
<body>${body}${MICRO_JS}${CANVAS_BRIDGE}${interactive ? INSPECTOR : ''}</body></html>`;
  }
  if (platform === 'fold') {
    const isUnfolded = viewport === '1180x900' || body.includes('class="fu-shell"');
    const isFlex = !isUnfolded && body.includes('class="ff-shell"');
    const fw = isUnfolded ? 1180 : isFlex ? 590 : 466;
    const fh = isUnfolded ? 900 : 678;
    return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
${tok.links}
<style>${sanitizeCssBlock(baseCss())}
/* ---- style: ${safeStyleComment} (fold ${fw}x${fh}) ---- */
${tok.css}
/* ---- project custom tokens ---- */
${customTokens}
/* ---- components css ---- */
${sanitizeCssBlock(expanded.css)}
html,body{width:${fw}px;height:${fh}px;overflow:hidden;margin:0;padding:0}</style></head>
<body>${body}${MICRO_JS}${CANVAS_BRIDGE}${interactive ? INSPECTOR : ''}</body></html>`;
  }
  if (platform === 'web') {
    return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${tok.links}
<style>${sanitizeCssBlock(baseCss())}
/* ---- style: ${safeStyleComment} (web) ---- */
${tok.css}
/* ---- project custom tokens ---- */
${customTokens}
/* ---- components css ---- */
${sanitizeCssBlock(expanded.css)}
html,body{width:1280px;min-height:800px;height:auto;overflow-x:hidden;margin:0;padding:0}</style></head>
<body>${body}${MICRO_JS}${CANVAS_BRIDGE}${interactive ? INSPECTOR : ''}</body></html>`;
  }
  if (['dashboard', 'game', 'datascreen'].includes(platform)) {
    return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${tok.links}
<style>${sanitizeCssBlock(baseCss())}
/* ---- style: ${safeStyleComment} (${platform}) ---- */
${tok.css}
/* ---- project custom tokens ---- */
${customTokens}
/* ---- components css ---- */
${sanitizeCssBlock(expanded.css)}
html,body{width:1280px;height:946px;overflow:hidden;margin:0;padding:0}</style></head>
<body>${body}${MICRO_JS}${CANVAS_BRIDGE}${interactive ? INSPECTOR : ''}</body></html>`;
  }
  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
${tok.links}
<style>${sanitizeCssBlock(baseCss())}
/* ---- style: ${safeStyleComment} ---- */
${tok.css}
/* ---- project custom tokens ---- */
${customTokens}
/* ---- components css ---- */
${sanitizeCssBlock(expanded.css)}</style>${STANDALONE_SHELL}</head>
<body><div class="screen">${STATUSBAR}${body}${HOMEBAR}</div>${MICRO_JS}${CANVAS_BRIDGE}${interactive ? INSPECTOR : ''}</body></html>`;
}

export function renderComponent({ styleId, component, project = null }) {
  const expanded = expandComponents(component.html, project);
  const filled = expanded.html.replace(/\{\{\s*([a-zA-Z0-9_-]+)(?:\s*\|\s*([^}]*))?\s*\}\}/g, (_, k, fb = '') => fb.trim() || k);
  const body = renderIcons(filled);
  const customTokens = sanitizeCssBlock(project ? project.customTokens() : '');
  const safeStyleComment = String(styleId || '').replace(/[^a-z0-9_-]/gi, '');
  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>${sanitizeCssBlock(baseCss())}
/* ---- style: ${safeStyleComment} ---- */
${sanitizeCssBlock(styleFile(styleId, 'tokens.css'))}
${customTokens}
${sanitizeCssBlock(component.css || '')}
${sanitizeCssBlock(expanded.css)}
html,body{background:var(--bg);min-height:100%}
.comp-stage{min-height:100vh;padding:18px;display:flex;flex-direction:column;justify-content:center}
.page > *{animation:none!important}
</style></head>
<body><div class="comp-stage">${body}</div>${MICRO_JS}</body></html>`;
}
