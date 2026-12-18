// Régénère le décor zellige à partir de src/lib/zellige.ts (BM-01, charte) :
//   - src/zellige.css    : une variable CSS par motif (`--zellige-<motif>`, image en URI data:),
//                          que les utilitaires de src/index.css posent en fond ;
//   - public/favicon.svg : l'icône (le sceau sur un carré de bois) ;
//   - index.html         : le médaillon de l'écran d'attente (entre les repères zellige:attente) ;
//   - public/icons/*.png : icônes PWA, dessinées par Playwright s'il est installé (outil hors
//                          du dépôt, voir docs/charte-zellige.md).
// Usage : npm run zellige. Node 22 lit le TypeScript tel quel (types effacés).
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { deflateSync } from 'node:zlib'
import { PALETTE, cssZellige, svgIcone, svgMotif } from '../src/lib/zellige.ts'

const racine = fileURLToPath(new URL('..', import.meta.url))
const ecrire = (chemin, contenu) => {
  writeFileSync(racine + chemin, contenu)
  console.log(`écrit : ${chemin} (${Buffer.byteLength(contenu)} octets)`)
}

ecrire('src/zellige.css', cssZellige())
ecrire('public/favicon.svg', svgIcone() + '\n')

// Écran d'attente : médaillon en ligne, sans texte (aria-hidden).
const html = readFileSync(racine + 'index.html', 'utf8')
const debut = '<!-- zellige:attente -->'
const fin = '<!-- /zellige:attente -->'
const i = html.indexOf(debut)
const j = html.indexOf(fin)
if (i < 0 || j < 0) throw new Error('index.html : repères zellige:attente introuvables')
const medaillon = svgMotif('medaillon', { attributs: ' class="attente-medaillon" aria-hidden="true" focusable="false"' })
ecrire('index.html', html.slice(0, i + debut.length) + medaillon + html.slice(j))

// Icônes PWA en PNG (Playwright, installé hors du dépôt : voir docs/charte-zellige.md).
// Le navigateur dessine l'icône ; on la réduit ici à une palette indexée (les couleurs de
// la charte et leurs mélanges sur les bords), ce qui la rend 4 à 5 fois plus légère.
let playwright = null
try {
  playwright = createRequire(import.meta.url)('playwright')
} catch {
  console.log('Playwright absent : icônes PNG non régénérées.')
}
if (playwright) {
  const navigateur = await playwright.chromium.launch()
  const page = await navigateur.newPage()
  for (const [nom, taille, masquable] of [
    ['icon-192.png', 192, false],
    ['icon-512.png', 512, false],
    ['icon-512-maskable.png', 512, true],
  ]) {
    const rgba = await page.evaluate(
      async ({ svg, taille }) => {
        const img = new Image()
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
        await img.decode()
        const toile = document.createElement('canvas')
        toile.width = toile.height = taille
        const g = toile.getContext('2d')
        g.drawImage(img, 0, 0, taille, taille)
        return Array.from(g.getImageData(0, 0, taille, taille).data)
      },
      { svg: svgIcone({ masquable }), taille },
    )
    const png = pngIndexe(rgba, taille)
    writeFileSync(`${racine}public/icons/${nom}`, png)
    console.log(`écrit : public/icons/${nom} (${png.length} octets)`)
  }
  await navigateur.close()
}

/** PNG à palette (type 3) : couleurs de la charte, transparent, et 7 mélanges par paire. */
function pngIndexe(rgba, taille) {
  const bases = [...Object.values(PALETTE).map((h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16)).concat(255)), [58, 36, 23, 0]]
  const palette = [...bases]
  for (let a = 0; a < bases.length; a++)
    for (let b = a + 1; b < bases.length; b++)
      for (let t = 1; t < 8; t++) palette.push(bases[a].map((v, c) => Math.round(v + ((bases[b][c] - v) * t) / 8)))
  const index = new Uint8Array(taille * taille)
  const memo = new Map()
  for (let p = 0; p < taille * taille; p++) {
    const px = rgba.slice(p * 4, p * 4 + 4)
    const cle = px.join(',')
    let meilleur = memo.get(cle)
    if (meilleur === undefined) {
      let dmin = Infinity
      palette.forEach((q, i) => {
        // distance pondérée par l'opacité : un pixel transparent n'a pas de couleur
        const d = (px[3] / 255) * (q[3] / 255) * ((px[0] - q[0]) ** 2 + (px[1] - q[1]) ** 2 + (px[2] - q[2]) ** 2) + 4 * (px[3] - q[3]) ** 2
        if (d < dmin) [dmin, meilleur] = [d, i]
      })
      memo.set(cle, meilleur)
    }
    index[p] = meilleur
  }
  const lignes = Buffer.alloc(taille * (taille + 1))
  for (let y = 0; y < taille; y++) {
    lignes[y * (taille + 1)] = 0
    lignes.set(index.subarray(y * taille, (y + 1) * taille), y * (taille + 1) + 1)
  }
  const morceau = (type, donnees) => {
    const tete = Buffer.alloc(4)
    tete.writeUInt32BE(donnees.length)
    const corps = Buffer.concat([Buffer.from(type, 'latin1'), donnees])
    const crc = Buffer.alloc(4)
    crc.writeUInt32BE(crc32(corps))
    return Buffer.concat([tete, corps, crc])
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(taille, 0)
  ihdr.writeUInt32BE(taille, 4)
  ihdr.set([8, 3, 0, 0, 0], 8)
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    morceau('IHDR', ihdr),
    morceau('PLTE', Buffer.from(palette.flatMap((q) => q.slice(0, 3)))),
    morceau('tRNS', Buffer.from(palette.map((q) => q[3]))),
    morceau('IDAT', deflateSync(lignes, { level: 9 })),
    morceau('IEND', Buffer.alloc(0)),
  ])
}

function crc32(buf) {
  let c = ~0
  for (const o of buf) {
    c ^= o
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1))
  }
  return ~c >>> 0
}
