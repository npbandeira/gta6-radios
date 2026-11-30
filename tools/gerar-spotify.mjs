// Busca o ID da faixa no Spotify para cada música e grava em links.json (campo "s").
// Usa o ISRC da faixa no Deezer (campo "d" do links.json) e, se não achar, busca por artista + título.
// Credenciais: arquivo ~/.config/spotify-gta6.env com SPOTIFY_ID e SPOTIFY_SECRET (nunca vão para o repositório).
// Uso: node tools/gerar-spotify.mjs [index.html] [links.json] [saida.json]
//   saida.json (opcional): grava só os IDs do Spotify num arquivo à parte, para mesclar depois.
import fs from "node:fs"; import os from "node:os";
const [htmlPath = "index.html", linksPath = "links.json", outPath = linksPath] = process.argv.slice(2);
const env = Object.fromEntries(fs.readFileSync(os.homedir() + "/.config/spotify-gta6.env", "utf8").split("\n").filter(l => l.includes("=")).map(l => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]));
const html = fs.readFileSync(htmlPath, "utf8");
const grab = (start, end) => { const i = html.indexOf(start), j = html.indexOf(end, i); if (i < 0 || j < 0) throw new Error("trecho não encontrado: " + start); return html.slice(i, j); };
const { SONGS, cleanTitle, mainArtist, norm } = new Function(grab("const S = [", "// Músicas em várias rádios") + grab("function cleanTitle(", "async function fromDeezer(") + "\nreturn {SONGS, cleanTitle, mainArtist, norm};")();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const simp = s => norm(s).replace(/[^a-z0-9]/g, "");
const sameArtist = (a, b) => { const x = simp(a), y = simp(b); return x && y && (x.includes(y.slice(0, 6)) || y.includes(x.slice(0, 6))); };

let token = null, tokenExp = 0;
async function getToken() {
  if (token && Date.now() < tokenExp) return token;
  const r = await fetch("https://accounts.spotify.com/api/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", Authorization: "Basic " + Buffer.from(env.SPOTIFY_ID + ":" + env.SPOTIFY_SECRET).toString("base64") }, body: "grant_type=client_credentials" });
  const d = await r.json(); if (!d.access_token) throw new Error("token: " + JSON.stringify(d));
  token = d.access_token; tokenExp = Date.now() + (d.expires_in - 60) * 1000; return token;
}
async function spotify(q) {
  for (let t = 0; t < 5; t++) {
    const r = await fetch("https://api.spotify.com/v1/search?type=track&limit=5&market=BR&q=" + encodeURIComponent(q), { headers: { Authorization: "Bearer " + await getToken() } });
    if (r.status === 429) {
      const ra = +r.headers.get("retry-after") || 5;
      if (ra > 300) { save(); console.log(`Spotify bloqueou por ${Math.round(ra / 3600)} h (limite do modo desenvolvedor). Progresso salvo; rode de novo depois.`); process.exit(2); }
      await sleep(ra * 1000 + 500); continue;
    }
    if (r.status === 401) { token = null; continue; }
    if (r.ok) return (await r.json()).tracks?.items || [];
    await sleep(3000);
  }
  throw new Error("spotify falhou: " + q);
}
async function isrcOf(dz) {
  for (let t = 0; t < 4; t++) {
    try { const d = await (await fetch("https://api.deezer.com/track/" + dz)).json(); if (!(d.error && d.error.code === 4)) return d.isrc || null; } catch {}
    await sleep(3000);
  }
  return null;
}
async function find(s, L) {
  const A = mainArtist(s.artist), T = cleanTitle(s.title);
  if (L && L.d) {
    const isrc = await isrcOf(L.d);
    if (isrc) { const it = await spotify("isrc:" + isrc); const h = it.find(x => x.artists.some(a => sameArtist(a.name, A))) || it[0]; if (h) return h.id; }
  }
  const it = await spotify(`track:${T} artist:${A}`);
  const nT = simp(T).slice(0, 8);
  const ok = it.filter(x => x.artists.some(a => sameArtist(a.name, A)));
  const h = ok.find(x => simp(x.name).includes(nT)) || ok[0];
  return h ? h.id : null;
}

const links = JSON.parse(fs.readFileSync(linksPath, "utf8"));
const out = fs.existsSync(outPath) ? JSON.parse(fs.readFileSync(outPath, "utf8")) : {};
const uniq = new Map(); SONGS.forEach(s => { if (!uniq.has(s.key)) uniq.set(s.key, s); });
const todo = [...uniq.values()].filter(s => !(out[s.key] && "s" in out[s.key]));
console.log(`spotify: ${todo.length} para buscar`);
function save() { fs.writeFileSync(outPath, "{\n" + Object.keys(out).sort().map(k => JSON.stringify(k) + ":" + JSON.stringify(out[k])).join(",\n") + "\n}\n"); }
let n = 0;
for (const s of todo) {
  let id = null; try { id = await find(s, links[s.key]); } catch (e) { console.log("erro", s.key, e.message); continue; }
  out[s.key] = out[s.key] || {}; out[s.key].s = id || 0;
  if (++n % 50 === 0) { console.log(`spotify ${n}/${todo.length}`); save(); }
  await sleep(1500); // devagar: o modo desenvolvedor do Spotify bloqueia por horas se passar do limite
}
save();
console.log(`pronto: Spotify ${Object.values(out).filter(x => x.s).length} de ${uniq.size}`);
