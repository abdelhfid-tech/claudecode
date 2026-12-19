import { randomUUID } from 'node:crypto'
import { beforeAll, describe, expect, it } from 'vitest'
import ar from '../../src/i18n/locales/ar.json'
import en from '../../src/i18n/locales/en.json'
import es from '../../src/i18n/locales/es.json'
import fr from '../../src/i18n/locales/fr.json'
import zgh from '../../src/i18n/locales/zgh.json'
import { idPhoto, idPiece } from '../../src/features/pieces/fictives'
import { deposerPhotosFictives } from '../../src/features/pieces/photos-demo'
import {
  MATIERES,
  type CartePiece,
  type FichePiece,
  type ListeVitrine,
  type PageAtelierVitrine,
  type PieceConsole,
} from '../../src/features/pieces/types'
import { admin, backendDeTest, nouvelleBase, rpc, sql, type Base } from '../aide/base'

// Comptes et ateliers fictifs du seed (supabase/seed.sql, sections BM-02 à BM-04).
const id = (fin: string) => `00000000-0000-4000-8000-${fin.padStart(12, '0')}`
const ADMIN = id('a1') // Salma Alaoui : a préparé et envoyé les pièces du seed
const MODERATEUR = id('a2') // Karim Saidi
const COURSIER = id('a3') // ni administrateur ni modérateur
const LEILA = id('31')
const CARLOS = id('34')
const PROFIL_SEFFARINE = id('11')
const PROFIL_ATTARINE = id('17')
const DINANDERIE = id('1011') // artisan, en stock et sur commande, maâlem nommé
const CEDRE = id('1013') // artisan, sur commande seulement
const POTERIE = id('1014') // artisan, en stock seulement, sans présentation
const IDRISSI = id('1015') // coopérative, sans nom montré
const BABOUCHES = id('1016') // en attente de vérification
const BAZAR = id('1017') // commerçant : sa première pièce attend la relecture
const BASMA = id('1018') // commerçant : le catalogue de la boutique
const GRENIER = id('1019') // particulière : occasion seulement
const KETTANI = id('1020') // suspendu
const SIGNALEMENT_TAPIS = id('3006') // signalement fictif sur la pièce 16, par Carlos
const P = idPiece
const ACCORD = 'Prix et fiche relus au téléphone avec l’atelier (accord fictif de test).'
const LANGUES = ['fr', 'ar', 'en', 'es', 'zgh'] as const
const LOCALES = { fr, ar, en, es, zgh } as const

type Piece = PieceConsole

// ---------------------------------------------------------------------------
// Aides
// ---------------------------------------------------------------------------

const lire = (db: Base, piece: string, qui = ADMIN) => rpc<Piece>(db, qui, 'console_piece', { p_piece_id: piece })

/** Crée une pièce (brouillon) ; par défaut un objet en cuivre, en stock. */
const creer = (db: Base, vendeur: string, champs: Record<string, unknown> = {}, qui = ADMIN) =>
  rpc<Piece>(db, qui, 'console_creer_piece', {
    p_vendeur_id: vendeur,
    p_piece: {
      categorie: 'cuivre_laiton',
      titre: 'Pièce fictive de test',
      langue_origine: 'fr',
      prix_centimes: 50_000,
      etat: 'neuf',
      mode_vente: 'en_stock',
      stock: 2,
      // L'accord de l'atelier sur le prix et la fiche (R1), noté dès la création.
      accord_atelier: 'Prix et fiche lus avec l’atelier (accord fictif de test).',
      ...champs,
    },
  })

const modifier = (db: Base, p: Piece, champs: unknown, qui = ADMIN) =>
  rpc<Piece>(db, qui, 'console_modifier_piece', { p_piece_id: p.id, p_piece: champs as object, p_modifiee_le: p.modifie_le })

const publier = (db: Base, p: Piece, qui = ADMIN) =>
  rpc<Piece>(db, qui, 'console_publier_piece', { p_piece_id: p.id, p_modifiee_le: p.modifie_le })

const relire = (db: Base, p: Piece, decision: string, qui: string, motif: string | null = null) =>
  rpc<Piece>(db, qui, 'console_relire_piece', { p_piece_id: p.id, p_decision: decision, p_motif: motif, p_modifiee_le: p.modifie_le })

const retirer = (db: Base, p: Piece, motif: string | null, qui = ADMIN) =>
  rpc<Piece>(db, qui, 'console_retirer_piece', { p_piece_id: p.id, p_motif: motif, p_modifiee_le: p.modifie_le })

const fiche = (db: Base, piece: string, langue = 'fr', qui: string | null = null) =>
  rpc<FichePiece>(db, qui, 'vitrine_piece', { p_piece_id: piece, p_langue: langue })

const liste = (db: Base, filtres: Record<string, unknown> = {}, qui: string | null = null) =>
  rpc<ListeVitrine>(db, qui, 'vitrine_lister', { p_filtres: { langue: 'fr', ...filtres } })

const atelier = (db: Base, vendeur: string, langue = 'fr', qui: string | null = null) =>
  rpc<PageAtelierVitrine>(db, qui, 'vitrine_atelier', { p_vendeur_id: vendeur, p_langue: langue })

/** Toute la vitrine, page après page. */
async function toute(db: Base, filtres: Record<string, unknown> = {}, limite = 60): Promise<CartePiece[]> {
  const pieces: CartePiece[] = []
  let apres: string | null = null
  for (let i = 0; i < 50; i++) {
    const r: ListeVitrine = await liste(db, { ...filtres, limite, ...(apres ? { apres } : {}) })
    pieces.push(...r.pieces)
    if (!r.suivant) return pieces
    apres = r.suivant
  }
  throw new Error('pagination sans fin')
}

async function nbJournal(db: Base, action?: string, cible?: string): Promise<number> {
  const r = await admin<{ n: number }>(
    db,
    `select count(*)::int as n from public.journal
      where ($1::text is null or action = $1) and ($2::text is null or cible_id = $2)`,
    [action ?? null, cible ?? null],
  )
  return r[0].n
}

/** Une photo telle que la console l'envoie, une fois ses trois fichiers déposés. */
function photoPour(piece: string, o: Partial<{ id: string; largeur: number; hauteur: number; vue: string; poids: number }> = {}) {
  const pid = o.id ?? randomUUID()
  const base = `${piece}/${pid}/`
  return {
    id: pid,
    vue: o.vue ?? 'face',
    chemin_origine: `${base}origine.jpg`,
    chemin_origine_publique: `${base}origine-publique.jpg`,
    chemin_optimisee: `${base}optimisee.webp`,
    chemin_vignette: `${base}vignette.webp`,
    type_mime: 'image/jpeg',
    largeur_px: o.largeur ?? 1800,
    hauteur_px: o.hauteur ?? 1350,
    poids_octets: o.poids ?? 420_000,
  }
}

/** Dépose des fichiers dans la doublure du stockage (demo.fichiers), comme l'adaptateur. */
async function deposer(db: Base, ...chemins: string[]) {
  for (const c of chemins) {
    await admin(db, `insert into demo.fichiers (bucket, chemin, type_mime, donnees) values ('pieces', $1, 'image/jpeg', 'data:,')`, [c])
  }
}

async function ajouterPhoto(db: Base, p: Piece, o: Parameters<typeof photoPour>[1] = {}, qui = ADMIN) {
  const photo = photoPour(p.id, o)
  await deposer(db, photo.chemin_origine, photo.chemin_origine_publique, photo.chemin_optimisee, photo.chemin_vignette)
  return rpc<Piece>(db, qui, 'console_ajouter_photo', { p_piece_id: p.id, p_photo: photo, p_modifiee_le: p.modifie_le })
}

/** Une pièce en vitrine, prête pour un essai (atelier qui a déjà des pièces publiées). */
async function enVitrine(db: Base, vendeur = BASMA, champs: Record<string, unknown> = { categorie: 'tissage', titre: 'Coussin fictif en lin' }) {
  const p = await publier(db, await ajouterPhoto(db, await creer(db, vendeur, champs)))
  expect(p.statut).toBe('publiee')
  return p
}

// ---------------------------------------------------------------------------
// Critères d'acceptation (côté serveur)
// ---------------------------------------------------------------------------

describe('BM-04 · critères d’acceptation (base de données)', () => {
  it("Une pièce en « à relire » n'apparaît pas dans la vitrine, même par son adresse.", async () => {
    const db = await nouvelleBase(true)
    // Les deux premières pièces du Bazar Attarine attendent la relecture.
    for (const n of [21, 22]) expect((await lire(db, P(n))).statut).toBe('a_relire')

    // Ni dans la liste (22 pièces en vitrine), ni par la recherche de son titre, ni sur la page de l'atelier.
    const vitrine = (await toute(db)).map((p) => p.id)
    expect(vitrine).toHaveLength(22)
    expect(vitrine).not.toContain(P(21))
    expect(vitrine).not.toContain(P(22))
    expect((await liste(db, { recherche: 'lanterne laiton verres' })).pieces.map((p) => p.id)).not.toContain(P(21))
    expect((await atelier(db, BAZAR)).pieces).toEqual([])

    // Ni par son adresse : la même réponse pour le public, une acheteuse, l'atelier lui-même et l'équipe.
    for (const qui of [null, LEILA, PROFIL_ATTARINE, ADMIN]) {
      for (const n of [21, 22]) {
        await expect(fiche(db, P(n), 'fr', qui), `${n} (${qui})`).rejects.toMatchObject({ code: 'piece_introuvable' })
      }
    }
    // Ni par ses photos (règle de lecture du stockage) : seuls l'atelier et l'équipe les lisent.
    const chemin = (await lire(db, P(21))).photos[0].chemin_origine
    for (const qui of [null, LEILA]) expect(await rpc(db, qui, 'photo_lisible', { p_chemin: chemin })).toBe(false)
    for (const qui of [PROFIL_ATTARINE, MODERATEUR]) expect(await rpc(db, qui, 'photo_lisible', { p_chemin: chemin })).toBe(true)
    // Ni en lisant la table : fermée au public, vide pour une acheteuse.
    await expect(sql(db, null, 'select id from public.pieces where id = $1', [P(21)])).rejects.toThrow(/permission denied/)
    expect(await sql(db, LEILA, 'select id from public.pieces where id = $1', [P(21)])).toEqual([])

    // Brouillon, retirée, atelier suspendu, atelier en attente, adresse inventée ou piégée : la même réponse.
    for (const x of [P(11), P(8), P(30), P(19), id('40ff'), 'pas-une-piece', "x'; drop table public.pieces; --", '']) {
      await expect(fiche(db, x), x).rejects.toMatchObject({ code: 'piece_introuvable' })
    }

    // Relue et publiée par un autre membre de l'équipe : elle apparaît ; l'autre reste cachée.
    const relue = await relire(db, await lire(db, P(21), MODERATEUR), 'publier', MODERATEUR)
    expect(relue).toMatchObject({ statut: 'publiee', relue_par: MODERATEUR, visible: true })
    expect((await fiche(db, P(21))).titre).toBe('Lanterne en laiton et verres de couleur')
    expect((await toute(db)).map((p) => p.id)).toContain(P(21))
    await expect(fiche(db, P(22))).rejects.toMatchObject({ code: 'piece_introuvable' })
  })

  it("Un particulier fictif ne peut pas publier dans « céramique » en neuf.", async () => {
    const db = await nouvelleBase(true)
    const avant = await admin<{ n: number }>(db, 'select count(*)::int as n from public.pieces')
    const lignes = await nbJournal(db)
    const refus = { code: 'particulier_occasion_seulement' }

    // À la création : céramique en neuf, céramique en occasion (catégorie fermée aux particuliers), du neuf dans « occasion ».
    await expect(creer(db, GRENIER, { categorie: 'ceramique', etat: 'neuf', titre: 'Bol en céramique neuf' })).rejects.toMatchObject(refus)
    await expect(creer(db, GRENIER, { categorie: 'ceramique', etat: 'occasion', titre: 'Bol en céramique' })).rejects.toMatchObject(refus)
    await expect(creer(db, GRENIER, { categorie: 'occasion', etat: 'neuf', titre: 'Bol neuf' })).rejects.toMatchObject(refus)

    // En corrigeant sa pièce en vitrine (plateau ancien, n° 28).
    const p28 = await lire(db, P(28))
    expect(p28).toMatchObject({ etat: 'occasion', statut: 'publiee', vendeur: { type: 'particulier' } })
    await expect(modifier(db, p28, { categorie: 'ceramique', etat: 'neuf' })).rejects.toMatchObject(refus)
    await expect(modifier(db, p28, { categorie: 'ceramique' })).rejects.toMatchObject(refus)
    await expect(modifier(db, p28, { etat: 'neuf' })).rejects.toMatchObject(refus)

    // Même en écrivant dans la table en propriétaire de la base : le déclencheur tient la règle (R6).
    await expect(
      admin(db, `update public.pieces set etat = 'neuf', categorie_id = (select id from public.categories where code = 'ceramique') where id = $1`, [P(28)]),
    ).rejects.toThrow(/particulier_occasion_seulement/)
    await expect(
      admin(
        db,
        `insert into public.pieces (vendeur_id, categorie_id, titre, langue_origine, prix_centimes, etat, mode_vente, stock, statut, publiee_le)
         select $1, id, 'Bol neuf publié', 'fr', 10000, 'neuf', 'en_stock', 1, 'publiee', now() from public.categories where code = 'ceramique'`,
        [GRENIER],
      ),
    ).rejects.toThrow(/particulier_occasion_seulement/)

    // Rien n'a bougé.
    expect(await lire(db, P(28))).toMatchObject({ etat: 'occasion', categorie: { code: 'occasion' }, modifie_le: p28.modifie_le })
    expect(await admin(db, 'select count(*)::int as n from public.pieces')).toEqual(avant)
    expect(await nbJournal(db)).toBe(lignes)

    // Ce qui est permis passe : une pièce d'occasion dans « occasion », publiée (l'atelier a déjà des pièces en vitrine).
    const theiere = await enVitrine(db, GRENIER, { categorie: 'occasion', etat: 'occasion', titre: 'Théière ancienne en métal argenté' })
    expect((await fiche(db, theiere.id)).etat).toBe('occasion')

    // Une catégorie ouverte plus tard aux particuliers n'ouvre que l'occasion.
    await admin(db, `update public.categories set ouverte_particuliers = true where code = 'ceramique'`)
    await expect(creer(db, GRENIER, { categorie: 'ceramique', etat: 'neuf', titre: 'Bol en céramique neuf' })).rejects.toMatchObject(refus)
    expect((await creer(db, GRENIER, { categorie: 'ceramique', etat: 'occasion', titre: 'Bol ancien en céramique' })).statut).toBe('brouillon')

    // Une catégorie refermée aux particuliers cache aussitôt leurs pièces, sans y toucher.
    await admin(db, `update public.categories set ouverte_particuliers = false where code = 'occasion'`)
    await expect(fiche(db, P(28))).rejects.toMatchObject({ code: 'piece_introuvable' })
    expect((await lire(db, P(28))).visible).toBe(false)
  })

  it("La photo d'origine reste accessible depuis la fiche.", async () => {
    const db = await nouvelleBase(true)
    await deposerPhotosFictives(db)
    const stockage = backendDeTest(db).stockage

    // La fiche donne, pour chaque photo, le chemin de l'original à côté de la copie optimisée.
    const f = await fiche(db, P(1))
    expect(f.photos.map((p) => p.id)).toEqual([idPhoto(1, 1), idPhoto(1, 2), idPhoto(1, 3)])
    const principale = f.photos[0]
    expect(principale).toMatchObject({ origine: `${P(1)}/${idPhoto(1, 1)}/origine.svg`, largeur_px: 1600, hauteur_px: 1200 })
    expect(principale.origine).not.toBe(principale.optimisee)

    // Le fichier d'origine se lit, par tout le monde (la pièce est en vitrine), et n'est pas la copie.
    const adresse = await stockage.adresse('pieces', principale.origine)
    expect(adresse).toMatch(/^data:image\/svg\+xml;base64,/)
    expect(adresse).not.toBe(await stockage.adresse('pieces', principale.optimisee))
    for (const qui of [null, LEILA]) expect(await rpc(db, qui, 'photo_lisible', { p_chemin: principale.origine })).toBe(true)

    // Il ne se remplace ni ne s'efface (R2), par le stockage ni en base, même en propriétaire.
    await expect(stockage.supprimer('pieces', principale.origine)).rejects.toMatchObject({ code: 'suppression_interdite' })
    // Le public ne dépose rien (règle de dépôt du bucket, appliquée aussi par la doublure).
    await expect(stockage.deposer('pieces', principale.origine, new Blob(['autre'], { type: 'image/jpeg' }))).rejects.toMatchObject({
      code: 'acces_refuse',
    })
    // L'équipe non plus ne remplace un fichier déjà déposé.
    const equipe = backendDeTest(db)
    await equipe.auth.incarner(ADMIN)
    const depose = `${P(1)}/${randomUUID()}/origine.jpg`
    await equipe.stockage.deposer('pieces', depose, new Blob(['un'], { type: 'image/jpeg' }))
    await expect(equipe.stockage.deposer('pieces', depose, new Blob(['autre'], { type: 'image/jpeg' }))).rejects.toMatchObject({
      code: 'depot_echoue',
    })
    expect(await stockage.adresse('pieces', principale.origine)).toBe(adresse)
    for (const changement of [`chemin_origine = 'autre.jpg'`, 'largeur_px = 10', `type_mime = 'image/png'`, 'piece_id = piece_id', 'cree_le = now()']) {
      const attendu = changement === 'piece_id = piece_id' ? null : /photo_origine_inalterable/
      const essai = admin(db, `update public.photos set ${changement} where id = $1`, [principale.id])
      if (attendu) await expect(essai, changement).rejects.toThrow(attendu)
      else await essai
    }
    await expect(admin(db, 'delete from public.photos where id = $1', [principale.id])).rejects.toThrow(/suppression_interdite/)
    await expect(admin(db, 'truncate public.photos')).rejects.toThrow(/suppression_interdite/)

    // Retirée de la fiche, la photo n'est plus montrée au public ; son original reste gardé et l'équipe le retrouve.
    const apres = await rpc<Piece>(db, ADMIN, 'console_retirer_photo', { p_photo_id: principale.id, p_modifiee_le: (await lire(db, P(1))).modifie_le })
    const f2 = await fiche(db, P(1))
    expect(f2.photos.map((p) => [p.id, p.ordre])).toEqual([
      [idPhoto(1, 2), 1],
      [idPhoto(1, 3), 2],
    ])
    expect(apres.photos.find((p) => p.id === principale.id)).toMatchObject({ chemin_origine: principale.origine, retiree_le: expect.any(String) })
    expect(await equipe.stockage.adresse('pieces', principale.origine)).toBe(adresse)
    expect(await stockage.adresse('pieces', principale.origine)).toBe('')
    expect(await rpc(db, null, 'photo_lisible', { p_chemin: principale.origine })).toBe(false)
    expect(await rpc(db, MODERATEUR, 'photo_lisible', { p_chemin: principale.origine })).toBe(true)
    // Une photo retirée ne revient pas d'elle-même dans la fiche.
    await expect(admin(db, 'update public.photos set retiree_le = null where id = $1', [principale.id])).rejects.toThrow(/photo_origine_inalterable/)
  })

  it(
    "(Export) Une pièce enregistrée avec ses dimensions, son poids et ses matières les affiche sur sa fiche, en centimètres et dans la langue choisie ; une pièce sans ces champs s'enregistre et se publie quand même.",
    async () => {
      const db = await nouvelleBase(true)
      const champs = { longueur_mm: 225, largeur_mm: 150, hauteur_mm: 90, poids_g: 800, matieres: ['bois_cedre', 'laiton'] }
      const coffret = await creer(db, CEDRE, {
        categorie: 'cedre',
        titre: 'Boîte à bijoux en cèdre et laiton',
        mode_vente: 'sur_commande',
        delai_jours: 12,
        ...champs,
      })
      expect(coffret).toMatchObject({ ...champs, stock: null, delai_jours: 12 })
      const publiee = await publier(db, await ajouterPhoto(db, coffret))
      expect(publiee.statut).toBe('publiee')
      // La fiche rend les mesures telles quelles (millimètres, grammes, codes) dans chaque langue :
      // l'écran les met en centimètres et nomme les matières dans la langue (tests/ui/bm04-vitrine.test.tsx).
      for (const langue of LANGUES) expect(await fiche(db, coffret.id, langue), langue).toMatchObject(champs)

      // Une pièce sans ces champs s'enregistre, se publie, et sa fiche n'en dit rien.
      const simple = await creer(db, BASMA, { categorie: 'tissage', titre: 'Coussin en lin brodé' })
      const vide = { longueur_mm: null, largeur_mm: null, hauteur_mm: null, poids_g: null, matieres: [], fragile: false, contact_alimentaire: false }
      expect(simple).toMatchObject(vide)
      expect((await publier(db, await ajouterPhoto(db, simple))).statut).toBe('publiee')
      expect(await fiche(db, simple.id)).toMatchObject(vide)

      // Les effacer d'une pièce en vitrine (null) : elle y reste.
      const effacee = await modifier(db, publiee, {
        longueur_mm: null, largeur_mm: null, hauteur_mm: null, poids_g: null, matieres: null, accord_atelier: ACCORD,
      })
      expect(effacee).toMatchObject({ ...vide, statut: 'publiee', visible: true })
      expect(await fiche(db, coffret.id)).toMatchObject(vide)
    },
  )

  it(
    '(Export) Un poids ou une dimension nuls, négatifs ou hors plafond, ou une matière inconnue, sont refusés par le serveur avec un message clair.',
    async () => {
      const db = await nouvelleBase(true)
      const temoin = await creer(db, BASMA, { categorie: 'tissage', titre: 'Coussin témoin', longueur_mm: 500, largeur_mm: 400, poids_g: 300, matieres: ['coton'] })
      const cas: Array<[Record<string, unknown>, string]> = []
      for (const champ of ['longueur_mm', 'largeur_mm', 'hauteur_mm']) {
        for (const v of [0, -1, -250, 10_001, 1e9, 12.5, '300', true, [300], {}]) cas.push([{ [champ]: v }, 'dimension_invalide'])
      }
      for (const v of [0, -1, -800, 500_001, 1e12, 2.5, '800', false]) cas.push([{ poids_g: v }, 'poids_invalide'])
      for (const v of [['plastique'], ['LAINE'], ['laine '], [''], [1], [null], 'laine', { laine: true }, ['laine', 'bambou']]) {
        cas.push([{ matieres: v }, 'matiere_inconnue'])
      }
      cas.push([{ matieres: ['laine', 'coton', 'laine'] }, 'matiere_en_double'])

      const lignes = await nbJournal(db)
      for (const [champs, code] of cas) {
        await expect(creer(db, BASMA, { categorie: 'tissage', ...champs }), JSON.stringify(champs)).rejects.toMatchObject({ code })
        await expect(modifier(db, temoin, champs), JSON.stringify(champs)).rejects.toMatchObject({ code })
      }
      // Rien n'a été écrit.
      expect(await lire(db, temoin.id)).toMatchObject({ longueur_mm: 500, poids_g: 300, matieres: ['coton'], modifie_le: temoin.modifie_le })
      expect(await nbJournal(db)).toBe(lignes)

      // Un message clair dans chaque langue (jamais « une erreur est survenue »), qui dit les bornes.
      for (const l of LANGUES) {
        const erreurs = LOCALES[l].erreurs as Record<string, string>
        for (const code of ['dimension_invalide', 'poids_invalide', 'matiere_inconnue', 'matiere_en_double']) {
          expect(erreurs[code], `${l}.${code}`).toBeTruthy()
          expect(erreurs[code], `${l}.${code}`).not.toBe(erreurs.erreur_inconnue)
        }
      }
      expect(fr.erreurs.dimension_invalide).toMatch(/1\.000 cm/)
      expect(fr.erreurs.poids_invalide).toMatch(/500 kg/)

      // Les bornes elles-mêmes passent : 1 mm, 10 000 mm, 500 kg, toutes les matières.
      const bornes = await modifier(db, temoin, { longueur_mm: 10_000, largeur_mm: 1, hauteur_mm: 10_000, poids_g: 500_000, matieres: [...MATIERES] })
      expect(bornes).toMatchObject({ longueur_mm: 10_000, largeur_mm: 1, hauteur_mm: 10_000, poids_g: 500_000, matieres: [...MATIERES] })
      expect((await modifier(db, bornes, { poids_g: 1 })).poids_g).toBe(1)

      // La table elle-même refuse ce qui passerait à côté des fonctions (seconde barrière).
      for (const changement of ['poids_g = 0', 'poids_g = 500001', 'longueur_mm = -1', 'hauteur_mm = 10001']) {
        await expect(admin(db, `update public.pieces set ${changement} where id = $1`, [temoin.id]), changement).rejects.toThrow(/check/)
      }
    },
  )

  it(
    "(Export) Une photo principale fictive de 480 × 480 pixels déclenche l'avertissement dans la console, sans bloquer la publication.",
    async () => {
      const db = await nouvelleBase(true)
      const p21 = await lire(db, P(21), MODERATEUR)
      expect(p21.photos[0]).toMatchObject({ largeur_px: 480, hauteur_px: 480, ordre: 1 })
      expect(p21).toMatchObject({ statut: 'a_relire', photo_principale_petite: true, photo_min_px: 500 })
      // La liste de la console a aussi la taille de la photo principale.
      const file = await rpc<{ pieces: Array<{ id: string; photo: { largeur_px: number; hauteur_px: number } | null }> }>(
        db, MODERATEUR, 'console_lister_pieces', { p_filtre: { statut: 'a_relire' } },
      )
      expect(file.pieces.find((x) => x.id === P(21))?.photo).toMatchObject({ largeur_px: 480, hauteur_px: 480 })
      // Les autres pièces du seed n'ont pas l'avertissement.
      expect((await lire(db, P(1))).photo_principale_petite).toBe(false)

      // La relecture la publie quand même ; l'avertissement reste pour l'équipe.
      const publiee = await relire(db, p21, 'publier', MODERATEUR)
      expect(publiee).toMatchObject({ statut: 'publiee', photo_principale_petite: true })
      expect((await fiche(db, P(21))).photos[0]).toMatchObject({ largeur_px: 480, hauteur_px: 480 })

      // Le seuil porte sur le côté le plus court : 1600 × 499 avertit, 500 × 500 non.
      let etroite = await ajouterPhoto(db, await creer(db, BASMA, { categorie: 'tissage', titre: 'Coussin en photo étroite' }), { largeur: 1600, hauteur: 499 })
      expect(etroite.photo_principale_petite).toBe(true)
      expect((await ajouterPhoto(db, await creer(db, BASMA, { categorie: 'tissage', titre: 'Coussin carré' }), { largeur: 500, hauteur: 500 })).photo_principale_petite).toBe(false)
      expect((await publier(db, etroite)).statut).toBe('publiee')
      // Une grande photo rangée en premier : plus d'avertissement.
      etroite = await ajouterPhoto(db, await lire(db, etroite.id), { largeur: 1800, hauteur: 1350, vue: 'detail' })
      const rangee = await rpc<Piece>(db, ADMIN, 'console_ranger_photos', {
        p_piece_id: etroite.id,
        p_photos: [{ id: etroite.photos[1].id, vue: 'face' }, { id: etroite.photos[0].id, vue: 'detail' }],
        p_modifiee_le: etroite.modifie_le,
      })
      expect(rangee.photo_principale_petite).toBe(false)

      // Le seuil est un réglage de la console (photo_principale_min_px) : à 400 px, la photo de 480 px passe.
      await rpc(db, ADMIN, 'modifier_reglage', { p_cle: 'photo_principale_min_px', p_valeur: 400 })
      expect(await lire(db, P(21))).toMatchObject({ photo_min_px: 400, photo_principale_petite: false })
      for (const v of [99, 5001, 499.5, '"500"']) {
        await expect(rpc(db, ADMIN, 'modifier_reglage', { p_cle: 'photo_principale_min_px', p_valeur: v }), String(v)).rejects.toMatchObject({
          code: 'valeur_reglage_invalide',
        })
      }
    },
  )
})

// ---------------------------------------------------------------------------
// Accès directs aux tables
// ---------------------------------------------------------------------------

describe('BM-04 · accès directs aux tables : fermés', () => {
  let db: Base
  beforeAll(async () => {
    db = await nouvelleBase(true)
  })

  /** Table, colonne à modifier, et ce qui rattache une ligne à l'atelier Dinanderie Benjelloun. */
  const TABLES: Array<[string, string, string]> = [
    ['pieces', 'titre', `vendeur_id = '${DINANDERIE}'`],
    ['photos', 'vue', `piece_id in (select id from public.pieces where vendeur_id = '${DINANDERIE}')`],
    ['traductions', 'titre', `piece_id in (select id from public.pieces where vendeur_id = '${DINANDERIE}')`],
    ['presentations_ateliers', 'appellation', `vendeur_id = '${DINANDERIE}'`],
  ]

  it.each(TABLES)('%s : le public ne lit rien, un acheteur ne voit rien, un vendeur ne voit que ce qui est à lui, l’équipe voit tout', async (table, _c, aLui) => {
    const total = (await admin<{ n: number }>(db, `select count(*)::int as n from public.${table}`))[0].n
    const siens = (await admin<{ n: number }>(db, `select count(*)::int as n from public.${table} where ${aLui}`))[0].n
    expect(total).toBeGreaterThan(siens)
    expect(siens).toBeGreaterThan(0)
    await expect(sql(db, null, `select * from public.${table}`)).rejects.toThrow(/permission denied/)
    for (const qui of [LEILA, CARLOS, COURSIER]) expect(await sql(db, qui, `select * from public.${table}`), qui).toEqual([])
    const vendeur = await sql(db, PROFIL_SEFFARINE, `select * from public.${table}`)
    expect(vendeur).toHaveLength(siens)
    const aEux = await sql<{ n: number }>(db, PROFIL_SEFFARINE, `select count(*)::int as n from public.${table} where not (${aLui})`)
    expect(aEux[0].n).toBe(0)
    for (const qui of [ADMIN, MODERATEUR]) expect(await sql(db, qui, `select * from public.${table}`)).toHaveLength(total)
  })

  it.each(TABLES)('%s : aucune écriture directe, pour personne (public, acheteur, vendeur, équipe)', async (table, colonne) => {
    const avant = await admin(db, `select * from public.${table} order by 1`)
    for (const qui of [null, LEILA, PROFIL_SEFFARINE, MODERATEUR, ADMIN]) {
      for (const requete of [
        `insert into public.${table} default values`,
        `update public.${table} set ${colonne} = ${colonne}`,
        `delete from public.${table}`,
        `truncate public.${table}`,
      ]) {
        await expect(sql(db, qui, requete), `${requete} (${qui})`).rejects.toThrow(/permission denied/)
      }
    }
    expect(await admin(db, `select * from public.${table} order by 1`)).toEqual(avant)
  })

  it('matieres : tout le monde lit le vocabulaire (24 codes), personne ne l’écrit directement', async () => {
    for (const qui of [null, LEILA, ADMIN]) {
      const lignes = await sql<{ code: string }>(db, qui, 'select code from public.matieres order by ordre')
      expect(lignes.map((l) => l.code)).toEqual([...MATIERES])
    }
    for (const qui of [null, LEILA, PROFIL_SEFFARINE, ADMIN]) {
      for (const requete of [
        `insert into public.matieres (code, noms, ordre) values ('plastique', '{"fr":"P","ar":"P","en":"P","es":"P","zgh":"P"}', 999)`,
        `update public.matieres set ordre = ordre + 1000`,
        `delete from public.matieres`,
        `truncate public.matieres`,
      ]) {
        await expect(sql(db, qui, requete), `${requete} (${qui})`).rejects.toThrow(/permission denied/)
      }
    }
  })

  it('les aides internes de BM-04 ne s’appellent pas directement ; la vitrine est ouverte à tous, la console aux connectés (puis à l’équipe)', async () => {
    const droits = await admin<{ f: string; anon: boolean; connecte: boolean }>(
      db,
      `select p.oid::regprocedure::text as f,
              has_function_privilege('anon', p.oid, 'execute') as anon,
              has_function_privilege('authenticated', p.oid, 'execute') as connecte
         from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'public' and p.proname = any ($1::text[])
        order by 1`,
      [
        [
          'pieces_avant_ecriture', 'pieces_ineffacables', 'photos_origine_inalterable', 'traductions_avant_ecriture',
          'presentations_avant_ecriture', 'uuid_ou_null', 'noms_matiere_valides', 'pieces_visibles', 'texte_piece',
          'atelier_public', 'photo_principale', 'carte_piece', 'texte_recherche_piece', 'fichier_existe', 'entier_json',
          'booleen_json', 'piece_depuis_saisie', 'nom_profil', 'piece_console', 'piece_a_modifier', 'piece_mettre_en_vitrine',
          'piece_retirer',
        ],
      ],
    )
    expect(droits).toHaveLength(22)
    expect(droits.filter((d) => d.anon || d.connecte)).toEqual([])
    // Appel direct par l'équipe : refusé aussi.
    await expect(rpc(db, ADMIN, 'pieces_visibles')).rejects.toMatchObject({ code: 'acces_refuse' })
    await expect(rpc(db, ADMIN, 'piece_a_modifier', { p_piece_id: P(1), p_modifiee_le: null })).rejects.toMatchObject({ code: 'acces_refuse' })

    const publiques = await admin<{ f: string; anon: boolean; connecte: boolean }>(
      db,
      `select p.proname as f, has_function_privilege('anon', p.oid, 'execute') as anon,
              has_function_privilege('authenticated', p.oid, 'execute') as connecte
         from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'public' and (p.proname like 'vitrine\\_%' or p.proname like 'console\\_%piece%'
              or p.proname like 'console\\_%photo%' or p.proname like 'console\\_%traduction%' or p.proname = 'console_modifier_presentation')`,
    )
    expect(publiques.length).toBeGreaterThanOrEqual(17)
    for (const d of publiques) {
      if (d.f.startsWith('vitrine_')) expect(d, d.f).toMatchObject({ anon: true, connecte: true })
      else expect(d, d.f).toMatchObject({ anon: false, connecte: true })
    }
  })
})

// ---------------------------------------------------------------------------
// Règles métier et cas limites
// ---------------------------------------------------------------------------

describe('BM-04 · relecture de la première pièce (quatre yeux)', () => {
  it('la première pièce d’un atelier passe par un autre membre de l’équipe ; les suivantes se publient directement', async () => {
    const db = await nouvelleBase(true)
    // Salma a préparé et envoyé les pièces du Bazar Attarine : elle ne peut pas les relire.
    const p21 = await lire(db, P(21))
    expect(p21).toMatchObject({ premiere_piece: true, peut_relire: false, soumise_par: ADMIN })
    expect((await lire(db, P(21), MODERATEUR)).peut_relire).toBe(true)
    await expect(relire(db, p21, 'publier', ADMIN)).rejects.toMatchObject({ code: 'relecture_par_soi_interdite' })
    await expect(relire(db, p21, 'publier', COURSIER)).rejects.toMatchObject({ code: 'acces_refuse' })
    await expect(relire(db, p21, 'publier', PROFIL_ATTARINE)).rejects.toMatchObject({ code: 'acces_refuse' })

    // Une autre pièce du même atelier, préparée et envoyée par Karim : elle attend aussi, et c'est Salma qui peut la relire.
    const troisieme = await publier(db, await ajouterPhoto(db, await creer(db, BAZAR, { titre: 'Théière en laiton' }, MODERATEUR), {}, MODERATEUR), MODERATEUR)
    expect(troisieme).toMatchObject({ statut: 'a_relire', soumise_par: MODERATEUR, cree_par: MODERATEUR })
    expect(await nbJournal(db, 'piece.envoyee_relecture', troisieme.id)).toBe(1)
    await expect(relire(db, troisieme, 'publier', MODERATEUR)).rejects.toMatchObject({ code: 'relecture_par_soi_interdite' })

    // Renvoyer demande un motif (montré au vendeur).
    const p22 = await lire(db, P(22), MODERATEUR)
    await expect(relire(db, p22, 'renvoyer', MODERATEUR)).rejects.toMatchObject({ code: 'motif_requis' })
    await expect(relire(db, p22, 'renvoyer', MODERATEUR, '  ab ')).rejects.toMatchObject({ code: 'motif_trop_court' })
    await expect(relire(db, p22, 'peut-etre', MODERATEUR)).rejects.toMatchObject({ code: 'decision_invalide' })
    const renvoyee = await relire(db, p22, 'renvoyer', MODERATEUR, 'Le prix semble trop bas pour du laiton gravé (motif fictif).')
    expect(renvoyee).toMatchObject({ statut: 'brouillon', motif_statut: 'Le prix semble trop bas pour du laiton gravé (motif fictif).', relue_par: MODERATEUR })
    expect(await nbJournal(db, 'piece.relue_renvoyee', P(22))).toBe(1)
    await expect(relire(db, renvoyee, 'publier', ADMIN)).rejects.toMatchObject({ code: 'piece_pas_a_relire' })

    // Karim publie la première : l'atelier a désormais une pièce en vitrine.
    expect((await relire(db, await lire(db, P(21), MODERATEUR), 'publier', MODERATEUR)).statut).toBe('publiee')
    expect(await nbJournal(db, 'piece.relue_publiee', P(21))).toBe(1)
    // La pièce renvoyée, corrigée avec l'accord de l'atelier, repasse par la relecture ; une nouvelle se publie directement.
    const corrigee = await modifier(db, await lire(db, P(22)), { prix_centimes: 89_000, accord_atelier: ACCORD })
    expect(corrigee).toMatchObject({ premiere_piece: false, relecture_requise: true, accord_valide: true })
    const renvoyeeDeNouveau = await publier(db, corrigee)
    expect(renvoyeeDeNouveau).toMatchObject({ statut: 'a_relire', soumise_par: ADMIN })
    expect((await relire(db, await lire(db, P(22), MODERATEUR), 'publier', MODERATEUR)).statut).toBe('publiee')
    const nouvelle = await publier(db, await ajouterPhoto(db, await creer(db, BAZAR, { titre: 'Plateau en laiton, 30 cm' })))
    expect(nouvelle.statut).toBe('publiee')
    expect(await nbJournal(db, 'piece.publiee', nouvelle.id)).toBe(1)
    // Celle qui attendait encore peut être relue par Salma, et une pièce retirée puis remise revient sans relecture.
    expect((await relire(db, await lire(db, troisieme.id), 'publier', ADMIN)).statut).toBe('publiee')
    const retiree = await retirer(db, await lire(db, P(21)), 'Photo à refaire (motif fictif).')
    expect(retiree).toMatchObject({ statut: 'retiree', motif_statut: 'Photo à refaire (motif fictif).', visible: false })
    expect((await publier(db, retiree)).statut).toBe('publiee')
  })
})

describe('BM-04 · publication : photo, atelier vérifié, interrupteur', () => {
  it('sans photo, atelier en attente ou suspendu : refusée ; une pièce publiée ne se republie pas, un brouillon ne se retire pas', async () => {
    const db = await nouvelleBase(true)
    const sansPhoto = await creer(db, BASMA, { categorie: 'tissage', titre: 'Coussin sans photo' })
    await expect(publier(db, sansPhoto)).rejects.toMatchObject({ code: 'piece_sans_photo' })
    // Babouches Fassi attend sa vérification : sa pièce (avec photo) attend aussi.
    await expect(publier(db, await lire(db, P(19)))).rejects.toMatchObject({ code: 'vendeur_en_attente' })
    // Un atelier suspendu : la pièce se prépare, ne se publie pas.
    const kettani = await ajouterPhoto(db, await creer(db, KETTANI, { titre: 'Lanterne de table' }))
    await expect(publier(db, kettani)).rejects.toMatchObject({ code: 'vendeur_suspendu' })
    expect((await lire(db, kettani.id)).statut).toBe('brouillon')

    const enLigne = await lire(db, P(4))
    await expect(publier(db, enLigne)).rejects.toMatchObject({ code: 'statut_piece_invalide' })
    await expect(retirer(db, await lire(db, P(11)), 'Motif fictif suffisant')).rejects.toMatchObject({ code: 'statut_piece_invalide' })
    await expect(retirer(db, enLigne, null)).rejects.toMatchObject({ code: 'motif_requis' })
    await expect(retirer(db, enLigne, '   ')).rejects.toMatchObject({ code: 'motif_requis' })
    await expect(retirer(db, enLigne, ' . ')).rejects.toMatchObject({ code: 'motif_trop_court' })
    await expect(retirer(db, enLigne, 'x'.repeat(501))).rejects.toMatchObject({ code: 'texte_trop_long' })
  })

  it('interrupteur « vitrine » éteint : rien n’est public (fiches, photos, signalements) ; la console continue, publication comprise', async () => {
    const db = await nouvelleBase(true)
    const prete = await ajouterPhoto(db, await creer(db, BASMA, { categorie: 'tissage', titre: 'Coussin prêt' }))
    const photoP1 = (await lire(db, P(1))).photos[0].chemin_optimisee
    expect(await rpc(db, null, 'photo_lisible', { p_chemin: photoP1 })).toBe(true)
    await rpc(db, ADMIN, 'basculer_interrupteur', { p_nom: 'vitrine', p_allume: false })
    for (const qui of [null, LEILA, ADMIN]) {
      await expect(liste(db, {}, qui)).rejects.toMatchObject({ code: 'fonction_eteinte' })
      await expect(fiche(db, P(1), 'fr', qui)).rejects.toMatchObject({ code: 'fonction_eteinte' })
      await expect(atelier(db, DINANDERIE, 'fr', qui)).rejects.toMatchObject({ code: 'fonction_eteinte' })
    }
    // Les photos d'une pièce en vitrine ne se lisent plus par le public (avant : vrai) ; l'atelier et l'équipe, si.
    for (const qui of [null, LEILA]) {
      expect(await rpc(db, qui, 'photo_lisible', { p_chemin: photoP1 }), String(qui)).toBe(false)
      expect(await rpc(db, qui, 'piece_publique', { p_piece_id: P(1) }), String(qui)).toBe(false)
    }
    for (const qui of [PROFIL_SEFFARINE, ADMIN, MODERATEUR]) expect(await rpc(db, qui, 'photo_lisible', { p_chemin: photoP1 }), qui).toBe(true)
    // On ne signale pas une pièce que personne ne voit.
    await expect(
      rpc(db, LEILA, 'signaler', { p_cible_type: 'piece', p_cible_id: P(1), p_motif: 'description_trompeuse', p_details: 'Signalement fictif.' }),
    ).rejects.toMatchObject({ code: 'cible_inconnue' })

    // La console prépare le catalogue avant l'ouverture : publier, relire, corriger, retirer (décision 128).
    const publiee = await publier(db, prete)
    expect(publiee).toMatchObject({ statut: 'publiee', visible: true, vitrine_allumee: false })
    expect((await relire(db, await lire(db, P(21), MODERATEUR), 'publier', MODERATEUR)).statut).toBe('publiee')
    expect((await modifier(db, publiee, { prix_centimes: 60_000, accord_atelier: ACCORD })).prix_centimes).toBe(60_000)
    expect((await retirer(db, await lire(db, P(4)), 'Retrait pendant la coupure (fictif).')).statut).toBe('retiree')
    expect((await rpc<{ pieces: unknown[] }>(db, ADMIN, 'console_lister_pieces', {})).pieces.length).toBeGreaterThan(0)

    await rpc(db, ADMIN, 'basculer_interrupteur', { p_nom: 'vitrine', p_allume: true })
    expect((await lire(db, prete.id)).vitrine_allumee).toBe(true)
    const vitrine = (await toute(db)).map((p) => p.id)
    expect(vitrine).toHaveLength(23) // + la nouvelle et la pièce 21, − la pièce 4 retirée
    expect(vitrine).toContain(prete.id)
    expect(await rpc(db, null, 'photo_lisible', { p_chemin: photoP1 })).toBe(true)
  })
})

describe('BM-04 · double clic et modifications croisées', () => {
  it('le second geste fait avec une pièce déjà changée est refusé (piece_modifiee) : rien n’est fait deux fois', async () => {
    const db = await nouvelleBase(true)
    const prete = await ajouterPhoto(db, await creer(db, BASMA, { categorie: 'tissage', titre: 'Coussin double clic' }))
    // Deux clics sur « Publier » : le premier passe, le second lit une pièce déjà changée.
    const [a, b] = await Promise.allSettled([publier(db, prete), publier(db, prete)])
    expect(a.status).toBe('fulfilled')
    expect(b).toMatchObject({ status: 'rejected', reason: { code: 'piece_modifiee' } })
    expect(await nbJournal(db, 'piece.publiee', prete.id)).toBe(1)

    // Une correction faite sur une version périmée : refusée, sans rien écrire.
    const lue = await lire(db, prete.id)
    const corrigee = await modifier(db, lue, { prix_centimes: 70_000, accord_atelier: ACCORD })
    await expect(modifier(db, lue, { prix_centimes: 10_000 })).rejects.toMatchObject({ code: 'piece_modifiee' })
    await expect(modifier(db, { ...lue, modifie_le: null as never }, { prix_centimes: 10_000 })).rejects.toMatchObject({ code: 'piece_modifiee' })
    await expect(ajouterPhoto(db, lue)).rejects.toMatchObject({ code: 'piece_modifiee' })
    await expect(retirer(db, lue, 'Retrait sur une version périmée')).rejects.toMatchObject({ code: 'piece_modifiee' })
    await expect(
      rpc(db, ADMIN, 'console_enregistrer_traduction', {
        p_piece_id: lue.id,
        p_traduction: { langue: 'en', titre: 'Linen cushion', origine: 'equipe' },
        p_modifiee_le: lue.modifie_le,
      }),
    ).rejects.toMatchObject({ code: 'piece_modifiee' })
    expect((await lire(db, prete.id)).prix_centimes).toBe(70_000)

    // Deux retraits simultanés : un seul passe, une seule ligne au journal.
    const r = await Promise.allSettled([retirer(db, corrigee, 'Premier retrait (fictif)'), retirer(db, corrigee, 'Second retrait (fictif)')])
    expect(r.filter((x) => x.status === 'fulfilled')).toHaveLength(1)
    expect(await nbJournal(db, 'piece.retiree', prete.id)).toBe(1)
    // Une même photo envoyée deux fois (même identifiant) : enregistrée une fois.
    const piece = await lire(db, prete.id)
    const photo = photoPour(piece.id)
    await deposer(db, photo.chemin_origine, photo.chemin_origine_publique, photo.chemin_optimisee, photo.chemin_vignette)
    const apres = await rpc<Piece>(db, ADMIN, 'console_ajouter_photo', { p_piece_id: piece.id, p_photo: photo, p_modifiee_le: piece.modifie_le })
    await expect(
      rpc(db, ADMIN, 'console_ajouter_photo', { p_piece_id: piece.id, p_photo: photo, p_modifiee_le: apres.modifie_le }),
    ).rejects.toMatchObject({ code: 'photo_invalide' })
    expect((await lire(db, prete.id)).photos).toHaveLength(2)
  })
})

describe('BM-04 · valeurs extrêmes', () => {
  let db: Base
  beforeAll(async () => {
    db = await nouvelleBase(true)
  })

  it('prix, délai, stock, titre, description : bornes comprises acceptées, au-delà refusées avec leur code', async () => {
    const refus: Array<[string, Record<string, unknown>, string]> = [
      ...([99, 0, -100, 100_000_001, 150.5, '15000', null, true] as unknown[]).map(
        (v): [string, Record<string, unknown>, string] => [BASMA, { prix_centimes: v }, 'prix_invalide'],
      ),
      ...([0, 366, -1, 1.5, '10', null] as unknown[]).map(
        (v): [string, Record<string, unknown>, string] => [CEDRE, { categorie: 'cedre', mode_vente: 'sur_commande', delai_jours: v }, 'delai_invalide'],
      ),
      [CEDRE, { categorie: 'cedre', mode_vente: 'sur_commande' }, 'delai_invalide'],
      ...([-1, 10_000, 2.5, '3', null] as unknown[]).map((v): [string, Record<string, unknown>, string] => [BASMA, { stock: v }, 'stock_invalide']),
      ...(['ab', 'x'.repeat(121), '!!! ---', '   ', null, 12] as unknown[]).map(
        (v): [string, Record<string, unknown>, string] => [BASMA, { titre: v }, 'titre_piece_invalide'],
      ),
      [BASMA, { description: 'é'.repeat(2001) }, 'texte_trop_long'],
      [BASMA, { categorie: 'armes' }, 'categorie_interdite'],
      [BASMA, { categorie: 'inexistante' }, 'categorie_inconnue'],
      [BASMA, { categorie: null }, 'categorie_inconnue'],
      [CEDRE, { categorie: 'cedre', mode_vente: 'en_stock' }, 'mode_vente_non_propose'],
      [POTERIE, { categorie: 'ceramique', mode_vente: 'sur_commande', delai_jours: 10 }, 'mode_vente_non_propose'],
      [BASMA, { mode_vente: 'troc' }, 'mode_vente_piece_invalide'],
      [BASMA, { etat: 'bon' }, 'etat_invalide'],
      [BASMA, { langue_origine: 'de' }, 'langue_invalide'],
      [BASMA, { origine_texte: 'robot' }, 'modification_invalide'],
      [BASMA, { statut: 'publiee' }, 'modification_invalide'],
      [BASMA, { vendeur_id: DINANDERIE }, 'modification_invalide'],
      [BASMA, { publiee_le: '2026-01-01' }, 'modification_invalide'],
      [BASMA, { fragile: 'oui' }, 'modification_invalide'],
      [id('10ff'), {}, 'vendeur_inconnu'],
    ]
    const lignes = await nbJournal(db)
    for (const [vendeur, champs, code] of refus) {
      await expect(creer(db, vendeur, champs), `${JSON.stringify(champs)}`).rejects.toMatchObject({ code })
    }
    for (const p_piece of [[], '"texte"', 12, null]) {
      await expect(rpc(db, ADMIN, 'console_creer_piece', { p_vendeur_id: BASMA, p_piece: p_piece as never }), JSON.stringify(p_piece)).rejects.toMatchObject({
        code: 'modification_invalide',
      })
    }
    expect(await nbJournal(db)).toBe(lignes)

    const bornes: Array<[string, Record<string, unknown>]> = [
      [BASMA, { prix_centimes: 100 }],
      [BASMA, { prix_centimes: 100_000_000 }],
      [CEDRE, { categorie: 'cedre', mode_vente: 'sur_commande', delai_jours: 1 }],
      [CEDRE, { categorie: 'cedre', mode_vente: 'sur_commande', delai_jours: 365 }],
      [BASMA, { stock: 0 }],
      [BASMA, { stock: 9999 }],
      [BASMA, { titre: 'Bol' }],
      [BASMA, { titre: 'x'.repeat(120) }],
      [BASMA, { titre: 'صينية', langue_origine: 'ar' }],
      [BASMA, { titre: 'ⵜⴰⴼⵔⴷⵉⵙⵜ', langue_origine: 'zgh' }],
      [BASMA, { description: 'é'.repeat(2000) }],
    ]
    for (const [vendeur, champs] of bornes) {
      const p = await creer(db, vendeur, champs)
      expect(p.statut, JSON.stringify(champs)).toBe('brouillon')
    }
    // Les espaces en trop d'un titre sont rognés.
    expect((await creer(db, BASMA, { titre: '  Plateau   en   cuivre  ' })).titre).toBe('Plateau en cuivre')
  })

  it('une pièce en stock à 0 sort de la liste et de la page de l’atelier ; sa fiche dit « épuisée »', async () => {
    const p = await enVitrine(db, BASMA, { categorie: 'tissage', titre: 'Coussin bientôt épuisé', stock: 1 })
    expect((await toute(db)).map((x) => x.id)).toContain(p.id)
    const epuisee = await modifier(db, p, { stock: 0 })
    expect(epuisee).toMatchObject({ statut: 'publiee', stock: 0 })
    expect((await toute(db)).map((x) => x.id)).not.toContain(p.id)
    expect((await atelier(db, BASMA)).pieces.map((x) => x.id)).not.toContain(p.id)
    expect(await fiche(db, p.id)).toMatchObject({ disponible: false, mode_vente: 'en_stock' })
  })

  it('passer une pièce sur commande efface son stock ; en stock, son délai', async () => {
    const p = await creer(db, BASMA, { categorie: 'babouches', titre: 'Babouches à la pointure', stock: 4 })
    const surCommande = await modifier(db, p, { mode_vente: 'sur_commande', delai_jours: 7 })
    expect(surCommande).toMatchObject({ mode_vente: 'sur_commande', delai_jours: 7, stock: null })
    await expect(modifier(db, surCommande, { mode_vente: 'en_stock' })).rejects.toMatchObject({ code: 'stock_invalide' })
    expect(await modifier(db, surCommande, { mode_vente: 'en_stock', stock: 3 })).toMatchObject({ mode_vente: 'en_stock', delai_jours: null, stock: 3 })
  })
})

describe('BM-04 · photos', () => {
  let db: Base
  beforeAll(async () => {
    db = await nouvelleBase(true)
  })

  it('quatre photos montrées au plus ; une photo retirée libère sa place', async () => {
    let p = await lire(db, P(1))
    expect(p.photos.filter((x) => !x.retiree_le)).toHaveLength(3)
    p = await ajouterPhoto(db, p, { vue: 'dos' })
    expect(p.photos.map((x) => x.ordre)).toEqual([1, 2, 3, 4])
    await expect(ajouterPhoto(db, p)).rejects.toMatchObject({ code: 'trop_de_photos' })
    p = await rpc<Piece>(db, ADMIN, 'console_retirer_photo', { p_photo_id: p.photos[1].id, p_modifiee_le: p.modifie_le })
    expect(p.photos.filter((x) => !x.retiree_le).map((x) => x.ordre)).toEqual([1, 2, 3])
    p = await ajouterPhoto(db, p)
    expect(p.photos.filter((x) => !x.retiree_le)).toHaveLength(4)
    expect(p.photos).toHaveLength(5) // la retirée reste gardée
    await expect(rpc(db, ADMIN, 'console_retirer_photo', { p_photo_id: p.photos[4].id, p_modifiee_le: p.modifie_le })).rejects.toMatchObject({
      code: 'photo_inconnue',
    })
  })

  it('format, chemin, taille, poids et fichiers sont vérifiés par le serveur', async () => {
    const p = await creer(db, BASMA, { categorie: 'tissage', titre: 'Coussin pour les photos' })
    const autre = P(2)
    const ok = photoPour(p.id)
    await deposer(db, ok.chemin_origine, ok.chemin_origine_publique, ok.chemin_optimisee, ok.chemin_vignette)
    const essais: Array<[Record<string, unknown>, string]> = [
      [{ type_mime: 'image/heic' }, 'photo_format_invalide'],
      [{ type_mime: 'image/gif' }, 'photo_format_invalide'],
      [{ type_mime: 'image/svg+xml' }, 'photo_format_invalide'],
      [{ type_mime: 'image/png' }, 'photo_invalide'], // l'extension du chemin ne correspond plus
      [{ chemin_origine: `${autre}/${ok.id}/origine.jpg` }, 'photo_invalide'],
      [{ chemin_origine: `${p.id}/${ok.id}/../origine.jpg` }, 'photo_invalide'],
      [{ chemin_optimisee: `${p.id}/${ok.id}/optimisee.png` }, 'photo_invalide'],
      // La copie publique sans métadonnées est obligatoire, à côté de l'original.
      [{ chemin_origine_publique: undefined }, 'photo_invalide'],
      [{ chemin_origine_publique: `${p.id}/${ok.id}/origine.jpg` }, 'photo_invalide'],
      [{ chemin_origine_publique: `${p.id}/${randomUUID()}/origine-publique.jpg` }, 'photo_invalide'],
      [{ chemin_vignette: `${p.id}/${randomUUID()}/vignette.webp` }, 'photo_invalide'],
      [{ id: 'pas-un-id' }, 'photo_invalide'],
      [{ vue: 'profil' }, 'photo_invalide'],
      [{ legende: 'en trop' }, 'photo_invalide'],
      [{ largeur_px: 0 }, 'photo_invalide'],
      [{ largeur_px: 20_001 }, 'photo_invalide'],
      [{ hauteur_px: '1200' }, 'photo_invalide'],
      [{ hauteur_px: null }, 'photo_invalide'],
      [{ poids_octets: 20_000_001 }, 'photo_trop_lourde'],
      [{ poids_octets: 0 }, 'photo_invalide'],
    ]
    for (const [changement, code] of essais) {
      await expect(
        rpc(db, ADMIN, 'console_ajouter_photo', { p_piece_id: p.id, p_photo: { ...ok, ...changement }, p_modifiee_le: p.modifie_le }),
        JSON.stringify(changement),
      ).rejects.toMatchObject({ code })
    }
    // Fichiers pas encore déposés (dépôt interrompu) : refusée.
    const orpheline = photoPour(p.id)
    await deposer(db, orpheline.chemin_origine)
    await expect(
      rpc(db, ADMIN, 'console_ajouter_photo', { p_piece_id: p.id, p_photo: orpheline, p_modifiee_le: p.modifie_le }),
    ).rejects.toMatchObject({ code: 'fichier_introuvable' })
    // Sans vignette : acceptée (la copie optimisée en tient lieu).
    const sansVignette = { ...ok, chemin_vignette: null }
    const r = await rpc<Piece>(db, ADMIN, 'console_ajouter_photo', { p_piece_id: p.id, p_photo: sansVignette, p_modifiee_le: p.modifie_le })
    expect(r.photos[0]).toMatchObject({ id: ok.id, chemin_vignette: null, largeur_px: 1800, hauteur_px: 1350, poids_octets: 420_000 })
    expect(await nbJournal(db, 'piece.photo_ajoutee', p.id)).toBe(1)
  })

  it('une pièce en vitrine garde au moins une photo ; un brouillon peut n’en avoir aucune', async () => {
    const p4 = await lire(db, P(4))
    expect(p4.photos).toHaveLength(1)
    await expect(rpc(db, ADMIN, 'console_retirer_photo', { p_photo_id: p4.photos[0].id, p_modifiee_le: p4.modifie_le })).rejects.toMatchObject({
      code: 'derniere_photo',
    })
    const p21 = await lire(db, P(21))
    await expect(rpc(db, ADMIN, 'console_retirer_photo', { p_photo_id: p21.photos[0].id, p_modifiee_le: p21.modifie_le })).rejects.toMatchObject({
      code: 'derniere_photo',
    })
    const brouillon = await lire(db, P(11))
    const vide = await rpc<Piece>(db, ADMIN, 'console_retirer_photo', { p_photo_id: brouillon.photos[0].id, p_modifiee_le: brouillon.modifie_le })
    expect(vide.photos.filter((x) => !x.retiree_le)).toEqual([])
    await expect(publier(db, vide)).rejects.toMatchObject({ code: 'piece_sans_photo' })
  })

  it('ranger les photos : toutes celles montrées, chacune une fois, avec une vue connue', async () => {
    const p = await lire(db, P(12))
    const [a, b, c] = p.photos.map((x) => x.id)
    for (const ordre of [
      [{ id: a, vue: 'face' }, { id: b, vue: 'detail' }], // il en manque une
      [{ id: a, vue: 'face' }, { id: a, vue: 'face' }, { id: b, vue: 'detail' }, { id: c, vue: 'dos' }],
      [{ id: a, vue: 'face' }, { id: b, vue: 'detail' }, { id: idPhoto(1, 1), vue: 'face' }],
      [{ id: a, vue: 'face' }, { id: b, vue: 'detail' }, { id: c, vue: 'profil' }],
      [a, b, c],
      { a: 1 },
    ]) {
      await expect(
        rpc(db, ADMIN, 'console_ranger_photos', { p_piece_id: p.id, p_photos: ordre, p_modifiee_le: p.modifie_le }),
        JSON.stringify(ordre),
      ).rejects.toMatchObject({ code: 'modification_invalide' })
    }
    const rangee = await rpc<Piece>(db, ADMIN, 'console_ranger_photos', {
      p_piece_id: p.id,
      p_photos: [{ id: c, vue: 'atelier' }, { id: a, vue: 'face' }, { id: b, vue: 'detail' }],
      p_modifiee_le: p.modifie_le,
    })
    expect(rangee.photos.map((x) => [x.id, x.ordre])).toEqual([[c, 1], [a, 2], [b, 3]])
    expect((await fiche(db, P(12))).photos[0].id).toBe(c)
    expect((await liste(db, { categorie: 'ceramique' })).pieces.find((x) => x.id === P(12))?.photo?.vue).toBe('atelier')
  })
})

describe('BM-04 · traductions (R1, R3)', () => {
  let db: Base
  beforeAll(async () => {
    db = await nouvelleBase(true)
  })

  it('seule une traduction validée est montrée ; sinon le texte original, avec sa langue', async () => {
    // Lanterne (n° 2) : arabe d'origine, anglais validé, français en attente de validation.
    const enFr = await fiche(db, P(2), 'fr')
    expect(enFr).toMatchObject({ langue: 'ar', traduction: false, langue_origine: 'ar', titre: 'فانوس نحاسي مخرّم بزجاج ملوّن' })
    expect(enFr.langues).toEqual(['ar', 'en'])
    expect(await fiche(db, P(2), 'en')).toMatchObject({ langue: 'en', traduction: true, origine_texte: 'equipe', titre: 'Pierced brass lantern with coloured glass' })
    // Une fois validée par l'atelier, la traduction française est montrée.
    const p2 = await lire(db, P(2))
    const fr2 = p2.traductions.find((t) => t.langue === 'fr')!
    const validee = await rpc<Piece>(db, ADMIN, 'console_enregistrer_traduction', {
      p_piece_id: P(2),
      p_traduction: { langue: 'fr', titre: fr2.titre, description: fr2.description, origine: 'ia', validee: true },
      p_modifiee_le: p2.modifie_le,
    })
    expect(validee.traductions.find((t) => t.langue === 'fr')).toMatchObject({ validee: true, validee_par: ADMIN })
    expect(await fiche(db, P(2), 'fr')).toMatchObject({ langue: 'fr', traduction: true, origine_texte: 'ia', titre: fr2.titre })
    expect((await fiche(db, P(2), 'fr')).langues).toEqual(['ar', 'en', 'fr'])
    // Enregistrée de nouveau à l'identique : la date de validation ne bouge pas.
    const encore = await rpc<Piece>(db, ADMIN, 'console_enregistrer_traduction', {
      p_piece_id: P(2),
      p_traduction: { langue: 'fr', titre: fr2.titre, description: fr2.description, origine: 'ia', validee: true },
      p_modifiee_le: validee.modifie_le,
    })
    expect(encore.traductions.find((t) => t.langue === 'fr')?.validee_le).toBe(validee.traductions.find((t) => t.langue === 'fr')?.validee_le)
    // Sans traduction dans la langue (amazigh) : l'original.
    expect(await fiche(db, P(2), 'zgh')).toMatchObject({ langue: 'ar', traduction: false })
  })

  it('changer le texte d’origine rend ses traductions à valider de nouveau ; le prix, non', async () => {
    let p4 = await lire(db, P(4))
    expect(p4.traductions.find((t) => t.langue === 'ar')?.validee).toBe(true)
    expect((await fiche(db, P(4), 'ar')).langue).toBe('ar')
    p4 = await modifier(db, p4, { prix_centimes: 55_000, accord_atelier: ACCORD })
    expect(p4.traductions.find((t) => t.langue === 'ar')?.validee).toBe(true)
    p4 = await modifier(db, p4, { titre: 'Seau de hammam en cuivre martelé, anse en laiton', accord_atelier: ACCORD })
    expect(p4.traductions.find((t) => t.langue === 'ar')).toMatchObject({ validee: false, validee_le: null, validee_par: null })
    expect(await fiche(db, P(4), 'ar')).toMatchObject({ langue: 'fr', traduction: false, titre: 'Seau de hammam en cuivre martelé, anse en laiton' })
    // La langue d'origine ne peut pas devenir celle d'une traduction existante.
    await expect(modifier(db, p4, { langue_origine: 'ar' })).rejects.toMatchObject({ code: 'traduction_langue_origine' })
  })

  it('une traduction n’est jamais dans la langue d’origine ; ses champs sont contrôlés', async () => {
    const p = await lire(db, P(7))
    const essai = (t: unknown) => rpc(db, ADMIN, 'console_enregistrer_traduction', { p_piece_id: P(7), p_traduction: t as object, p_modifiee_le: p.modifie_le })
    await expect(essai({ langue: 'fr', titre: 'Porte-documents', origine: 'equipe' })).rejects.toMatchObject({ code: 'traduction_langue_origine' })
    await expect(essai({ langue: 'de', titre: 'Aktentasche', origine: 'equipe' })).rejects.toMatchObject({ code: 'langue_invalide' })
    await expect(essai({ langue: 'en', titre: 'ab', origine: 'equipe' })).rejects.toMatchObject({ code: 'titre_piece_invalide' })
    await expect(essai({ langue: 'en', titre: 'Document case', description: 'é'.repeat(2001), origine: 'equipe' })).rejects.toMatchObject({ code: 'texte_trop_long' })
    await expect(essai({ langue: 'en', titre: 'Document case', origine: 'robot' })).rejects.toMatchObject({ code: 'modification_invalide' })
    await expect(essai({ langue: 'en', titre: 'Document case', origine: 'equipe', validee: 'oui' })).rejects.toMatchObject({ code: 'modification_invalide' })
    await expect(essai({ langue: 'en', titre: 'Document case', origine: 'equipe', piece_id: P(1) })).rejects.toMatchObject({ code: 'modification_invalide' })
    await expect(
      rpc(db, ADMIN, 'console_supprimer_traduction', { p_piece_id: P(7), p_langue: 'es', p_modifiee_le: p.modifie_le }),
    ).rejects.toMatchObject({ code: 'traduction_inconnue' })
    // Même en écrivant dans la table en propriétaire : refusée.
    await expect(
      admin(db, `insert into public.traductions (piece_id, langue, titre, origine) values ($1, 'fr', 'Doublon', 'equipe')`, [P(7)]),
    ).rejects.toThrow(/traduction_langue_origine/)
    // Supprimer une traduction : elle disparaît, au journal.
    const sansEn = await rpc<Piece>(db, ADMIN, 'console_supprimer_traduction', { p_piece_id: P(7), p_langue: 'en', p_modifiee_le: p.modifie_le })
    expect(sansEn.traductions.map((t) => t.langue)).not.toContain('en')
    expect(await nbJournal(db, 'piece.traduction_supprimee', P(7))).toBe(1)
  })
})

describe('BM-04 · vitrine : liste, recherche, filtres, pages', () => {
  let db: Base
  beforeAll(async () => {
    db = await nouvelleBase(true)
  })

  it('les 22 pièces en vitrine, les plus récentes d’abord, par pages sans doublon ni oubli', async () => {
    const r = await liste(db)
    expect(r.total).toBe(22)
    const parCinq = await toute(db, {}, 5)
    expect(parCinq).toHaveLength(22)
    expect(new Set(parCinq.map((p) => p.id)).size).toBe(22)
    expect(parCinq.map((p) => p.id)).toEqual((await toute(db)).map((p) => p.id))
    // Ni brouillon, ni « à relire », ni retirée, ni la pièce de l'atelier suspendu.
    for (const n of [8, 11, 19, 20, 21, 22, 23, 30]) expect(parCinq.map((p) => p.id)).not.toContain(P(n))
    // Compteurs par catégorie et par souk.
    expect(r.categories.reduce((s, c) => s + c.nombre, 0)).toBe(22)
    expect(r.categories.find((c) => c.code === 'ceramique')?.nombre).toBe(5)
    expect(r.souks.find((s) => s.souk === 'Seffarine')?.nombre).toBe(4)
    // Une limite hors bornes est ramenée entre 1 et 60.
    expect((await liste(db, { limite: 1000 })).pieces).toHaveLength(22)
    expect((await liste(db, { limite: 0 })).pieces).toHaveLength(1)
  })

  it('par catégorie, par souk (accents et majuscules sans effet), et la recherche en français comme en arabe', async () => {
    const ids = (r: ListeVitrine) => r.pieces.map((p) => p.id).sort()
    expect(ids(await liste(db, { categorie: 'ceramique' }))).toEqual([12, 13, 14, 15, 27].map(P).sort())
    expect(ids(await liste(db, { souk: 'seffarine' }))).toEqual([1, 2, 3, 4].map(P).sort())
    expect(ids(await liste(db, { souk: 'AIN NOKBI' }))).toEqual([12, 13, 14, 15].map(P).sort())
    expect(ids(await liste(db, { souk: 'Seffarine', categorie: 'cuir' }))).toEqual([])
    // « ceramique » sans accent trouve les pièces en céramique (catégorie, matière, textes).
    const ceramique = ids(await liste(db, { recherche: 'ceramique' }))
    for (const n of [12, 13, 14, 15, 27]) expect(ceramique).toContain(P(n))
    // En arabe : « نحاس » (cuivre) trouve les pièces en cuivre.
    const nhas = ids(await liste(db, { recherche: 'نحاس', langue: 'ar' }))
    for (const n of [1, 2, 4]) expect(nhas).toContain(P(n))
    expect(nhas).not.toContain(P(16))
    // Par une traduction validée (« tapis ») ; pas par une traduction en attente.
    expect(ids(await liste(db, { recherche: 'tapis laine' }))).toEqual([16, 29].map(P).sort())
    expect(ids(await liste(db, { recherche: 'documents case' }))).toEqual([])
    // Par le nom du maâlem montré avec son accord.
    expect(ids(await liste(db, { recherche: 'driss' }))).toEqual([1, 2, 3, 4].map(P).sort())
    expect((await liste(db, { recherche: 'xyzzy' })).total).toBe(0)
  })

  it('les titres des cartes suivent la langue choisie quand une traduction validée existe', async () => {
    const carte = async (langue: string, n: number) => (await toute(db, { langue })).find((p) => p.id === P(n))
    expect(await carte('ar', 4)).toMatchObject({ langue: 'ar', titre: 'سطل حمّام من النحاس المطروق' })
    expect(await carte('fr', 4)).toMatchObject({ langue: 'fr', titre: 'Seau de hammam en cuivre martelé' })
    expect(await carte('fr', 1)).toMatchObject({ langue: 'fr', titre: 'Plateau en cuivre ciselé à la main, 60 cm' })
    expect(await carte('zgh', 1)).toMatchObject({ langue: 'ar' })
  })

  it('filtres mal formés : refusés', async () => {
    for (const f of [{ limite: 'dix' }, { categorie: 3 }, { tri: 'prix' }, { apres: 'pas-un-curseur' }, { apres: '2026-01-01|pas-un-uuid' }]) {
      await expect(liste(db, f), JSON.stringify(f)).rejects.toMatchObject({ code: 'filtre_invalide' })
    }
    await expect(rpc(db, null, 'vitrine_lister', { p_filtres: [] })).rejects.toMatchObject({ code: 'filtre_invalide' })
    await expect(liste(db, { langue: 'de' })).rejects.toMatchObject({ code: 'langue_invalide' })
    await expect(fiche(db, P(1), 'de')).rejects.toMatchObject({ code: 'langue_invalide' })
  })

  it('page de l’atelier : le maâlem d’abord (avec son accord), ses pièces sur commande en tête', async () => {
    const d = await atelier(db, DINANDERIE)
    expect(d.atelier).toMatchObject({ nom_atelier: 'Dinanderie Benjelloun', nom_maalem: 'Driss Benjelloun', appellation: 'maalem', souk: 'Seffarine' })
    // La seule pièce sur commande (la lanterne) en tête, puis les autres, les plus récentes d'abord.
    expect(d.pieces.map((p) => p.id)).toEqual([P(2), P(3), P(4), P(1)])
    expect(d.pieces.map((p) => p.mode_vente)).toEqual(['sur_commande', 'en_stock', 'en_stock', 'en_stock'])
    expect((await atelier(db, IDRISSI)).atelier).toMatchObject({ nom_maalem: null, appellation: 'cooperative' })
    expect((await atelier(db, BAZAR)).pieces).toEqual([])
    for (const x of [BABOUCHES, KETTANI, id('10ff'), 'pas-un-atelier']) {
      await expect(atelier(db, x), x).rejects.toMatchObject({ code: 'atelier_introuvable' })
    }
  })
})

describe('BM-04 · présentation des ateliers (nom du maâlem, loi 09-08)', () => {
  it('le nom ne se montre qu’avec un accord noté ; le retirer efface l’accord ; « maâlem » et « coopérative » pour un artisan seulement', async () => {
    const db = await nouvelleBase(true)
    const presenter = (vendeur: string, p: Record<string, unknown>, modifiee: string | null, qui = ADMIN) =>
      rpc<{ nom_maalem: string | null; accord_nom_le: string | null; accord_nom_note: string; appellation: string; modifie_le: string }>(
        db, qui, 'console_modifier_presentation', { p_vendeur_id: vendeur, p_presentation: p, p_modifiee_le: modifiee },
      )
    // La poterie n'a pas encore de présentation.
    await expect(presenter(POTERIE, { nom_maalem: 'Hassan Berrada' }, null)).rejects.toMatchObject({ code: 'accord_nom_requis' })
    await expect(presenter(POTERIE, { nom_maalem: 'Hassan Berrada', accord_nom_note: 'oui !' }, null)).rejects.toMatchObject({ code: 'accord_nom_requis' })
    await expect(presenter(POTERIE, { appellation: 'maalem' }, null)).rejects.toMatchObject({ code: 'appellation_invalide' })
    await expect(presenter(POTERIE, { nom_maalem: 'H' , accord_nom_note: 'Accord oral (fictif)' }, null)).rejects.toMatchObject({ code: 'nom_maalem_invalide' })
    await expect(presenter(POTERIE, { nom_maalem: 'x'.repeat(61), accord_nom_note: 'Accord oral (fictif)' }, null)).rejects.toMatchObject({ code: 'nom_maalem_invalide' })
    await expect(presenter(POTERIE, { nom: 'Hassan' }, null)).rejects.toMatchObject({ code: 'modification_invalide' })
    await expect(presenter(id('10ff'), {}, null)).rejects.toMatchObject({ code: 'vendeur_inconnu' })
    await expect(presenter(POTERIE, {}, '2026-12-18T00:00:00Z')).rejects.toMatchObject({ code: 'presentation_modifiee' })
    await expect(presenter(POTERIE, {}, null, LEILA)).rejects.toMatchObject({ code: 'acces_refuse' })
    await expect(presenter(POTERIE, {}, null, PROFIL_SEFFARINE)).rejects.toMatchObject({ code: 'acces_refuse' })

    const p = await presenter(POTERIE, { nom_maalem: '  Hassan   Berrada ', accord_nom_note: 'Accord oral à l’atelier, en darija (fictif)', appellation: 'maalem' }, null)
    expect(p).toMatchObject({ nom_maalem: 'Hassan Berrada', appellation: 'maalem', accord_nom_le: expect.any(String) })
    expect((await atelier(db, POTERIE)).atelier).toMatchObject({ nom_maalem: 'Hassan Berrada', appellation: 'maalem' })
    expect(await nbJournal(db, 'atelier.presentation_modifiee', POTERIE)).toBe(1)
    // Lue avant : refusée (quelqu'un l'a changée entre-temps), ou sans date alors qu'elle existe.
    await expect(presenter(POTERIE, { appellation: 'atelier' }, null)).rejects.toMatchObject({ code: 'presentation_modifiee' })
    await expect(presenter(POTERIE, { appellation: 'atelier' }, '2026-12-18T00:00:00Z')).rejects.toMatchObject({ code: 'presentation_modifiee' })
    // Le même nom et la même note : l'accord garde sa date.
    const meme = await presenter(POTERIE, { nom_maalem: 'Hassan Berrada', accord_nom_note: p.accord_nom_note, appellation: 'atelier' }, p.modifie_le)
    expect(meme.accord_nom_le).toBe(p.accord_nom_le)
    // Retirer le nom sans changer « maâlem » : refusé ; avec : l'accord et sa note s'effacent, la vitrine ne nomme plus.
    const maalem = await presenter(POTERIE, { nom_maalem: 'Hassan Berrada', accord_nom_note: p.accord_nom_note, appellation: 'maalem' }, meme.modifie_le)
    await expect(presenter(POTERIE, { appellation: 'maalem' }, maalem.modifie_le)).rejects.toMatchObject({ code: 'appellation_invalide' })
    const sansNom = await presenter(POTERIE, { appellation: 'atelier' }, maalem.modifie_le)
    expect(sansNom).toMatchObject({ nom_maalem: null, accord_nom_le: null, accord_nom_note: '', appellation: 'atelier' })
    expect((await atelier(db, POTERIE)).atelier).toMatchObject({ nom_maalem: null, appellation: 'atelier' })
    expect((await liste(db, { recherche: 'hassan' })).total).toBe(0)

    // Une boutique ou un particulier garde « atelier ».
    for (const [vendeur, appellation] of [[BAZAR, 'cooperative'], [BASMA, 'maalem'], [GRENIER, 'maalma']] as const) {
      await expect(
        presenter(vendeur, { appellation, nom_maalem: 'Samira', accord_nom_note: 'Accord écrit (fictif)' }, null),
        `${vendeur} ${appellation}`,
      ).rejects.toMatchObject({ code: 'appellation_invalide' })
    }
    expect((await presenter(GRENIER, { nom_maalem: 'Samira', accord_nom_note: 'Accord écrit (fictif)' }, null)).appellation).toBe('atelier')
    // La table refuse un nom sans accord, même écrit en propriétaire de la base.
    await expect(admin(db, `update public.presentations_ateliers set accord_nom_le = null where vendeur_id = $1`, [GRENIER])).rejects.toThrow(/presentations_nom_accord/)
    await expect(admin(db, `update public.presentations_ateliers set appellation = 'maalem' where vendeur_id = $1`, [GRENIER])).rejects.toThrow(/appellation_invalide/)
  })
})

describe('BM-04 · journal, effacement, signalements', () => {
  let db: Base
  beforeAll(async () => {
    db = await nouvelleBase(true)
  })

  it('les actions de BM-04 ne s’inscrivent au journal que par ses fonctions (journaliser les refuse, même à l’administratrice)', async () => {
    const actions = [
      'piece.creee', 'piece.modifiee', 'piece.publiee', 'piece.envoyee_relecture', 'piece.relue_publiee', 'piece.relue_renvoyee',
      'piece.retiree', 'piece.photo_ajoutee', 'piece.photo_retiree', 'piece.photos_rangees', 'piece.traduction_enregistree',
      'piece.traduction_supprimee', 'atelier.presentation_modifiee',
    ]
    const n = await nbJournal(db)
    for (const a of actions) {
      await expect(rpc(db, ADMIN, 'journaliser', { p_action: a, p_cible_type: 'piece', p_cible_id: P(1) }), a).rejects.toMatchObject({
        code: 'action_journal_reservee',
      })
    }
    expect(await nbJournal(db)).toBe(n)
    // Chaque geste de la console laisse sa ligne, avec son auteur.
    const p = await creer(db, BASMA, { categorie: 'tissage', titre: 'Coussin du journal' }, MODERATEUR)
    const lignes = await admin<{ action: string; auteur_id: string; cible_type: string; cible_libelle: string }>(
      db, `select action, auteur_id, cible_type, cible_libelle from public.journal where cible_id = $1`, [p.id],
    )
    expect(lignes).toEqual([{ action: 'piece.creee', auteur_id: MODERATEUR, cible_type: 'piece', cible_libelle: 'Coussin du journal' }])
    const modifiee = await modifier(db, p, { prix_centimes: 51_000, poids_g: 450 }, MODERATEUR)
    const detail = await admin<{ details: { champs: string[] } }>(
      db, `select details from public.journal where cible_id = $1 and action = 'piece.modifiee'`, [p.id],
    )
    expect(detail[0].details.champs.sort()).toEqual(['poids_g', 'prix_centimes'])
    // Une correction qui ne change rien n'écrit rien.
    await modifier(db, modifiee, { prix_centimes: 51_000 }, MODERATEUR)
    expect(await nbJournal(db, 'piece.modifiee', p.id)).toBe(1)
  })

  it('une pièce ne s’efface jamais (elle se retire), ni son atelier tant qu’il a des pièces', async () => {
    await expect(admin(db, 'delete from public.pieces where id = $1', [P(11)])).rejects.toThrow(/suppression_interdite/)
    await expect(admin(db, 'truncate public.pieces cascade')).rejects.toThrow(/suppression_interdite/)
    await expect(admin(db, 'delete from public.vendeurs where id = $1', [CEDRE])).rejects.toThrow()
    expect((await lire(db, P(11))).statut).toBe('brouillon')
  })

  it('signalements : une pièce en vitrine se signale, une pièce cachée non ; le retrait depuis le signalement la retire avec son motif', async () => {
    const signaler = (qui: string, piece: string) =>
      rpc(db, qui, 'signaler', { p_cible_type: 'piece', p_cible_id: piece, p_motif: 'description_trompeuse', p_details: 'Signalement fictif.' })
    await signaler(LEILA, P(1))
    for (const n of [21, 11, 8, 30]) await expect(signaler(LEILA, P(n)), String(n)).rejects.toMatchObject({ code: 'cible_inconnue' })
    await expect(signaler(PROFIL_SEFFARINE, P(2))).rejects.toMatchObject({ code: 'signalement_sur_soi_interdit' })
    // Le signalement fictif de Carlos sur le tapis (n° 16) : l'équipe retire la pièce en un geste.
    expect((await lire(db, P(16))).statut).toBe('publiee')
    await rpc(db, MODERATEUR, 'retirer_cible_signalee', { p_signalement_id: SIGNALEMENT_TAPIS, p_motif: 'Tissage à vérifier à l’atelier (motif fictif).' })
    expect(await lire(db, P(16))).toMatchObject({ statut: 'retiree', motif_statut: 'Tissage à vérifier à l’atelier (motif fictif).', visible: false })
    await expect(fiche(db, P(16))).rejects.toMatchObject({ code: 'piece_introuvable' })
    const ligne = await admin<{ auteur_id: string; details: { source: string; avant: string } }>(
      db, `select auteur_id, details from public.journal where cible_id = $1 and action = 'piece.retiree'`, [P(16)],
    )
    expect(ligne).toEqual([{ auteur_id: MODERATEUR, details: expect.objectContaining({ source: 'signalement', avant: 'publiee' }) }])
  })
})
