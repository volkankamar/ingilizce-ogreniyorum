// Güvenli HTML şablonu: araya giren her değer otomatik kaçışlanır (XSS koruması).
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
const MAP = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => MAP[c]);
export const raw = (s) => new Raw(s);
const put = (v) =>
  v === null || v === undefined ? "" : // true/false, aria-* nitelikleri için metin olarak yazılır
  v instanceof Raw ? v.s : Array.isArray(v) ? v.map(put).join("") : esc(v);
export const html = (s, ...v) => new Raw(s.reduce((a, p, i) => a + put(v[i - 1]) + p));

/** Yalnızca http/https bağlantılarına izin verir; geçersizse "" döner. */
export function safeUrl(u) {
  const s = String(u ?? "").trim();
  if (!s) return "";
  try {
    const x = new URL(/^[a-z][a-z0-9+.-]*:/i.test(s) ? s : "https://" + s);
    return x.protocol === "https:" || x.protocol === "http:" ? x.href : "";
  } catch { return ""; }
}
