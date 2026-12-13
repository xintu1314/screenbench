import { APP_MOTIONS } from './app-motions.js';
let appMotionDetailPack = null;
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const safeCssColor = (c) => (/^#[0-9a-fA-F]{3,8}$|^(?:rgb|hsl)a?\([0-9.,%\s]+\)$/.test(String(c || '').trim()) ? String(c).trim() : '#888888');

// Automatically attach per-startup local workbench CSRF token (`X-SB-Token`) to same-origin local mutations (REM-07)
if (typeof window !== 'undefined' && window.__SB_CSRF__) {
  const _origFetch = window.fetch.bind(window);
  window.fetch = (input, init = {}) => {
    const urlStr = typeof input === 'string' ? input : input?.url || '';
    const method = String(init?.method || 'GET').toUpperCase();
    if ((urlStr.startsWith('/api/') || urlStr.startsWith(location.origin + '/api/')) && method !== 'GET' && method !== 'HEAD') {
      const headers = new Headers(init.headers || {});
      if (!headers.has('x-sb-token')) headers.set('x-sb-token', window.__SB_CSRF__);
      return _origFetch(input, { ...init, headers });
    }
    return _origFetch(input, init);
  };
}
const isSafeDataPng = (s) => typeof s === 'string' && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(s);
const isSafePaypalUrl = (s) => {
  try {
    const u = new URL(s);
    return u.protocol === 'https:' && (u.hostname === 'www.paypal.com' || u.hostname === 'www.sandbox.paypal.com');
  } catch {
    return false;
  }
};
const isSafeWaffoUrl = (s) => {
  try {
    const u = new URL(s);
    return u.protocol === 'https:' && (u.hostname === 'waffo.ai' || u.hostname.endsWith('.waffo.ai') || u.hostname.endsWith('.waffo.com'));
  } catch {
    return false;
  }
};
const safeAvatarUrl = (s) => {
  try {
    const u = new URL(String(s || ''));
    if (u.protocol !== 'https:') return '';
    if (u.hostname.endsWith('.googleusercontent.com') || u.hostname === 'avatars.githubusercontent.com') {
      return u.toString();
    }
    return '';
  } catch {
    return '';
  }
};

const IS_PUBLIC_DEMO = !!window.__APPBENCH_STATIC__ || new URLSearchParams(location.search).get('mode') === 'public';
let proUnlocked = !IS_PUBLIC_DEMO;
let checkoutCfg = null;
let checkoutSku = 'global-pro';
let siteCatalog = null;
let siteFocus = '';

/* ---------- lightweight checkout attribution journey (persisted in sessionStorage) ---------- */
function readJourney() {
  try {
    const raw = JSON.parse(sessionStorage.getItem('ab-journey') || 'null');
    if (raw && typeof raw === 'object') return raw;
  } catch {}
  const qs = new URLSearchParams(location.search);
  const utm = [qs.get('utm_source'), qs.get('utm_medium'), qs.get('utm_campaign')].filter(Boolean).join('/');
  const j = {
    ref: (document.referrer || '').slice(0, 160),
    utm: utm.slice(0, 80),
    landing: (location.pathname + location.search + location.hash).slice(0, 160),
    viewedStyles: [],
    playedProtos: [],
    styleId: '',
    trigger: '',
    label: '',
  };
  try { sessionStorage.setItem('ab-journey', JSON.stringify(j)); } catch {}
  return j;
}
function saveJourney(j) {
  try { sessionStorage.setItem('ab-journey', JSON.stringify(j)); } catch {}
}
function trackJourney(kind, val, extra = {}) {
  const j = readJourney();
  if (kind === 'view_style' && val) {
    j.styleId = String(val).slice(0, 40);
    if (!j.viewedStyles.includes(j.styleId)) j.viewedStyles.push(j.styleId);
    if (j.viewedStyles.length > 12) j.viewedStyles = j.viewedStyles.slice(-12);
  } else if (kind === 'play_proto' && val) {
    const sid = String(val).slice(0, 40);
    j.styleId = sid;
    if (!j.playedProtos.includes(sid)) j.playedProtos.push(sid);
    if (j.playedProtos.length > 8) j.playedProtos = j.playedProtos.slice(-8);
  } else if (kind === 'open_pro') {
    j.trigger = String(val || 'unknown').slice(0, 80);
    if (extra.label) j.label = String(extra.label).slice(0, 80);
    if (extra.styleId) j.styleId = String(extra.styleId).slice(0, 40);
  }
  saveJourney(j);
}
function getJourneySnapshot() {
  const j = readJourney();
  if (!j.styleId && detailData?.style?.id) j.styleId = detailData.style.id;
  return j;
}
readJourney();

async function loadCheckoutConfig() {
  if (checkoutCfg) return checkoutCfg;
  try {
    const r = await fetch('/api/checkout/config');
    if (r.ok) checkoutCfg = await r.json();
  } catch {}
  if (!checkoutCfg) {
    checkoutCfg = {
      pricing: { launchCny: 99, originalCny: 199, launchUsd: 14.9, originalUsd: 29 },
      checkout: { cnUrl: '', globalUrl: '', contact: '' },
    };
  }
  syncGlobalPayButtonLabel();
  return checkoutCfg;
}

function syncGlobalPayButtonLabel(usdOverride = '', cnyOverride = '') {
  const en = typeof abLang !== 'undefined' && abLang === 'en';
  const stack = $('#proPayStack');
  if (stack) stack.classList.toggle('is-en', en);

  const usd = usdOverride || (checkoutSku === 'global-pro' ? '14.9' : '');
  const cny = cnyOverride || (checkoutSku === 'global-pro' ? '99' : '');
  if (cny) {
    if ($('#proBuyCnPrice')) $('#proBuyCnPrice').textContent = `¥${cny}`;
    if ($('#proBuyAliPrice')) $('#proBuyAliPrice').textContent = `¥${cny}`;
  }
  if ($('#proBuyCnTitle')) $('#proBuyCnTitle').textContent = en ? 'WeChat Pay' : '微信支付';
  if ($('#proBuyCnSub')) $('#proBuyCnSub').textContent = en ? 'Instant QR' : '原生扫码';
  if ($('#proBuyAliTitle')) $('#proBuyAliTitle').textContent = en ? 'Alipay' : '支付宝';
  if ($('#proBuyAliSub')) $('#proBuyAliSub').textContent = en ? 'CNY Checkout' : '快捷付款';

  const hasWaffo = checkoutCfg ? Boolean(checkoutCfg.waffo?.enabled) : true;
  if ($('#proBuyAlipay')) $('#proBuyAlipay').hidden = !hasWaffo;
  if ($('#proBuyGlobalTitle')) {
    $('#proBuyGlobalTitle').textContent = hasWaffo
      ? (en ? 'Card, Apple Pay & Google Pay' : '全球支付 · 银行卡 / 移动钱包')
      : 'PayPal';
  }
  if (usd && $('#proBuyGlobalPrice')) {
    $('#proBuyGlobalPrice').textContent = `$${usd}`;
  }
}

function setPayNotice(msg) {
  const el = $('#proPayNotice');
  if (!el) return;
  if (!msg) { el.hidden = true; el.textContent = ''; return; }
  el.textContent = msg;
  el.hidden = false;
}

let wxPollTimer = 0;
function stopWxPoll() {
  if (wxPollTimer) { clearInterval(wxPollTimer); wxPollTimer = 0; }
}
function hideWxQr() {
  stopWxPoll();
  const box = $('#wxQrBox');
  if (box) box.hidden = true;
}
function startWxPoll(orderId, pollToken = '') {
  stopWxPoll();
  let ticks = 0;
  wxPollTimer = setInterval(async () => {
    ticks++;
    if (ticks > 360) { stopWxPoll(); return; } // stop after ~15 min
    try {
      const ptParam = pollToken ? `&pt=${encodeURIComponent(pollToken)}` : '';
      const r = await fetch(`/api/checkout/wechat-order?id=${encodeURIComponent(orderId)}${ptParam}`, {
        headers: authAccessToken ? { authorization: `Bearer ${authAccessToken}` } : {},
      });
      const d = await r.json().catch(() => null);
      if (r.ok && d?.status === 'paid') {
        stopWxPoll();
        const en = typeof abLang !== 'undefined' && abLang === 'en';
        if (d.product === 'brand-site' && d.siteId) {
          ownedSiteIds.add(d.siteId);
          if (d.upgraded || d.includesPro) {
            proUnlocked = true;
            if (currentProfile) currentProfile.tier = 'pro';
            await fetchProEntitlement();
            renderAuthUi();
          }
          closeProModal();
          openSiteView(d.siteId);
          toast(
            d.upgraded || d.includesPro
              ? (en ? 'Payment succeeded! Pro unlocked & starting source download…' : '微信支付成功！Pro 会员已开通，正在为你拉起源码下载…')
              : (en ? 'Payment succeeded! Starting source archive download…' : '微信支付成功！正在为你拉起独立站源码下载…'),
          );
          downloadSiteArchive(d.siteId);
        } else if (d.tier === 'pro' || d.upgraded) {
          proUnlocked = true;
          if (currentProfile) currentProfile.tier = 'pro';
          await fetchProEntitlement();
          renderAuthUi();
          closeProModal();
          toast(en ? 'WeChat Pay succeeded! ScreenBench Pro unlocked ✓' : '微信支付成功！ScreenBench Pro 已自动开通 ✓');
        } else if (d.licenseKey) {
          hideWxQr();
          if ($('#proKeyInput')) $('#proKeyInput').value = d.licenseKey;
          setPayNotice(
            en
              ? 'Payment received! Key auto-filled below — click Redeem to bind.'
              : '微信支付成功！授权码已自动填入下方，点「激活」即可绑定。',
          );
        }
      }
    } catch {}
  }, 2500);
}

function openProModal(label = '', meta = {}) {
  if (!meta.keepSku) checkoutSku = 'global-pro';
  siteModalMode(false);
  const m = $('#proModal');
  if (!m) return;
  const trigger = meta.trigger || (label ? `asset:${label}` : (view === 'detail' && detailData?.style?.id ? `detail:${detailData.style.id}` : `view:${view}`));
  trackJourney('open_pro', trigger, { label: label || detailData?.style?.name || '', styleId: meta.styleId || detailData?.style?.id || '' });
  const en = typeof abLang !== 'undefined' && abLang === 'en';
  if (label) $('#proTitle').textContent = en ? `Unlock Pro to copy "${label}"` : `首发 ¥99 买断，一键复刻「${label}」`;
  else $('#proTitle').textContent = en ? 'Unlock All Commercial Pro Styles & 50 Motions' : '解锁全部商业 Pro 风格与 50 个微动效';
  setPayNotice('');
  hideWxQr();
  if (!meta.keepSku) syncGlobalPayButtonLabel('14.9', '99');
  m.hidden = false;
  loadCheckoutConfig();
}

function pickSiteLocale(site, en) {
  if (!site) return site;
  if (!en || !site.en) return site;
  return { ...site, ...site.en };
}

function siteCatalogEndpoint() {
  return window.__APPBENCH_STATIC__ ? './sites-catalog.json' : '/api/sites/catalog';
}

async function openSiteOffer(sku) {
  const en = typeof abLang !== 'undefined' && abLang === 'en';
  const reqSku = String(sku || '');
  const includesPro = reqSku.endsWith('-pro');
  const baseSku = includesPro ? reqSku.slice(0, -4) : reqSku;
  let raw = null;
  try {
    const r = await fetch(siteCatalogEndpoint());
    const data = r.ok ? await r.json() : {};
    raw = (data.sites || []).find((s) => s.sku === baseSku || s.id === baseSku);
  } catch {}
  if (!raw) {
    openProModal();
    return;
  }
  const site = pickSiteLocale(raw, en);
  const cny = includesPro ? (site.bundlePriceCny ?? Number((site.priceCny + 9.8).toFixed(1))) : site.priceCny;
  const usd = includesPro ? (site.bundlePriceUsd ?? ((Number(site.priceUsd) + 1.5).toFixed(2))) : site.priceUsd;
  checkoutSku = includesPro ? (site.bundleSku || `${site.sku}-pro`) : site.sku;
  openProModal(site.name, { keepSku: true, trigger: `site:${checkoutSku}` });
  if ($('#proTitle')) {
    $('#proTitle').textContent = includesPro
      ? (en ? `Buy “${site.name}” + Gifted Pro` : `买断「${site.name}」+ 赠 Pro 会员`)
      : (en ? `Buy “${site.name}” Source Code` : `购买独立站源码「${site.name}」`);
  }
  if ($('#proSub')) $('#proSub').textContent = site.summary || '';
  if ($('#proPriceNow')) $('#proPriceNow').textContent = en ? `$${usd}` : `¥${cny}`;
  if ($('#proPriceOrig')) $('#proPriceOrig').textContent = includesPro ? (en ? `$${(Number(site.priceUsd) + 14.9).toFixed(2)}` : `¥${site.priceCny + 99}`) : '';
  syncGlobalPayButtonLabel(usd, String(cny));
  siteModalMode(true, site, includesPro);
}
function siteModalMode(on, site, includesPro = false) {
  const en = typeof abLang !== 'undefined' && abLang === 'en';
  const modal = $('#proModal');
  const pill = modal?.querySelector('.pro-pill');
  const keyRow = modal?.querySelector('.pro-key-row');
  if (pill) pill.textContent = on ? (includesPro ? 'SITE + PRO' : 'SITE') : 'PRO';
  if ($('#proLaunchTag')) $('#proLaunchTag').hidden = !!on;
  if ($('#proKeyDivider')) $('#proKeyDivider').hidden = !!on;
  if (keyRow) keyRow.hidden = !!on;
  if ($('#proPriceDesc')) {
    $('#proPriceDesc').textContent = on
      ? (includesPro
        ? (en ? 'Website source + Gifted ScreenBench Pro Lifetime' : '独立站完整源码 + 赠送 ScreenBench Pro 终身会员')
        : (en ? 'Standalone website source · Excludes Pro' : '只买这一套网站源码 · 不含 Pro'))
      : (en ? 'One-time · Lifetime updates' : '一次买断 · 终身更新');
  }
  if (!on && $('#proPerks')) {
    $('#proPerks').innerHTML = en
      ? [
          '<li>✓ All 68 multi-screen UI systems (39 Pro)</li>',
          '<li>✓ All 50 native & WebGL2 Liquid Optics motions</li>',
          '<li>✓ Expand to 20 cloud projects (Free: 1)</li>',
          '<li>✓ Offline CLI & MCP activation (2 devices)</li>',
        ].join('')
      : [
          '<li>✓ 全部 68 套多屏设计系统（含 39 套商业 Pro）</li>',
          '<li>✓ 全部 50 个原生与 WebGL2 液态玻璃微动效</li>',
          '<li>✓ 扩容至 20 个官网云端项目空间（免费版 1 个）</li>',
          '<li>✓ 支持 2 台个人设备 CLI / MCP 离线激活</li>',
        ].join('');
  }
  if (on && $('#proPerks')) {
    const baseLines = (site?.outcomes?.length ? site.outcomes : site?.includes || []).slice(0, includesPro ? 3 : 4);
    const lines = includesPro
      ? [en ? 'Gifted ScreenBench Pro Lifetime ($14.90 value, auto-unlocked)' : '赠送 ScreenBench Pro 终身会员（原价 ¥99，付款后自动开通）', ...baseLines]
      : baseLines;
    $('#proPerks').innerHTML = (lines.length ? lines : [en ? 'One-time source code buyout' : '买断这一套网站源码']).map((t) => `<li>✓ ${esc(t)}</li>`).join('');
  }
}
function closeProModal() {
  hideWxQr();
  const m = $('#proModal');
  if (m) m.hidden = true;
}
$('#proClose')?.addEventListener('click', closeProModal);
$('#proModal')?.addEventListener('click', (e) => { if (e.target === e.currentTarget) closeProModal(); });
$('#topBuyBtn')?.addEventListener('click', () => openProModal());

async function launchCheckout(channel) {
  const en = typeof abLang !== 'undefined' && abLang === 'en';
  hideWxQr();

  // Local CLI workbench (:4310) delegates online account login & payment cleanly to screenbench.dev/studio/#buy
  if (!IS_PUBLIC_DEMO) {
    const siteQs = checkoutSku.startsWith('site-') ? `?site=${encodeURIComponent(checkoutSku)}` : '';
    window.open(`https://screenbench.dev/studio/${siteQs}#buy`, '_blank', 'noopener');
    setPayNotice(
      en
        ? 'Opened screenbench.dev/studio/#buy in a new tab. Sign in & complete payment there, then paste your license key below to install all 18 Pro styles locally!'
        : '已在新标签页打开官网收银台（screenbench.dev）。登录并完成付款后，把专属授权码粘贴到下方点击「立即激活」，即可一键下载安装全部 18 套商业 Pro 风格到本机！',
    );
    return;
  }

  // Strictly require user login BEFORE generating any payment QR / PayPal order
  if (!currentUser || !authAccessToken) {
    try { sessionStorage.setItem('ab-reopen-buy', '1'); } catch {}
    closeProModal();
    openAuthModal();
    setAuthMsg(
      en
        ? 'Please sign in first — ScreenBench Pro & your license key will bind to your account automatically after payment.'
        : '请先登录账号再支付，付款完成后 Pro 权益与专属授权码将自动永久绑定到你的账号。',
      'warn',
    );
    toast(en ? 'Please sign in before payment' : '请先登录账号后再支付');
    return;
  }

  const cfg = await loadCheckoutConfig();

  // Preferred CN path: WeChat Pay APIv3 Native QR (same architecture as sohobot-v3)
  if (channel === 'cn' && cfg.wechat?.enabled) {
    setPayNotice(en ? 'Generating WeChat Pay QR code…' : '正在生成微信支付二维码…');
    try {
      const r = await fetch('/api/checkout/wechat-order', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(authAccessToken ? { authorization: `Bearer ${authAccessToken}` } : {}),
        },
        body: JSON.stringify({ sku: checkoutSku, scene: 'native', userId: currentUser?.id || '', journey: getJourneySnapshot() }),
      });
      const rawTxt = await r.text().catch(() => '');
      let data = {};
      try { data = rawTxt ? JSON.parse(rawTxt) : {}; } catch {}
      if (r.ok && data.qrDataUrl && isSafeDataPng(data.qrDataUrl)) {
        setPayNotice('');
        const yuanTxt = Number(data.amountYuan || 99).toFixed(2);
        if ($('#wxQrTitle')) {
          $('#wxQrTitle').textContent = en
            ? `WeChat Pay ¥${yuanTxt}`
            : `微信扫码 ¥${yuanTxt}`;
        }
        if ($('#wxQrImg')) $('#wxQrImg').src = data.qrDataUrl;
        if ($('#wxQrOrd')) $('#wxQrOrd').textContent = `单号：${data.orderId}`;
        if ($('#wxQrBox')) $('#wxQrBox').hidden = false;
        startWxPoll(data.orderId, data.pollToken || '');
        return;
      }
      const fallbackErr = en
        ? `Could not create WeChat Pay order (HTTP ${r.status}).`
        : `微信支付下单失败（HTTP ${r.status}），请稍后重试。`;
      setPayNotice(data.error || fallbackErr);
    } catch {
      setPayNotice(en ? 'Network error creating WeChat Pay order.' : '网络异常，微信支付下单失败。');
    }
    return;
  }

  // Preferred Global & Alipay path: Waffo Pancake (Card, Apple Pay, Google Pay in USD; Alipay in CNY)
  if ((channel === 'global' || channel === 'alipay') && cfg.waffo?.enabled) {
    const isAlipay = channel === 'alipay';
    setPayNotice(
      isAlipay
        ? (en ? 'Opening Alipay checkout…' : '正在跳转支付宝收银台…')
        : (en ? 'Opening secure checkout…' : '正在跳转全球收银台（支持银行卡 / Apple Pay / Google Pay）…'),
    );
    try {
      const r = await fetch('/api/checkout/create-order', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(authAccessToken ? { authorization: `Bearer ${authAccessToken}` } : {}),
        },
        body: JSON.stringify({
          sku: checkoutSku,
          provider: 'waffo',
          currency: isAlipay ? 'CNY' : 'USD',
          method: isAlipay ? 'alipay' : 'global',
          lang: en ? 'en' : 'zh',
          dark: document.body.classList.contains('is-dark'),
          userId: currentUser?.id || '',
          journey: getJourneySnapshot(),
        }),
      });
      const data = await r.json().catch(() => ({}));
      const targetUrl = data.checkoutUrl || data.approveUrl;
      if (r.ok && targetUrl && isSafeWaffoUrl(targetUrl)) {
        try {
          sessionStorage.setItem('ab-pending-order', data.orderId);
          sessionStorage.setItem('ab-pending-provider', 'waffo');
          if (data.pollToken) sessionStorage.setItem('ab-pending-pt', data.pollToken);
        } catch {}
        location.href = targetUrl;
        return;
      }
      setPayNotice(
        data.error ||
          (isAlipay
            ? (en ? 'Could not start Alipay checkout.' : '支付宝下单失败，请稍后重试。')
            : (en ? 'Could not start global checkout.' : '全球收银台下单失败，请稍后重试。')),
      );
    } catch {
      setPayNotice(en ? 'Network error starting checkout.' : '网络异常，收银台下单失败。');
    }
    return;
  }

  // Fallback Global path #2: PayPal REST API. Creates the order server-side so the amount and
  // the buyer's user id are authoritative, and enables automatic Pro provisioning.
  if (channel === 'global' && cfg.paypal?.enabled) {
    setPayNotice(en ? 'Opening PayPal…' : '正在跳转 PayPal…');
    try {
      const r = await fetch('/api/checkout/create-order', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(authAccessToken ? { authorization: `Bearer ${authAccessToken}` } : {}),
        },
        body: JSON.stringify({ sku: checkoutSku, userId: currentUser?.id || '', journey: getJourneySnapshot() }),
      });
      const data = await r.json().catch(() => ({}));
      if (r.ok && data.approveUrl && isSafePaypalUrl(data.approveUrl)) {
        // Remember which order + pollToken to capture once the buyer returns.
        try {
          sessionStorage.setItem('ab-pending-order', data.orderId);
          if (data.pollToken) sessionStorage.setItem('ab-pending-pt', data.pollToken);
        } catch {}
        location.href = data.approveUrl;
        return;
      }
      setPayNotice(data.error || (en ? 'Could not start PayPal checkout.' : 'PayPal 下单失败，请稍后重试。'));
    } catch {
      setPayNotice(en ? 'Network error starting PayPal checkout.' : '网络异常，PayPal 下单失败。');
    }
    return;
  }

  const rawUrl = channel === 'global' ? cfg.checkout?.globalUrl : cfg.checkout?.cnUrl;
  if (rawUrl) {
    try {
      const u = new URL(rawUrl);
      if (u.protocol !== 'https:') throw new Error('HTTPS required');
      if (currentUser?.email) {
        u.searchParams.set('email', currentUser.email);
        u.searchParams.set('checkout[email]', currentUser.email);
      }
      if (currentUser?.id) {
        u.searchParams.set('uid', currentUser.id);
        u.searchParams.set('checkout[custom][user_id]', currentUser.id);
      }
      window.open(u.toString(), '_blank', 'noopener');
      setPayNotice(
        en
          ? 'Checkout opened in a new tab. After payment, your account upgrades automatically — or paste your license key below.'
          : '已在新标签页打开收银台。付款完成后账号会自动升级为 PRO，若收到激活码也可在下方直接绑定激活。',
      );
      return;
    } catch {}
  }
  const contact = cfg.checkout?.contact;
  setPayNotice(
    en
      ? `Online ${channel === 'global' ? 'Global Card / PayPal ($14.9)' : 'WeChat Pay (¥99)'} checkout is being connected.${contact ? ` Contact: ${contact}.` : ''} Already have a license key? Redeem it below.`
      : `${channel === 'global' ? '海外卡 / PayPal ($14.9)' : '微信扫码支付 (¥99)'} 正在等待填入商户参数${contact ? `，购买请联系：${contact}` : '（在 Vercel 填入 sohobot-v3 同款 WECHAT_PAY_* 变量即可点亮）'}。已有激活码可直接在下方绑定激活。`,
  );
}

$('#proBuyCn')?.addEventListener('click', () => launchCheckout('cn'));
$('#proBuyAlipay')?.addEventListener('click', () => launchCheckout('alipay'));
$('#proBuyGlobal')?.addEventListener('click', () => launchCheckout('global'));

$('#proUnlockBtn')?.addEventListener('click', async () => {
  const v = ($('#proKeyInput')?.value || '').trim().toUpperCase();
  const en = typeof abLang !== 'undefined' && abLang === 'en';
  if (!/^(?:SCREENBENCH|APPBENCH)-PRO-[A-Z0-9]{4,}$/.test(v)) {
    toast(en ? 'Invalid license key format (e.g. SCREENBENCH-PRO-XXXXXXXX)' : '激活码格式无效（示例：SCREENBENCH-PRO-XXXXXXXX）');
    return;
  }
  if (!IS_PUBLIC_DEMO) {
    const btn = $('#proUnlockBtn');
    const prevTxt = btn?.textContent || '';
    if (btn) {
      btn.disabled = true;
      btn.textContent = en ? 'Downloading…' : '下载激活中…';
    }
    setPayNotice(
      en
        ? 'Verifying license & downloading 17 commercial Pro styles to ~/.appbench/pro/ …'
        : '正在校验授权码并下载 18 套商业 Pro 风格包到本机 ~/.appbench/pro/ …',
    );
    try {
      const res = await fetch('/api/local-activate', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ licenseKey: v }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setPayNotice(data.error || (en ? 'Activation failed' : '激活失败，请检查授权码是否正确'));
        return;
      }
      proUnlocked = true;
      setPayNotice('');
      closeProModal();
      await load();
      renderAuthUi();
      toast(
        en
          ? `ScreenBench Pro installed locally (${data.count || 13} Pro styles ready) ✓`
          : `激活成功！${data.count || 13} 套商业 Pro 风格已安装到本机并实时载入画布 ✓`,
      );
    } catch {
      setPayNotice(en ? 'Network error while downloading Pro pack' : '网络异常，下载 Pro 风格包失败');
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = prevTxt || (en ? 'Redeem' : '立即激活');
      }
    }
    return;
  }
  if (!currentUser || !authAccessToken) {
    toast(en ? 'Please sign in first to bind your Pro license' : '请先登录账号，再绑定 Pro 激活码');
    closeProModal();
    openAuthModal();
    return;
  }
  const btn = $('#proUnlockBtn');
  if (btn) btn.disabled = true;
  try {
    const res = await fetch('/api/pro/redeem', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${authAccessToken}`,
      },
      body: JSON.stringify({ licenseKey: v }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      toast(data.error || (en ? 'Redemption failed' : '激活码无效或已被使用'));
      return;
    }
    proUnlocked = true;
    if (currentProfile) currentProfile.tier = 'pro';
    await fetchProEntitlement();
    renderAuthUi();
    closeProModal();
    toast(en ? 'AppBench Pro unlocked and bound to your account ✓' : '激活成功！AppBench Pro 权益已永久绑定到你的账号 ✓');
  } catch {
    toast(en ? 'Network error, please retry' : '网络异常，请稍后重试');
  } finally {
    if (btn) btn.disabled = false;
  }
});

let state = null;
let view = 'gallery'; // 'gallery' | 'detail' | 'motion' | 'project' | 'system' | 'agent'
let activeAgent = 'codex';
let agDirEdited = false;
let cat = '全部';
let mcat = '全部';
let motions = [];
let galleryScroll = 0;
let detailData = null; // { style, screens, isShowcase }
let cloudProjects = [];
let cloudActiveProject = null;
let cloudMaxProjects = 1;
let cloudProjectsLoaded = false;
let cloudLoading = false;
let sharedProjectData = null; // { slug, name, style, screens, shareToken }
let defaultEmptyHtml = '';
let zoom = Number(localStorage.getItem('ab-zoom')) || 0.7;
let commenting = false;
let pending = null;
const frames = new Map(); // key -> { el, iframe, src }

/* ---------- data ---------- */
let prevScreenCount = -1;
async function load() {
  state = await (await fetch('/api/state')).json();
  const curCount = state?.screens?.length || 0;
  // 本地工作台：当首次从 0 屏生成出新页面时，自动切到「我的项目」多屏画布实时展示
  if (!IS_PUBLIC_DEMO && prevScreenCount === 0 && curCount > 0 && view === 'gallery') {
    view = 'project';
  }
  prevScreenCount = curCount;
  if (!IS_PUBLIC_DEMO) renderAuthUi();
  render();
}
let loadTimer = 0;
const reload = () => { clearTimeout(loadTimer); loadTimer = setTimeout(load, 80); };

async function openDetail(styleId) {
  if (view === 'gallery') galleryScroll = $('#stage').scrollTop;
  trackJourney('view_style', styleId);
  detailData = await (await fetch(`/api/showcase/${encodeURIComponent(styleId)}`)).json();
  view = 'detail';
  $('#stage').scrollTo({ top: 0, left: 0 });
  render();
}

function openAppMotionCanvas(packId) {
  const pack = APP_MOTIONS.find((p) => p.id === packId);
  if (!pack) return;
  appMotionDetailPack = pack;
  view = 'appmotionDetail';
  const nextHash = `#appmotion=${encodeURIComponent(pack.id)}`;
  if (location.hash !== nextHash) history.pushState(null, '', `${location.pathname}${location.search}${nextHash}`);
  $('#stage').scrollTo({ top: 0, left: 0 });
  render();
}

function backToGallery() {
  if (view === 'appmotionDetail') {
    appMotionDetailPack = null;
    view = 'appmotion';
    if (location.hash !== '#appmotion') history.replaceState(null, '', `${location.pathname}${location.search}#appmotion`);
    render();
    return;
  }
  const plat = detailData?.style?.platform;
  document.body.classList.remove('is-watch-detail', 'is-fold-detail', 'is-fold-wide-detail', 'is-desk-detail', 'is-web-detail');
  view = plat && plat !== 'mobile' && WIDE_CHANNELS[plat] ? plat : 'gallery';
  const backHash = view === 'gallery' ? '' : `#${view}`;
  if (location.hash !== backHash) history.replaceState(null, '', `${location.pathname}${location.search}${backHash}`);
  render();
  if (view === 'gallery') requestAnimationFrame(() => $('#stage').scrollTo({ top: galleryScroll, left: 0 }));
}

function moveGlider(box) {
  if (!box || box.hidden) return;
  let g = box.querySelector(':scope > .glider');
  if (!g) { g = document.createElement('span'); g.className = 'glider'; box.prepend(g); }
  const act = box.querySelector('.is-on');
  if (!act) return;
  g.style.width = `${act.offsetWidth}px`;
  g.style.transform = `translateX(${act.offsetLeft}px)`;
}

async function copyMyCloudSyncToken() {
  const en = typeof abLang !== 'undefined' && abLang === 'en';
  if (!proEntitlement?.cloudSyncToken && authAccessToken) {
    await fetchProEntitlement();
  }
  const tok = proEntitlement?.cloudSyncToken;
  if (!tok) {
    openAuthModal();
    return;
  }
  try { await navigator.clipboard.writeText(tok); } catch {}
  toast(
    en
      ? 'Cloud sync token copied ✓ Paste it in your local workbench or AI Agent!'
      : '云同步口令已复制 ✓ 粘贴到本地工作台或发给 AI Agent 即可绑定！',
  );
}

async function fetchCloudProjects(slug = '') {
  if (!IS_PUBLIC_DEMO || !authAccessToken || !currentUser) return;
  cloudLoading = true;
  if (view === 'project') renderCloudEmptyState();
  try {
    const q = slug ? `?slug=${encodeURIComponent(slug)}` : '';
    const r = await fetch(`/api/pro/projects${q}`, {
      headers: { authorization: `Bearer ${authAccessToken}` },
    });
    const d = await r.json().catch(() => null);
    if (r.ok && d?.ok) {
      cloudProjects = Array.isArray(d.projects) ? d.projects : [];
      cloudActiveProject = d.project || null;
      cloudMaxProjects = Number(d.maxProjects || (proUnlocked ? 20 : 1));
      cloudProjectsLoaded = true;
    }
  } catch {}
  cloudLoading = false;
  if (view === 'project' && state) render();
}

async function openSharedProject(shareToken) {
  const tok = String(shareToken || '').trim();
  if (!tok) return;
  try {
    const r = await fetch(`/api/pro/projects?share=${encodeURIComponent(tok)}`);
    const d = await r.json().catch(() => null);
    if (!r.ok || !d?.ok || !d.project) {
      toast(d?.error || (abLang === 'en' ? 'Shared project not found or removed.' : '未找到该分享项目，可能已被删除'));
      return;
    }
    sharedProjectData = d.project;
    view = 'share';
    $('#stage')?.scrollTo({ top: 0, left: 0 });
    if (state) render();
  } catch {
    toast(abLang === 'en' ? 'Failed to load shared project.' : '加载分享项目失败，请稍后重试');
  }
}

function restoreDefaultEmpty() {
  const emptyEl = $('#empty');
  if (!emptyEl) return;
  if (!defaultEmptyHtml) defaultEmptyHtml = emptyEl.innerHTML;
  else if (emptyEl.dataset.cloudMode === '1') {
    emptyEl.innerHTML = defaultEmptyHtml;
    emptyEl.dataset.cloudMode = '0';
  }
}

function renderCloudEmptyState() {
  const emptyEl = $('#empty');
  if (!emptyEl) return;
  if (!defaultEmptyHtml) defaultEmptyHtml = emptyEl.innerHTML;
  emptyEl.dataset.cloudMode = '1';
  const en = typeof abLang !== 'undefined' && abLang === 'en';

  if (!currentUser) {
    emptyEl.innerHTML = `<div class="empty-in">
      <span class="t-eyebrow">CLOUD WORKSPACE</span>
      <p class="sec-h2">${en ? 'Cloud Project Sync & Live Share' : '多屏项目云端同步与分享'}</p>
      <ol class="steps">
        <li><b>${en ? '1 Free Cloud Project Included' : '免费版支持同步 1 个项目'}</b><span>${en ? 'Sign in for free to sync 1 multi-screen project (up to 8 screens) and generate a live share link.' : '免费登录官网账号即可同步 1 个多屏项目（最多 8 屏），一键生成免登录在线分享链接。'}</span></li>
        <li><b>${en ? '1-Click Sync from Local or Agent' : '本地工作台 / AI Agent 一键上传'}</b><span>${en ? 'Click "☁️ Sync Cloud" in your local workbench or ask your Agent to call sync_cloud_project.' : '在本地工作台点击「☁️ 同步云端」，或让 Cursor / Claude Code / Codex 调用 sync_cloud_project 即可上传。'}</span></li>
        <li><b>${en ? 'Pro Expands to 20 Cloud Projects' : 'Pro 扩容至 20 个云端项目'}</b><span>${en ? 'Upgrade to Pro anytime for 20 cloud projects (12 screens each) plus all 42 commercial styles.' : '升级 Pro 可扩容至 20 个云端项目（单项目 12 屏），同时解锁全部 42 套商业风格源码。'}</span></li>
      </ol>
      <div class="cloud-empty-acts">
        <button type="button" class="cloud-cta-btn is-primary" data-cloud-act="signin">${en ? 'Sign in Free (1 Project)' : '免费登录开启云空间'}</button>
        <button type="button" class="cloud-cta-btn" data-cloud-act="unlock">${en ? 'Unlock Pro (20 Projects)' : '了解 Pro（20 个项目）'}</button>
      </div>
    </div>`;
    return;
  }

  if (cloudLoading && !cloudProjectsLoaded) {
    emptyEl.innerHTML = `<div class="empty-in">
      <span class="t-eyebrow">SYNCING</span>
      <p class="sec-h2">${en ? 'Loading Cloud Projects…' : '正在同步你的云端项目…'}</p>
    </div>`;
    return;
  }

  const maxQuota = proUnlocked ? 20 : 1;
  const syncPrompt = en
    ? 'Call sync_cloud_project to sync my current project to ScreenBench Cloud.'
    : '请调用 sync_cloud_project 将当前项目同步到官网云空间';
  emptyEl.innerHTML = `<div class="empty-in">
    <span class="t-eyebrow">${proUnlocked ? `PRO CLOUD · 0 / ${maxQuota}` : `FREE CLOUD · 0 / ${maxQuota}`}</span>
    <p class="sec-h2">${en ? 'Your Cloud Workspace is Ready' : '你的个人云端空间已就绪'}</p>
    <ol class="steps">
      <li><b>${en ? 'Step 1 · Copy Your Cloud Sync Token' : '第 1 步 · 复制你的专属云同步口令'}</b><span>${en ? 'Paste it once in your local workbench (or give it to your AI Agent) to link this account.' : '首次使用只需复制下方口令，在本地工作台或对话中绑定一次即可长期生效。'}</span></li>
      <li><b>${en ? 'Step 2 · Sync from Local or AI Agent' : '第 2 步 · 本地点击「☁️ 同步云端」或发给 AI'}</b>
        <div class="code"><pre>${esc(syncPrompt)}</pre><button class="copy" type="button" data-cloud-copy="${esc(syncPrompt)}">${en ? 'Copy' : '复制'}</button></div>
      </li>
    </ol>
    <div class="cloud-empty-acts">
      <button type="button" class="cloud-cta-btn is-primary" data-cloud-act="copy-token">${en ? '📋 Copy Cloud Sync Token' : '📋 复制本地云同步口令'}</button>
      ${!proUnlocked ? `<button type="button" class="cloud-cta-btn" data-cloud-act="unlock">${en ? 'Upgrade Pro (20 Projects)' : '升级 Pro 扩容至 20 个项目'}</button>` : ''}
    </div>
  </div>`;
}

$('#empty')?.addEventListener('click', async (e) => {
  const actBtn = e.target.closest('button[data-cloud-act]');
  if (actBtn) {
    if (actBtn.dataset.cloudAct === 'unlock') openProModal();
    else if (actBtn.dataset.cloudAct === 'signin') openAuthModal();
    else if (actBtn.dataset.cloudAct === 'copy-token') copyMyCloudSyncToken();
    return;
  }
  const copyBtn = e.target.closest('button[data-cloud-copy]');
  if (copyBtn) {
    try { await navigator.clipboard.writeText(copyBtn.dataset.cloudCopy || ''); } catch {}
    toast(abLang === 'en' ? 'Sync prompt copied ✓' : '同步指令已复制，直接发给 Agent 即可 ✓');
  }
});

function render() {
  if (!state) return;
  const detailPlat = view === 'detail' ? (detailData?.style?.platform || 'mobile') : '';
  const activeMode = view === 'detail'
    ? (detailPlat && detailPlat !== 'mobile' && WIDE_CHANNELS[detailPlat] ? detailPlat : 'gallery')
    : (view === 'share' ? 'project' : view === 'appmotionDetail' ? 'appmotion' : view);
  document.querySelectorAll('#mode button[data-m]').forEach((b) =>
    b.classList.toggle('is-on', b.dataset.m === activeMode),
  );
  document.querySelectorAll('#mode .sb-tree').forEach((tree) => {
    const active = Boolean(tree.querySelector('button[data-m].is-on'));
    tree.classList.toggle('has-active', active);
    if (active && !tree.classList.contains('is-open')) {
      tree.classList.add('is-open');
      const head = tree.querySelector('.sb-tree-head');
      if (head) head.setAttribute('aria-expanded', 'true');
    }
  });
  $('#sitesNavBtn')?.classList.toggle('is-on', view === 'sites' || view === 'siteDetail');
  requestAnimationFrame(() => moveGlider($('#mode')));

  const activeCloudScreens = IS_PUBLIC_DEMO ? (cloudActiveProject?.screens || []) : [];
  const hasProjectRail = IS_PUBLIC_DEMO
    ? view === 'project' && Boolean(currentUser) && activeCloudScreens.length > 0
    : view === 'project' && state.screens.length > 0;

  // top bar center & tools
  const isRail = hasProjectRail || view === 'detail' || view === 'share' || view === 'appmotionDetail';
  const canAnnotate = (!IS_PUBLIC_DEMO && view === 'project') || (IS_PUBLIC_DEMO && (hasProjectRail || view === 'share'));
  document.body.classList.toggle('is-rail-view', isRail);
  if (view !== 'detail') document.body.classList.remove('is-watch-detail', 'is-fold-detail', 'is-fold-wide-detail', 'is-desk-detail', 'is-web-detail');
  const showProjBar = IS_PUBLIC_DEMO ? (view === 'project' && Boolean(currentUser) && cloudProjects.length > 0) : (view === 'project' || view === 'system');
  const isDetailView = view === 'detail' || view === 'share' || view === 'appmotionDetail';
  const isWideView = view === 'watch' || view === 'fold' || view === 'dashboard' || view === 'web' || view === 'game' || view === 'datascreen';
  const isSectionBarView = isWideView || view === 'appmotion' || view === 'sites' || view === 'siteDetail' || view === 'agent' || (view === 'project' && !showProjBar);
  if ($('#galleryTopBar')) $('#galleryTopBar').hidden = view !== 'gallery';
  if ($('#motionTopBar')) $('#motionTopBar').hidden = view !== 'motion';
  if ($('#sectionTopBar')) $('#sectionTopBar').hidden = !isSectionBarView;
  $('#cats').hidden = view !== 'gallery';
  $('#detailBar').hidden = !isDetailView;
  $('#projBar').hidden = !showProjBar;
  if (view === 'project' && !showProjBar) {
    const en = typeof abLang !== 'undefined' && abLang === 'en';
    setSectionTopBar({ title: en ? 'My Projects' : '我的项目' });
  } else if (view === 'agent') {
    const en = typeof abLang !== 'undefined' && abLang === 'en';
    setSectionTopBar({ title: en ? 'Connect AI Agent' : '接入 AI Agent', showDir: true });
  }
  $('#canvasBar').hidden = !isRail;
  if (!isRail) clearSelectedScreens();
  else syncSelectionUI();
  if (!isRail) { exitLive(); closePinPop(); if ($('#zoomMenu')) $('#zoomMenu').hidden = true; if ($('#qrPop')) { $('#qrPop').hidden = true; $('#qrBtn')?.setAttribute('aria-expanded', 'false'); } }
  if (!canAnnotate) {
    if (commenting) setCommenting(false);
    if (!$('#drawer').hidden) setDrawer(false);
  } else if (IS_PUBLIC_DEMO) {
    state.feedback = loadCloudFeedback();
  }
  $('#commentBtn').hidden = !canAnnotate;
  $('#qrBtn').hidden = !isRail;
  $('#fbBtn').hidden = !canAnnotate;

  if ($('#copyStyleBtn')) {
    $('#copyStyleBtn').hidden = view === 'share';
    if (view !== 'appmotionDetail') $('#copyStyleBtn').textContent = (typeof abLang !== 'undefined' && abLang === 'en') ? 'Copy Code' : '复制源码';
  }
  if ($('#applyBtn')) $('#applyBtn').hidden = view === 'appmotionDetail';
  if ($('#protoBtn')) $('#protoBtn').hidden = !(view === 'detail' && detailData?.style?.tier === 'pro' && (detailData?.screens?.length || 0) > 1);

  // main stage sections
  $('#gallery').hidden = view !== 'gallery';
  $('#motionSec').hidden = view !== 'motion';
  if ($('#appMotionSec')) $('#appMotionSec').hidden = view !== 'appmotion';
  $('#system').hidden = view !== 'system';
  if ($('#agentSec')) $('#agentSec').hidden = view !== 'agent';
  if ($('#siteSec')) $('#siteSec').hidden = view !== 'sites' && view !== 'siteDetail';
  if ($('#wideSec')) $('#wideSec').hidden = !isWideView;
  if (view === 'gallery') {
    $('#rail').hidden = true;
    $('#empty').hidden = true;
    renderCats();
    renderGallery();
  } else if (isWideView) {
    $('#rail').hidden = true;
    $('#empty').hidden = true;
    renderWideChannelView(view);
  } else if (view === 'motion') {
    $('#rail').hidden = true;
    $('#empty').hidden = true;
    renderMotions();
  } else if (view === 'appmotion') {
    $('#rail').hidden = true;
    $('#empty').hidden = true;
    renderAppMotions();
  } else if (view === 'appmotionDetail' && appMotionDetailPack) {
    const en = typeof abLang !== 'undefined' && abLang === 'en';
    const isPro = !!(currentProfile?.tier === 'pro' || state?.localPro?.installed || proUnlocked);
    const pack = appMotionDetailPack;
    $('#empty').hidden = true;
    $('#detailName').textContent = en ? pack.en : pack.name;
    $('#detailEn').textContent = en
      ? `PRO · ${pack.screens.length} Live Interactive Screens`
      : `PRO 专属 · 共 ${pack.screens.length} 屏 · 每屏均可直接点击拖拽交互`;
    if ($('#copyStyleBtn')) {
      $('#copyStyleBtn').textContent = pack.tier === 'pro' && !isPro
        ? (en ? 'Unlock Pro to Copy' : '解锁 Pro 复制')
        : (en ? 'Copy Motion Pack' : '复制整套动效');
    }
    const list = pack.screens.map((sc) => ({
      name: sc.name,
      title: en ? sc.titleEn : sc.title,
      renderedHtml: typeof sc.buildDoc === 'function' ? sc.buildDoc() : undefined,
      directUrl: sc.url || '',
    }));
    renderRail(list, {
      isProject: false,
      styleId: pack.id,
      isShowcase: false,
      cloudKey: `am:${pack.id}`,
    });
    // Enable direct live interaction on every phone in the App Motion canvas immediately
    railEl.querySelectorAll('.phone').forEach((ph) => {
      ph.classList.add('is-live');
      const liveBtn = ph.querySelector('.cap-live');
      if (liveBtn) liveBtn.hidden = true;
      const copyBtn = ph.querySelector('.cap-copy');
      if (copyBtn) {
        copyBtn.hidden = false;
        copyBtn.textContent = en ? 'Copy Screen Motion' : '复制此屏动效';
      }
    });
  } else if (view === 'agent') {
    $('#rail').hidden = true;
    $('#empty').hidden = true;
    renderAgentHub();
  } else if (view === 'sites' || view === 'siteDetail') {
    $('#rail').hidden = true;
    $('#empty').hidden = true;
    renderSiteShelfView();
  } else if (view === 'share' && sharedProjectData) {
    const en = typeof abLang !== 'undefined' && abLang === 'en';
    $('#empty').hidden = true;
    $('#detailName').textContent = sharedProjectData.name || 'Shared Project';
    $('#detailEn').textContent = en
      ? `${sharedProjectData.screens?.length || 0} screens · Shared Live Preview`
      : `共 ${sharedProjectData.screens?.length || 0} 屏 · 云端公开预览`;
    $('#applyBtn').textContent = en ? 'Copy Link' : '复制链接';
    renderRail(sharedProjectData.screens || [], {
      isProject: false,
      styleId: sharedProjectData.style || 'calm',
      isShowcase: false,
      cloudKey: `share:${sharedProjectData.shareToken || sharedProjectData.slug}:${sharedProjectData.updatedAt || ''}`,
    });
  } else if (view === 'detail' && detailData) {
    const en = typeof abLang !== 'undefined' && abLang === 'en';
    const ds = detailData.style;
    $('#detailName').textContent = en ? (ds.en || ds.name) : ds.name;
    $('#detailEn').textContent = en
      ? (STYLE_SCENE_EN[ds.id] || ds.category || '')
      : (ds.en || '');
    $('#applyBtn').textContent = state.style === ds.id
      ? (en ? 'Applied' : '已应用')
      : (en ? 'Apply Style' : '应用风格');
    document.body.classList.toggle('is-watch-detail', ds.platform === 'watch');
    document.body.classList.toggle('is-fold-detail', ds.platform === 'fold' && ds.viewport !== '1180x900');
    document.body.classList.toggle('is-fold-wide-detail', ds.platform === 'fold' && ds.viewport === '1180x900');
    document.body.classList.toggle('is-desk-detail', ['dashboard', 'game', 'datascreen'].includes(ds.platform));
    document.body.classList.toggle('is-web-detail', ds.platform === 'web');
    const dv = $('#detailVotes');
    if (dv) {
      dv.dataset.voteFor = ds.id;
      dv.innerHTML = voteButtonsInnerHtml(ds.id);
    }
    renderRail(detailData.screens, {
      isProject: false,
      styleId: ds.id,
      isShowcase: detailData.isShowcase,
    });
    if (ds.platform === 'web' && !commenting) {
      const firstWebFrame = railEl.querySelector('.phone');
      if (firstWebFrame && !firstWebFrame.classList.contains('is-live')) setLive(firstWebFrame, true);
    }
  } else if (view === 'project') {
    const en = typeof abLang !== 'undefined' && abLang === 'en';
    if (IS_PUBLIC_DEMO) {
      if ($('#projStyleBtn')) $('#projStyleBtn').hidden = true;
      if ($('#projNewQuickBtn')) $('#projNewQuickBtn').hidden = true;
      if (currentUser && !cloudProjectsLoaded && !cloudLoading && authAccessToken) {
        fetchCloudProjects();
      }
      if (!currentUser || !cloudActiveProject || !(cloudActiveProject.screens?.length > 0)) {
        $('#rail').hidden = true;
        $('#empty').hidden = false;
        renderCloudEmptyState();
      } else {
        $('#proj').textContent = cloudActiveProject.name;
        if ($('#projScreenCnt')) {
          $('#projScreenCnt').textContent = en
            ? `${cloudActiveProject.screens.length} scr`
            : `${cloudActiveProject.screens.length} 屏`;
        }
        if ($('#projCloudSyncBtn')) {
          $('#projCloudSyncBtn').hidden = false;
          $('#projCloudSyncBtn').textContent = en ? 'Sync Token' : '同步口令';
        }
        if ($('#projShareBtn')) {
          $('#projShareBtn').hidden = !cloudActiveProject.shareUrl;
          $('#projShareBtn').textContent = en ? 'Share' : '分享';
        }
        renderProjectPop();
        renderRail(cloudActiveProject.screens, {
          isProject: false,
          styleId: cloudActiveProject.style || 'calm',
          isShowcase: false,
          cloudKey: `cloud:${cloudActiveProject.slug}:${cloudActiveProject.updatedAt || ''}`,
        });
      }
    } else {
      restoreDefaultEmpty();
      const cur = state.styles.find((s) => s.id === state.style);
      $('#proj').textContent = state.project;
      if ($('#projScreenCnt')) $('#projScreenCnt').textContent = en ? `${state.screens.length} scr` : `${state.screens.length} 屏`;
      if ($('#projStyleBtn')) {
        $('#projStyleBtn').hidden = false;
        $('#projStyleBtn').innerHTML = `<span class="sw">${(cur?.swatch || []).map((c) => `<i style="background:${safeCssColor(c)}"></i>`).join('')}</span>${esc(en ? cur?.en || cur?.name || state.style : cur?.name || state.style)}`;
      }
      if ($('#projNewQuickBtn')) $('#projNewQuickBtn').hidden = false;
      if ($('#projCloudSyncBtn')) {
        $('#projCloudSyncBtn').hidden = state.screens.length === 0;
        $('#projCloudSyncBtn').textContent = en ? 'Sync Cloud' : '同步云端';
      }
      if ($('#projShareBtn')) {
        $('#projShareBtn').hidden = !state.cloudShareUrl;
        $('#projShareBtn').textContent = en ? 'Share' : '分享';
      }
      renderProjectPop();
      renderRail(state.screens, { isProject: true, styleId: state.style, isShowcase: false });
    }
  } else if (view === 'system') {
    $('#rail').hidden = true;
    $('#empty').hidden = true;
    const cur = state.styles.find((s) => s.id === state.style);
    const en = typeof abLang !== 'undefined' && abLang === 'en';
    $('#proj').textContent = state.project;
    if ($('#projScreenCnt')) $('#projScreenCnt').textContent = en ? `${state.screens.length} scr` : `${state.screens.length} 屏`;
    $('#projStyleBtn').innerHTML = `<span class="sw">${(cur?.swatch || []).map((c) => `<i style="background:${safeCssColor(c)}"></i>`).join('')}</span>${esc(en ? cur?.en || cur?.name || state.style : cur?.name || state.style)} · ${en ? 'Style' : '换风格'}`;
    renderProjectPop();
    renderSystem();
  }

  renderFeedback();
  $('#mcpCfg').textContent = `screenbench setup --dir ${state.dir || './design'}`;
  $('#lan').textContent = `${state.lan}/m`;
}

function siteFrame(site, en, showDemoCta) {
  let host = `${(site.id || 'site').toLowerCase()}.site`;
  if (site.demoUrl) {
    try { host = new URL(site.demoUrl).host; } catch {}
  }
  const shot = site.cover
    ? `<img src="${esc(site.cover)}" alt="${esc(site.name)}">`
    : `<div class="site-fallback">${en ? `$${esc(site.priceUsd)}` : `¥${esc(site.priceCny)}`}</div>`;
  const chromeBtn = showDemoCta && site.demoUrl
    ? `<a class="site-chrome-demo" href="${esc(site.demoUrl)}" target="_blank" rel="noopener"><i class="site-live-dot is-light"></i>${en ? 'Live Demo ↗' : '在线体验完整站点 ↗'}</a>`
    : '';
  return `<div class="site-browser${showDemoCta ? ' is-hero' : ''}"><div class="site-chrome"><i></i><i></i><i></i><span>${esc(host)}</span>${chromeBtn}</div><div class="site-stage">${shot}</div></div>`;
}
const WIDE_CHANNELS = {
  watch: {
    zhTitle: '手表超小屏',
    enTitle: 'Watch & Micro-Screens',
    vp: '410 × 502 · Apple Watch / Wearable',
    zhDesc: '面向 Apple Watch、智能手环与硬件旋钮屏的超小屏交互设计系统——纯黑 OLED 省电基底、一眼可读圆环指标与大触控热区规范。',
    enDesc: 'Micro-screen UI systems for Apple Watch, wearables, and hardware dials—true-black OLED surfaces, glanceable rings, and generous tap targets.',
    zhPillars: [
      ['一眼可读（Glanceable）', '大号等宽数字、环形进度与高对比状态色'],
      ['纯黑 OLED 与表冠节奏', '边缘零裁切、圆角同心与 Digital Crown 滚动层级'],
      ['高频微交互场景', '运动监测、心率血氧、播控、提醒与快捷表盘组件'],
    ],
    enPillars: [
      ['Glanceable Hierarchy', 'Large tabular numerals, activity rings & high-contrast accents'],
      ['True-Black OLED & Crown', 'Concentric corners, edge-safe margins & crown scroll snaps'],
      ['Core Wearable Loops', 'Workouts, health vitals, media controls, timers & complications'],
    ],
  },
  fold: {
    zhTitle: '折叠屏 Duo',
    enTitle: 'iPhone Duo / Foldable',
    vp: '375 × 560 闭合外屏 ↔ 760 × 560 展开双栏',
    zhDesc: '面向 iPhone Duo 与阔折叠形态的双屏设计系统——合上是单手速用的精致外屏，展开自动延展为双栏工作台与立体收纳空间。',
    enDesc: 'Dual-form UI systems crafted for iPhone Duo & wide foldables—glanceable cover screen when folded, seamless split-view workspace when unfolded.',
    zhPillars: [
      ['开合态连续性', '闭合外屏与展开内屏共享视觉锚点，状态丝滑延展不割裂'],
      ['阔折叠双栏排版', '拒绝生硬拉伸，展开即变左目录右画布、左控台右详情'],
      ['中轴与物理质感', '兼顾铰链折痕视觉留白、双屏手势热区与拟物互动创意'],
    ],
    enPillars: [
      ['Fold-to-Unfold Continuity', 'Shared visual anchors transition smoothly between cover & inner screens'],
      ['Wide Split-View Layouts', 'Master-detail & dual-pane ergonomics instead of stretched mobile screens'],
      ['Hinge-Safe Ergonomics', 'Center-crease safe zones, thumb reachability & playful physical metaphors'],
    ],
  },
  dashboard: {
    zhTitle: 'SaaS 后台',
    enTitle: 'SaaS Dashboards',
    vp: '1440 × 900 · Desktop / iPad',
    zhDesc: '面向 AI 应用、财务运营与团队协作的 Soft Bento 叙事型仪表盘设计系统——告别死板后台表格，让关键指标与异常归因一眼可读。',
    enDesc: 'Soft Bento narrative analytics & operations dashboards for AI SaaS—built for clarity, hierarchy, and actionable insights.',
    zhPillars: [
      ['叙事型数据卡片', '瀑布图、趋势微图与自然语言归因结论'],
      ['AI 洞察焦点卡', '克制黑白灰底色 + 单张氛围渐变结论卡'],
      ['完整多页结构', '概览、明细、筛选抽屉与空状态全套规范'],
    ],
    enPillars: [
      ['Narrative Analytics', 'Waterfall breakdowns, sparklines & plain-language insights'],
      ['AI Focus Card', 'Restrained neutral canvas anchored by one gradient hero card'],
      ['Multi-Page Flows', 'Overview, drilldowns, filter drawers & empty states'],
    ],
  },
  web: {
    zhTitle: '网站设计',
    enTitle: 'Website Systems',
    vp: '1440 × 900 · Desktop & Mobile',
    zhDesc: '高转化 SaaS 官网、品牌叙事落地页与产品发布页设计系统——直接交给 AI 复刻整站视觉节奏与排版比例。',
    enDesc: 'High-conversion SaaS landing pages, editorial brand sites, and launch pages ready for AI code generation.',
    zhPillars: [
      ['首屏视觉节奏', '大字排印、产品展台与清晰 CTA 动线'],
      ['模块化分节规范', '功能 Bento、对比表、客户背书与定价区'],
      ['响应式断点体系', '桌面宽屏与移动端一致的留白和层级'],
    ],
    enPillars: [
      ['Hero Rhythm', 'Editorial typography, product stages & clear CTA hierarchy'],
      ['Modular Sections', 'Feature Bento grids, comparisons, proof & pricing'],
      ['Responsive Tokens', 'Consistent spacing and scale from desktop to mobile'],
    ],
  },
  game: {
    zhTitle: '游戏 UI',
    enTitle: 'Game UI Systems',
    vp: '1920 × 1080 · 16:9 Landscape',
    zhDesc: '覆盖大厅主界面、角色养成、背包仓库、抽卡与战斗 HUD 的成套游戏界面视觉规范，支持二次元、赛博与暗黑奇幻风格。',
    enDesc: 'Complete 16:9 game UI systems covering lobby, inventory, character stats, gacha, and live combat HUD.',
    zhPillars: [
      ['强风格化材质', '金属斜切、发光描边与半透明战术玻璃'],
      ['高频系统全覆盖', '主大厅、背包、任务战令、商城与弹窗'],
      ['清晰信息层级', '高密度数值下的可读性与状态反馈规范'],
    ],
    enPillars: [
      ['Stylized Surfaces', 'Beveled frames, tactical glass & crisp energy accents'],
      ['Core Loops', 'Lobby, inventory, battle pass, shop & modal dialogs'],
      ['HUD Readability', 'High-density stat legibility and state feedback'],
    ],
  },
  datascreen: {
    zhTitle: '数据大屏',
    enTitle: 'Data Screens',
    vp: '1920 × 1080 · Command Center',
    zhDesc: '智慧园区、工业能源、实时监控与大促指挥中心专用 16:9 沉浸式数据大屏视觉系统，高对比度暗色光效与模块化图表栅格。',
    enDesc: '16:9 real-time command centers for operations, energy, smart factories, and executive live monitoring.',
    zhPillars: [
      ['三栏指挥栅格', '主视觉态势中枢 + 左右 KPI 与实时告警流'],
      ['深空光效色板', '克制青蓝/琥珀告警色，长看不刺眼'],
      ['大屏图表组件', 'KPI 翻牌器、拓扑关系、热力与趋势面板'],
    ],
    enPillars: [
      ['Command Grid', 'Center focal map/stage flanked by KPIs and live alerts'],
      ['Balanced Dark Palette', 'Restrained cyan/amber accents built for 24/7 displays'],
      ['Widget Library', 'Live counters, gauges, status lists & trend charts'],
    ],
  },
};

function setSectionTopBar({ title = '', sub = '', count = '', showDir = false } = {}) {
  const tEl = $('#sectionTopTitle');
  const sEl = $('#sectionTopSub');
  const sepEl = $('#sectionTopSep');
  const cEl = $('#sectionTopCount');
  const dEl = $('#topAgDirBox');
  if (tEl) tEl.textContent = title;
  if (sEl) { sEl.textContent = sub; sEl.hidden = !sub; }
  if (sepEl) sepEl.hidden = !sub;
  if (cEl) { cEl.textContent = count; cEl.hidden = !count; }
  if (dEl) dEl.hidden = !showDir;
}

function renderWideChannelView(channel) {
  const box = $('#wideSec');
  if (!box) return;
  const cfg = WIDE_CHANNELS[channel] || WIDE_CHANNELS.dashboard;
  const en = typeof abLang !== 'undefined' && abLang === 'en';
  const title = en ? cfg.enTitle : cfg.zhTitle;
  const desc = en ? cfg.enDesc : cfg.zhDesc;
  const pillars = en ? cfg.enPillars : cfg.zhPillars;

  const channelStyles = sortStylesByLikes((state?.styles || []).filter((s) => s.platform === channel));
  if (channelStyles.length > 0) {
    const isWatch = channel === 'watch';
    const isFold = channel === 'fold';
    const isWeb = channel === 'web';
    const isDesk = ['dashboard', 'game', 'datascreen'].includes(channel);
    if (isWeb) {
      setSectionTopBar({
        title,
        sub: en ? 'Live Motion Preview · Click any card for full-length interactive UI' : '动态效果实时巡演 · 点进卡片查看完整长网页 UI 与源码',
        count: en ? `${channelStyles.length} Sites` : `${channelStyles.length} 套`,
      });
      box.innerHTML = `
        <div class="web-grid" id="wideGrid">
          ${channelStyles.map((s, i) => {
            const coverName = s.cover ? String(s.cover).replace(/\.html$/i, '') : '01-fullpage';
            const src = `/showcase/${encodeURIComponent(s.id)}/${encodeURIComponent(coverName)}.html?reel=1`;
            const titlePrimary = en ? (s.en || s.name) : s.name;
            const catTxt = en ? (s.category || 'Landing Page') : (s.category || '动效官网');
            const copyLabel = s.tier === 'pro' && !proUnlocked ? (en ? 'Unlock' : '解锁') : (en ? 'Copy' : '复制');
            return `<article class="web-card gcard${s.tier === 'pro' ? ' is-pro' : ''}" data-id="${esc(s.id)}" style="--i:${i}">
              <div class="web-stage">
                <div class="web-vp">
                  <iframe sandbox="allow-scripts" src="${esc(src)}" loading="lazy" tabindex="-1" title="${esc(titlePrimary)}"></iframe>
                </div>
                <span class="web-live-pill">LIVE MOTION</span>
              </div>
              <div class="web-bar">
                <b class="web-title">${esc(titlePrimary)}${s.tier === 'pro' ? '<span class="gcard-pro-pill">PRO</span>' : ''}</b>
                <span class="web-cat">${esc(catTxt)}</span>
                <button class="web-copy-btn" type="button" data-copy-style="${esc(s.id)}">${esc(copyLabel)}</button>
              </div>
            </article>`;
          }).join('')}
        </div>`;
      const syncWebScale = () => {
        box.querySelectorAll('.web-vp').forEach((vp) => {
          const w = vp.clientWidth;
          if (w) vp.style.setProperty('--web-s', String(w / 1280));
        });
      };
      requestAnimationFrame(syncWebScale);
      window.addEventListener('resize', syncWebScale, { passive: true });
      box.querySelector('#wideGrid')?.addEventListener('click', (e) => {
        const copyBtn = e.target.closest('button[data-copy-style]');
        if (copyBtn) { e.stopPropagation(); copyStylePrompt(copyBtn.dataset.copyStyle, '', copyBtn); return; }
        const card = e.target.closest('.web-card');
        if (card) openDetail(card.dataset.id);
      });
      return;
    }
    setSectionTopBar({
      title,
      sub: cfg.vp || '',
      count: en ? `${channelStyles.length} Systems` : `${channelStyles.length} 套`,
    });
    box.innerHTML = `
      <div class="${isDesk || isFold ? 'wide-grid' : 'grid'}" id="wideGrid">
        ${channelStyles.map((s, i) => {
          const coverName = s.cover ? String(s.cover).replace(/\.html$/i, '') : '';
          const src = coverName ? (s.coverUrl || `/showcase/${encodeURIComponent(s.id)}/${encodeURIComponent(coverName)}.html`) : '';
          const titlePrimary = en ? (s.en || s.name) : s.name;
          const sceneTxt = en ? (STYLE_SCENE_EN[s.id] || s.en || s.category) : (s.scene || s.en);
          const scCount = s.showcaseCount || s.screens || 4;
          const pagesLabel = en ? `${scCount}p` : `${scCount} 页`;
          const copyLabel = s.tier === 'pro' && !proUnlocked ? (en ? 'Unlock Pro' : '解锁 Pro') : (en ? 'Copy' : '复制');
          const isFoldWide = isFold && s.viewport === '1180x900';
          const devHtml = isWatch
            ? `<div class="watch-dev"><div class="watch-bezel">${s.previewImg ? `<img class="preview-shot" src="${esc(s.previewImg)}" width="410" height="502" loading="lazy" decoding="async" alt="${esc(titlePrimary)}">` : src ? `<iframe sandbox="allow-scripts" src="${esc(src)}" loading="lazy" tabindex="-1" title="${esc(titlePrimary)}"></iframe>` : ''}</div></div>`
            : isFoldWide
              ? `<div class="fold-wide-dev"><div class="fold-wide-vp">${s.previewImg ? `<img class="preview-shot" src="${esc(s.previewImg)}" width="1180" height="900" loading="lazy" decoding="async" alt="${esc(titlePrimary)}">` : src ? `<iframe sandbox="allow-scripts" src="${esc(src)}" loading="lazy" tabindex="-1" title="${esc(titlePrimary)}"></iframe>` : ''}</div></div>`
              : isFold
                ? `<div class="duo-spread"><div class="duo-back"><div class="duo-cam-bar"><div class="duo-lens"></div><div class="duo-lens"></div><div class="duo-flash-col"><i class="duo-mic"></i><i class="duo-flash"></i></div></div><svg class="duo-mark" viewBox="0 0 100 100" fill="currentColor" aria-hidden="true"><rect x="14" y="28" width="17" height="5" rx="1.8"/><rect x="20" y="31" width="5" height="38"/><rect x="14" y="67" width="17" height="5" rx="1.8"/><rect x="38" y="26" width="48" height="13.5"/><rect x="38" y="44" width="11.5" height="30"/><rect x="53.5" y="44" width="32.5" height="30"/></svg></div><div class="duo-hinge"></div><div class="duo-front"><div class="duo-vp">${s.previewImg ? `<img class="preview-shot" src="${esc(s.previewImg)}" width="466" height="678" loading="lazy" decoding="async" alt="${esc(titlePrimary)}">` : src ? `<iframe sandbox="allow-scripts" src="${esc(src)}" loading="lazy" tabindex="-1" title="${esc(titlePrimary)}"></iframe>` : ''}</div></div></div>`
                : isDesk
                  ? `<div class="desk-dev"><div class="desk-chrome"><i></i><i></i><i></i></div><div class="desk-vp">${s.previewImg ? `<img class="preview-shot" src="${esc(s.previewImg)}" width="1280" height="946" loading="lazy" decoding="async" alt="${esc(titlePrimary)}">` : src ? `<iframe sandbox="allow-scripts" src="${esc(src)}" loading="lazy" tabindex="-1" title="${esc(titlePrimary)}"></iframe>` : ''}</div></div>`
                  : `<div class="mini-dev"><div class="mini-bezel">${s.previewImg ? `<img class="preview-shot" src="${esc(s.previewImg)}" width="390" height="844" loading="lazy" decoding="async" alt="${esc(titlePrimary)}">` : src ? `<iframe sandbox="allow-scripts" src="${esc(src)}" loading="lazy" tabindex="-1" title="${esc(titlePrimary)}"></iframe>` : ''}</div></div>`;
          return `<article class="gcard${s.tier === 'pro' ? ' is-pro' : ''}${isFoldWide ? ' is-fold-wide' : ''}" data-id="${esc(s.id)}" style="--i:${i};--card-tint:${esc((s.swatches && s.swatches[0]) || '#a1a1aa')}">
            <div class="gcard-stage${isWatch ? ' watch-stage' : isFoldWide ? ' fold-wide-stage' : isFold ? ' fold-stage' : isDesk ? ' desk-stage' : ''}">
              <div class="gcard-dock">
                ${s.tier === 'pro' ? `<button class="gcard-proto" type="button" data-proto-style="${esc(s.id)}">▶ ${en ? 'Prototype' : '交互原型'}</button><span class="gcard-dock-sep" aria-hidden="true"></span>` : ''}
                <button class="gcard-copy" type="button" data-copy-style="${esc(s.id)}">${esc(copyLabel)}</button>
              </div>
              ${devHtml}
            </div>
            <div class="gcard-meta">
              <div class="gcard-meta-main">
                <div class="gcard-title"><b>${esc(titlePrimary)}</b>${s.tier === 'pro' ? '<span class="gcard-pro-pill">PRO</span>' : ''}</div>
                <div class="gcard-scene">${esc(sceneTxt)} · ${esc(pagesLabel)}</div>
              </div>
              <div class="gcard-meta-right">${voteButtonsHtml(s.id)}</div>
            </div>
          </article>`;
        }).join('')}
      </div>`;
    if (isDesk || isFold) {
      const syncWideScale = () => {
        box.querySelectorAll('.desk-vp').forEach((vp) => {
          const w = vp.clientWidth;
          if (w) vp.style.setProperty('--desk-s', String(w / 1280));
        });
        box.querySelectorAll('.fold-wide-vp').forEach((vp) => {
          const w = vp.clientWidth;
          if (w) vp.style.setProperty('--fw-s', String(w / 1180));
        });
        box.querySelectorAll('.duo-vp').forEach((vp) => {
          const w = vp.clientWidth;
          if (w) vp.style.setProperty('--duo-s', String(w / 466));
        });
      };
      requestAnimationFrame(syncWideScale);
      window.addEventListener('resize', syncWideScale, { passive: true });
    }
    box.querySelector('#wideGrid')?.addEventListener('click', (e) => {
      const voteBtn = e.target.closest('button[data-vote-style]');
      if (voteBtn) { e.stopPropagation(); castStyleVote(voteBtn.dataset.voteStyle, Number(voteBtn.dataset.voteDir)); return; }
      const protoBtn = e.target.closest('button[data-proto-style]');
      if (protoBtn) { e.stopPropagation(); openPrototype(protoBtn.dataset.protoStyle, protoBtn.closest('.gcard')?.querySelector('.watch-bezel,.mini-bezel') || protoBtn); return; }
      const copyBtn = e.target.closest('button[data-copy-style]');
      if (copyBtn) { e.stopPropagation(); copyStylePrompt(copyBtn.dataset.copyStyle, '', copyBtn); return; }
      const card = e.target.closest('.gcard');
      if (card) openDetail(card.dataset.id);
    });
    return;
  }

  setSectionTopBar({
    title,
    sub: cfg.vp || '',
    count: en ? 'Coming Soon' : '首批制作中',
  });
  box.innerHTML = `
    <div class="wide-empty">
      <div class="wide-empty-top">
        <span class="wide-vp-pill">${esc(cfg.vp)}</span>
        <span class="wide-pro-pill">${en ? 'Included free in future Pro updates' : '上线后 Pro 买断用户免费获赠'}</span>
      </div>
      <h3>${en ? `${title} · First Flagship Pack In Production` : `${title} · 首批标杆设计系统制作中`}</h3>
      <p>${esc(desc)}</p>
      <div class="wide-pillars">
        ${pillars.map(([t, s]) => `<div class="wide-pillar"><b>${esc(t)}</b><span>${esc(s)}</span></div>`).join('')}
      </div>
      <div class="wide-acts">
        <button class="wide-btn is-primary" type="button" data-go-gallery>${en ? 'Browse 44 Mobile Styles →' : '先浏览 44 套移动端风格 →'}</button>
        ${channel === 'web' ? `<button class="wide-btn" type="button" data-go-sites>${en ? 'View Ready Brand Sites →' : '查看可上线整站源码 →'}</button>` : ''}
      </div>
    </div>`;
  box.querySelector('[data-go-gallery]')?.addEventListener('click', () => { view = 'gallery'; render(); });
  box.querySelector('[data-go-sites]')?.addEventListener('click', () => { view = 'sites'; render(); });
}

function renderSiteShelfView() {
  const box = $('#siteSec');
  if (!box) return;
  if (authAccessToken) fetchOwnedSites();
  const en = typeof abLang !== 'undefined' && abLang === 'en';
  if (!siteCatalog) {
    setSectionTopBar({ title: en ? 'Standalone Brand Sites' : '可买断的整站源码' });
    box.innerHTML = `<p class="site-empty">${en ? 'Loading available sites…' : '正在读取可购买的站点…'}</p>`;
    fetch(siteCatalogEndpoint())
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data) => {
        siteCatalog = data.sites || [];
        if (view === 'sites' || view === 'siteDetail') render();
      })
      .catch(() => {
        box.innerHTML = `<p class="site-empty">${en ? 'Failed to load site catalog.' : '站点目录暂时读不到。'}</p>`;
      });
    return;
  }
  if (view === 'siteDetail') {
    const raw = siteCatalog.find((s) => s.id === siteFocus || s.sku === siteFocus);
    setSectionTopBar({
      title: raw ? pickSiteLocale(raw, en).name : (en ? 'Standalone Brand Sites' : '整站源码'),
      sub: en ? 'Standalone Brand Site' : '整站源码详情',
    });
    box.innerHTML = raw
      ? siteDetailMarkup(pickSiteLocale(raw, en), en)
      : `<p class="site-empty">${en ? 'Site not found.' : '没有这套站点。'} <button type="button" data-site-back>${en ? 'Back' : '返回'}</button></p>`;
    return;
  }
  const cards = siteCatalog.map((raw) => {
    const s = pickSiteLocale(raw, en);
    const owned = ownedSiteIds.has(s.id);
    const priceTag = en ? `$${esc(s.priceUsd)}` : `¥${esc(s.priceCny)}`;
    const addonTag = en ? `+$${esc(s.proAddonUsd || '1.50')} incl. ScreenBench Pro` : `+¥${esc(s.proAddonCny ?? 9.8)} 赠 ScreenBench Pro 会员`;
    return `
    <article class="site-card">
      <button type="button" class="site-shot" data-site-open="${esc(s.id)}">
        ${siteFrame(s, en)}
        <span class="site-price">${priceTag}</span>
        <span class="site-pro-pill">${owned ? (en ? 'Owned ✓' : '已购买 ✓') : addonTag}</span>
      </button>
      <div class="site-card-body">
        <div class="site-meta">${esc(s.nameEn || 'WEB')} · ${esc(s.pages)} ${en ? 'Pages' : '页'} · ${esc(s.stack || 'Web')}</div>
        <h3>${esc(s.name)}</h3>
        <p>${esc(s.pitch || s.summary || '')}</p>
        <div class="site-card-acts">
          <button type="button" data-site-open="${esc(s.id)}">${en ? 'Details' : '看详情'}</button>
          ${s.demoUrl ? `<a class="site-demo-link" href="${esc(s.demoUrl)}" target="_blank" rel="noopener"><i class="site-live-dot"></i>${en ? 'Live Demo ↗' : '在线体验 ↗'}</a>` : ''}
          ${owned
            ? `<button type="button" class="is-buy" data-site-download="${esc(s.sku)}">${en ? 'Download ZIP ↓' : '下载源码包 ↓'}</button>`
            : `<button type="button" class="is-buy" data-site-buy="${esc(s.sku)}">${en ? `Buy ${priceTag}` : `${priceTag} 买断`}</button>`}
        </div>
      </div>
    </article>`;
  }).join('');
  setSectionTopBar({
    title: en ? 'Standalone Brand Sites' : '可买断的整站源码',
    sub: en ? 'Complete deployable Next.js codebases · Add $1.50 (¥9.8) for ScreenBench Pro' : '完整可上线工程源码，按套独立授权 · 加 ¥9.8 赠 Pro 终身会员',
    count: `${siteCatalog.length} ${en ? (siteCatalog.length === 1 ? 'Site' : 'Sites') : '套'}`,
  });
  box.innerHTML = `
    <div class="site-grid${siteCatalog.length === 1 ? ' is-single' : ''}">${cards}</div>`;
}
let siteBundlePro = true;
let ownedSiteIds = new Set();
let ownedSitesFetchedFor = '';
async function fetchOwnedSites(force = false) {
  if (!authAccessToken) {
    ownedSiteIds = new Set();
    ownedSitesFetchedFor = '';
    return;
  }
  if (!force && ownedSitesFetchedFor === authAccessToken) return;
  ownedSitesFetchedFor = authAccessToken;
  try {
    const r = await fetch('/api/pro/entitlement?route=sites-download&list=1', {
      headers: { authorization: `Bearer ${authAccessToken}` },
    });
    if (!r.ok) return;
    const d = await r.json().catch(() => null);
    if (d?.ok && Array.isArray(d.ownedIds)) {
      ownedSiteIds = new Set(d.ownedIds);
      if (view === 'sites' || view === 'siteDetail') renderSiteShelfView();
    }
  } catch {}
}
async function downloadSiteArchive(skuOrId, btnEl = null) {
  const en = typeof abLang !== 'undefined' && abLang === 'en';
  if (!authAccessToken) {
    openAuthModal({
      titleZh: '登录后下载已购源码',
      titleEn: 'Sign in to download source code',
      subZh: '请使用下单时的账号登录，系统将为你生成 5 分钟有效期的专属安全下载链接。',
      subEn: 'Sign in with the account used at checkout to generate a 5-minute private download link.',
    });
    return;
  }
  const prevText = btnEl ? btnEl.textContent : '';
  if (btnEl) {
    btnEl.disabled = true;
    btnEl.textContent = en ? 'Preparing link…' : '正在生成下载链接…';
  }
  try {
    const r = await fetch(`/api/pro/entitlement?route=sites-download&sku=${encodeURIComponent(skuOrId)}`, {
      headers: { authorization: `Bearer ${authAccessToken}` },
    });
    const d = await r.json().catch(() => ({}));
    if (r.status === 401) {
      openAuthModal({
        titleZh: '请先登录',
        titleEn: 'Please sign in',
        subZh: '登录下单账号后即可随时下载完整源码包。',
        subEn: 'Sign in with your checkout account to download the source archive.',
      });
      return;
    }
    if (!r.ok) {
      toast(d.error || (en ? 'No paid order found for this site on this account.' : '当前账号暂未查到该站点的已支付订单'));
      return;
    }
    const url = d.downloadUrl || d.archiveUrl;
    if (d.ready && url) {
      if (d.siteId) ownedSiteIds.add(d.siteId);
      const a = document.createElement('a');
      a.href = url;
      a.rel = 'noopener';
      if (d.filename) a.download = d.filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      toast(en ? 'Private 5-min download link ready — download started ✓' : '已生成 5 分钟专属下载链接，正在开始下载 ✓');
      if (view === 'sites' || view === 'siteDetail') renderSiteShelfView();
    } else {
      toast(d.message || (en ? 'Archive is being synced. Please retry shortly.' : '源码包正在同步，请稍后重试。'));
    }
  } catch {
    toast(en ? 'Network error while preparing download.' : '获取下载链接失败，请检查网络后重试');
  } finally {
    if (btnEl) {
      btnEl.disabled = false;
      btnEl.textContent = prevText;
    }
  }
}
function siteDetailMarkup(site, en) {
  const stats = site.stats || [];
  const points = site.points?.length
    ? site.points
    : (site.outcomes || []).map((title) => ({ title, desc: '' }));
  const outline = site.outline?.length
    ? site.outline
    : (site.includes || []).map((name) => ({ name, desc: '' }));
  const customize = site.customize || [];
  const tech = site.tech || [];
  const seoReport = site.seoReport || null;
  const faqs = site.faqs || [];
  const outcomes = site.outcomes?.length ? site.outcomes : points.slice(0, 4).map((p) => p.title);
  const addonCny = site.proAddonCny ?? 9.8;
  const addonUsd = site.proAddonUsd || '1.50';
  const activeCny = siteBundlePro ? (site.bundlePriceCny ?? Number((site.priceCny + addonCny).toFixed(1))) : site.priceCny;
  const activeUsd = siteBundlePro ? (site.bundlePriceUsd ?? (Number(site.priceUsd) + Number(addonUsd)).toFixed(2)) : site.priceUsd;
  const activeSku = siteBundlePro ? (site.bundleSku || `${site.sku}-pro`) : site.sku;
  const priceMain = en ? `$${esc(activeUsd)}` : `¥${esc(activeCny)}`;
  const priceSub = siteBundlePro
    ? (en ? `¥${esc(activeCny)} · Incl. Pro Lifetime` : `$${esc(activeUsd)} · 含赠 Pro 终身会员`)
    : (en ? `¥${esc(activeCny)} · Source only` : `$${esc(activeUsd)} · 仅买断源码`);
  const ready = en
    ? (site.archiveReady
      ? (siteBundlePro
        ? 'Includes full website source archive + ScreenBench Pro lifetime membership auto-unlocked after payment. Replace sample photos & data before launch.'
        : 'Full source archive delivered by order after payment. Replace sample photos & data before launch. Check +$1.50 above to include ScreenBench Pro.')
      : (siteBundlePro
        ? 'Includes this website source buyout + ScreenBench Pro lifetime membership (auto-unlocked on payment). Sample photos & cases are placeholders; archive unlocks by order once uploaded.'
        : 'Standalone source buyout—excludes ScreenBench Pro (or check +$1.50 above to bundle it). Sample photos & cases are placeholders; archive unlocks by order once uploaded.'))
    : (site.archiveReady
      ? (siteBundlePro
        ? '付款后同时自动开通 ScreenBench Pro 终身会员，并按订单下载完整源码包。示例图与工厂数据需替换为你的资料再上线。'
        : '付款后按订单下载完整源码包；不含 Pro（勾选上方 +¥9.8 即可获赠原价 ¥99 的 Pro 会员）。示例图与数据需替换再上线。')
      : (siteBundlePro
        ? '含这套独立站完整源码 + 赠送原价 ¥99 的 ScreenBench Pro 终身会员（付款后自动开通）。站内图片与案例为示例占位，源码包上传后按订单开放下载。'
        : '单买仅含这一套独立站源码，不含 Pro（勾选上方 +¥9.8 即可获赠 Pro 会员）。站内图片与案例为示例占位，源码包上传后按订单开放下载。'));
  return `
    <button type="button" class="site-back" data-site-back>${en ? '← All Sites' : '← 全部站点'}</button>
    <div class="site-detail">
      <div class="site-detail-main">
        <div class="site-hero-wrap">${siteFrame(site, en, true)}</div>
        ${stats.length ? `<div class="site-stats">${stats.map((st) => `<div><b>${esc(st.val)}</b><span>${esc(st.label)}</span></div>`).join('')}</div>` : ''}
        <p class="site-pitch">${esc(site.pitch || site.summary || '')}</p>

        <section class="site-sec">
          <div class="site-sec-k">WHY THIS SITE</div>
          <h3 class="site-h">${en ? 'Core Strengths: Built to Convert B2B Inquiries' : '核心卖点：为什么能帮你拿到询盘'}</h3>
          <div class="site-points">${points.map((row) => `<article>${row.tag ? `<em class="site-pt-tag">${esc(row.tag)}</em>` : ''}<b>${esc(row.title)}</b><span>${esc(row.desc || '')}</span></article>`).join('')}</div>
        </section>

        ${outline.length ? `
        <section class="site-sec">
          <div class="site-sec-k">INCLUDED PAGES &amp; TOOLS</div>
          <h3 class="site-h">${en ? 'What Pages & Tools You Get' : '买到手包含哪些页面和功能'}</h3>
          <div class="site-outline">${outline.map((row, i) => `<div><span class="site-idx">${String(i + 1).padStart(2, '0')}</span><b>${esc(row.name)}</b><p>${esc(row.desc || '')}</p></div>`).join('')}</div>
        </section>` : ''}

        ${customize.length ? `
        <section class="site-sec">
          <div class="site-sec-k">CUSTOMIZATION</div>
          <h3 class="site-h">${en ? 'How to Make It Yours in 3 Steps' : '买回来怎么改成你自己的网站'}</h3>
          <div class="site-steps">${customize.map((c) => `<div><span class="site-step-no">STEP ${esc(c.step || '')}</span><b>${esc(c.title)}</b><p>${esc(c.desc || '')}</p></div>`).join('')}</div>
        </section>` : ''}

        ${seoReport ? `
        <section class="site-sec" id="siteSeoReport">
          <div class="site-sec-k">GEO &amp; SEO TECHNICAL AUDIT</div>
          <h3 class="site-h">${en ? 'GEO & SEO Technical Assessment Report' : '网站 GEO 与 SEO 技术评估报告'}</h3>
          ${seoReport.summary ? `<p class="site-seo-sum">${esc(seoReport.summary)}</p>` : ''}
          ${(seoReport.scores || []).length ? `<div class="site-seo-scores">${seoReport.scores.map((sc) => `<div><span>${esc(sc.label)}</span><b>${esc(sc.score)}</b><small>${esc(sc.note || '')}</small></div>`).join('')}</div>` : ''}
          ${(seoReport.checks || []).length ? `<div class="site-seo-checks">${seoReport.checks.map((c) => {
            const pass = c.status === '已通过' || c.status === 'Passed';
            return `<div class="site-seo-row"><div class="site-seo-head"><b>${esc(c.area)}</b><em class="site-seo-st${pass ? '' : ' is-warn'}">${esc(c.status)}</em></div><p>${esc(c.detail)}</p></div>`;
          }).join('')}</div>` : ''}
          ${(seoReport.links || []).length ? `<div class="site-seo-links">${seoReport.links.map((lk) => `<a href="${esc(lk.href)}" target="_blank" rel="noopener">${esc(lk.label)}</a>`).join('')}</div>` : ''}
        </section>` : ''}

        ${tech.length ? `
        <section class="site-sec">
          <div class="site-sec-k">TECH STACK &amp; DEPLOY</div>
          <h3 class="site-h">${en ? 'Tech Stack, Deployment & Running Cost' : '技术栈、部署与运行成本'}</h3>
          <dl class="site-specs">${tech.map((t) => `<div><dt>${esc(t.k)}</dt><dd>${esc(t.v)}</dd></div>`).join('')}</dl>
        </section>` : ''}

        ${faqs.length ? `
        <section class="site-sec">
          <div class="site-sec-k">FAQ</div>
          <h3 class="site-h">${en ? 'Frequently Asked Questions' : '下单前常见问题'}</h3>
          <div class="site-faqs">${faqs.map((f, i) => `<details${i < 2 ? ' open' : ''}><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</div>
        </section>` : ''}
      </div>

      <aside class="site-offer">
        <div class="site-meta">${esc(site.nameEn || 'SITE')} · ${esc(site.pages)} ${en ? 'Pages' : '页'}</div>
        <h2>${esc(site.name)}</h2>
        <p class="site-for">${esc(site.audience || '')}</p>
        <div class="site-offer-price"><b>${priceMain}</b><span>${priceSub}</span></div>
        ${site.valueNote ? `<div class="site-val-note">${esc(site.valueNote)}</div>` : ''}
        ${ownedSiteIds.has(site.id) ? `
        <div class="site-owned-banner">✓ ${en ? 'Purchased · Re-download anytime (5-min private link)' : '已购买此独立站 · 随时生成专属安全链接重复下载'}</div>
        <ul>${outcomes.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
        <button type="button" class="site-buy" data-site-download="${esc(site.sku)}">${en ? 'Download Full Source (.zip) ↓' : '下载完整源码包 (.zip) ↓'}</button>
        ` : `
        <button type="button" class="site-pro-addon${siteBundlePro ? ' is-on' : ''}" data-site-pro-toggle aria-pressed="${siteBundlePro ? 'true' : 'false'}">
          <span class="site-addon-check">${siteBundlePro ? '✓' : ''}</span>
          <span class="site-addon-body">
            <b>${en ? `+$${esc(addonUsd)} Gift: ScreenBench Pro` : `+¥${esc(addonCny)} 赠送 ScreenBench Pro 会员`}<em>${en ? '$14.90 value' : '原价 ¥99'}</em></b>
            <small>${en ? 'Lifetime · All UI systems · 50 motions · 20 cloud projects' : '终身会员 · 全部 UI 系统 · 50 微动效 · 20 云端项目'}</small>
          </span>
        </button>
        <ul>${outcomes.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
        <button type="button" class="site-buy" data-site-buy="${esc(activeSku)}">${siteBundlePro ? (en ? `Buy Source + Pro · ${priceMain}` : `${priceMain} 买断源码 + 赠 Pro`) : (en ? `Buy Source Only · ${priceMain}` : `${priceMain} 仅买断源码`)}</button>
        `}
        ${site.demoUrl ? `<a class="site-demo-btn" href="${esc(site.demoUrl)}" target="_blank" rel="noopener"><i class="site-live-dot"></i><span>${en ? 'Open Live Demo' : '在线体验完整站点'}</span><em class="site-demo-arr">↗</em></a>` : ''}
        ${!ownedSiteIds.has(site.id) ? `<button type="button" class="site-redl-link" data-site-download="${esc(site.sku)}">${en ? 'Already purchased? Download source (.zip) ↓' : '已购买过？点此下载源码包 ↓'}</button>` : ''}
        <div class="site-trust">
          <span>${en ? 'Full Source Code' : '完整未混淆源码'}</span>
          ${seoReport ? `<span>${en ? 'GEO & SEO Audited' : '附 GEO & SEO 实测报告'}</span>` : ''}
          <span>${siteBundlePro ? (en ? 'Incl. Pro Lifetime' : '含赠 Pro 终身会员') : (en ? '+$1.50 Adds Pro' : '+¥9.8 可赠 Pro')}</span>
          <span>${en ? 'Free to Customize' : '可自由二开部署'}</span>
        </div>
        <p class="site-fine">${ready}</p>
      </aside>
    </div>`;
}
function openSiteView(id) {
  siteFocus = id;
  view = 'siteDetail';
  const next = `#site=${encodeURIComponent(id)}`;
  if (location.hash !== next) history.pushState(null, '', `${location.pathname}${location.search}${next}`);
  render();
  $('#stage')?.scrollTo({ top: 0, left: 0 });
}
$('#siteSec')?.addEventListener('click', (e) => {
  const dl = e.target.closest('[data-site-download]');
  if (dl) {
    downloadSiteArchive(dl.dataset.siteDownload, dl);
    return;
  }
  if (e.target.closest('[data-site-pro-toggle]')) {
    siteBundlePro = !siteBundlePro;
    renderSiteShelfView();
    return;
  }
  const buy = e.target.closest('[data-site-buy]');
  if (buy) {
    openSiteOffer(buy.dataset.siteBuy);
    return;
  }
  const open = e.target.closest('[data-site-open]');
  if (open) {
    openSiteView(open.dataset.siteOpen);
    return;
  }
  if (e.target.closest('[data-site-back]')) {
    view = 'sites';
    siteFocus = '';
    if (location.hash !== '#sites') history.pushState(null, '', `${location.pathname}${location.search}#sites`);
    render();
    $('#stage')?.scrollTo({ top: 0, left: 0 });
  }
});

/* ---------- gallery ---------- */
function renderCats() {
  const en = typeof abLang !== 'undefined' && abLang === 'en';
  const mobStyles = sortStylesByLikes((state.styles || []).filter((s) => !s.platform || s.platform === 'mobile'));
  const list = ['全部', ...new Set(mobStyles.map((s) => s.category).filter(Boolean))];
  const box = $('#cats');
  const sig = list.join(',') + ':' + mobStyles.length + ':' + (en ? 'en' : 'zh');
  if (box.dataset.sig !== sig) {
    box.dataset.sig = sig;
    box.innerHTML =
      `<span class="glider"></span>` +
      list
        .map((c) => {
          const n = c === '全部' ? mobStyles.length : mobStyles.filter((s) => s.category === c).length;
          const lbl = en ? (CAT_EN[c] || c) : c;
          return `<button class="cat" data-c="${esc(c)}">${esc(lbl)} <span style="opacity:.55;font-size:11px;margin-left:2px">${n}</span></button>`;
        })
        .join('');
  }
  box.querySelectorAll('.cat').forEach((b) => b.classList.toggle('is-on', b.dataset.c === cat));
  requestAnimationFrame(() => moveGlider(box));
}
$('#cats').addEventListener('click', (e) => {
  const b = e.target.closest('.cat');
  if (!b) return;
  cat = b.dataset.c;
  renderCats();
  renderGallery();
});

const lazyFrameObserver =
  typeof IntersectionObserver !== 'undefined'
    ? new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const ifr = entry.target;
            if (ifr.dataset.src && !ifr.getAttribute('src')) {
              ifr.src = ifr.dataset.src;
              delete ifr.dataset.src;
            }
            lazyFrameObserver.unobserve(ifr);
          }
        },
        { rootMargin: '360px 0px' },
      )
    : null;

function renderGallery() {
  const grid = $('#grid');
  const en = typeof abLang !== 'undefined' && abLang === 'en';
  const mobStyles = sortStylesByLikes((state.styles || []).filter((s) => !s.platform || s.platform === 'mobile'));
  const allSig = mobStyles.map((s) => `${s.id}:${s.tier}:${s.previewImg || ''}`).join(',') + `:${en ? 'en' : 'zh'}:${proUnlocked ? 1 : 0}`;
  if (grid.dataset.allSig !== allSig) {
    grid.dataset.allSig = allSig;
    const fallbackCover = state.screens[0]?.name;
    grid.innerHTML = mobStyles
      .map((s, idx) => {
        const src = s.hasShowcase
          ? `/showcase/${encodeURIComponent(s.id)}/${encodeURIComponent(s.cover)}`
          : fallbackCover
            ? `/screen/${encodeURIComponent(fallbackCover)}?style=${encodeURIComponent(s.id)}`
            : '';
        const pages = s.hasShowcase ? s.showcaseCount : state.screens.length;
        const eager = idx < 8;
        const iframeAttr = eager ? `src="${src}"` : `data-src="${src}"`;
        const pagesLabel = en ? `${pages}p` : `${pages} 页`;
        const copyLabel = s.tier === 'pro' && !proUnlocked
          ? '🔒 Pro'
          : (en ? 'Copy' : '复制');
        const copyTitle = en ? 'Copy design tokens & code' : '复制设计规范与参考源码';
        const titlePrimary = en ? (s.en || s.name) : s.name;
        const titleSub = en ? '' : (s.en || '');
        const sceneTxt = en ? (STYLE_SCENE_EN[s.id] || s.en || '') : (s.scene || s.summary);
        const tintColor = safeCssColor((s.swatch && s.swatch[1]) || (s.swatch && s.swatch[0]) || '#a1a1aa');
        return `<article class="gcard" data-id="${esc(s.id)}" data-cat="${esc(s.category || '风格')}" style="--i:${idx};--card-tint:${tintColor}">
          <div class="gcard-stage">
            <div class="gcard-dock">
              ${s.tier === 'pro' ? `<button class="gcard-proto" type="button" data-proto-style="${esc(s.id)}" title="${en ? 'Play interactive prototype' : '试玩商业版可交互原型'}">▶ ${en ? 'Prototype' : '交互原型'}</button><span class="gcard-dock-sep" aria-hidden="true"></span>` : ''}
              <button class="gcard-copy" type="button" data-copy-style="${esc(s.id)}" title="${esc(copyTitle)}">${esc(copyLabel)}</button>
            </div>
            <div class="mini-dev"><div class="mini-bezel">${s.previewImg ? `<img class="preview-shot" src="${esc(s.previewImg)}" width="390" height="844" loading="lazy" decoding="async" alt="${esc(titlePrimary)}">` : src ? `<iframe sandbox="allow-scripts" ${iframeAttr} loading="lazy" tabindex="-1" title="${esc(titlePrimary)}"></iframe>` : ''}</div></div>
          </div>
          <div class="gcard-meta">
            <div class="gcard-meta-main">
              <div class="gcard-title"><b>${esc(titlePrimary)}</b>${s.tier === 'pro' ? '<span class="gcard-pro-pill">PRO</span>' : ''}</div>
              <div class="gcard-scene">${esc(sceneTxt)} · ${esc(pagesLabel)}</div>
            </div>
            <div class="gcard-meta-right">${voteButtonsHtml(s.id)}</div>
          </div>
        </article>`;
      })
      .join('');
    if (lazyFrameObserver) {
      grid.querySelectorAll('iframe[data-src]').forEach((ifr) => lazyFrameObserver.observe(ifr));
    } else {
      grid.querySelectorAll('iframe[data-src]').forEach((ifr) => { ifr.src = ifr.dataset.src; });
    }
  }

  let visible = 0;
  grid.querySelectorAll('.gcard').forEach((card) => {
    const show = cat === '全部' || card.dataset.cat === cat;
    card.hidden = !show;
    if (show) {
      visible++;
      const ifr = card.querySelector('iframe[data-src]');
      if (ifr && visible <= 8) {
        ifr.src = ifr.dataset.src;
        delete ifr.dataset.src;
        if (lazyFrameObserver) lazyFrameObserver.unobserve(ifr);
      }
    }
  });
  $('#galleryCount').textContent = en ? `${visible} Systems` : `${visible} 套`;
}
let tiltRaf = 0, tiltEvt = null;
$('#grid').addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return;
  tiltEvt = e;
  if (tiltRaf) return;
  tiltRaf = requestAnimationFrame(() => {
    tiltRaf = 0;
    const ev = tiltEvt;
    const st = ev?.target?.closest?.('.gcard-stage');
    if (!st) return;
    const r = st.getBoundingClientRect();
    const px = (ev.clientX - r.left) / r.width;
    const py = (ev.clientY - r.top) / r.height;
    st.style.setProperty('--rx', `${((0.5 - py) * 5).toFixed(2)}deg`);
    st.style.setProperty('--ry', `${((px - 0.5) * 5).toFixed(2)}deg`);
    st.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`);
    st.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
  });
}, { passive: true });
$('#grid').addEventListener('pointerout', (e) => {
  const st = e.target.closest('.gcard-stage');
  if (!st || st.contains(e.relatedTarget)) return;
  st.style.setProperty('--rx', '0deg');
  st.style.setProperty('--ry', '0deg');
});
function fallbackExecCopy(text) {
  try {
    const ta = document.createElement('textarea');
    ta.value = String(text ?? '');
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, ta.value.length);
    const ok = document.execCommand('copy');
    ta.remove();
    return Boolean(ok);
  } catch {
    return false;
  }
}

async function copyTextReliable(text) {
  const s = String(text ?? '');
  if (!s) return false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(s);
      return true;
    }
  } catch {}
  return fallbackExecCopy(s);
}

// Safari / iOS / WeChat-safe async clipboard write: registers ClipboardItem(Promise)
// synchronously inside the click gesture before fetch() completes.
async function copyAsyncText(fetchTextFn) {
  let resolvedText = '';
  let fetchError = null;
  const textPromise = Promise.resolve()
    .then(fetchTextFn)
    .then((t) => {
      resolvedText = String(t ?? '');
      if (!resolvedText) throw new Error('EMPTY_COPY');
      return resolvedText;
    })
    .catch((err) => {
      fetchError = err;
      throw err;
    });

  let copied = false;
  if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
    try {
      const item = new ClipboardItem({
        'text/plain': textPromise.then((t) => new Blob([t], { type: 'text/plain' })),
      });
      await navigator.clipboard.write([item]);
      copied = true;
    } catch {
      // Fallback below once textPromise resolves
    }
  }
  try {
    if (!resolvedText && !fetchError) resolvedText = await textPromise;
  } catch {}
  if (fetchError || !resolvedText) return { ok: false, text: '', fetchError };
  if (!copied) copied = await copyTextReliable(resolvedText);
  return { ok: copied, text: resolvedText, fetchError: null };
}

function trackStyleCopy(styleId, screenName = '') {
  if (!IS_PUBLIC_DEMO || !styleId) return;
  try {
    fetch('/api/pro/entitlement?route=copy', {
      method: 'POST',
      keepalive: true,
      headers: {
        'content-type': 'application/json',
        ...(authAccessToken ? { authorization: `Bearer ${authAccessToken}` } : {}),
      },
      body: JSON.stringify({ styleId, screen: screenName || '' }),
    }).catch(() => {});
  } catch {}
}

function flashCopyBtn(btn, en) {
  if (!btn) return;
  if (!btn.dataset.origLabel) btn.dataset.origLabel = btn.textContent;
  clearTimeout(btn._copyFlashTimer);
  btn.classList.remove('is-copying');
  btn.classList.add('is-copied');
  btn.textContent = en ? '✓ Copied' : '✓ 已复制';
  btn._copyFlashTimer = setTimeout(() => {
    btn.classList.remove('is-copied');
    if (btn.dataset.origLabel) btn.textContent = btn.dataset.origLabel;
  }, 2200);
}

async function copyStylePrompt(styleId, screenName = '', triggerBtn = null) {
  const st = state?.styles?.find((x) => x.id === styleId);
  const en = typeof abLang !== 'undefined' && abLang === 'en';
  if (st?.tier === 'pro' && !proUnlocked) {
    openProModal(st.name);
    return;
  }
  if (
    !requireSignInForCopy({
      label: en ? (st?.en || st?.name || styleId) : (st?.name || styleId),
      pending: { kind: 'style', styleId, screenName },
    })
  ) {
    return;
  }
  if (window.__APPBENCH_STATIC__ && st?.tier === 'pro' && !authAccessToken) {
    toast(en ? 'Please sign in with your Pro account first' : '请先登录你的 Pro 账号');
    openAuthModal();
    return;
  }

  let fetchedMeta = null;
  let proForbidden = false;
  let errMsg = '';
  if (triggerBtn) {
    if (!triggerBtn.dataset.origLabel) triggerBtn.dataset.origLabel = triggerBtn.textContent;
    triggerBtn.classList.add('is-copying');
    triggerBtn.textContent = en ? 'Copying…' : '复制中…';
  }

  const out = await copyAsyncText(async () => {
    let data = null;
    if (window.__APPBENCH_STATIC__ && st?.tier === 'pro') {
      const q = new URLSearchParams({ kind: 'style', id: styleId });
      if (screenName) q.set('screen', screenName);
      const res = await fetch(`/api/pro/asset?${q.toString()}`, {
        headers: { authorization: `Bearer ${authAccessToken}` },
      });
      data = await res.json().catch(() => null);
      if (!res.ok || !data?.prompt) {
        if (res.status === 403) proForbidden = true;
        else errMsg = data?.error || (en ? 'Failed to load Pro style prompt' : '加载 Pro 源码失败，请重新登录重试');
        return '';
      }
    } else {
      const url = window.__APPBENCH_STATIC__
        ? `./prompts/${encodeURIComponent(styleId)}${screenName ? `__${encodeURIComponent(screenName)}` : ''}.json`
        : `/api/style-prompt/${encodeURIComponent(styleId)}${screenName ? `?screen=${encodeURIComponent(screenName)}` : ''}`;
      const res = await fetch(url);
      data = await res.json().catch(() => null);
    }
    fetchedMeta = data;
    return data?.prompt || '';
  });

  if (triggerBtn && !out.ok) {
    triggerBtn.classList.remove('is-copying');
    if (triggerBtn.dataset.origLabel) triggerBtn.textContent = triggerBtn.dataset.origLabel;
  }

  if (proForbidden) {
    openProModal(st.name);
    return;
  }
  if (!fetchedMeta?.prompt) {
    toast(errMsg || (en ? 'Copy failed, please retry' : '加载源码失败，请刷新重试'));
    return;
  }
  if (!out.ok) {
    toast(en ? 'Browser blocked clipboard access — please try Chrome/Safari' : '当前浏览器限制自动写入剪贴板，请使用 Chrome / Safari 打开');
    return;
  }

  flashCopyBtn(triggerBtn, en);
  trackStyleCopy(styleId, screenName);
  toast(
    screenName
      ? (en ? `Copied "${fetchedMeta.style} · ${fetchedMeta.screen}" prompt for AI ✓` : `✓ 已复制「${fetchedMeta.style} · ${fetchedMeta.screen}」完整复刻代码，直接粘贴给 AI`)
      : (en ? `Copied "${fetchedMeta.style}" full design system & code for AI ✓` : `✓ 已复制「${fetchedMeta.style}」风格规范与首页复刻代码，直接粘贴给 AI`),
  );
}

let styleVoteCounts = {};
let myStyleVotes = {};
function sortStylesByLikes(list, recentCount = 8) {
  if (!Array.isArray(list) || list.length <= 1) return [...(list || [])];
  const byOrderDesc = [...list].sort((a, b) => (Number(b.order) || 0) - (Number(a.order) || 0));
  const pinned = recentCount > 0 ? byOrderDesc.slice(0, recentCount) : [];
  const pinnedIds = new Set(pinned.map((s) => s.id));
  const rest = list
    .filter((s) => !pinnedIds.has(s.id))
    .sort((a, b) => {
      const ca = styleVoteCounts[a.id] || { up: 0, down: 0 };
      const cb = styleVoteCounts[b.id] || { up: 0, down: 0 };
      const upDiff = (cb.up || 0) - (ca.up || 0);
      if (upDiff !== 0) return upDiff;
      const netDiff = ((cb.up || 0) - (cb.down || 0)) - ((ca.up || 0) - (ca.down || 0));
      if (netDiff !== 0) return netDiff;
      return (Number(b.order) || 0) - (Number(a.order) || 0);
    });
  return [...pinned, ...rest];
}
const VOTE_UP_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10v12M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/></svg>';
const VOTE_DOWN_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 14V2M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z"/></svg>';

function voteButtonsInnerHtml(styleId) {
  const c = styleVoteCounts[styleId] || { up: 0, down: 0 };
  const mine = myStyleVotes[styleId] || 0;
  const en = typeof abLang !== 'undefined' && abLang === 'en';
  return `<button type="button" class="vote-btn is-up${mine === 1 ? ' is-on' : ''}" data-vote-style="${esc(styleId)}" data-vote-dir="1" aria-pressed="${mine === 1}" title="${en ? 'Upvote' : '点赞'}">${VOTE_UP_SVG}<span>${c.up || 0}</span></button>` +
    `<button type="button" class="vote-btn is-down${mine === -1 ? ' is-on' : ''}" data-vote-style="${esc(styleId)}" data-vote-dir="-1" aria-pressed="${mine === -1}" title="${en ? 'Downvote' : '点踩（点踩多将定期淘汰）'}">${VOTE_DOWN_SVG}<span>${c.down || 0}</span></button>`;
}
function voteButtonsHtml(styleId) {
  return `<div class="vote-group" data-vote-for="${esc(styleId)}">${voteButtonsInnerHtml(styleId)}</div>`;
}
function syncVoteUI(styleId = null) {
  const sel = styleId ? `.vote-group[data-vote-for="${CSS.escape(styleId)}"]` : '.vote-group[data-vote-for]';
  document.querySelectorAll(sel).forEach((el) => {
    const sid = el.dataset.voteFor;
    if (sid) el.innerHTML = voteButtonsInnerHtml(sid);
  });
}
async function fetchStyleVotes() {
  if (!IS_PUBLIC_DEMO) return;
  try {
    const headers = authAccessToken ? { authorization: `Bearer ${authAccessToken}` } : {};
    const res = await fetch('/api/pro/entitlement?route=votes', { headers });
    if (!res.ok) return;
    const data = await res.json();
    if (data?.ok) {
      styleVoteCounts = data.counts || {};
      myStyleVotes = data.mine || {};
      syncVoteUI();
      if (view === 'gallery') renderGallery();
      else if (['watch', 'fold', 'dashboard', 'web', 'game', 'datascreen'].includes(view)) renderWideChannelView(view);
    }
  } catch {}
}
async function castStyleVote(styleId, dir) {
  const en = typeof abLang !== 'undefined' && abLang === 'en';
  if (!IS_PUBLIC_DEMO) {
    toast(en ? 'Voting is live on screenbench.dev' : '点赞/点踩将在官网在线版生效');
    return;
  }
  if (!currentUser || !authAccessToken) {
    toast(en ? 'Please sign in to vote on styles' : '请先登录后再点赞或点踩');
    openAuthModal({
      titleZh: '登录后参与风格投票',
      titleEn: 'Sign in to vote on styles',
      subZh: '登录账号即可点赞或点踩，点踩多的风格将定期淘汰。',
      subEn: 'Sign in to upvote or downvote styles and help us curate the library.',
    });
    return;
  }
  const prevMine = myStyleVotes[styleId] || 0;
  const prevCounts = { ...(styleVoteCounts[styleId] || { up: 0, down: 0 }) };
  const nextVote = prevMine === dir ? 0 : dir;
  const nextCounts = { ...prevCounts };
  if (prevMine === 1) nextCounts.up = Math.max(0, nextCounts.up - 1);
  if (prevMine === -1) nextCounts.down = Math.max(0, nextCounts.down - 1);
  if (nextVote === 1) nextCounts.up += 1;
  if (nextVote === -1) nextCounts.down += 1;

  styleVoteCounts[styleId] = nextCounts;
  if (nextVote === 0) delete myStyleVotes[styleId];
  else myStyleVotes[styleId] = nextVote;
  syncVoteUI(styleId);

  try {
    const res = await fetch('/api/pro/entitlement?route=votes', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${authAccessToken}` },
      body: JSON.stringify({ styleId, vote: nextVote }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.ok) {
      styleVoteCounts[styleId] = prevCounts;
      if (prevMine === 0) delete myStyleVotes[styleId];
      else myStyleVotes[styleId] = prevMine;
      syncVoteUI(styleId);
      if (res.status === 401) openAuthModal();
      toast(data?.error || (en ? 'Vote failed' : '投票失败，请重试'));
      return;
    }
    styleVoteCounts[styleId] = { up: data.up ?? nextCounts.up, down: data.down ?? nextCounts.down };
    syncVoteUI(styleId);
  } catch {
    styleVoteCounts[styleId] = prevCounts;
    if (prevMine === 0) delete myStyleVotes[styleId];
    else myStyleVotes[styleId] = prevMine;
    syncVoteUI(styleId);
    toast(en ? 'Network error' : '网络异常，请稍后重试');
  }
}

$('#detailVotes')?.addEventListener('click', (e) => {
  const vb = e.target.closest('button[data-vote-style]');
  if (!vb) return;
  e.stopPropagation();
  castStyleVote(vb.dataset.voteStyle, Number(vb.dataset.voteDir));
});

$('#grid').addEventListener('click', (e) => {
  const voteBtn = e.target.closest('button[data-vote-style]');
  if (voteBtn) {
    e.stopPropagation();
    castStyleVote(voteBtn.dataset.voteStyle, Number(voteBtn.dataset.voteDir));
    return;
  }
  const protoBtn = e.target.closest('button[data-proto-style]');
  if (protoBtn) {
    e.stopPropagation();
    openPrototype(protoBtn.dataset.protoStyle, protoBtn.closest('.gcard')?.querySelector('.mini-bezel') || protoBtn);
    return;
  }
  const copyBtn = e.target.closest('button[data-copy-style]');
  if (copyBtn) {
    e.stopPropagation();
    copyStylePrompt(copyBtn.dataset.copyStyle, '', copyBtn);
    return;
  }
  const card = e.target.closest('.gcard');
  if (card) openDetail(card.dataset.id);
});

/* ---------- navigation ---------- */
$('#mode').addEventListener('click', (e) => {
  const treeHead = e.target.closest('.sb-tree-head');
  if (treeHead) {
    const tree = treeHead.closest('.sb-tree');
    if (tree) {
      const open = tree.classList.toggle('is-open');
      treeHead.setAttribute('aria-expanded', String(open));
    }
    return;
  }
  const b = e.target.closest('button[data-m]');
  if (!b) return;
  if (view === 'gallery') galleryScroll = $('#stage').scrollTop;
  view = b.dataset.m;
  const nextHash = view === 'gallery' ? '' : `#${view}`;
  if (location.hash !== nextHash) history.replaceState(null, '', `${location.pathname}${location.search}${nextHash}`);
  if (view !== 'project' && commenting) setCommenting(false);
  render();
  if (view === 'gallery') requestAnimationFrame(() => $('#stage').scrollTo({ top: galleryScroll, left: 0 }));
  else $('#stage').scrollTo({ top: 0, left: 0 });
});
$('#sitesNavBtn')?.addEventListener('click', () => {
  if (view === 'gallery') galleryScroll = $('#stage').scrollTop;
  view = 'sites';
  if (commenting) setCommenting(false);
  render();
  $('#stage').scrollTo({ top: 0, left: 0 });
});
$('#backBtn').addEventListener('click', backToGallery);
$('#projStyleBtn').addEventListener('click', backToGallery);
$('#copyStyleBtn').addEventListener('click', (e) => {
  if (view === 'appmotionDetail' && appMotionDetailPack) {
    copyAppMotionPrompt(appMotionDetailPack);
    return;
  }
  if (!detailData) return;
  copyStylePrompt(detailData.style.id, '', e.currentTarget);
});
function openMcpGuideModal({ titleZh, titleEn, promptZh, promptEn } = {}) {
  const m = $('#mcpModal');
  if (!m) return;
  const en = typeof abLang !== 'undefined' && abLang === 'en';
  if ($('#mcpModalTitle')) {
    $('#mcpModalTitle').textContent = en
      ? (titleEn || 'Apply to Your Local Project via MCP')
      : (titleZh || '将风格应用到你的本地项目');
  }
  if ($('#mcpModalPrompt')) {
    $('#mcpModalPrompt').textContent = en
      ? (promptEn || 'Call set_style to switch the AppBench style, then call get_design_context and build my screens.')
      : (promptZh || '请调用 set_style 切换当前风格，再调用 get_design_context 读取设计规范并为我的项目生成页面。');
  }
  m.hidden = false;
}
function closeMcpGuideModal() {
  const m = $('#mcpModal');
  if (m) m.hidden = true;
}
$('#mcpClose')?.addEventListener('click', closeMcpGuideModal);
$('#mcpModal')?.addEventListener('click', (e) => { if (e.target === e.currentTarget) closeMcpGuideModal(); });
$('#mcpCopyCfgBtn')?.addEventListener('click', async () => {
  await navigator.clipboard.writeText($('#mcpModalCfg')?.textContent || '');
  toast(abLang === 'en' ? 'Copied MCP JSON config' : '已复制本地 MCP 配置');
});
$('#mcpCopyPromptBtn')?.addEventListener('click', async () => {
  await navigator.clipboard.writeText($('#mcpModalPrompt')?.textContent || '');
  toast(abLang === 'en' ? 'Copied Agent instruction' : '已复制给 Agent 的生成指令');
});
$('#mcpOpenHubBtn')?.addEventListener('click', () => {
  closeMcpGuideModal();
  view = 'agent';
  render();
  $('#stage').scrollTo({ top: 0, left: 0 });
});

/* ---------- Agent Setup Hub (#agentSec) ---------- */
function getAgentSnippets(dirVal, en) {
  const safeDir = (dirVal || './design').trim() || './design';
  const stdJson = JSON.stringify(
    {
      mcpServers: {
        screenbench: {
          command: 'screenbench',
          args: ['mcp', '--dir', safeDir],
        },
      },
    },
    null,
    2,
  );
  const codexToml = `[mcp_servers.screenbench]\ncommand = "screenbench"\nargs = ["mcp", "--dir", ${JSON.stringify(safeDir)}]`;

  if (activeAgent === 'codex') {
    return [
      {
        title: en ? 'Option A · 1-Line Auto Setup (Recommended)' : '方式 A · 一行命令自动接入（也可直接发给 Codex 执行）',
        path: 'Terminal / Agent',
        code: `npm i -g screenbench && screenbench setup codex --dir ${safeDir}`,
        note: en
          ? 'Installs ScreenBench globally and automatically registers MCP into <code>~/.codex/config.toml</code>.'
          : '自动安装并写入 <code>~/.codex/config.toml</code>，重启 Codex 对话即可生效。',
      },
      {
        title: en ? 'Option B · Manual Config Reference' : '方式 B · 手动配置文件参考',
        path: '~/.codex/config.toml',
        code: codexToml,
        note: en
          ? 'Manual fallback if you prefer editing <code>~/.codex/config.toml</code> directly.'
          : '若需手动查看或编辑 <code>~/.codex/config.toml</code> 可参考此格式。',
      },
    ];
  }
  if (activeAgent === 'claude') {
    return [
      {
        title: en ? 'Option A · 1-Line Auto Setup (Recommended)' : '方式 A · 一行命令自动接入（也可直接发给 Claude 执行）',
        path: 'Terminal / Agent',
        code: `npm i -g screenbench && screenbench setup claude --dir ${safeDir}`,
        note: en
          ? 'Installs ScreenBench globally and registers MCP via <code>claude mcp add</code>.'
          : '自动安装并挂载 Claude Code MCP 服务，启动对话自动拉起本地多屏工作台。',
      },
      {
        title: en ? 'Option B · Project .mcp.json Reference' : '方式 B · 团队项目 .mcp.json 参考',
        path: '.mcp.json',
        code: stdJson,
        note: en
          ? 'Commit <code>.mcp.json</code> to share ScreenBench across your team.'
          : '写入项目根目录 <code>.mcp.json</code> 可直接随 Git 共享给团队成员。',
      },
    ];
  }
  if (activeAgent === 'cursor') {
    return [
      {
        title: en ? 'Option A · 1-Line Auto Setup (Recommended)' : '方式 A · 一行命令自动接入（可直接发给 Cursor 智能体执行）',
        path: 'Terminal / Cursor Agent',
        code: `npm i -g screenbench && screenbench setup cursor --dir ${safeDir}`,
        note: en
          ? 'Automatically merges ScreenBench into <code>.cursor/mcp.json</code> without overwriting your other MCP servers.'
          : '自动合并写入 <code>.cursor/mcp.json</code>（保留原有其他 MCP 不覆盖），在 Cursor Settings → MCP 看到绿灯即成功。',
      },
      {
        title: en ? 'Option B · Manual JSON Reference' : '方式 B · 手动 .cursor/mcp.json 参考',
        path: '.cursor/mcp.json',
        code: stdJson,
        note: en
          ? 'Manual fallback for <code>.cursor/mcp.json</code> or <code>~/.cursor/mcp.json</code>.'
          : '如需手动编辑 <code>.cursor/mcp.json</code> 可复制此配置。',
      },
    ];
  }
  if (activeAgent === 'windsurf') {
    return [
      {
        title: en ? 'Option A · 1-Line Auto Setup (Recommended)' : '方式 A · 一行命令自动接入（可直接发给智能体执行）',
        path: 'Terminal / Agent',
        code: `npm i -g screenbench && screenbench setup windsurf --dir ${safeDir}`,
        note: en
          ? 'Automatically merges ScreenBench into <code>~/.codeium/windsurf/mcp_config.json</code>.'
          : '自动合并写入 Windsurf 的 <code>mcp_config.json</code>（保留原有其他 MCP 不覆盖）。',
      },
      {
        title: en ? 'Option B · Manual JSON Reference' : '方式 B · 手动 JSON 参考',
        path: 'mcp_config.json',
        code: stdJson,
        note: en
          ? 'Manual fallback for Windsurf or Trae MCP Settings → Add via JSON.'
          : '在 Trae 或其他支持标准 MCP 的编辑器中也可手动添加此 JSON。',
      },
    ];
  }
  return [
    {
      title: en ? 'Option A · 1-Line Auto Setup (Recommended)' : '方式 A · 一行命令自动接入（可直接发给反重力智能体执行）',
      path: 'Terminal / Antigravity',
      code: `npm i -g screenbench && screenbench setup antigravity --dir ${safeDir}`,
      note: en
        ? 'Automatically merges ScreenBench into <code>~/.gemini/config/mcp_config.json</code> without overwriting other tools.'
        : '自动合并写入 <code>~/.gemini/config/mcp_config.json</code>（保留原有其他 MCP 不覆盖），刷新会话即可生效。',
    },
    {
      title: en ? 'Option B · Manual JSON Reference' : '方式 B · 手动 mcp_config.json 参考',
      path: '~/.gemini/config/mcp_config.json',
      code: stdJson,
      note: en
        ? 'Manual fallback for Antigravity Customizations → MCP Servers.'
        : '如需手动编辑 Antigravity 配置文件可参考此 JSON。',
    },
  ];
}

function maskLicenseKey(k) {
  if (!k || k.length < 6) return '••••••••';
  return `••••••••••${k.slice(-2)}`;
}

function renderAgentHub() {
  if (!$('#agentSec') || !state) return;
  const en = typeof abLang !== 'undefined' && abLang === 'en';
  const dirEl = $('#agDirInput');
  if (dirEl && !agDirEdited && !IS_PUBLIC_DEMO && state.dir) {
    dirEl.value = state.dir;
  }
  const dirVal = (dirEl?.value || './design').trim() || './design';

  if ($('#agCmdServe')) $('#agCmdServe').textContent = `npm i -g screenbench && screenbench serve --dir ${dirVal}`;
  const isPro = !!(currentProfile?.tier === 'pro' || state?.localPro?.installed || (IS_PUBLIC_DEMO && proUnlocked));
  const lk = proEntitlement?.licenseKey || state?.localPro?.maskedKey || state?.localPro?.licenseKey || '';
  const hasRealKey = isPro && !!lk;
  const actPre = $('#agCmdActivate');
  const actBtn = $('#agActCopyBtn');
  const devQuota = $('#agDevQuota');
  if (actPre) {
    actPre.classList.toggle('is-locked', !hasRealKey);
    actPre.style.userSelect = 'none';
    actPre.textContent = hasRealKey
      ? `screenbench activate ${maskLicenseKey(lk)}`
      : en
        ? 'screenbench activate  [🔒 Unlock Pro to get your personal license key]'
        : 'screenbench activate  [🔒 解锁 Pro 后自动生成本人专属授权码]';
  }
  if (actBtn) {
    actBtn.textContent = hasRealKey
      ? (!IS_PUBLIC_DEMO
          ? (en ? '✓ Pro Active · Copy Key' : '✓ 本机已激活 · 复制命令')
          : (en ? 'Copy My Unlock Command' : '一键复制专属激活命令'))
      : (en ? '🔒 Unlock Pro to Get Key' : '🔒 解锁 Pro 获取激活命令');
  }
  if (devQuota) {
    if (hasRealKey) {
      const used = proEntitlement?.devicesUsed ?? 0;
      const max = proEntitlement?.maxDevices ?? 2;
      devQuota.textContent = en ? `Bound Devices: ${used}/${max} (Personal)` : `已绑定设备：${used}/${max} 台（限本人使用）`;
    } else {
      devQuota.textContent = en ? 'Max 2 Devices' : '限 2 台设备';
    }
  }

  // Style selector for Golden Prompt #2
  const sel = $('#agStyleSelect');
  if (sel && state.styles?.length) {
    const prevVal = sel.value || detailData?.style?.id || state.style || state.styles[0].id;
    sel.innerHTML = state.styles
      .map(
        (s) =>
          `<option value="${esc(s.id)}">${esc(s.id)} · ${esc(en ? s.en || s.name : s.name)}${s.tier === 'pro' ? ' (PRO)' : ''}</option>`,
      )
      .join('');
    if (state.styles.some((s) => s.id === prevVal)) sel.value = prevVal;
  }
  const pickedId = sel?.value || state.style || 'calm';
  const pickedStyle = state.styles?.find((s) => s.id === pickedId) || state.styles?.[0];
  const pickedLabel = pickedStyle ? (en ? pickedStyle.en || pickedStyle.name : `${pickedStyle.name} (${pickedStyle.id})`) : pickedId;
  const stylePromptBtn = $('#agentSec button[data-ag-prompt="style"]');
  if (stylePromptBtn) {
    const lockedProStyle = pickedStyle?.tier === 'pro' && !isPro;
    stylePromptBtn.textContent = lockedProStyle
      ? (en ? '🔒 Pro Style' : '🔒 解锁 Pro 复刻')
      : (en ? 'Copy Prompt' : '复制指令');
  }

  // Render active agent cards
  document.querySelectorAll('#agTabs button').forEach((b) => b.classList.toggle('is-on', b.dataset.agent === activeAgent));
  const cards = getAgentSnippets(dirVal, en);
  const body = $('#agAgentBody');
  if (body) {
    body.classList.toggle('is-single', cards.length === 1);
    body.innerHTML = cards
      .map(
        (c, idx) => `<div class="ag-step-card">
          <div class="ag-step-top">
            <div><b>${esc(c.title)}</b> <span class="ag-path">${esc(c.path)}</span></div>
            <button class="ag-copy-btn" type="button" data-ag-snippet="${idx}">${en ? 'Copy' : '一键复制'}</button>
          </div>
          <pre class="ag-pre">${esc(c.code)}</pre>
          <div class="ag-step-note">${c.note}</div>
        </div>`,
      )
      .join('');
    body._snippets = cards.map((c) => c.code);
  }

  // Render 3 Golden Prompts
  if ($('#agPromptFlow')) {
    $('#agPromptFlow').textContent = en
      ? `Use ScreenBench to design a 4-screen mobile prototype for "[Your App Idea, e.g. Habit Tracker / Specialty Coffee / Personal Finance]" (01-home overview, 02-detail view, 03-action state, 04-stats insights). Call get_design_context first, pick the best-fitting style, match the layout density of the official reference showcase screens, and call open_workbench when finished.`
      : `用 ScreenBench 设计一套「[填写你的产品定位，如：戒色自律 / 精品咖啡 / 个人记账] App」移动端核心流程原型（4 屏闭环：01 首页总览、02 核心详情、03 关键交互态、04 周期复盘统计）。先调用 get_design_context 挑选最契合气质的风格并严格看齐官方标杆参考源码的排版密度，全部写完后调用 open_workbench 打开多屏工作台。`;
  }
  if ($('#agPromptStyle')) {
    $('#agPromptStyle').textContent = en
      ? `Call ScreenBench set_style to switch to "${pickedId}" (${pickedLabel}), then call get_design_context to read its full tokens.css and official showcase HTML references. Build 4 cohesive mobile screens for my app and open the multi-screen workbench.`
      : `请调用 ScreenBench 的 set_style 将风格切换为 "${pickedId}"（${pickedLabel}），再调用 get_design_context 读取完整 tokens.css 与官方标杆参考屏源码，严格按同等视觉密度为我的产品生成 4 张核心移动端页面，完成后调用 open_workbench 打开多屏工作台。`;
  }
  if ($('#agPromptFeedback')) {
    $('#agPromptFeedback').textContent = en
      ? `Call ScreenBench get_feedback to read all element annotations I left in the local workbench (via C key), update each corresponding screen, and mark them done with resolve_feedback.`
      : `请调用 ScreenBench 的 get_feedback 读取我在本地多屏工作台（按 C 键点选元素）留下的全部修改批注，逐一精修对应屏幕后调用 resolve_feedback 标记完成。`;
  }
}

$('#agDirInput')?.addEventListener('input', () => {
  agDirEdited = true;
  renderAgentHub();
});
$('#agStyleSelect')?.addEventListener('change', () => renderAgentHub());
$('#agGetProBtn')?.addEventListener('click', () => openProModal());
$('#agTabs')?.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-agent]');
  if (!b) return;
  activeAgent = b.dataset.agent;
  renderAgentHub();
});
$('#agentSec')?.addEventListener('click', async (e) => {
  const en = typeof abLang !== 'undefined' && abLang === 'en';
  const isPro = !!(currentProfile?.tier === 'pro' || state?.localPro?.installed || (IS_PUBLIC_DEMO && proUnlocked));
  const lk = proEntitlement?.licenseKey || state?.localPro?.maskedKey || state?.localPro?.licenseKey || '';
  if (e.target.closest('#agCmdActivate.is-locked')) {
    openProModal();
    return;
  }
  const qBtn = e.target.closest('button[data-ag-copy]');
  if (qBtn) {
    if (qBtn.dataset.agCopy === 'activate') {
      if (!isPro || !lk) {
        openProModal();
        return;
      }
      let copyKey = proEntitlement?.licenseKey || state?.localPro?.licenseKey || '';
      if (!copyKey && !IS_PUBLIC_DEMO) {
        try {
          const r = await fetch('/api/local-key', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
          const d = await r.json().catch(() => null);
          if (r.ok && d?.licenseKey) copyKey = d.licenseKey;
        } catch {}
      }
      if (!copyKey) {
        openProModal();
        return;
      }
      await navigator.clipboard.writeText(`screenbench activate ${copyKey}`);
      toast(en ? 'Personal unlock command copied ✓' : '你的专属激活命令已复制，去终端执行即可 ✓');
      return;
    }
    await navigator.clipboard.writeText($('#agCmdServe')?.textContent || '');
    toast(en ? 'Command copied to clipboard ✓' : '命令已复制，粘贴到终端执行即可 ✓');
    return;
  }
  const sBtn = e.target.closest('button[data-ag-snippet]');
  if (sBtn) {
    const code = $('#agAgentBody')?._snippets?.[Number(sBtn.dataset.agSnippet)] || '';
    await navigator.clipboard.writeText(code);
    toast(en ? `Copied ${activeAgent.toUpperCase()} MCP config ✓` : `已复制 ${activeAgent.toUpperCase()} 专属配置 ✓`);
    return;
  }
  const pBtn = e.target.closest('button[data-ag-prompt]');
  if (pBtn) {
    const k = pBtn.dataset.agPrompt;
    if (k === 'style') {
      const pickedId = $('#agStyleSelect')?.value || state?.style || 'calm';
      const pickedStyle = state?.styles?.find((s) => s.id === pickedId);
      if (pickedStyle?.tier === 'pro' && !isPro) {
        openProModal(pickedStyle.name);
        return;
      }
    }
    const pre = k === 'flow' ? $('#agPromptFlow') : k === 'style' ? $('#agPromptStyle') : $('#agPromptFeedback');
    await navigator.clipboard.writeText(pre?.textContent || '');
    toast(en ? 'Golden prompt copied — paste to your Agent ✓' : '黄金指令已复制，直接粘贴给你的 Agent ✓');
  }
});

$('#applyBtn').addEventListener('click', async () => {
  if (view === 'share' && sharedProjectData) {
    try { await navigator.clipboard.writeText(location.href); } catch {}
    toast(abLang === 'en' ? 'Live share link copied ✓' : '在线预览分享链接已复制 ✓');
    return;
  }
  if (!detailData) return;
  const st = detailData.style;
  if (window.__APPBENCH_STATIC__) {
    if (st.tier === 'pro' && !proUnlocked) {
      openProModal(st.name);
      return;
    }
    openMcpGuideModal({
      titleZh: `将「${st.name}」应用到你的本地项目`,
      titleEn: `Apply "${st.en || st.name}" to Your Local Project`,
      promptZh: `请调用 set_style 将 AppBench 风格切换为 "${st.id}"（${st.name}），再调用 get_design_context 读取完整规范，开始为我的项目生成页面。`,
      promptEn: `Call set_style to set AppBench style to "${st.id}" (${st.en || st.name}), then call get_design_context and generate screens for my project.`,
    });
    return;
  }
  await fetch('/api/style', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ style: st.id }) });
  toast(`已将「${st.name}」应用到你的项目`);
  await load();
});

/* ---------- motion library (UI Moments 4×6 Shadow DOM gallery) ---------- */
function mountMotionShadow(host, m, theme = 'dark') {
  const sr = host.shadowRoot || host.attachShadow({ mode: 'open' });
  const dark = theme !== 'light';
  host.classList.toggle('is-light', !dark);
  sr.innerHTML = `<style>
:host{
  --ease:cubic-bezier(.16,1,.3,1);
  --spring:cubic-bezier(.34,1.56,.64,1);
  --bg:${dark ? '#0d0d0f' : '#f5f5f3'};
  --fg:${dark ? '#f4f4f5' : '#111113'};
  --surface:${dark ? '#1b1b1f' : '#e6e6e2'};
  --muted:${dark ? '#71717a' : '#71717a'};
  --border:${dark ? 'rgba(255,255,255,.10)' : 'rgba(17,17,19,.10)'};
  display:grid;place-items:center;width:100%;height:100%;
  background:var(--bg);color:var(--fg);
  font-family:'Inter','Alibaba PuHuiTi 3.0',-apple-system,'PingFang SC',sans-serif;
  -webkit-font-smoothing:antialiased;overflow:hidden;
}
*{box-sizing:border-box;margin:0;padding:0}
button{font:inherit;color:inherit;background:none;border:0;cursor:pointer}
${m.css}
</style>${m.html}`;
  if (m.js && !host._booted) {
    host._booted = true;
    try {
      const fn = new Function('root', m.js);
      fn(sr);
    } catch (err) {
      console.error('Motion init failed:', m.id, err);
    }
  }
}

async function copyAppMotionPrompt(pack, screenName = "") {
  const en = typeof abLang !== "undefined" && abLang === "en";
  const isPro = !!(currentProfile?.tier === "pro" || state?.localPro?.installed || proUnlocked);
  if (pack.tier === "pro" && !isPro) {
    openProModal(en ? pack.en : pack.name);
    return;
  }
  if (window.__APPBENCH_STATIC__ && pack.tier === "pro" && !authAccessToken) {
    toast(en ? "Please sign in with your Pro account first" : "请先登录你的 Pro 账号");
    openAuthModal();
    return;
  }
  const sc = screenName ? pack.screens.find((x) => x.name === screenName) : null;
  const getHtml = async (x) => {
    if (typeof x.buildDoc === "function") return x.buildDoc();
    if (x.url) { try { return await (await fetch(x.url)).text(); } catch {} }
    return "";
  };
  const prompt = sc
    ? (en
      ? `Replicate screen "${sc.titleEn}" from "${pack.en}" (1:1 original UI + physics motion overlay, iOS 60fps):\n\n${await getHtml(sc)}`
      : `请按当前项目技术栈 1:1 复刻「${pack.name} · ${sc.title}」（完整保留原 UI + 物理动效增强，iOS 满帧兼容）：\n\n${await getHtml(sc)}`)
    : (en
      ? `Replicate the full ${pack.screens.length}-screen interactive App motion pack "${pack.en}" (1:1 original UI + physics motion):\n\n${(await Promise.all(pack.screens.map(async (x) => `=== ${x.titleEn} ===\n${await getHtml(x)}`))).join("\n\n")}`
      : `请按当前项目技术栈 1:1 复刻「${pack.name}」整套 ${pack.screens.length} 屏物理交互动效（保留原有界面 + 叠加物理动效）：\n\n${(await Promise.all(pack.screens.map(async (x) => `=== ${x.title} ===\n${await getHtml(x)}`))).join("\n\n")}`);
  navigator.clipboard?.writeText(prompt).then(() => toast(en ? "Motion prompt copied ✓" : "已复制交互动效提示词 ✓"));
}

function renderAppMotions() {
  const en = typeof abLang !== "undefined" && abLang === "en";
  const isPro = !!(currentProfile?.tier === "pro" || state?.localPro?.installed || proUnlocked);
  const grid = $("#amGrid");
  if (!grid) return;
  setSectionTopBar({
    title: en ? "App Interactive Motions" : "App 交互动效",
    sub: en ? "Live interactive multi-screen App motion packs · Pro Exclusive" : "Pro 专属 · 进入画布即可点击拖拽交互体验",
    count: en ? `${APP_MOTIONS.length} Packs` : `共 ${APP_MOTIONS.length} 套`,
  });
  const sig = `${en ? "en" : "zh"}:${isPro ? "pro" : "free"}`;
  if (grid.dataset.rendered === sig) return;
  grid.dataset.rendered = sig;
  grid.innerHTML = APP_MOTIONS.map(
    (item) => `<article class="am-card" data-amid="${esc(item.id)}">
      <div class="am-stage" data-am-open="${esc(item.id)}">
        <span class="am-expand-pill">▶ ${en ? `${item.screens.length} Screens` : `${item.screens.length} 屏`}</span>
        <div class="am-dev" style="pointer-events:none">
          <div class="am-bezel"><iframe sandbox="allow-scripts" title="${esc(en ? item.en : item.name)}"></iframe></div>
        </div>
      </div>
      <div class="am-meta">
        <div class="am-meta-main" style="cursor:pointer" data-am-open="${esc(item.id)}">
          <div class="am-title"><span title="${esc(en ? item.en : item.name)}">${esc(en ? item.en : item.name)}</span>${item.tier === "pro" ? '<span class="gcard-pro-pill">PRO</span>' : ""}</div>
        </div>
        <div class="am-acts">
          <button class="am-open-btn" type="button" data-am-open="${esc(item.id)}">${en ? "Open" : "画布"}</button>
          <button class="am-copy-btn" type="button" data-am-copy="${esc(item.id)}">${item.tier === "pro" && !isPro ? (en ? "Unlock" : "解锁") : (en ? "Copy" : "复制")}</button>
        </div>
      </div>
    </article>`,
  ).join("");
  APP_MOTIONS.forEach((item) => {
    const iframe = grid.querySelector(`.am-card[data-amid="${CSS.escape(item.id)}"] iframe`);
    const first = item.screens?.[0];
    if (!iframe || !first) return;
    if (first.url) iframe.src = first.url;
    else if (typeof first.buildDoc === 'function') iframe.srcdoc = first.buildDoc();
  });
  grid.querySelectorAll("[data-am-open]").forEach((el) => {
    el.onclick = (ev) => {
      ev.stopPropagation();
      openAppMotionCanvas(el.dataset.amOpen);
    };
  });
  grid.querySelectorAll("[data-am-copy]").forEach((btn) => {
    btn.onclick = (ev) => {
      ev.stopPropagation();
      const item = APP_MOTIONS.find((x) => x.id === btn.dataset.amCopy);
      if (item) copyAppMotionPrompt(item);
    };
  });
}

async function renderMotions() {
  if (!motions.length) motions = await (await fetch('/api/motions')).json();
  const en = typeof abLang !== 'undefined' && abLang === 'en';
  const rawCats = [...new Set(motions.map((m) => m.category))];
  const orderedCats = rawCats.includes('液态玻璃')
    ? ['液态玻璃', ...rawCats.filter((c) => c !== '液态玻璃')]
    : rawCats;
  const cats = ['全部', ...orderedCats];
  $('#mcats').innerHTML = cats
    .map((c) => {
      const count = c === '全部' ? motions.length : motions.filter((x) => x.category === c).length;
      const lbl = en ? (MCAT_EN[c] || c) : c;
      return `<button class="mcat${c === mcat ? ' is-on' : ''}" data-mc="${esc(c)}">${esc(lbl)} <span class="mcat-n">${count}</span></button>`;
    })
    .join('');
  const list = mcat === '全部' ? motions : motions.filter((m) => m.category === mcat);
  const sig = list.map((m) => m.id).join(',') + ':' + (en ? 'en' : 'zh');
  const grid = $('#mgrid');
  if (grid.dataset.sig === sig) return;
  grid.dataset.sig = sig;
  grid.innerHTML = list
    .map(
      (m) => {
        const isLight = m.defaultTheme === 'light';
        return `<article class="mcard${isLight ? ' is-light' : ''}" data-mid="${esc(m.id)}">
        <div class="mcard-stage">
          <span class="mcard-num">${esc(m.num || '')}${m.orig ? `<em class="mcard-orig">${en ? 'ORIGINAL' : '原创'}</em>` : ''}${m.tier === 'pro' ? '<em class="tier-pro-dark">PRO</em>' : ''}</span>
          <button class="mcard-th" data-act="theme" title="${en ? 'Toggle light / dark stage' : '切换卡片浅/暗色'}">${isLight ? '☾' : '☀'}</button>
          <div class="mcard-host${isLight ? ' is-light' : ''}"></div>
        </div>
        <div class="mcard-meta">
          <b>${esc(m.en)}</b>
          <span>${esc(en ? (MCAT_EN[m.category] || 'Physics UI') : m.name)}</span>
        </div>
        <div class="mcard-acts">
          <button data-act="apply" class="is-apply">${en ? '+ Apply' : '+ 应用'}</button>
          <button data-act="claude">Claude</button>
          <button data-act="codex">Codex</button>
          <button data-act="code">&lt;/&gt;</button>
        </div>
      </article>`;
      },
    )
    .join('');
  grid.querySelectorAll('.mcard').forEach((card) => {
    const m = list.find((x) => x.id === card.dataset.mid);
    if (m) mountMotionShadow(card.querySelector('.mcard-host'), m, m.defaultTheme === 'light' ? 'light' : 'dark');
  });
}
$('#mcats').addEventListener('click', (e) => {
  const b = e.target.closest('.mcat');
  if (!b) return;
  mcat = b.dataset.mc;
  renderMotions();
});
$('#mgrid').addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-act]');
  if (!btn) return;
  const card = btn.closest('.mcard');
  const m = motions.find((x) => x.id === card?.dataset.mid);
  if (!m) return;
  const act = btn.dataset.act;
  if (act === 'theme') {
    const light = card.classList.toggle('is-light');
    btn.textContent = light ? '☾' : '☀';
    const host = card.querySelector('.mcard-host');
    host.classList.toggle('is-light', light);
    const sr = host.shadowRoot;
    if (sr) {
      const style = sr.querySelector('style');
      if (style) {
        style.textContent = style.textContent
          .replace(/--bg:[^;]+;/, `--bg:${light ? '#f5f5f3' : '#0d0d0f'};`)
          .replace(/--fg:[^;]+;/, `--fg:${light ? '#111113' : '#f4f4f5'};`)
          .replace(/--surface:[^;]+;/, `--surface:${light ? '#e6e6e2' : '#1b1b1f'};`)
          .replace(/--border:[^;]+;/, `--border:${light ? 'rgba(17,17,19,.10)' : 'rgba(255,255,255,.10)'};`);
      }
    }
    return;
  }
  if (act === 'apply') {
    if (window.__APPBENCH_STATIC__) {
      if (m.tier === 'pro' && !proUnlocked) return openProModal(m.name);
      if (
        !requireSignInForCopy({
          label: abLang === 'en' ? (m.en || m.name) : m.name,
          pending: { kind: 'motion', motionId: m.id, act: 'apply' },
        })
      ) {
        return;
      }
      openMcpGuideModal({
        titleZh: `在本地项目中使用「${m.name}」动效`,
        titleEn: `Use "${m.en || m.name}" in Your Local Project`,
        promptZh: `请调用 AppBench MCP 将微动效「${m.name} (${m.id})」沉淀到当前项目组件库并融入对应页面，或者我也可以直接点卡片上的 Claude / Codex 按钮粘贴源码。`,
        promptEn: `Integrate the "${m.en || m.name}" (${m.id}) micro-motion into my project, or paste the prompt directly from the Claude / Codex button on the card.`,
      });
      return;
    }
    const compName = `motion-${m.id}`;
    const fullHtml = m.js ? `${m.html}\n<script>(()=>{const root=document;${m.js}})()</script>` : m.html;
    const res = await fetch('/api/component', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: compName, title: `${m.name} (${m.en})`, desc: m.desc, html: fullHtml, css: m.css }),
    });
    if (res.ok) {
      const en = typeof abLang !== 'undefined' && abLang === 'en';
      btn.textContent = en ? 'Added ✓' : '已加入 ✓';
      toast(
        en
          ? `Added "${m.en}" to components (<ab-comp name="${compName}" />) ✓`
          : `已将「${m.name}」加入项目组件库（<ab-comp name="${compName}" />），Agent 可直接调用`,
      );
    }
    return;
  }
  if (m.tier === 'pro' && !proUnlocked) {
    openProModal(abLang === 'en' ? m.en : m.name);
    return;
  }
  if (
    !requireSignInForCopy({
      label: abLang === 'en' ? (m.en || m.name) : m.name,
      pending: { kind: 'motion', motionId: m.id, act },
    })
  ) {
    return;
  }
  if (window.__APPBENCH_STATIC__ && m.tier === 'pro' && !m.code) {
    const en = typeof abLang !== 'undefined' && abLang === 'en';
    if (!authAccessToken) {
      toast(en ? 'Please sign in with your Pro account first' : '请先登录你的 Pro 账号');
      openAuthModal();
      return;
    }
    const r = await fetch(`/api/pro/asset?kind=motion&id=${encodeURIComponent(m.id)}`, {
      headers: { authorization: `Bearer ${authAccessToken}` },
    });
    const d = await r.json().catch(() => null);
    if (!r.ok || !d?.code) {
      if (r.status === 403) openProModal(en ? m.en : m.name);
      else toast(d?.error || (en ? 'Failed to load Pro motion' : '加载 Pro 动效源码失败'));
      return;
    }
    m.code = d.code;
    m.claude = d.claude;
    m.codex = d.codex;
  }
  const payload = act === 'claude' ? m.claude : act === 'codex' ? m.codex : m.code;
  if (!payload) return toast(abLang === 'en' ? 'Copy failed' : '复制失败');
  const ok = await copyTextReliable(payload);
  if (!ok) return toast(abLang === 'en' ? 'Browser blocked clipboard access' : '当前浏览器限制写入剪贴板，请用 Chrome / Safari 打开');
  flashCopyBtn(btn, abLang === 'en');
  toast(
    abLang === 'en'
      ? (act === 'code' ? `Copied "${m.en}" source code ✓` : `Copied "${m.en}" prompt for ${act === 'claude' ? 'Claude' : 'Codex'} ✓`)
      : (act === 'code' ? `✓ 已复制「${m.name}」源码` : `✓ 已复制「${m.name}」专属 Prompt，直接粘贴给 ${act === 'claude' ? 'Claude' : 'Codex'}`),
  );
});

/* ---------- design system & components ---------- */
function renderSystem() {
  const en = typeof abLang !== 'undefined' && abLang === 'en';
  const rEl = $('#rulesInput');
  const tEl = $('#tokensInput');
  if (document.activeElement !== rEl) rEl.value = state.customRules || '';
  if (document.activeElement !== tEl) tEl.value = state.customTokens || '';
  const comps = state.components || [];
  $('#compCount').textContent = comps.length;
  const grid = $('#compGrid');
  if (!comps.length) {
    grid.innerHTML = en
      ? `<div class="comp-empty">No reusable components yet. Ask your Agent to "save the hero card on home screen as a component", or add <code>.html</code> files under <code>design/components/</code> for live preview.</div>`
      : `<div class="comp-empty">还没有沉淀组件。对 Agent 说「把当前首页的商品卡片沉淀成组件」，或在 <code>design/components/</code> 下新增 <code>.html</code> 文件即可在这里实时预览。</div>`;
    return;
  }
  grid.innerHTML = comps
    .map(
      (c, i) => `<article class="comp-card" style="--i:${i}">
        <div class="comp-preview"><iframe sandbox="allow-scripts" src="/component/${encodeURIComponent(c.name)}?style=${encodeURIComponent(state.style)}&v=${Math.round(c.mtime)}" loading="lazy" title="${esc(c.title)}"></iframe></div>
        <div class="comp-meta">
          <div class="comp-top"><b>${esc(c.title)}</b><span class="t-caption">${esc(c.name)}</span></div>
          ${c.desc ? `<div class="comp-desc">${esc(c.desc)}</div>` : ''}
          <div class="comp-code"><code>&lt;ab-comp name="${esc(c.name)}" /&gt;</code><button data-copy='<ab-comp name="${esc(c.name)}" />'>${en ? 'Copy Tag' : '复制引用'}</button></div>
        </div>
      </article>`,
    )
    .join('');
}
$('#saveRulesBtn').addEventListener('click', async () => {
  await fetch('/api/rules', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ rules: $('#rulesInput').value, tokens: $('#tokensInput').value }),
  });
  toast(abLang === 'en' ? 'Saved project rules & brand tokens ✓' : '已保存项目私有规范与品牌 Tokens');
  await load();
});
$('#compGrid').addEventListener('click', async (e) => {
  const b = e.target.closest('button[data-copy]');
  if (!b) return;
  await navigator.clipboard.writeText(b.dataset.copy);
  toast(abLang === 'en' ? 'Component tag copied ✓' : '组件引用代码已复制');
});

/* ---------- multi-screen canvas: frames ---------- */
const pad2 = (n) => String(n).padStart(2, '0');
let pinPopId = 0;
let pinPopEditing = false;

function canAnnotateView() {
  if (!IS_PUBLIC_DEMO) return view === 'project';
  return (view === 'project' && Boolean(currentUser) && (cloudActiveProject?.screens?.length || 0) > 0) || (view === 'share' && (sharedProjectData?.screens?.length || 0) > 0);
}
function activeScreensList() {
  if (view === 'share' && sharedProjectData?.screens) return sharedProjectData.screens;
  if (IS_PUBLIC_DEMO && view === 'project' && cloudActiveProject?.screens) return cloudActiveProject.screens;
  return state?.screens || [];
}
function cloudFbKey() {
  if (view === 'share' && sharedProjectData) return `ab-cloud-fb:share:${sharedProjectData.shareToken || sharedProjectData.slug || 'default'}`;
  if (cloudActiveProject) return `ab-cloud-fb:proj:${cloudActiveProject.slug || cloudActiveProject.name || 'default'}`;
  return 'ab-cloud-fb:default';
}
function loadCloudFeedback() {
  try {
    const arr = JSON.parse(localStorage.getItem(cloudFbKey()) || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}
function saveCloudFeedback(list) {
  try { localStorage.setItem(cloudFbKey(), JSON.stringify(list)); } catch {}
  if (state) state.feedback = list;
}

const CLOUD_INSPECTOR_SNIPPET = `<style>.__ab-hover{outline:2px solid #2f6bff!important;outline-offset:-2px;cursor:crosshair!important}.__ab-sel{outline:2px solid #2f6bff!important;outline-offset:-2px;box-shadow:0 0 0 5px rgba(47,107,255,.2)!important}.__ab-flash{animation:__abfl 1.6s ease 1!important}@keyframes __abfl{0%,100%{box-shadow:0 0 0 0 rgba(47,107,255,0)}25%,65%{box-shadow:0 0 0 4px #2f6bff,0 0 0 10px rgba(47,107,255,.22)}}.__ab-tag{position:fixed;z-index:10001;pointer-events:none;padding:2px 7px;border-radius:6px;background:#2f6bff;color:#fff;font:600 11px/17px -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;white-space:nowrap;box-shadow:0 2px 8px rgba(47,107,255,.35)}.__ab-marquee,.__ab-box-hl{position:fixed;z-index:10002;pointer-events:none;border:2px dashed #2f6bff;background:rgba(47,107,255,.12);border-radius:8px;box-sizing:border-box}.__ab-box-hl{border-style:solid;box-shadow:0 0 0 4px rgba(47,107,255,.18)}</style><script>(()=>{if(window.__abInspectorBooted)return;window.__abInspectorBooted=true;let on=false,cur=null,picked=null,pinItems=[],drag=null,suppressClick=false,syncT=0;const tag=document.createElement('div');tag.className='__ab-tag';tag.style.display='none';document.body.appendChild(tag);const marq=document.createElement('div');marq.className='__ab-marquee';marq.style.display='none';document.body.appendChild(marq);const boxHl=document.createElement('div');boxHl.className='__ab-box-hl';boxHl.style.display='none';document.body.appendChild(boxHl);const cls=el=>[...el.classList].filter(x=>!x.startsWith('__ab'));const sel=el=>{const parts=[];while(el&&el.nodeType===1&&!el.classList.contains('screen')&&el!==document.body){let s=el.tagName.toLowerCase();const p=el.parentElement;if(p){const same=[...p.children].filter(c=>c.tagName===el.tagName);if(same.length>1)s+=':nth-of-type('+(same.indexOf(el)+1)+')'}const c=cls(el)[0];if(c)s+='.'+c;parts.unshift(s);el=p}return parts.length?'.screen > '+parts.join(' > '):'.screen'};const short=el=>{const c=cls(el)[0];return el.tagName.toLowerCase()+(c?'.'+c:'')};const label=el=>{const t=(el.innerText||el.getAttribute('aria-label')||el.getAttribute('alt')||'').split(/\\s+/).join(' ').trim();const c=cls(el).join('.');return(c?'.'+c:el.tagName.toLowerCase())+(t?' 「'+t.slice(0,40)+'」':'')};const isRoot=el=>!el||el===document.body||el===document.documentElement||el.classList.contains('screen');const info=el=>{const had=[el.classList.contains('__ab-hover'),el.classList.contains('__ab-sel')];el.classList.remove('__ab-hover','__ab-sel');const o={selector:sel(el),target:label(el),short:short(el),snippet:el.outerHTML.slice(0,400)};if(had[0])el.classList.add('__ab-hover');if(had[1])el.classList.add('__ab-sel');return o};const chain=el=>{const out=[];let n=el;while(!isRoot(n)&&out.length<5){out.push(info(n));n=n.parentElement}return out};const find=s=>{try{return s?document.querySelector(s):null}catch(_){return null}};const setSel=el=>{if(picked)picked.classList.remove('__ab-sel');picked=el||null;if(picked)picked.classList.add('__ab-sel')};const showBoxHl=b=>{if(!b){boxHl.style.display='none';return}boxHl.style.left=b.x+'px';boxHl.style.top=(b.y-scrollY)+'px';boxHl.style.width=b.w+'px';boxHl.style.height=b.h+'px';boxHl.style.display='block'};const hideTag=()=>{tag.style.display='none';if(cur)cur.classList.remove('__ab-hover');cur=null};const emitPinRects=()=>{const rects=[];for(const it of pinItems){if(it.box){const y=it.box.y-scrollY;if(y+it.box.h>=0&&y<=innerHeight)rects.push({id:it.n,x:Math.max(12,Math.min(innerWidth-12,it.box.x+it.box.w-4)),y:Math.max(12,Math.min(innerHeight-12,y+4)),box:{x:it.box.x,y,w:it.box.w,h:it.box.h}})}else if(it.selector){const el=find(it.selector);if(!el)continue;const r=el.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)continue;rects.push({id:it.n,x:Math.max(14,Math.min(innerWidth-14,r.left+10)),y:Math.max(14,Math.min(innerHeight-14,r.top+10)),rect:{x:r.left,y:r.top,w:r.width,h:r.height}})}else{rects.push({id:it.n,x:innerWidth-26,y:56,whole:true})}}parent.postMessage({__ab:'pin-rects',rects},'*')};const schedPins=()=>{clearTimeout(syncT);syncT=setTimeout(emitPinRects,24)};addEventListener('scroll',schedPins,{passive:true});addEventListener('resize',schedPins,{passive:true});addEventListener('mouseover',e=>{if(!on||drag)return;const t=e.target;if(cur)cur.classList.remove('__ab-hover');cur=t;if(isRoot(t)){tag.style.display='none';return}t.classList.add('__ab-hover');const r=t.getBoundingClientRect();tag.textContent=short(t)+'  '+Math.round(r.width)+'×'+Math.round(r.height);tag.style.display='block';tag.style.top=(r.top>22?r.top-21:Math.min(innerHeight-20,r.bottom+3))+'px';tag.style.left=Math.max(2,Math.min(innerWidth-tag.offsetWidth-2,r.left))+'px'});document.addEventListener('mouseleave',hideTag);addEventListener('pointerdown',e=>{if(!on||e.button!==0)return;drag={x0:e.clientX,y0:e.clientY,x1:e.clientX,y1:e.clientY,moved:false,target:e.target};e.preventDefault()},true);addEventListener('pointermove',e=>{if(!drag)return;drag.x1=e.clientX;drag.y1=e.clientY;const dx=drag.x1-drag.x0,dy=drag.y1-drag.y0;if(!drag.moved&&Math.hypot(dx,dy)>10){drag.moved=true;hideTag()}if(!drag.moved)return;const x=Math.min(drag.x0,drag.x1),y=Math.min(drag.y0,drag.y1),w=Math.abs(dx),h=Math.abs(dy);marq.style.left=x+'px';marq.style.top=y+'px';marq.style.width=w+'px';marq.style.height=h+'px';marq.style.display='block';tag.textContent='区域  '+Math.round(w)+'×'+Math.round(h);tag.style.display='block';tag.style.left=Math.max(2,Math.min(innerWidth-90,x))+'px';tag.style.top=(y>22?y-21:y+h+4)+'px'},true);addEventListener('pointerup',e=>{if(!drag)return;const d=drag;drag=null;marq.style.display='none';if(!d.moved)return;suppressClick=true;setTimeout(()=>{suppressClick=false},80);const x=Math.max(0,Math.round(Math.min(d.x0,d.x1))),y=Math.max(0,Math.round(Math.min(d.y0,d.y1))),w=Math.max(12,Math.round(Math.abs(d.x1-d.x0))),h=Math.max(12,Math.round(Math.abs(d.y1-d.y0)));tag.style.display='none';const box={x,y:Math.round(y+scrollY),w,h};const midEl=document.elementFromPoint(x+w/2,y+h/2);const snip=(midEl&&!isRoot(midEl))?midEl.outerHTML.slice(0,400):'';setSel(null);showBoxHl(box);parent.postMessage({__ab:'pick',selector:null,target:'框选区域 ('+x+','+Math.round(y+scrollY)+' · '+w+'×'+h+')',snippet:snip,chain:[],box,rect:{x,y,w,h},vw:innerWidth},'*')},true);addEventListener('click',e=>{if(!on)return;e.preventDefault();e.stopPropagation();if(suppressClick)return;const el=e.target;if(isRoot(el))return;showBoxHl(null);const o=info(el);const ch=chain(el);setSel(el);tag.style.display='none';const r=el.getBoundingClientRect();parent.postMessage({__ab:'pick',selector:o.selector,target:o.target,snippet:o.snippet,chain:ch,rect:{x:r.left,y:r.top,w:r.width,h:r.height},vw:innerWidth},'*')},true);addEventListener('message',e=>{const d=e.data||{};if(d.__ab==='mode'){on=!!d.on;window.__abCommenting=on;if(!on){hideTag();marq.style.display='none';drag=null}}if(d.__ab==='pins'){pinItems=Array.isArray(d.items)?d.items:[];emitPinRects()}if(d.__ab==='select'){setSel(find(d.selector));showBoxHl(d.box||null)}if(d.__ab==='flash'){if(d.box){window.scrollTo({top:Math.max(0,d.box.y-120),behavior:'smooth'});showBoxHl(d.box);boxHl.classList.remove('__ab-flash');void boxHl.offsetWidth;boxHl.classList.add('__ab-flash');setTimeout(()=>{boxHl.classList.remove('__ab-flash');showBoxHl(null)},1700)}else{const el=find(d.selector);if(el){el.scrollIntoView({block:'nearest',behavior:'smooth'});el.classList.remove('__ab-flash');void el.offsetWidth;el.classList.add('__ab-flash');setTimeout(()=>el.classList.remove('__ab-flash'),1700)}}}});parent.postMessage({__ab:'ready'},'*')})()</script>`;

function injectCloudInspector(html) {
  const s = String(html || '');
  if (!s || s.includes('__ab-tag')) return s;
  return /<\/body>/i.test(s) ? s.replace(/<\/body>/i, `${CLOUD_INSPECTOR_SNIPPET}</body>`) : `${s}${CLOUD_INSPECTOR_SNIPPET}`;
}
function frameEntryBySource(src) {
  return [...frames.entries()].find(([, f]) => f.iframe?.contentWindow === src) || null;
}
function frameByScreen(name) {
  return [...frames.values()].find((f) => f.screenName === name) || null;
}

const selectedScreens = new Set();
function syncSelectionUI() {
  const en = typeof abLang !== 'undefined' && abLang === 'en';
  const phones = [...railEl.querySelectorAll('.phone')];
  const valid = new Set(phones.map((p) => p.dataset.name));
  for (const name of [...selectedScreens]) if (!valid.has(name)) selectedScreens.delete(name);
  phones.forEach((p) => p.classList.toggle('is-selected', selectedScreens.has(p.dataset.name)));
  const bar = $('#selBar');
  if (!bar) return;
  const n = selectedScreens.size;
  const visible = n > 0 && !$('#canvasBar')?.hidden;
  bar.hidden = !visible;
  if (visible) {
    $('#selCount').textContent = en ? `${n} / ${phones.length} selected` : `已选 ${n} / ${phones.length} 页`;
    $('#selCopyBtn').textContent = en ? `Copy ${n} screen${n > 1 ? 's' : ''} for AI` : `复制选中的 ${n} 页给 AI`;
    $('#selAllBtn').textContent = n === phones.length ? (en ? 'Deselect' : '取消全选') : (en ? 'Select All' : '全选');
    $('#selClearBtn').textContent = en ? 'Clear' : '取消';
  }
}
function toggleSelectScreen(name, multi = false) {
  if (!name) return;
  if (multi) {
    if (selectedScreens.has(name)) selectedScreens.delete(name);
    else selectedScreens.add(name);
  } else {
    if (selectedScreens.size === 1 && selectedScreens.has(name)) selectedScreens.clear();
    else { selectedScreens.clear(); selectedScreens.add(name); }
  }
  syncSelectionUI();
}
function clearSelectedScreens() {
  if (!selectedScreens.size) return;
  selectedScreens.clear();
  syncSelectionUI();
}
async function copySelectedScreens() {
  const names = [...selectedScreens];
  if (!names.length) return;
  const firstEl = railEl.querySelector(`.phone[data-name="${CSS.escape(names[0])}"]`);
  const styleId = firstEl?.dataset.styleId || detailData?.style?.id || state?.style?.id;
  if (!styleId) return;
  if (names.length === 1) {
    await copyStylePrompt(styleId, names[0]);
    return;
  }
  const st = state?.styles?.find((x) => x.id === styleId);
  const en = typeof abLang !== 'undefined' && abLang === 'en';
  if (st?.tier === 'pro' && !proUnlocked) { openProModal(st.name); return; }
  if (!requireSignInForCopy({ label: `${st?.name || styleId} (${names.length} 页)`, pending: { kind: 'style', styleId, screenName: names[0] } })) return;
  const parts = [];
  for (const sc of names) {
    let data = null;
    if (window.__APPBENCH_STATIC__ && st?.tier === 'pro') {
      const q = new URLSearchParams({ kind: 'style', id: styleId, screen: sc });
      const res = await fetch(`/api/pro/asset?${q.toString()}`, { headers: { authorization: `Bearer ${authAccessToken}` } });
      data = await res.json().catch(() => null);
    } else {
      const url = window.__APPBENCH_STATIC__
        ? `./prompts/${encodeURIComponent(styleId)}__${encodeURIComponent(sc)}.json`
        : `/api/style-prompt/${encodeURIComponent(styleId)}?screen=${encodeURIComponent(sc)}`;
      data = await (await fetch(url)).json().catch(() => null);
    }
    if (data?.prompt) parts.push(`/* ===== Screen: ${sc} ===== */\n${data.prompt}`);
  }
  if (!parts.length) return toast(en ? 'Copy failed' : '复制失败');
  const ok = await copyTextReliable(parts.join('\n\n'));
  if (!ok) return toast(en ? 'Browser blocked clipboard access' : '当前浏览器限制写入剪贴板，请用 Chrome / Safari 打开');
  flashCopyBtn($('#selCopyBtn'), en);
  toast(en ? `Copied ${parts.length} selected screens for AI ✓` : `✓ 已批量复制选中的 ${parts.length} 页复刻代码，直接粘贴给 AI`);
}

function makeFrame(s) {
  const el = document.createElement('article');
  el.className = 'phone' + (/unfolded/i.test(String(s.name || '')) ? ' is-unfolded' : /flex/i.test(String(s.name || '')) ? ' is-flex' : '');
  el.dataset.name = s.name;
  el.innerHTML = `<div class="device"><div class="bezel"><iframe sandbox="allow-scripts" title="${esc(s.title)}" loading="lazy"></iframe></div><div class="pin-layer"></div></div>
    <div class="cap"><button class="cap-sel" type="button" aria-label="选择此屏" title="勾选多选此屏">✓</button><span class="num" title="点击聚焦此屏"></span><span class="ttl" title="点击聚焦此屏"></span><button class="pins" type="button"></button><button class="cap-live" type="button">交互</button><button class="cap-copy" type="button">复制此屏给 AI</button><button class="cap-btn" type="button">整屏批注</button></div>`;
  const obj = { el, iframe: el.querySelector('iframe'), pinLayer: el.querySelector('.pin-layer'), src: '' };
  el.querySelector('.cap-sel').addEventListener('click', (e) => {
    e.stopPropagation();
    toggleSelectScreen(el.dataset.name, true);
  });
  // iframes get recreated inside .bezel, so listen for load in the capture phase on the article itself
  el.addEventListener('load', (e) => {
    if (e.target?.tagName !== 'IFRAME') return;
    const entry = [...frames.entries()].find(([, v]) => v.el === el);
    if (entry) syncFrame(entry[0]);
  }, true);
  const focusThis = () => {
    const idx = [...railEl.children].indexOf(el);
    if (idx >= 0) focusScreen(idx, true);
  };
  el.querySelector('.cap .num').addEventListener('click', focusThis);
  el.querySelector('.cap .ttl').addEventListener('click', focusThis);
  el.querySelector('.cap-btn').addEventListener('click', () => {
    openComposer({ screen: el.dataset.name, selector: null, target: '整屏', snippet: '', chain: [], rect: null, box: null });
  });
  el.querySelector('.cap-copy').addEventListener('click', (e) => {
    if (view === 'appmotionDetail' && appMotionDetailPack) {
      copyAppMotionPrompt(appMotionDetailPack, el.dataset.name);
      return;
    }
    const sid = el.dataset.styleId;
    if (sid) copyStylePrompt(sid, el.dataset.name, e.currentTarget);
  });
  el.querySelector('.cap-live').addEventListener('click', () => (el.classList.contains('is-live') ? exitLive() : setLive(el)));
  el.querySelector('.pins').addEventListener('click', () => {
    fbTab = 'open';
    setDrawer(true);
    renderFeedback();
  });
  return obj;
}

function renderRail(list, { isProject, styleId, isShowcase, cloudKey = '' }) {
  const rail = railEl;
  const en = typeof abLang !== 'undefined' && abLang === 'en';
  const projKey = cloudKey || (isProject ? encodeURIComponent(state?.dir || 'default') : 'sc');
  const keys = list.map((s) => `${projKey}:${styleId}:${s.name}`);
  for (const [k, f] of frames) if (!keys.includes(k)) { f.el.remove(); frames.delete(k); }

  let changed = null;
  list.forEach((s, i) => {
    const key = keys[i];
    let f = frames.get(key);
    if (!f) { f = makeFrame(s); frames.set(key, f); }
    f.screenName = s.name;
    if (rail.children[i] !== f.el) rail.insertBefore(f.el, rail.children[i] || null);
    f.el.style.setProperty('--i', i);
    f.el.dataset.styleId = styleId;
    f.el.querySelector('.num').textContent = pad2(i + 1);
    const dispTitle = en && isShowcase ? humanizeScreenSlug(s.name) : s.title;
    f.el.querySelector('.ttl').textContent = dispTitle;
    const capBtn = f.el.querySelector('.cap-btn');
    const capCopy = f.el.querySelector('.cap-copy');
    const capLive = f.el.querySelector('.cap-live');
    const canAnn = canAnnotateView();
    capBtn.hidden = !canAnn;
    capBtn.textContent = en ? 'Annotate' : '整屏批注';
    capCopy.hidden = !isShowcase;
    capCopy.textContent = en ? 'Copy for AI' : '复制此屏给 AI';
    const open = canAnn ? (state.feedback || []).filter((x) => !x.resolved && x.screen === s.name).length : 0;
    f.el.querySelector('.pins').textContent = open ? (en ? `${open} notes` : `${open} 条批注`) : '';
    const bezel = f.el.querySelector('.bezel');
    if (s.directUrl) {
      if (f.src !== s.directUrl) {
        f.src = s.directUrl;
        bezel.innerHTML = `<iframe sandbox="allow-scripts" src="${esc(s.directUrl)}" title="${esc(s.title)}"></iframe>`;
        f.iframe = bezel.querySelector('iframe');
      }
    } else if (typeof s.renderedHtml === 'string' && s.renderedHtml) {
      const docSig = `srcdoc:${projKey}:${s.name}:${s.renderedHtml.length}`;
      if (f.src !== docSig) {
        f.src = docSig;
        bezel.innerHTML = `<iframe sandbox="allow-scripts" referrerpolicy="no-referrer" title="${esc(s.title)}"></iframe>`;
        f.iframe = bezel.querySelector('iframe');
        f.iframe.srcdoc = injectCloudInspector(s.renderedHtml);
      } else if (canAnn) {
        syncFrame(key, s.name);
      }
    } else if (s.previewImg) {
      if (f.src !== s.previewImg) {
        f.src = s.previewImg;
        bezel.innerHTML = `<img class="preview-shot" src="${esc(s.previewImg)}" loading="lazy" draggable="false" alt="${esc(s.title)}">`;
        f.iframe = null;
      }
    } else {
      if (!f.iframe) {
        bezel.innerHTML = `<iframe sandbox="allow-scripts" title="${esc(s.title)}" loading="lazy"></iframe>`;
        f.iframe = bezel.querySelector('iframe');
      }
      const src = isShowcase
        ? `/showcase/${encodeURIComponent(styleId)}/${encodeURIComponent(s.name)}?v=${Math.round(s.mtime)}`
        : `/screen/${encodeURIComponent(s.name)}?${isProject ? 'edit&' : ''}style=${encodeURIComponent(styleId)}&p=${projKey}&v=${Math.round(s.mtime)}`;
      if (f.src !== src) {
        if (f.src && isProject) changed = f;
        f.src = src;
        f.iframe.src = src;
      } else if (isProject) {
        syncFrame(key, s.name);
      }
    }
    capLive.hidden = !f.iframe;
    capLive.textContent = f.el.classList.contains('is-live') ? (en ? 'Exit' : '退出交互') : (en ? 'Interact' : '交互');
  });
  $('#empty').hidden = list.length > 0;
  $('#rail').hidden = list.length === 0;
  updateRailLayout(list.length);
  const ck = isProject ? `proj:${state?.dir || ''}` : cloudKey ? cloudKey.split(':').slice(0, 2).join(':') : `sc:${styleId}`;
  renderCanvasBar(list, isProject);
  syncCanvasKey(ck, isProject, list.length);
  if (changed) flash(changed);
}

function syncFrame(key, name) {
  const f = frames.get(key);
  if (!f?.iframe?.contentWindow || !state || !canAnnotateView()) {
    if (f?.pinLayer) f.pinLayer.innerHTML = '';
    return;
  }
  const screenName = name || f.screenName || key.split(':').slice(2).join(':');
  const items = (state.feedback || [])
    .filter((x) => !x.resolved && x.screen === screenName)
    .map((x) => ({ selector: x.selector || null, box: x.box || null, n: x.id, text: String(x.text || '').slice(0, 160) }));
  f.iframe.contentWindow.postMessage({ __ab: 'mode', on: commenting }, '*');
  f.iframe.contentWindow.postMessage({ __ab: 'pins', items }, '*');
}
const syncAll = () => { for (const k of frames.keys()) syncFrame(k); };

function renderFramePins(f, rects) {
  const layer = f?.pinLayer;
  if (!layer || !state || !canAnnotateView()) return;
  const openMap = new Map(state.feedback.filter((x) => !x.resolved).map((x) => [x.id, x]));
  const frag = document.createDocumentFragment();
  let wholeIdx = 0;
  for (const r of rects || []) {
    const fb = openMap.get(Number(r.id));
    if (!fb) continue;
    if (r.box) {
      const bx = document.createElement('div');
      bx.className = `c-box${pinPopId === fb.id ? ' is-active' : ''}`;
      bx.dataset.pid = fb.id;
      bx.style.left = `${r.box.x}px`;
      bx.style.top = `${r.box.y}px`;
      bx.style.width = `${r.box.w}px`;
      bx.style.height = `${r.box.h}px`;
      frag.appendChild(bx);
    }
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `c-pin${r.box ? ' is-region' : r.whole ? ' is-whole' : ''}${pinPopId === fb.id ? ' is-active' : ''}`;
    btn.dataset.pid = fb.id;
    const px = r.whole ? 364 : r.x;
    const py = r.whole ? 56 + wholeIdx++ * 34 : r.y;
    btn.style.left = `${px}px`;
    btn.style.top = `${py}px`;
    btn.innerHTML = `${fb.id}<span class="c-pin-tip">${esc(fb.text)}</span>`;
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      openPinPop(fb.id, btn);
    });
    btn.addEventListener('pointerenter', () => {
      if (fb.selector || fb.box) f.iframe?.contentWindow?.postMessage({ __ab: 'select', selector: fb.selector || null, box: fb.box || null }, '*');
    });
    btn.addEventListener('pointerleave', () => {
      if (pinPopId !== fb.id && !pending) f.iframe?.contentWindow?.postMessage({ __ab: 'select', selector: null, box: null }, '*');
    });
    frag.appendChild(btn);
  }
  layer.innerHTML = '';
  layer.appendChild(frag);
  if (pinPopId) positionPinPop();
}

function flash(f) {
  f.el.classList.add('is-new');
  const i = [...railEl.children].indexOf(f.el);
  if (i >= 0 && !isPhoneVisible(f.el)) panToScreen(i, true);
  setTimeout(() => f.el.classList.remove('is-new'), 1800);
}

/* ---------- infinite canvas camera (Figma-style pan / zoom-to-cursor / fit) ---------- */
const stageEl = $('#stage');
const railEl = $('#rail');
const Z_MIN = 0.08;
const Z_MAX = 2;
const cam = { x: 0, y: 0, z: zoom };
let camKey = '';
let camFitted = false;
let camAnimRaf = 0;
let camSaveTimer = 0;
let camCurRaf = 0;
let curScreenIdx = -1;
let railCount = 0;
let railLayout = localStorage.getItem('ab-rail-layout') === 'grid' ? 'grid' : 'row';

const clampZ = (z) => Math.max(Z_MIN, Math.min(Z_MAX, z));
const isRailActive = () => document.body.classList.contains('is-rail-view') && !railEl.hidden && railEl.children.length > 0;

function applyCam() {
  zoom = cam.z;
  railEl.style.transform = `translate3d(${cam.x}px, ${cam.y}px, 0) scale(${cam.z})`;
  railEl.style.setProperty('--z', cam.z);
  document.body.classList.toggle('is-zoom-low', cam.z < 0.56);
  let g = 24 * cam.z;
  while (g < 12) g *= 4;
  stageEl.style.setProperty('--grid', `${g}px`);
  stageEl.style.setProperty('--bgx', `${cam.x % g}px`);
  stageEl.style.setProperty('--bgy', `${cam.y % g}px`);
  const zv = $('#zoomVal');
  if (zv) zv.textContent = `${Math.round(cam.z * 100)}%`;
  localStorage.setItem('ab-zoom', String(cam.z));
  clearTimeout(camSaveTimer);
  camSaveTimer = setTimeout(() => {
    if (camKey) localStorage.setItem(`ab-cam:${camKey}`, JSON.stringify({ x: cam.x, y: cam.y, z: cam.z }));
  }, 300);
  if (!camCurRaf) camCurRaf = requestAnimationFrame(() => { camCurRaf = 0; updateCurrentScreen(); });
  if (pending && !$('#composer').hidden) positionComposer();
  if (pinPopId && !$('#pinPop').hidden) positionPinPop();
}
function applyZoom() { applyCam(); }

function stopCamAnim() {
  if (camAnimRaf) { cancelAnimationFrame(camAnimRaf); camAnimRaf = 0; }
}
function animateCam(target, dur = 320) {
  stopCamAnim();
  const from = { ...cam };
  const t0 = performance.now();
  const step = (now) => {
    const k = Math.min(1, (now - t0) / dur);
    const e = 1 - Math.pow(1 - k, 3);
    cam.x = from.x + (target.x - from.x) * e;
    cam.y = from.y + (target.y - from.y) * e;
    cam.z = from.z + (target.z - from.z) * e;
    applyCam();
    camAnimRaf = k < 1 ? requestAnimationFrame(step) : 0;
  };
  camAnimRaf = requestAnimationFrame(step);
}
function setCam(target, animate) {
  if (animate) animateCam(target);
  else { stopCamAnim(); Object.assign(cam, target); applyCam(); }
}

function zoomAt(clientX, clientY, nextZ, animate = false) {
  const r = stageEl.getBoundingClientRect();
  const sx = clientX - r.left;
  const sy = clientY - r.top;
  const z2 = clampZ(nextZ);
  const k = z2 / cam.z;
  camFitted = false;
  setCam({ x: sx - (sx - cam.x) * k, y: sy - (sy - cam.y) * k, z: z2 }, animate);
}
function setZoom(next, animate = true) {
  const r = stageEl.getBoundingClientRect();
  zoomAt(r.left + r.width / 2, r.top + r.height / 2, next, animate);
}

function viewportPad() {
  const narrow = innerWidth <= 680;
  const drawerOpen = !$('#drawer').hidden && !narrow;
  return { t: narrow ? 52 : 70, b: narrow ? 76 : 92, l: narrow ? 20 : 56, r: (narrow ? 20 : 56) + (drawerOpen ? 360 : 0) };
}
function camForBox(box, maxZ = 1) {
  const p = viewportPad();
  const vw = Math.max(80, stageEl.clientWidth - p.l - p.r);
  const vh = Math.max(80, stageEl.clientHeight - p.t - p.b);
  const z = clampZ(Math.min(vw / box.w, vh / box.h, maxZ));
  return { x: p.l + (vw - box.w * z) / 2 - box.x * z, y: p.t + (vh - box.h * z) / 2 - box.y * z, z };
}
function fitAll(animate = true) {
  if (!railEl.children.length || railEl.hidden) return;
  if (document.body.classList.contains('is-web-detail')) {
    const p = viewportPad();
    const vw = Math.max(320, stageEl.clientWidth - p.l - p.r);
    const w = railEl.offsetWidth || 1296;
    const z = clampZ(Math.min(0.86, vw / w));
    setCam({ x: p.l + (vw - w * z) / 2, y: p.t + 16, z }, animate);
    camFitted = true;
    return;
  }
  setCam(camForBox({ x: 0, y: 0, w: railEl.offsetWidth, h: railEl.offsetHeight }, 1), animate);
  camFitted = true;
}
function phoneBox(el) {
  return { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth || 414, h: el.offsetHeight || 868 };
}
function focusScreen(i, animate = true) {
  const el = railEl.children[i];
  if (!el) return;
  curScreenIdx = -1;
  setCam(camForBox(phoneBox(el), 1), animate);
  camFitted = false;
}
function panToScreen(i, animate = true) {
  const el = railEl.children[i];
  if (!el) return;
  const b = phoneBox(el);
  const p = viewportPad();
  const vw = stageEl.clientWidth - p.l - p.r;
  const vh = stageEl.clientHeight - p.t - p.b;
  const z = b.h * cam.z > vh * 1.02 ? camForBox(b, 1).z : cam.z;
  setCam({ x: p.l + vw / 2 - (b.x + b.w / 2) * z, y: p.t + vh / 2 - (b.y + b.h / 2) * z, z }, animate);
  camFitted = false;
}
function isPhoneVisible(el) {
  const b = phoneBox(el);
  const x0 = cam.x + b.x * cam.z;
  const y0 = cam.y + b.y * cam.z;
  return x0 >= 0 && y0 >= 0 && x0 + b.w * cam.z <= stageEl.clientWidth && y0 + b.h * cam.z <= stageEl.clientHeight;
}
function updateCurrentScreen() {
  if (!isRailActive()) return;
  const vp = viewportPad();
  const wx = ((vp.l + (stageEl.clientWidth - vp.r)) / 2 - cam.x) / cam.z;
  const wy = ((vp.t + (stageEl.clientHeight - vp.b)) / 2 - cam.y) / cam.z;
  let best = 0;
  let bestD = Infinity;
  [...railEl.children].forEach((el, i) => {
    const d = Math.hypot(el.offsetLeft + 207 - wx, el.offsetTop + 434 - wy);
    if (d < bestD) { bestD = d; best = i; }
  });
  if (best === curScreenIdx) return;
  curScreenIdx = best;
  [...railEl.children].forEach((el, i) => el.classList.toggle('is-current', i === best));
  const chips = $('#cbChips');
  chips?.querySelectorAll('.cb-chip').forEach((c, i) => c.classList.toggle('is-on', i === best));
  const on = chips?.children[best];
  if (on) {
    const l = on.offsetLeft;
    const r = l + on.offsetWidth;
    if (l < chips.scrollLeft) chips.scrollLeft = l - 6;
    else if (r > chips.scrollLeft + chips.clientWidth) chips.scrollLeft = r - chips.clientWidth + 6;
  }
}

function gridCols(n) {
  if (document.body.classList.contains('is-web-detail')) return 1;
  if (document.body.classList.contains('is-desk-detail')) return Math.min(2, Math.max(1, n));
  if (n <= 5) return n;
  if (n <= 12) return Math.min(6, Math.ceil(n / 2));
  return Math.ceil(Math.sqrt(n * 2));
}
function updateRailLayout(n) {
  railCount = n;
  const isGrid = railLayout === 'grid' && n > 1;
  railEl.classList.toggle('is-grid', isGrid);
  railEl.style.setProperty('--cols', gridCols(n));
  $('#cbLayout')?.querySelectorAll('button').forEach((b) => b.classList.toggle('is-on', b.dataset.l === railLayout));
}

function syncCanvasKey(key, isProject, count) {
  if (key === camKey) return;
  camKey = key;
  curScreenIdx = -1;
  exitLive();
  let saved = null;
  if (isProject) {
    try { saved = JSON.parse(localStorage.getItem(`ab-cam:${key}`) || 'null'); } catch {}
  }
  requestAnimationFrame(() => {
    if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.y) && Number.isFinite(saved.z)) {
      setCam({ x: saved.x, y: saved.y, z: clampZ(saved.z) }, false);
      camFitted = false;
      // Saved camera no longer shows anything (window resized / screens removed) -> refit
      const w = railEl.offsetWidth * cam.z;
      const h = railEl.offsetHeight * cam.z;
      if (cam.x > stageEl.clientWidth - 40 || cam.y > stageEl.clientHeight - 40 || cam.x + w < 40 || cam.y + h < 40) fitAll(false);
    } else if (innerWidth <= 680 && count > 1) {
      focusScreen(0, false);
    } else {
      fitAll(false);
    }
    updateCurrentScreen();
  });
}

let cbSig = '';
function renderCanvasBar(list, isProject) {
  const en = typeof abLang !== 'undefined' && abLang === 'en';
  const notesBy = {};
  if (isProject || canAnnotateView()) for (const f of state.feedback || []) if (!f.resolved) notesBy[f.screen] = (notesBy[f.screen] || 0) + 1;
  const sig = `${en}|${list.map((s) => `${s.name}:${s.title}:${notesBy[s.name] || 0}`).join('|')}`;
  if (sig === cbSig) return;
  cbSig = sig;
  $('#cbChips').innerHTML = list
    .map((s, i) => `<button class="cb-chip${notesBy[s.name] ? ' has-notes' : ''}${i === curScreenIdx ? ' is-on' : ''}" type="button" data-i="${i}" title="${esc(s.title || s.name)}">${pad2(i + 1)}</button>`)
    .join('');
  $('#cbTip').textContent = en ? 'Drag to pan · ⌘/Ctrl + scroll to zoom · Double-click a phone to interact' : '拖拽平移 · ⌘/Ctrl + 滚轮缩放 · 双击手机可交互';
  $('#cbFitTxt').textContent = en ? 'Fit' : '适应';
}
$('#cbChips').addEventListener('click', (e) => {
  const b = e.target.closest('.cb-chip');
  if (b) focusScreen(Number(b.dataset.i));
});
$('#cbPrev').addEventListener('click', () => panToScreen(Math.max(0, (curScreenIdx < 0 ? 0 : curScreenIdx) - 1)));
$('#cbNext').addEventListener('click', () => panToScreen(Math.min(railCount - 1, (curScreenIdx < 0 ? 0 : curScreenIdx) + 1)));
$('#cbFit').addEventListener('click', () => fitAll(true));
$('#cbLayout').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-l]');
  if (!b || b.dataset.l === railLayout) return;
  railLayout = b.dataset.l;
  localStorage.setItem('ab-rail-layout', railLayout);
  updateRailLayout(railCount);
  requestAnimationFrame(() => fitAll(true));
});

/* zoom controls + menu */
$('#zoomIn').addEventListener('click', () => setZoom(cam.z * 1.25));
$('#zoomOut').addEventListener('click', () => setZoom(cam.z / 1.25));
$('#zoomVal').addEventListener('click', (e) => {
  e.stopPropagation();
  $('#zoomMenu').hidden = !$('#zoomMenu').hidden;
});
$('#zoomMenu').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-zm]');
  if (!b) return;
  $('#zoomMenu').hidden = true;
  const v = b.dataset.zm;
  if (v === 'fit') fitAll(true);
  else if (v === 'focus') focusScreen(Math.max(0, curScreenIdx));
  else setZoom(Number(v));
});
document.addEventListener('click', (e) => {
  if (!$('#zoomMenu').hidden && !e.target.closest('#zoomWrap')) $('#zoomMenu').hidden = true;
});
window.addEventListener('resize', () => {
  if (!isRailActive()) return;
  if (camFitted) {
    if (innerWidth <= 680 && railCount > 1) focusScreen(Math.max(0, curScreenIdx), false);
    else fitAll(false);
  } else applyCam();
});

/* live (interactive) phone: double-click a phone to click / scroll inside it, Esc or click outside to leave */
function setLive(el, silent = false) {
  if (!el || !el.querySelector('.bezel iframe')) return;
  if (commenting) setCommenting(false);
  railEl.querySelectorAll('.phone.is-live').forEach((p) => p !== el && p.classList.remove('is-live'));
  el.classList.add('is-live');
  const en = typeof abLang !== 'undefined' && abLang === 'en';
  const btn = el.querySelector('.cap-live');
  if (btn) btn.textContent = en ? 'Exit' : '退出交互';
  if (!silent) toast(en ? 'Interactive mode · click & scroll inside the page · Esc to exit' : '交互模式：可直接点击、滚动页面 · Esc 退出');
}
function exitLive() {
  const en = typeof abLang !== 'undefined' && abLang === 'en';
  railEl.querySelectorAll('.phone.is-live').forEach((p) => {
    p.classList.remove('is-live');
    const btn = p.querySelector('.cap-live');
    if (btn) btn.textContent = en ? 'Interact' : '交互';
  });
}
const hasLive = () => Boolean(railEl.querySelector('.phone.is-live'));

/* pointer / wheel / keyboard input */
(() => {
  let panning = false;
  let moved = false;
  let spaceHeld = false;
  let startX = 0;
  let startY = 0;
  let camX0 = 0;
  let camY0 = 0;
  let lastX = 0;
  let lastY = 0;
  let lastT = 0;
  let velX = 0;
  let velY = 0;
  let downTarget = null;
  let lastTap = { t: 0, el: null };
  const touches = new Map();
  let pinch = null;

  const startInertia = () => {
    stopCamAnim();
    if (Math.abs(velX) < 0.6 && Math.abs(velY) < 0.6) return;
    const step = () => {
      velX *= 0.92;
      velY *= 0.92;
      if (Math.abs(velX) < 0.3 && Math.abs(velY) < 0.3) { camAnimRaf = 0; return; }
      cam.x += velX;
      cam.y += velY;
      applyCam();
      camAnimRaf = requestAnimationFrame(step);
    };
    camAnimRaf = requestAnimationFrame(step);
  };

  stageEl.addEventListener('pointerdown', (e) => {
    if (!isRailActive()) return;
    if (e.pointerType === 'touch') {
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (touches.size === 2) {
        const [a, b] = [...touches.values()];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: cam.z, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, cx: cam.x, cy: cam.y };
        panning = false;
        return;
      }
    }
    const isMiddle = e.button === 1;
    const isLeft = e.button === 0;
    if (!isMiddle && !isLeft) return;
    if (!isMiddle && !spaceHeld && e.target.closest('button, a, input, textarea, select, .composer, .pin-pop, .cap .num, .cap .ttl')) return;
    stopCamAnim();
    panning = true;
    moved = false;
    downTarget = e.target;
    startX = lastX = e.clientX;
    startY = lastY = e.clientY;
    lastT = performance.now();
    velX = velY = 0;
    camX0 = cam.x;
    camY0 = cam.y;
    try { stageEl.setPointerCapture(e.pointerId); } catch {}
    e.preventDefault();
  });

  window.addEventListener('pointermove', (e) => {
    if (pinch && touches.has(e.pointerId)) {
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const [a, b] = [...touches.values()];
      if (!b) return;
      const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const r = stageEl.getBoundingClientRect();
      const z2 = clampZ(pinch.z * (d / pinch.d));
      const k = z2 / pinch.z;
      const sx = pinch.mx - r.left;
      const sy = pinch.my - r.top;
      cam.z = z2;
      cam.x = sx - (sx - pinch.cx) * k + (mx - pinch.mx);
      cam.y = sy - (sy - pinch.cy) * k + (my - pinch.my);
      camFitted = false;
      applyCam();
      return;
    }
    if (!panning) return;
    const now = performance.now();
    const dt = Math.max(1, now - lastT);
    velX = (e.clientX - lastX) * (16 / dt);
    velY = (e.clientY - lastY) * (16 / dt);
    lastX = e.clientX;
    lastY = e.clientY;
    lastT = now;
    if (!moved && Math.hypot(e.clientX - startX, e.clientY - startY) > 3) {
      moved = true;
      document.body.classList.add('is-panning');
    }
    if (!moved) return;
    cam.x = camX0 + (e.clientX - startX);
    cam.y = camY0 + (e.clientY - startY);
    camFitted = false;
    applyCam();
  });

  const endPan = (e) => {
    if (e && touches.has(e.pointerId)) {
      touches.delete(e.pointerId);
      if (touches.size < 2) pinch = null;
    }
    if (!panning) return;
    panning = false;
    document.body.classList.remove('is-panning');
    if (moved) { startInertia(); return; }
    // plain click / tap on the canvas
    const phone = downTarget?.closest?.('.phone');
    const now = performance.now();
    if (phone && lastTap.el === phone && now - lastTap.t < 340) {
      lastTap = { t: 0, el: null };
      if (!commenting) setLive(phone);
      return;
    }
    lastTap = { t: now, el: phone };
    if (hasLive() && !downTarget?.closest?.('.phone.is-live')) exitLive();
    if (pinPopId && !downTarget?.closest?.('.c-pin, .pin-pop')) closePinPop();
    if (!commenting && !hasLive() && !downTarget?.closest?.('.cap button, .c-pin, .pin-pop')) {
      if (phone) toggleSelectScreen(phone.dataset.name, Boolean(e?.shiftKey || e?.metaKey || e?.ctrlKey));
      else if (downTarget === stageEl || downTarget === railEl) clearSelectedScreens();
    }
  };
  $('#selCopyBtn')?.addEventListener('click', copySelectedScreens);
  $('#selAllBtn')?.addEventListener('click', () => {
    const phones = [...railEl.querySelectorAll('.phone')];
    if (selectedScreens.size === phones.length) selectedScreens.clear();
    else phones.forEach((p) => selectedScreens.add(p.dataset.name));
    syncSelectionUI();
  });
  $('#selClearBtn')?.addEventListener('click', clearSelectedScreens);
  window.addEventListener('pointerup', endPan);
  window.addEventListener('pointercancel', endPan);
  window.addEventListener('blur', () => {
    spaceHeld = false;
    document.body.classList.remove('is-space-pan');
    endPan();
  });

  const wheelPan = (dx, dy, shift) => {
    const fitsY = railEl.offsetHeight * cam.z <= stageEl.clientHeight;
    if (shift) { cam.x -= dy || dx; }
    else if (railLayout === 'row' && Math.abs(dx) < 1 && fitsY) { cam.x -= dy; }
    else { cam.x -= dx; cam.y -= dy; }
    camFitted = false;
    applyCam();
  };
  const wheelZoomFactor = (dy) => Math.exp(-Math.max(-60, Math.min(60, dy)) * 0.01);

  stageEl.addEventListener('wheel', (e) => {
    if (!isRailActive()) return;
    e.preventDefault();
    stopCamAnim();
    const mul = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? stageEl.clientHeight : 1;
    if (e.ctrlKey || e.metaKey) {
      zoomAt(e.clientX, e.clientY, cam.z * wheelZoomFactor(e.deltaY * mul));
      return;
    }
    wheelPan(e.deltaX * mul, e.deltaY * mul, e.shiftKey);
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    if (!isRailActive()) return;
    const typing = e.target.closest?.('input,textarea,select,[contenteditable]');
    if (e.code === 'Space' && !typing) {
      if (!spaceHeld) { spaceHeld = true; document.body.classList.add('is-space-pan'); }
      e.preventDefault();
      return;
    }
    if (typing) return;
    if (e.key === 'Escape' && pinPopId) { closePinPop(); e.stopImmediatePropagation(); return; }
    if (e.key === 'Escape' && hasLive()) { exitLive(); e.stopImmediatePropagation(); return; }
    if (e.shiftKey && e.code === 'Digit1') { e.preventDefault(); fitAll(true); return; }
    if (e.shiftKey && e.code === 'Digit2') { e.preventDefault(); focusScreen(Math.max(0, curScreenIdx)); return; }
    if (e.shiftKey && e.code === 'Digit0') { e.preventDefault(); setZoom(1); return; }
    if (!e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey) {
      if (e.key >= '1' && e.key <= '9') {
        const idx = Number(e.key) - 1;
        if (idx < railCount) { e.preventDefault(); focusScreen(idx, true); return; }
      }
      if (e.key === 'f' || e.key === 'F') { e.preventDefault(); focusScreen(Math.max(0, curScreenIdx), true); return; }
      if (e.key === 'g' || e.key === 'G') {
        e.preventDefault();
        railLayout = railLayout === 'grid' ? 'row' : 'grid';
        localStorage.setItem('ab-rail-layout', railLayout);
        updateRailLayout(railCount);
        requestAnimationFrame(() => fitAll(true));
        return;
      }
    }
    if (e.key === '=' || e.key === '+') { e.preventDefault(); setZoom(cam.z * 1.25); return; }
    if (e.key === '-' || e.key === '_') { e.preventDefault(); setZoom(cam.z / 1.25); return; }
    if (!e.metaKey && !e.ctrlKey && !e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault();
      const cur = curScreenIdx < 0 ? 0 : curScreenIdx;
      panToScreen(Math.max(0, Math.min(railCount - 1, cur + (e.key === 'ArrowRight' ? 1 : -1))));
    }
  }, true);
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') { spaceHeld = false; document.body.classList.remove('is-space-pan'); }
  });

  // Events forwarded from inside phone iframes (only reachable in live / annotate mode)
  window.addEventListener('message', (e) => {
    if (e.origin !== location.origin && e.origin !== 'null') return;
    const d = e.data || {};
    const entry = frameEntryBySource(e.source);
    if (!entry) return;
    if (d.__ab === 'esc') {
      if (pinPopId) closePinPop();
      else if (pending) closeComposer();
      else if (hasLive()) exitLive();
      else if (commenting) setCommenting(false);
      return;
    }
    if (!isRailActive()) return;
    if (d.__ab === 'canvas-wheel') {
      stopCamAnim();
      if (d.zoom) {
        const ir = entry[1].iframe.getBoundingClientRect();
        const iw = entry[1].iframe.clientWidth || 390;
        const ih = entry[1].iframe.clientHeight || 844;
        const s = ir.width / iw;
        zoomAt(ir.left + (Number(d.x) || iw / 2) * s, ir.top + (Number(d.y) || ih / 2) * s, cam.z * wheelZoomFactor(Number(d.dy) || 0));
      } else {
        wheelPan(Number(d.dx) || 0, Number(d.dy) || 0, false);
      }
    } else if (d.__ab === 'space') {
      spaceHeld = !!d.down;
      document.body.classList.toggle('is-space-pan', spaceHeld);
    }
  });
})();

/* ---------- annotate mode ---------- */
function setCommenting(on) {
  commenting = on;
  if (on) { exitLive(); closePinPop(); }
  document.body.classList.toggle('commenting', on);
  $('#commentBtn').setAttribute('aria-pressed', String(on));
  const en = typeof abLang !== 'undefined' && abLang === 'en';
  $('#hint').textContent = en
    ? 'Click an element or drag to box a region · Space + drag to pan · Esc to exit'
    : '点选元素或按住拖框选区 · 空格 + 拖动平移 · Esc 退出';
  $('#hint').hidden = !on;
  if (!on && pending) closeComposer();
  syncAll();
}
$('#commentBtn').addEventListener('click', () => setCommenting(!commenting));

window.addEventListener('message', (e) => {
  if (e.origin !== location.origin && e.origin !== 'null') return;
  const d = e.data || {};
  if (!canAnnotateView()) return;
  const entry = frameEntryBySource(e.source);
  if (!entry) return;
  if (d.__ab === 'ready') {
    syncFrame(entry[0]);
  } else if (d.__ab === 'pin-rects') {
    renderFramePins(entry[1], d.rects);
  } else if (d.__ab === 'pick') {
    closePinPop();
    const screenName = entry[1].screenName || entry[0].split(':').slice(2).join(':');
    openComposer({
      screen: screenName,
      selector: d.selector || null,
      target: d.target || '整屏',
      snippet: d.snippet || '',
      chain: Array.isArray(d.chain) ? d.chain.slice(0, 5) : [],
      rect: d.rect || null,
      box: d.box || null,
    });
    // Gently zoom in if user picked an element while zoomed far out
    if (cam.z < 0.62 && innerWidth > 680) {
      const el = entry[1].el;
      const b = phoneBox(el);
      const p = viewportPad();
      const vw = stageEl.clientWidth - p.l - p.r;
      const vh = stageEl.clientHeight - p.t - p.b;
      const targetZ = Math.min(0.78, Math.max(cam.z, (vh * 0.9) / b.h));
      const tx = p.l + Math.max(24, (vw - b.w * targetZ - 380) / 2) - b.x * targetZ;
      const ty = p.t + (vh - b.h * targetZ) / 2 - b.y * targetZ;
      setCam({ x: tx, y: ty, z: targetZ }, true);
    }
  } else if (d.__ab === 'pin-click') {
    openPinPop(Number(d.id));
  }
});

const QUICK_ZH = [
  ['改颜色', '把颜色改成 '],
  ['调间距', '间距调整为 '],
  ['改字号', '字号改为 '],
  ['换文案', '文案改成「」'],
  ['对齐', '对齐方式改为 '],
  ['圆角', '圆角改为 '],
  ['删掉它', '删除这个元素'],
];
const QUICK_EN = [
  ['Color', 'Change the color to '],
  ['Spacing', 'Adjust spacing to '],
  ['Font size', 'Change font size to '],
  ['Copy', 'Change the text to ""'],
  ['Align', 'Align it '],
  ['Radius', 'Corner radius → '],
  ['Remove', 'Remove this element'],
];

function setComposerTarget(i) {
  if (!pending) return;
  const it = pending.chain?.[i];
  if (it) {
    pending.chainIdx = i;
    pending.selector = it.selector;
    pending.target = it.target;
    pending.snippet = it.snippet;
    frameByScreen(pending.screen)?.iframe?.contentWindow?.postMessage({ __ab: 'select', selector: it.selector }, '*');
  }
  renderComposerHead();
}
function renderComposerHead() {
  const en = typeof abLang !== 'undefined' && abLang === 'en';
  const title = activeScreensList().find((s) => s.name === pending.screen)?.title || pending.screen;
  const tgt = pending.selector ? pending.target : pending.box ? pending.target : en ? 'Whole screen' : '整屏';
  $('#cScreen').innerHTML = `<b>${esc(title)}</b> · ${esc(tgt)}`;
  const chain = pending.chain || [];
  $('#cChain').innerHTML = chain.length > 1
    ? chain
        .map((c, i) => `<button class="cc-chip${i === (pending.chainIdx || 0) ? ' is-on' : ''}" type="button" data-ci="${i}" title="${esc(c.target)}">${i === 0 ? '' : '↑ '}${esc(c.short || c.target)}</button>`)
        .join('')
    : '';
}
$('#cChain').addEventListener('click', (e) => {
  const b = e.target.closest('.cc-chip');
  if (b) { setComposerTarget(Number(b.dataset.ci)); $('#cText').focus(); }
});
$('#cQuick').addEventListener('click', (e) => {
  const b = e.target.closest('.cq-chip');
  if (!b) return;
  const ta = $('#cText');
  const ins = b.dataset.ins || '';
  const s = ta.selectionStart ?? ta.value.length;
  const pre = ta.value.slice(0, s);
  const glue = pre && !/\s$/.test(pre) ? '；' : '';
  ta.value = pre + glue + ins + ta.value.slice(ta.selectionEnd ?? s);
  const caret = (pre + glue + ins).length - (ins.endsWith('」') || ins.endsWith('"') ? 1 : 0);
  ta.focus();
  ta.setSelectionRange(caret, caret);
});

function openComposer(p) {
  if (!state) return;
  const en = typeof abLang !== 'undefined' && abLang === 'en';
  pending = { ...p, chainIdx: 0 };
  renderComposerHead();
  $('#cQuick').innerHTML = (en ? QUICK_EN : QUICK_ZH)
    .map(([l, ins]) => `<button class="cq-chip" type="button" data-ins="${esc(ins)}">${esc(l)}</button>`)
    .join('');
  $('#cText').placeholder = en ? 'What should change here?' : '这里要怎么改？例如：按钮改成深色实心胶囊，字号 15px';
  $('#cText').value = '';
  $('#composer').hidden = false;
  positionComposer();
  requestAnimationFrame(() => $('#cText').focus());
}
function positionComposer() {
  const box = $('#composer');
  if (!pending || box.hidden) return;
  box.classList.add('is-anchored');
  if (innerWidth <= 680) return;
  const f = frameByScreen(pending.screen);
  if (!f) return;
  const pr = f.el.querySelector('.bezel').getBoundingClientRect();
  let er = pr;
  if (pending.rect && f.iframe) {
    const ir = f.iframe.getBoundingClientRect();
    const s = ir.width / 390;
    er = { left: ir.left + pending.rect.x * s, top: ir.top + pending.rect.y * s, right: ir.left + (pending.rect.x + pending.rect.w) * s, bottom: ir.top + (pending.rect.y + pending.rect.h) * s };
  }
  const W = box.offsetWidth || 360;
  const H = box.offsetHeight || 220;
  const topMin = stageEl.getBoundingClientRect().top + 10;
  const rightLimit = innerWidth - 12 - (!$('#drawer').hidden ? 360 : 0);
  let x = pr.right + 16;
  let y = er.top - 14;
  if (x + W > rightLimit) x = pr.left - 16 - W;
  if (x < 12) {
    x = Math.max(12, Math.min(rightLimit - W, er.left));
    y = er.bottom + 10;
    if (y + H > innerHeight - 12) y = er.top - H - 10;
  }
  y = Math.max(topMin, Math.min(innerHeight - H - 12, y));
  box.style.left = `${Math.round(x)}px`;
  box.style.top = `${Math.round(y)}px`;
}
function closeComposer() {
  if (pending) frameByScreen(pending.screen)?.iframe?.contentWindow?.postMessage({ __ab: 'select', selector: null, box: null }, '*');
  $('#composer').hidden = true;
  pending = null;
}
async function sendComment() {
  const text = $('#cText').value.trim();
  if (!text || !pending) return;
  const { screen, selector, target, snippet, box } = pending;
  const btn = $('#cSend');
  btn.disabled = true;
  try {
    if (IS_PUBLIC_DEMO) {
      const list = loadCloudFeedback();
      const id = list.reduce((m, x) => Math.max(m, Number(x.id) || 0), 0) + 1;
      list.push({ id, created: new Date().toISOString(), resolved: false, screen, selector: selector || null, target: target || '整屏', snippet: snippet || '', ...(box ? { box } : {}), text });
      saveCloudFeedback(list);
      closeComposer();
      render();
      toast(abLang === 'en' ? 'Note saved · click "Copy for Agent" in Feedback to send to your AI' : '已记录 · 可继续批注，或在「反馈」中一键复制给 Agent');
      return;
    }
    const r = await fetch('/api/feedback', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ screen, selector, target, snippet, ...(box ? { box } : {}), text }) });
    if (!r.ok) throw new Error(String(r.status));
    closeComposer();
    toast(abLang === 'en' ? 'Note saved · keep clicking to add more, or tell your Agent "call get_feedback"' : '已记录 · 可继续点选下一处，或对 Agent 说「调用 get_feedback 处理批注」');
    load();
  } catch {
    toast(abLang === 'en' ? 'Save failed, please retry' : '保存失败，请重试');
  } finally {
    btn.disabled = false;
  }
}
$('#cSend').addEventListener('click', sendComment);
$('#cCancel').addEventListener('click', closeComposer);
$('#cClose').addEventListener('click', closeComposer);
$('#cText').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
    e.preventDefault();
    sendComment();
  }
});

/* ---------- inline pin popover (#pinPop) ---------- */
function openPinPop(id) {
  const fb = state?.feedback?.find((x) => x.id === Number(id));
  if (!fb) { closePinPop(); return; }
  pinPopId = fb.id;
  pinPopEditing = false;
  renderPinPop();
  $('#pinPop').hidden = false;
  syncPinActiveState();
  const f = frameByScreen(fb.screen);
  if (f?.iframe?.contentWindow) {
    f.iframe.contentWindow.postMessage({ __ab: 'select', selector: fb.selector || null, box: fb.box || null }, '*');
  }
  requestAnimationFrame(positionPinPop);
}
function closePinPop() {
  if (!pinPopId) return;
  const fb = state?.feedback?.find((x) => x.id === pinPopId);
  if (fb) frameByScreen(fb.screen)?.iframe?.contentWindow?.postMessage({ __ab: 'select', selector: null, box: null }, '*');
  pinPopId = 0;
  pinPopEditing = false;
  if ($('#pinPop')) $('#pinPop').hidden = true;
  syncPinActiveState();
}
function syncPinActiveState() {
  railEl.querySelectorAll('.c-pin, .c-box').forEach((n) => n.classList.toggle('is-active', Number(n.dataset.pid) === pinPopId));
}
function renderPinPop() {
  const fb = state?.feedback?.find((x) => x.id === pinPopId);
  if (!fb) { closePinPop(); return; }
  const en = typeof abLang !== 'undefined' && abLang === 'en';
  const title = activeScreensList().find((s) => s.name === fb.screen)?.title || fb.screen;
  $('#ppId').textContent = fb.id;
  $('#ppMeta').textContent = `${title}${fb.box ? (en ? ' · Region' : ' · 框选区域') : fb.selector ? '' : (en ? ' · Whole screen' : ' · 整屏')}`;
  const tgt = $('#ppTarget');
  if (fb.selector || fb.box) {
    tgt.textContent = fb.target || fb.selector || '';
    tgt.hidden = false;
  } else {
    tgt.hidden = true;
  }
  const body = $('#ppBody');
  const edit = $('#ppEdit');
  if (pinPopEditing) {
    body.hidden = true;
    edit.hidden = false;
    edit.value = fb.text;
    $('#ppActs').innerHTML = `<button type="button" data-ppa="cancel">${en ? 'Cancel' : '取消'}</button><button type="button" class="is-primary" data-ppa="save">${en ? 'Save' : '保存'}</button>`;
    requestAnimationFrame(() => edit.focus());
  } else {
    body.hidden = false;
    body.textContent = fb.text;
    edit.hidden = true;
    $('#ppActs').innerHTML = `<button type="button" data-ppa="list">${en ? 'All notes' : '全部批注'}</button><span class="pp-spacer"></span><button type="button" data-ppa="edit">${en ? 'Edit' : '编辑'}</button><button type="button" class="is-danger" data-ppa="delete">${en ? 'Delete' : '删除'}</button>${fb.resolved ? '' : `<button type="button" class="is-primary" data-ppa="resolve">${en ? 'Done' : '完成'}</button>`}`;
  }
}
function positionPinPop() {
  const box = $('#pinPop');
  if (!pinPopId || !box || box.hidden) return;
  const pin = railEl.querySelector(`.c-pin[data-pid="${pinPopId}"]`);
  const fb = state?.feedback?.find((x) => x.id === pinPopId);
  const f = fb ? frameByScreen(fb.screen) : null;
  const anchor = pin ? pin.getBoundingClientRect() : f ? f.el.querySelector('.bezel').getBoundingClientRect() : null;
  if (!anchor) return;
  const W = box.offsetWidth || 304;
  const H = box.offsetHeight || 170;
  const topMin = stageEl.getBoundingClientRect().top + 10;
  const rightLimit = innerWidth - 12 - (!$('#drawer').hidden ? 360 : 0);
  let x = anchor.right + 12;
  let y = anchor.top - 12;
  if (x + W > rightLimit) x = anchor.left - 12 - W;
  if (x < 12) {
    x = Math.max(12, Math.min(rightLimit - W, anchor.left - W / 2));
    y = anchor.bottom + 12;
  }
  y = Math.max(topMin, Math.min(innerHeight - H - 12, y));
  box.style.left = `${Math.round(x)}px`;
  box.style.top = `${Math.round(y)}px`;
}
$('#ppClose')?.addEventListener('click', closePinPop);
$('#ppActs')?.addEventListener('click', async (e) => {
  const b = e.target.closest('button[data-ppa]');
  if (!b || !pinPopId) return;
  const id = pinPopId;
  const act = b.dataset.ppa;
  if (act === 'edit') { pinPopEditing = true; renderPinPop(); return; }
  if (act === 'cancel') { pinPopEditing = false; renderPinPop(); return; }
  if (act === 'list') {
    const fb = state?.feedback?.find((x) => x.id === id);
    closePinPop();
    if (fb) {
      fbTab = fb.resolved ? 'done' : 'open';
      setDrawer(true);
      renderFeedback();
      highlightFeedbackItem(fb.id);
    }
    return;
  }
  if (act === 'save') {
    const text = $('#ppEdit')?.value.trim();
    if (!text) return;
    if (IS_PUBLIC_DEMO) {
      const list = loadCloudFeedback();
      const it = list.find((x) => x.id === id);
      if (it) it.text = text;
      saveCloudFeedback(list);
      pinPopEditing = false;
      render();
      renderPinPop();
      return;
    }
    await fetch(`/api/feedback/${id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text }) });
    pinPopEditing = false;
    await load();
    renderPinPop();
    return;
  }
  if (act === 'resolve') {
    if (IS_PUBLIC_DEMO) {
      const list = loadCloudFeedback();
      const it = list.find((x) => x.id === id);
      if (it) it.resolved = true;
      saveCloudFeedback(list);
      closePinPop();
      render();
      return;
    }
    await fetch(`/api/feedback/${id}/resolve`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
    closePinPop();
    load();
    return;
  }
  if (act === 'delete') {
    if (IS_PUBLIC_DEMO) {
      saveCloudFeedback(loadCloudFeedback().filter((x) => x.id !== id));
      closePinPop();
      render();
      return;
    }
    await fetch(`/api/feedback/${id}`, { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: '{}' });
    closePinPop();
    load();
  }
});
$('#ppEdit')?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); $('#ppActs button[data-ppa="save"]')?.click(); }
  if (e.key === 'Escape') { e.stopPropagation(); pinPopEditing = false; renderPinPop(); }
});

/* ---------- feedback drawer ---------- */
let fbTab = 'open';
let fbEditing = 0;
function renderFeedback() {
  const en = typeof abLang !== 'undefined' && abLang === 'en';
  const open = state.feedback.filter((f) => !f.resolved);
  const done = state.feedback.filter((f) => f.resolved);
  const c = $('#fbCount');
  c.textContent = open.length;
  c.classList.toggle('has', open.length > 0);
  $('#fbTabOpen').textContent = open.length;
  $('#fbTabDone').textContent = done.length;
  $('#fbTabs').querySelectorAll('button').forEach((b) => b.classList.toggle('is-on', b.dataset.t === fbTab));
  const tabLbls = $('#fbTabs').querySelectorAll('.fb-tab-lbl');
  if (tabLbls[0]) tabLbls[0].textContent = en ? 'Open' : '待处理';
  if (tabLbls[1]) tabLbls[1].textContent = en ? 'Resolved' : '已完成';
  $('#fbCopyAll').textContent = en ? 'Copy for Agent' : '复制给 Agent';
  $('#fbCopyAll').hidden = open.length === 0;
  const titleOf = (n) => activeScreensList().find((s) => s.name === n)?.title || n;
  const list = (fbTab === 'open' ? open : done).sort((a, b) => b.id - a.id);
  $('#fbList').innerHTML = list.length
    ? list.map((f) => `<li class="fb${f.resolved ? ' is-done' : ''}" data-fid="${f.id}">
        <div class="fb-top"><span class="fb-id">${f.id}</span><span>${esc(titleOf(f.screen))}</span>${f.box ? `<span>· ${en ? 'Region' : '框选区域'}</span>` : f.selector ? '' : `<span>· ${en ? 'Whole screen' : '整屏'}</span>`}</div>
        ${f.selector || f.box ? `<div class="fb-target" title="${esc(f.selector || f.target)}">${esc(f.target)}</div>` : ''}
        ${fbEditing === f.id
          ? `<textarea class="fb-edit" data-edit="${f.id}">${esc(f.text)}</textarea>`
          : `<div class="fb-text">${esc(f.text)}</div>`}
        ${f.note ? `<div class="fb-note">Agent: ${esc(f.note)}</div>` : ''}
        <div class="fb-acts">${fbEditing === f.id
          ? `<button data-act="cancel-edit" data-id="${f.id}">${en ? 'Cancel' : '取消'}</button><button data-act="save-edit" data-id="${f.id}">${en ? 'Save' : '保存'}</button>`
          : `${f.resolved ? '' : `<button data-act="edit" data-id="${f.id}">${en ? 'Edit' : '编辑'}</button><button data-act="resolve" data-id="${f.id}">${en ? 'Mark Done' : '标记完成'}</button>`}<button data-act="delete" data-id="${f.id}">${en ? 'Delete' : '删除'}</button>`}</div>
      </li>`).join('')
    : fbTab === 'open'
      ? (en
          ? '<li class="fb-empty">No open notes. Turn on Annotate (C) and click any element on a screen.</li>'
          : '<li class="fb-empty">暂无待处理批注。按 C 打开「批注」，点选手机里的任意元素即可留言。</li>')
      : `<li class="fb-empty">${en ? 'Nothing resolved yet.' : '还没有已完成的批注。'}</li>`;
  if (fbEditing) requestAnimationFrame(() => $(`.fb-edit[data-edit="${fbEditing}"]`)?.focus());
}
function highlightFeedbackItem(id) {
  requestAnimationFrame(() => {
    const li = $(`#fbList .fb[data-fid="${id}"]`);
    if (!li) return;
    $('#fbList').querySelectorAll('.fb.is-focus').forEach((n) => n.classList.remove('is-focus'));
    li.classList.add('is-focus');
    li.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
}
function focusFeedback(fb) {
  const idx = [...railEl.children].findIndex((el) => el.dataset.name === fb.screen);
  if (idx < 0) return;
  focusScreen(idx, true);
  if (fb.selector || fb.box) {
    setTimeout(() => frameByScreen(fb.screen)?.iframe?.contentWindow?.postMessage({ __ab: 'flash', selector: fb.selector || null, box: fb.box || null }, '*'), 360);
  }
}
$('#fbTabs').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-t]');
  if (!b) return;
  fbTab = b.dataset.t;
  fbEditing = 0;
  renderFeedback();
});
$('#fbList').addEventListener('click', async (e) => {
  const b = e.target.closest('button[data-act]');
  if (!b) {
    if (e.target.closest('textarea')) return;
    const li = e.target.closest('.fb[data-fid]');
    const fb = li && state.feedback.find((x) => x.id === Number(li.dataset.fid));
    if (fb) { highlightFeedbackItem(fb.id); focusFeedback(fb); }
    return;
  }
  const id = Number(b.dataset.id);
  const act = b.dataset.act;
  if (act === 'edit') { fbEditing = id; renderFeedback(); return; }
  if (act === 'cancel-edit') { fbEditing = 0; renderFeedback(); return; }
  if (act === 'save-edit') {
    const text = $(`.fb-edit[data-edit="${id}"]`)?.value.trim();
    if (!text) return;
    if (IS_PUBLIC_DEMO) {
      const list = loadCloudFeedback();
      const it = list.find((x) => x.id === id);
      if (it) it.text = text;
      saveCloudFeedback(list);
      fbEditing = 0;
      render();
      return;
    }
    await fetch(`/api/feedback/${id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text }) });
    fbEditing = 0;
  } else if (act === 'resolve') {
    if (IS_PUBLIC_DEMO) {
      const list = loadCloudFeedback();
      const it = list.find((x) => x.id === id);
      if (it) it.resolved = true;
      saveCloudFeedback(list);
      render();
      return;
    }
    await fetch(`/api/feedback/${id}/resolve`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
  } else if (act === 'delete') {
    if (IS_PUBLIC_DEMO) {
      saveCloudFeedback(loadCloudFeedback().filter((x) => x.id !== id));
      render();
      return;
    }
    await fetch(`/api/feedback/${id}`, { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: '{}' });
  }
  load();
});
$('#fbList').addEventListener('keydown', (e) => {
  const ta = e.target.closest('.fb-edit');
  if (!ta) return;
  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); $(`button[data-act="save-edit"][data-id="${ta.dataset.edit}"]`)?.click(); }
  if (e.key === 'Escape') { e.stopPropagation(); fbEditing = 0; renderFeedback(); }
});
$('#fbCopyAll').addEventListener('click', async () => {
  const en = typeof abLang !== 'undefined' && abLang === 'en';
  const open = state.feedback.filter((f) => !f.resolved).sort((a, b) => a.id - b.id);
  if (!open.length) return;
  const titleOf = (n) => activeScreensList().find((s) => s.name === n)?.title || n;
  const lines = open.map((f) => {
    const loc = f.box
      ? `${en ? 'Region' : '框选区域'} (${f.box.x},${f.box.y} ${f.box.w}×${f.box.h})`
      : f.selector
        ? `${en ? 'Target' : '目标'}：${f.target}（${f.selector}）`
        : en ? 'Whole screen' : '整屏';
    return `#${f.id} [${titleOf(f.screen)} · ${f.screen}] ${loc}\n   → ${f.text}`;
  });
  const txt = en
    ? `Please resolve these ScreenBench annotations (${open.length}). Edit design/<screen>.html accordingly, then call resolve_feedback for each id:\n\n${lines.join('\n')}`
    : `请处理以下 ScreenBench 批注（共 ${open.length} 条），修改对应 design/<屏幕>.html，完成后逐条调用 resolve_feedback 标记：\n\n${lines.join('\n')}`;
  try { await navigator.clipboard.writeText(txt); toast(en ? 'Copied — paste it to your Agent' : '已复制，直接粘贴给 Agent 即可'); } catch { toast(en ? 'Copy failed' : '复制失败'); }
});
function setDrawer(open) {
  $('#drawer').hidden = !open;
  document.body.classList.toggle('drawer-open', open);
  $('#fbBtn').setAttribute('aria-expanded', String(open));
  if (!open) fbEditing = 0;
}
$('#fbBtn').addEventListener('click', () => setDrawer($('#drawer').hidden));
$('#drawerClose').addEventListener('click', () => setDrawer(false));

/* ---------- multi-project workspace switcher ---------- */
function shortenDir(d) {
  const s = String(d || '');
  return s.replace(/^\/Users\/[^/]+/, '~').replace(/^\/home\/[^/]+/, '~');
}

function renderProjectPop() {
  const listEl = $('#projList');
  if (!listEl || !state) return;
  const en = typeof abLang !== 'undefined' && abLang === 'en';

  if (IS_PUBLIC_DEMO) {
    const maxP = cloudMaxProjects || (proUnlocked ? 20 : 1);
    if ($('#projPopTitle')) {
      $('#projPopTitle').textContent = en
        ? `Cloud Projects (${cloudProjects.length} / ${maxP})`
        : `云端项目（${cloudProjects.length} / ${maxP}）`;
    }
    if ($('#projPopNewBtn')) $('#projPopNewBtn').hidden = true;
    if ($('#projRenameBtn')) {
      $('#projRenameBtn').hidden = proUnlocked;
      if (!proUnlocked) {
        $('#projRenameBtn').textContent = en ? 'Upgrade Pro (20) →' : '扩容至 20 个 →';
      }
    }
    if ($('#projPopDir')) {
      $('#projPopDir').textContent = proUnlocked
        ? (en ? 'Pro Cloud Workspace' : 'Pro 云空间（最多 20 个）')
        : (en ? 'Free Cloud (1 project)' : '免费云空间（限 1 个项目）');
    }
    listEl.innerHTML = cloudProjects
      .map((p) => {
        const isAct = cloudActiveProject?.slug === p.slug;
        const stObj = state.styles?.find((s) => s.id === p.style);
        const stLabel = en ? (stObj?.en || p.style) : (stObj?.name || p.style);
        const swatch = stObj?.swatch || [];
        return `<div class="proj-item${isAct ? ' is-active' : ''}" data-cloud-slug="${esc(p.slug)}">
        <div class="proj-item-main">
          <div class="proj-item-top">
            <span class="sw">${swatch.slice(0, 3).map((c) => `<i style="background:${safeCssColor(c)}"></i>`).join('')}</span>
            <b>${esc(p.name)}</b>
            ${isAct ? `<span class="proj-active-tag">${en ? 'Active' : '当前'}</span>` : ''}
          </div>
          <div class="proj-item-sub">
            <span>${Number(p.screenCount || 0)} ${en ? 'screens' : '屏'} · ${esc(stLabel)}</span>
          </div>
        </div>
        <button type="button" class="proj-item-rm" data-rm-cloud="${esc(p.slug)}" title="${en ? 'Delete from cloud' : '从云端删除'}">×</button>
      </div>`;
      })
      .join('');
    return;
  }

  if ($('#projPopNewBtn')) $('#projPopNewBtn').hidden = false;
  if ($('#projRenameBtn')) $('#projRenameBtn').hidden = false;
  const projs = state.projects || [];
  if ($('#projPopTitle')) {
    $('#projPopTitle').textContent = en ? `Projects (${projs.length})` : `我的项目列表（${projs.length}）`;
  }
  if ($('#projPopNewBtn')) $('#projPopNewBtn').textContent = en ? '+ New Project' : '+ 新建项目';
  if ($('#projNewQuickBtn')) $('#projNewQuickBtn').textContent = en ? '+ New Project' : '+ 新建项目';
  if ($('#projRenameBtn')) $('#projRenameBtn').textContent = en ? 'Rename' : '重命名当前';
  if ($('#projPopDir')) $('#projPopDir').textContent = shortenDir(state.dir);

  listEl.innerHTML = projs
    .map(
      (p) => {
        const stObj = state.styles?.find((s) => s.id === p.style);
        const stLabel = en ? (stObj?.en || p.styleName) : p.styleName;
        return `<div class="proj-item${p.active ? ' is-active' : ''}" data-proj-dir="${esc(p.dir)}">
        <div class="proj-item-main">
          <div class="proj-item-top">
            <span class="sw">${(p.swatch || []).slice(0, 3).map((c) => `<i style="background:${safeCssColor(c)}"></i>`).join('')}</span>
            <b>${esc(p.name)}</b>
            ${p.active ? `<span class="proj-active-tag">${en ? 'Active' : '当前'}</span>` : ''}
          </div>
          <div class="proj-item-sub">
            <span>${p.screenCount} ${en ? 'screens' : '屏'} · ${esc(stLabel)}</span>
            <span>· ${esc(shortenDir(p.dir))}</span>
          </div>
        </div>
        ${projs.length > 1 ? `<button type="button" class="proj-item-rm" data-rm-dir="${esc(p.dir)}" title="${en ? 'Remove from list (keeps files)' : '从列表移除（保留本地文件）'}">×</button>` : ''}
      </div>`;
      },
    )
    .join('');
}

function setProjPop(open) {
  const pop = $('#projPop');
  if (!pop) return;
  pop.hidden = !open;
  $('#projSwitchBtn')?.setAttribute('aria-expanded', String(open));
  if (open) renderProjectPop();
}

function openNewProjModal() {
  setProjPop(false);
  const m = $('#newProjModal');
  if (!m) return;
  const sel = $('#npStyleSelect');
  const en = typeof abLang !== 'undefined' && abLang === 'en';
  if (sel && state?.styles?.length) {
    sel.innerHTML = state.styles
      .map((s) => `<option value="${esc(s.id)}">${esc(s.name)} (${esc(s.en || s.id)}) — ${esc(s.scene || s.category || '')}</option>`)
      .join('');
    sel.value = state.style || state.styles[0].id;
  }
  if ($('#npNameInput')) $('#npNameInput').value = '';
  if ($('#npDirInput')) $('#npDirInput').value = '';
  if ($('#newProjTitle')) $('#newProjTitle').textContent = en ? 'Create or Link a Project' : '新建或关联独立项目';
  m.hidden = false;
  setTimeout(() => $('#npNameInput')?.focus(), 40);
}
function closeNewProjModal() {
  const m = $('#newProjModal');
  if (m) m.hidden = true;
}

$('#projSwitchBtn')?.addEventListener('click', (e) => {
  e.stopPropagation();
  setProjPop(!!$('#projPop')?.hidden);
});
$('#projPopNewBtn')?.addEventListener('click', openNewProjModal);
$('#projNewQuickBtn')?.addEventListener('click', openNewProjModal);
$('#newProjClose')?.addEventListener('click', closeNewProjModal);
$('#npCancelBtn')?.addEventListener('click', closeNewProjModal);
$('#newProjModal')?.addEventListener('click', (e) => { if (e.target === e.currentTarget) closeNewProjModal(); });

$('#projList')?.addEventListener('click', async (e) => {
  const rmCloudBtn = e.target.closest('button[data-rm-cloud]');
  if (rmCloudBtn && IS_PUBLIC_DEMO) {
    e.stopPropagation();
    const slug = rmCloudBtn.dataset.rmCloud;
    const en = typeof abLang !== 'undefined' && abLang === 'en';
    if (!window.confirm(en ? 'Delete this cloud project and its share link?' : '确定从官网云空间删除该项目及其分享链接吗？（本地文件不受影响）')) return;
    const r = await fetch('/api/pro/projects', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${authAccessToken}`,
      },
      body: JSON.stringify({ action: 'delete', slug }),
    });
    if (r.ok) {
      cloudProjectsLoaded = false;
      await fetchCloudProjects();
      setProjPop(false);
      toast(en ? 'Cloud project deleted ✓' : '已从云空间移除 ✓');
    }
    return;
  }
  const cloudRow = e.target.closest('.proj-item[data-cloud-slug]');
  if (cloudRow && IS_PUBLIC_DEMO) {
    const slug = cloudRow.dataset.cloudSlug;
    setProjPop(false);
    if (slug && slug !== cloudActiveProject?.slug) {
      await fetchCloudProjects(slug);
      $('#stage')?.scrollTo({ top: 0, left: 0 });
    }
    return;
  }
  const rmBtn = e.target.closest('button[data-rm-dir]');
  if (rmBtn) {
    e.stopPropagation();
    const dir = rmBtn.dataset.rmDir;
    await fetch('/api/projects/remove', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ dir }),
    });
    await load();
    renderProjectPop();
    toast(abLang === 'en' ? 'Removed from list (files kept on disk)' : '已从项目列表移除（本地文件已保留）');
    return;
  }
  const row = e.target.closest('.proj-item[data-proj-dir]');
  if (!row) return;
  const dir = row.dataset.projDir;
  setProjPop(false);
  if (dir === state?.dir) return;
  const r = await fetch('/api/projects/switch', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ dir }),
  });
  if (r.ok) {
    await load();
    $('#stage')?.scrollTo({ top: 0, left: 0 });
    toast(abLang === 'en' ? `Switched to "${state.project}"` : `已切换至项目「${state.project}」（Agent 已自动同步）`);
  }
});

function openCloudAuthModal() {
  const m = $('#cloudAuthModal');
  if (!m) return;
  const en = typeof abLang !== 'undefined' && abLang === 'en';
  if ($('#cloudAuthTitle')) $('#cloudAuthTitle').textContent = en ? 'Connect Cloud Workspace' : '连接官网个人云空间';
  if ($('#cloudStep1Lbl')) {
    $('#cloudStep1Lbl').textContent = en
      ? '1 · Sign in & Copy Sync Token (1 Free / 20 Pro)'
      : '1 · 登录官网复制同步口令（免费 1 个 / Pro 20 个）';
  }
  if ($('#cloudOpenWebBtn')) $('#cloudOpenWebBtn').textContent = en ? 'Open Studio ↗' : '打开官网 ↗';
  if ($('#cloudAuthGuide')) {
    $('#cloudAuthGuide').textContent = en
      ? 'Open https://screenbench.dev/studio/#project → click "Copy Cloud Sync Token"'
      : '打开 https://screenbench.dev/studio/#project 登录后点击「复制云同步口令」';
  }
  if ($('#cloudStep2Lbl')) $('#cloudStep2Lbl').textContent = en ? '2 · Paste Cloud Sync Token (SBSYNC-...)' : '2 · 粘贴云同步口令（SBSYNC-...）';
  if ($('#cloudTokenInput')) {
    $('#cloudTokenInput').value = '';
    $('#cloudTokenInput').placeholder = en ? 'Paste SBSYNC-... token' : '粘贴 SBSYNC-... 口令（或 Pro 授权码）';
  }
  if ($('#cloudAuthCancelBtn')) $('#cloudAuthCancelBtn').textContent = en ? 'Cancel' : '取消';
  if ($('#cloudAuthSubmitBtn')) $('#cloudAuthSubmitBtn').textContent = en ? 'Connect & Sync Now →' : '绑定并立即同步 →';
  m.hidden = false;
  setTimeout(() => $('#cloudTokenInput')?.focus(), 40);
}
function closeCloudAuthModal() {
  const m = $('#cloudAuthModal');
  if (m) m.hidden = true;
}
$('#cloudAuthClose')?.addEventListener('click', closeCloudAuthModal);
$('#cloudAuthCancelBtn')?.addEventListener('click', closeCloudAuthModal);
$('#cloudAuthModal')?.addEventListener('click', (e) => { if (e.target === e.currentTarget) closeCloudAuthModal(); });
$('#cloudOpenWebBtn')?.addEventListener('click', () => {
  window.open('https://screenbench.dev/studio/#project', '_blank', 'noopener');
});

async function runLocalCloudSync(inlineToken = '') {
  const btn = $('#projCloudSyncBtn');
  const en = typeof abLang !== 'undefined' && abLang === 'en';
  if (btn) {
    btn.disabled = true;
    btn.textContent = en ? '☁️ Syncing…' : '☁️ 同步中…';
  }
  try {
    const r = await fetch('/api/cloud-sync', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(inlineToken ? { token: inlineToken } : {}),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || !d.ok) {
      if (d.code === 'CLOUD_AUTH_REQUIRED' || d.code === 'INVALID_SYNC_TOKEN') {
        openCloudAuthModal();
        if (inlineToken) toast(d.error || (en ? 'Invalid sync token' : '同步口令无效，请重新复制'));
        return false;
      }
      if (d.code === 'FREE_LIMIT_REACHED' || d.code === 'FREE_SCREEN_LIMIT') {
        openProModal();
      }
      toast(d.error || (en ? 'Cloud sync failed' : '云端同步失败'));
      return false;
    }
    closeCloudAuthModal();
    if (state) {
      state.cloudConnected = true;
      state.cloudShareUrl = d.shareUrl || '';
    }
    if ($('#projShareBtn') && d.shareUrl) {
      $('#projShareBtn').hidden = false;
    }
    if (d.shareUrl) {
      try { await navigator.clipboard.writeText(d.shareUrl); } catch {}
    }
    toast(
      en
        ? `✓ Synced "${d.name}" (${d.usedProjects}/${d.maxProjects} cloud quota)! Share link copied.`
        : `✓ 已将「${d.name}」同步至官网云空间（配额 ${d.usedProjects}/${d.maxProjects}）！分享链接已复制`,
    );
    return true;
  } catch {
    toast(en ? 'Network error while syncing' : '云端同步网络异常，请稍后重试');
    return false;
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = en ? '☁️ Sync Cloud' : '☁️ 同步云端';
    }
  }
}

$('#cloudAuthForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const tok = ($('#cloudTokenInput')?.value || '').trim();
  if (!tok) return;
  const sub = $('#cloudAuthSubmitBtn');
  if (sub) sub.disabled = true;
  try {
    await runLocalCloudSync(tok);
  } finally {
    if (sub) sub.disabled = false;
  }
});

$('#projCloudSyncBtn')?.addEventListener('click', async () => {
  if (IS_PUBLIC_DEMO) {
    await copyMyCloudSyncToken();
    return;
  }
  await runLocalCloudSync();
});

$('#projShareBtn')?.addEventListener('click', async () => {
  const en = typeof abLang !== 'undefined' && abLang === 'en';
  const shareUrl = IS_PUBLIC_DEMO ? cloudActiveProject?.shareUrl : state?.cloudShareUrl;
  if (!shareUrl) return;
  try { await navigator.clipboard.writeText(shareUrl); } catch {}
  toast(en ? 'Live share link copied ✓' : '在线多屏预览分享链接已复制 ✓');
});

$('#projRenameBtn')?.addEventListener('click', async () => {
  if (IS_PUBLIC_DEMO) {
    setProjPop(false);
    openProModal();
    return;
  }
  const en = typeof abLang !== 'undefined' && abLang === 'en';
  const next = window.prompt(en ? 'Rename current project:' : '输入新的项目名称：', state?.project || '');
  if (!next || !next.trim()) return;
  const r = await fetch('/api/projects/rename', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name: next.trim() }),
  });
  if (r.ok) {
    await load();
    renderProjectPop();
    toast(en ? 'Project renamed ✓' : `项目已重命名为「${next.trim()}」✓`);
  }
});

$('#newProjForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = ($('#npNameInput')?.value || '').trim();
  if (!name) return;
  const style = $('#npStyleSelect')?.value || state?.style || 'calm';
  const dir = ($('#npDirInput')?.value || '').trim();
  const btn = $('#npSubmitBtn');
  if (btn) btn.disabled = true;
  try {
    const r = await fetch('/api/projects/create', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name, style, dir }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || !d.ok) {
      toast(d.error || '新建项目失败');
      return;
    }
    closeNewProjModal();
    view = 'project';
    await load();
    $('#stage')?.scrollTo({ top: 0, left: 0 });
    toast(
      abLang === 'en'
        ? `Created & switched to "${name}" — tell your Agent to start designing!`
        : `已新建并切换到「${name}」✓ 现在直接让你的 Agent 开始画新项目即可！`,
    );
  } finally {
    if (btn) btn.disabled = false;
  }
});

/* ---------- qr ---------- */
let qrModPromise = null;
function loadQrModule() {
  if (!qrModPromise) qrModPromise = import(IS_PUBLIC_DEMO ? './qrcode.esm.js' : '/qrcode.esm.js').then((m) => m.default || m);
  return qrModPromise;
}
function getPublicPreviewUrl() {
  if (view === 'project' && cloudActiveProject?.shareUrl) return cloudActiveProject.shareUrl;
  if (view === 'detail' && detailData?.style?.id) return `${location.origin}${location.pathname}#style=${encodeURIComponent(detailData.style.id)}`;
  return location.href;
}
$('#qrBtn').addEventListener('click', async () => {
  const pop = $('#qrPop');
  const open = pop.hidden;
  pop.hidden = !open;
  $('#qrBtn').setAttribute('aria-expanded', String(open));
  if (!open) return;
  const en = typeof abLang !== 'undefined' && abLang === 'en';
  if (!IS_PUBLIC_DEMO && view === 'project') {
    if ($('#qrPop span')) $('#qrPop span').textContent = en ? 'Same Wi-Fi network' : '同一局域网';
    if ($('#lan')) $('#lan').textContent = `${state.lan}/m`;
    $('#qr').innerHTML = await (await fetch('/api/qr')).text();
  } else {
    const url = getPublicPreviewUrl();
    if ($('#qrPop span')) $('#qrPop span').textContent = en ? 'Scan with phone camera (4G/5G)' : '手机直接扫码预览（不限局域网）';
    if ($('#lan')) $('#lan').textContent = url;
    try {
      const QR = await loadQrModule();
      $('#qr').innerHTML = await QR.toString(url, { type: 'svg', margin: 1, color: { dark: '#111111', light: '#ffffff' } });
    } catch {
      $('#qr').innerHTML = `<div style="padding:20px;font-size:12px;color:var(--muted)">QR load failed</div>`;
    }
  }
});
$('#lan')?.addEventListener('click', async () => {
  const txt = $('#lan')?.textContent?.trim();
  if (!txt) return;
  try { await navigator.clipboard.writeText(txt); toast(abLang === 'en' ? 'Preview URL copied ✓' : '预览链接已复制 ✓'); } catch {}
});
document.addEventListener('click', (e) => {
  if (!$('#qrPop').hidden && !e.target.closest('#qrPop,#qrBtn')) { $('#qrPop').hidden = true; $('#qrBtn').setAttribute('aria-expanded', 'false'); }
  if ($('#projPop') && !$('#projPop').hidden && !e.target.closest('#projPop,#projSwitchBtn')) { setProjPop(false); }
});

/* ---------- Commercial Pro Interactive Prototype Player (#protoModal) ---------- */
const PROTO_HOTSPOTS = {
  'watch-pulse': {
    0: [
      { x: 6, y: 78, w: 88, h: 16, to: 1, tr: 'zoom', label: '开始 3 分钟深呼吸' },
      { x: 6, y: 40, w: 88, h: 32, to: 2, tr: 'push', label: '查看昨晚睡眠结构' },
    ],
    1: [
      { x: 5, y: 5, w: 22, h: 14, to: 0, tr: 'pop', label: '停止呼吸 → 返回心率' },
      { x: 18, y: 24, w: 64, h: 52, to: 3, tr: 'fade', label: '查看本周节律矩阵' },
    ],
    2: [
      { x: 6, y: 70, w: 88, h: 24, to: 3, tr: 'push', label: '查看连续达标节律' },
      { x: 5, y: 5, w: 40, h: 14, to: 0, tr: 'pop', label: '返回心率' },
    ],
    3: [
      { x: 5, y: 5, w: 34, h: 14, to: 0, tr: 'pop', label: '返回心率首页' },
    ],
  },
  'watch-transit': {
    0: [
      { x: 6, y: 70, w: 42, h: 24, to: 3, tr: 'sheet', label: '拉起刷腕 NFC 交通卡' },
      { x: 52, y: 70, w: 42, h: 24, to: 1, tr: 'push', label: '切换登机牌' },
    ],
    1: [
      { x: 6, y: 60, w: 88, h: 34, to: 2, tr: 'push', label: '查看新能源快充' },
      { x: 6, y: 6, w: 45, h: 14, to: 0, tr: 'pop', label: '返回地铁到站' },
    ],
    2: [
      { x: 6, y: 76, w: 88, h: 18, to: 3, tr: 'fade', label: '切换交通卡 NFC' },
      { x: 6, y: 6, w: 50, h: 14, to: 0, tr: 'pop', label: '返回地铁到站' },
    ],
    3: [
      { x: 6, y: 20, w: 88, h: 60, to: 0, tr: 'pop', label: '返回地铁到站' },
    ],
  },
  bluepage: {
    0: [
      { x: 5, y: 15, w: 90, h: 17, to: 3, tr: 'push', label: '查看待办 → 小听助手' },
      { x: 5, y: 37, w: 90, h: 17, to: 2, tr: 'push', label: '产品体验周会 → 会议纪要' },
      { x: 5, y: 55, w: 90, h: 17, to: 2, tr: 'push', label: '新手引导评审 → 会议纪要' },
      { x: 27, y: 89, w: 22, h: 9, to: 4, tr: 'fade', label: '搜索笔记' },
      { x: 50, y: 86, w: 22, h: 12, to: 1, tr: 'sheet', label: '新建录音' },
      { x: 74, y: 89, w: 22, h: 9, to: 5, tr: 'fade', label: '我的与设备' },
    ],
    1: [
      { x: 4, y: 6, w: 14, h: 7, to: 0, tr: 'pop', label: '关闭 → 笔记首页' },
      { x: 25, y: 86, w: 50, h: 10, to: 2, tr: 'zoom', label: '开始录音 → 会议纪要' },
    ],
    2: [
      { x: 4, y: 6, w: 14, h: 7, to: 0, tr: 'pop', label: '返回 → 笔记首页' },
      { x: 5, y: 88, w: 72, h: 9, to: 3, tr: 'sheet', label: '让小听整理这篇笔记 → AI 助手' },
    ],
    3: [
      { x: 4, y: 6, w: 14, h: 7, to: 2, tr: 'pop', label: '返回 → 会议纪要' },
      { x: 5, y: 14, w: 56, h: 7, to: 2, tr: 'pop', label: '产品体验周会 → 会议纪要' },
      { x: 16, y: 68, w: 68, h: 7, to: 2, tr: 'fade', label: '生成纪要 / 提取决策' },
    ],
    4: [
      { x: 5, y: 34, w: 90, h: 16, to: 2, tr: 'push', label: '产品体验周会 08:42 → 纪要' },
      { x: 4, y: 89, w: 22, h: 9, to: 0, tr: 'fade', label: '笔记首页' },
      { x: 50, y: 86, w: 22, h: 12, to: 1, tr: 'sheet', label: '新建录音' },
      { x: 74, y: 89, w: 22, h: 9, to: 5, tr: 'fade', label: '我的与设备' },
    ],
    5: [
      { x: 4, y: 89, w: 22, h: 9, to: 0, tr: 'fade', label: '笔记首页' },
      { x: 27, y: 89, w: 22, h: 9, to: 4, tr: 'fade', label: '搜索笔记' },
      { x: 50, y: 86, w: 22, h: 12, to: 1, tr: 'sheet', label: '新建录音' },
    ],
  },
  stillbill: {
    0: [
      { x: 80, y: 7, w: 15, h: 6, to: 4, tr: 'sheet', label: '+ 新增订阅' },
      { x: 5, y: 21, w: 90, h: 24, to: 2, tr: 'zoom', label: 'Monthly total → 全部订阅' },
      { x: 5, y: 54, w: 90, h: 10, to: 3, tr: 'push', label: 'Frame Cloud → 订阅详情' },
      { x: 27, y: 90, w: 22, h: 8, to: 1, tr: 'fade', label: 'Calendar 续费日历' },
      { x: 50, y: 90, w: 22, h: 8, to: 2, tr: 'fade', label: 'Plans 全部订阅' },
      { x: 73, y: 90, w: 22, h: 8, to: 5, tr: 'fade', label: 'Settings 设置' },
    ],
    1: [
      { x: 16, y: 27, w: 78, h: 16, to: 3, tr: 'zoom', label: 'Frame Cloud 票据 → 订阅详情' },
      { x: 5, y: 76, w: 90, h: 7, to: 5, tr: 'sheet', label: 'Edit reminder → 提醒设置' },
      { x: 5, y: 90, w: 22, h: 8, to: 0, tr: 'fade', label: 'Overview 总览' },
      { x: 50, y: 90, w: 22, h: 8, to: 2, tr: 'fade', label: 'Plans 订阅' },
      { x: 73, y: 90, w: 22, h: 8, to: 5, tr: 'fade', label: 'Settings 设置' },
    ],
    2: [
      { x: 80, y: 7, w: 15, h: 6, to: 4, tr: 'sheet', label: '+ 新增订阅' },
      { x: 5, y: 22, w: 90, h: 10, to: 3, tr: 'push', label: 'Frame Cloud → 订阅详情' },
      { x: 5, y: 90, w: 22, h: 8, to: 0, tr: 'fade', label: 'Overview 总览' },
      { x: 27, y: 90, w: 22, h: 8, to: 1, tr: 'fade', label: 'Calendar 日历' },
      { x: 73, y: 90, w: 22, h: 8, to: 5, tr: 'fade', label: 'Settings 设置' },
    ],
    3: [
      { x: 4, y: 7, w: 14, h: 6, to: 0, tr: 'pop', label: '返回总览' },
      { x: 5, y: 88, w: 43, h: 7, to: 2, tr: 'pop', label: 'Pause plan' },
    ],
    4: [
      { x: 4, y: 7, w: 14, h: 6, to: 0, tr: 'pop', label: '返回总览' },
      { x: 5, y: 88, w: 90, h: 7, to: 2, tr: 'push', label: 'Save to ledger → 全部订阅' },
    ],
    5: [
      { x: 5, y: 90, w: 22, h: 8, to: 0, tr: 'fade', label: 'Overview 总览' },
      { x: 27, y: 90, w: 22, h: 8, to: 1, tr: 'fade', label: 'Calendar 日历' },
      { x: 50, y: 90, w: 22, h: 8, to: 2, tr: 'fade', label: 'Plans 订阅' },
    ],
  },
  grain: {
    0: [
      { x: 4, y: 29, w: 50, h: 42, to: 1, tr: 'zoom', label: 'Concrete studies → 胶片选片' },
      { x: 4, y: 78, w: 92, h: 8, to: 1, tr: 'push', label: 'Last edited → 继续审片' },
      { x: 28, y: 90, w: 22, h: 8, to: 1, tr: 'fade', label: 'Review 选片' },
      { x: 50, y: 90, w: 22, h: 8, to: 2, tr: 'fade', label: 'Exports 印相表' },
      { x: 72, y: 90, w: 22, h: 8, to: 5, tr: 'fade', label: 'Profile 档案' },
    ],
    1: [
      { x: 4, y: 7, w: 14, h: 6, to: 0, tr: 'pop', label: '返回图库' },
      { x: 82, y: 7, w: 14, h: 6, to: 2, tr: 'sheet', label: '导出印相表' },
      { x: 4, y: 89, w: 29, h: 7, to: 3, tr: 'push', label: 'Compare 双图对比' },
      { x: 67, y: 89, w: 29, h: 7, to: 4, tr: 'sheet', label: 'Info EXIF 详情' },
    ],
    2: [
      { x: 4, y: 7, w: 14, h: 6, to: 1, tr: 'pop', label: '返回选片' },
      { x: 4, y: 89, w: 92, h: 7.5, to: 5, tr: 'push', label: 'Export PDF → 查看导出档案' },
    ],
    3: [
      { x: 4, y: 7, w: 14, h: 6, to: 1, tr: 'pop', label: '返回选片' },
      { x: 4, y: 89, w: 92, h: 7.5, to: 2, tr: 'push', label: 'Keep Frame 08 → 导出印相表' },
    ],
    4: [
      { x: 4, y: 7, w: 14, h: 6, to: 1, tr: 'pop', label: '返回选片' },
      { x: 4, y: 89, w: 92, h: 7.5, to: 2, tr: 'sheet', label: 'Add to export sheet' },
    ],
    5: [
      { x: 5, y: 90, w: 22, h: 8, to: 0, tr: 'fade', label: 'Library 图库' },
      { x: 28, y: 90, w: 22, h: 8, to: 1, tr: 'fade', label: 'Review 选片' },
      { x: 50, y: 90, w: 22, h: 8, to: 2, tr: 'fade', label: 'Exports 导出' },
    ],
  },
  keepwell: {
    0: [
      { x: 80, y: 7, w: 15, h: 6, to: 3, tr: 'sheet', label: '新增物件 · Add item' },
      { x: 4, y: 26, w: 50, h: 42, to: 1, tr: 'zoom', label: 'Canvas daypack → 微距检视' },
      { x: 4, y: 74, w: 92, h: 7, to: 2, tr: 'push', label: 'Recent checks → 养护计划' },
      { x: 28, y: 90, w: 22, h: 8, to: 1, tr: 'fade', label: 'Inspect 微距检视' },
      { x: 50, y: 90, w: 22, h: 8, to: 4, tr: 'fade', label: 'Plans 周期日程' },
      { x: 72, y: 90, w: 22, h: 8, to: 5, tr: 'fade', label: 'Profile 养护档案' },
    ],
    1: [
      { x: 80, y: 7, w: 15, h: 6, to: 0, tr: 'pop', label: '关闭检视' },
      { x: 38, y: 86, w: 24, h: 11, to: 2, tr: 'push', label: '拍摄完成 → 生成养护计划' },
    ],
    2: [
      { x: 4, y: 7, w: 15, h: 6, to: 0, tr: 'pop', label: '返回物架' },
      { x: 4, y: 74, w: 92, h: 8, to: 4, tr: 'push', label: '查看周期提醒' },
      { x: 4, y: 88, w: 92, h: 7.5, to: 4, tr: 'sheet', label: 'Save plan → 保存并查看计划' },
    ],
    3: [
      { x: 4, y: 7, w: 15, h: 6, to: 0, tr: 'pop', label: '返回物架' },
      { x: 4, y: 88, w: 92, h: 7.5, to: 0, tr: 'pop', label: 'Add to shelf → 加入物架' },
    ],
    4: [
      { x: 4, y: 38, w: 92, h: 11, to: 2, tr: 'push', label: 'Canvas daypack → 养护清单' },
      { x: 5, y: 90, w: 22, h: 8, to: 0, tr: 'fade', label: 'Shelf 物架' },
      { x: 28, y: 90, w: 22, h: 8, to: 1, tr: 'fade', label: 'Inspect 检视' },
      { x: 72, y: 90, w: 22, h: 8, to: 5, tr: 'fade', label: 'Profile 档案' },
    ],
    5: [
      { x: 5, y: 90, w: 22, h: 8, to: 0, tr: 'fade', label: 'Shelf 物架' },
      { x: 28, y: 90, w: 22, h: 8, to: 1, tr: 'fade', label: 'Inspect 检视' },
      { x: 50, y: 90, w: 22, h: 8, to: 4, tr: 'fade', label: 'Plans 日程' },
    ],
  },
  chengtu: {
    0: [
      { x: 3.6, y: 52.6, w: 92.8, h: 6.2, to: 1, tr: 'zoom', label: '你要去哪儿？ → 缩放展开搜索' },
      { x: 3.8, y: 85.4, w: 92.4, h: 4.5, to: 2, tr: 'sheet', label: '最近去过 · 大雁塔 → 底部抽屉选车' },
    ],
    1: [
      { x: 3, y: 5.5, w: 12, h: 5.5, to: 0, tr: 'pop', label: '返回首页' },
      { x: 4, y: 36.5, w: 92, h: 6.2, to: 2, tr: 'sheet', label: '大雁塔 · 北广场 → 抽屉选车型' },
      { x: 4, y: 42.8, w: 92, h: 6.2, to: 2, tr: 'sheet', label: '大雁塔 · 南广场 → 抽屉选车型' },
    ],
    2: [
      { x: 3, y: 5.5, w: 12, h: 5.5, to: 1, tr: 'pop', label: '返回搜索' },
      { x: 39, y: 83.2, w: 56, h: 5.8, to: 3, tr: 'push', label: '确认叫车 → 推入司机接驾' },
    ],
    3: [
      { x: 4, y: 58.8, w: 92, h: 8.6, to: 4, tr: 'push', label: '已上车 → 进入行程中' },
      { x: 4, y: 69, w: 92, h: 5, to: 4, tr: 'push', label: '开始行程' },
    ],
    4: [
      { x: 3, y: 5.5, w: 12, h: 5.5, to: 3, tr: 'pop', label: '返回接驾' },
      { x: 4, y: 54, w: 92, h: 12, to: 5, tr: 'sheet', label: '到达目的地 → 弹出行程账单' },
    ],
    5: [
      { x: 3, y: 5.5, w: 12, h: 5.5, to: 4, tr: 'pop', label: '返回行程中' },
      { x: 5, y: 77.5, w: 90, h: 5.5, to: 6, tr: 'push', label: '提交评价 → 切换司机端听单' },
    ],
    6: [
      { x: 28, y: 74, w: 68, h: 6.5, to: 7, tr: 'sheet', label: '自动听单中 → 收到实时派单' },
      { x: 50, y: 90, w: 24, h: 8, to: 9, tr: 'fade', label: '收益' },
    ],
    7: [
      { x: 4, y: 76, w: 25, h: 6.5, to: 6, tr: 'pop', label: '跳过 → 返回听单' },
      { x: 32, y: 76, w: 64, h: 6.5, to: 8, tr: 'push', label: '立即接单 → 导航接驾' },
    ],
    8: [
      { x: 4, y: 73, w: 92, h: 6.5, to: 9, tr: 'sheet', label: '完成行程 → 查看司机收益' },
      { x: 50, y: 90, w: 24, h: 8, to: 9, tr: 'fade', label: '收益' },
    ],
    9: [
      { x: 3, y: 5.5, w: 12, h: 5.5, to: 6, tr: 'pop', label: '返回司机听单' },
      { x: 4, y: 90, w: 24, h: 8, to: 0, tr: 'fade', label: '回到乘客首页' },
    ],
  },
  daozher: {
    0: [
      { x: 5, y: 20, w: 90, h: 8, to: 1, tr: 'zoom', label: '输入目的地 → 缩放选车型' },
      { x: 5, y: 69, w: 90, h: 17, to: 1, tr: 'sheet', label: '常用地点 → 底部抽屉选车型' },
      { x: 26, y: 89, w: 24, h: 9, to: 4, tr: 'fade', label: '行程记录' },
      { x: 50, y: 89, w: 24, h: 9, to: 5, tr: 'fade', label: '司乘消息' },
      { x: 74, y: 89, w: 24, h: 9, to: 7, tr: 'fade', label: '我的账户' },
    ],
    1: [
      { x: 4, y: 6, w: 15, h: 7, to: 0, tr: 'pop', label: '返回首页' },
      { x: 42, y: 88.5, w: 52, h: 8, to: 2, tr: 'push', label: '确认叫车 → 推入司机接驾' },
    ],
    2: [
      { x: 4, y: 6, w: 15, h: 7, to: 1, tr: 'pop', label: '返回选车型' },
      { x: 6, y: 78, w: 88, h: 14, to: 3, tr: 'sheet', label: '到达目的地 → 弹出电子收据' },
    ],
    3: [
      { x: 4, y: 6, w: 15, h: 7, to: 2, tr: 'pop', label: '返回接驾' },
      { x: 6, y: 80, w: 88, h: 12, to: 4, tr: 'push', label: '查看历史行程' },
    ],
    4: [
      { x: 4, y: 89, w: 22, h: 9, to: 0, tr: 'fade', label: '叫车' },
      { x: 50, y: 89, w: 24, h: 9, to: 5, tr: 'fade', label: '消息' },
      { x: 6, y: 30, w: 88, h: 24, to: 5, tr: 'push', label: '联系司机 → 司乘消息' },
    ],
    5: [
      { x: 4, y: 6, w: 15, h: 7, to: 4, tr: 'pop', label: '返回行程' },
      { x: 6, y: 72, w: 88, h: 14, to: 6, tr: 'push', label: '切换司机端听单 →' },
    ],
    6: [
      { x: 4, y: 6, w: 15, h: 7, to: 5, tr: 'pop', label: '返回消息' },
      { x: 30, y: 88, w: 66, h: 9, to: 7, tr: 'sheet', label: '接单完成 → 我的账户' },
    ],
    7: [
      { x: 4, y: 89, w: 24, h: 9, to: 0, tr: 'fade', label: '回到叫车首页' },
      { x: 26, y: 89, w: 24, h: 9, to: 4, tr: 'fade', label: '行程' },
      { x: 6, y: 58, w: 88, h: 16, to: 6, tr: 'push', label: '切换司机端 →' },
    ],
  },
  doorline: {
    0: [{ x: 8, y: 76, w: 84, h: 13, to: 1, tr: 'push', label: '进入探索演出' }],
    1: [
      { x: 6, y: 36, w: 88, h: 40, to: 2, tr: 'zoom', label: '展开电子票详情' },
      { x: 68, y: 88, w: 26, h: 9, to: 3, tr: 'fade', label: '已收藏' },
    ],
    2: [
      { x: 4, y: 6, w: 16, h: 7, to: 1, tr: 'pop', label: '返回探索' },
      { x: 8, y: 74, w: 84, h: 11, to: 4, tr: 'sheet', label: '查看场馆导览' },
    ],
    3: [
      { x: 6, y: 88, w: 28, h: 9, to: 1, tr: 'fade', label: '探索' },
      { x: 6, y: 34, w: 88, h: 36, to: 4, tr: 'push', label: '场馆导览 →' },
    ],
    4: [
      { x: 4, y: 6, w: 16, h: 7, to: 2, tr: 'pop', label: '返回票夹' },
      { x: 6, y: 86, w: 88, h: 10, to: 5, tr: 'sheet', label: '打开会员通行证' },
    ],
    5: [
      { x: 4, y: 6, w: 16, h: 7, to: 4, tr: 'pop', label: '返回导览' },
      { x: 6, y: 86, w: 88, h: 10, to: 1, tr: 'fade', label: '回到探索演出' },
    ],
  },
  wentang: {
    0: [
      { x: 6, y: 54, w: 88, h: 24, to: 1, tr: 'sheet', label: '记录今日饮食' },
      { x: 26, y: 89, w: 20, h: 9, to: 3, tr: 'fade', label: '趋势' },
      { x: 46, y: 89, w: 16, h: 9, to: 1, tr: 'sheet', label: '记录' },
      { x: 62, y: 89, w: 18, h: 9, to: 2, tr: 'fade', label: '食谱' },
      { x: 80, y: 89, w: 18, h: 9, to: 5, tr: 'fade', label: '我的' },
    ],
    1: [
      { x: 4, y: 6, w: 15, h: 7, to: 0, tr: 'pop', label: '返回总览' },
      { x: 62, y: 89, w: 18, h: 9, to: 2, tr: 'fade', label: '食谱' },
      { x: 8, y: 74, w: 84, h: 12, to: 2, tr: 'push', label: '查看低GI食谱' },
    ],
    2: [
      { x: 4, y: 6, w: 15, h: 7, to: 1, tr: 'pop', label: '返回记录' },
      { x: 26, y: 89, w: 20, h: 9, to: 3, tr: 'fade', label: '控糖趋势' },
    ],
    3: [
      { x: 6, y: 62, w: 88, h: 20, to: 4, tr: 'push', label: '设置用药提醒 →' },
      { x: 80, y: 89, w: 18, h: 9, to: 5, tr: 'fade', label: '我的' },
    ],
    4: [
      { x: 4, y: 6, w: 15, h: 7, to: 3, tr: 'pop', label: '返回趋势' },
      { x: 80, y: 89, w: 18, h: 9, to: 5, tr: 'fade', label: '健康档案' },
    ],
    5: [
      { x: 4, y: 89, w: 20, h: 9, to: 0, tr: 'fade', label: '回到首页' },
      { x: 6, y: 56, w: 88, h: 20, to: 4, tr: 'push', label: '管理用药提醒' },
    ],
  },
  sugarnotes: {
    0: [{ x: 8, y: 78, w: 84, h: 12, to: 1, tr: 'push', label: '进入今日手账' }],
    1: [
      { x: 42, y: 89, w: 16, h: 9, to: 4, tr: 'sheet', label: '快速记录血糖' },
      { x: 22, y: 89, w: 18, h: 9, to: 5, tr: 'fade', label: '控糖周报' },
      { x: 60, y: 89, w: 18, h: 9, to: 3, tr: 'fade', label: '食谱' },
      { x: 78, y: 89, w: 18, h: 9, to: 2, tr: 'fade', label: '我的' },
    ],
    2: [
      { x: 4, y: 89, w: 18, h: 9, to: 1, tr: 'fade', label: '首页' },
      { x: 60, y: 89, w: 18, h: 9, to: 3, tr: 'fade', label: '食谱' },
      { x: 22, y: 89, w: 18, h: 9, to: 5, tr: 'fade', label: '周报' },
    ],
    3: [
      { x: 42, y: 89, w: 16, h: 9, to: 4, tr: 'sheet', label: '记录餐后血糖' },
      { x: 22, y: 89, w: 18, h: 9, to: 5, tr: 'fade', label: '周报' },
    ],
    4: [
      { x: 4, y: 6, w: 15, h: 7, to: 1, tr: 'pop', label: '返回首页' },
      { x: 8, y: 78, w: 84, h: 11, to: 5, tr: 'push', label: '保存并查看周报 →' },
    ],
    5: [
      { x: 4, y: 89, w: 18, h: 9, to: 1, tr: 'fade', label: '回到首页' },
      { x: 42, y: 89, w: 16, h: 9, to: 4, tr: 'sheet', label: '记一笔' },
    ],
  },
  stillwave: {
    0: [
      { x: 14, y: 66, w: 72, h: 16, to: 1, tr: 'zoom', label: '开始声波录音' },
      { x: 52, y: 89, w: 22, h: 9, to: 2, tr: 'fade', label: '录音库' },
      { x: 76, y: 89, w: 20, h: 9, to: 3, tr: 'fade', label: '设置' },
    ],
    1: [
      { x: 4, y: 6, w: 15, h: 7, to: 0, tr: 'pop', label: '返回今日' },
      { x: 10, y: 76, w: 80, h: 12, to: 4, tr: 'sheet', label: '结束并查看 AI 转写' },
    ],
    2: [
      { x: 6, y: 30, w: 88, h: 24, to: 4, tr: 'zoom', label: '展开语音转写' },
      { x: 6, y: 60, w: 88, h: 20, to: 5, tr: 'push', label: '声波情绪分析 →' },
    ],
    3: [
      { x: 4, y: 89, w: 24, h: 9, to: 0, tr: 'fade', label: '今日' },
      { x: 6, y: 54, w: 88, h: 20, to: 5, tr: 'push', label: '情绪统计' },
    ],
    4: [
      { x: 4, y: 6, w: 15, h: 7, to: 2, tr: 'pop', label: '返回录音库' },
      { x: 8, y: 76, w: 84, h: 12, to: 5, tr: 'push', label: '查看情绪洞察 →' },
    ],
    5: [
      { x: 4, y: 6, w: 15, h: 7, to: 4, tr: 'pop', label: '返回转写' },
      { x: 4, y: 89, w: 24, h: 9, to: 0, tr: 'fade', label: '回到今日' },
    ],
  },
  shelfdrop: {
    0: [
      { x: 76, y: 12, w: 20, h: 7, to: 1, tr: 'sheet', label: '筛选潮玩' },
      { x: 6, y: 34, w: 88, h: 42, to: 4, tr: 'zoom', label: '查看单品详情' },
      { x: 36, y: 89, w: 28, h: 9, to: 2, tr: 'fade', label: '收藏' },
    ],
    1: [
      { x: 4, y: 6, w: 15, h: 7, to: 0, tr: 'pop', label: '关闭筛选' },
      { x: 8, y: 82, w: 84, h: 10, to: 2, tr: 'push', label: '应用筛选 → 收藏集' },
    ],
    2: [
      { x: 6, y: 34, w: 88, h: 36, to: 3, tr: 'push', label: '进入 3D 藏柜' },
      { x: 4, y: 89, w: 28, h: 9, to: 0, tr: 'fade', label: '探索' },
    ],
    3: [
      { x: 4, y: 6, w: 15, h: 7, to: 2, tr: 'pop', label: '返回收藏' },
      { x: 8, y: 32, w: 84, h: 40, to: 4, tr: 'zoom', label: '展开潮玩详情' },
    ],
    4: [
      { x: 4, y: 6, w: 15, h: 7, to: 3, tr: 'pop', label: '返回藏柜' },
      { x: 8, y: 80, w: 84, h: 11, to: 5, tr: 'sheet', label: '离线同步状态' },
    ],
    5: [{ x: 8, y: 74, w: 84, h: 14, to: 0, tr: 'fade', label: '重新连接 → 回到探索' }],
  },
  sproutswap: {
    0: [{ x: 8, y: 78, w: 84, h: 12, to: 1, tr: 'push', label: '开启绿植交换' }],
    1: [
      { x: 6, y: 32, w: 88, h: 42, to: 2, tr: 'zoom', label: '查看植物详情' },
      { x: 42, y: 89, w: 16, h: 9, to: 4, tr: 'sheet', label: '发布绿植' },
      { x: 62, y: 89, w: 18, h: 9, to: 3, tr: 'fade', label: '交换' },
    ],
    2: [
      { x: 4, y: 6, w: 15, h: 7, to: 1, tr: 'pop', label: '返回发现' },
      { x: 8, y: 82, w: 84, h: 10, to: 5, tr: 'push', label: '发起交换私信 →' },
    ],
    3: [
      { x: 6, y: 34, w: 88, h: 32, to: 5, tr: 'push', label: '进入交换聊天' },
      { x: 42, y: 89, w: 16, h: 9, to: 4, tr: 'sheet', label: '发布绿植' },
    ],
    4: [
      { x: 4, y: 6, w: 15, h: 7, to: 1, tr: 'pop', label: '取消发布' },
      { x: 8, y: 82, w: 84, h: 10, to: 5, tr: 'push', label: '发布并查看私信 →' },
    ],
    5: [
      { x: 4, y: 6, w: 15, h: 7, to: 3, tr: 'pop', label: '返回交换' },
      { x: 4, y: 89, w: 22, h: 9, to: 1, tr: 'fade', label: '回到发现' },
    ],
  },
  wulan: {
    0: [{ x: 8, y: 78, w: 84, h: 12, to: 1, tr: 'push', label: '进入午篮拼饭' }],
    1: [
      { x: 6, y: 34, w: 88, h: 38, to: 2, tr: 'zoom', label: '进入餐厅菜单' },
      { x: 52, y: 89, w: 22, h: 9, to: 3, tr: 'fade', label: '拼单团' },
      { x: 76, y: 89, w: 20, h: 9, to: 5, tr: 'fade', label: '今日餐单' },
    ],
    2: [
      { x: 4, y: 6, w: 15, h: 7, to: 1, tr: 'pop', label: '返回发现' },
      { x: 8, y: 82, w: 84, h: 10, to: 3, tr: 'sheet', label: '加入拼饭团' },
    ],
    3: [
      { x: 4, y: 6, w: 15, h: 7, to: 2, tr: 'pop', label: '返回餐厅' },
      { x: 8, y: 82, w: 84, h: 10, to: 4, tr: 'push', label: '去结算拼单 →' },
    ],
    4: [
      { x: 4, y: 6, w: 15, h: 7, to: 3, tr: 'pop', label: '返回拼单' },
      { x: 8, y: 84, w: 84, h: 10, to: 5, tr: 'sheet', label: '确认支付 → 今日餐单' },
    ],
    5: [
      { x: 4, y: 89, w: 24, h: 9, to: 1, tr: 'fade', label: '回到发现' },
      { x: 52, y: 89, w: 22, h: 9, to: 3, tr: 'fade', label: '拼单团' },
    ],
  },
  zhuaban: {
    0: [
      { x: 6, y: 54, w: 88, h: 24, to: 1, tr: 'push', label: '开始遛狗记录' },
      { x: 26, y: 89, w: 22, h: 9, to: 1, tr: 'fade', label: '遛宠' },
      { x: 50, y: 89, w: 22, h: 9, to: 2, tr: 'fade', label: '记录' },
      { x: 74, y: 89, w: 22, h: 9, to: 3, tr: 'fade', label: '档案' },
    ],
    1: [
      { x: 4, y: 6, w: 15, h: 7, to: 0, tr: 'pop', label: '返回照护' },
      { x: 8, y: 76, w: 84, h: 12, to: 2, tr: 'sheet', label: '完成遛宠 → 写入日志' },
    ],
    2: [
      { x: 6, y: 56, w: 88, h: 22, to: 4, tr: 'push', label: '查看体检疫苗卡 →' },
      { x: 74, y: 89, w: 22, h: 9, to: 3, tr: 'fade', label: '档案' },
    ],
    3: [
      { x: 6, y: 42, w: 88, h: 20, to: 4, tr: 'zoom', label: '展开体检疫苗卡' },
      { x: 6, y: 66, w: 88, h: 16, to: 5, tr: 'push', label: '喂养计划提醒 →' },
    ],
    4: [
      { x: 4, y: 6, w: 15, h: 7, to: 3, tr: 'pop', label: '返回档案' },
      { x: 8, y: 78, w: 84, h: 10, to: 5, tr: 'push', label: '去设置喂养计划 →' },
    ],
    5: [
      { x: 4, y: 6, w: 15, h: 7, to: 4, tr: 'pop', label: '返回疫苗卡' },
      { x: 4, y: 89, w: 24, h: 9, to: 0, tr: 'fade', label: '回到照护首页' },
    ],
  },
  bingjian: {
    0: [{ x: 8, y: 78, w: 84, h: 12, to: 1, tr: 'push', label: '进入登录' }],
    1: [{ x: 8, y: 74, w: 84, h: 14, to: 2, tr: 'push', label: '登录 → 定制头像' }],
    2: [{ x: 8, y: 80, w: 84, h: 11, to: 3, tr: 'push', label: '保存头像 → 发现开黑' }],
    3: [{ x: 6, y: 40, w: 88, h: 38, to: 4, tr: 'zoom', label: '立即匹配队友' }],
    4: [{ x: 8, y: 78, w: 84, h: 12, to: 5, tr: 'sheet', label: '匹配成功 → 战前准备' }],
    5: [
      { x: 4, y: 6, w: 15, h: 7, to: 3, tr: 'pop', label: '返回大厅' },
      { x: 8, y: 80, w: 84, h: 12, to: 3, tr: 'fade', label: '准备就绪 → 开始对局' },
    ],
  },
  dieda: {
    0: [
      { x: 6, y: 34, w: 88, h: 38, to: 4, tr: 'zoom', label: '打开 AI 试衣间' },
      { x: 26, y: 89, w: 22, h: 9, to: 1, tr: 'fade', label: '衣橱' },
      { x: 50, y: 89, w: 22, h: 9, to: 4, tr: 'fade', label: '搭配' },
      { x: 74, y: 89, w: 22, h: 9, to: 5, tr: 'fade', label: '打包' },
    ],
    1: [
      { x: 6, y: 30, w: 88, h: 42, to: 2, tr: 'zoom', label: '查看单品详情' },
      { x: 50, y: 89, w: 22, h: 9, to: 4, tr: 'fade', label: 'AI 试衣' },
    ],
    2: [
      { x: 4, y: 6, w: 15, h: 7, to: 1, tr: 'pop', label: '返回衣橱' },
      { x: 8, y: 80, w: 84, h: 11, to: 3, tr: 'sheet', label: '加入穿搭日历' },
    ],
    3: [
      { x: 4, y: 6, w: 15, h: 7, to: 2, tr: 'pop', label: '返回详情' },
      { x: 8, y: 74, w: 84, h: 13, to: 4, tr: 'push', label: 'AI 试穿这套 Look →' },
    ],
    4: [
      { x: 40, y: 62, w: 56, h: 8, to: 5, tr: 'sheet', label: '加入出行打包清单' },
      { x: 4, y: 89, w: 22, h: 9, to: 0, tr: 'fade', label: '首页' },
    ],
    5: [
      { x: 4, y: 6, w: 15, h: 7, to: 4, tr: 'pop', label: '返回试衣间' },
      { x: 4, y: 89, w: 22, h: 9, to: 0, tr: 'fade', label: '回到首页' },
    ],
  },
  jieyouji: {
    0: [
      { x: 6, y: 34, w: 88, h: 36, to: 2, tr: 'zoom', label: '查看漫游路线' },
      { x: 26, y: 89, w: 22, h: 9, to: 1, tr: 'fade', label: '好物' },
      { x: 50, y: 89, w: 22, h: 9, to: 3, tr: 'fade', label: '收藏' },
      { x: 74, y: 89, w: 22, h: 9, to: 5, tr: 'fade', label: '勋章' },
    ],
    1: [
      { x: 6, y: 36, w: 88, h: 36, to: 4, tr: 'sheet', label: '街角打卡' },
      { x: 50, y: 89, w: 22, h: 9, to: 3, tr: 'fade', label: '收藏' },
    ],
    2: [
      { x: 4, y: 6, w: 15, h: 7, to: 0, tr: 'pop', label: '返回漫游' },
      { x: 8, y: 80, w: 84, h: 11, to: 4, tr: 'sheet', label: '到达街角 → 盖章打卡' },
    ],
    3: [
      { x: 6, y: 36, w: 88, h: 34, to: 4, tr: 'push', label: '前往打卡 →' },
      { x: 74, y: 89, w: 22, h: 9, to: 5, tr: 'fade', label: '勋章' },
    ],
    4: [
      { x: 4, y: 6, w: 15, h: 7, to: 2, tr: 'pop', label: '返回路线' },
      { x: 8, y: 80, w: 84, h: 11, to: 5, tr: 'push', label: '点亮城市勋章 →' },
    ],
    5: [
      { x: 4, y: 89, w: 22, h: 9, to: 0, tr: 'fade', label: '回到漫游' },
      { x: 26, y: 89, w: 22, h: 9, to: 1, tr: 'fade', label: '好物' },
    ],
  },
  fanchang: {
    0: [
      { x: 6, y: 32, w: 88, h: 36, to: 4, tr: 'zoom', label: '查看今晚演出排期' },
      { x: 26, y: 89, w: 22, h: 9, to: 1, tr: 'fade', label: '票夹' },
      { x: 50, y: 89, w: 22, h: 9, to: 2, tr: 'fade', label: '现场' },
      { x: 74, y: 89, w: 22, h: 9, to: 3, tr: 'fade', label: '我的' },
    ],
    1: [
      { x: 8, y: 66, w: 84, h: 16, to: 2, tr: 'sheet', label: '核销入场签到' },
      { x: 4, y: 89, w: 22, h: 9, to: 0, tr: 'fade', label: '发现' },
    ],
    2: [
      { x: 4, y: 6, w: 15, h: 7, to: 1, tr: 'pop', label: '返回票夹' },
      { x: 8, y: 74, w: 84, h: 12, to: 5, tr: 'push', label: '逛限定巡演周边 →' },
    ],
    3: [
      { x: 4, y: 89, w: 22, h: 9, to: 0, tr: 'fade', label: '发现' },
      { x: 6, y: 46, w: 88, h: 24, to: 5, tr: 'push', label: '巡演周边 →' },
    ],
    4: [
      { x: 4, y: 6, w: 15, h: 7, to: 0, tr: 'pop', label: '返回发现' },
      { x: 68, y: 36, w: 26, h: 7, to: 1, tr: 'sheet', label: '立即锁座 → 票夹' },
      { x: 6, y: 52, w: 88, h: 28, to: 5, tr: 'push', label: '逛巡演周边 →' },
    ],
    5: [
      { x: 4, y: 6, w: 15, h: 7, to: 4, tr: 'pop', label: '返回排期' },
      { x: 4, y: 89, w: 22, h: 9, to: 0, tr: 'fade', label: '回到发现' },
    ],
  },
  youxi: {
    0: [
      { x: 6, y: 34, w: 88, h: 36, to: 1, tr: 'zoom', label: '进入派对房间' },
      { x: 26, y: 89, w: 22, h: 9, to: 4, tr: 'fade', label: '榜单' },
      { x: 50, y: 89, w: 22, h: 9, to: 5, tr: 'fade', label: '商店' },
      { x: 74, y: 89, w: 22, h: 9, to: 3, tr: 'fade', label: '好友' },
    ],
    1: [
      { x: 4, y: 6, w: 15, h: 7, to: 0, tr: 'pop', label: '退出房间' },
      { x: 8, y: 76, w: 84, h: 12, to: 2, tr: 'sheet', label: '对局结束 → 领取奖励' },
    ],
    2: [
      { x: 8, y: 76, w: 84, h: 12, to: 4, tr: 'push', label: '查看派对榜单 →' },
    ],
    3: [
      { x: 6, y: 40, w: 88, h: 32, to: 1, tr: 'push', label: '邀请好友进房' },
      { x: 50, y: 89, w: 22, h: 9, to: 5, tr: 'fade', label: '商店' },
    ],
    4: [
      { x: 4, y: 89, w: 22, h: 9, to: 0, tr: 'fade', label: '大厅' },
      { x: 50, y: 89, w: 22, h: 9, to: 5, tr: 'fade', label: '道具商店' },
    ],
    5: [
      { x: 4, y: 89, w: 22, h: 9, to: 0, tr: 'fade', label: '回到大厅' },
      { x: 26, y: 89, w: 22, h: 9, to: 4, tr: 'fade', label: '榜单' },
    ],
  },
  chuzou: {
    0: [
      { x: 6, y: 36, w: 88, h: 36, to: 2, tr: 'zoom', label: '查看户外路线详情' },
      { x: 26, y: 89, w: 22, h: 9, to: 1, tr: 'fade', label: '日程' },
      { x: 50, y: 89, w: 22, h: 9, to: 4, tr: 'fade', label: '装备' },
      { x: 74, y: 89, w: 22, h: 9, to: 3, tr: 'fade', label: '我的' },
    ],
    1: [
      { x: 6, y: 34, w: 88, h: 36, to: 2, tr: 'push', label: '路线详情 →' },
      { x: 50, y: 89, w: 22, h: 9, to: 4, tr: 'fade', label: '装备清单' },
    ],
    2: [
      { x: 4, y: 6, w: 15, h: 7, to: 0, tr: 'pop', label: '返回探索' },
      { x: 8, y: 80, w: 84, h: 11, to: 4, tr: 'sheet', label: '报名成功 → 核对装备' },
    ],
    3: [
      { x: 4, y: 89, w: 22, h: 9, to: 0, tr: 'fade', label: '探索' },
      { x: 6, y: 50, w: 88, h: 24, to: 5, tr: 'push', label: '进入队友群聊 →' },
    ],
    4: [
      { x: 4, y: 6, w: 15, h: 7, to: 2, tr: 'pop', label: '返回路线' },
      { x: 8, y: 74, w: 84, h: 12, to: 5, tr: 'push', label: '进入队友群聊 →' },
    ],
    5: [
      { x: 4, y: 6, w: 15, h: 7, to: 4, tr: 'pop', label: '返回装备' },
      { x: 4, y: 89, w: 22, h: 9, to: 0, tr: 'fade', label: '回到探索' },
    ],
  },
  pawday: {
    0: [
      { x: 40, y: 89, w: 20, h: 9, to: 4, tr: 'sheet', label: '新增照护记录' },
      { x: 20, y: 89, w: 20, h: 9, to: 1, tr: 'fade', label: '日历' },
      { x: 60, y: 89, w: 20, h: 9, to: 2, tr: 'fade', label: '印章' },
      { x: 80, y: 89, w: 18, h: 9, to: 3, tr: 'fade', label: '我的' },
    ],
    1: [
      { x: 4, y: 89, w: 18, h: 9, to: 0, tr: 'fade', label: '今日' },
      { x: 60, y: 89, w: 20, h: 9, to: 2, tr: 'fade', label: '印章' },
    ],
    2: [
      { x: 4, y: 89, w: 18, h: 9, to: 0, tr: 'fade', label: '今日' },
      { x: 80, y: 89, w: 18, h: 9, to: 3, tr: 'fade', label: '我的' },
    ],
    3: [
      { x: 4, y: 89, w: 18, h: 9, to: 0, tr: 'fade', label: '今日' },
      { x: 8, y: 72, w: 84, h: 12, to: 5, tr: 'push', label: '欢迎引导页' },
    ],
    4: [
      { x: 4, y: 6, w: 15, h: 7, to: 0, tr: 'pop', label: '取消' },
      { x: 8, y: 80, w: 84, h: 11, to: 2, tr: 'push', label: '保存并盖章 →' },
    ],
    5: [{ x: 8, y: 78, w: 84, h: 12, to: 0, tr: 'fade', label: '开始记录今日手账' }],
  },
  slatevault: {
    0: [{ x: 8, y: 78, w: 84, h: 12, to: 1, tr: 'push', label: 'Face ID 解锁密匣' }],
    1: [
      { x: 6, y: 32, w: 88, h: 36, to: 4, tr: 'zoom', label: '查看生物护照凭证' },
      { x: 26, y: 89, w: 22, h: 9, to: 2, tr: 'sheet', label: '扫描加密' },
      { x: 50, y: 89, w: 22, h: 9, to: 5, tr: 'fade', label: '安全分享' },
      { x: 74, y: 89, w: 22, h: 9, to: 3, tr: 'fade', label: '安全设置' },
    ],
    2: [
      { x: 4, y: 6, w: 15, h: 7, to: 1, tr: 'pop', label: '返回密匣' },
      { x: 8, y: 78, w: 84, h: 12, to: 4, tr: 'push', label: '扫描完成 → 查看凭证' },
    ],
    3: [
      { x: 4, y: 89, w: 22, h: 9, to: 1, tr: 'fade', label: '密匣' },
      { x: 50, y: 89, w: 22, h: 9, to: 5, tr: 'fade', label: '安全分享' },
    ],
    4: [
      { x: 4, y: 6, w: 15, h: 7, to: 1, tr: 'pop', label: '返回密匣' },
      { x: 6, y: 54, w: 88, h: 12, to: 5, tr: 'sheet', label: '创建限时安全分享' },
    ],
    5: [
      { x: 4, y: 6, w: 15, h: 7, to: 4, tr: 'pop', label: '返回凭证' },
      { x: 4, y: 89, w: 22, h: 9, to: 1, tr: 'fade', label: '回到密匣' },
    ],
  },
};

let protoState = null;
let protoAutoTimer = 0;
let protoFlashTimer = 0;

function defaultProtoHotspots(idx, total) {
  const list = [];
  if (idx > 0) list.push({ x: 4, y: 6, w: 16, h: 7, to: idx - 1, tr: 'pop', label: '返回上一屏' });
  const next = (idx + 1) % total;
  list.push({ x: 8, y: 64, w: 84, h: 18, to: next, tr: next > idx ? 'push' : 'pop', label: next > idx ? '进入下一屏 →' : '回到首屏' });
  const tabs = Math.min(4, total);
  const tw = 92 / tabs;
  for (let t = 0; t < tabs; t++) {
    if (t === idx) continue;
    list.push({ x: 4 + t * tw, y: 89, w: tw, h: 9, to: t, tr: 'tab', label: `切换至第 ${pad2(t + 1)} 屏` });
  }
  return list;
}

function fitProtoPhone() {
  const wrap = $('#protoPhoneWrap');
  if (!wrap) return;
  const maxH = Math.max(460, innerHeight - 104);
  const z = Math.max(0.52, Math.min(0.76, maxH / 868));
  wrap.style.setProperty('--pz', z.toFixed(3));
}
window.addEventListener('resize', () => { if (protoState) fitProtoPhone(); });

function stopProtoAuto() {
  if (protoAutoTimer) { clearInterval(protoAutoTimer); protoAutoTimer = 0; }
  const btn = $('#protoAutoBtn');
  if (btn) btn.textContent = abLang === 'en' ? '▶ Auto Play' : '▶ 自动演示';
}

function showProtoRipple(px, py) {
  const r = $('#protoRipple');
  if (!r) return;
  r.style.left = `${px}%`;
  r.style.top = `${py}%`;
  r.hidden = true;
  void r.offsetWidth;
  r.hidden = false;
}

function renderProtoHotspots() {
  const box = $('#protoHotspots');
  if (!box || !protoState) return;
  const { styleId, idx, screens } = protoState;
  const custom = PROTO_HOTSPOTS[styleId]?.[idx];
  const spots = custom || defaultProtoHotspots(idx, screens.length);
  box.innerHTML = spots
    .map(
      (h, i) => `<button type="button" class="proto-hs" data-hi="${i}" style="left:${h.x}%;top:${h.y}%;width:${h.w}%;height:${h.h}%"><span class="proto-hs-lbl">${esc(h.label)}</span></button>`,
    )
    .join('');
  box._spots = spots;
}

const PROTO_TR_LABELS = {
  push: 'Push Transition · 右滑推入 (420ms)',
  pop: 'Pop Back · 右滑返回 (420ms)',
  zoom: 'Continuity Expand · 热区原地展开 (FLIP)',
  'zoom-back': 'Continuity Shrink · 原路缩回热区 (FLIP)',
  sheet: 'Bottom Sheet · 底部抽屉 (spring)',
  flip: '3D Card Flip · Y轴翻转 180°',
  fade: 'Crossfade · 交叉淡入淡出 (220ms)',
  tab: 'Crossfade · 底栏切换 (220ms)',
};
let protoHudTimer = null;
let protoCloseTimer = null;
const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
function insetForSpot(sp) {
  if (!sp) return 'inset(38% 12% 38% 12% round 18px)';
  const t = Math.max(0, Math.min(92, sp.y));
  const l = Math.max(0, Math.min(92, sp.x));
  const r = Math.max(0, Math.min(92, 100 - (sp.x + sp.w)));
  const b = Math.max(0, Math.min(92, 100 - (sp.y + sp.h)));
  return `inset(${t.toFixed(2)}% ${r.toFixed(2)}% ${b.toFixed(2)}% ${l.toFixed(2)}% round 18px)`;
}
function showProtoTrHud(mode) {
  const hud = $('#protoTrHud');
  if (!hud) return;
  hud.textContent = PROTO_TR_LABELS[mode] || PROTO_TR_LABELS.push;
  hud.hidden = false;
  hud.classList.remove('is-show');
  void hud.offsetWidth;
  hud.classList.add('is-show');
  clearTimeout(protoHudTimer);
  protoHudTimer = setTimeout(() => hud.classList.remove('is-show'), 1400);
}

function goProtoScreen(nextIdx, tr = 'push', origin = null) {
  if (!protoState) return;
  const { screens, idx } = protoState;
  if (nextIdx < 0 || nextIdx >= screens.length || nextIdx === idx) return;
  const rawMode = protoState.trMode && protoState.trMode !== 'auto' ? protoState.trMode : tr;
  const savedSpot = protoState.clipMap?.[idx];
  const isReversibleZoomBack = rawMode === 'pop' && savedSpot && (protoState.trMode === 'auto' || protoState.trMode === 'zoom');
  const mode = isReversibleZoomBack ? 'zoom-back' : rawMode;
  showProtoTrHud(mode);
  const slides = [...$('#protoScreens').children];
  const curEl = slides[idx];
  const nextEl = slides[nextIdx];
  slides.forEach((s, i) => {
    if (i !== idx && i !== nextIdx) {
      s.className = 'proto-slide is-hidden';
      s.style.transformOrigin = '';
      s.style.clipPath = '';
    }
  });
  curEl.style.transformOrigin = '';
  nextEl.style.transformOrigin = '';
  curEl.style.clipPath = '';
  nextEl.style.clipPath = '';

  if (prefersReducedMotion()) {
    curEl.className = 'proto-slide is-hidden';
    nextEl.className = 'proto-slide is-cur';
  } else if (mode === 'zoom') {
    const sp = origin?.rect || { x: (origin?.x ?? 50) - 22, y: (origin?.y ?? 50) - 6, w: 44, h: 12 };
    protoState.clipMap = protoState.clipMap || {};
    protoState.clipMap[nextIdx] = sp;
    nextEl.className = 'proto-slide is-zoom-in';
    nextEl.style.clipPath = insetForSpot(sp);
    nextEl.style.transition = 'none';
    void nextEl.offsetWidth;
    nextEl.style.transition = '';
    curEl.className = 'proto-slide is-zoom-out';
    nextEl.style.clipPath = 'inset(0% 0% 0% 0% round 0px)';
    nextEl.className = 'proto-slide is-cur';
  } else if (mode === 'zoom-back') {
    delete protoState.clipMap[idx];
    nextEl.className = 'proto-slide is-zoom-out';
    nextEl.style.transition = 'none';
    void nextEl.offsetWidth;
    nextEl.style.transition = '';
    nextEl.className = 'proto-slide is-cur';
    curEl.className = 'proto-slide is-zoom-shrink';
    curEl.style.clipPath = insetForSpot(savedSpot);
  } else if (mode === 'push') {
    nextEl.className = 'proto-slide is-next';
    nextEl.style.transition = 'none';
    void nextEl.offsetWidth;
    nextEl.style.transition = '';
    curEl.className = 'proto-slide is-prev';
    nextEl.className = 'proto-slide is-cur';
  } else if (mode === 'pop') {
    nextEl.className = 'proto-slide is-prev';
    nextEl.style.transition = 'none';
    void nextEl.offsetWidth;
    nextEl.style.transition = '';
    curEl.className = 'proto-slide is-next';
    nextEl.className = 'proto-slide is-cur';
  } else if (mode === 'sheet') {
    nextEl.className = 'proto-slide is-sheet-in';
    nextEl.style.transition = 'none';
    void nextEl.offsetWidth;
    nextEl.style.transition = '';
    curEl.className = 'proto-slide is-sheet-back';
    nextEl.className = 'proto-slide is-cur';
  } else if (mode === 'flip') {
    nextEl.className = 'proto-slide is-flip-in';
    nextEl.style.transition = 'none';
    void nextEl.offsetWidth;
    nextEl.style.transition = '';
    curEl.className = 'proto-slide is-flip-out';
    nextEl.className = 'proto-slide is-cur';
  } else {
    nextEl.className = 'proto-slide is-fade-out';
    nextEl.style.transition = 'none';
    void nextEl.offsetWidth;
    nextEl.style.transition = '';
    curEl.className = 'proto-slide is-fade-out';
    nextEl.className = 'proto-slide is-cur';
  }
  protoState.idx = nextIdx;
  $('#protoSteps').querySelectorAll('.proto-step').forEach((b, i) => b.classList.toggle('is-on', i === nextIdx));
  renderProtoHotspots();
}

async function openPrototype(styleId, sourceEl = null) {
  if (!state) return;
  clearTimeout(protoCloseTimer);
  trackJourney('play_proto', styleId);
  const srcNode = sourceEl
    || document.querySelector(`.gcard[data-id="${CSS.escape(styleId)}"] .mini-bezel`)
    || railEl?.querySelector('.phone .bezel')
    || $('#protoBtn');
  const srcRect = srcNode?.getBoundingClientRect?.() || null;
  let data = detailData?.style?.id === styleId ? detailData : null;
  if (!data) {
    try {
      data = await (await fetch(`/api/showcase/${encodeURIComponent(styleId)}`)).json();
    } catch {}
  }
  if (!data?.screens?.length) return;
  const st = data.style;
  const en = typeof abLang !== 'undefined' && abLang === 'en';
  stopProtoAuto();
  protoState = { styleId: st.id, style: st, screens: data.screens, idx: 0, trMode: 'auto', clipMap: {}, srcNode };
  $('#protoTrBar')?.querySelectorAll('.proto-tr-pill').forEach((b) => b.classList.toggle('is-on', b.dataset.tr === 'auto'));
  $('#protoTitle').textContent = en ? (st.en || st.name) : `${st.name} · ${st.en || ''}`;
  $('#protoSub').textContent = en
    ? 'Tap buttons, cards, or tabs inside the phone to experience native iOS transitions.'
    : '直接点击手机画面中的搜索栏、按钮、卡片或底栏，体验原生 iOS 推入与切屏交互。';
  $('#protoCopyBtn').textContent = proUnlocked
    ? (en ? 'Copy Full Prototype Prompt for AI' : '复制全流程交互源码给 AI')
    : (en ? '🔒 Unlock Pro to Copy Interactive Source' : '🔒 解锁 Pro 复刻完整交互原型');

  // Render slides (CDN preview PNG on public static site to protect Pro source; iframe or previewImg)
  $('#protoScreens').innerHTML = data.screens
    .map((sc, i) => {
      const inner = sc.previewImg
        ? `<img src="${esc(sc.previewImg)}" alt="${esc(sc.title || sc.name)}">`
        : `<iframe sandbox="allow-scripts" src="/showcase/${encodeURIComponent(st.id)}/${encodeURIComponent(sc.name)}?v=${Math.round(sc.mtime || 0)}" style="width:390px;height:844px;border:0;pointer-events:none"></iframe>`;
      return `<div class="proto-slide ${i === 0 ? 'is-cur' : 'is-hidden'}">${inner}</div>`;
    })
    .join('');

  $('#protoSteps').innerHTML = data.screens
    .map(
      (sc, i) => `<button type="button" class="proto-step${i === 0 ? ' is-on' : ''}" data-pi="${i}"><span class="proto-step-num">${pad2(i + 1)}</span><span class="proto-step-name">${esc(en ? humanizeScreenSlug(sc.name) : sc.title)}</span></button>`,
    )
    .join('');

  $('#protoHotspots').classList.remove('show-hints', 'flash-hints');
  $('#protoHintBtn').setAttribute('aria-pressed', 'false');
  renderProtoHotspots();
  fitProtoPhone();
  const modal = $('#protoModal');
  const wrap = $('#protoPhoneWrap');
  modal.classList.remove('is-leaving');
  modal.hidden = false;

  // #2 FLIP shared-element open from source phone/button into center stage
  if (!prefersReducedMotion() && srcRect && srcRect.width > 12 && srcRect.height > 12 && wrap) {
    modal.classList.add('is-entering');
    const dst = wrap.getBoundingClientRect();
    const dx = (srcRect.left + srcRect.width / 2) - (dst.left + dst.width / 2);
    const dy = (srcRect.top + srcRect.height / 2) - (dst.top + dst.height / 2);
    const s = Math.max(0.24, Math.min(1.2, srcRect.width / Math.max(1, dst.width)));
    wrap.style.transition = 'none';
    wrap.style.transform = `translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,0) scale(${s.toFixed(3)})`;
    void wrap.offsetWidth;
    requestAnimationFrame(() => {
      modal.classList.remove('is-entering');
      wrap.style.transition = 'transform .42s cubic-bezier(.22,1,.36,1)';
      wrap.style.transform = 'translate3d(0,0,0) scale(1)';
    });
  } else if (wrap) {
    wrap.style.transition = '';
    wrap.style.transform = '';
  }

  // Flash hotspots briefly on open so users immediately discover interactive areas
  $('#protoHotspots').classList.add('flash-hints');
  clearTimeout(protoFlashTimer);
  protoFlashTimer = setTimeout(() => $('#protoHotspots')?.classList.remove('flash-hints'), 1100);
}

function closePrototype() {
  stopProtoAuto();
  clearTimeout(protoFlashTimer);
  clearTimeout(protoCloseTimer);
  const modal = $('#protoModal');
  const wrap = $('#protoPhoneWrap');
  const srcNode = protoState?.srcNode;
  protoState = null;
  if (!modal || modal.hidden) return;

  const srcRect = srcNode?.isConnected ? srcNode.getBoundingClientRect() : null;
  if (!prefersReducedMotion() && srcRect && srcRect.width > 12 && srcRect.height > 12 && wrap) {
    const dst = wrap.getBoundingClientRect();
    const dx = (srcRect.left + srcRect.width / 2) - (dst.left + dst.width / 2);
    const dy = (srcRect.top + srcRect.height / 2) - (dst.top + dst.height / 2);
    const s = Math.max(0.24, Math.min(1.2, srcRect.width / Math.max(1, dst.width)));
    modal.classList.add('is-leaving');
    wrap.style.transition = 'transform .3s cubic-bezier(.32,.72,0,1)';
    wrap.style.transform = `translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,0) scale(${s.toFixed(3)})`;
    protoCloseTimer = setTimeout(() => {
      modal.hidden = true;
      modal.classList.remove('is-leaving');
      wrap.style.transition = '';
      wrap.style.transform = '';
    }, 300);
  } else {
    modal.hidden = true;
    modal.classList.remove('is-leaving', 'is-entering');
    if (wrap) { wrap.style.transition = ''; wrap.style.transform = ''; }
  }
}

$('#protoBtn')?.addEventListener('click', () => {
  if (detailData?.style?.id) {
    const activePhone = railEl?.querySelector('.phone.is-selected .bezel') || railEl?.querySelector('.phone .bezel');
    openPrototype(detailData.style.id, activePhone || $('#protoBtn'));
  }
});
$('#protoClose')?.addEventListener('click', closePrototype);
$('#protoModal')?.addEventListener('click', (e) => { if (e.target === e.currentTarget) closePrototype(); });
$('#protoHotspots')?.addEventListener('click', (e) => {
  if (!protoState) return;
  const hs = e.target.closest('.proto-hs');
  if (!hs) {
    $('#protoHotspots').classList.add('flash-hints');
    clearTimeout(protoFlashTimer);
    protoFlashTimer = setTimeout(() => $('#protoHotspots')?.classList.remove('flash-hints'), 1100);
    return;
  }
  stopProtoAuto();
  const spot = $('#protoHotspots')._spots?.[Number(hs.dataset.hi)];
  if (!spot) return;
  const cx = spot.x + spot.w / 2;
  const cy = spot.y + spot.h / 2;
  showProtoRipple(cx, cy);
  setTimeout(() => goProtoScreen(spot.to, spot.tr, { x: cx, y: cy, rect: spot }), 90);
});
$('#protoTrBar')?.addEventListener('click', (e) => {
  const b = e.target.closest('.proto-tr-pill');
  if (!b || !protoState) return;
  protoState.trMode = b.dataset.tr || 'auto';
  $('#protoTrBar').querySelectorAll('.proto-tr-pill').forEach((el) => el.classList.toggle('is-on', el === b));
});
// Edge swipe-right to go back inside #protoViewport
(() => {
  const vp = $('#protoViewport');
  if (!vp) return;
  let sw = null;
  vp.addEventListener('pointerdown', (e) => {
    if (!protoState || protoState.idx <= 0) return;
    const r = vp.getBoundingClientRect();
    const rx = (e.clientX - r.left) / r.width;
    if (rx > 0.22) return;
    sw = { x0: e.clientX, r, dx: 0 };
  });
  window.addEventListener('pointermove', (e) => {
    if (!sw || !protoState) return;
    sw.dx = Math.max(0, e.clientX - sw.x0);
    if (sw.dx < 8) return;
    const pct = Math.min(1, sw.dx / sw.r.width);
    const slides = [...$('#protoScreens').children];
    const curEl = slides[protoState.idx];
    const prevEl = slides[protoState.idx - 1];
    if (curEl && prevEl) {
      curEl.style.transition = 'none';
      prevEl.style.transition = 'none';
      curEl.style.transform = `translate3d(${pct * 100}%,0,0)`;
      prevEl.className = 'proto-slide is-prev';
      prevEl.style.transform = `translate3d(${-26 + pct * 26}%,0,0) scale(${0.97 + pct * 0.03})`;
      prevEl.style.filter = `brightness(${0.78 + pct * 0.22})`;
    }
  });
  window.addEventListener('pointerup', () => {
    if (!sw || !protoState) { sw = null; return; }
    const d = sw; sw = null;
    if (d.dx < 8) return;
    const slides = [...$('#protoScreens').children];
    const curEl = slides[protoState.idx];
    const prevEl = slides[protoState.idx - 1];
    [curEl, prevEl].forEach((el) => { if (el) { el.style.transition = ''; el.style.transform = ''; el.style.filter = ''; } });
    if (d.dx > d.r.width * 0.28) {
      stopProtoAuto();
      goProtoScreen(protoState.idx - 1, 'pop');
    } else if (prevEl) {
      prevEl.className = 'proto-slide is-hidden';
    }
  });
})();
$('#protoSteps')?.addEventListener('click', (e) => {
  const b = e.target.closest('.proto-step');
  if (!b || !protoState) return;
  stopProtoAuto();
  const next = Number(b.dataset.pi);
  goProtoScreen(next, next > protoState.idx ? 'push' : 'pop');
});
$('#protoHintBtn')?.addEventListener('click', () => {
  const on = $('#protoHotspots').classList.toggle('show-hints');
  $('#protoHintBtn').setAttribute('aria-pressed', String(on));
});
$('#protoResetBtn')?.addEventListener('click', () => {
  if (!protoState) return;
  stopProtoAuto();
  goProtoScreen(0, 'pop');
});
$('#protoAutoBtn')?.addEventListener('click', () => {
  if (!protoState) return;
  if (protoAutoTimer) { stopProtoAuto(); return; }
  $('#protoAutoBtn').textContent = abLang === 'en' ? '⏸ Pause Demo' : '⏸ 暂停演示';
  const step = () => {
    if (!protoState) { stopProtoAuto(); return; }
    const next = (protoState.idx + 1) % protoState.screens.length;
    const spots = $('#protoHotspots')._spots || [];
    const match = spots.find((s) => s.to === next) || spots[0];
    const cx = match ? match.x + match.w / 2 : 50;
    const cy = match ? match.y + match.h / 2 : 50;
    if (match) showProtoRipple(cx, cy);
    const autoTr = match?.tr || (next > protoState.idx ? 'push' : 'pop');
    setTimeout(() => goProtoScreen(next, autoTr, { x: cx, y: cy, rect: match }), 140);
  };
  step();
  protoAutoTimer = setInterval(step, 1500);
});
$('#protoCopyBtn')?.addEventListener('click', () => {
  if (!protoState) return;
  const st = protoState.style;
  closePrototype();
  copyStylePrompt(st.id);
});
window.addEventListener('keydown', (e) => {
  if (!protoState || $('#protoModal').hidden) return;
  if (e.key === 'Escape') { closePrototype(); e.stopImmediatePropagation(); return; }
  if (e.key === 'ArrowRight') { e.preventDefault(); stopProtoAuto(); goProtoScreen(Math.min(protoState.screens.length - 1, protoState.idx + 1), 'push'); }
  if (e.key === 'ArrowLeft') { e.preventDefault(); stopProtoAuto(); goProtoScreen(Math.max(0, protoState.idx - 1), 'pop'); }
}, true);

window.__abIsPro = () => !!proUnlocked;
window.__abOpenPro = (src) => {
  trackJourney('open_pro_modal', src || 'proto_lab');
  if (typeof openProModal === 'function') openProModal();
};

/* ---------- theme toggle ---------- */
if (localStorage.getItem('ab-dark') === '1') document.body.classList.add('is-dark');
$('#themeBtn')?.addEventListener('click', () => {
  const dark = document.body.classList.toggle('is-dark');
  localStorage.setItem('ab-dark', dark ? '1' : '0');
});

/* ---------- misc ---------- */
$('#copyCfg').addEventListener('click', async () => {
  await navigator.clipboard.writeText($('#mcpCfg').textContent);
  toast('MCP 配置已复制');
});
let toastTimer = 0;
function toast(t) {
  const el = $('#toast');
  el.textContent = t;
  el.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-on'), 2600);
}
document.addEventListener('keydown', (e) => {
  if (e.target.closest('textarea,input')) { if (e.key === 'Escape') { closeComposer(); closeAuthModal(); closeProModal(); closeNewProjModal(); } return; }
  if (view === 'project' && (e.key === 'c' || e.key === 'C')) setCommenting(!commenting);
  if (e.key === 'Escape') {
    if ($('#newProjModal') && !$('#newProjModal').hidden) { closeNewProjModal(); return; }
    if ($('#projPop') && !$('#projPop').hidden) { setProjPop(false); return; }
    if ($('#authModal') && !$('#authModal').hidden) { closeAuthModal(); return; }
    if ($('#proModal') && !$('#proModal').hidden) { closeProModal(); return; }
    if (view === 'detail') { backToGallery(); return; }
    closeComposer(); setCommenting(false); setDrawer(false);
  }
});

/* ---------- Global Supabase Auth (Google / GitHub / Email Magic Link) ---------- */
let sbClient = null;
let currentUser = null;
let currentProfile = null;
let authAccessToken = null;

function setAuthMsg(text, tone = '') {
  const el = $('#authMsg');
  if (!el) return;
  if (!text) { el.hidden = true; el.textContent = ''; el.className = 'auth-msg'; return; }
  el.hidden = false;
  el.textContent = text;
  el.className = `auth-msg${tone ? ' is-' + tone : ''}`;
}

function openAuthModal({ titleZh = '', titleEn = '', subZh = '', subEn = '' } = {}) {
  if (!IS_PUBLIC_DEMO) {
    // Local CLI workbench doesn't need cloud auth unless buying/fetching key
    openProModal();
    return;
  }
  const m = $('#authModal');
  if (!m) return;
  const en = typeof abLang !== 'undefined' && abLang === 'en';
  const ttlEl = $('#authModalTitle');
  if (ttlEl) {
    ttlEl.textContent = en
      ? (titleEn || 'Sign in to ScreenBench')
      : (titleZh || '登录 ScreenBench');
  }
  const subEl = $('#authModalSub');
  if (subEl) {
    const subTxt = en ? subEn : subZh;
    subEl.textContent = subTxt || '';
    subEl.hidden = !subTxt;
  }
  setAuthMsg('');
  m.hidden = false;
  $('#authMenu') && ($('#authMenu').hidden = true);
}

function requireSignInForCopy({ label = '', pending = null } = {}) {
  if (!IS_PUBLIC_DEMO) return true;
  if (currentUser && authAccessToken) return true;
  const en = typeof abLang !== 'undefined' && abLang === 'en';
  try {
    if (pending) sessionStorage.setItem('ab-pending-copy', JSON.stringify(pending));
    sessionStorage.setItem(
      'ab-return-view',
      JSON.stringify({ view, styleId: detailData?.style?.id || '' }),
    );
  } catch {}
  openAuthModal({
    titleZh: label ? `免费登录以复制「${label}」` : '免费登录以复制代码',
    titleEn: label ? `Sign in for free to copy "${label}"` : 'Sign in for free to copy',
    subZh: '免费注册/登录即可一键复制全部 24 套免费风格与微动效源码，并附赠 1 个云同步分享项目额度。',
    subEn: 'Sign in for free to copy all 24 free UI systems & micro-motions (includes 1 free cloud project).',
  });
  toast(en ? 'Please sign in for free before copying' : '请先免费登录账号后再复制');
  return false;
}
function closeAuthModal() {
  const m = $('#authModal');
  if (m) m.hidden = true;
}

let proEntitlement = null;

async function fetchProEntitlement({ withDownload = false } = {}) {
  if (!window.__APPBENCH_STATIC__ || !authAccessToken) return null;
  try {
    const url = withDownload ? '/api/pro/entitlement?download=1' : '/api/pro/entitlement';
    const r = await fetch(url, {
      headers: { authorization: `Bearer ${authAccessToken}` },
    });
    const d = await r.json().catch(() => null);
    if (r.ok && d?.ok) {
      proEntitlement = { ...(proEntitlement || {}), ...d };
      if (d.unlocked) proUnlocked = true;
    } else if (d && !d.ok && withDownload) {
      return d;
    }
  } catch {}
  return proEntitlement;
}

function refreshProCopyBadges() {
  const en = typeof abLang !== 'undefined' && abLang === 'en';
  const isPro = !!(currentProfile?.tier === 'pro' || state?.localPro?.installed || proUnlocked);
  document.querySelectorAll('.gcard-copy[data-copy-style]').forEach((b) => {
    const st = state?.styles?.find((x) => x.id === b.dataset.copyStyle);
    if (!st) return;
    b.textContent = st.tier === 'pro' && !isPro
      ? '🔒 Pro'
      : (en ? 'Copy' : '复制');
  });
  document.querySelectorAll('.am-copy-btn[data-am-copy]').forEach((b) => {
    const item = APP_MOTIONS.find((x) => x.id === b.dataset.amCopy);
    if (!item) return;
    b.textContent = item.tier === 'pro' && !isPro
      ? (en ? 'Unlock Pro' : '解锁 Pro 复制')
      : (en ? 'Copy All' : '复制整套');
  });
  if (view === 'appmotionDetail' && appMotionDetailPack && $('#copyStyleBtn')) {
    $('#copyStyleBtn').textContent = appMotionDetailPack.tier === 'pro' && !isPro
      ? (en ? 'Unlock Pro to Copy' : '解锁 Pro 复制')
      : (en ? 'Copy Motion Pack' : '复制整套动效');
  }
}

function setMenuLbl(sel, txt) {
  const el = $(sel);
  if (!el) return;
  const lbl = el.querySelector('.am-lbl');
  if (lbl) lbl.textContent = txt;
  else el.textContent = txt;
}

function renderAuthUi() {
  const btn = $('#authBtn');
  if (!btn) return;
  if (!IS_PUBLIC_DEMO) {
    // Local CLI mode: hide cloud Sign-in button, show clear local Pro status on #topBuyBtn
    btn.hidden = true;
    $('#authMenu') && ($('#authMenu').hidden = true);
    const localInstalled = !!state?.localPro?.installed;
    if ($('#topBuyBtn')) {
      $('#topBuyBtn').hidden = false;
      $('#topBuyBtn').textContent = localInstalled
        ? 'PRO'
        : (abLang === 'en' ? 'Pro $14.9' : 'Pro ¥99');
    }
    return;
  }
  btn.hidden = false;
  if (!currentUser) {
    btn.className = 'auth-btn';
    btn.textContent = abLang === 'en' ? 'Sign in' : '登录';
    $('#authMenu') && ($('#authMenu').hidden = true);
    if ($('#authAdminBtn')) $('#authAdminBtn').hidden = true;
    if ($('#topBuyBtn')) $('#topBuyBtn').hidden = false;
    refreshProCopyBadges();
    return;
  }
  const meta = currentUser.user_metadata || {};
  const name = currentProfile?.full_name || meta.full_name || meta.name || (currentUser.email || 'User').split('@')[0];
  const avatar = safeAvatarUrl(currentProfile?.avatar_url || meta.avatar_url || meta.picture || '');
  const isPro = currentProfile?.tier === 'pro' || proUnlocked;
  const isOwner = Boolean(proEntitlement?.isAdmin);
  btn.className = 'auth-btn is-user';
  btn.title = `${name} (${currentUser.email || ''})`;
  btn.innerHTML = `${avatar ? `<img class="auth-avatar" src="${esc(avatar)}" referrerpolicy="no-referrer" alt="">` : `<span class="auth-avatar">${esc(name.slice(0, 1).toUpperCase())}</span>`}<span class="auth-user-name">${esc(name)}</span>${isPro ? '<span class="auth-tier-pill is-pro">PRO</span>' : ''}<svg class="auth-chev" viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 6.5 8 10l3.5-3.5"/></svg>`;
  if ($('#authMenuName')) $('#authMenuName').textContent = name;
  if ($('#authMenuEmail')) $('#authMenuEmail').textContent = currentUser.email || '';
  if ($('#authMenuTier')) {
    $('#authMenuTier').textContent = isPro ? 'PRO' : 'FREE';
    $('#authMenuTier').className = `auth-tier-pill${isPro ? ' is-pro' : ''}`;
  }
  if ($('#authAdminBtn')) {
    $('#authAdminBtn').hidden = !isOwner;
    setMenuLbl('#authAdminBtn', abLang === 'en' ? 'Admin Console' : '管理后台');
  }
  if ($('#authUpgradeBtn')) {
    $('#authUpgradeBtn').hidden = isPro;
    $('#authUpgradeBtn').classList.toggle('is-pro-act', !isPro);
    setMenuLbl('#authUpgradeBtn', abLang === 'en' ? 'Upgrade to Pro' : '升级 Pro · ¥99');
  }
  if ($('#authSyncTokBtn')) {
    $('#authSyncTokBtn').hidden = false;
    setMenuLbl('#authSyncTokBtn', abLang === 'en' ? 'Cloud Sync Token' : '云同步口令');
  }
  if ($('#authLicenseBtn')) {
    const lk = proEntitlement?.licenseKey;
    $('#authLicenseBtn').hidden = !(isPro && lk);
    if (lk) setMenuLbl('#authLicenseBtn', abLang === 'en' ? 'CLI License Key' : 'CLI 激活命令');
  }
  if ($('#authResetTestBtn')) {
    $('#authResetTestBtn').hidden = !(isOwner && isPro);
  }
  if ($('#topBuyBtn')) $('#topBuyBtn').hidden = isPro;
  refreshProCopyBadges();
  if (view === 'agent') renderAgentHub();
}

async function syncUserProfile(session) {
  currentUser = session?.user || null;
  authAccessToken = session?.access_token || null;
  currentProfile = null;
  proEntitlement = null;
  if (!currentUser && IS_PUBLIC_DEMO) {
    proUnlocked = false;
    cloudProjects = [];
    cloudActiveProject = null;
    cloudProjectsLoaded = false;
    myStyleVotes = {};
    syncVoteUI();
  }
  fetchStyleVotes();
  if (currentUser && sbClient) {
    try {
      const { data } = await sbClient
        .from('profiles')
        .select('id,email,full_name,avatar_url,tier,pro_unlocked_at')
        .eq('id', currentUser.id)
        .maybeSingle();
      if (data) {
        currentProfile = data;
        if (data.tier === 'pro') {
          proUnlocked = true;
        }
      }
      await fetchProEntitlement();
    } catch {}
  }
  renderAuthUi();
  if (IS_PUBLIC_DEMO && view === 'project' && state) render();
  if (currentUser) {
    closeAuthModal();
    try {
      if (sessionStorage.getItem('ab-reopen-buy') === '1') {
        sessionStorage.removeItem('ab-reopen-buy');
        if (!(currentProfile?.tier === 'pro' || proUnlocked)) openProModal();
      }
    } catch {}
    await resumePostLoginActions();
  }
}

async function resumePostLoginActions() {
  if (!currentUser || !state) return;
  try {
    const rawRet = sessionStorage.getItem('ab-return-view');
    if (rawRet) {
      sessionStorage.removeItem('ab-return-view');
      const ret = JSON.parse(rawRet);
      if (ret?.view === 'detail' && ret.styleId && state.styles?.some((s) => s.id === ret.styleId)) {
        await openDetail(ret.styleId);
      } else if (ret?.view === 'motion') {
        view = 'motion';
        render();
      }
    }
    const rawPending = sessionStorage.getItem('ab-pending-copy');
    if (rawPending) {
      sessionStorage.removeItem('ab-pending-copy');
      const pend = JSON.parse(rawPending);
      const en = typeof abLang !== 'undefined' && abLang === 'en';
      if (pend?.kind === 'style' && pend.styleId) {
        try {
          await copyStylePrompt(pend.styleId, pend.screenName || '');
        } catch {
          toast(en ? 'Signed in ✓ Click Copy again to copy prompt' : '登录成功 ✓ 现在点击复制即可获取源码');
        }
      } else if (pend?.kind === 'motion' && pend.motionId) {
        if (!motions.length) motions = await (await fetch('/api/motions')).json().catch(() => []);
        const mm = motions.find((x) => x.id === pend.motionId);
        const payload = pend.act === 'claude' ? mm?.claude : pend.act === 'codex' ? mm?.codex : mm?.code;
        if (payload) {
          try {
            await navigator.clipboard.writeText(payload);
            toast(en ? `Signed in & copied "${mm.en}" ✓` : `登录成功，已自动复制「${mm.name}」✓`);
          } catch {
            toast(en ? 'Signed in ✓ Click the motion button to copy' : '登录成功 ✓ 现在点击按钮即可复制动效源码');
          }
        } else {
          toast(en ? 'Signed in ✓' : '登录成功 ✓');
        }
      }
    }
  } catch {}
}

async function ensureSupabase() {
  if (sbClient) return sbClient;
  let cfg = window.__APPBENCH_AUTH__ || {};
  if (!cfg.supabaseUrl || !cfg.supabaseAnonKey) {
    try {
      const apiCfg = await loadCheckoutConfig();
      if (apiCfg?.supabase?.url && apiCfg?.supabase?.anonKey) {
        cfg = { supabaseUrl: apiCfg.supabase.url, supabaseAnonKey: apiCfg.supabase.anonKey };
        window.__APPBENCH_AUTH__ = cfg;
      }
    } catch {}
  }
  if (!cfg.supabaseUrl || !cfg.supabaseAnonKey) return null;
  let createClient = null;
  const localModPath = window.__APPBENCH_STATIC__ ? './supabase.min.js' : '/supabase.min.js';
  try {
    const mod = await import(localModPath);
    if (mod?.createClient) createClient = mod.createClient;
  } catch {}
  if (!createClient) return null;
  sbClient = createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
    auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
  return sbClient;
}

async function initAuth() {
  const sb = await ensureSupabase();
  if (!sb) { renderAuthUi(); return; }
  const { data } = await sb.auth.getSession();
  await syncUserProfile(data?.session || null);
  sb.auth.onAuthStateChange((_event, session) => {
    syncUserProfile(session || null);
  });
}

async function startOAuth(provider) {
  if (!IS_PUBLIC_DEMO) {
    window.open('https://screenbench.dev/studio/#buy', '_blank', 'noopener');
    closeAuthModal();
    openProModal();
    setPayNotice(
      abLang === 'en'
        ? 'Opened screenbench.dev/studio in a new tab to sign in with Google. Paste your license key below once signed in!'
        : '已在新标签页打开官网（screenbench.dev）完成 Google 登录。登录后把授权码粘贴到下方即可激活本机 Pro！',
    );
    return;
  }
  const sb = await ensureSupabase();
  if (!sb) {
    setAuthMsg(
      abLang === 'en'
        ? 'Auth service failed to initialize — please hard-refresh the page (Cmd+Shift+R) and try again.'
        : '登录模块加载失败，请按 Cmd+Shift+R 强制刷新一次页面后重试。',
      'warn',
    );
    return;
  }
  let redirectUrl = location.origin + location.pathname;
  try {
    if (sessionStorage.getItem('ab-reopen-buy') === '1') redirectUrl += '?buy=1';
  } catch {}
  setAuthMsg(
    abLang === 'en'
      ? `Redirecting to ${provider === 'google' ? 'Google' : 'GitHub'}…`
      : `正在跳转到 ${provider === 'google' ? 'Google' : 'GitHub'} 登录…`,
  );
  const { error } = await sb.auth.signInWithOAuth({
    provider,
    options: { redirectTo: redirectUrl },
  });
  if (error) setAuthMsg(abLang === 'en' ? `Sign-in failed: ${error.message}` : `登录失败：${error.message}`, 'warn');
}

$('#authBtn')?.addEventListener('click', (e) => {
  e.stopPropagation();
  if (!currentUser) { openAuthModal(); return; }
  const menu = $('#authMenu');
  if (menu) menu.hidden = !menu.hidden;
});
document.addEventListener('click', (e) => {
  if (!e.target.closest('#authWrap') && $('#authMenu')) $('#authMenu').hidden = true;
});
$('#authClose')?.addEventListener('click', closeAuthModal);
$('#authModal')?.addEventListener('click', (e) => { if (e.target === e.currentTarget) closeAuthModal(); });
$('#googleLoginBtn')?.addEventListener('click', () => startOAuth('google'));
$('#githubLoginBtn')?.addEventListener('click', () => startOAuth('github'));
$('#emailLoginForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = ($('#authEmailInput')?.value || '').trim();
  if (!email) return;
  if (!IS_PUBLIC_DEMO) {
    window.open('https://screenbench.dev/studio/#buy', '_blank', 'noopener');
    closeAuthModal();
    openProModal();
    setPayNotice(
      abLang === 'en'
        ? 'Opened screenbench.dev/studio in a new tab to sign in via email. Paste your license key below once signed in!'
        : '已在新标签页打开官网（screenbench.dev）完成邮箱登录。登录后把授权码粘贴到下方即可激活本机 Pro！',
    );
    return;
  }
  const sb = await ensureSupabase();
  if (!sb) {
    setAuthMsg(
      abLang === 'en'
        ? 'Auth service failed to initialize — please hard-refresh the page (Cmd+Shift+R) and try again.'
        : '登录模块加载失败，请按 Cmd+Shift+R 强制刷新一次页面后重试。',
      'warn',
    );
    return;
  }
  let emailRedir = location.origin + location.pathname;
  try {
    if (sessionStorage.getItem('ab-reopen-buy') === '1') emailRedir += '?buy=1';
  } catch {}
  setAuthMsg(abLang === 'en' ? 'Sending magic link…' : '正在发送登录链接…');
  const { error } = await sb.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: emailRedir },
  });
  if (error) setAuthMsg(abLang === 'en' ? `Failed to send: ${error.message}` : `发送失败：${error.message}`, 'warn');
  else setAuthMsg(
    abLang === 'en'
      ? `Magic link sent to ${email} — check your inbox and click to sign in.`
      : `已发送免密登录链接至 ${email}，请在邮箱查收并点击登录。`,
    'ok',
  );
});
$('#authAgentSetupBtn')?.addEventListener('click', () => {
  $('#authMenu') && ($('#authMenu').hidden = true);
  view = 'agent';
  render();
  $('#stage').scrollTo({ top: 0, left: 0 });
});
$('#authResetTestBtn')?.addEventListener('click', async () => {
  $('#authMenu') && ($('#authMenu').hidden = true);
  if (!authAccessToken) return;
  const r = await fetch('/api/pro/owner-reset', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${authAccessToken}` },
    body: '{}',
  });
  if (r.ok) {
    proUnlocked = false;
    if (proEntitlement) proEntitlement = { ...proEntitlement, unlocked: false, licenseKey: null, proArchiveUrl: null };
    if (currentProfile) currentProfile.tier = 'free';
    renderAuthUi();
    toast('已重置回 FREE 状态，可继续测下一笔支付 ✓');
  }
});
$('#authUpgradeBtn')?.addEventListener('click', () => {
  $('#authMenu') && ($('#authMenu').hidden = true);
  if (currentProfile?.tier === 'pro' || proUnlocked) {
    toast(abLang === 'en' ? 'Your AppBench Pro license is active ✓' : '你的 AppBench Pro 商业买断权益已生效 ✓');
    return;
  }
  openProModal();
});
$('#authDownloadProBtn')?.addEventListener('click', async () => {
  $('#authMenu') && ($('#authMenu').hidden = true);
  const ent = await fetchProEntitlement({ withDownload: true });
  const en = abLang === 'en';
  if (ent && ent.ok === false && ent.error) {
    toast(ent.error);
    return;
  }
  if (ent?.proArchiveUrl) {
    window.open(ent.proArchiveUrl, '_blank', 'noopener');
    toast(
      en
        ? 'Downloading screenbench-pro.tar.gz — run: screenbench install screenbench-pro.tar.gz'
        : '开始下载 Pro 资产包（90秒加密签名链接），下载后运行：screenbench install screenbench-pro.tar.gz',
    );
  } else {
    toast(en ? 'Pro pack URL is not configured yet' : 'Pro 离线包下载链接尚未配置');
  }
});
$('#authSyncTokBtn')?.addEventListener('click', async () => {
  $('#authMenu') && ($('#authMenu').hidden = true);
  await copyMyCloudSyncToken();
});
$('#authLicenseBtn')?.addEventListener('click', async () => {
  const lk = proEntitlement?.licenseKey;
  if (!lk) return;
  await navigator.clipboard.writeText(`screenbench activate ${lk}`);
  $('#authMenu') && ($('#authMenu').hidden = true);
  toast(abLang === 'en' ? 'Copied CLI activation command (keep private)' : '✓ 已复制 CLI 激活命令（含私人授权码，请勿外传）');
});
$('#authLogoutBtn')?.addEventListener('click', async () => {
  if (sbClient) await sbClient.auth.signOut();
  currentUser = null;
  currentProfile = null;
  authAccessToken = null;
  proEntitlement = null;
  adminData = null;
  if ($('#admList')) $('#admList').innerHTML = '';
  if ($('#adminModal')) $('#adminModal').hidden = true;
  if (IS_PUBLIC_DEMO) proUnlocked = false;
  myStyleVotes = {};
  syncVoteUI();
  renderAuthUi();
  toast(abLang === 'en' ? 'Signed out' : '已退出登录');
});

/* ---------- Global EN / ZH i18n for Workbench ---------- */
const _urlLang = new URLSearchParams(location.search).get('lang');
let abLang = (_urlLang === 'en' || _urlLang === 'zh') ? _urlLang : (localStorage.getItem('ab-lang') || (/^zh/i.test(navigator.language || '') ? 'zh' : 'en'));
const CAT_EN = { '全部': 'All', '材质': 'Tactile', '极简': 'Minimal', '潮流': 'Trendy', '商业': 'Commercial', '科技': 'Tech', '生活': 'Lifestyle', '艺术': 'Art', '风格': 'Style' };
const MCAT_EN = {
  '全部': 'All',
  '液态玻璃': 'Liquid Optics',
  'AI 原生': 'AI Native',
  '移动手势': 'Gestures',
  '原创': 'Originals',
  '加载': 'Loaders',
  '滑块': 'Sliders',
  '按钮': 'Buttons',
  '输入': 'Inputs',
  '卡片': 'Cards',
  '基础反馈': 'Feedback',
  '导航转场': 'Navigation',
  '手势卡片': 'Gestures',
  'AI 交互': 'AI Motion',
  '数据微动': 'Data',
};
const STYLE_SCENE_EN = {
  calm: 'Soundscapes · Sleep Podcasts',
  waylight: 'City Walks · Travel Companion',
  hera: 'Artisan Objects · Clean D2C',
  bento: 'Creator Schedule · Reading Blocks',
  studio: 'Architecture · Project Timeline',
  receipt: 'Avant-Garde Retail · Swiss Mono',
  editorial: 'Boutique Hotels · Luxury Stay',
  soft: 'Artisan Bakery · Local Delivery',
  matcha: 'Specialty Tea & Coffee · Ordering',
  paper: 'Trip Dossier · Tactile Tickets',
  aurora: 'AI Sleep Aid · Sound Coach',
  optics: 'Art Museum · Exhibition Pass',
  porcelain: 'Botanical Fragrance · Soft Luxury',
  doodle: 'Habit Streak · Playful Mascot',
  fintech: 'Carbon Assets · Live Telemetry',
  pastelblock: 'Personal Ledger · Soft Wallet',
  neumorph: 'Smart Home · Tactile Controls',
  volt: 'Strength Coaching · HIIT Tracker',
  pureai: 'AI Coding Agent · Workspace',
  gamify: 'Pour-Over Ranks · Blind Tasting',
  citrus: 'Wood-Fired Bistro · Table Order',
  crystal: 'Mobility VIP · SuperApp Hub',
  sunny: 'Social Group-Buy · Deal Market',
  limeclub: 'Outdoor Camping · Trail Crew',
  'watch-pulse': 'Apple Watch · OLED Bio-Telemetry & Breathwork 4-Screen',
  'watch-summit': 'Apple Watch · Daylight Ceramic Alpine Dial 4-Screen',
  'watch-transit': 'Apple Watch · Metro, Flight & EV Charge HUD 4-Screen',
  'watch-focus': 'Apple Watch · Swiss Pomodoro & Warm Paper 4-Screen',
  'saas-relaydesk': 'Editorial Newsletter SaaS · Warm Linen & Pine Teal 4-Screen',
  'saas-studioform': 'Creative Ops SaaS · Warm Porcelain & Sunlit Amber 4-Screen',
  'saas-backline': 'Kitchen Inventory SaaS · Warm Stone & Cobalt Ops 4-Screen',
  'setlist': 'Minimalist Strength Training · Dieter Rams & Liquid Glass 6-Screen',
  'yiqiban': 'Family Co-Op · Warm Pearl & Apricot Glow 6-Screen',
  'morrow': 'Gentle Planner · Lavender Rose Mist & Quiet Focus 6-Screen',
};

function humanizeScreenSlug(slugStr) {
  const clean = String(slugStr || '').replace(/^\d+[-_]?/, '');
  if (!clean) return String(slugStr || 'Screen');
  return clean
    .split(/[-_]+/)
    .filter(Boolean)
    .map((w) => (w.toLowerCase() === 'ai' ? 'AI' : w.toLowerCase() === 'id' ? 'ID' : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ');
}

function trCat(raw, map, en) {
  if (!en) return raw;
  const m = raw.match(/^(.+?)(\s+\d+)$/);
  if (m && map[m[1]]) return `${map[m[1]]}${m[2]}`;
  return map[raw] || raw;
}

function applyWorkbenchLang(nextLang) {
  abLang = nextLang === 'en' ? 'en' : 'zh';
  localStorage.setItem('ab-lang', abLang);
  document.documentElement.lang = abLang === 'en' ? 'en' : 'zh-CN';
  const en = abLang === 'en';
  const lb = $('#langBtn');
  if (lb) lb.textContent = en ? '中文' : 'EN';

  const modeLabels = en
    ? { gallery: 'Mobile Apps', watch: 'Watch / Micro', fold: 'iPhone Duo', dashboard: 'Dashboards', web: 'Websites', game: 'Game UI', datascreen: 'Data Screens', motion: 'Micro Motions', appmotion: 'App Motions', project: 'Projects', system: 'System', agent: 'Agent' }
    : { gallery: '移动端 App', watch: '手表超小屏', fold: '折叠屏 Duo', dashboard: 'SaaS 后台', web: '网站设计', game: '游戏 UI', datascreen: '数据大屏', motion: '微动效', appmotion: 'App 动效', project: '我的项目', system: '规范', agent: 'AI 接入' };
  document.querySelectorAll('#mode button').forEach((b) => {
    const lbl = b.querySelector('.nav-lbl');
    if (modeLabels[b.dataset.m]) {
      if (lbl) lbl.textContent = modeLabels[b.dataset.m];
      else b.textContent = modeLabels[b.dataset.m];
    }
  });
  if ($('#sbNavSec1')) $('#sbNavSec1').textContent = en ? 'Design Systems' : '设计系统';
  if ($('#sbTreeMobile')) $('#sbTreeMobile').textContent = en ? 'Mobile & Wearables' : '移动与穿戴';
  if ($('#sbTreeDesktop')) $('#sbTreeDesktop').textContent = en ? 'Desktop & Screens' : '桌面与大屏';
  if ($('#sbNavSecWork')) $('#sbNavSecWork').textContent = en ? 'Workflow' : '工作流';
  if ($('#sbNavSec2')) $('#sbNavSec2').textContent = en ? 'Store & Notes' : '成品与笔记';
  const sitesBtnLbl = $('#sitesNavBtn .nav-lbl');
  if (sitesBtnLbl) sitesBtnLbl.textContent = en ? 'Brand Sites' : '整站源码';
  if ($('#sitesNavTag')) $('#sitesNavTag').textContent = en ? 'Separate' : '独立授权';
  if ($('#notesNavLbl')) $('#notesNavLbl').textContent = en ? 'Design Notes' : '设计笔记';
  if ($('#proScopeNote')) {
    $('#proScopeNote').textContent = en
      ? 'Note: Pro lifetime covers all UI design systems, motions, and future updates. Excludes standalone Brand Site codebases.'
      : '注：Pro 买断包含全部 UI 风格、微动效与后续更新，不包含按套单独授权的「整站源码」。';
  }
  requestAnimationFrame(() => moveGlider($('#mode')));

  const commentBtn = $('#commentBtn');
  if (commentBtn) {
    const svg = commentBtn.querySelector('svg')?.outerHTML || '';
    commentBtn.innerHTML = `${svg}${en ? 'Annotate' : '批注'}`;
    commentBtn.title = en ? 'Annotate (C)' : '批注模式（C）';
  }
  const qrBtn = $('#qrBtn');
  if (qrBtn) {
    const svg = qrBtn.querySelector('svg')?.outerHTML || '';
    qrBtn.innerHTML = `${svg}${en ? 'Mobile' : '真机'}`;
  }
  const fbBtn = $('#fbBtn');
  if (fbBtn) {
    const cnt = $('#fbCount')?.outerHTML || '<span class="count" id="fbCount">0</span>';
    fbBtn.innerHTML = `${en ? 'Notes' : '反馈'}${cnt}`;
  }
  if ($('#hint')) $('#hint').textContent = en ? 'Click any element to annotate · Esc to exit' : '点击任意元素添加批注 · Esc 退出';
  if ($('#drawer .drawer-head b')) $('#drawer .drawer-head b').textContent = en ? 'Notes' : '批注';
  if ($('#drawer .drawer-tip')) $('#drawer .drawer-tip').innerHTML = en ? '<q>Call get_feedback to resolve notes</q>' : '<q>调用 get_feedback 处理批注</q>';
  if ($('#qrPop b')) $('#qrPop b').textContent = en ? 'Preview on Phone' : '手机扫码预览';
  if ($('#qrPop span')) $('#qrPop span').textContent = en ? 'Same Wi-Fi network' : '同一局域网';
  if ($('#cText')) $('#cText').placeholder = en ? 'Add a note…' : '输入修改意见…';
  if ($('#composer .kbd')) $('#composer .kbd').textContent = en ? 'Enter to save · Shift+Enter newline' : 'Enter 保存 · Shift+Enter 换行';
  if ($('#zoomMenu')) {
    const zl = { fit: en ? 'Fit all' : '适应全部', focus: en ? 'Fit current screen' : '适应当前屏' };
    $('#zoomMenu').querySelectorAll('[data-i18n-zm]').forEach((s) => { s.textContent = zl[s.dataset.i18nZm] || s.textContent; });
  }
  if ($('#cCancel')) $('#cCancel').textContent = en ? 'Cancel' : '取消';
  if ($('#cSend')) $('#cSend').textContent = en ? 'Save' : '保存';

  if ($('#system .sys-head .sec-h2')) $('#system .sys-head .sec-h2').textContent = en ? 'System & Components' : '规范与组件';
  if ($('#saveRulesBtn')) $('#saveRulesBtn').textContent = en ? 'Save' : '保存';
  const sysBoxes = document.querySelectorAll('#system .sys-box-head b');
  if (sysBoxes[0]) sysBoxes[0].textContent = en ? 'Design Rules' : '设计规范';
  if (sysBoxes[1]) sysBoxes[1].textContent = en ? 'Brand Tokens' : '品牌变量';
  if ($('#rulesInput')) {
    $('#rulesInput').placeholder = en
      ? '- Primary color deep forest green; no neon\n- Tabular numerals for prices'
      : '- 主色深森林绿，禁用高饱和荧光色\n- 价格一律使用等宽数字';
  }
  if ($('#system .sys-comp-head h2')) {
    const badge = $('#compCount')?.outerHTML || '<span class="sys-badge" id="compCount">0</span>';
    $('#system .sys-comp-head h2').innerHTML = `${en ? 'Components' : '组件库'} ${badge}`;
  }

  if ($('#empty .t-eyebrow')) $('#empty .t-eyebrow').textContent = 'READY';
  if ($('#empty .sec-h2')) $('#empty .sec-h2').textContent = en ? 'Start Your First Screen' : '开始你的第一屏';
  const emptySteps = document.querySelectorAll('#empty .steps li');
  if (emptySteps[0]) { const b = emptySteps[0].querySelector('b'); if (b) b.textContent = en ? 'Connect Agent' : '连接 Agent'; }
  if (emptySteps[1]) {
    const b = emptySteps[1].querySelector('b'), sp = emptySteps[1].querySelector('span');
    if (b) b.textContent = en ? 'Choose Style' : '选择风格';
    if (sp) sp.textContent = en ? 'Select a visual system from Styles.' : '从风格库选定一套视觉系统。';
  }
  if (emptySteps[2]) {
    const b = emptySteps[2].querySelector('b'), sp = emptySteps[2].querySelector('span');
    if (b) b.textContent = en ? 'Send Prompt' : '发送指令';
    if (sp) sp.textContent = en ? '"Call get_design_context and design a 4-screen app."' : '“调用 get_design_context，生成 4 屏应用界面。”';
  }
  if ($('#copyCfg')) $('#copyCfg').textContent = en ? 'Copy' : '复制';

  if ($('#newProjTitle')) $('#newProjTitle').textContent = en ? 'New Project' : '新建项目';
  const npLabels = document.querySelectorAll('#newProjForm .np-field span');
  if (npLabels[0]) npLabels[0].textContent = en ? 'Name' : '名称';
  if (npLabels[1]) npLabels[1].textContent = en ? 'Style' : '初始风格';
  if (npLabels[2]) npLabels[2].textContent = en ? 'Folder (optional)' : '目录路径（选填）';
  if ($('#npNameInput')) $('#npNameInput').placeholder = en ? 'e.g. Matcha Cafe' : '例如：雾白茶室';
  if ($('#npDirInput')) $('#npDirInput').placeholder = en ? 'Default ~/.appbench/projects/' : '默认 ~/.appbench/projects/';
  if ($('#npCancelBtn')) $('#npCancelBtn').textContent = en ? 'Cancel' : '取消';
  if ($('#npSubmitBtn')) $('#npSubmitBtn').textContent = en ? 'Create →' : '创建 →';
  if ($('#projNewQuickBtn')) $('#projNewQuickBtn').textContent = en ? '+ New' : '+ 新建';
  if ($('#projPopTitle')) $('#projPopTitle').textContent = en ? 'Projects' : '项目';
  if ($('#projPopNewBtn')) $('#projPopNewBtn').textContent = en ? '+ New' : '+ 新建';
  if ($('#projRenameBtn')) $('#projRenameBtn').textContent = en ? 'Rename' : '重命名';

  setMenuLbl('#authAgentSetupBtn', en ? 'Agent Setup' : 'Agent 接入');
  setMenuLbl('#authResetTestBtn', en ? 'Reset to Free' : '重置为普通用户');
  setMenuLbl('#authLogoutBtn', en ? 'Sign out' : '退出登录');

  const authDivSpan = $('#authModal .auth-divider span');
  if (authDivSpan) authDivSpan.textContent = en ? 'or email magic link' : '或邮箱免密链接';
  if ($('#proTitle')) $('#proTitle').textContent = en ? 'Unlock Pro' : '解锁全部商业资产';
  if ($('#proPerks')) {
    $('#proPerks').innerHTML = en
      ? [
          '<li>✓ All 42 multi-screen UI systems (18 Pro)</li>',
          '<li>✓ All 50 native & WebGL2 Liquid Optics motions</li>',
          '<li>✓ Expand to 20 cloud projects (Free: 1)</li>',
          '<li>✓ Offline CLI & MCP activation (2 devices)</li>',
        ].join('')
      : [
          '<li>✓ 全部 42 套多屏设计系统（含 18 套商业 Pro）</li>',
          '<li>✓ 全部 50 个原生与 WebGL2 液态玻璃微动效</li>',
          '<li>✓ 扩容至 20 个官网云端项目空间（免费版 1 个）</li>',
          '<li>✓ 支持 2 台个人设备 CLI / MCP 离线激活</li>',
        ].join('');
  }
  if ($('#proKeyInput')) $('#proKeyInput').placeholder = en ? 'Paste license key' : '粘贴专属授权码';
  if ($('#mcpModalTitle')) $('#mcpModalTitle').textContent = en ? 'Apply to Local Project' : '应用到本地项目';

  if ($('#agTitle')) $('#agTitle').textContent = en ? 'Connect AI Agent' : '接入 AI Agent';
  if ($('#agDirLbl')) $('#agDirLbl').textContent = en ? 'Folder' : '目录';
  if ($('#agQuick1Title')) $('#agQuick1Title').textContent = en ? 'Local Workbench' : '本地工作台';
  if ($('#agQuick2Title')) $('#agQuick2Title').textContent = en ? 'Activate 18 Pro Styles' : '激活 18 套商业 Pro 风格';
  if ($('#agMcpTitle')) $('#agMcpTitle').textContent = en ? '1 · Connect MCP' : '1 · 挂载 MCP';
  if ($('#agPromptTitle')) $('#agPromptTitle').textContent = en ? '2 · Prompts' : '2 · 生成指令';
  if ($('#agStylePickLbl')) $('#agStylePickLbl').textContent = en ? 'Style' : '风格';
  if ($('#agP1Badge')) $('#agP1Badge').textContent = en ? 'Recommended' : '推荐';
  if ($('#agP1Title')) $('#agP1Title').textContent = en ? '4-Screen App Flow' : '4 屏完整流程';
  if ($('#agP2Badge')) $('#agP2Badge').textContent = en ? 'Specific Style' : '指定风格';
  if ($('#agP2Title')) $('#agP2Title').textContent = en ? '1:1 Style Build' : '1:1 风格复刻';
  if ($('#agP3Badge')) $('#agP3Badge').textContent = en ? 'Refine' : '批注精修';
  if ($('#agP3Title')) $('#agP3Title').textContent = en ? 'Resolve Annotations' : '处理元素批注';
  const serveCopyBtn = $('#agentSec button[data-ag-copy="serve"]');
  if (serveCopyBtn) serveCopyBtn.textContent = en ? 'Copy' : '复制';
  document.querySelectorAll('#agentSec button[data-ag-prompt="flow"], #agentSec button[data-ag-prompt="feedback"]').forEach((b) => { b.textContent = en ? 'Copy' : '复制'; });
  if (state) renderAgentHub();
  if ($('#mcpOpenHubBtn')) $('#mcpOpenHubBtn').textContent = en ? 'More Agent setups →' : '更多 Agent 配置 →';

  const gH1 = $('#galleryTopTitle, #gallery .gallery-head h1');
  if (gH1) gH1.textContent = en ? 'UI Design Systems' : 'UI 设计系统';
  const mH1 = $('#motionTopTitle, #motionSec .gallery-head .sec-h2, #motionSec .gallery-head h1');
  if (mH1) mH1.textContent = en ? 'Micro-Motions' : '微交互动效';
  if (view === 'agent') setSectionTopBar({ title: en ? 'Connect AI Agent' : '接入 AI Agent', showDir: true });
  else if (view === 'project' && $('#projBar')?.hidden) setSectionTopBar({ title: en ? 'My Projects' : '我的项目' });

  if ($('#backBtn')) $('#backBtn').textContent = en ? '← Back' : '← 返回';
  if ($('#copyStyleBtn')) $('#copyStyleBtn').textContent = en ? 'Copy Code' : '复制源码';
  if ($('#applyBtn')) $('#applyBtn').textContent = en ? 'Apply Style' : '应用风格';

  if (!currentUser && $('#authBtn')) $('#authBtn').textContent = en ? 'Sign in' : '登录';
  const authH2 = $('#authModalTitle, #authModal h2');
  if (authH2) authH2.textContent = en ? 'Sign in to ScreenBench' : '登录 ScreenBench';
  if ($('#emailLoginBtn')) $('#emailLoginBtn').textContent = en ? 'Send link' : '发送链接';

  if ($('#mcpStep1Lbl')) $('#mcpStep1Lbl').textContent = en ? '1 · Install & Connect' : '1 · 安装接入';
  if ($('#mcpStep2Lbl')) $('#mcpStep2Lbl').textContent = en ? '2 · Send Prompt' : '2 · 发送指令';
  if ($('#mcpCopyCfgBtn')) $('#mcpCopyCfgBtn').textContent = en ? 'Copy' : '复制';
  if ($('#mcpCopyPromptBtn')) $('#mcpCopyPromptBtn').textContent = en ? 'Copy' : '复制';

  if ($('#topBuyBtn')) {
    const tTop = $('#topBuyBtn .sb-pro-top');
    const tSub = $('#topBuyBtn .sb-pro-sub');
    if (tTop) tTop.innerHTML = en ? '<b>Pro Lifetime</b><span>$14.9</span>' : '<b>Pro 买断</b><span>¥99</span>';
    if (tSub) tSub.textContent = en ? 'All UI & motions · Excludes Sites' : '含全部 UI 与动效 · 不含独立站';
  }
  if ($('#proLaunchTag')) $('#proLaunchTag').textContent = en ? '50% OFF' : '首发 5 折';
  if ($('#proPriceNow')) $('#proPriceNow').textContent = en ? '$14.9' : '¥99';
  if ($('#proPriceOrig')) $('#proPriceOrig').textContent = en ? '$29' : '¥199';
  if ($('#proPriceDesc')) $('#proPriceDesc').textContent = en ? 'One-time · Lifetime updates' : '一次买断 · 终身更新';
  syncGlobalPayButtonLabel('14.9', '99');
  if ($('#wxQrTitle')) $('#wxQrTitle').textContent = en ? 'WeChat Pay ¥99.00' : '微信扫码 ¥99.00';
  if ($('#wxQrDesc')) $('#wxQrDesc').textContent = en ? 'Unlocks automatically after payment' : '付款后自动开通';
  if ($('#proKeyDivider')) $('#proKeyDivider').textContent = en ? 'Redeem License' : '兑换授权码';
  if ($('#proUnlockBtn')) $('#proUnlockBtn').textContent = en ? 'Redeem' : '激活';
  renderAuthUi();
  if (state) {
    render();
    if (motions.length && view !== 'motion') {
      const mg = $('#mgrid');
      if (mg) delete mg.dataset.sig;
    }
  }
  requestAnimationFrame(() => moveGlider($('#cats')));
}

$('#langBtn')?.addEventListener('click', () => applyWorkbenchLang(abLang === 'en' ? 'zh' : 'en'));

/**
 * PayPal return-url handler.
 * PayPal appends ?token=<orderId>. We prefer that over the cached id because a
 * buyer may land here on a different device. Capture is idempotent server-side.
 */
async function handlePayPalReturn() {
  const qs = new URLSearchParams(location.search);
  if (qs.get('paid') !== '1') return;

  const en = typeof abLang !== 'undefined' && abLang === 'en';
  let orderId = qs.get('order') || qs.get('token') || '';
  let provider = qs.get('provider') || '';
  let pollToken = '';
  try {
    if (!orderId) orderId = sessionStorage.getItem('ab-pending-order') || '';
    if (!provider) provider = sessionStorage.getItem('ab-pending-provider') || '';
    pollToken = sessionStorage.getItem('ab-pending-pt') || '';
  } catch {}

  // Strip return query params so a refresh does not re-trigger the flow.
  history.replaceState({}, '', location.pathname);

  if (!orderId) {
    toast(en ? 'Payment returned but no order was found. Contact support with your receipt.' : '已从收银台返回，但未找到订单号。请携带支付凭证联系客服。');
    return;
  }

  toast(en ? 'Confirming your payment…' : '正在确认支付…');
  const maxAttempts = provider === 'waffo' ? 10 : 1;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    if (attempt > 0) await new Promise((r) => setTimeout(r, 1800));
    try {
      const r = await fetch('/api/checkout/capture', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(authAccessToken ? { authorization: `Bearer ${authAccessToken}` } : {}),
        },
        body: JSON.stringify({ orderId, pollToken }),
      });
      const data = await r.json().catch(() => ({}));

      if (r.ok && data.ok && data.pending) {
        if (attempt === maxAttempts - 1) {
          toast(en ? 'Payment received — unlocking shortly, please refresh in a moment.' : '支付已提交，权益将在几秒内自动到账，请稍后刷新。');
          return;
        }
        continue;
      }

      if (r.ok && data.ok) {
        if (data.product === 'brand-site' && data.siteId) {
          ownedSiteIds.add(data.siteId);
          if (data.upgraded) {
            proUnlocked = true;
            if (currentProfile) currentProfile.tier = 'pro';
            await fetchProEntitlement();
            renderAuthUi();
          }
          openSiteView(data.siteId);
          toast(
            data.upgraded
              ? (en ? 'Payment succeeded! Pro unlocked & starting source download…' : '支付成功！Pro 会员已开通，正在拉起独立站源码下载…')
              : (en ? 'Payment succeeded! Starting source archive download…' : '支付成功！正在为你拉起独立站源码下载…'),
          );
          downloadSiteArchive(data.siteId);
        } else if (data.tier === 'pro') {
          proUnlocked = true;
          if (currentProfile) currentProfile.tier = 'pro';
          await fetchProEntitlement();
          renderAuthUi();
          toast(en ? 'ScreenBench Pro unlocked ✓ Thank you!' : 'ScreenBench Pro 已解锁 ✓ 感谢支持！');
        } else if (data.licenseKey) {
          toast(en ? 'Payment received ✓ Pro unlocked!' : '支付成功 ✓ Pro 权益已绑定账号');
        } else {
          toast(en ? 'Payment received. Sign in to bind Pro to your account.' : '支付成功。请登录后绑定 Pro 权益到你的账号。');
          openProModal();
        }
        try {
          sessionStorage.removeItem('ab-pending-order');
          sessionStorage.removeItem('ab-pending-pt');
          sessionStorage.removeItem('ab-pending-provider');
        } catch {}
        return;
      }

      toast(data.error || (en ? 'Payment confirmation failed. Your webhook will still upgrade you.' : '支付确认失败，但 webhook 仍会自动为你开通。'));
      return;
    } catch {
      if (attempt === maxAttempts - 1) {
        toast(en ? 'Network error while confirming payment.' : '确认支付时网络异常，请稍后刷新。');
      }
    }
  }
}

function setMobNavOpen(open) {
  document.body.classList.toggle('mob-nav-open', !!open);
  const bd = $('#sbBackdrop');
  const btn = $('#mobMenuBtn');
  if (bd) bd.hidden = !open;
  if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
}
$('#mobMenuBtn')?.addEventListener('click', () => setMobNavOpen(!document.body.classList.contains('mob-nav-open')));
$('#sbCloseBtn')?.addEventListener('click', () => setMobNavOpen(false));
$('#sbBackdrop')?.addEventListener('click', () => setMobNavOpen(false));
$('#sbSidebar')?.addEventListener('click', (e) => {
  if (e.target.closest('button, a')) setMobNavOpen(false);
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && document.body.classList.contains('mob-nav-open')) setMobNavOpen(false);
});

function syncTopBarHeight() {
  const top = $('.top');
  if (!top) return;
  const h = Math.ceil(top.getBoundingClientRect().bottom || top.offsetHeight);
  if (h) document.documentElement.style.setProperty('--top-h', `${h}px`);
}
if (typeof ResizeObserver !== 'undefined' && $('.top')) {
  new ResizeObserver(syncTopBarHeight).observe($('.top'));
} else {
  window.addEventListener('resize', syncTopBarHeight);
}
syncTopBarHeight();

new EventSource('/events').onmessage = reload;
applyZoom();
applyWorkbenchLang(abLang);
load().then(() => {
  applyWorkbenchLang(abLang);
  fetchStyleVotes();
  const qs = new URLSearchParams(location.search);
  const targetStyle = qs.get('style') || (location.hash.startsWith('#style=') ? decodeURIComponent(location.hash.slice(7)) : '');
  const shareTok = qs.get('share') || (location.hash.startsWith('#share=') ? decodeURIComponent(location.hash.slice(7)) : '');
  const projSlug = location.hash.startsWith('#project=') ? decodeURIComponent(location.hash.slice(9)) : '';
  if (shareTok) {
    openSharedProject(shareTok);
  } else if (location.hash === '#project' || projSlug || qs.get('view') === 'project') {
    view = 'project';
    render();
    if (projSlug && IS_PUBLIC_DEMO && currentUser) fetchCloudProjects(projSlug);
  } else if (location.hash.startsWith('#appmotion=')) {
    const packId = decodeURIComponent(location.hash.slice(11));
    const found = APP_MOTIONS.find((p) => p.id === packId);
    if (found) { appMotionDetailPack = found; view = 'appmotionDetail'; } else { view = 'appmotion'; }
    render();
  } else if (['#watch', '#fold', '#dashboard', '#web', '#game', '#datascreen', '#motion', '#appmotion', '#system'].includes(location.hash)) {
    view = location.hash.slice(1);
    render();
  } else if (location.hash === '#agent' || qs.get('view') === 'agent') {
    view = 'agent';
    render();
  } else if (location.hash === '#custom-ui') {
    openCustomUiModal();
  } else if (location.hash === '#sites' || location.hash.startsWith('#site=')) {
    siteFocus = location.hash.startsWith('#site=') ? decodeURIComponent(location.hash.slice(6)) : '';
    view = siteFocus ? 'siteDetail' : 'sites';
    render();
  } else if (targetStyle && state?.styles?.some((s) => s.id === targetStyle)) {
    openDetail(targetStyle);
  } else if (!IS_PUBLIC_DEMO && state?.screens?.length > 0 && !location.hash) {
    view = 'project';
    render();
  }
  if (qs.get('site')) openSiteOffer(qs.get('site'));
  else if (qs.get('buy') === '1' || location.hash === '#buy') openProModal();
  resumePostLoginActions();
});
window.addEventListener('hashchange', () => {
  if (location.hash === '#buy') openProModal();
  else if (location.hash.startsWith('#share=')) {
    openSharedProject(decodeURIComponent(location.hash.slice(7)));
  } else if (location.hash === '#project' || location.hash.startsWith('#project=')) {
    const slug = location.hash.startsWith('#project=') ? decodeURIComponent(location.hash.slice(9)) : '';
    view = 'project';
    render();
    if (slug && IS_PUBLIC_DEMO && currentUser) fetchCloudProjects(slug);
  } else if (location.hash.startsWith('#appmotion=')) {
    const packId = decodeURIComponent(location.hash.slice(11));
    const found = APP_MOTIONS.find((p) => p.id === packId);
    if (found) { appMotionDetailPack = found; view = 'appmotionDetail'; } else { view = 'appmotion'; }
    render();
  } else if (['#watch', '#fold', '#dashboard', '#web', '#game', '#datascreen', '#motion', '#appmotion', '#system'].includes(location.hash)) {
    view = location.hash.slice(1);
    render();
    $('#stage')?.scrollTo({ top: 0, left: 0 });
  } else if (!location.hash) {
    view = 'gallery';
    render();
  } else if (location.hash === '#agent') {
    view = 'agent';
    render();
  } else if (location.hash === '#custom-ui') {
    openCustomUiModal();
  } else if (location.hash === '#sites' || location.hash.startsWith('#site=')) {
    siteFocus = location.hash.startsWith('#site=') ? decodeURIComponent(location.hash.slice(6)) : '';
    view = siteFocus ? 'siteDetail' : 'sites';
    render();
    $('#stage')?.scrollTo({ top: 0, left: 0 });
  } else if (location.hash.startsWith('#style=')) {
    const stId = decodeURIComponent(location.hash.slice(7));
    if (stId && state?.styles?.some((s) => s.id === stId)) openDetail(stId);
  }
});
// Local Workbench CLI Update Notifier + 1-Click Self-Upgrade
async function checkCliUpdateInWorkbench() {
  if (window.__APPBENCH_STATIC__) return;
  const btn = $('#cliUpdateBtn');
  if (!btn) return;
  try {
    const r = await fetch('/api/version');
    if (!r.ok) return;
    const info = await r.json().catch(() => null);
    if (!info?.hasUpdate) return;
    const en = typeof abLang !== 'undefined' && abLang === 'en';
    btn.textContent = en ? `⬆ Update v${info.latest}` : `⬆ 升级 v${info.latest}`;
    btn.title = en
      ? `Current v${info.current} → Click to auto-upgrade to v${info.latest} (or run: screenbench update)`
      : `当前 v${info.current} → 点击一键升级至 v${info.latest}（或终端运行 screenbench update）`;
    btn.hidden = false;
    btn.onclick = async () => {
      const isEn = typeof abLang !== 'undefined' && abLang === 'en';
      btn.disabled = true;
      btn.textContent = isEn ? 'Upgrading…' : '正在升级…';
      try {
        const res = await fetch('/api/self-update', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: '{}',
        });
        const d = await res.json().catch(() => ({}));
        if (res.ok && d.ok) {
          btn.textContent = isEn ? `✓ v${info.latest} Ready` : `✓ 已升至 v${info.latest}`;
          toast(
            isEn
              ? `Upgraded to v${info.latest}! Restart local workbench / MCP to apply.`
              : `已升级至 v${info.latest}！重启工作台或 MCP 即可生效（命令已复制）`,
          );
          try { await navigator.clipboard.writeText('screenbench update'); } catch {}
        } else {
          btn.disabled = false;
          btn.textContent = isEn ? `⬆ Copy Update Cmd` : `⬆ 复制升级命令`;
          try { await navigator.clipboard.writeText('screenbench update'); } catch {}
          toast(
            isEn
              ? 'Copied "screenbench update" — paste in your terminal to upgrade.'
              : '已复制「screenbench update」，粘贴到终端回车即可完成升级',
          );
        }
      } catch {
        btn.disabled = false;
        btn.textContent = isEn ? `⬆ Update v${info.latest}` : `⬆ 升级 v${info.latest}`;
        try { await navigator.clipboard.writeText('screenbench update'); } catch {}
        toast(isEn ? 'Copied "screenbench update" command' : '已复制「screenbench update」升级命令');
      }
    };
  } catch {}
}
checkCliUpdateInWorkbench();

initAuth().then(handlePayPalReturn);

/* ---------- 1v1 Custom UI Demand Modal (#customUiModal) ---------- */
let lastCustomUiBrief = '';
function buildCustomUiBrief() {
  const plat = $('#cuiPlatChips .cui-chip.is-on')?.dataset.val || '移动端 App';
  const size = $('#cuiSizeChips .cui-chip.is-on')?.dataset.val || '3-4 屏核心页';
  const ref = ($('#cuiRef')?.value || '').trim();
  const desc = ($('#cuiDesc')?.value || '').trim();
  const lines = [
    '【ScreenBench 1v1 定制 UI 需求】',
    `· 产品形态：${plat}`,
    `· 预计规模：${size}`,
    ref ? `· 参考风格：${ref}` : '',
    `· 详细需求：${desc || '（待微信沟通补充）'}`,
    currentUser?.email ? `· 账号邮箱：${currentUser.email}` : '',
  ].filter(Boolean);
  return lines.join('\n');
}

function openCustomUiModal() {
  const m = $('#customUiModal');
  if (!m) return;
  if ($('#cuiFormPane')) $('#cuiFormPane').hidden = false;
  if ($('#cuiQrPane')) $('#cuiQrPane').hidden = true;
  m.hidden = false;
}

function showCustomUiQr(withBrief = true) {
  lastCustomUiBrief = buildCustomUiBrief();
  const prev = $('#cuiBriefPreview');
  const badge = $('#cuiQrBadge');
  const copyBtn = $('#cuiCopyAgainBtn');
  if (withBrief) {
    if (prev) { prev.textContent = lastCustomUiBrief; prev.hidden = false; }
    if (badge) badge.textContent = '✓ 需求单已复制到剪贴板';
    if (copyBtn) copyBtn.hidden = false;
    navigator.clipboard?.writeText(lastCustomUiBrief).then(() => toast('✓ 需求单已复制，扫码加微信直接粘贴发送')).catch(() => {});
  } else {
    if (prev) prev.hidden = true;
    if (badge) badge.textContent = '微信扫码 · 1v1 定制沟通';
    if (copyBtn) copyBtn.hidden = true;
  }
  if ($('#cuiFormPane')) $('#cuiFormPane').hidden = true;
  if ($('#cuiQrPane')) $('#cuiQrPane').hidden = false;
}

$('#customUiNavBtn')?.addEventListener('click', openCustomUiModal);
$('#cuiClose')?.addEventListener('click', () => { if ($('#customUiModal')) $('#customUiModal').hidden = true; });
$('#customUiModal')?.addEventListener('click', (e) => { if (e.target.id === 'customUiModal') $('#customUiModal').hidden = true; });
['#cuiPlatChips', '#cuiSizeChips'].forEach((sel) => {
  $(sel)?.addEventListener('click', (e) => {
    const b = e.target.closest('.cui-chip');
    if (!b) return;
    document.querySelectorAll(`${sel} .cui-chip`).forEach((x) => x.classList.toggle('is-on', x === b));
  });
});
$('#cuiSubmitBtn')?.addEventListener('click', () => showCustomUiQr(true));
$('#cuiDirectQrBtn')?.addEventListener('click', () => showCustomUiQr(false));
$('#cuiBackFormBtn')?.addEventListener('click', () => {
  if ($('#cuiQrPane')) $('#cuiQrPane').hidden = true;
  if ($('#cuiFormPane')) $('#cuiFormPane').hidden = false;
});
$('#cuiCopyAgainBtn')?.addEventListener('click', () => {
  if (!lastCustomUiBrief) lastCustomUiBrief = buildCustomUiBrief();
  navigator.clipboard?.writeText(lastCustomUiBrief).then(() => toast('✓ 需求单已再次复制'));
});
