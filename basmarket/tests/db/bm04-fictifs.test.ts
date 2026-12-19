import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import ar from '../../src/i18n/locales/ar.json'
import en from '../../src/i18n/locales/en.json'
import es from '../../src/i18n/locales/es.json'
import fr from '../../src/i18n/locales/fr.json'
import zgh from '../../src/i18n/locales/zgh.json'
import {
  PHOTOS_FICTIVES,
  VERSION_DESSINS,
  cheminPhoto,
  fichiersFictifs,
  fichiersFictifsDemo,
  idPhoto,
  idPiece,
  taillePhoto,
} from '../../src/features/pieces/fictives'
import { deposerPhotosFictives } from '../../src/features/pieces/photos-demo'
import { MATIERES } from '../../src/features/pieces/types'
import { admin, lireSources, nouvelleBase, type Base } from '../aide/base'

const LOCALES = { fr, ar, en, es, zgh } as const
const LANGUES = ['fr', 'ar', 'en', 'es', 'zgh'] as const
const RACINE = join(__dirname, '..', '..')

/**
 * Empreinte des dessins de chaque version (VERSION_DESSINS). Un dessin change sans que la
 * version augmente : la démo garderait les anciens fichiers (son empreinte contient la
 * version, pas les dessins). Augmentez VERSION_DESSINS et ajoutez ici l'empreinte nouvelle.
 */
const EMPREINTES: Record<number, string> = {
  1: '27d1534eaed4be09fdea6eb072653c364aa7ac2c5b9de82ea48f4986b4d747c3',
}

interface LignePhoto {
  id: string
  piece_id: string
  ordre: number
  vue: string
  chemin_origine: string
  chemin_optimisee: string
  chemin_vignette: string | null
  type_mime: string
  largeur_px: number
  hauteur_px: number
}

let db: Base
beforeAll(async () => {
  db = await nouvelleBase(true)
})

describe('BM-04 · photos fictives : les dessins et le seed vont ensemble', () => {
  it('chaque photo du seed a ses deux fichiers dessinés, mêmes chemins, rangs, vues et tailles', async () => {
    const lignes = await admin<LignePhoto>(db, 'select * from public.photos order by piece_id, ordre')
    expect(lignes).toHaveLength(PHOTOS_FICTIVES.length)
    for (const p of PHOTOS_FICTIVES) {
      const l = lignes.find((x) => x.id === idPhoto(p.piece, p.rang))
      expect(l, `${p.piece}/${p.rang}`).toMatchObject({
        piece_id: idPiece(p.piece),
        ordre: p.rang,
        vue: p.vue,
        chemin_origine: cheminPhoto(p, 'origine'),
        chemin_optimisee: cheminPhoto(p, 'optimisee'),
        chemin_vignette: null,
        type_mime: 'image/svg+xml',
        largeur_px: taillePhoto(p, 'origine').largeur,
        hauteur_px: taillePhoto(p, 'origine').hauteur,
      })
    }
    // Une seule petite photo principale (480 × 480) : la pièce 21, pour l'avertissement de la console.
    expect(lignes.filter((l) => Math.min(l.largeur_px, l.hauteur_px) < 500).map((l) => [l.piece_id, l.ordre])).toEqual([[idPiece(21), 1]])
  })

  it('les fichiers se déposent dans la doublure du stockage une seule fois (écriture unique)', async () => {
    const base = await nouvelleBase(true)
    expect(await deposerPhotosFictives(base)).toBe(PHOTOS_FICTIVES.length * 2)
    expect(await deposerPhotosFictives(base)).toBe(0)
    const manquants = await admin<{ chemin: string }>(
      base,
      `select c as chemin from public.photos p, unnest(array[p.chemin_origine, p.chemin_optimisee]) c
        where not public.fichier_existe('pieces', c)`,
    )
    expect(manquants).toEqual([])
  })

  it('chaque dessin est un SVG valide, en ASCII, à la taille annoncée, et léger', () => {
    const fichiers = fichiersFictifs()
    expect(fichiers).toHaveLength(PHOTOS_FICTIVES.length * 2)
    expect(new Set(fichiers.map((f) => f.chemin)).size).toBe(fichiers.length)
    for (const f of fichiers) {
      expect(f.svg, f.chemin).toMatch(/^<svg [^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/)
      expect(f.svg, f.chemin).toMatch(/<\/svg>$/)
      expect(f.svg).toContain(`width="${f.largeur}"`)
      expect(f.svg).toContain(`height="${f.hauteur}"`)
      expect(/^[\x20-\x7e\n\t]*$/.test(f.svg), `${f.chemin} : ASCII seulement (btoa)`).toBe(true)
      expect(f.svg.length, f.chemin).toBeLessThan(40_000)
      // Aucune ressource extérieure (R11 : pas d'appel réseau).
      expect(f.svg).not.toMatch(/https?:\/\/(?!www\.w3\.org\/)/)
    }
    // La version de démo : des data URL d'image SVG, décodables.
    for (const d of fichiersFictifsDemo().slice(0, 3)) {
      expect(d.donnees).toMatch(/^data:image\/svg\+xml;base64,/)
      expect(atob(d.donnees.split(',')[1])).toMatch(/^<svg /)
    }
  })

  it('l’empreinte des dessins correspond à VERSION_DESSINS (sinon : augmenter la version)', () => {
    const empreinte = createHash('sha256')
      .update(fichiersFictifs().map((f) => `${f.chemin}\n${f.svg}`).join('\n'))
      .digest('hex')
    expect(empreinte, `VERSION_DESSINS = ${VERSION_DESSINS}`).toBe(EMPREINTES[VERSION_DESSINS])
  })

  it('le script de la préproduction écrit les mêmes fichiers, aux mêmes chemins', () => {
    const dossier = mkdtempSync(join(tmpdir(), 'basmarket-pieces-'))
    try {
      execFileSync(process.execPath, [join(RACINE, 'scripts', 'pieces-fictives.mjs'), dossier], { stdio: 'pipe' })
      const ecrits: string[] = []
      const parcourir = (d: string) => {
        for (const n of readdirSync(d)) {
          const c = join(d, n)
          if (statSync(c).isDirectory()) parcourir(c)
          else ecrits.push(relative(dossier, c))
        }
      }
      parcourir(dossier)
      const attendus = fichiersFictifs()
      expect(ecrits.sort()).toEqual(attendus.map((f) => f.chemin).sort())
      const premier = attendus[0]
      expect(readFileSync(join(dossier, premier.chemin), 'utf8')).toBe(premier.svg)
    } finally {
      rmSync(dossier, { recursive: true, force: true })
    }
  })
})

describe('BM-04 · données fictives des pièces (seed)', () => {
  it('30 pièces réparties entre les 10 ateliers, dont le catalogue de BASMA HOME (commerçant)', async () => {
    const parAtelier = await admin<{ nom_atelier: string; type: string; n: number }>(
      db,
      `select v.nom_atelier, v.type, count(p.id)::int as n
         from public.vendeurs v left join public.pieces p on p.vendeur_id = v.id
        group by v.id order by v.nom_atelier`,
    )
    expect(parAtelier).toHaveLength(10)
    expect(parAtelier.reduce((s, a) => s + a.n, 0)).toBe(30)
    for (const a of parAtelier) expect(a.n, a.nom_atelier).toBeGreaterThan(0)
    expect(parAtelier.find((a) => a.nom_atelier === 'BASMA HOME')).toMatchObject({ type: 'commercant', n: 4 })
    const statuts = await admin<{ statut: string; n: number }>(db, 'select statut, count(*)::int as n from public.pieces group by 1 order by 1')
    expect(statuts).toEqual([
      { statut: 'a_relire', n: 2 },
      { statut: 'brouillon', n: 4 },
      { statut: 'publiee', n: 23 },
      { statut: 'retiree', n: 1 },
    ])
  })

  it('compléments export renseignés pour au moins 20 pièces, avec des valeurs réalistes', async () => {
    const completes = await admin<{ n: number }>(
      db,
      `select count(*)::int as n from public.pieces
        where longueur_mm is not null and largeur_mm is not null and poids_g is not null and cardinality(matieres) > 0`,
    )
    expect(completes[0].n).toBeGreaterThanOrEqual(20)
    const piece = async (n: number) =>
      (await admin<Record<string, unknown>>(db, 'select * from public.pieces where id = $1', [idPiece(n)]))[0]
    // Le tapis de 3 × 2 m pèse environ 12 kg ; pas de hauteur.
    expect(await piece(16)).toMatchObject({ longueur_mm: 3000, largeur_mm: 2000, hauteur_mm: null, poids_g: 12_000, matieres: ['laine'] })
    // La lanterne en laiton et verre est fragile.
    expect(await piece(2)).toMatchObject({ matieres: ['laiton', 'verre'], fragile: true })
    // Le tajine décoratif n'est pas fait pour les aliments ; le tajine de cuisson, si.
    expect(await piece(14)).toMatchObject({ contact_alimentaire: false })
    expect(await piece(13)).toMatchObject({ contact_alimentaire: true, matieres: ['argile'] })
    // Le coussin en sabra : fibre végétale, jamais « soie ».
    expect((await piece(17)).matieres).toEqual(['soie_vegetale', 'coton'])
  })
})

describe('BM-04 · textes', () => {
  it('les noms des matières sont les mêmes dans la table et dans les 5 langues de l’application', async () => {
    const lignes = await admin<{ code: string; noms: Record<string, string> }>(db, 'select code, noms from public.matieres order by ordre')
    expect(lignes.map((l) => l.code)).toEqual([...MATIERES])
    for (const langue of LANGUES) {
      const textes = (LOCALES[langue] as unknown as { pieces: { matieres: Record<string, string> } }).pieces.matieres
      expect(Object.keys(textes).sort(), langue).toEqual([...MATIERES].sort())
      for (const l of lignes) expect(textes[l.code], `${langue}.${l.code}`).toBe(l.noms[langue])
    }
  })

  it('« soie_vegetale » se dit « sabra (fibre végétale) », sans le mot « soie », dans chaque langue', async () => {
    const noms = (await admin<{ noms: Record<string, string> }>(db, `select noms from public.matieres where code = 'soie_vegetale'`))[0].noms
    expect(noms.fr).toBe('Sabra (fibre végétale)')
    for (const langue of LANGUES) {
      expect(noms[langue], langue).not.toMatch(/soie|silk|seda|حرير|ⵍⵃⵔⵉⵔ/i)
      expect(noms[langue], langue).toMatch(/sabra|صبرة|ⵚⴰⴱⵔⴰ/i)
    }
  })

  it('chaque code d’erreur levé par les migrations BM-04 a son texte dans les 5 langues', () => {
    const sql = lireSources()
      .migrations.filter((m) => m.nom.includes('bm04'))
      .map((m) => m.sql)
      .join('\n')
    const codes = new Set([...sql.matchAll(/raise exception '([a-z_]+)'/g)].map((m) => m[1]))
    // entier_json lève le code reçu : ceux de ses appels.
    for (const m of sql.matchAll(/entier_json\([^)]*'([a-z_]+)'\)/g)) codes.add(m[1])
    // Et ceux que l'écran lève avant l'envoi (photo.ts).
    for (const c of ['photo_heic', 'photo_illisible', 'photo_format_invalide', 'photo_trop_lourde']) codes.add(c)
    expect(codes.size).toBeGreaterThan(40)
    for (const langue of LANGUES) {
      const erreurs = (LOCALES[langue] as unknown as { erreurs: Record<string, string> }).erreurs
      const manquants = [...codes].filter((c) => typeof erreurs[c] !== 'string' || erreurs[c].trim() === '')
      expect(manquants, langue).toEqual([])
    }
  })

  it('français des pièces : espace insécable avant « ; : ! ? % » » et après « « », apostrophe droite', () => {
    const fautes: string[] = []
    const verifier = (cle: string, v: unknown) => {
      if (typeof v === 'string') {
        if (/ [;:!?%»]|« /.test(v)) fautes.push(`${cle} : ${v}`)
        if (v.includes('’')) fautes.push(`${cle} (apostrophe courbe) : ${v}`)
      } else if (v && typeof v === 'object') {
        for (const [k, x] of Object.entries(v)) verifier(`${cle}.${k}`, x)
      }
    }
    verifier('pieces', fr.pieces)
    const sql = lireSources()
      .migrations.filter((m) => m.nom.includes('bm04'))
      .map((m) => m.sql)
      .join('\n')
    for (const m of sql.matchAll(/raise exception '([a-z_]+)'/g)) verifier(`erreurs.${m[1]}`, (fr.erreurs as Record<string, string>)[m[1]])
    expect(fautes).toEqual([])
  })

  it('les cinq langues ont les mêmes textes de pièces (mêmes clés, mêmes variables)', () => {
    const feuilles = (o: unknown, pre = ''): Record<string, string> =>
      Object.entries(o as Record<string, unknown>).reduce<Record<string, string>>((acc, [k, v]) => {
        if (v && typeof v === 'object') Object.assign(acc, feuilles(v, `${pre}${k}.`))
        else acc[`${pre}${k}`] = String(v)
        return acc
      }, {})
    const reference = feuilles(fr.pieces)
    const variables = (s: string) => [...s.matchAll(/{{\s*(\w+)\s*}}/g)].map((m) => m[1]).sort()
    for (const langue of LANGUES) {
      const textes = feuilles((LOCALES[langue] as unknown as { pieces: unknown }).pieces)
      expect(Object.keys(textes).sort(), langue).toEqual(Object.keys(reference).sort())
      for (const [cle, v] of Object.entries(textes)) {
        expect(v.trim(), `${langue}.${cle}`).not.toBe('')
        expect(variables(v), `${langue}.${cle}`).toEqual(variables(reference[cle]))
      }
    }
  })
})
