import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from '@modelcontextprotocol/ext-apps';

const LOGO_SVG = `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><rect width="64" height="64" rx="14" fill="#111111"/><path d="M13 20H24V24H20.5V40H24V44H13V40H16.5V24H13V20Z" fill="#FFFFFF"/><rect x="28" y="20" width="23" height="7" rx="1" fill="#FFFFFF"/><rect x="28" y="30" width="6.5" height="14" rx="1" fill="#FFFFFF"/><rect x="37.5" y="30" width="13.5" height="14" rx="1" fill="#FFFFFF"/></svg>`;

const I18N = {
  zh: {
    stylesTab: '风格库',
    screensTab: '项目页面',
    feedbackTab: '批注',
    all: '全部',
    material: '材质',
    minimal: '极简',
    trendy: '潮流',
    pro: '商业 Pro',
    searchPlaceholder: '搜索风格名或关键词…',
    current: '当前',
    back: '← 返回风格库',
    applyStyle: '设为当前风格',
    applied: '已设为当前风格',
    askAgent: '让 Agent 按此风格生成',
    attachContext: '附加到下条消息',
    openWeb: '网页版',
    refresh: '刷新',
    noScreensTitle: '当前项目还没有生成页面',
    noScreensDesc: '先在「风格库」挑一套喜欢的风格，点击「让 Agent 按此风格生成」即可实时看到页面。',
    noFeedbackTitle: '暂无待处理批注',
    noFeedbackDesc: '在「项目页面」下方输入修改意见，即可沉淀批注并一键交给 Agent 修改。',
    addNotePlaceholder: '输入此页修改批注…',
    addNoteBtn: '留批注',
    sendFeedback: '让 Agent 处理全部批注',
    resolve: '标记完成',
    loading: '正在加载 AppBench 工作台…',
    toastApplied: (name) => `已切换项目风格为「${name}」`,
    toastSent: '已发送指令给 Agent',
    toastAttached: '已附加到下条消息上下文',
    toastNoteAdded: '已添加批注',
    toastResolved: '已标记完成',
  },
  en: {
    stylesTab: 'Styles',
    screensTab: 'Screens',
    feedbackTab: 'Feedback',
    all: 'All',
    material: 'Material',
    minimal: 'Minimal',
    trendy: 'Trendy',
    pro: 'Pro',
    searchPlaceholder: 'Search styles…',
    current: 'Active',
    back: '← Back to Styles',
    applyStyle: 'Set as Active Style',
    applied: 'Active Style',
    askAgent: 'Ask Agent to Build',
    attachContext: 'Attach to Next Message',
    openWeb: 'Web Studio',
    refresh: 'Refresh',
    noScreensTitle: 'No screens in this project yet',
    noScreensDesc: 'Pick a style from the Styles tab and click "Ask Agent to Build" to generate live screens.',
    noFeedbackTitle: 'No open feedback',
    noFeedbackDesc: 'Leave an annotation under any project screen and send it to the Agent.',
    addNotePlaceholder: 'Add annotation for this screen…',
    addNoteBtn: 'Add',
    sendFeedback: 'Ask Agent to Resolve All',
    resolve: 'Resolve',
    loading: 'Loading AppBench Studio…',
    toastApplied: (name) => `Switched active style to "${name}"`,
    toastSent: 'Sent instruction to Agent',
    toastAttached: 'Attached style context to next message',
    toastNoteAdded: 'Annotation added',
    toastResolved: 'Marked resolved',
  },
};

const state = {
  lang: 'zh',
  tab: 'styles', // styles | screens | feedback
  category: 'all',
  query: '',
  selectedStyleId: null,
  data: null, // { project, currentStyle, styles, screens, feedback, baseCss }
  caps: {},
  loading: true,
};

const app = new App({ name: 'AppBench Studio', version: '0.1.0' }, {});

function t(key, ...args) {
  const dict = I18N[state.lang] || I18N.zh;
  const v = dict[key];
  return typeof v === 'function' ? v(...args) : v ?? key;
}

let toastTimer = null;
function showToast(msg) {
  let el = document.getElementById('ab-toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'ab-toast';
    el.className = 'toast';
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

function applyTheme(ctx) {
  if (!ctx) return;
  if (ctx.theme) {
    applyDocumentTheme(ctx.theme);
    document.documentElement.dataset.theme = ctx.theme;
  }
  if (ctx.styles?.variables) {
    applyHostStyleVariables(ctx.styles.variables);
  }
  if (ctx.locale && String(ctx.locale).toLowerCase().startsWith('en') && !state._langManual) {
    state.lang = 'en';
  }
}

async function fetchStudioState() {
  state.loading = true;
  render();
  try {
    const res = await app.callServerTool({
      name: 'app_get_studio_state',
      arguments: {},
    });
    if (res?.structuredContent) {
      state.data = res.structuredContent;
    } else if (res?.content?.[0]?.text) {
      try {
        state.data = JSON.parse(res.content[0].text);
      } catch {}
    }
  } catch (err) {
    showToast(`Load failed: ${err?.message || err}`);
  } finally {
    state.loading = false;
    render();
  }
}

function escapeHtml(s) {
  return String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function catMatch(style) {
  if (state.category === 'all') return true;
  if (state.category === 'pro') return style.tier === 'pro';
  const c = String(style.category || '').toLowerCase();
  if (state.category === 'material') return c.includes('材质') || c.includes('material');
  if (state.category === 'minimal') return c.includes('极简') || c.includes('minimal');
  if (state.category === 'trendy') return c.includes('潮流') || c.includes('trendy');
  return true;
}

function queryMatch(style) {
  const q = state.query.trim().toLowerCase();
  if (!q) return true;
  return (
    String(style.id).toLowerCase().includes(q) ||
    String(style.name || '').toLowerCase().includes(q) ||
    String(style.en || '').toLowerCase().includes(q) ||
    String(style.summary || '').toLowerCase().includes(q)
  );
}

function renderScreenMedia(style, screen, isLarge = false) {
  if (screen?.previewImg) {
    return `<img src="${escapeHtml(screen.previewImg)}" alt="${escapeHtml(screen.title || style.name)}" loading="lazy" />`;
  }
  if (style.previewImg && !screen) {
    return `<img src="${escapeHtml(style.previewImg)}" alt="${escapeHtml(style.name)}" loading="lazy" />`;
  }
  const screenName = screen?.name || style.cover;
  if (screenName && style.webShowcaseBase) {
    const src = `${style.webShowcaseBase}/${encodeURIComponent(style.id)}/${encodeURIComponent(screenName)}.html`;
    return `<iframe src="${escapeHtml(src)}" loading="lazy" sandbox="allow-scripts" title="${escapeHtml(style.name)}"></iframe>`;
  }
  return `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:#888;font-size:11px;padding:12px;text-align:center;">${escapeHtml(style.name)}</div>`;
}

function renderStylesTab() {
  const styles = state.data?.styles || [];
  const curId = state.data?.currentStyle;

  if (state.selectedStyleId) {
    const st = styles.find((s) => s.id === state.selectedStyleId);
    if (st) return renderStyleDetail(st, curId);
  }

  const filtered = styles.filter((s) => catMatch(s) && queryMatch(s));
  const counts = {
    all: styles.length,
    material: styles.filter((s) => String(s.category || '').includes('材质')).length,
    minimal: styles.filter((s) => String(s.category || '').includes('极简')).length,
    trendy: styles.filter((s) => String(s.category || '').includes('潮流')).length,
    pro: styles.filter((s) => s.tier === 'pro').length,
  };

  const catKeys = ['all', 'material', 'minimal', 'trendy', 'pro'];
  const subbar = `
    <div class="subbar">
      <div class="cats">
        ${catKeys
          .map(
            (k) =>
              `<button class="cat ${state.category === k ? 'active' : ''}" data-cat="${k}">${escapeHtml(t(k))} ${counts[k]}</button>`,
          )
          .join('')}
      </div>
      <input class="search" id="ab-search" type="search" value="${escapeHtml(state.query)}" placeholder="${escapeHtml(t('searchPlaceholder'))}" />
    </div>
  `;

  const cards = filtered
    .map((st) => {
      const isCur = st.id === curId;
      const isPro = st.tier === 'pro';
      const title = state.lang === 'en' && st.en ? st.en : st.name;
      return `
        <div class="card ${isCur ? 'is-current' : ''}" data-style="${escapeHtml(st.id)}">
          <div class="card-head">
            <span class="badge ${isPro ? 'pro' : ''}">${isPro ? 'PRO' : escapeHtml(st.category || 'UI')}</span>
            ${isCur ? `<span class="badge current">${escapeHtml(t('current'))}</span>` : `<span>${st.showcaseCount || 0}p</span>`}
          </div>
          <div class="phone-stage">
            <div class="phone-bezel">
              <div class="phone-screen">${renderScreenMedia(st, null, false)}</div>
            </div>
          </div>
          <div class="card-meta">
            <div class="card-title">${escapeHtml(title)}</div>
            <div class="card-sub">${escapeHtml(st.summary || '')}</div>
          </div>
        </div>
      `;
    })
    .join('');

  return `${subbar}<div class="content"><div class="grid">${cards}</div></div>`;
}

function renderStyleDetail(st, curId) {
  const isCur = st.id === curId;
  const isPro = st.tier === 'pro';
  const title = state.lang === 'en' && st.en ? st.en : st.name;
  const screens = st.screens?.length ? st.screens : [{ name: st.cover, title: title, previewImg: st.previewImg }];
  const canMsg = Boolean(state.caps?.message);
  const canCtx = Boolean(state.caps?.updateModelContext);

  return `
    <div class="content">
      <div class="detail">
        <div class="detail-header">
          <button class="pill-btn" id="ab-back">${escapeHtml(t('back'))}</button>
          <div class="detail-info">
            <div class="detail-title">
              <span>${escapeHtml(title)}</span>
              ${isPro ? '<span class="badge pro">PRO</span>' : ''}
              ${isCur ? `<span class="badge current">${escapeHtml(t('current'))}</span>` : ''}
            </div>
            <div class="detail-summary">${escapeHtml(st.summary || '')}</div>
          </div>
          <div class="detail-actions">
            <button class="pill-btn ${isCur ? '' : 'primary'}" id="ab-apply" data-id="${escapeHtml(st.id)}">
              ${escapeHtml(isCur ? t('applied') : t('applyStyle'))}
            </button>
            ${canMsg ? `<button class="pill-btn primary" id="ab-ask-agent" data-id="${escapeHtml(st.id)}">${escapeHtml(t('askAgent'))}</button>` : ''}
            ${canCtx ? `<button class="pill-btn" id="ab-attach-ctx" data-id="${escapeHtml(st.id)}">${escapeHtml(t('attachContext'))}</button>` : ''}
          </div>
        </div>
        <div class="screens-strip">
          ${screens
            .map(
              (sc) => `
            <div class="screen-col">
              <div class="phone-bezel lg">
                <div class="phone-screen">${renderScreenMedia(st, sc, true)}</div>
              </div>
              <div class="screen-label">${escapeHtml(sc.title || sc.name)}</div>
            </div>
          `,
            )
            .join('')}
        </div>
      </div>
    </div>
  `;
}

function renderScreensTab() {
  const screens = state.data?.screens || [];
  if (!screens.length) {
    return `
      <div class="content">
        <div class="empty">
          <div class="empty-title">${escapeHtml(t('noScreensTitle'))}</div>
          <div>${escapeHtml(t('noScreensDesc'))}</div>
        </div>
      </div>
    `;
  }

  return `
    <div class="content">
      <div class="screens-strip">
        ${screens
          .map(
            (sc, idx) => `
          <div class="screen-col">
            <div class="phone-bezel lg">
              <div class="phone-screen">
                <div class="shadow-host" data-shadow-idx="${idx}"></div>
              </div>
            </div>
            <div class="screen-label">${escapeHtml(sc.title || sc.name)} (${escapeHtml(sc.name)})</div>
            <div class="note-box">
              <input class="note-input" data-note-screen="${escapeHtml(sc.name)}" placeholder="${escapeHtml(t('addNotePlaceholder'))}" />
              <button class="pill-btn" data-add-note="${escapeHtml(sc.name)}">${escapeHtml(t('addNoteBtn'))}</button>
            </div>
          </div>
        `,
          )
          .join('')}
      </div>
    </div>
  `;
}

function renderFeedbackTab() {
  const list = (state.data?.feedback || []).filter((f) => !f.resolved);
  const canMsg = Boolean(state.caps?.message);
  if (!list.length) {
    return `
      <div class="content">
        <div class="empty">
          <div class="empty-title">${escapeHtml(t('noFeedbackTitle'))}</div>
          <div>${escapeHtml(t('noFeedbackDesc'))}</div>
        </div>
      </div>
    `;
  }

  return `
    <div class="content">
      ${
        canMsg
          ? `<div style="margin-bottom:10px;display:flex;justify-content:flex-end;">
               <button class="pill-btn primary" id="ab-send-fb">${escapeHtml(t('sendFeedback'))}</button>
             </div>`
          : ''
      }
      <div class="fb-list">
        ${list
          .map(
            (f) => `
          <div class="fb-item">
            <div class="fb-body">
              <div class="fb-meta">#${f.id} · ${escapeHtml(f.screen)} · ${escapeHtml(f.target || '整屏')}</div>
              <div class="fb-text">${escapeHtml(f.text)}</div>
            </div>
            <button class="pill-btn" data-resolve-id="${f.id}">${escapeHtml(t('resolve'))}</button>
          </div>
        `,
          )
          .join('')}
      </div>
    </div>
  `;
}

function mountShadowScreens() {
  const screens = state.data?.screens || [];
  const safeStyleCss = String(state.data?.styleCss || '').replace(/<\/style/gi, '<\\/style');
  const safeBaseCss = String(state.data?.baseCss || '').replace(/<\/style/gi, '<\\/style');
  const frameCsp = "default-src 'none'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com https://cdn.screenbench.dev data:; img-src https: data: blob:;";
  document.querySelectorAll('.shadow-host[data-shadow-idx]').forEach((host) => {
    const idx = Number(host.dataset.shadowIdx);
    const sc = screens[idx];
    if (!sc) return;
    // Isolate untrusted screen HTML inside an opaque-origin sandboxed iframe + strict meta CSP (REM-09, REM-20)
    const docHtml = `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${frameCsp}"><style>${safeBaseCss}\n${safeStyleCss}\nhtml,body{margin:0;padding:0;width:390px;height:844px;overflow:auto;}</style></head><body><div class="screen-root">${sc.html || ''}</div></body></html>`;
    host.textContent = '';
    const frame = document.createElement('iframe');
    frame.setAttribute('sandbox', 'allow-scripts');
    frame.style.cssText = 'width:390px;height:844px;border:0;display:block;background:#fff;';
    frame.srcdoc = docHtml;
    host.appendChild(frame);
  });
}

function render() {
  const root = document.getElementById('root');
  if (!root) return;

  const stylesCount = state.data?.styles?.length || 36;
  const screensCount = state.data?.screens?.length || 0;
  const openFbCount = (state.data?.feedback || []).filter((f) => !f.resolved).length;
  const canOpenLink = Boolean(state.caps?.openLinks);

  let bodyHtml = '';
  if (state.loading && !state.data) {
    bodyHtml = `<div class="content"><div class="empty">${escapeHtml(t('loading'))}</div></div>`;
  } else if (state.tab === 'styles') {
    bodyHtml = renderStylesTab();
  } else if (state.tab === 'screens') {
    bodyHtml = renderScreensTab();
  } else {
    bodyHtml = renderFeedbackTab();
  }

  root.innerHTML = `
    <div class="app">
      <div class="topbar">
        <div class="brand">
          ${LOGO_SVG}
          <span>AppBench</span>
        </div>
        <div class="tabs">
          <button class="tab ${state.tab === 'styles' ? 'active' : ''}" data-tab="styles">${escapeHtml(t('stylesTab'))} ${stylesCount}</button>
          <button class="tab ${state.tab === 'screens' ? 'active' : ''}" data-tab="screens">${escapeHtml(t('screensTab'))} ${screensCount}</button>
          <button class="tab ${state.tab === 'feedback' ? 'active' : ''}" data-tab="feedback">${escapeHtml(t('feedbackTab'))} ${openFbCount}</button>
        </div>
        <div class="spacer"></div>
        <div class="top-actions">
          <button class="pill-btn" id="ab-lang">${state.lang === 'zh' ? 'EN' : '中'}</button>
          <button class="pill-btn" id="ab-refresh">${escapeHtml(t('refresh'))}</button>
          ${canOpenLink ? `<button class="pill-btn" id="ab-web">${escapeHtml(t('openWeb'))} ↗</button>` : ''}
        </div>
      </div>
      ${bodyHtml}
    </div>
  `;

  if (state.tab === 'screens') mountShadowScreens();
  bindEvents();
}

function bindEvents() {
  document.querySelectorAll('[data-tab]').forEach((el) => {
    el.addEventListener('click', () => {
      state.tab = el.dataset.tab;
      state.selectedStyleId = null;
      render();
    });
  });

  document.getElementById('ab-lang')?.addEventListener('click', () => {
    state._langManual = true;
    state.lang = state.lang === 'zh' ? 'en' : 'zh';
    render();
  });

  document.getElementById('ab-refresh')?.addEventListener('click', () => fetchStudioState());

  document.getElementById('ab-web')?.addEventListener('click', () => {
    app.openLink({ url: 'https://screenbench.dev/studio/' }).catch(() => {});
  });

  document.querySelectorAll('[data-cat]').forEach((el) => {
    el.addEventListener('click', () => {
      state.category = el.dataset.cat;
      render();
    });
  });

  const searchEl = document.getElementById('ab-search');
  if (searchEl) {
    searchEl.addEventListener('input', (e) => {
      state.query = e.target.value;
      render();
      const next = document.getElementById('ab-search');
      if (next) {
        next.focus();
        next.setSelectionRange(next.value.length, next.value.length);
      }
    });
  }

  document.querySelectorAll('.card[data-style]').forEach((el) => {
    el.addEventListener('click', () => {
      state.selectedStyleId = el.dataset.style;
      render();
    });
  });

  document.getElementById('ab-back')?.addEventListener('click', () => {
    state.selectedStyleId = null;
    render();
  });

  document.getElementById('ab-apply')?.addEventListener('click', async (e) => {
    const id = e.currentTarget.dataset.id;
    const st = state.data?.styles?.find((s) => s.id === id);
    await app.callServerTool({ name: 'set_style', arguments: { style: id } });
    if (state.data) state.data.currentStyle = id;
    showToast(t('toastApplied', st?.name || id));
    render();
  });

  document.getElementById('ab-ask-agent')?.addEventListener('click', async (e) => {
    const id = e.currentTarget.dataset.id;
    const st = state.data?.styles?.find((s) => s.id === id);
    await app.callServerTool({ name: 'set_style', arguments: { style: id } });
    if (state.data) state.data.currentStyle = id;
    await app.sendMessage({
      role: 'user',
      content: [
        {
          type: 'text',
          text: `我已经在 AppBench 工作台选中了视觉风格「${st?.name || id} (${id})」。请先调用 get_design_context 获取该风格规范，然后按此风格为我设计页面。`,
        },
      ],
    });
    showToast(t('toastSent'));
    render();
  });

  document.getElementById('ab-attach-ctx')?.addEventListener('click', async (e) => {
    const id = e.currentTarget.dataset.id;
    const st = state.data?.styles?.find((s) => s.id === id);
    await app.updateModelContext({
      content: [
        {
          type: 'text',
          text: `Selected AppBench UI style: ${st?.name || id} (id: ${id}) — ${st?.summary || ''}. Call get_design_context before generating screens.`,
        },
      ],
    });
    showToast(t('toastAttached'));
  });

  document.querySelectorAll('[data-add-note]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const screen = btn.dataset.addNote;
      const input = document.querySelector(`.note-input[data-note-screen="${CSS.escape(screen)}"]`);
      const text = input?.value?.trim();
      if (!text) return;
      await app.callServerTool({
        name: 'app_add_feedback',
        arguments: { screen, text },
      });
      showToast(t('toastNoteAdded'));
      await fetchStudioState();
    });
  });

  document.querySelectorAll('[data-resolve-id]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = Number(btn.dataset.resolveId);
      await app.callServerTool({
        name: 'resolve_feedback',
        arguments: { id, note: 'Resolved in AppBench Studio' },
      });
      showToast(t('toastResolved'));
      await fetchStudioState();
    });
  });

  document.getElementById('ab-send-fb')?.addEventListener('click', async () => {
    await app.sendMessage({
      role: 'user',
      content: [
        {
          type: 'text',
          text: '请调用 get_feedback 读取我在 AppBench 工作台留下的批注，逐条修改对应页面并调用 resolve_feedback 标记完成。',
        },
      ],
    });
    showToast(t('toastSent'));
  });
}

// Register handlers BEFORE connect() so no host notification is missed.
app.ontoolinput = ({ arguments: args }) => {
  if (args?.tab && ['styles', 'screens', 'feedback'].includes(args.tab)) {
    state.tab = args.tab;
  }
  if (args?.style) {
    state.selectedStyleId = args.style;
    state.tab = 'styles';
  }
  render();
};

app.ontoolresult = (result) => {
  const sc = result?.structuredContent;
  if (sc?.tab) state.tab = sc.tab;
  if (sc?.style) {
    state.selectedStyleId = sc.style;
    state.tab = 'styles';
  }
  fetchStudioState();
};

app.onhostcontextchanged = (ctx) => {
  applyTheme(ctx);
  render();
};

async function boot() {
  render();
  await app.connect();
  state.caps = app.getHostCapabilities() || {};
  applyTheme(app.getHostContext());
  await fetchStudioState();
}

boot().catch((err) => {
  const root = document.getElementById('root');
  if (root) {
    root.innerHTML = `<div class="content"><div class="empty">AppBench Studio init error: ${escapeHtml(err?.message || err)}</div></div>`;
  }
});
