import { randomUUID } from 'node:crypto'
import { beforeAll, describe, expect, it } from 'vitest'
import { SOUKS_FES } from '../../src/features/comptes/reperes'
import { lireSaisie, saisieVide } from '../../src/features/pieces/console/saisie'
import { idPiece } from '../../src/features/pieces/fictives'
import { nomSouk } from '../../src/features/pieces/format'
import type { FichePiece, ListeVitrine, PieceConsole } from '../../src/features/pieces/types'
import ar from '../../src/i18n/locales/ar.json'
import en from '../../src/i18n/locales/en.json'
import es from '../../src/i18n/locales/es.json'
import fr from '../../src/i18n/locales/fr.json'
import zgh from '../../src/i18n/locales/zgh.json'
import { admin, backendDeTest, creerUtilisateur, nouvelleBase, rpc, type Base } from '../aide/base'

// Corrections de relecture de BM-04 (migration 20261218000410) : chaque test
// échouait avant elles.
const id = (fin: string) => `00000000-0000-4000-8000-${fin.padStart(12, '0')}`
const ADMIN = id('a1') // Salma : a préparé et envoyé les pièces du seed
const MODERATEUR = id('a2') // Karim
const LEILA = id('31')
const PROFIL_SEFFARINE = id('11')
const PROFIL_ATTARINE = id('17')
const DINANDERIE = id('1011')
const BASMA = id('1018')
const SIGNALEMENT_TAPIS = id('3006') // sur la pièce 16
const P = idPiece
const ACCORD = 'Prix et fiche relus au téléphone avec l’atelier (accord fictif de test).'

type Piece = PieceConsole & Record<string, unknown>

const lire = (db: Base, piece: string, qui = ADMIN) => rpc<Piece>(db, qui, 'console_piece', { p_piece_id: piece })
const modifier = (db: Base, p: Piece, champs: object, qui = ADMIN) =>
  rpc<Piece>(db, qui, 'console_modifier_piece', { p_piece_id: p.id, p_piece: champs, p_modifiee_le: p.modifie_le })
const publier = (db: Base, p: Piece, qui = ADMIN) =>
  rpc<Piece>(db, qui, 'console_publier_piece', { p_piece_id: p.id, p_modifiee_le: p.modifie_le })
const relire = (db: Base, p: Piece, decision: string, qui: string, motif: string | null = null) =>
  rpc<Piece>(db, qui, 'console_relire_piece', { p_piece_id: p.id, p_decision: decision, p_motif: motif, p_modifiee_le: p.modifie_le })
const liste = (db: Base, filtres: Record<string, unknown> = {}) =>
  rpc<ListeVitrine>(db, null, 'vitrine_lister', { p_filtres: { langue: 'fr', ...filtres } })
const fiche = (db: Base, piece: string, qui: string | null = null) =>
  rpc<FichePiece>(db, qui, 'vitrine_piece', { p_piece_id: piece, p_langue: 'fr' })

function photoPour(piece: string) {
  const pid = randomUUID()
  const base = `${piece}/${pid}/`
  return {
    id: pid,
    vue: 'face',
    chemin_origine: `${base}origine.jpg`,
    chemin_origine_publique: `${base}origine-publique.jpg`,
    chemin_optimisee: `${base}optimisee.webp`,
    chemin_vignette: `${base}vignette.webp`,
    type_mime: 'image/jpeg',
    largeur_px: 1800,
    hauteur_px: 1350,
    poids_octets: 420_000,
  }
}

async function ajouterPhoto(db: Base, p: Piece, qui = ADMIN) {
  const photo = photoPour(p.id)
  for (const c of [photo.chemin_origine, photo.chemin_origine_publique, photo.chemin_optimisee, photo.chemin_vignette]) {
    await admin(db, `insert into demo.fichiers (bucket, chemin, type_mime, donnees) values ('pieces', $1, 'image/jpeg', 'data:,')`, [c])
  }
  const r = await rpc<Piece>(db, qui, 'console_ajouter_photo', { p_piece_id: p.id, p_photo: photo, p_modifiee_le: p.modifie_le })
  return { piece: r, photo }
}

async function creer(db: Base, vendeur: string, champs: Record<string, unknown> = {}, qui = ADMIN) {
  return rpc<Piece>(db, qui, 'console_creer_piece', {
    p_vendeur_id: vendeur,
    p_piece: {
      categorie: 'tissage', titre: 'Coussin fictif', langue_origine: 'fr', prix_centimes: 40_000, etat: 'neuf',
      mode_vente: 'en_stock', stock: 3, ...champs,
    },
  })
}

async function journal(db: Base, action: string, cible: string) {
  return admin<{ details: Record<string, unknown> }>(
    db,
    `select details from public.journal where action = $1 and cible_id = $2 order by id desc`,
    [action, cible],
  )
}

/** Une troisième personne de l'équipe (modératrice), pour les quatre yeux. */
async function moderatrice(db: Base) {
  const m = await creerUtilisateur(db)
  await admin(db, `update public.profils set roles = array['acheteur', 'moderateur'], nom_affiche = 'Nadia (fictive)' where id = $1`, [m])
  return m
}

describe('BM-04 relecture · quatre yeux', () => {
  it('qui corrige une pièce « à relire » (prix, photo, traduction) ne la relit pas ; un autre membre, si', async () => {
    const db = await nouvelleBase(true)
    // Karim corrige le prix de la lanterne (avec l'accord de l'atelier), puis veut la publier : refusé.
    let p21 = await lire(db, P(21), MODERATEUR)
    expect(p21.peut_relire).toBe(true)
    p21 = await modifier(db, p21, { prix_centimes: 45_000, accord_atelier: ACCORD }, MODERATEUR)
    expect(p21).toMatchObject({ statut: 'a_relire', peut_relire: false, peut_renvoyer: true })
    await expect(relire(db, p21, 'publier', MODERATEUR)).rejects.toMatchObject({ code: 'relecture_par_soi_interdite' })
    // Il ajoute aussi une photo : toujours refusé. Renvoyer reste possible pour lui.
    p21 = (await ajouterPhoto(db, p21, MODERATEUR)).piece
    await expect(relire(db, p21, 'publier', MODERATEUR)).rejects.toMatchObject({ code: 'relecture_par_soi_interdite' })
    expect((await lire(db, P(21), MODERATEUR)).statut).toBe('a_relire')

    // Une photo seule, ou une traduction seule, suffit aussi (pièce 22).
    let p22 = await lire(db, P(22), MODERATEUR)
    p22 = (await ajouterPhoto(db, p22, MODERATEUR)).piece
    expect(p22.peut_relire).toBe(false)
    await expect(relire(db, p22, 'publier', MODERATEUR)).rejects.toMatchObject({ code: 'relecture_par_soi_interdite' })
    const nadia = await moderatrice(db)
    let p22n = await lire(db, P(22), nadia)
    p22n = await rpc<Piece>(db, nadia, 'console_enregistrer_traduction', {
      p_piece_id: P(22),
      p_traduction: { langue: 'en', titre: 'Engraved brass tray, 45 cm', origine: 'equipe', validee: true },
      p_modifiee_le: p22n.modifie_le,
    })
    await expect(relire(db, p22n, 'publier', nadia)).rejects.toMatchObject({ code: 'relecture_par_soi_interdite' })

    // La liste de la console dit la même chose que la fiche.
    const ligne = (await rpc<{ pieces: Piece[] }>(db, MODERATEUR, 'console_lister_pieces', { p_filtre: { statut: 'a_relire' } }))
      .pieces.find((x) => x.id === P(21))
    expect(ligne?.peut_relire).toBe(false)

    // Nadia n'a pas touché la lanterne : elle la relit et la publie ; les auteurs repartent de zéro.
    const publiee = await relire(db, await lire(db, P(21), nadia), 'publier', nadia)
    expect(publiee).toMatchObject({ statut: 'publiee', relue_par: nadia, modifiee_par_depuis_envoi: [] })
  })

  it('une pièce renvoyée, puis remise, repasse par la relecture même si l’atelier a d’autres pièces en vitrine ; les quatre yeux comptent depuis l’envoi', async () => {
    const db = await nouvelleBase(true)
    await relire(db, await lire(db, P(21), MODERATEUR), 'publier', MODERATEUR)
    const renvoyee = await relire(db, await lire(db, P(22), MODERATEUR), 'renvoyer', MODERATEUR, 'Photo trop sombre (motif fictif).')
    expect(renvoyee).toMatchObject({ statut: 'brouillon', relecture_exigee: true, premiere_piece: false, relecture_requise: true })
    // Karim, qui l'a renvoyée, corrige le prix en brouillon ; Salma relit la correction et l'envoie : elle en répond.
    const corrigee = await modifier(db, await lire(db, P(22), MODERATEUR), { prix_centimes: 79_000, accord_atelier: ACCORD }, MODERATEUR)
    expect(corrigee.modifiee_par_depuis_envoi).toEqual([MODERATEUR])
    const envoyee = await publier(db, await lire(db, corrigee.id))
    expect(envoyee).toMatchObject({ statut: 'a_relire', soumise_par: ADMIN, modifiee_par_depuis_envoi: [] })
    // Salma l'a envoyée : elle ne la publie pas. Karim, si : une équipe de deux n'est jamais bloquée.
    await expect(relire(db, await lire(db, P(22)), 'publier', ADMIN)).rejects.toMatchObject({ code: 'relecture_par_soi_interdite' })
    expect((await lire(db, P(22), MODERATEUR)).peut_relire).toBe(true)
    // Mais s'il la change après l'envoi, il ne la publie plus : un autre membre doit le faire.
    const retouchee = await modifier(db, await lire(db, P(22), MODERATEUR), { prix_centimes: 78_000, accord_atelier: ACCORD }, MODERATEUR)
    expect(retouchee).toMatchObject({ statut: 'a_relire', peut_relire: false, peut_renvoyer: true })
    await expect(relire(db, retouchee, 'publier', MODERATEUR)).rejects.toMatchObject({ code: 'relecture_par_soi_interdite' })
    const nadia = await moderatrice(db)
    expect(await relire(db, await lire(db, P(22), nadia), 'publier', nadia)).toMatchObject({ statut: 'publiee', relecture_exigee: false })

    // Équipe de deux, sans renvoi : Salma prépare et envoie, Karim corrige avant l'envoi suivant, Karim publie.
    const db2 = await nouvelleBase(true)
    const p21 = await relire(db2, await lire(db2, P(21), MODERATEUR), 'renvoyer', MODERATEUR, 'Prix à revoir avec l’atelier (motif fictif).')
    await modifier(db2, p21, { prix_centimes: 46_000, accord_atelier: ACCORD }, MODERATEUR)
    await publier(db2, await lire(db2, P(21)))
    expect((await relire(db2, await lire(db2, P(21), MODERATEUR), 'publier', MODERATEUR)).statut).toBe('publiee')
  })

  it('un atelier dont la seule pièce relue a été retirée après un signalement repasse par la relecture pour la suivante', async () => {
    const db = await nouvelleBase(true)
    await relire(db, await lire(db, P(21), MODERATEUR), 'publier', MODERATEUR)
    expect(await lire(db, P(23))).toMatchObject({ statut: 'brouillon', premiere_piece: false, relecture_requise: false })
    // Leïla signale la lanterne ; Karim retient le signalement et la retire.
    const s = await rpc<{ id: string }>(db, LEILA, 'signaler', {
      p_cible_type: 'piece', p_cible_id: P(21), p_motif: 'contrefacon', p_details: 'Vue identique ailleurs (fictif).',
    })
    await rpc(db, MODERATEUR, 'retirer_cible_signalee', { p_signalement_id: s.id, p_motif: 'Copie industrielle (motif fictif).' })
    expect(await lire(db, P(21))).toMatchObject({ statut: 'retiree', relecture_exigee: true })
    // L'atelier n'a plus aucune pièce relue en vitrine : sa pièce suivante passe par les quatre yeux.
    let p23 = await lire(db, P(23))
    expect(p23).toMatchObject({ premiere_piece: true, relecture_requise: true })
    p23 = await modifier(db, p23, { accord_atelier: ACCORD })
    p23 = (await ajouterPhoto(db, p23)).piece
    expect((await publier(db, p23)).statut).toBe('a_relire')
  })

  it('une pièce retirée après un signalement retenu repasse par la relecture ; un retrait ordinaire, non', async () => {
    const db = await nouvelleBase(true)
    await rpc(db, MODERATEUR, 'retirer_cible_signalee', { p_signalement_id: SIGNALEMENT_TAPIS, p_motif: 'Tissage mécanique (motif fictif).' })
    const p16 = await lire(db, P(16))
    expect(p16).toMatchObject({ statut: 'retiree', relecture_exigee: true, relecture_requise: true })
    expect((await publier(db, p16)).statut).toBe('a_relire')
    expect((await relire(db, await lire(db, P(16), MODERATEUR), 'publier', MODERATEUR)).statut).toBe('publiee')

    const p4 = await rpc<Piece>(db, ADMIN, 'console_retirer_piece', {
      p_piece_id: P(4), p_motif: 'Photo à refaire (motif fictif).', p_modifiee_le: (await lire(db, P(4))).modifie_le,
    })
    expect(p4.relecture_exigee).toBe(false)
    expect((await publier(db, p4)).statut).toBe('publiee')
  })
})

describe('BM-04 relecture · accord de l’atelier (R1) et journal des valeurs', () => {
  let db: Base
  beforeAll(async () => {
    db = await nouvelleBase(true)
  })

  it('changer le prix d’une pièce en vitrine exige l’accord de l’atelier, daté et noté ; le journal garde avant et après', async () => {
    const p1 = await lire(db, P(1))
    expect(p1).toMatchObject({ statut: 'publiee', accord_valide: true })
    await expect(modifier(db, p1, { prix_centimes: 99_000 })).rejects.toMatchObject({ code: 'accord_atelier_requis' })
    await expect(modifier(db, p1, { prix_centimes: 99_000, accord_atelier: '  ok ' })).rejects.toMatchObject({ code: 'accord_atelier_requis' })
    await expect(modifier(db, p1, { prix_centimes: 99_000, accord_atelier: 'x'.repeat(301) })).rejects.toMatchObject({ code: 'texte_trop_long' })
    await expect(modifier(db, p1, { prix_centimes: 99_000, accord_atelier: 12 })).rejects.toMatchObject({ code: 'modification_invalide' })
    expect((await lire(db, P(1))).prix_centimes).toBe(145_000)

    const apres = await modifier(db, p1, { prix_centimes: 99_000, accord_atelier: ACCORD }, MODERATEUR)
    expect(apres).toMatchObject({
      prix_centimes: 99_000, accord_atelier_note: ACCORD, accord_atelier_par: MODERATEUR,
      accord_atelier_par_nom: 'Karim Saidi', accord_valide: true,
    })
    expect(new Date(String(apres.accord_atelier_le)).getTime()).toBeGreaterThan(new Date(p1.modifie_le).getTime())
    const [ligne] = await journal(db, 'piece.modifiee', P(1))
    expect(ligne.details).toMatchObject({
      champs: ['prix_centimes'],
      valeurs: { prix_centimes: { avant: 145_000, apres: 99_000 } },
      accord: { note: ACCORD },
    })
  })

  it('les pièces fictives envoyées, en vitrine ou retirées ont l’accord de leur atelier', async () => {
    const base = await nouvelleBase(true)
    const sans = await admin<{ titre: string }>(base, `select titre from public.pieces
      where statut <> 'brouillon' and (accord_atelier_le is null or accord_atelier_le < contenu_modifie_le or accord_atelier_note = '')`)
    expect(sans).toEqual([])
    expect((await admin<{ n: number }>(base, `select count(*)::int as n from public.pieces where statut <> 'brouillon'`))[0].n).toBeGreaterThan(20)
  })

  it('le stock se corrige sans accord ; ses valeurs sont gardées ; une correction sans changement n’écrit rien', async () => {
    const p3 = await lire(db, P(3))
    const stock = await modifier(db, p3, { stock: 0 })
    expect(stock).toMatchObject({ stock: 0, epuisee: true, visible: true, accord_valide: true })
    const [ligne] = await journal(db, 'piece.modifiee', P(3))
    expect(ligne.details).toMatchObject({ champs: ['stock'], valeurs: { stock: { avant: 4, apres: 0 } }, accord: null })

    const n = (await journal(db, 'piece.modifiee', P(3))).length
    const pareil = await modifier(db, stock, { stock: 0, prix_centimes: stock.prix_centimes })
    expect(pareil.modifie_le).toBe(stock.modifie_le)
    expect(await journal(db, 'piece.modifiee', P(3))).toHaveLength(n)
  })

  it('un brouillon se corrige librement ; le publier demande un accord donné après la dernière correction', async () => {
    let p = await creer(db, BASMA, { titre: 'Coussin sans accord' })
    expect(p).toMatchObject({ accord_valide: false, accord_atelier_le: null })
    p = (await ajouterPhoto(db, p)).piece
    await expect(publier(db, p)).rejects.toMatchObject({ code: 'accord_atelier_requis' })
    p = await modifier(db, p, { accord_atelier: ACCORD })
    expect(p.accord_valide).toBe(true)
    // Une correction du texte après l'accord : il ne vaut plus.
    p = await modifier(db, p, { titre: 'Coussin sans accord, version 2' })
    expect(p.accord_valide).toBe(false)
    await expect(publier(db, p)).rejects.toMatchObject({ code: 'accord_atelier_requis' })
    p = await modifier(db, p, { stock: 5, accord_atelier: ACCORD })
    expect((await publier(db, p)).statut).toBe('publiee')
    // La création garde ses valeurs de départ et l'accord quand il est donné.
    const cree = await creer(db, BASMA, { titre: 'Coussin avec accord', accord_atelier: ACCORD })
    expect(cree.accord_valide).toBe(true)
    const [ligne] = await journal(db, 'piece.creee', cree.id)
    expect(ligne.details).toMatchObject({
      valeurs: { prix_centimes: { avant: null, apres: 40_000 }, categorie: { avant: null, apres: 'tissage' } },
      accord: { note: ACCORD },
    })
  })
})

describe('BM-04 relecture · vitrine', () => {
  let db: Base
  beforeAll(async () => {
    db = await nouvelleBase(true)
  })

  it('une limite démesurée est bornée (1 à 60) au lieu d’une erreur inconnue', async () => {
    for (const limite of [1e308, 1e20, 2_147_483_648, 61]) expect((await liste(db, { limite })).pieces, String(limite)).toHaveLength(22)
    for (const limite of [-1e308, -5, 0, 0.5]) expect((await liste(db, { limite })).pieces, String(limite)).toHaveLength(1)
    await expect(liste(db, { limite: '10' })).rejects.toMatchObject({ code: 'filtre_invalide' })
  })

  it('les souks se cherchent aussi en arabe : « الصفارين » trouve les 4 pièces de Seffarine', async () => {
    const r = await liste(db, { recherche: 'الصفارين' })
    expect(r.pieces.map((p) => p.id).sort()).toEqual([P(1), P(2), P(3), P(4)].sort())
    expect((await liste(db, { recherche: 'عين النقبي' })).pieces.map((p) => p.id).sort()).toEqual([P(12), P(13), P(14), P(15)].sort())
    // Le « Théière… » de l'exemple trouve maintenant le brrad de la dinanderie (traduction française validée).
    expect((await liste(db, { recherche: 'Théière' })).pieces.map((p) => p.id)).toContain(P(3))
  })

  it('la base et l’écran donnent le même nom arabe à chaque souk proposé', async () => {
    for (const souk of SOUKS_FES) {
      const [{ ar }] = await admin<{ ar: string | null }>(db, 'select public.souk_ar($1) as ar', [souk])
      expect(ar, souk).toBe(nomSouk(souk, 'ar'))
      expect(ar, souk).not.toBe(souk)
    }
  })

  it('chaque mot de l’exemple du champ de recherche trouve au moins une pièce, dans les 5 langues', async () => {
    for (const [langue, textes] of Object.entries({ fr, ar, en, es, zgh })) {
      const exemple = textes.pieces.vitrine.rechercher_exemple
      const mots = exemple.replace(/…/g, '').split(/[,،]/).map((m) => m.trim()).filter(Boolean)
      expect(mots.length, langue).toBeGreaterThan(1)
      for (const mot of mots) expect((await liste(db, { langue, recherche: mot })).pieces.length, `${langue} : « ${mot} »`).toBeGreaterThan(0)
    }
  })

  it('un atelier qui ne prend plus de commandes : ses pièces « sur commande » sortent de la vitrine', async () => {
    const base = await nouvelleBase(true)
    await admin(base, `update public.vendeurs set modes_vente = array['en_stock'] where id = $1`, [DINANDERIE])
    await expect(fiche(base, P(2))).rejects.toMatchObject({ code: 'piece_introuvable' })
    expect((await liste(base)).pieces.map((p) => p.id)).not.toContain(P(2))
    expect(await lire(base, P(2))).toMatchObject({ statut: 'publiee', visible: false, raison_cachee: 'mode_vente' })
    expect((await lire(base, P(30))).raison_cachee).toBe('atelier')
    expect((await lire(base, P(1))).raison_cachee).toBeNull()
  })

  it('une pièce remise en vitrine repart en tête de la Médina', async () => {
    const base = await nouvelleBase(true)
    const p29 = await lire(base, P(29))
    const retiree = await rpc<Piece>(base, ADMIN, 'console_retirer_piece', {
      p_piece_id: P(29), p_motif: 'Vérification du prix (motif fictif).', p_modifiee_le: p29.modifie_le,
    })
    const remise = await publier(base, retiree)
    expect(new Date(String(remise.publiee_le)).getTime()).toBeGreaterThan(new Date(String(p29.publiee_le)).getTime())
    expect((await liste(base)).pieces[0].id).toBe(P(29))
  })

  it('photo d’origine : l’acheteur reçoit la copie sans métadonnées ; l’original intact reste à l’équipe et à l’atelier', async () => {
    const base = await nouvelleBase(true)
    let p = await creer(base, BASMA, { titre: 'Coussin photographié', accord_atelier: ACCORD })
    const { piece, photo } = await ajouterPhoto(base, p)
    p = await publier(base, piece)
    expect(p.statut).toBe('publiee')
    const vue = await fiche(base, p.id)
    expect(vue.photos[0].origine).toBe(photo.chemin_origine_publique)
    for (const qui of [null, LEILA]) {
      expect(await rpc(base, qui, 'photo_lisible', { p_chemin: photo.chemin_origine }), String(qui)).toBe(false)
      expect(await rpc(base, qui, 'photo_lisible', { p_chemin: photo.chemin_origine_publique }), String(qui)).toBe(true)
    }
    const profilBasma = (await admin<{ profil_id: string }>(base, 'select profil_id from public.vendeurs where id = $1', [BASMA]))[0].profil_id
    for (const qui of [profilBasma, ADMIN]) expect(await rpc(base, qui, 'photo_lisible', { p_chemin: photo.chemin_origine }), qui).toBe(true)
    // La doublure du stockage applique la même règle : rien pour le public, l'original pour l'équipe.
    const backend = backendDeTest(base)
    expect(await backend.stockage.adresse('pieces', photo.chemin_origine)).toBe('')
    expect(await backend.stockage.adresse('pieces', photo.chemin_origine_publique)).not.toBe('')
    await backend.auth.incarner(ADMIN)
    expect(await backend.stockage.adresse('pieces', photo.chemin_origine)).not.toBe('')
  })

  it('le chemin de dépôt ne renseigne que l’équipe ; la doublure refuse un dépôt hors de l’équipe', async () => {
    const base = await nouvelleBase(true)
    const chemin = `${P(1)}/${randomUUID()}/origine-publique.jpg`
    expect(await rpc(base, ADMIN, 'chemin_photo_permis', { p_chemin: chemin })).toBe(true)
    for (const qui of [LEILA, PROFIL_SEFFARINE, PROFIL_ATTARINE]) {
      expect(await rpc(base, qui, 'chemin_photo_permis', { p_chemin: chemin }), qui).toBe(false)
    }
    const backend = backendDeTest(base)
    const fichier = new Blob(['x'], { type: 'image/jpeg' })
    await expect(backend.stockage.deposer('pieces', chemin, fichier)).rejects.toMatchObject({ code: 'acces_refuse' })
    await backend.auth.incarner(LEILA)
    await expect(backend.stockage.deposer('pieces', chemin, fichier)).rejects.toMatchObject({ code: 'acces_refuse' })
    await backend.auth.incarner(ADMIN)
    await expect(backend.stockage.deposer('pieces', `${P(1)}/x/../origine.jpg`, fichier)).rejects.toMatchObject({ code: 'acces_refuse' })
    expect(await backend.stockage.deposer('pieces', chemin, fichier)).toBe(chemin)
  })
})

describe('BM-04 relecture · tableau de bord de la console', () => {
  it('la file « à relire » y est comptée, avec la date de la plus ancienne', async () => {
    const db = await nouvelleBase(true)
    const t = await rpc<{ pieces: { a_relire: number; a_relire_depuis: string | null } }>(db, MODERATEUR, 'console_tableau_de_bord')
    expect(t.pieces.a_relire).toBe(2)
    expect(t.pieces.a_relire_depuis).not.toBeNull()
  })
})

describe('BM-04 relecture · dimensions', () => {
  it('longueur et largeur vont ensemble, la hauteur seulement avec elles : la base et l’écran le disent', async () => {
    const db = await nouvelleBase(true)
    const incompletes = [{ longueur_mm: 300 }, { largeur_mm: 200 }, { hauteur_mm: 90 }, { longueur_mm: 300, hauteur_mm: 90 }, { largeur_mm: 200, hauteur_mm: 90 }]
    for (const d of incompletes) {
      await expect(creer(db, BASMA, d), JSON.stringify(d)).rejects.toMatchObject({ code: 'dimensions_incompletes' })
    }
    const tapis = await creer(db, BASMA, { longueur_mm: 3000, largeur_mm: 2000 })
    expect(tapis).toMatchObject({ longueur_mm: 3000, largeur_mm: 2000, hauteur_mm: null })
    await expect(modifier(db, tapis, { largeur_mm: null })).rejects.toMatchObject({ code: 'dimensions_incompletes' })
    const boite = await modifier(db, tapis, { hauteur_mm: 90 })
    expect(boite.hauteur_mm).toBe(90)
    const sansMesure = await modifier(db, boite, { longueur_mm: null, largeur_mm: null, hauteur_mm: null })
    expect(sansMesure).toMatchObject({ longueur_mm: null, largeur_mm: null, hauteur_mm: null })
    // Une pièce enregistrée avant la règle avec une seule mesure se corrige ailleurs sans être bloquée.
    await admin(db, 'update public.pieces set longueur_mm = 400 where id = $1', [tapis.id])
    expect((await modifier(db, await lire(db, tapis.id), { prix_centimes: 41_000 })).prix_centimes).toBe(41_000)

    // L'écran le dit avant le serveur, sous « Dimensions » ; une mesure invalide garde son message.
    const s = (d: Partial<Record<'longueur' | 'largeur' | 'hauteur', string>>) =>
      lireSaisie({ ...saisieVide(), titre: 'Coussin fictif', categorie: 'tissage', prix: '400', stock: '1', ...d }).erreurs
    expect(s({ longueur: '30' })).toEqual({ longueur: 'dimensions_incompletes' })
    expect(s({ hauteur: '9' })).toEqual({ longueur: 'dimensions_incompletes' })
    expect(s({ largeur: '20', hauteur: '9' })).toEqual({ longueur: 'dimensions_incompletes' })
    expect(s({ longueur: '30', largeur: '20' })).toEqual({})
    expect(s({ longueur: '30', largeur: '20', hauteur: '9' })).toEqual({})
    expect(s({ longueur: '0' })).toEqual({ longueur: 'dimension_invalide' })
  })
})
