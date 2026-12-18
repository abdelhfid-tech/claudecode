import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import {
  MOTIFS,
  PALETTE,
  cssZellige,
  geometrie,
  motif,
  svgIcone,
  svgMotif,
  type Brin,
  type Croisement,
  type Polygone,
  type Pt,
} from '../../src/lib/zellige'
import { Zellige, type MotifZellige } from '../../src/components/Zellige'
import { Frise } from '../../src/components/Frise'
import { EtatVide } from '../../src/components/EtatVide'
import { Chargement } from '../../src/components/Chargement'
import { Arche } from '../../src/components/Arche'
import { Coquille } from '../../src/components/Coquille'
import Introuvable from '../../src/pages/Introuvable'
import { backendDeTest, nouvelleBase, type Base } from '../aide/base'
import { rendre } from '../aide/rendu'

afterEach(cleanup)

const RACINE = join(__dirname, '..', '..')
const lire = (...chemin: string[]) => readFileSync(join(RACINE, ...chemin), 'utf8')
const KO = 1024

// ---------------------------------------------------------------------------
// Le décor ne se lit pas : aria-hidden, sans texte, jamais sous un texte.
// ---------------------------------------------------------------------------

/** Chaque décor de la page : caché aux lecteurs d'écran, vide, sans SVG dans le DOM. */
function verifierDecors(racine: ParentNode) {
  const decors = [...racine.querySelectorAll('[data-zellige], [data-cadre="zellige"]')]
  for (const d of decors.filter((e) => e.hasAttribute('data-zellige'))) {
    expect(d.getAttribute('aria-hidden'), d.outerHTML).toBe('true')
    expect(d.textContent, d.outerHTML).toBe('')
    expect(d.children.length, d.outerHTML).toBe(0)
  }
  expect(racine.querySelectorAll('svg')).toHaveLength(0)
  return decors
}

describe('BM-01 · zellige · le décor ne se lit pas', () => {
  const tous: MotifZellige[] = ['medaillon', 'medaillon-table', 'sceau', 'rosaces', 'tresse', 'chevrons', 'khatam']

  it.each(tous)('Zellige « %s » : aria-hidden, sans texte, un fond CSS', (m) => {
    const { container } = render(<Zellige motif={m} />)
    const [d] = verifierDecors(container)
    expect(d.getAttribute('data-zellige')).toBe(m)
    expect(d.className).toMatch(/\b(bande-|marge-zellige|medaillon|sceau)/)
  })

  it('Frise : rosaces par défaut, tresse et chevrons sur demande', () => {
    const { container } = render(
      <>
        <Frise />
        <Frise motif="tresse" />
        <Frise motif="chevrons" />
      </>,
    )
    const decors = verifierDecors(container)
    expect(decors.map((d) => d.className.match(/bande-\w+/)?.[0])).toEqual(['bande-rosaces', 'bande-tresse', 'bande-chevrons'])
  })

  it("EtatVide : le médaillon est à côté du message, jamais dessous ; l'icône est décorative", () => {
    const { container } = render(<EtatVide icone="🧺" titre="Votre couffin est vide." />)
    const [medaillon] = verifierDecors(container)
    expect(medaillon.getAttribute('data-zellige')).toBe('medaillon-table')
    const titre = screen.getByText('Votre couffin est vide.')
    expect(titre.closest('[data-zellige]')).toBeNull()
    expect(medaillon.parentElement?.contains(titre)).toBe(false)
    expect(screen.getByText('🧺')).toHaveAttribute('aria-hidden', 'true')
  })

  it('Chargement : le sceau tourne, le statut reste lisible', () => {
    const { container } = render(<Chargement />)
    const [sceau] = verifierDecors(container)
    expect(sceau.getAttribute('data-zellige')).toBe('sceau')
    expect(sceau.className).toContain('tourne')
    expect(screen.getByRole('status')).toHaveTextContent(/\S/)
  })

  it('Arche : cadre de zellige en option, la photo reste sur un fond de chaux', () => {
    const { container } = render(
      <>
        <Arche src="/x.jpg" alt="Babouches" />
        <Arche src="/x.jpg" alt="Tajine" cadre />
      </>,
    )
    const decors = verifierDecors(container)
    expect(decors).toHaveLength(1)
    expect(decors[0].className).toContain('cadre-zellige')
    expect(decors[0].querySelector('img')?.getAttribute('alt')).toBe('Tajine')
    expect(decors[0].firstElementChild?.className).toContain('bg-chaux-fonce')
    expect(screen.getByAltText('Babouches').closest('.cadre-zellige')).toBeNull()
  })

  it('EtatVide titrePage : le message est le titre de la page (h1), à côté du médaillon', () => {
    const { container } = render(<EtatVide icone="🚪" titre="Page introuvable" titrePage />)
    const [medaillon] = verifierDecors(container)
    const titre = screen.getByRole('heading', { level: 1, name: 'Page introuvable' })
    expect(medaillon.parentElement?.contains(titre)).toBe(false)
    // Sans titrePage, le message reste un paragraphe sous le titre de la page.
    cleanup()
    render(<EtatVide icone="🧺" titre="Votre couffin est vide." />)
    expect(screen.queryByRole('heading')).toBeNull()
  })

  describe('Coquille', () => {
    let db: Base
    beforeAll(async () => {
      db = await nouvelleBase()
    })

    it('page introuvable : un h1 (règle axe « page-has-heading-one »), le médaillon et le retour à la médina', async () => {
      rendre(<Introuvable />, { backend: backendDeTest(db), chemin: '/derb-perdu' })
      verifierDecors(document.body)
      expect(screen.getByRole('heading', { level: 1, name: 'Page introuvable' })).toBeInTheDocument()
      expect(document.querySelector('[data-zellige="medaillon-table"]')).not.toBeNull()
      expect(screen.getByRole('link', { name: 'Retour à la médina' })).toHaveAttribute('href', '/')
    })

    it('frise de rosaces sous l’en-tête, tresse au-dessus de la navigation, aucun SVG dans la page', () => {
      rendre(<Coquille />, { backend: backendDeTest(db) })
      verifierDecors(document.body)
      expect(document.querySelector('header [data-zellige="rosaces"]')).not.toBeNull()
      expect(document.querySelector('nav [data-zellige="tresse"]')).not.toBeNull()
      // le mur de zellige n'apparaît qu'en marge, sur grand écran
      expect(document.querySelector('.md\\:marge-zellige')).not.toBeNull()
    })
  })

  it('composants du décor : classes logiques seulement (droite à gauche)', () => {
    const physiques = /(^|\s|:)(-?(ml|mr|pl|pr|left|right|border-l|border-r|rounded-l|rounded-r)-|text-(left|right)\b)/
    for (const f of ['Zellige', 'Frise', 'EtatVide', 'Chargement', 'Arche', 'Coquille']) {
      const classes = [...lire('src', 'components', `${f}.tsx`).matchAll(/className=[{"`]([^"`}]*)/g)].map((m) => m[1])
      for (const c of classes) expect(c, f).not.toMatch(physiques)
    }
  })

  it('le mur de zellige est adouci par un voile de bois, avec un repli sans color-mix()', () => {
    const mur = blocUtilitaire(lire('src', 'index.css'), 'marge-zellige')
    const fonds = [...mur.matchAll(/background:\s*([^;]+);/g)].map((m) => m[1])
    expect(fonds).toHaveLength(2)
    // Repli : le mur seul, pour un navigateur qui ne connaît pas color-mix().
    expect(fonds[0]).not.toContain('color-mix')
    expect(fonds[0]).toContain('var(--zellige-khatam)')
    // Le voile : une couleur de la charte (bois), légère, posée sur le même mur.
    expect(fonds[1]).toMatch(/^linear-gradient\(color-mix\(in srgb, var\(--color-bois\) 30%, transparent\)/)
    expect(fonds[1]).toContain('var(--zellige-khatam) center top / 9rem 9rem')
  })

  it("le mouvement s'arrête si l'on demande moins d'animation", () => {
    const tourne = blocUtilitaire(lire('src', 'index.css'), 'tourne')
    expect(tourne).toMatch(/prefers-reduced-motion:\s*reduce\)\s*\{\s*animation:\s*none/)
    expect(lire('index.html')).toMatch(/prefers-reduced-motion:\s*reduce\)\s*\{\s*\.attente-medaillon\s*\{\s*animation:\s*none/)
  })
})

// ---------------------------------------------------------------------------
// Des motifs valides : SVG propre, couleurs de la charte, géométrie juste.
// ---------------------------------------------------------------------------

const COULEURS = new Set<string>(Object.values(PALETTE))

function analyser(svg: string) {
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml')
  expect(doc.getElementsByTagName('parsererror')).toHaveLength(0)
  return doc
}

/**
 * Sous-chemins d'un attribut d (commandes M L H V l h v z, celles qu'écrit le générateur),
 * en points absolus ; un tracé fermé revient à son départ.
 */
function points(d: string): Pt[][] {
  const jetons = d.match(/[MLHVlhvz]|-?(?:\d+\.?\d*|\.\d+)/g) ?? []
  const res: Pt[][] = []
  let cmd = 'M'
  let p: Pt = [0, 0]
  for (let i = 0; i < jetons.length; ) {
    const j = jetons[i]
    if (/[A-Za-z]/.test(j)) {
      cmd = j
      i++
      if (cmd === 'z') {
        const sp = res[res.length - 1]
        sp.push(sp[0])
        p = sp[0]
      }
      continue
    }
    const n = (k: number) => Number(jetons[i + k])
    if (cmd === 'M') {
      p = [n(0), n(1)]
      res.push([p])
      cmd = 'L'
      i += 2
      continue
    }
    const deux = cmd === 'L' || cmd === 'l'
    if (cmd === 'L') p = [n(0), n(1)]
    else if (cmd === 'l') p = [p[0] + n(0), p[1] + n(1)]
    else if (cmd === 'H') p = [n(0), p[1]]
    else if (cmd === 'h') p = [p[0] + n(0), p[1]]
    else if (cmd === 'V') p = [p[0], n(0)]
    else if (cmd === 'v') p = [p[0], p[1] + n(0)]
    else throw new Error(`commande ${cmd}`)
    i += deux ? 2 : 1
    res[res.length - 1].push(p)
  }
  return res
}

const proche = (a: Pt, b: Pt, tol: number) => Math.hypot(a[0] - b[0], a[1] - b[1]) <= tol

/** Segment [a, b] coupé au cadre [x, y, l, h] (Liang–Barsky) ; null s'il n'en reste rien de visible. */
function couper(a: Pt, b: Pt, [x, y, l, h]: readonly number[]): [Pt, Pt] | null {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
  let [t0, t1] = [0, 1]
  for (const [p, q] of [
    [-dx, a[0] - x],
    [dx, x + l - a[0]],
    [-dy, a[1] - y],
    [dy, y + h - a[1]],
  ]) {
    if (p === 0) {
      if (q < 0) return null
    } else if (p < 0) t0 = Math.max(t0, q / p)
    else t1 = Math.min(t1, q / p)
  }
  if (t1 - t0 < 1e-9 || Math.hypot(dx, dy) * (t1 - t0) < 0.3) return null
  return [
    [a[0] + t0 * dx, a[1] + t0 * dy],
    [a[0] + t1 * dx, a[1] + t1 * dy],
  ]
}

/** Chaque point de `a` transformé par `f` se retrouve dans `a` (à l'arrondi du SVG près). */
function stable(a: Pt[], f: (p: Pt) => Pt, tol = 0.15) {
  return a.filter((p) => !a.some((q) => proche(f(p), q, tol)))
}

describe('BM-01 · zellige · des motifs valides', () => {
  it('la palette du décor est celle de la charte (@theme de src/index.css)', () => {
    const theme = lire('src', 'index.css')
    for (const [nom, hex] of Object.entries(PALETTE)) {
      expect(theme, nom).toMatch(new RegExp(`--color-${nom}:\\s*${hex}\\b`, 'i'))
    }
  })

  it.each([...MOTIFS])('« %s » : SVG bien formé, chemins seulement, couleurs de la charte', (nom) => {
    const m = motif(nom)
    const doc = analyser(svgMotif(nom))
    const racine = doc.documentElement
    expect(racine.tagName).toBe('svg')
    const [, , l, h] = racine.getAttribute('viewBox')!.split(' ').map(Number)
    expect(l).toBeGreaterThan(0)
    expect(h).toBeGreaterThan(0)
    // rien d'autre que des chemins : pas de texte, pas d'image, pas de script
    expect([...racine.querySelectorAll('*')].every((e) => e.tagName === 'path')).toBe(true)
    for (const p of racine.querySelectorAll('path')) {
      expect(p.getAttribute('d')).toMatch(/^M[-\d.\sMLHVlhvz]+$/)
      const fill = p.getAttribute('fill')
      const stroke = p.getAttribute('stroke')
      expect(fill === 'none' || COULEURS.has(fill!), `fill ${fill}`).toBe(true)
      if (stroke) expect(COULEURS.has(stroke), `stroke ${stroke}`).toBe(true)
    }
    // joints fins, en chaux ou en bois : un liseré de part et d'autre de chaque ruban, plus
    // étroit que le demi-ruban ; ailleurs, un trait bien plus fin que la tuile
    expect(['chaux', 'bois']).toContain(m.couleurs.joint)
    m.calques.forEach((c, i) => {
      if (c.role !== 'joint' || !c.trait) return
      const ruban = m.calques[i + 1]?.role === 'ruban' ? m.calques[i + 1].trait! : 0
      const liseré = (c.trait - ruban) / (ruban ? 2 : 1)
      expect(liseré, nom).toBeGreaterThan(0)
      expect(liseré, nom).toBeLessThan(ruban ? ruban / 2 : Math.min(l, h) / 5)
    })
  })

  it.each([...MOTIFS])("« %s » : composition symétrique en miroir, juste aussi de droite à gauche", (nom) => {
    const m = motif(nom)
    const cx = m.vue[0] + m.vue[2] / 2
    const miroir = (p: Pt): Pt => [2 * cx - p[0], p[1]]
    let vus = 0
    for (const c of m.calques.filter((c) => !c.trait)) {
      const pts = points(c.d).flat()
      expect(stable(pts, miroir), `${nom} · ${c.role}`).toEqual([])
      vus += pts.length
    }
    expect(vus).toBeGreaterThan(8)
  })

  // les chevrons ne sont pas entrelacés : leurs dents montent, la bande a un haut et un bas
  const ENTRELACS = MOTIFS.filter((m) => m !== 'chevrons')
  it.each(ENTRELACS)('« %s » : entrelacs inchangé par un demi-tour (même dessus-dessous)', (nom) => {
    const m = motif(nom)
    const cx = m.vue[0] + m.vue[2] / 2
    const cy = m.vue[1] + m.vue[3] / 2
    const demiTour = (p: Pt): Pt => [2 * cx - p[0], 2 * cy - p[1]]
    // ce qu'on voit des traits (brins, bouts de dessus aux croisements), coupé au cadre
    const segments = (d: string) =>
      points(d).flatMap((t) => t.slice(1).map((q, i) => couper(t[i], q, m.vue))).filter((x): x is [Pt, Pt] => x !== null)
    let total = 0
    for (const c of m.calques.filter((c) => c.trait)) {
      const vus = segments(c.d)
      total += vus.length
      const image = vus.map(([a, b]): [Pt, Pt] => [demiTour(a), demiTour(b)])
      const orphelins = image.filter(([a, b]) => !vus.some(([p, q]) => (proche(a, p, 0.2) && proche(b, q, 0.2)) || (proche(a, q, 0.2) && proche(b, p, 0.2))))
      expect(orphelins, `${nom} · ${c.role}`).toEqual([])
    }
    expect(total).toBeGreaterThan(8)
  })

  it("l'icône (favicon et PWA) : sceau sur bois, couleurs de la charte", () => {
    for (const masquable of [false, true]) {
      const doc = analyser(svgIcone({ masquable }))
      for (const p of doc.querySelectorAll('[fill], [stroke]')) {
        for (const a of ['fill', 'stroke']) {
          const v = p.getAttribute(a)
          if (v && v !== 'none') expect(COULEURS.has(v), `${a} ${v}`).toBe(true)
        }
      }
      expect(doc.querySelectorAll('text')).toHaveLength(0)
    }
  })
})

// ---------------------------------------------------------------------------
// La géométrie elle-même : règle et compas, ordre 8, entrelacs alterné.
// ---------------------------------------------------------------------------

const DEG = Math.PI / 180
const tourner = (p: Pt, c: Pt, a: number): Pt => {
  const [x, y] = [p[0] - c[0], p[1] - c[1]]
  return [c[0] + x * Math.cos(a * DEG) - y * Math.sin(a * DEG), c[1] + x * Math.sin(a * DEG) + y * Math.cos(a * DEG)]
}
const angle = (sommet: Pt, a: Pt, b: Pt) => {
  const u = [a[0] - sommet[0], a[1] - sommet[1]]
  const v = [b[0] - sommet[0], b[1] - sommet[1]]
  const cos = (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(u[0], u[1]) * Math.hypot(v[0], v[1]))
  return Math.acos(Math.max(-1, Math.min(1, cos))) / DEG
}

/** Passages d'un brin aux croisements, dans l'ordre du parcours : dessus ou dessous. */
function passages(b: Brin, croisements: Croisement[]) {
  const res: { s: number; dessus: boolean; c: Croisement }[] = []
  const n = b.pts.length - (b.ferme ? 0 : 1)
  let s0 = 0
  for (let i = 0; i < n; i++) {
    const a = b.pts[i]
    const z = b.pts[(i + 1) % b.pts.length]
    const [dx, dy] = [z[0] - a[0], z[1] - a[1]]
    const L = Math.hypot(dx, dy)
    for (const c of croisements) {
      const t = ((c.m[0] - a[0]) * dx + (c.m[1] - a[1]) * dy) / (L * L)
      const ecart = Math.abs((c.m[0] - a[0]) * dy - (c.m[1] - a[1]) * dx) / L
      const fin = !b.ferme && i === n - 1 ? 1 + 1e-9 : 1 - 1e-9
      if (ecart < 1e-6 && t > -1e-9 && t < fin) {
        res.push({ s: s0 + t * L, dessus: Math.abs((dx * c.u[1] - dy * c.u[0]) / L) < 1e-6, c })
      }
    }
    s0 += L
  }
  return res.sort((p, q) => p.s - q.s)
}

describe('BM-01 · zellige · géométrie', () => {
  const octogone: Polygone = { c: [0, 0], n: 8, apotheme: 1, phi0: 0 }

  it("étoile d'Hankin à 22,5° : huit pointes à 45°, symétrie d'ordre 8", () => {
    const e = geometrie.etoile(octogone)
    expect(e).toHaveLength(16)
    for (let k = 1; k < 8; k++) expect(stable(e, (p) => tourner(p, [0, 0], 45 * k), 1e-9)).toEqual([])
    for (let i = 0; i < 16; i += 2) {
      expect(Math.hypot(...e[i])).toBeCloseTo(1, 9) // pointe au milieu du côté
      expect(angle(e[i], e[(i + 15) % 16], e[i + 1])).toBeCloseTo(45, 9)
    }
  })

  it('khatam {8/2} : deux carrés croisés, pointes à 90°, symétrie d’ordre 8', () => {
    const k = geometrie.khatam8([0, 0], 1, 22.5)
    for (let n = 1; n < 8; n++) expect(stable(k, (p) => tourner(p, [0, 0], 45 * n), 1e-9)).toEqual([])
    for (let i = 0; i < 16; i += 2) expect(angle(k[i], k[(i + 15) % 16], k[i + 1])).toBeCloseTo(90, 9)
  })

  it('Hankin : les deux droites issues de chaque milieu de côté se prolongent en ligne droite chez le voisin', () => {
    const tuiles = geometrie.pavage488(-1, 1, -1, 1)
    const cle = (p: Pt) => p.map((x) => Math.round(x * 1e6)).join(',')
    const milieux = new Map<string, { t: Polygone; i: number }[]>()
    for (const t of tuiles)
      for (let i = 0; i < t.n; i++) milieux.set(cle(geometrie.milieu(t, i)), [...(milieux.get(cle(geometrie.milieu(t, i))) ?? []), { t, i }])
    let paires = 0
    for (const contact of milieux.values()) {
      if (contact.length !== 2) continue
      const [A, B] = contact
      const M = geometrie.milieu(A.t, A.i)
      // P_A(i) – M – P_B(j) et P_A(i-1) – M – P_B(j-1) sont alignés
      const PA = [geometrie.pointP(A.t, A.i), geometrie.pointP(A.t, (A.i + A.t.n - 1) % A.t.n)]
      const PB = [geometrie.pointP(B.t, B.i), geometrie.pointP(B.t, (B.i + B.t.n - 1) % B.t.n)]
      for (let k = 0; k < 2; k++) expect(angle(M, PA[k], PB[k])).toBeCloseTo(180, 4)
      paires++
    }
    expect(paires).toBeGreaterThan(20)
  })

  it.each(['khatam', 'tresse', 'sceau'] as const)('« %s » : entrelacs alterné, dessus, dessous, dessus…', (nom) => {
    const { brins, croisements } = geometrie.reseaux[nom]()
    expect(croisements.length).toBeGreaterThan(0)
    // à chaque croisement, deux brins exactement : l'un dessus, l'autre dessous
    const vus = new Map<Croisement, boolean[]>()
    for (const b of brins) {
      const ps = passages(b, croisements)
      for (const p of ps) vus.set(p.c, [...(vus.get(p.c) ?? []), p.dessus])
      for (let i = 1; i < ps.length; i++) expect(ps[i].dessus, `${nom} · passage ${i}`).not.toBe(ps[i - 1].dessus)
      if (b.ferme && ps.length > 1) expect(ps[0].dessus).not.toBe(ps[ps.length - 1].dessus)
    }
    for (const c of croisements) expect((vus.get(c) ?? []).sort()).toEqual([false, true])
  })
})

// ---------------------------------------------------------------------------
// Un décor léger : fonds CSS, une seule copie de chaque image, budget tenu.
// ---------------------------------------------------------------------------

/** Corps d'un `@utility nom { … }` de src/index.css. */
function blocUtilitaire(css: string, nom: string): string {
  const debut = css.indexOf(`@utility ${nom} {`)
  expect(debut, nom).toBeGreaterThanOrEqual(0)
  let profondeur = 0
  for (let i = css.indexOf('{', debut); i < css.length; i++) {
    if (css[i] === '{') profondeur++
    if (css[i] === '}' && --profondeur === 0) return css.slice(debut, i + 1)
  }
  throw new Error(nom)
}

describe('BM-01 · zellige · budget', () => {
  it('src/zellige.css est à jour (npm run zellige) et pèse moins de 4 Ko compressé', () => {
    const css = lire('src', 'zellige.css')
    expect(css).toBe(cssZellige())
    expect(gzipSync(css).length).toBeLessThan(4 * KO)
    for (const nom of MOTIFS) expect(css.match(new RegExp(`--zellige-${nom}:`, 'g')), nom).toHaveLength(1)
  })

  it('chaque motif tient en moins de 4 Ko de SVG', () => {
    for (const nom of MOTIFS) expect(svgMotif(nom).length, nom).toBeLessThan(4 * KO)
  })

  it('les images ne sont écrites qu’une fois : les utilitaires passent par les variables', () => {
    const css = lire('src', 'index.css')
    expect(css).toContain("@import './zellige.css'")
    expect(css).not.toContain('data:image/svg')
    for (const nom of MOTIFS) expect(css, nom).toContain(`var(--zellige-${nom})`)
  })

  it('aucune géométrie dans le JavaScript livré : seul le script de génération lit src/lib/zellige', () => {
    const fichiers = (dossier: string): string[] =>
      readdirSync(join(RACINE, dossier), { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? fichiers(join(dossier, e.name)) : [join(dossier, e.name)],
      )
    const lecteurs = fichiers('src').filter((f) => /\.(ts|tsx)$/.test(f) && /lib\/zellige['"]/.test(lire(f)))
    expect(lecteurs).toEqual([])
  })

  it('tailles de tuile en pixels entiers, au rapport exact du motif (raccords sans couture)', () => {
    const css = lire('src', 'index.css')
    const utilitaires = [...css.matchAll(/@utility ([\w-]+) \{/g)].map((m) => m[1])
    let verifies = 0
    for (const u of utilitaires) {
      const bloc = blocUtilitaire(css, u)
      const nom = bloc.match(/var\(--zellige-([\w-]+)\)/)?.[1] as (typeof MOTIFS)[number] | undefined
      if (!nom) continue
      const [, , l, h] = motif(nom).vue
      for (const [, a, b] of bloc.matchAll(/(\d*\.?\d+)rem\s+(\d*\.?\d+)rem/g)) {
        const [px, py] = [Number(a) * 16, Number(b) * 16]
        expect(Number.isInteger(px) && Number.isInteger(py), `${u} : ${a}rem ${b}rem`).toBe(true)
        expect(px / py, u).toBeCloseTo(l / h, 6)
        verifies++
      }
    }
    expect(verifies).toBeGreaterThanOrEqual(5)
  })

  it('favicon et écran d’attente : le même dessin, généré', () => {
    expect(lire('public', 'favicon.svg')).toBe(svgIcone() + '\n')
    expect(statSync(join(RACINE, 'public', 'favicon.svg')).size).toBeLessThan(4 * KO)
    const html = lire('index.html')
    const attente = html.match(/<!-- zellige:attente -->([\s\S]*?)<!-- \/zellige:attente -->/)?.[1]
    expect(attente).toBe(svgMotif('medaillon', { attributs: ' class="attente-medaillon" aria-hidden="true" focusable="false"' }))
  })

  it.each([
    ['icon-192.png', 192],
    ['icon-512.png', 512],
    ['icon-512-maskable.png', 512],
  ])('icône %s : PNG de %i px, moins de 30 Ko', (fichier, cote) => {
    const png = readFileSync(join(RACINE, 'public', 'icons', fichier))
    expect(png.subarray(1, 4).toString()).toBe('PNG')
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([cote, cote])
    expect(png.length).toBeLessThan(30 * KO)
  })
})
