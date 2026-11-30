// Gera links.json com links diretos por faixa: Deezer (id da faixa) e Apple Music (álbum/faixa).
// Uso: node tools/gerar-links.mjs [index.html] [links.json]
// Mantém entradas existentes; apague uma chave para buscá-la de novo.
// Formato: { "<chave>": { "d": <id Deezer>, "a": "<idÁlbum>?i=<idFaixa>" } } (campos ausentes = não encontrado)
import fs from "node:fs";
const [htmlPath = "index.html", outPath = "links.json"] = process.argv.slice(2);
const html = fs.readFileSync(htmlPath, "utf8");
const grab = (start, end) => { const i = html.indexOf(start), j = html.indexOf(end, i); if (i < 0 || j < 0) throw new Error("trecho não encontrado: " + start); return html.slice(i, j); };
const code = grab("const S = [", "// Músicas em várias rádios")
  + grab("function cleanTitle(", "async function fromDeezer(")
  + "\nreturn {SONGS, cleanTitle, mainArtist, norm};";
const { SONGS, cleanTitle, mainArtist, norm } = new Function(code)();

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function getJSON(url, isQuota) {
  for (let t = 0; t < 5; t++) {
    try {
      const r = await fetch(url);
      if (r.ok) { const d = await r.json(); if (!isQuota(d)) return d; }
    } catch {}
    await sleep(5000 * (t + 1));
  }
  throw new Error("falha: " + url);
}
const sameArtist = (a, b) => { const x = norm(a).replace(/[^a-z0-9]/g, ""), y = norm(b).replace(/[^a-z0-9]/g, ""); return x && y && (x.includes(y.slice(0, 6)) || y.includes(x.slice(0, 6))); };

async function deezer(A, T) {
  const q = u => getJSON("https://api.deezer.com/search?limit=5&q=" + encodeURIComponent(u), d => d && d.error && d.error.code === 4);
  let d = await q(`artist:"${A}" track:"${T}"`);
  let hit = (d.data || [])[0];
  if (!hit) { d = await q(A + " " + T); hit = (d.data || []).find(x => x.artist && sameArtist(x.artist.name, A)); }
  return hit ? hit.id : null;
}
async function apple(A, T) {
  const d = await getJSON("https://itunes.apple.com/search?entity=song&country=BR&limit=5&term=" + encodeURIComponent(A + " " + T), () => false);
  const nT = norm(T).replace(/[^a-z0-9]/g, "").slice(0, 8);
  const rs = (d.results || []).filter(r => r.artistName && sameArtist(r.artistName, A));
  const r = rs.find(r => norm(r.trackName || "").replace(/[^a-z0-9]/g, "").includes(nT)) || rs[0];
  return r && r.collectionId && r.trackId ? `${r.collectionId}?i=${r.trackId}` : null;
}

const out = fs.existsSync(outPath) ? JSON.parse(fs.readFileSync(outPath, "utf8")) : {};
const uniq = new Map(); SONGS.forEach(s => { if (!uniq.has(s.key)) uniq.set(s.key, s); });
const all = [...uniq.values()];
const save = () => {
  const sorted = Object.fromEntries(Object.keys(out).sort().map(k => [k, out[k]]));
  fs.writeFileSync(outPath, "{\n" + Object.entries(sorted).map(([k, v]) => JSON.stringify(k) + ":" + JSON.stringify(v)).join(",\n") + "\n}\n");
};
// Deezer (rápido) e iTunes (~20/min) rodam em paralelo, cada um no seu ritmo.
async function run(field, fn, delay, label) {
  const todo = all.filter(s => !(out[s.key] && field in out[s.key]));
  console.log(`${label}: ${todo.length} para buscar`);
  let n = 0;
  for (const s of todo) {
    let v = null;
    try { v = await fn(mainArtist(s.artist), cleanTitle(s.title)); } catch (e) { console.log(label, "erro", s.key); continue; }
    out[s.key] = out[s.key] || {};
    out[s.key][field] = v || 0; // 0 = procurado e não achado
    if (++n % 50 === 0) { console.log(`${label} ${n}/${todo.length}`); save(); }
    await sleep(delay);
  }
}
await Promise.all([run("d", deezer, 250, "deezer"), run("a", apple, 3100, "itunes")]);
// remove marcadores de "não achado" no arquivo final? não: mantêm-se para não buscar de novo
save();
const v = Object.values(out);
console.log(`pronto: ${v.length} faixas, Deezer ${v.filter(x => x.d).length}, Apple ${v.filter(x => x.a).length}`);
