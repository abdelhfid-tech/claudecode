/**
 * Zellige de Fès : les motifs du décor, construits à la règle et au compas (BM-01, charte).
 *
 * Tout est calculé ici, sans image et sans copie d'une œuvre : des polygones réguliers,
 * leurs milieux de côtés, des droites qui se coupent. C'est la géométrie fassie, de
 * symétrie d'ordre 8 :
 *
 * - `khatam`          : pavage d'étoiles à huit branches et de croix, rubans entrelacés (marges, cadres) ;
 * - `rosaces`         : la même géométrie en bande, une rosace par tuile (frise sous l'en-tête) ;
 * - `tresse`          : bordure, deux rubans en chevrons qui se croisent (au-dessus de la navigation) ;
 * - `chevrons`        : dents de scie, la bande la plus fine et la plus sobre (console) ;
 * - `medaillon`       : le sceau (deux carrés entrelacés) autour d'une rosace (attente) ;
 * - `medaillon-table` : le même, avec une table de chaux au centre pour poser une icône (écran vide) ;
 * - `sceau`           : le sceau seul, dessiné gros, lisible dès 16 px (chargement, favicon, icônes).
 *
 * Le dessin d'un ruban : sa ligne médiane est tracée deux fois, d'abord large en couleur de
 * joint, puis plus étroite en couleur de ruban ; il reste un joint fin de chaque côté.
 * À chaque croisement, un court morceau du brin « dessus » est retracé par-dessus l'autre :
 * c'est l'entrelacs (dessus, dessous, dessus… le long de chaque brin).
 *
 * Un motif est une liste de calques ; chaque calque a un rôle (fond, étoile, ruban, joint…)
 * et chaque rôle une couleur, prise dans la palette de la charte et nulle part ailleurs.
 * Le même calcul sert aux fonds CSS (`src/zellige.css`, généré par `npm run zellige`), au
 * favicon, aux icônes et à l'écran d'attente. Mode d'emploi : docs/charte-zellige.md.
 *
 * Ce fichier ne dépend de rien (ni React ni Vite) : `scripts/zellige.mjs` l'importe tel quel.
 */

// ---------------------------------------------------------------------------
// Palette : les six couleurs de la charte (les mêmes que `@theme` dans src/index.css ;
// un test vérifie qu'elles sont identiques).
// ---------------------------------------------------------------------------

export const PALETTE = {
  bois: '#3a2417',
  chaux: '#f4ecdd',
  zellige: '#0f5b46',
  fes: '#1f4e96',
  safran: '#e2a42b',
  brique: '#a5401f',
} as const

export type CouleurCharte = keyof typeof PALETTE

// ---------------------------------------------------------------------------
// Géométrie plane : la règle (droites) et le compas (cercles).
// ---------------------------------------------------------------------------

export type Pt = readonly [number, number]

const DEG = Math.PI / 180
const O: Pt = [0, 0]

const plus = (a: Pt, b: Pt): Pt => [a[0] + b[0], a[1] + b[1]]
const moins = (a: Pt, b: Pt): Pt => [a[0] - b[0], a[1] - b[1]]
const fois = (a: Pt, k: number): Pt => [a[0] * k, a[1] * k]
const longueur = (a: Pt) => Math.hypot(a[0], a[1])
const unitaire = (a: Pt): Pt => fois(a, 1 / longueur(a))
const scalaire = (a: Pt, b: Pt) => a[0] * b[0] + a[1] * b[1]
const vectoriel = (a: Pt, b: Pt) => a[0] * b[1] - a[1] * b[0]

/** Le compas : point à la distance `r` du centre `c`, dans la direction `deg` (degrés). */
function polaire(c: Pt, r: number, deg: number): Pt {
  return [c[0] + r * Math.cos(deg * DEG), c[1] + r * Math.sin(deg * DEG)]
}

/** La règle : intersection des segments [a, b] et [c, d], ou `null`. */
function croisement(a: Pt, b: Pt, c: Pt, d: Pt): Pt | null {
  const r = moins(b, a)
  const s = moins(d, c)
  const det = vectoriel(r, s)
  if (Math.abs(det) < 1e-12) return null
  const t = vectoriel(moins(c, a), s) / det
  const u = vectoriel(moins(c, a), r) / det
  const e = 1e-9
  return t > e && t < 1 - e && u > e && u < 1 - e ? plus(a, fois(r, t)) : null
}

/**
 * Polygone régulier à `n` côtés : centre, apothème (distance du centre au milieu d'un
 * côté) et direction de la normale du côté 0 (`phi0`, en degrés).
 */
export interface Polygone {
  c: Pt
  n: number
  apotheme: number
  phi0: number
}

const sommet = (p: Polygone, i: number): Pt =>
  polaire(p.c, p.apotheme / Math.cos(Math.PI / p.n), p.phi0 + (i + 0.5) * (360 / p.n))

const milieu = (p: Polygone, i: number): Pt => polaire(p.c, p.apotheme, p.phi0 + i * (360 / p.n))

const contour = (p: Polygone): Pt[] => Array.from({ length: p.n }, (_, i) => sommet(p, i))

/**
 * Méthode des « polygones en contact » (Hankin) : de chaque milieu de côté partent deux
 * droites, écartées de α de la normale. Avec α = 22,5°, la moitié de l'angle au centre de
 * l'octogone, l'étoile a des pointes de 45° : l'étoile fine des zelliges de Fès.
 */
const ALPHA = 22.5

/**
 * Point P_i où se rencontrent la droite partie du milieu i et celle partie du milieu i+1 :
 * sur la bissectrice du sommet i, à apothème × sin α / sin(α + 180°/n) du centre (loi des
 * sinus dans le triangle centre, milieu, P).
 */
function pointP(p: Polygone, i: number, alpha = ALPHA): Pt {
  const r = (p.apotheme * Math.sin(alpha * DEG)) / Math.sin((alpha + 180 / p.n) * DEG)
  return polaire(p.c, r, p.phi0 + (i + 0.5) * (360 / p.n))
}

/** Étoile d'Hankin : M0, P0, M1, P1… (pointes aux milieux des côtés). */
function etoile(p: Polygone, alpha = ALPHA): Pt[] {
  const pts: Pt[] = []
  for (let i = 0; i < p.n; i++) pts.push(milieu(p, i), pointP(p, i, alpha))
  return pts
}

/** Étoile {8/2} : deux carrés superposés, le khatam proprement dit (rayon des pointes `r`). */
function khatam8(c: Pt, r: number, rot = 0): Pt[] {
  const creux = (r * Math.cos(45 * DEG)) / Math.cos(22.5 * DEG)
  const pts: Pt[] = []
  for (let i = 0; i < 8; i++) pts.push(polaire(c, r, rot + i * 45), polaire(c, creux, rot + i * 45 + 22.5))
  return pts
}

// ---------------------------------------------------------------------------
// Réseau de rubans : lignes médianes, croisements, brin du dessus.
// ---------------------------------------------------------------------------

/** Brin : polyligne ; `ferme` s'il revient à son départ (le tracé se referme en onglet). */
export interface Brin {
  pts: Pt[]
  ferme: boolean
}

/** Croisement : point, direction du brin du dessus, angle entre les deux brins (radians). */
export interface Croisement {
  m: Pt
  u: Pt
  angle: number
}

export interface Reseau {
  brins: Brin[]
  croisements: Croisement[]
}

/** Clé d'un point, arrondie ; `+ 0` efface le zéro négatif (cos 270° = -0,000…). */
const cle = (p: Pt) => p.map((x) => (Math.round(x * 1e4) / 1e4 + 0).toFixed(4)).join(',')

/** Enchaîne des segments qui partagent leurs extrémités en brins continus. */
function enchainer(segments: [Pt, Pt][]): Brin[] {
  const parPoint = new Map<string, number[]>()
  segments.forEach(([a, b], i) => {
    for (const p of [a, b]) parPoint.set(cle(p), [...(parPoint.get(cle(p)) ?? []), i])
  })
  const vu = new Set<number>()
  const suivant = (p: Pt, depuis: number) => (parPoint.get(cle(p)) ?? []).find((k) => k !== depuis && !vu.has(k))
  const brins: Brin[] = []
  for (let i = 0; i < segments.length; i++) {
    if (vu.has(i)) continue
    vu.add(i)
    const pts: Pt[] = [...segments[i]]
    // vers l'avant
    for (let k = suivant(pts[pts.length - 1], i), prec = i; k !== undefined; ) {
      vu.add(k)
      const [a, b] = segments[k]
      const bout = cle(a) === cle(pts[pts.length - 1]) ? b : a
      pts.push(bout)
      prec = k
      k = suivant(bout, prec)
    }
    // vers l'arrière
    for (let k = suivant(pts[0], i), prec = i; k !== undefined; ) {
      vu.add(k)
      const [a, b] = segments[k]
      const bout = cle(a) === cle(pts[0]) ? b : a
      pts.unshift(bout)
      prec = k
      k = suivant(bout, prec)
    }
    const ferme = pts.length > 3 && cle(pts[0]) === cle(pts[pts.length - 1])
    brins.push({ pts: ferme ? pts.slice(0, -1) : pts, ferme })
  }
  return brins
}

/**
 * Réseau d'Hankin sur un pavage de polygones : à chaque milieu partagé par deux tuiles A et
 * B, deux droites se croisent, P_A(i) → P_B(j) et P_A(i-1) → P_B(j-1). La première passe
 * dessus ; le long d'un brin, on rencontre tour à tour l'une et l'autre : l'entrelacs
 * alterne de lui-même, sur tout le pavage.
 */
function hankin(tuiles: Polygone[], alpha = ALPHA): Reseau {
  const parMilieu = new Map<string, { t: Polygone; i: number }[]>()
  for (const t of tuiles)
    for (let i = 0; i < t.n; i++) {
      const k = cle(milieu(t, i))
      parMilieu.set(k, [...(parMilieu.get(k) ?? []), { t, i }])
    }
  const segments: [Pt, Pt][] = []
  const croisements: Croisement[] = []
  for (const paire of parMilieu.values()) {
    if (paire.length !== 2) continue
    const [A, B] = paire
    const dessus: [Pt, Pt] = [pointP(A.t, A.i, alpha), pointP(B.t, B.i, alpha)]
    const dessous: [Pt, Pt] = [pointP(A.t, A.i - 1, alpha), pointP(B.t, B.i - 1, alpha)]
    segments.push(dessus, dessous)
    const u = unitaire(moins(dessus[1], dessus[0]))
    const v = unitaire(moins(dessous[1], dessous[0]))
    croisements.push({ m: milieu(A.t, A.i), u, angle: Math.acos(Math.min(1, Math.abs(scalaire(u, v)))) })
  }
  return { brins: enchainer(segments), croisements }
}

// ---------------------------------------------------------------------------
// Écriture SVG compacte : une décimale, séparateurs au plus court.
// ---------------------------------------------------------------------------

function nombre(x: number): string {
  const v = Math.round(x * 10) / 10
  if (v === 0) return '0'
  return v
    .toFixed(1)
    .replace(/\.0$/, '')
    .replace(/^(-?)0\./, '$1.')
}

function suite(xs: number[]): string {
  let out = ''
  let dernier = ''
  for (const x of xs) {
    const s = nombre(x)
    // « 3.5 .2 » s'écrit « 3.5.2 » ; « 3 -2 » s'écrit « 3-2 »
    const colle = s.startsWith('-') || (s.startsWith('.') && dernier.includes('.'))
    out += (out && !colle ? ' ' : '') + s
    dernier = s
  }
  return out
}

type Cadre = readonly [number, number, number, number]

/** Vrai si la forme touche le cadre élargi de `marge` (le reste serait coupé : inutile). */
function touche(pts: readonly Pt[], [x0, y0, l, h]: Cadre, marge: number): boolean {
  const xs = pts.map((p) => p[0])
  const ys = pts.map((p) => p[1])
  return (
    Math.max(...xs) > x0 - marge &&
    Math.min(...xs) < x0 + l + marge &&
    Math.max(...ys) > y0 - marge &&
    Math.min(...ys) < y0 + h + marge
  )
}

/** Polygones fermés (remplissage), à l'échelle `k`, limités au cadre. */
function polygones(polys: readonly (readonly Pt[])[], k: number, cadre?: Cadre): string {
  return polys
    .filter((p) => !cadre || touche(p, cadre, 0))
    .map((p) => `M${suite(p.flatMap((q) => [q[0] * k, q[1] * k]))}z`)
    .join('')
}

/** Brins (traits), à l'échelle `k`, limités au cadre élargi de `marge`. */
function brins(bs: readonly Brin[], k: number, cadre?: Cadre, marge = 0): string {
  return bs
    .filter((b) => !cadre || touche(b.pts, cadre, marge))
    .map((b) => `M${suite(b.pts.flatMap((q) => [q[0] * k, q[1] * k]))}${b.ferme ? 'z' : ''}`)
    .join('')
}

const rectangle = (x: number, y: number, l: number, h: number) =>
  `M${suite([x, y])}h${nombre(l)}v${nombre(h)}h${nombre(-l)}z`

// ---------------------------------------------------------------------------
// Motifs.
// ---------------------------------------------------------------------------

export const MOTIFS = ['khatam', 'rosaces', 'tresse', 'chevrons', 'medaillon', 'medaillon-table', 'sceau'] as const

export type NomMotif = (typeof MOTIFS)[number]

/** Rôles des calques ; chacun reçoit une couleur de la charte. */
export type Role = 'fond' | 'etoile' | 'petale' | 'pointe' | 'croix' | 'centre' | 'ruban' | 'joint'

export type Couleurs = Partial<Record<Role, CouleurCharte>>

export interface Calque {
  role: Role
  /** Chemin SVG. */
  d: string
  /** Trait de cette largeur (unités du motif) ; sinon, remplissage. */
  trait?: number
}

export interface Motif {
  nom: NomMotif
  /** Cadre de la tuile : x, y, largeur, hauteur. */
  vue: Cadre
  calques: Calque[]
  /** Couleurs par défaut des rôles. */
  couleurs: Couleurs
  /** Tuile répétée dans les deux sens, en bande, ou motif isolé. */
  repete: 'xy' | 'x' | 'non'
}

/**
 * Les calques d'un réseau de rubans : brins (joint large, puis ruban), puis, à chaque
 * croisement, le brin du dessus retracé sur une courte longueur.
 * `l` : largeur du ruban ; `j` : largeur d'un joint (de chaque côté).
 */
function rubans(r: Reseau, k: number, l: number, j: number, cadre?: Cadre): Calque[] {
  const marge = l + 2 * j
  const proches = r.croisements.filter((c) => !cadre || touche([c.m], cadre, 2 * marge))
  // Morceau du brin du dessus : assez long pour couvrir le brin du dessous, joints compris,
  // quel que soit l'angle. Le ruban dépasse un peu son joint, pour ne pas laisser de trace
  // d'anticrénelage au bout du morceau.
  const morceau = (c: Croisement, plus_: number): Brin => {
    const d = ((l / 2 + j) / Math.sin(c.angle)) * 1.25 + j + plus_
    return { pts: [plus(c.m, fois(c.u, -d)), plus(c.m, fois(c.u, d))], ferme: false }
  }
  return [
    { role: 'joint', d: brins(r.brins, k, cadre, marge), trait: (l + 2 * j) * k },
    { role: 'ruban', d: brins(r.brins, k, cadre, marge), trait: l * k },
    { role: 'joint', d: brins(proches.map((c) => morceau(c, 0)), k), trait: (l + 2 * j) * k },
    { role: 'ruban', d: brins(proches.map((c) => morceau(c, j)), k), trait: l * k },
  ]
}

/** Pièces posées sur un fond (cœurs d'étoiles) : remplissage, puis un joint tout autour. */
function pieces(role: Role, polys: Pt[][], k: number, j: number, cadre?: Cadre): Calque[] {
  const d = polygones(polys, k, cadre)
  return [
    { role, d },
    { role: 'joint', d, trait: j * k },
  ]
}

/** Pavage 4.8.8 : octogones aux points (2i, 2j), carrés aux points (2i+1, 2j+1), apothèmes de côtés égaux. */
function pavage488(imin: number, imax: number, jmin: number, jmax: number): Polygone[] {
  const aCarre = Math.tan(22.5 * DEG)
  const t: Polygone[] = []
  for (let i = imin; i <= imax; i++)
    for (let j = jmin; j <= jmax; j++) {
      t.push({ c: [2 * i, 2 * j], n: 8, apotheme: 1, phi0: 0 })
      t.push({ c: [2 * i + 1, 2 * j + 1], n: 4, apotheme: aCarre, phi0: 45 })
    }
  return t
}

/**
 * Khatam : le pavage 4.8.8 (octogones et carrés) transformé par Hankin. Dans chaque octogone
 * naît une étoile à huit branches, avec un petit khatam au cœur ; dans chaque carré, une
 * étoile à quatre branches (la croix) ; autour de chaque sommet du pavage, une pièce de
 * fond. Les rubans se croisent au milieu des côtés, tour à tour dessus et dessous.
 * Tuile carrée de 2 × 2 : une étoile au centre, un quart de croix à chaque coin.
 */
function khatam(): Motif {
  const K = 50 // 2 unités → 100 : la tuile fait 100 × 100
  const cadre: Cadre = [-1, -1, 2, 2]
  const tuiles = pavage488(-1, 1, -1, 1)
  const reseau = hankin(tuiles)
  const etoiles = tuiles.filter((t) => t.n === 8).map((t) => etoile(t))
  const croix = tuiles.filter((t) => t.n === 4).map((t) => etoile(t))
  const coeurs = tuiles.filter((t) => t.n === 8).map((t) => khatam8(t.c, 0.2, 22.5))
  const c: Cadre = [-K, -K, 2 * K, 2 * K]
  return {
    nom: 'khatam',
    vue: c,
    repete: 'xy',
    couleurs: { fond: 'zellige', etoile: 'fes', croix: 'safran', centre: 'chaux', ruban: 'chaux', joint: 'bois' },
    calques: [
      { role: 'fond', d: rectangle(-K, -K, 2 * K, 2 * K) },
      { role: 'etoile', d: polygones(etoiles, K, cadre) },
      { role: 'croix', d: polygones(croix, K, cadre) },
      ...pieces('centre', coeurs, K, 0.022, cadre),
      ...rubans(reseau, K, 0.085, 0.022, cadre),
    ],
  }
}

/**
 * Rosaces : une rangée du même pavage, bordée de deux filets. Une rosace par tuile (une
 * étoile et ses huit pièces de fond), des demi-croix contre les filets. La bande est
 * symétrique : elle se lit de gauche à droite comme de droite à gauche.
 */
function rosaces(): Motif {
  const K = 20 // tuile de 40 × 48 : à 24 px de haut, 20 px de large, sans demi-pixel
  const l = 0.14 // ruban
  const j = 0.05 // joint
  const bord = 1 // les filets passent par le milieu des croix
  const H = 1.2 // demi-hauteur de la tuile : au-delà des filets, un liseré de bois
  const tuiles = pavage488(-1, 1, -1, 1)
  const reseau = hankin(tuiles)
  const cadre: Cadre = [-1, -H, 2, 2 * H]
  const filets: Brin[] = [-bord, bord].map((y) => ({ pts: [[-2, y] as Pt, [2, y] as Pt], ferme: false }))
  const dehors = bord + l / 2 + j
  const lisere = (y0: number, y1: number): Pt[] => [
    [-2, y0],
    [2, y0],
    [2, y1],
    [-2, y1],
  ]
  const etoiles = tuiles.filter((t) => t.n === 8 && t.c[1] === 0).map((t) => etoile(t))
  const croix = tuiles.filter((t) => t.n === 4).map((t) => etoile(t))
  const coeurs = tuiles.filter((t) => t.n === 8 && t.c[1] === 0).map((t) => khatam8(t.c, 0.24, 22.5))
  return {
    nom: 'rosaces',
    vue: [cadre[0] * K, cadre[1] * K, cadre[2] * K, cadre[3] * K],
    repete: 'x',
    couleurs: { fond: 'zellige', etoile: 'safran', croix: 'fes', centre: 'chaux', ruban: 'chaux', joint: 'bois' },
    calques: [
      { role: 'fond', d: rectangle(cadre[0] * K, cadre[1] * K, cadre[2] * K, cadre[3] * K) },
      { role: 'etoile', d: polygones(etoiles, K, cadre) },
      { role: 'croix', d: polygones(croix, K, cadre) },
      ...pieces('centre', coeurs, K, j, cadre),
      ...rubans(reseau, K, l, j, cadre),
      { role: 'joint', d: brins(filets, K), trait: (l + 2 * j) * K },
      { role: 'ruban', d: brins(filets, K), trait: l * K },
      { role: 'joint', d: polygones([lisere(-H - 0.1, -dehors + 0.01), lisere(dehors - 0.01, H + 0.1)], K) },
    ],
  }
}

/** Les deux brins de la tresse, prolongés d'une période de chaque côté (raccords sans couture). */
function tresseReseau(): Reseau {
  const xs = [-2, -1, 0, 1, 2, 3, 4]
  const A: Pt[] = xs.map((x) => [x, ((x % 2) + 2) % 2])
  const B: Pt[] = xs.map((x) => [x, 1 - (((x % 2) + 2) % 2)])
  return {
    brins: [
      { pts: A, ferme: false },
      { pts: B, ferme: false },
    ],
    // croisements en x = k + ½ : le brin qui descend vers la droite passe dessus ; le long
    // de chaque brin, on passe donc dessus, dessous, dessus…
    croisements: [-1.5, -0.5, 0.5, 1.5, 2.5].map((x) => ({ m: [x, 0.5] as Pt, u: unitaire([1, 1]), angle: Math.PI / 2 })),
  }
}

/**
 * Tresse : deux rubans en chevrons qui rebondissent d'un bord à l'autre et se croisent à
 * mi-hauteur, tour à tour dessus et dessous. Entre eux, des losanges de deux couleurs.
 */
function tresse(): Motif {
  const K = 10 // tuile de 20 × 15 : à 12 px de haut, 16 px de large
  const l = 0.26
  const j = 0.07
  const demi = 0.25 // au-delà des pointes des brins, un liseré de fond
  const reseau = tresseReseau()
  const losange = (x: number): Pt[] => [
    [x - 0.5, 0.5],
    [x, 0],
    [x + 0.5, 0.5],
    [x, 1],
  ]
  const cadre: Cadre = [0, -demi, 2, 1 + 2 * demi]
  return {
    nom: 'tresse',
    vue: [cadre[0] * K, cadre[1] * K, cadre[2] * K, cadre[3] * K],
    repete: 'x',
    couleurs: { fond: 'bois', etoile: 'zellige', croix: 'safran', ruban: 'chaux', joint: 'bois' },
    calques: [
      { role: 'fond', d: rectangle(cadre[0] * K, cadre[1] * K, cadre[2] * K, cadre[3] * K) },
      { role: 'etoile', d: polygones([losange(1)], K) },
      { role: 'croix', d: polygones([losange(0), losange(2)], K) },
      ...rubans(reseau, K, l, j),
    ],
  }
}

/** Chevrons : dents de scie de deux couleurs, la bande la plus fine et la plus sobre (console). */
function chevrons(): Motif {
  // tuile 8 × 4 : une dent vers le haut, une vers le bas, joints de chaux
  return {
    nom: 'chevrons',
    vue: [0, 0, 8, 4],
    repete: 'x',
    couleurs: { fond: 'chaux', etoile: 'zellige', croix: 'fes', joint: 'chaux' },
    calques: [
      { role: 'fond', d: 'M0 0h8v4H0z' },
      { role: 'etoile', d: 'M0 4 4 0l4 4z' },
      { role: 'croix', d: 'M-4 0h8L0 4zM4 0h8L8 4z' },
      { role: 'joint', d: 'M-4 0l4 4 4-4 4 4 4-4', trait: 0.6 },
    ],
  }
}

/**
 * Médaillon : le sceau, deux carrés entrelacés qui dessinent une étoile à huit pointes ;
 * dans l'octogone qui leur est commun, une rosace d'Hankin (étoile et huit pétales).
 * `table` : l'étoile du milieu s'élargit en une table de chaux où poser une icône.
 */
function medaillon(table: boolean): Motif {
  const K = 50
  const l = 0.075 // ruban des carrés (rayon des pointes = 1)
  const j = 0.016
  const lr = 0.036 // ruban de la rosace, plus fin
  const alpha = table ? 33.75 : ALPHA
  const sceau = sceauEntrelace()
  const oct: Polygone = { c: O, n: 8, apotheme: Math.cos(45 * DEG), phi0: 0 }
  // la rosace : huit chevrons M_i → P_i → M_i+1, dont les bouts passent sous les carrés
  const rosace: Reseau = {
    brins: Array.from({ length: 8 }, (_, i) => ({ pts: [milieu(oct, i), pointP(oct, i, alpha), milieu(oct, i + 1)], ferme: false })),
    croisements: [],
  }
  const petales = Array.from({ length: 8 }, (_, i) => [milieu(oct, i), pointP(oct, i, alpha), milieu(oct, i + 1), sommet(oct, i)])
  const calques: Calque[] = [
    { role: 'pointe', d: polygones([khatam8(O, 1)], K) },
    { role: 'petale', d: polygones(petales, K) },
    { role: table ? 'centre' : 'etoile', d: polygones([etoile(oct, alpha)], K) },
  ]
  if (!table) calques.push(...pieces('centre', [khatam8(O, 0.13, 22.5)], K, j))
  calques.push(...rubans(rosace, K, lr, j), ...rubans(sceau, K, l, j))
  const m = (1 + l * 1.6) * K
  return {
    nom: table ? 'medaillon-table' : 'medaillon',
    vue: [-m, -m, 2 * m, 2 * m],
    repete: 'non',
    couleurs: { pointe: 'fes', petale: 'zellige', etoile: 'safran', centre: table ? 'chaux' : 'brique', ruban: 'chaux', joint: 'bois' },
    calques,
  }
}

/**
 * Les deux carrés du sceau, entrelacés : chaque côté d'un carré croise l'autre carré deux
 * fois ; en faisant le tour d'un carré, on passe dessus, dessous, dessus… et l'autre carré
 * fait l'inverse aux mêmes points.
 */
function sceauEntrelace(): Reseau {
  const carres: Pt[][] = [0, 45].map((rot) => Array.from({ length: 4 }, (_, i) => polaire(O, 1, rot + i * 90)))
  const croisements: Croisement[] = []
  const [c1, c2] = carres
  for (let i = 0; i < 4; i++) {
    const a = c1[i]
    const b = c1[(i + 1) % 4]
    // points du côté [a, b] où passe l'autre carré, dans l'ordre du parcours
    const pts: { m: Pt; v: Pt }[] = []
    for (let k = 0; k < 4; k++) {
      const c = c2[k]
      const d = c2[(k + 1) % 4]
      const m = croisement(a, b, c, d)
      if (m) pts.push({ m, v: unitaire(moins(d, c)) })
    }
    pts.sort((p, q) => longueur(moins(p.m, a)) - longueur(moins(q.m, a)))
    pts.forEach(({ m, v }, n) => {
      const u = unitaire(moins(b, a))
      const angle = Math.acos(Math.abs(scalaire(u, v)))
      croisements.push({ m, u: n % 2 === 0 ? u : v, angle })
    })
  }
  return { brins: carres.map((pts) => ({ pts, ferme: true })), croisements }
}

/**
 * Sceau : les deux carrés entrelacés seuls, rubans larges, une étoile au cœur. C'est le
 * médaillon simplifié pour les petites tailles (chargement, favicon, icônes) : il reste
 * net à 16 px.
 */
function sceau(): Motif {
  const K = 50
  const l = 0.13
  const j = 0.032
  const oct: Polygone = { c: O, n: 8, apotheme: Math.cos(45 * DEG), phi0: 0 }
  const m = (1 + l * 1.6) * K
  return {
    nom: 'sceau',
    vue: [-m, -m, 2 * m, 2 * m],
    repete: 'non',
    couleurs: { pointe: 'zellige', petale: 'zellige', etoile: 'safran', ruban: 'chaux', joint: 'bois' },
    calques: [
      { role: 'pointe', d: polygones([khatam8(O, 1)], K) },
      { role: 'petale', d: polygones([contour(oct)], K) },
      ...pieces('etoile', [khatam8(O, 0.47, 22.5)], K, j),
      ...rubans(sceauEntrelace(), K, l, j),
    ],
  }
}

// ---------------------------------------------------------------------------
// API.
// ---------------------------------------------------------------------------

const memoire = new Map<NomMotif, Motif>()

/** Géométrie d'un motif, calculée une seule fois. */
export function motif(nom: NomMotif): Motif {
  let m = memoire.get(nom)
  if (!m) {
    const construire: Record<NomMotif, () => Motif> = {
      khatam,
      rosaces,
      tresse,
      chevrons,
      medaillon: () => medaillon(false),
      'medaillon-table': () => medaillon(true),
      sceau,
    }
    m = construire[nom]()
    memoire.set(nom, m)
  }
  return m
}

/** Couleur d'un rôle : celle demandée, sinon celle du motif. */
export const couleurDe = (m: Motif, role: Role, couleurs: Couleurs = {}): CouleurCharte =>
  couleurs[role] ?? m.couleurs[role] ?? 'bois'

/** Les calques en éléments `<path>` (texte SVG). */
function chemins(m: Motif, couleurs: Couleurs = {}): string {
  return m.calques
    .filter((c) => c.d)
    .map((c) => {
      const coul = PALETTE[couleurDe(m, c.role, couleurs)]
      return c.trait
        ? `<path d="${c.d}" fill="none" stroke="${coul}" stroke-width="${nombre(c.trait)}"/>`
        : `<path d="${c.d}" fill="${coul}"/>`
    })
    .join('')
}

/** SVG autonome d'un motif (fond CSS, écran d'attente, test). Jamais de texte. */
export function svgMotif(nom: NomMotif, { couleurs, attributs = '' }: { couleurs?: Couleurs; attributs?: string } = {}): string {
  const m = motif(nom)
  return `<svg xmlns="http://www.w3.org/2000/svg"${attributs} viewBox="${m.vue.map(nombre).join(' ')}">${chemins(m, couleurs)}</svg>`
}

/**
 * Icône de l'application (favicon, icônes PWA) : le sceau sur un carré de bois.
 * `masquable` : fond plein bord à bord, sceau dans la zone sûre (cercle de 80 %).
 */
export function svgIcone({ masquable = false }: { masquable?: boolean } = {}): string {
  const m = motif('sceau')
  const [x, , l] = m.vue
  const cote = l / (masquable ? 0.7 : 0.9) // part du carré occupée par le sceau
  const o = x - (cote - l) / 2
  const coins = masquable ? '' : ` rx="${nombre(cote * 0.1875)}"`
  const fond = `<rect x="${nombre(o)}" y="${nombre(o)}" width="${nombre(cote)}" height="${nombre(cote)}"${coins} fill="${PALETTE.bois}"/>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${[o, o, cote, cote].map(nombre).join(' ')}">${fond}${chemins(m)}</svg>`
}

/** URI `data:` d'un SVG, encodée au plus court (le base64 grossit et se compresse mal). */
export function uriData(svg: string): string {
  return (
    'data:image/svg+xml,' +
    svg.replace(/"/g, "'").replace(/%/g, '%25').replace(/#/g, '%23').replace(/</g, '%3C').replace(/>/g, '%3E')
  )
}

/**
 * Contenu de src/zellige.css (généré par `npm run zellige`, vérifié par un test) : une
 * variable CSS par motif, `--zellige-<motif>`, que les utilitaires de src/index.css posent
 * en fond. Chaque image n'est écrite qu'une fois dans la feuille de style.
 */
export function cssZellige(): string {
  const lignes = [
    '/* Généré par `npm run zellige` (scripts/zellige.mjs) depuis src/lib/zellige.ts.',
    '   Ne pas modifier à la main : changer la construction, puis relancer la commande.',
    '   Utilitaires et mode d’emploi : src/index.css et docs/charte-zellige.md. */',
    '',
    '@layer base {',
    '  :root {',
  ]
  for (const nom of MOTIFS) lignes.push(`    --zellige-${nom}: url("${uriData(svgMotif(nom))}");`)
  lignes.push('  }', '}', '')
  return lignes.join('\n')
}

/**
 * Les constructions elles-mêmes, pour les tests (docs/charte-zellige.md) : on y vérifie la
 * symétrie d'ordre 8, les droites d'Hankin et l'alternance de l'entrelacs.
 */
export const geometrie = {
  ALPHA,
  milieu,
  pointP,
  etoile,
  khatam8,
  hankin,
  pavage488,
  reseaux: {
    khatam: () => hankin(pavage488(-1, 1, -1, 1)),
    tresse: () => tresseReseau(),
    sceau: () => sceauEntrelace(),
  },
}
