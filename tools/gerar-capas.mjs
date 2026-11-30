// Gera covers.json com as capas de todas as faixas (Deezer, iTunes de reserva).
// Uso: node tools/gerar-capas.mjs [index.html] [covers.json]
// Mantém as entradas já existentes no covers.json (inclusive correções manuais);
// apague uma chave para buscá-la de novo.
import fs from "node:fs";
const [htmlPath="index.html", outPath="covers.json"] = process.argv.slice(2);
const html = fs.readFileSync(htmlPath, "utf8");
const grab = (start, end) => { const i = html.indexOf(start), j = html.indexOf(end, i); if (i < 0 || j < 0) throw new Error("trecho não encontrado: " + start); return html.slice(i, j); };
const code = grab("const S = [", "// Músicas em várias rádios")
  + grab("function cleanTitle(", "async function fromDeezer(")
  + "\nreturn {SONGS, cleanTitle, mainArtist, norm};";
const { SONGS, cleanTitle, mainArtist, norm } = new Function(code)();

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function getJSON(url) {
  for (let t = 0; t < 4; t++) {
    try {
      const r = await fetch(url);
      if (r.ok) { const d = await r.json(); if (!(d.error && d.error.code === 4)) return d; } // 4 = quota
    } catch {}
    await sleep(2000 * (t + 1));
  }
  throw new Error("falha: " + url);
}
async function fromDeezer(A, T) {
  const api = "https://api.deezer.com/search?limit=5&q=";
  let d = await getJSON(api + encodeURIComponent(`artist:"${A}" track:"${T}"`));
  let hit = d.data && d.data[0];
  if (!hit) {
    d = await getJSON(api + encodeURIComponent(A + " " + T));
    const nA = norm(A).slice(0, 6);
    hit = (d.data || []).find(x => x.artist && norm(x.artist.name).includes(nA));
  }
  return hit && hit.album ? (hit.album.cover_medium || hit.album.cover_small || null) : null;
}
async function fromItunes(A, T) {
  const d = await getJSON("https://itunes.apple.com/search?entity=song&limit=1&term=" + encodeURIComponent(A + " " + T));
  const r = d && d.results && d.results[0];
  return r && r.artworkUrl100 ? r.artworkUrl100 : null;
}
async function lookup(a, t) {
  const A = mainArtist(a), T = cleanTitle(t);
  try { const u = await fromDeezer(A, T); if (u) return u; } catch {}
  try { return await fromItunes(A, T); } catch { return null; }
}

const out = fs.existsSync(outPath) ? JSON.parse(fs.readFileSync(outPath, "utf8")) : {};
const uniq = new Map(); SONGS.forEach(s => { if (!uniq.has(s.key)) uniq.set(s.key, s); });
const todo = [...uniq.values()].filter(s => !(s.key in out));
console.log(`${uniq.size} faixas únicas, ${todo.length} para buscar`);
let n = 0;
for (const s of todo) {
  out[s.key] = (await lookup(s.artist, s.title)) || "";
  if (++n % 50 === 0) { console.log(`${n}/${todo.length}`); fs.writeFileSync(outPath, JSON.stringify(out)); }
  await sleep(250);
}
const sorted = Object.fromEntries(Object.keys(out).sort().map(k => [k, out[k]]));
fs.writeFileSync(outPath, JSON.stringify(sorted, null, 0).replace(/","/g, '",\n"').replace(/^\{/, "{\n").replace(/\}$/, "\n}") + "\n");
const miss = Object.values(sorted).filter(v => !v).length;
console.log(`pronto: ${Object.keys(sorted).length} entradas, ${miss} sem capa`);
