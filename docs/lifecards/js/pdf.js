// Kartı A4 PDF olarak üretir. Harici kütüphane kullanmaz: sayfa tuvale çizilir (Türkçe
// karakterler sorunsuz görünür) ve JPEG olarak PDF içine konur. Çevrimdışı çalışır.
import { activePlan, planLetter, progress, spent } from "./model.js";
import { getPhoto } from "./store.js";
import { t, money, dateText } from "./i18n.js";

const W = 1240, H = 1754, M = 96;
export async function cardPdf(c, cat) {
  await document.fonts?.ready;
  const hue = c.hue ?? cat.hue, dark = `hsl(${hue} 35% 24%)`, soft = `hsl(${hue} 60% 91%)`, mid = `hsl(${hue} 40% 48%)`;
  const pages = []; let g, y;
  const font = (px, w = 400, f = "Figtree") => (g.font = `${w} ${px}px ${f}, system-ui, sans-serif`);
  const page = () => { const cv = document.createElement("canvas"); cv.width = W; cv.height = H; g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.textBaseline = "alphabetic"; pages.push(cv); y = M; };
  const need = (h) => { if (y + h > H - M) page(); };
  const lines = (s, w) => String(s).split("\n").flatMap((par) => {
    const out = []; let cur = "";
    for (let word of par.split(/\s+/)) {
      while (g.measureText(word).width > w) { let n = word.length; while (n > 1 && g.measureText(word.slice(0, n)).width > w) n--; if (cur) { out.push(cur); cur = ""; } out.push(word.slice(0, n)); word = word.slice(n); }
      const next = cur ? cur + " " + word : word;
      if (g.measureText(next).width > w) { out.push(cur); cur = word; } else cur = next;
    }
    return [...out, cur];
  });
  const text = (s, px = 27, { x = M, w = W - 2 * M, weight = 400, color = "#2b2836", f, gap = 1.45 } = {}) => {
    font(px, weight, f);
    for (const l of lines(s, w)) { need(px * gap); font(px, weight, f); g.fillStyle = color; g.fillText(l, x, y + px); y += px * gap; }
  };
  const h2 = (s) => { need(110); y += 26; text(s, 34, { weight: 600, f: "Gabarito", color: dark }); y += 6; };
  const tick = (task) => {
    font(27); need(46); const top = y + 6;
    g.lineWidth = 3; g.strokeStyle = mid; g.fillStyle = mid; g.beginPath(); g.roundRect(M, top, 28, 28, 8); task.done ? g.fill() : g.stroke();
    if (task.done) { g.strokeStyle = "#fff"; g.lineWidth = 4; g.beginPath(); g.moveTo(M + 7, top + 15); g.lineTo(M + 12, top + 20); g.lineTo(M + 21, top + 9); g.stroke(); }
    text(task.text, 27, { x: M + 46, w: W - 2 * M - 46, color: task.done ? "#77727f" : "#2b2836" }); y += 6;
  };
  page();
  g.fillStyle = soft; g.fillRect(0, 0, W, 330); y = 78;
  text(cat.name, 26, { weight: 600, color: mid }); text(c.title || t("untitled"), 58, { weight: 700, f: "Gabarito", color: dark, gap: 1.12 });
  const meta = [c.date && dateText(c.date, c.time) + (c.endDate ? " – " + dateText(c.endDate) : ""), c.place].filter(Boolean).join("  ·  ");
  y += 6; if (meta) text(meta, 27, { color: dark });
  y = Math.max(y + 20, 350);
  if (c.cover) {
    const src = await getPhoto(c.cover);
    if (src) { const im = new Image(); im.src = src; await im.decode().catch(() => {}); if (im.naturalWidth) { const w = W - 2 * M, h = 480; need(h); const k = Math.max(w / im.naturalWidth, h / im.naturalHeight), sw = w / k, sh = h / k; g.save(); g.beginPath(); g.roundRect(M, y, w, h, 28); g.clip(); g.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, M, y, w, h); g.restore(); y += h + 10; } }
  }
  if (c.plans.length) {
    h2(t("plans"));
    c.plans.forEach((p, i) => { const act = p === activePlan(c); text(`${planLetter(i)}  ${p.title}${act ? "  (" + t("plan.active") + ")" : ""}`, 28, { weight: act ? 700 : 400 }); if (p.note) text(p.note, 24, { color: "#5d5868" }); p.tasks.forEach(tick); });
  }
  const pr = progress(c);
  c.phases.forEach((p, i) => { if (!p.tasks.length) return; h2(`${t("phase." + i)}  ${pr.per[i].done}/${pr.per[i].total}`); p.tasks.forEach(tick); });
  if (c.note) { h2(t("note")); text(c.note); }
  if (c.links.length) { h2(t("links")); c.links.forEach((l) => text((l.title ? l.title + ": " : "") + l.url, 24)); }
  if (c.expenses.length) { h2(t("expenses")); c.expenses.forEach((e) => text(`${e.text}: ${money(e.amount)}`)); text(`${t("total")}: ${money(spent(c))}`, 28, { weight: 700 }); }
  if (c.rating || c.best || c.next || c.review) { h2(t("phase.2")); if (c.rating) text(`${c.rating} / 5`, 32, { weight: 700, color: mid }); for (const k of ["best", "review", "next"]) if (c[k]) { text(t("exp." + k), 25, { weight: 600 }); text(c[k]); } }
  for (const id of c.photos.slice(0, 12)) {
    const src = await getPhoto(id); if (!src) continue;
    const im = new Image(); im.src = src; await im.decode().catch(() => {}); if (!im.naturalWidth) continue;
    const k = Math.min((W - 2 * M) / im.naturalWidth, 640 / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k;
    need(h + 24); y += 20; g.drawImage(im, M, y, w, h); y += h;
  }
  pages.forEach((cv, i) => { g = cv.getContext("2d"); font(20); g.fillStyle = "#8a8594"; g.fillText(`LifeCards  ·  ${i + 1}/${pages.length}`, M, H - 44); });
  return build(pages.map((cv) => Uint8Array.from(atob(cv.toDataURL("image/jpeg", 0.88).split(",")[1]), (x) => x.charCodeAt(0))));
}
/** Sayfa başına bir JPEG içeren geçerli bir PDF dosyası kurar. */
export function build(jpegs) {
  const en = new TextEncoder(), parts = [], off = []; let len = 0;
  const add = (x) => { const b = typeof x === "string" ? en.encode(x) : x; parts.push(b); len += b.length; };
  const obj = (n, ...b) => { off[n] = len; add(`${n} 0 obj\n`); b.forEach(add); add("\nendobj\n"); };
  add("%PDF-1.4\n"); add(new Uint8Array([37, 226, 227, 207, 211, 10]));
  obj(1, "<</Type/Catalog/Pages 2 0 R>>");
  obj(2, `<</Type/Pages/Count ${jpegs.length}/Kids[${jpegs.map((_, i) => `${3 + i * 3} 0 R`).join(" ")}]>>`);
  jpegs.forEach((j, i) => {
    const n = 3 + i * 3, s = "q 595 0 0 842 0 0 cm /I Do Q";
    obj(n, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</XObject<</I ${n + 1} 0 R>>>>/Contents ${n + 2} 0 R>>`);
    obj(n + 1, `<</Type/XObject/Subtype/Image/Width ${W}/Height ${H}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${j.length}>>\nstream\n`, j, "\nendstream");
    obj(n + 2, `<</Length ${s.length}>>\nstream\n${s}\nendstream`);
  });
  const x = len, n = off.length;
  add(`xref\n0 ${n}\n0000000000 65535 f \n` + off.slice(1).map((o) => String(o).padStart(10, "0") + " 00000 n \n").join("") + `trailer\n<</Size ${n}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
  return new Blob(parts, { type: "application/pdf" });
}
