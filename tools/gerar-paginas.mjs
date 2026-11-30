// Gera as páginas estáticas por rádio (/<id>/index.html), sitemap.xml, robots.txt
// e as imagens de compartilhamento (og/<id>.png e og/index.png).
// Uso: node tools/gerar-paginas.mjs            (páginas + imagens)
//      node tools/gerar-paginas.mjs --sem-imagens
// Rode de novo sempre que mudar o index.html ou a lista de músicas.
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process"; import os from "node:os";
const SITE = "https://npbandeira.github.io/gta6-radios/";
const html = fs.readFileSync("index.html", "utf8");
const grab = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); if (i < 0 || j < 0) throw new Error("trecho não encontrado: " + a); return html.slice(i, j); };
const { S, SONGS } = new Function(grab("const S = [", "// Músicas em várias rádios") + "\nreturn {S, SONGS};")();
const covers = JSON.parse(fs.readFileSync("covers.json", "utf8"));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const pretty = s => s.replace(/'/g, "’");
const today = new Date().toISOString().slice(0, 10);

function meta({ title, desc, url, img, alt, ld }) {
  return `<!--META-->
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Dial de Leonida">
<meta property="og:locale" content="pt_BR">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${img}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:alt" content="${esc(alt)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image:alt" content="${esc(alt)}">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>
<!--/META-->`;
}
const swapMeta = (h, m) => h.replace(/<!--META-->[\s\S]*?<!--\/META-->/, m);

// --- páginas por rádio
const pages = [];
for (const st of S) {
  const n = st.list.length;
  const top = [...new Set(st.list.map(s => s.artist.split(/\s*(?:,|&| x | feat\.?)\s*/i)[0]))].slice(0, 4);
  const title = `${st.name} – músicas da rádio de GTA 6 · Dial de Leonida`;
  const desc = st.talk
    ? `${st.name}, rádio de conversa de GTA 6: ${st.desc}. Veja também as músicas das outras rádios.`
    : `Todas as ${n} músicas da ${st.name} (${st.desc.toLowerCase()}) em GTA 6, com ${top.join(", ")} e mais. Ouça prévias e abra no Spotify, Apple Music, Deezer ou YouTube.`;
  const url = SITE + st.id + "/";
  const ld = st.talk
    ? { "@context": "https://schema.org", "@type": "RadioChannel", name: st.name, description: st.desc, url, inLanguage: "pt-BR" }
    : { "@context": "https://schema.org", "@type": "MusicPlaylist", name: `${st.name} (GTA 6)`, description: desc, url, inLanguage: "pt-BR", numTracks: n,
        isPartOf: { "@type": "WebSite", name: "Dial de Leonida", url: SITE },
        track: st.list.map((s, i) => ({ "@type": "MusicRecording", position: i + 1, name: pretty(s.title), byArtist: { "@type": "MusicGroup", name: pretty(s.artist) } })) };
  const alt = `${st.name}: ${st.talk ? "rádio de conversa" : n + " músicas"} de GTA 6, com capas de álbuns`;
  let h = swapMeta(html, meta({ title, desc, url, img: SITE + "og/" + st.id + ".jpg", alt, ld }));
  h = h.replace(/href="(favicon\.svg|apple-touch-icon\.png|manifest\.webmanifest)"/g, 'href="../$1"');
  h = h.replace(/href="fonts\//g, 'href="../fonts/').replace(/url\(fonts\//g, "url(../fonts/");
  h = h.replace('<h1 id="h1">Dial de Leonida <span class="fq">todas as músicas de GTA 6</span></h1>', `<h1 id="h1">${esc(st.name)} <span class="fq">músicas da rádio de GTA 6</span></h1>`);
  const list = st.talk ? `<p class="talk">Rádio de conversa, sem lista de músicas. ${esc(st.desc)}.</p>`
    : `<ol>${st.list.map(s => `<li>${esc(pretty(s.artist))} – ${esc(pretty(s.title))}${s.isNew ? " ★" : ""}</li>`).join("")}</ol>`;
  h = h.replace('<main class="wrap" id="main" aria-live="polite"></main>', `<main class="wrap" id="main" aria-live="polite"><section class="grp"><h2>${esc(st.name)}<small>${esc(st.desc)}${st.talk ? "" : ` · ${n} faixas`}</small></h2>${list}</section></main>`);
  h = h.replace("<script>\nconst S = [", `<script>window.ROOT="../";window.PRESET=${JSON.stringify(st.id)};</script>\n<script>\nconst S = [`);
  if (!h.includes("window.PRESET")) throw new Error("não injetou PRESET");
  fs.mkdirSync(st.id, { recursive: true });
  fs.writeFileSync(path.join(st.id, "index.html"), h);
  pages.push(st);
}
fs.writeFileSync("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${SITE}</loc><lastmod>${today}</lastmod><priority>1.0</priority></url>
${pages.map(st => `  <url><loc>${SITE}${st.id}/</loc><lastmod>${today}</lastmod><priority>0.8</priority></url>`).join("\n")}
</urlset>
`);
fs.writeFileSync("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n`);
console.log(`${pages.length} páginas, sitemap.xml e robots.txt`);

// --- imagens de compartilhamento (1200x630) via Chromium headless
if (process.argv.includes("--sem-imagens")) process.exit(0);
const browser = ["chromium", "google-chrome-stable", "google-chrome"].find(b => { try { execFileSync("which", [b], { stdio: "ignore" }); return true; } catch { return false; } });
if (!browser) { console.log("Chromium não encontrado: imagens não geradas"); process.exit(0); }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "og-"));
fs.mkdirSync("og", { recursive: true });
const card = ({ kicker, title, sub, color, arts, big }) => `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,800&family=Manrope:wght@500;700&display=block" rel="stylesheet">
<style>
*{box-sizing:border-box}html,body{margin:0;width:1200px;height:630px;overflow:hidden}
body{background:#1b1230;color:#fff;font-family:Manrope,sans-serif;position:relative}
.glow{position:absolute;inset:0;background:radial-gradient(700px 500px at 0% 100%,${color}cc,transparent 70%),radial-gradient(600px 420px at 100% 0%,#ff9f5a88,transparent 70%)}
.txt{position:absolute;left:72px;top:70px;width:560px}
.k{font-weight:700;font-size:24px;letter-spacing:.08em;text-transform:uppercase;color:#ffd2b0}
h1{font-family:"Bricolage Grotesque";font-weight:800;font-size:${big ? 92 : 84}px;line-height:.95;letter-spacing:-.03em;margin:18px 0 22px}
h1 span{display:block;background:linear-gradient(90deg,#ff5c94,#ffb27a);-webkit-background-clip:text;background-clip:text;color:transparent;font-size:.62em;margin-top:10px}
p{font-size:26px;color:#e8dcf5;margin:0;line-height:1.35}
.brand{position:absolute;left:72px;bottom:56px;display:flex;align-items:center;gap:14px;font-weight:700;font-size:24px;color:#fff}
.brand i{width:44px;height:44px;border-radius:11px;background:linear-gradient(135deg,#e23e78,#ff9f5a);display:block}
.grid{position:absolute;right:-40px;top:-30px;width:560px;display:grid;grid-template-columns:repeat(3,170px);gap:16px;transform:rotate(8deg)}
.grid div{width:170px;height:170px;border-radius:18px;background:#ffffff22 center/cover;box-shadow:0 18px 40px #0007}
</style></head><body><div class="glow"></div>
<div class="txt"><div class="k">${esc(kicker)}</div><h1>${title}</h1><p>${esc(sub)}</p></div>
<div class="grid">${arts.slice(0, 12).map(a => `<div style="background-image:url('${a}')"></div>`).join("")}</div>
<div class="brand"><i></i>Dial de Leonida</div></body></html>`;
function shot(name, htmlStr) {
  const f = path.join(tmp, name + ".html"); fs.writeFileSync(f, htmlStr);
  execFileSync(browser, ["--headless=new", "--disable-gpu", "--no-sandbox", "--hide-scrollbars", `--user-data-dir=${path.join(tmp, "prof")}`, "--virtual-time-budget=6000", "--window-size=1200,630", `--screenshot=${path.join(tmp, name + ".png")}`, "file://" + f], { stdio: "ignore", timeout: 60000 });
  execFileSync("magick", [path.join(tmp, name + ".png"), "-strip", "-quality", "82", "-sampling-factor", "4:2:0", path.resolve("og", name + ".jpg")]); // JPG ~100 KB: WhatsApp ignora imagens grandes
}
const artsOf = list => [...new Set(list.map(s => covers[s.key]).filter(Boolean))];
const allArts = artsOf(SONGS); const pickSpread = (a, n) => Array.from({ length: Math.min(n, a.length) }, (_, i) => a[Math.floor(i * a.length / n)]);
shot("index", card({ kicker: "GTA 6 · 24 rádios", title: `Dial de Leonida<span>todas as músicas</span>`, sub: `${SONGS.length} faixas. Ouça prévias, sintonize as rádios e abra no seu app de música.`, color: "#e23e78", arts: pickSpread(allArts, 12), big: true }));
for (const st of pages) {
  const arts = artsOf(st.list);
  shot(st.id, card({ kicker: "Rádio de GTA 6", title: `${esc(st.name)}<span>${st.talk ? "rádio de conversa" : st.list.length + " músicas"}</span>`, sub: st.desc, color: st.c, arts: arts.length >= 6 ? arts : arts.concat(pickSpread(allArts, 12)) }));
  process.stdout.write(".");
}
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`\n${pages.length + 1} imagens em og/`);
