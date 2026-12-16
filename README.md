<div align="center">

<img src="icons/icon-192.png" alt="Dial de Leonida" width="96" height="96">

# 📻 Dial de Leonida

### Todas as músicas das rádios de **GTA 6**, num só lugar.

**880 músicas · 24 rádios · prévias de 30 s · links para o seu app de música**

[![Abrir o site](https://img.shields.io/badge/▶_ABRIR_O_SITE-e23e78?style=for-the-badge)](https://npbandeira.github.io/gta6-radios/)

🔗 **https://npbandeira.github.io/gta6-radios/**

![HTML](https://img.shields.io/badge/HTML%20%2B%20JS-sem%20framework-e34f26?style=flat-square)
![PWA](https://img.shields.io/badge/PWA-instalável-5a0fc8?style=flat-square)
![Offline](https://img.shields.io/badge/funciona-offline-2ea44f?style=flat-square)
![GitHub Pages](https://img.shields.io/badge/hospedado%20no-GitHub%20Pages-222?style=flat-square)

<a href="https://npbandeira.github.io/gta6-radios/"><img src="og/index.jpg" alt="Prévia do Dial de Leonida" width="720"></a>

</div>

---

## ✨ O que dá para fazer

- 🔎 **Buscar** por música ou artista em todas as rádios de uma vez
- 🎧 **Ouvir prévias de 30 s** direto no navegador, com player no estilo Spotify
- 📡 **Sintonizar cada rádio**, com página própria e lista completa de faixas
- 🔗 **Abrir a faixa** no Spotify, Apple Music, Deezer ou YouTube (links diretos para a grande maioria das músicas)
- ⭐ **Favoritar** faixas e usar o modo **aleatório**
- 🖱️ **Menu no botão direito** em cada faixa, com destaque para a que está tocando
- 🖼️ **Capas de álbum** para todas as faixas
- 📱 **Instalar como app** (PWA) e usar offline com a última versão vista
- 🌗 Visual que acompanha o tema claro/escuro do sistema, acessível por teclado

## 📻 As rádios

| Rádio | Estilo |
|---|---|
| **Vice City FM** | pop e clássicos dos anos 80 |
| **Flash FM** | pop |
| **Vice City Rap Radio** | hip-hop atual |
| **Dirty South Classics** | rap do sul dos EUA |
| **V-Rock** | rock clássico |
| **The Chamber 106.6** | heavy metal |
| **Emotion 98.3** | soft rock |
| **Honey FM** (+ *Liquid City*) | R&B e soul dos anos 90 e 2000 |
| **Stockyard FM** | indie, eletrônico e pop |
| **Kaleidoscope FM** | pop e dance internacional |
| **Worldwide FM** | house, jazz e worldbeat |
| **Circoloco Records Radio** | eletrônica de pista |
| **The Vault Radio** | techno e house underground |
| **Leonida Jazz Radio** | jazz e fusion |
| **Gloriana Blues Radio** | blues |
| **Back Country Radio** | country |
| **Cocoteo FM** | latina e reggaeton |
| **Radio La Ola** | salsa e clássicos latinos |
| **AfroBank FM** | música africana |
| **The Sniper of La Perle** | música haitiana e caribenha |
| **Radio On-U** | reggae e dub |
| **Symphony FM** | música clássica |
| **The Wipe** · **WKTT** | rádios de conversa |
| **Músicas adicionais** | faixas do jogo fora das rádios |

## 🧱 Como funciona

Site 100% estático, sem build e sem framework: tudo está em um `index.html` com JavaScript puro, mais uma página gerada para cada rádio (boa para SEO e compartilhamento).

```
├── index.html          # app principal (lista de músicas, busca, player)
├── <radio>/index.html  # uma página estática por rádio
├── covers.json         # capas de cada faixa
├── links.json          # IDs diretos: Deezer, Apple Music e Spotify
├── og/                 # imagens de compartilhamento (redes sociais)
├── fonts/              # Bricolage Grotesque e Manrope, hospedadas localmente
├── sw.js               # service worker (rede primeiro, cache como reserva)
├── manifest.webmanifest
└── tools/              # scripts Node que geram os dados e as páginas
```

### 🛠️ Scripts (`tools/`)

Requer Node.js 18+ (usa `fetch` nativo). Rode a partir da raiz do projeto.

| Script | O que faz |
|---|---|
| `node tools/gerar-capas.mjs` | busca as capas (Deezer, com iTunes de reserva) e grava `covers.json` |
| `node tools/gerar-links.mjs` | busca os links diretos do Deezer e Apple Music em `links.json` |
| `node tools/gerar-spotify.mjs` | busca os IDs do Spotify (precisa de credenciais, veja abaixo) |
| `node tools/gerar-paginas.mjs` | gera as páginas por rádio, `sitemap.xml`, `robots.txt` e imagens OG (`--sem-imagens` para pular as imagens) |

Os scripts preservam entradas já existentes (inclusive correções manuais). Para buscar uma faixa de novo, apague a chave dela no JSON.

> O `gerar-spotify.mjs` lê `SPOTIFY_ID` e `SPOTIFY_SECRET` de `~/.config/spotify-gta6.env`. Esse arquivo fica fora do repositório e nunca deve ser commitado.

### ▶️ Rodando localmente

```bash
git clone https://github.com/npbandeira/gta6-radios.git
cd gta6-radios
python3 -m http.server 8000   # ou qualquer servidor estático
# abra http://localhost:8000
```

> O service worker só funciona em `localhost` ou HTTPS, então não abra o `index.html` direto pelo `file://`.

## ⚠️ Aviso

Projeto de fã, sem fins lucrativos e **sem qualquer vínculo com a Rockstar Games ou a Take-Two**. *Grand Theft Auto* e *GTA* são marcas de seus respectivos donos. As prévias e capas vêm de serviços públicos (Deezer, iTunes) e pertencem aos artistas e gravadoras. O site não hospeda nenhuma música.

---

<div align="center">

Feito com 💗 para quem já está esperando Leonida · [**Abrir o Dial de Leonida →**](https://npbandeira.github.io/gta6-radios/)

</div>
