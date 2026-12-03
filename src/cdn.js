// Public Cloudflare R2 Global CDN base for ScreenBench style assets.
// Transparent cutout PNGs are served directly from Vercel Edge CDN (`https://screenbench.dev/style-assets/...?v=4`)
// so both live Studio previews and copied AI prompts get crisp alpha-channel cutouts immediately.
export const ASSET_CDN_BASE = (
  process.env.APPBENCH_ASSET_CDN !== undefined
    ? process.env.APPBENCH_ASSET_CDN
    : 'https://cdn.screenbench.dev/style-assets'
).replace(/\/+$/, '');

// All cutout PNGs are now hosted on Cloudflare R2 (`https://cdn.screenbench.dev/style-assets/...`).
export const CUTOUT_OVERRIDES = new Set();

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
