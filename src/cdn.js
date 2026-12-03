// Public Cloudflare R2 Global CDN base for ScreenBench style assets.
// Transparent cutout PNGs are served directly from Vercel Edge CDN (`https://screenbench.dev/style-assets/...?v=4`)
// so both live Studio previews and copied AI prompts get crisp alpha-channel cutouts immediately.
export const ASSET_CDN_BASE = (
  process.env.APPBENCH_ASSET_CDN !== undefined
    ? process.env.APPBENCH_ASSET_CDN
    : 'https://cdn.screenbench.dev/style-assets'
).replace(/\/+$/, '');

export const CUTOUT_OVERRIDES = new Set([
  'bento/balance-3d.png',
  'bento/hourglass-3d.png',
  'calm/orb-3d.png',
  'crystal/suitcase-3d.png',
  'crystal/vip-shield-3d.png',
  'doodle/mascot-celebrate.png',
  'doodle/mascot-duo.png',
  'gamify/kettle-3d.png',
  'gamify/trophy-3d.png',
  'limeclub/camper-3d.png',
  'sunny/shiba-3d.png',
]);

export function rewriteAssetUrls(text, base = ASSET_CDN_BASE) {
  if (!text || !base) return text;
  // Single-pass negative-lookbehind match so CUTOUT_OVERRIDES never collides with `/style-assets/`
  // and calling rewriteAssetUrls() multiple times is 100% idempotent.
  return String(text).replace(/(?<![a-z0-9/.:-])\/style-assets\/([a-z0-9_-]+\/[^"')\s?#]+)/gi, (_m, rel) => {
    if (CUTOUT_OVERRIDES.has(rel)) {
      return `https://screenbench.dev/style-assets/${rel}?v=4`;
    }
    return `${base}/${rel}`;
  });
}
