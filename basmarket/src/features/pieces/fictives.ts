/**
 * Photos FICTIVES des pièces du seed (BM-04) : des illustrations SVG légères, dessinées
 * ici par le calcul, sans image ni réseau. Elles tiennent lieu de photos dans la démo et
 * les tests, en attendant les vraies photos des ateliers (AGENTS.md : jamais d'images de
 * banque).
 *
 * Chaque « photo » a deux fichiers, comme une vraie :
 * - `origine` : la prise de vue telle quelle (R2) — cadrage large, lumière de l'atelier
 *   non corrigée ;
 * - `optimisee` : la copie recadrée en 3:4 et éclaircie, montrée dans la vitrine.
 * La photo principale d'une pièce de Bazar Attarine fait 480 × 480 pixels : elle sert à
 * montrer l'avertissement de la console (moins de 500 × 500).
 *
 * Utilisé par la démo (fichiers déposés dans demo.fichiers après le seed), par les tests,
 * et par `scripts/pieces-fictives.mjs`, qui écrit les mêmes fichiers dans le dossier qu'on
 * lui donne, pour la préproduction (à déposer dans le bucket « pieces »).
 * Ce fichier ne dépend de rien (ni React ni Vite) : Node le lit tel quel.
 */

export type Vue = 'face' | 'detail' | 'dos' | 'atelier'
export type Sujet =
  | 'plateau'
  | 'lanterne'
  | 'theiere'
  | 'seau'
  | 'pouf'
  | 'sacoche'
  | 'porte_documents'
  | 'ceinture'
  | 'coffret'
  | 'miroir'
  | 'table'
  | 'plat'
  | 'tajine'
  | 'tajine_deco'
  | 'jarre'
  | 'tapis'
  | 'coussin'
  | 'echarpe'
  | 'babouches'
  | 'babouches_brodees'
  | 'lanterne_fer'
  | 'plateau_laiton'
  | 'plateau_the'
  | 'bol'

export interface PhotoFictive {
  /** Numéro de la pièce dans le seed (1 à 30). */
  piece: number
  /** Rang de la photo (1 : principale). */
  rang: number
  sujet: Sujet
  vue: Vue
  /** Côté en pixels quand la photo est petite et carrée (avertissement de la console). */
  carre?: number
}

/** Identifiant d'une pièce fictive : 00000000-0000-4000-8000-0000000040NN. */
export function idPiece(n: number): string {
  return `00000000-0000-4000-8000-0000000040${String(n).padStart(2, '0')}`
}

/** Identifiant d'une photo fictive : 00000000-0000-4000-8000-00000005NNR0 (pièce, rang). */
export function idPhoto(piece: number, rang: number): string {
  return `00000000-0000-4000-8000-00000005${String(piece).padStart(2, '0')}${rang}0`
}

/** Les photos des pièces du seed (section « -- BM-04 » de supabase/seed.sql). */
export const PHOTOS_FICTIVES: PhotoFictive[] = [
  { piece: 1, rang: 1, sujet: 'plateau', vue: 'face' },
  { piece: 1, rang: 2, sujet: 'plateau', vue: 'detail' },
  { piece: 1, rang: 3, sujet: 'plateau', vue: 'atelier' },
  { piece: 2, rang: 1, sujet: 'lanterne', vue: 'face' },
  { piece: 2, rang: 2, sujet: 'lanterne', vue: 'detail' },
  { piece: 3, rang: 1, sujet: 'theiere', vue: 'face' },
  { piece: 3, rang: 2, sujet: 'theiere', vue: 'dos' },
  { piece: 4, rang: 1, sujet: 'seau', vue: 'face' },
  { piece: 5, rang: 1, sujet: 'pouf', vue: 'face' },
  { piece: 5, rang: 2, sujet: 'pouf', vue: 'detail' },
  { piece: 5, rang: 3, sujet: 'pouf', vue: 'atelier' },
  { piece: 6, rang: 1, sujet: 'sacoche', vue: 'face' },
  { piece: 7, rang: 1, sujet: 'porte_documents', vue: 'face' },
  { piece: 8, rang: 1, sujet: 'ceinture', vue: 'face' },
  { piece: 9, rang: 1, sujet: 'coffret', vue: 'face' },
  { piece: 9, rang: 2, sujet: 'coffret', vue: 'detail' },
  { piece: 10, rang: 1, sujet: 'miroir', vue: 'face' },
  { piece: 10, rang: 2, sujet: 'miroir', vue: 'atelier' },
  { piece: 11, rang: 1, sujet: 'table', vue: 'face' },
  { piece: 12, rang: 1, sujet: 'plat', vue: 'face' },
  { piece: 12, rang: 2, sujet: 'plat', vue: 'detail' },
  { piece: 12, rang: 3, sujet: 'plat', vue: 'atelier' },
  { piece: 13, rang: 1, sujet: 'tajine', vue: 'face' },
  { piece: 14, rang: 1, sujet: 'tajine_deco', vue: 'face' },
  { piece: 14, rang: 2, sujet: 'tajine_deco', vue: 'detail' },
  { piece: 15, rang: 1, sujet: 'jarre', vue: 'face' },
  { piece: 16, rang: 1, sujet: 'tapis', vue: 'face' },
  { piece: 16, rang: 2, sujet: 'tapis', vue: 'detail' },
  { piece: 16, rang: 3, sujet: 'tapis', vue: 'atelier' },
  { piece: 17, rang: 1, sujet: 'coussin', vue: 'face' },
  { piece: 18, rang: 1, sujet: 'echarpe', vue: 'face' },
  { piece: 19, rang: 1, sujet: 'babouches', vue: 'face' },
  { piece: 21, rang: 1, sujet: 'lanterne_fer', vue: 'face', carre: 480 },
  { piece: 22, rang: 1, sujet: 'plateau_laiton', vue: 'face' },
  { piece: 24, rang: 1, sujet: 'coussin', vue: 'face' },
  { piece: 24, rang: 2, sujet: 'coussin', vue: 'detail' },
  { piece: 25, rang: 1, sujet: 'plateau_the', vue: 'face' },
  { piece: 26, rang: 1, sujet: 'babouches_brodees', vue: 'face' },
  { piece: 27, rang: 1, sujet: 'bol', vue: 'face' },
  { piece: 28, rang: 1, sujet: 'plateau', vue: 'face' },
  { piece: 29, rang: 1, sujet: 'tapis', vue: 'face' },
  { piece: 30, rang: 1, sujet: 'lanterne', vue: 'face' },
]

/** Variantes de couleur d'un même sujet, par pièce (ex. le coussin de BASMA HOME). */
const VARIANTES: Record<number, string> = { 24: 'brocart', 28: 'ancien', 29: 'ancien', 30: 'laiton_sombre' }

export type Fichier = 'origine' | 'optimisee'

export interface FichierFictif {
  /** Chemin dans le bucket « pieces » : <pièce>/<photo>/<fichier>.svg */
  chemin: string
  svg: string
  largeur: number
  hauteur: number
}

export function cheminPhoto(p: PhotoFictive, fichier: Fichier): string {
  return `${idPiece(p.piece)}/${idPhoto(p.piece, p.rang)}/${fichier}.svg`
}

/** Taille en pixels d'un fichier : 1600 × 1200 (origine), 1200 × 1600 (optimisée). */
export function taillePhoto(p: PhotoFictive, fichier: Fichier): { largeur: number; hauteur: number } {
  if (p.carre) return { largeur: p.carre, hauteur: p.carre }
  return fichier === 'origine' ? { largeur: 1600, hauteur: 1200 } : { largeur: 1200, hauteur: 1600 }
}

/** Tous les fichiers fictifs (deux par photo). */
export function fichiersFictifs(): FichierFictif[] {
  return PHOTOS_FICTIVES.flatMap((p) =>
    (['origine', 'optimisee'] as const).map((f) => ({ chemin: cheminPhoto(p, f), svg: svgPhoto(p, f), ...taillePhoto(p, f) })),
  )
}

/**
 * Version des dessins. À augmenter quand un dessin change : la démo recrée alors sa base
 * (l'empreinte de src/data/demo/creer-demo.ts la contient). Un test garde l'empreinte des
 * fichiers de chaque version (tests/db/bm04-fictifs.test.ts).
 */
export const VERSION_DESSINS = 1

/** Une ligne de la doublure du stockage (demo.fichiers) : le SVG en data URL. */
export interface FichierDemo {
  bucket: 'pieces'
  chemin: string
  type_mime: 'image/svg+xml'
  donnees: string
}

/** Les fichiers fictifs tels que la démo les range (SVG en ASCII : base64 direct). */
export function fichiersFictifsDemo(): FichierDemo[] {
  return fichiersFictifs().map((f) => ({
    bucket: 'pieces',
    chemin: f.chemin,
    type_mime: 'image/svg+xml',
    donnees: `data:image/svg+xml;base64,${btoa(f.svg)}`,
  }))
}

// ---------------------------------------------------------------------------
// Dessin
// ---------------------------------------------------------------------------

type Boite = { cx: number; cy: number; l: number; h: number }
interface Dessin {
  /** Éléments SVG de l'objet, posé sur la table (scène de 1600 × 1200, table à y = 840). */
  corps: string
  /** Dégradés et motifs propres à l'objet. */
  defs: string
  /** Où est l'objet (pour le recadrage). */
  boite: Boite
  /** Un détail (vue « détail »). */
  detail: Boite
  /** Le métier, pour les outils de la vue « atelier ». */
  metier: 'metal' | 'cuir' | 'bois' | 'argile' | 'laine' | 'boutique'
}

const r = (n: number) => Math.round(n * 10) / 10
const pts = (l: Array<[number, number]>) => l.map(([x, y]) => `${r(x)},${r(y)}`).join(' ')

/** Étoile à n branches (rayons extérieur et intérieur). */
function etoile(cx: number, cy: number, R: number, ri: number, n = 8, depart = -90): string {
  const l: Array<[number, number]> = []
  for (let i = 0; i < n * 2; i++) {
    const a = ((depart + (i * 180) / n) * Math.PI) / 180
    const rr = i % 2 === 0 ? R : ri
    l.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)])
  }
  return pts(l)
}

/** Khatam : deux carrés croisés. */
function khatam(cx: number, cy: number, R: number, attr: string): string {
  const carre = (d: number) =>
    pts([0, 1, 2, 3].map((k) => [cx + R * Math.cos(((d + k * 90) * Math.PI) / 180), cy + R * Math.sin(((d + k * 90) * Math.PI) / 180)]))
  return `<polygon points="${carre(0)}" ${attr}/><polygon points="${carre(45)}" ${attr}/>`
}

/** Points répartis sur un cercle. */
function couronne(cx: number, cy: number, R: number, n: number, f: (x: number, y: number, a: number) => string): string {
  let s = ''
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    s += f(r(cx + R * Math.cos(a)), r(cy + R * Math.sin(a)), (a * 180) / Math.PI)
  }
  return s
}

/** Hasard reproductible (mulberry32) : le même dessin à chaque génération. */
function alea(graine: number) {
  let a = graine >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function degrade(id: string, couleurs: string[], x2 = 1, y2 = 0): string {
  const n = couleurs.length - 1
  return `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${couleurs
    .map((c, i) => `<stop offset="${r(i / n)}" stop-color="${c}"/>`)
    .join('')}</linearGradient>`
}

const METAUX = {
  cuivre: ['#7a3517', '#c0672f', '#f0a66a', '#b85a28', '#6e2f12'],
  laiton: ['#7a5a17', '#c49a35', '#f3dc8a', '#b98d2c', '#6b4c12'],
  laiton_sombre: ['#5d4512', '#9c7a2a', '#d6bd6c', '#8f6d22', '#4f3a0e'],
  argent: ['#6f7378', '#b5b9be', '#f4f5f6', '#a9adb3', '#5f6368'],
  fer: ['#1d1d21', '#3b3b42', '#6a6a73', '#34343a', '#18181b'],
}

/** Ombre portée sous un objet posé sur la table. */
const ombre = (cx: number, cy: number, rx: number, ry: number) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#2b1a10" opacity=".32" filter="url(#flou)"/>`

/** Martelage : petites facettes claires. */
function martelage(cx: number, cy: number, rx: number, ry: number, n: number, graine: number): string {
  const h = alea(graine)
  let s = ''
  for (let i = 0; i < n; i++) {
    const a = h() * Math.PI * 2
    const d = Math.sqrt(h())
    s += `<ellipse cx="${r(cx + Math.cos(a) * rx * d)}" cy="${r(cy + Math.sin(a) * ry * d)}" rx="${r(5 + h() * 7)}" ry="${r(3 + h() * 5)}" fill="#fff" opacity="${r(0.08 + h() * 0.14)}"/>`
  }
  return s
}

function plateau(metal: keyof typeof METAUX, motif: 'rosace' | 'entrelacs', ancien = false): Dessin {
  const c = METAUX[metal]
  const trait = metal === 'cuivre' ? '#5c2408' : '#5a4010'
  const defs =
    `<radialGradient id="dessus" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="${c[2]}"/><stop offset=".55" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[0]}"/></radialGradient>` +
    degrade('bord', [c[4], c[1], c[3], c[4]])
  let gravure = ''
  for (const R of [330, 300, 225, 130]) gravure += `<circle r="${R}" fill="none" stroke="${trait}" stroke-width="5" opacity=".75"/>`
  gravure += couronne(0, 0, 315, 48, (x, y) => `<circle cx="${x}" cy="${y}" r="6" fill="${trait}" opacity=".6"/>`)
  if (motif === 'rosace') {
    gravure += couronne(0, 0, 262, 16, (x, y, a) => `<ellipse cx="${x}" cy="${y}" rx="34" ry="15" transform="rotate(${r(a)} ${x} ${y})" fill="none" stroke="${trait}" stroke-width="4" opacity=".7"/>`)
    gravure += `<polygon points="${etoile(0, 0, 125, 70, 8)}" fill="none" stroke="${trait}" stroke-width="5"/>`
    gravure += khatam(0, 0, 70, `fill="none" stroke="${trait}" stroke-width="4"`)
    gravure += `<circle r="22" fill="${trait}" opacity=".55"/>`
  } else {
    gravure += couronne(0, 0, 262, 24, (x, y) => `<polygon points="${etoile(x, y, 24, 11, 8)}" fill="none" stroke="${trait}" stroke-width="3.5" opacity=".75"/>`)
    gravure += `<polygon points="${etoile(0, 0, 128, 92, 16)}" fill="none" stroke="${trait}" stroke-width="5"/>`
    gravure += `<polygon points="${etoile(0, 0, 80, 40, 8, -67.5)}" fill="${trait}" opacity=".35"/>`
  }
  const patine = ancien ? `<circle r="360" fill="#2b1a10" opacity=".18"/>` : ''
  const corps =
    ombre(800, 850, 400, 60) +
    `<g transform="translate(800 760) scale(1 .5)">` +
    `<circle cy="40" r="360" fill="url(#bord)"/>` +
    `<circle r="360" fill="url(#dessus)"/>` +
    `<circle r="340" fill="none" stroke="${c[4]}" stroke-width="14" opacity=".5"/>` +
    gravure +
    martelage(0, 0, 330, 330, 70, 7) +
    patine +
    `</g>`
  return { corps, defs, boite: { cx: 800, cy: 760, l: 820, h: 420 }, detail: { cx: 800, cy: 760, l: 420, h: 260 }, metier: 'metal' }
}

function lanterne(metal: keyof typeof METAUX, verre: string[]): Dessin {
  const c = METAUX[metal]
  const defs =
    degrade('metal', c) +
    `<radialGradient id="lueur" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd98a" stop-opacity=".9"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>`
  let trous = ''
  for (let rang = 0; rang < 6; rang++) {
    const y = 470 + rang * 52
    const n = 5
    for (let i = 0; i < n; i++) {
      const x = 700 + i * 50 + (rang % 2) * 25 - 12
      if (x < 680 || x > 920) continue
      trous += `<polygon points="${etoile(x, y, 15, 7, 8)}" fill="${verre[(i + rang) % verre.length]}" opacity=".95"/>`
    }
  }
  const corps =
    ombre(800, 868, 190, 30) +
    `<circle cx="800" cy="600" r="330" fill="url(#lueur)"/>` +
    `<circle cx="800" cy="262" r="20" fill="none" stroke="url(#metal)" stroke-width="9"/>` +
    `<path d="M792 282 h16 v40 h-16z" fill="url(#metal)"/>` +
    `<path d="M800 318 C720 330 680 380 662 430 H938 C920 380 880 330 800 318Z" fill="url(#metal)"/>` +
    `<path d="M700 372 Q800 352 900 372" stroke="#3a2417" stroke-width="4" fill="none" opacity=".35"/>` +
    `<rect x="652" y="430" width="296" height="18" rx="6" fill="url(#metal)"/>` +
    `<path d="M664 448 H936 L930 780 H670Z" fill="#2b1a10"/>` +
    `<path d="M664 448 H936 L930 780 H670Z" fill="url(#metal)" opacity=".9"/>` +
    trous +
    [700, 760, 820, 880].map((x) => `<path d="M${x + 10} 450 V778" stroke="${c[0]}" stroke-width="5" opacity=".55"/>`).join('') +
    `<rect x="656" y="778" width="288" height="18" rx="6" fill="url(#metal)"/>` +
    `<path d="M690 796 H910 L880 860 H720Z" fill="url(#metal)"/>` +
    `<path d="M716 806 H884" stroke="${c[0]}" stroke-width="4" opacity=".5"/>`
  return { corps, defs, boite: { cx: 800, cy: 565, l: 560, h: 720 }, detail: { cx: 800, cy: 560, l: 300, h: 220 }, metier: metal === 'fer' ? 'boutique' : 'metal' }
}

function theiere(): Dessin {
  const c = METAUX.argent
  const defs = degrade('metal', c) + `<radialGradient id="panse" cx="38%" cy="35%" r="70%"><stop offset="0" stop-color="${c[2]}"/><stop offset=".6" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[0]}"/></radialGradient>`
  const corps =
    ombre(800, 866, 210, 32) +
    `<path d="M640 690 C560 640 540 560 520 500 C515 485 532 478 540 490 C566 540 600 590 662 628" fill="none" stroke="url(#metal)" stroke-width="26" stroke-linecap="round"/>` +
    `<path d="M948 600 C1040 600 1060 700 1040 760 C1030 800 990 820 958 812" fill="none" stroke="#5f6368" stroke-width="30" stroke-linecap="round"/>` +
    `<path d="M948 600 C1040 600 1060 700 1040 760 C1030 800 990 820 958 812" fill="none" stroke="url(#metal)" stroke-width="22" stroke-linecap="round"/>` +
    `<ellipse cx="800" cy="720" rx="180" ry="140" fill="url(#panse)"/>` +
    `<path d="M640 742 Q800 790 960 742" stroke="#5f6368" stroke-width="5" fill="none" opacity=".55"/>` +
    [0, 1, 2, 3, 4, 5, 6].map((i) => `<polygon points="${etoile(680 + i * 40, 765, 11, 5, 8)}" fill="#5f6368" opacity=".5"/>`).join('') +
    martelage(800, 700, 160, 110, 40, 3) +
    `<path d="M720 590 L740 520 H860 L880 590Z" fill="url(#metal)"/>` +
    `<ellipse cx="800" cy="520" rx="62" ry="12" fill="${c[3]}"/>` +
    `<path d="M742 520 C750 470 780 446 800 440 C820 446 850 470 858 520Z" fill="url(#panse)"/>` +
    `<path d="M800 440 C796 420 798 400 800 378 C802 400 804 420 800 440Z" fill="${c[1]}" stroke="${c[0]}" stroke-width="3"/>` +
    `<circle cx="800" cy="374" r="9" fill="${c[2]}" stroke="${c[0]}" stroke-width="3"/>` +
    `<path d="M700 845 H900 L880 862 H720Z" fill="url(#metal)"/>`
  return { corps, defs, boite: { cx: 790, cy: 620, l: 620, h: 560 }, detail: { cx: 800, cy: 720, l: 320, h: 220 }, metier: 'metal' }
}

function seau(): Dessin {
  const c = METAUX.cuivre
  const defs = degrade('metal', c) + degrade('etain', METAUX.argent)
  const corps =
    ombre(800, 868, 220, 30) +
    `<path d="M612 600 C612 420 988 420 988 600" fill="none" stroke="url(#metal)" stroke-width="16"/>` +
    `<path d="M620 600 L660 850 H940 L980 600Z" fill="url(#metal)"/>` +
    `<ellipse cx="800" cy="600" rx="180" ry="38" fill="url(#etain)"/>` +
    `<ellipse cx="800" cy="606" rx="160" ry="28" fill="#6f7378" opacity=".5"/>` +
    `<path d="M632 672 Q800 702 968 672" stroke="#5c2408" stroke-width="6" fill="none" opacity=".6"/>` +
    `<path d="M650 790 Q800 818 950 790" stroke="#5c2408" stroke-width="6" fill="none" opacity=".6"/>` +
    [0, 1, 2, 3, 4, 5, 6].map((i) => `<circle cx="${680 + i * 40}" cy="${731 + Math.abs(3 - i) * -2}" r="9" fill="none" stroke="#5c2408" stroke-width="3" opacity=".6"/>`).join('') +
    martelage(800, 730, 150, 100, 55, 11) +
    `<circle cx="612" cy="600" r="12" fill="${c[0]}"/><circle cx="988" cy="600" r="12" fill="${c[0]}"/>`
  return { corps, defs, boite: { cx: 800, cy: 640, l: 560, h: 520 }, detail: { cx: 800, cy: 730, l: 320, h: 220 }, metier: 'metal' }
}

function pouf(): Dessin {
  const defs =
    `<radialGradient id="cuir" cx="45%" cy="30%" r="80%"><stop offset="0" stop-color="#d38a4a"/><stop offset=".6" stop-color="#a5582a"/><stop offset="1" stop-color="#6e3416"/></radialGradient>` +
    degrade('flanc', ['#7a3b18', '#b4652f', '#c97a3e', '#8a4520'])
  let broderie = ''
  broderie += `<polygon points="${etoile(0, 0, 150, 80, 8)}" fill="#0f5b46" stroke="#e2a42b" stroke-width="6"/>`
  broderie += khatam(0, 0, 78, `fill="#a5401f" stroke="#f4ecdd" stroke-width="5"`)
  broderie += `<circle r="24" fill="#e2a42b"/>`
  broderie += couronne(0, 0, 205, 16, (x, y, a) => `<path d="M${x} ${y} l14 -10 l14 10 l-14 10z" transform="rotate(${r(a)} ${x} ${y})" fill="#e2a42b"/>`)
  broderie += `<circle r="240" fill="none" stroke="#f4ecdd" stroke-width="5" stroke-dasharray="14 10"/>`
  const corps =
    ombre(800, 866, 320, 40) +
    `<path d="M520 640 C510 760 560 850 800 856 C1040 850 1090 760 1080 640Z" fill="url(#flanc)"/>` +
    [580, 660, 740, 820, 900, 980].map((x) => `<path d="M${x} 662 C${x + (x - 800) * 0.08} 760 ${x + (x - 800) * 0.06} 820 ${x + (x - 800) * 0.04} 852" stroke="#4e230c" stroke-width="4" fill="none" opacity=".45"/>`).join('') +
    `<g transform="translate(800 640) scale(1 .3)"><circle r="282" fill="url(#cuir)"/>${broderie}</g>` +
    `<path d="M520 640 C560 660 1040 660 1080 640" stroke="#f4ecdd" stroke-width="5" stroke-dasharray="12 9" fill="none" opacity=".8"/>`
  return { corps, defs, boite: { cx: 800, cy: 720, l: 700, h: 360 }, detail: { cx: 800, cy: 640, l: 300, h: 160 }, metier: 'cuir' }
}

function sacoche(): Dessin {
  const defs = degrade('cuir', ['#5a2a12', '#8a4520', '#a8602f', '#6a3215'], 0, 1)
  const corps =
    ombre(800, 866, 260, 32) +
    `<path d="M640 470 C640 330 960 330 960 470" fill="none" stroke="#5a2a12" stroke-width="26"/>` +
    `<path d="M640 470 C640 330 960 330 960 470" fill="none" stroke="#8a4520" stroke-width="16"/>` +
    `<rect x="590" y="470" width="420" height="390" rx="40" fill="url(#cuir)"/>` +
    `<rect x="606" y="486" width="388" height="358" rx="30" fill="none" stroke="#f0d3a5" stroke-width="4" stroke-dasharray="12 9" opacity=".8"/>` +
    `<path d="M590 470 H1010 V650 C1010 690 980 710 940 710 H660 C620 710 590 690 590 650Z" fill="#6a3215"/>` +
    `<path d="M606 486 H994 V648 C994 678 972 694 940 694 H660 C628 694 606 678 606 648Z" fill="none" stroke="#f0d3a5" stroke-width="4" stroke-dasharray="12 9" opacity=".8"/>` +
    `<rect x="770" y="660" width="60" height="96" rx="10" fill="#5a2a12"/>` +
    `<rect x="776" y="690" width="48" height="36" rx="6" fill="none" stroke="#c49a35" stroke-width="7"/>` +
    `<circle cx="640" cy="470" r="14" fill="#c49a35"/><circle cx="960" cy="470" r="14" fill="#c49a35"/>`
  return { corps, defs, boite: { cx: 800, cy: 600, l: 580, h: 560 }, detail: { cx: 800, cy: 700, l: 280, h: 200 }, metier: 'cuir' }
}

function porteDocuments(): Dessin {
  const defs = degrade('cuir', ['#3e1d0c', '#7a3a18', '#94512a', '#5a2a12'], 1, 1)
  const corps =
    ombre(800, 860, 360, 36) +
    `<g transform="rotate(-6 800 700)">` +
    `<rect x="470" y="540" width="660" height="320" rx="22" fill="url(#cuir)"/>` +
    `<rect x="486" y="556" width="628" height="288" rx="16" fill="none" stroke="#e9c48f" stroke-width="4" stroke-dasharray="12 9" opacity=".75"/>` +
    `<path d="M470 560 H1130 V660 C1130 680 1110 690 1090 690 H510 C490 690 470 680 470 660Z" fill="#4a210d"/>` +
    `<rect x="620" y="640" width="40" height="140" rx="8" fill="#3e1d0c"/><rect x="940" y="640" width="40" height="140" rx="8" fill="#3e1d0c"/>` +
    `<rect x="612" y="700" width="56" height="34" rx="5" fill="none" stroke="#c49a35" stroke-width="6"/><rect x="932" y="700" width="56" height="34" rx="5" fill="none" stroke="#c49a35" stroke-width="6"/>` +
    `</g>`
  return { corps, defs, boite: { cx: 800, cy: 700, l: 760, h: 420 }, detail: { cx: 640, cy: 710, l: 260, h: 180 }, metier: 'cuir' }
}

function ceinture(): Dessin {
  const defs = degrade('cuir', ['#4e230c', '#8a4520', '#6a3215'], 1, 1)
  let spires = ''
  for (let i = 0; i < 4; i++) {
    const rx = 300 - i * 62
    const ry = 120 - i * 25
    spires += `<ellipse cx="800" cy="760" rx="${rx}" ry="${ry}" fill="none" stroke="#3e1d0c" stroke-width="52"/>`
    spires += `<ellipse cx="800" cy="760" rx="${rx}" ry="${ry}" fill="none" stroke="url(#cuir)" stroke-width="44"/>`
    spires += `<ellipse cx="800" cy="760" rx="${rx}" ry="${ry}" fill="none" stroke="#e9c48f" stroke-width="3" stroke-dasharray="10 8" opacity=".6"/>`
  }
  const corps =
    ombre(800, 820, 340, 70) +
    spires +
    `<rect x="1060" y="700" width="90" height="120" rx="14" fill="none" stroke="#c49a35" stroke-width="14"/>` +
    `<path d="M1100 700 V820" stroke="#c49a35" stroke-width="8"/>`
  return { corps, defs, boite: { cx: 830, cy: 760, l: 760, h: 340 }, detail: { cx: 1080, cy: 760, l: 260, h: 180 }, metier: 'cuir' }
}

function coffret(): Dessin {
  const defs =
    degrade('cedre', ['#8b5a32', '#b9814f', '#d7a06a', '#a06d40'], 1, 1) +
    degrade('cedreSombre', ['#6e4424', '#8b5a32', '#704526'], 0, 1)
  let sculpture = ''
  for (let i = 0; i < 3; i++) {
    const x = 640 + i * 160
    sculpture += `<polygon points="${etoile(x, 740, 52, 28, 8)}" fill="none" stroke="#4a2a12" stroke-width="5"/>`
    sculpture += khatam(x, 740, 26, `fill="#5c3518" opacity=".55"`)
  }
  const corps =
    ombre(800, 866, 330, 34) +
    `<path d="M560 640 L640 560 H1060 L980 640Z" fill="url(#cedre)"/>` +
    `<path d="M590 630 L650 575 H1040 L980 630Z" fill="none" stroke="#4a2a12" stroke-width="4" opacity=".7"/>` +
    `<polygon points="${pts([[820, 600], [860, 585], [900, 600], [860, 615]])}" fill="#5c3518" opacity=".6"/>` +
    `<path d="M980 640 L1060 560 V780 L980 860Z" fill="url(#cedreSombre)"/>` +
    `<rect x="560" y="640" width="420" height="220" fill="url(#cedre)"/>` +
    `<rect x="560" y="640" width="420" height="26" fill="#6e4424" opacity=".55"/>` +
    sculpture +
    `<rect x="580" y="680" width="380" height="160" fill="none" stroke="#4a2a12" stroke-width="5" opacity=".75"/>` +
    `<rect x="752" y="650" width="36" height="34" rx="4" fill="#c49a35"/>`
  return { corps, defs, boite: { cx: 810, cy: 700, l: 640, h: 420 }, detail: { cx: 700, cy: 740, l: 300, h: 210 }, metier: 'bois' }
}

function miroir(): Dessin {
  const defs =
    degrade('glace', ['#c9d6dc', '#eef3f4', '#b3c3ca', '#dfe8ea'], 1, 1) +
    degrade('cadre', ['#7a4a26', '#a06d40', '#7a4a26'], 1, 0)
  const arc = (dx: number) =>
    `M${640 + dx} 860 V500 C${640 + dx} ${300 + dx} ${960 - dx} ${300 + dx} ${960 - dx} 500 V860Z`
  let peinture = ''
  const fleurs = ['#0f5b46', '#a5401f', '#1f4e96', '#e2a42b']
  for (let i = 0; i < 9; i++) {
    const y = 820 - i * 52
    peinture += `<circle cx="604" cy="${y}" r="13" fill="${fleurs[i % 4]}"/><circle cx="996" cy="${y}" r="13" fill="${fleurs[(i + 2) % 4]}"/>`
  }
  peinture += couronne(800, 470, 190, 13, (x, y) => (y < 470 ? `<circle cx="${x}" cy="${y}" r="12" fill="${fleurs[Math.round(x) % 4]}"/>` : ''))
  const corps =
    ombre(800, 868, 260, 26) +
    `<path d="${arc(-60)}" fill="url(#cadre)"/>` +
    peinture +
    `<path d="${arc(-60)}" fill="none" stroke="#4a2a12" stroke-width="6"/>` +
    `<path d="${arc(0)}" fill="url(#glace)" stroke="#4a2a12" stroke-width="6"/>` +
    `<path d="M700 820 L880 420" stroke="#fff" stroke-width="22" opacity=".35"/>` +
    `<path d="M760 830 L900 520" stroke="#fff" stroke-width="10" opacity=".3"/>`
  return { corps, defs, boite: { cx: 800, cy: 560, l: 600, h: 760 }, detail: { cx: 800, cy: 440, l: 360, h: 260 }, metier: 'bois' }
}

function table(): Dessin {
  const defs = degrade('cedre', ['#8b5a32', '#c08a56', '#9c6a3e'], 1, 1) + degrade('cedreSombre', ['#5c3518', '#7a4a26'], 0, 1)
  const oct = (R: number) => pts(Array.from({ length: 8 }, (_, k) => [R * Math.cos(((k * 45 + 22.5) * Math.PI) / 180), R * Math.sin(((k * 45 + 22.5) * Math.PI) / 180)]))
  let arcades = ''
  for (const x of [600, 720, 880, 1000]) arcades += `<path d="M${x - 46} 860 V760 C${x - 46} 712 ${x + 46} 712 ${x + 46} 760 V860Z" fill="#3a2417" opacity=".55"/>`
  const corps =
    ombre(800, 870, 380, 34) +
    `<path d="M480 660 H1120 V860 H480Z" fill="url(#cedreSombre)"/>` +
    arcades +
    `<g transform="translate(800 640) scale(1 .38)"><polygon points="${oct(360)}" fill="url(#cedre)" stroke="#4a2a12" stroke-width="8"/>` +
    `<polygon points="${etoile(0, 0, 210, 120, 8)}" fill="none" stroke="#4a2a12" stroke-width="10"/>` +
    khatam(0, 0, 110, `fill="none" stroke="#4a2a12" stroke-width="8"`) +
    `<polygon points="${oct(320)}" fill="none" stroke="#4a2a12" stroke-width="6" opacity=".6"/></g>`
  return { corps, defs, boite: { cx: 800, cy: 720, l: 800, h: 420 }, detail: { cx: 800, cy: 640, l: 360, h: 200 }, metier: 'bois' }
}

const BLEU = '#1f4e96'
const BLEU_CLAIR = '#4b78bd'
const EMAIL = '#f7f1e3'

function plat(): Dessin {
  const defs = `<radialGradient id="email" cx="45%" cy="40%" r="70%"><stop offset="0" stop-color="#fffdf6"/><stop offset="1" stop-color="#e9e0cc"/></radialGradient>`
  let decor = ''
  decor += `<circle r="350" fill="none" stroke="${BLEU}" stroke-width="22"/>`
  decor += couronne(0, 0, 305, 24, (x, y, a) => `<path d="M${x} ${y} l-22 -26 h44z" transform="rotate(${r(a + 90)} ${x} ${y})" fill="${BLEU}"/>`)
  decor += `<circle r="260" fill="none" stroke="${BLEU}" stroke-width="6"/>`
  decor += couronne(0, 0, 200, 8, (x, y, a) => `<ellipse cx="${x}" cy="${y}" rx="64" ry="26" transform="rotate(${r(a)} ${x} ${y})" fill="${BLEU_CLAIR}" stroke="${BLEU}" stroke-width="5"/>`)
  decor += `<polygon points="${etoile(0, 0, 120, 64, 8)}" fill="${BLEU}"/>`
  decor += khatam(0, 0, 58, `fill="${EMAIL}"`)
  decor += `<circle r="22" fill="${BLEU}"/>`
  decor += couronne(0, 0, 130, 16, (x, y) => `<circle cx="${x}" cy="${y}" r="8" fill="${BLEU}"/>`)
  const corps =
    ombre(800, 850, 400, 60) +
    `<g transform="translate(800 760) scale(1 .5)"><circle cy="36" r="375" fill="#d8ccb2"/><circle r="375" fill="url(#email)"/>${decor}` +
    `<ellipse cx="-140" cy="-170" rx="110" ry="50" fill="#fff" opacity=".45"/></g>`
  return { corps, defs, boite: { cx: 800, cy: 760, l: 820, h: 420 }, detail: { cx: 800, cy: 760, l: 380, h: 240 }, metier: 'argile' }
}

function tajine(deco: boolean): Dessin {
  const defs = deco
    ? `<radialGradient id="terre" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="#fffdf6"/><stop offset="1" stop-color="#e4d8be"/></radialGradient>`
    : `<radialGradient id="terre" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="#e09a6a"/><stop offset=".6" stop-color="#bd5f31"/><stop offset="1" stop-color="#8a3b1a"/></radialGradient>`
  let motif = ''
  if (deco) {
    motif += `<path d="M640 742 Q800 770 960 742" stroke="${BLEU}" stroke-width="12" fill="none"/>`
    for (let i = 0; i < 9; i++) motif += `<path d="M${652 + i * 34} 738 l17 -40 l17 40z" fill="${BLEU}"/>`
    motif += `<path d="M700 560 Q800 586 900 560" stroke="${BLEU}" stroke-width="9" fill="none"/>`
    for (let i = 0; i < 5; i++) motif += `<polygon points="${etoile(738 + i * 31, 640, 13, 6, 8)}" fill="${BLEU_CLAIR}"/>`
    motif += `<path d="M770 470 Q800 478 830 470" stroke="${BLEU}" stroke-width="7" fill="none"/>`
  } else {
    motif += `<path d="M650 740 Q800 768 950 740" stroke="#6e2c10" stroke-width="5" fill="none" opacity=".55"/>`
    motif += `<path d="M720 600 Q800 616 880 600" stroke="#6e2c10" stroke-width="4" fill="none" opacity=".45"/>`
  }
  const bord = deco ? BLEU : '#7a3415'
  const corps =
    ombre(800, 866, 330, 34) +
    `<path d="M520 780 Q800 900 1080 780 L1050 840 Q800 900 550 840Z" fill="url(#terre)" stroke="${bord}" stroke-width="4"/>` +
    `<ellipse cx="800" cy="780" rx="280" ry="50" fill="url(#terre)" stroke="${bord}" stroke-width="6"/>` +
    `<path d="M560 776 C640 700 740 520 770 440 H830 C860 520 960 700 1040 776 Q800 812 560 776Z" fill="url(#terre)"/>` +
    motif +
    `<path d="M772 440 C760 410 770 392 800 388 C830 392 840 410 828 440Z" fill="url(#terre)" stroke="${bord}" stroke-width="4"/>` +
    `<circle cx="800" cy="384" r="14" fill="url(#terre)" stroke="${bord}" stroke-width="4"/>` +
    `<path d="M610 740 C680 680 740 560 770 470" stroke="#fff" stroke-width="12" opacity=".22" fill="none"/>`
  return { corps, defs, boite: { cx: 800, cy: 640, l: 640, h: 560 }, detail: { cx: 800, cy: 680, l: 320, h: 220 }, metier: 'argile' }
}

function jarre(): Dessin {
  const defs = `<radialGradient id="email" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="#fffdf6"/><stop offset="1" stop-color="#ded2b6"/></radialGradient>`
  let decor = ''
  decor += `<path d="M622 560 Q800 590 978 560" stroke="${BLEU}" stroke-width="12" fill="none"/>`
  decor += `<path d="M600 760 Q800 798 1000 760" stroke="${BLEU}" stroke-width="12" fill="none"/>`
  for (let i = 0; i < 6; i++) {
    const x = 650 + i * 60
    decor += `<polygon points="${etoile(x, 660, 30, 15, 8)}" fill="${BLEU}"/>`
    decor += `<circle cx="${x}" cy="660" r="8" fill="${EMAIL}"/>`
  }
  for (let i = 0; i < 10; i++) decor += `<path d="M${636 + i * 36} 586 l18 34 l18 -34z" fill="${BLEU_CLAIR}"/>`
  for (let i = 0; i < 11; i++) decor += `<circle cx="${620 + i * 36}" cy="${790 + Math.sin(i) * 3}" r="7" fill="${BLEU}"/>`
  const corps =
    ombre(800, 868, 250, 30) +
    `<path d="M700 420 C700 470 560 520 560 660 C560 790 660 860 800 862 C940 860 1040 790 1040 660 C1040 520 900 470 900 420Z" fill="url(#email)"/>` +
    `<path d="M690 420 H910 L896 376 H704Z" fill="url(#email)" stroke="${BLEU}" stroke-width="6"/>` +
    `<ellipse cx="800" cy="378" rx="96" ry="16" fill="#ded2b6" stroke="${BLEU}" stroke-width="6"/>` +
    `<path d="M700 450 C640 450 630 520 668 540" stroke="${BLEU}" stroke-width="14" fill="none"/>` +
    `<path d="M900 450 C960 450 970 520 932 540" stroke="${BLEU}" stroke-width="14" fill="none"/>` +
    decor +
    `<path d="M620 620 C630 540 700 500 740 480" stroke="#fff" stroke-width="18" opacity=".35" fill="none"/>`
  return { corps, defs, boite: { cx: 800, cy: 620, l: 620, h: 560 }, detail: { cx: 800, cy: 660, l: 320, h: 220 }, metier: 'argile' }
}

function tapis(ancien: boolean): Dessin {
  const h = alea(ancien ? 29 : 16)
  const laine = ancien ? '#d9c7a0' : '#efe6d2'
  const trait = ancien ? '#7a2e1a' : '#3a2417'
  let poils = ''
  for (let i = 0; i < 260; i++) {
    const x = -480 + h() * 960
    const y = -300 + h() * 600
    poils += `<path d="M${r(x)} ${r(y)} l${r(h() * 8 - 4)} ${r(6 + h() * 8)}" stroke="${ancien ? '#a48b62' : '#cbbd9f'}" stroke-width="3" opacity=".7"/>`
  }
  let losanges = ''
  for (let i = -3; i <= 3; i++) {
    for (let j = -2; j <= 2; j++) {
      const x = i * 140
      const y = j * 120
      losanges += `<polygon points="${pts([[x, y - 60], [x + 70, y], [x, y + 60], [x - 70, y]])}" fill="none" stroke="${trait}" stroke-width="9"/>`
      if ((i + j) % 2 === 0) losanges += `<polygon points="${pts([[x, y - 16], [x + 16, y], [x, y + 16], [x - 16, y]])}" fill="${ancien ? '#a5401f' : trait}"/>`
    }
  }
  let franges = ''
  for (let i = 0; i < 40; i++) {
    const x = -470 + i * 24
    franges += `<path d="M${x} 300 l${r(h() * 6 - 3)} 36" stroke="${laine}" stroke-width="6"/><path d="M${x} -300 l${r(h() * 6 - 3)} -36" stroke="${laine}" stroke-width="6"/>`
  }
  const corps =
    ombre(800, 830, 560, 90) +
    `<g transform="translate(800 760) rotate(-6) scale(1 .42)">` +
    `<rect x="-480" y="-300" width="960" height="600" fill="${laine}"/>` +
    `<clipPath id="tapisClip"><rect x="-480" y="-300" width="960" height="600"/></clipPath>` +
    `<g clip-path="url(#tapisClip)">${losanges}</g>` +
    poils +
    `<rect x="-480" y="-300" width="960" height="600" fill="none" stroke="${trait}" stroke-width="10"/>` +
    franges +
    `</g>`
  return { corps, defs: '', boite: { cx: 800, cy: 760, l: 900, h: 480 }, detail: { cx: 800, cy: 760, l: 360, h: 220 }, metier: 'laine' }
}

function coussin(brocart: boolean): Dessin {
  const fond = brocart ? ['#7a1f2b', '#a5401f', '#6e1a24'] : ['#0b4a39', '#16785c', '#0f5b46']
  const defs = degrade('soie', [fond[0], fond[1], fond[2], fond[1], fond[0]], 1, 0.2)
  let motif = ''
  if (brocart) {
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 3; j++) {
        const x = 630 + i * 113
        const y = 570 + j * 100
        motif += `<polygon points="${etoile(x, y, 30, 14, 8)}" fill="#e2a42b"/>`
        motif += `<circle cx="${x}" cy="${y}" r="7" fill="#7a1f2b"/>`
      }
  } else {
    motif += khatam(800, 670, 120, `fill="none" stroke="#e2a42b" stroke-width="9"`)
    motif += `<polygon points="${etoile(800, 670, 70, 36, 8)}" fill="#e2a42b"/>`
    motif += `<circle cx="800" cy="670" r="16" fill="#0f5b46"/>`
    motif += couronne(800, 670, 175, 16, (x, y) => `<circle cx="${x}" cy="${y}" r="6" fill="#f4ecdd" opacity=".85"/>`)
  }
  const pompon = (x: number, y: number) => `<path d="M${x} ${y} l-14 46 h28z" fill="#e2a42b"/><circle cx="${x}" cy="${y}" r="9" fill="#e2a42b"/>`
  const corps =
    ombre(800, 860, 300, 36) +
    `<path d="M560 460 Q800 430 1040 460 Q1070 670 1040 880 Q800 850 560 880 Q530 670 560 460Z" fill="url(#soie)"/>` +
    `<path d="M560 460 Q800 430 1040 460 Q1070 670 1040 880 Q800 850 560 880 Q530 670 560 460Z" fill="none" stroke="#e2a42b" stroke-width="6"/>` +
    motif +
    [0, 1, 2, 3, 4, 5].map((i) => `<path d="M${600 + i * 80} 470 C${620 + i * 80} 600 ${590 + i * 80} 740 ${610 + i * 80} 870" stroke="#fff" stroke-width="10" opacity=".07" fill="none"/>`).join('') +
    pompon(560, 460) +
    pompon(1040, 460) +
    pompon(560, 880) +
    pompon(1040, 880)
  return { corps, defs, boite: { cx: 800, cy: 670, l: 600, h: 520 }, detail: { cx: 800, cy: 670, l: 300, h: 220 }, metier: brocart ? 'boutique' : 'laine' }
}

function echarpe(): Dessin {
  const defs = degrade('soie', ['#5e1a20', '#8e2633', '#a5401f', '#7a1f2b'], 1, 0.3)
  let bandes = ''
  for (let i = 0; i < 5; i++) {
    const y = 560 + i * 60
    bandes += `<path d="M520 ${y} C700 ${y - 40} 900 ${y + 40} 1080 ${y}" stroke="#e2a42b" stroke-width="10" fill="none"/>`
    for (let k = 0; k < 6; k++) bandes += `<polygon points="${etoile(560 + k * 96, y + 26 + Math.sin(k) * 10, 12, 5, 8)}" fill="#e2a42b" opacity=".9"/>`
  }
  const corps =
    ombre(800, 860, 340, 34) +
    `<path d="M500 540 C700 470 900 610 1100 540 L1100 820 C900 880 700 760 500 830Z" fill="url(#soie)"/>` +
    bandes +
    Array.from({ length: 24 }, (_, i) => `<path d="M${506 + i * 25} ${832 - (i % 2) * 4} l0 40" stroke="#e2a42b" stroke-width="5"/>`).join('')
  return { corps, defs, boite: { cx: 800, cy: 680, l: 700, h: 460 }, detail: { cx: 800, cy: 650, l: 300, h: 200 }, metier: 'laine' }
}

function babouches(brodees: boolean): Dessin {
  const cuir = brodees ? ['#0b4a39', '#16785c'] : ['#c8901c', '#f0c447']
  const defs = degrade('cuir', [cuir[0], cuir[1], cuir[0]], 1, 1)
  const chaussure = (dx: number, a: number) => {
    let broderie = ''
    if (brodees) {
      broderie = `<path d="M-40 -60 Q0 -120 40 -60" stroke="#e2a42b" stroke-width="7" fill="none"/>` +
        [-30, -10, 10, 30].map((x) => `<polygon points="${etoile(x, -30, 10, 4, 8)}" fill="#e2a42b"/>`).join('') +
        `<path d="M-50 -10 Q0 10 50 -10" stroke="#e2a42b" stroke-width="5" fill="none" stroke-dasharray="8 6"/>`
    }
    return (
      `<g transform="translate(${dx} 700) rotate(${a})">` +
      `<path d="M0 -230 C60 -170 80 -40 76 80 C74 150 40 190 0 190 C-40 190 -74 150 -76 80 C-80 -40 -60 -170 0 -230Z" fill="url(#cuir)" stroke="#5a3a08" stroke-width="5"/>` +
      `<path d="M-62 20 C-60 120 -30 160 0 160 C30 160 60 120 62 20 Q0 40 -62 20Z" fill="#f4ecdd" opacity=".9"/>` +
      `<path d="M-62 20 Q0 40 62 20" stroke="#5a3a08" stroke-width="5" fill="none"/>` +
      broderie +
      `<path d="M0 -200 C40 -150 56 -60 54 10" stroke="#fff" stroke-width="10" opacity=".25" fill="none"/>` +
      `</g>`
    )
  }
  const corps = ombre(800, 860, 300, 40) + `<g transform="translate(0 -40) scale(1 .9)">${chaussure(680, -8)}${chaussure(920, 8)}</g>`
  return { corps, defs, boite: { cx: 800, cy: 640, l: 560, h: 560 }, detail: { cx: 680, cy: 560, l: 240, h: 180 }, metier: brodees ? 'boutique' : 'cuir' }
}

function plateauThe(): Dessin {
  const base = plateau('laiton', 'entrelacs')
  let verres = ''
  const places: Array<[number, number]> = [
    [640, 700], [760, 680], [880, 690], [990, 715], [700, 780], [880, 790],
  ]
  for (const [x, y] of places) {
    verres +=
      `<path d="M${x - 30} ${y - 110} L${x - 22} ${y} H${x + 22} L${x + 30} ${y - 110}Z" fill="#8fb38a" opacity=".55" stroke="#c49a35" stroke-width="3"/>` +
      `<path d="M${x - 26} ${y - 70} L${x - 22} ${y} H${x + 22} L${x + 26} ${y - 70}Z" fill="#7a5a17" opacity=".55"/>` +
      `<path d="M${x - 28} ${y - 92} H${x + 28}" stroke="#e2a42b" stroke-width="7"/>` +
      `<path d="M${x - 18} ${y - 104} L${x - 14} ${y - 10}" stroke="#fff" stroke-width="5" opacity=".5"/>`
  }
  return { ...base, corps: base.corps + verres, boite: { cx: 800, cy: 720, l: 820, h: 460 }, metier: 'boutique' }
}

function bol(): Dessin {
  const defs = `<radialGradient id="email" cx="40%" cy="35%" r="80%"><stop offset="0" stop-color="#fffdf6"/><stop offset="1" stop-color="#ded2b6"/></radialGradient>`
  let decor = ''
  for (let i = 0; i < 7; i++) decor += `<path d="M${580 + i * 64} 690 l32 52 l32 -52z" fill="${BLEU}"/>`
  decor += `<path d="M560 680 Q800 712 1040 680" stroke="${BLEU}" stroke-width="12" fill="none"/>`
  for (let i = 0; i < 10; i++) decor += `<circle cx="${610 + i * 42}" cy="780" r="7" fill="${BLEU_CLAIR}"/>`
  const corps =
    ombre(800, 866, 230, 30) +
    `<path d="M540 640 C540 790 660 850 800 852 C940 850 1060 790 1060 640Z" fill="url(#email)"/>` +
    decor +
    `<ellipse cx="800" cy="640" rx="260" ry="62" fill="#e9e0cc" stroke="${BLEU}" stroke-width="10"/>` +
    `<ellipse cx="800" cy="650" rx="220" ry="44" fill="#d8ccb2"/>` +
    `<g transform="translate(800 652) scale(1 .2)"><polygon points="${etoile(0, 0, 150, 80, 8)}" fill="${BLEU}"/>${khatam(0, 0, 70, `fill="${EMAIL}"`)}</g>` +
    `<path d="M720 846 H880 L870 866 H730Z" fill="#d8ccb2"/>` +
    `<path d="M600 700 C620 770 680 810 740 826" stroke="#fff" stroke-width="16" opacity=".35" fill="none"/>`
  return { corps, defs, boite: { cx: 800, cy: 730, l: 620, h: 360 }, detail: { cx: 800, cy: 700, l: 300, h: 200 }, metier: 'boutique' }
}

function dessin(p: PhotoFictive): Dessin {
  const v = VARIANTES[p.piece]
  switch (p.sujet) {
    case 'plateau':
      return plateau('cuivre', 'rosace', v === 'ancien')
    case 'plateau_laiton':
      return plateau('laiton', 'entrelacs')
    case 'lanterne':
      return lanterne(v === 'laiton_sombre' ? 'laiton_sombre' : 'laiton', ['#ffd98a', '#f6b04a', '#ffe9b0'])
    case 'lanterne_fer':
      return lanterne('fer', ['#c0392b', '#1f4e96', '#0f5b46', '#e2a42b'])
    case 'theiere':
      return theiere()
    case 'seau':
      return seau()
    case 'pouf':
      return pouf()
    case 'sacoche':
      return sacoche()
    case 'porte_documents':
      return porteDocuments()
    case 'ceinture':
      return ceinture()
    case 'coffret':
      return coffret()
    case 'miroir':
      return miroir()
    case 'table':
      return table()
    case 'plat':
      return plat()
    case 'tajine':
      return tajine(false)
    case 'tajine_deco':
      return tajine(true)
    case 'jarre':
      return jarre()
    case 'tapis':
      return tapis(v === 'ancien')
    case 'coussin':
      return coussin(v === 'brocart')
    case 'echarpe':
      return echarpe()
    case 'babouches':
      return babouches(false)
    case 'babouches_brodees':
      return babouches(true)
    case 'plateau_the':
      return plateauThe()
    case 'bol':
      return bol()
  }
}

/** Outils posés sur l'établi (vue « atelier »), selon le métier. */
function outils(metier: Dessin['metier']): string {
  switch (metier) {
    case 'metal':
      return (
        `<g transform="translate(250 930) rotate(-18)"><rect x="-10" y="-150" width="20" height="210" rx="6" fill="#8b5a32"/><rect x="-60" y="-178" width="120" height="44" rx="10" fill="#4a4a52"/></g>` +
        `<g transform="translate(1340 960) rotate(24)"><rect x="-8" y="-120" width="16" height="170" rx="4" fill="#6a6a73"/><path d="M-8 50 h16 l-8 26z" fill="#6a6a73"/></g>` +
        `<ellipse cx="1320" cy="820" rx="130" ry="26" fill="#c0672f" opacity=".85"/>`
      )
    case 'cuir':
      return (
        `<path d="M180 900 C260 860 360 880 420 930 C360 960 260 970 180 900Z" fill="#a5582a"/>` +
        `<path d="M1260 940 C1330 900 1420 910 1470 960 C1410 990 1320 990 1260 940Z" fill="#0f5b46" opacity=".85"/>` +
        `<g transform="translate(1300 860) rotate(-30)"><rect x="-6" y="-90" width="12" height="120" rx="4" fill="#8b5a32"/><path d="M-3 30 h6 l-3 40z" fill="#6a6a73"/></g>`
      )
    case 'bois':
      return (
        `<path d="M160 930 q40 -40 80 0 q-40 20 -80 0z M260 960 q40 -30 70 0 q-35 18 -70 0z M1290 940 q50 -36 90 0 q-45 22 -90 0z" fill="#d7a06a"/>` +
        `<g transform="translate(1380 930) rotate(20)"><rect x="-10" y="-110" width="20" height="120" rx="6" fill="#8b5a32"/><rect x="-7" y="10" width="14" height="70" fill="#6a6a73"/></g>` +
        `<rect x="120" y="780" width="300" height="60" rx="6" fill="#a06d40"/>`
      )
    case 'argile':
      return (
        `<path d="M170 860 C170 930 330 930 330 860Z" fill="#c97b4f"/><ellipse cx="250" cy="860" rx="80" ry="16" fill="#a95d36"/>` +
        `<path d="M200 800 C200 850 300 850 300 800Z" fill="#d38a5e"/><ellipse cx="250" cy="800" rx="50" ry="10" fill="#a95d36"/>` +
        `<rect x="1280" y="860" width="200" height="34" rx="8" fill="#e9e0cc" stroke="#1f4e96" stroke-width="5"/>`
      )
    case 'laine':
      return (
        `<circle cx="230" cy="890" r="58" fill="#efe6d2"/><path d="M190 870 q40 30 80 0 M186 900 q44 26 88 0" stroke="#cbbd9f" stroke-width="5" fill="none"/>` +
        `<circle cx="340" cy="920" r="44" fill="#a5401f"/><path d="M310 910 q30 22 60 0" stroke="#7a2e1a" stroke-width="5" fill="none"/>` +
        `<path d="M1250 900 L1470 880 L1480 900 L1260 924Z" fill="#a06d40"/>`
      )
    case 'boutique':
      return (
        `<rect x="80" y="420" width="380" height="16" fill="#6e4424"/><rect x="1140" y="420" width="380" height="16" fill="#6e4424"/>` +
        `<path d="M150 420 c0 -60 60 -60 60 0z M260 420 c0 -90 80 -90 80 0z" fill="#1f4e96" opacity=".8"/>` +
        `<path d="M1200 420 l30 -80 l30 80z M1320 420 c0 -70 70 -70 70 0z" fill="#c49a35" opacity=".85"/>`
      )
  }
}

/** Le cadrage d'une photo dans la scène : [x, y, largeur, hauteur]. */
function cadrage(d: Dessin, p: PhotoFictive, fichier: Fichier): [number, number, number, number] {
  const borne = (x: number, y: number, l: number, h: number): [number, number, number, number] => {
    const L = Math.min(l, 1600)
    const H = Math.min(h, 1200)
    return [r(Math.min(Math.max(x, 0), 1600 - L)), r(Math.min(Math.max(y, 0), 1200 - H)), r(L), r(H)]
  }
  if (p.carre) {
    const c = Math.max(d.boite.l, d.boite.h) * 1.08
    return borne(d.boite.cx - c / 2, d.boite.cy - c / 2, c, c)
  }
  if (p.vue === 'detail') {
    const b = d.detail
    if (fichier === 'origine') {
      const l = Math.max(b.l * 1.7, b.h * 1.7 * (4 / 3))
      return borne(b.cx - l / 2, b.cy - ((l * 3) / 4) / 2, l, (l * 3) / 4)
    }
    const h = Math.max(b.h * 1.2, b.l * 1.2 * (4 / 3))
    return borne(b.cx - ((h * 3) / 4) / 2, b.cy - h / 2, (h * 3) / 4, h)
  }
  if (fichier === 'origine') return [0, 0, 1600, 1200]
  // Optimisée : recadrage 3:4 autour de l'objet (plus large pour la vue « atelier »).
  const marge = p.vue === 'atelier' ? 1.5 : 1.16
  let h = Math.max(d.boite.h * marge, d.boite.l * marge * (4 / 3))
  h = Math.min(h, 1200)
  return borne(d.boite.cx - ((h * 3) / 4) / 2, d.boite.cy - h / 2, (h * 3) / 4, h)
}

/** Le SVG d'un fichier d'une photo fictive. */
export function svgPhoto(p: PhotoFictive, fichier: Fichier): string {
  const d = dessin(p)
  const { largeur, hauteur } = taillePhoto(p, fichier)
  const [x, y, l, h] = cadrage(d, p, fichier)
  const objet = p.vue === 'dos' ? `<g transform="translate(1600 0) scale(-1 1)">${d.corps}</g>` : d.corps
  const atelier = p.vue === 'atelier' ? outils(d.metier) : ''
  // L'original : la lumière de l'atelier, chaude et un peu sombre ; la copie : éclaircie.
  const lumiere =
    fichier === 'origine'
      ? `<rect width="1600" height="1200" fill="#2b1a10" opacity=".2"/><rect width="1600" height="1200" fill="url(#vignettage)"/>`
      : `<rect width="1600" height="1200" fill="#fffaf0" opacity=".06"/>`
  const mur =
    p.vue === 'atelier'
      ? `<rect width="1600" height="840" fill="url(#murAtelier)"/><path d="M0 300 H1600 M0 560 H1600" stroke="#cdb894" stroke-width="3" opacity=".5"/>`
      : `<rect width="1600" height="840" fill="url(#mur)"/>`
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${largeur}" height="${hauteur}" viewBox="${x} ${y} ${l} ${h}" preserveAspectRatio="xMidYMid slice">` +
    `<defs>` +
    `<radialGradient id="mur" cx="50%" cy="40%" r="80%"><stop offset="0" stop-color="#fbf6ec"/><stop offset="1" stop-color="#e2d0b0"/></radialGradient>` +
    `<radialGradient id="murAtelier" cx="50%" cy="30%" r="90%"><stop offset="0" stop-color="#efe2c8"/><stop offset="1" stop-color="#c9b28a"/></radialGradient>` +
    degrade('table', ['#b8875a', '#8a5c37', '#6e4628'], 0, 1) +
    `<radialGradient id="vignettage" cx="50%" cy="50%" r="75%"><stop offset=".55" stop-color="#2b1a10" stop-opacity="0"/><stop offset="1" stop-color="#2b1a10" stop-opacity=".45"/></radialGradient>` +
    `<filter id="flou" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="16"/></filter>` +
    d.defs +
    `</defs>` +
    mur +
    `<rect y="840" width="1600" height="360" fill="url(#table)"/>` +
    `<path d="M0 840 H1600" stroke="#5c3a22" stroke-width="6" opacity=".6"/>` +
    atelier +
    objet +
    lumiere +
    `</svg>`
  )
}
