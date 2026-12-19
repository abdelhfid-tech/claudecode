import { dhEnCentimes } from '../../../lib/argent'
import { chiffresLatins } from '../../../lib/chiffres'
import type { ModeVente, TypeVendeur } from '../../comptes/reperes'
import { centimesEnSaisie, lettresEtChiffres } from '../../console/format'
import { MATIERES, type EtatPiece, type LangueTexte, type Matiere, type PieceConsole } from '../types'

/**
 * Saisie d'une pièce dans la console : les champs tels qu'on les tape (textes),
 * leur contrôle (les mêmes bornes que le serveur, pour dire l'erreur sous le
 * champ avant l'envoi) et l'objet envoyé à console_creer_piece / console_modifier_piece.
 * Le serveur reste seul juge : il refait chaque contrôle.
 */
export interface Saisie {
  categorie: string
  titre: string
  description: string
  langue_origine: LangueTexte
  origine_texte: 'vendeur' | 'ia'
  /** En DH, tel que tapé (« 1 250 », « 1250,50 », chiffres arabes compris). */
  prix: string
  etat: EtatPiece
  mode_vente: ModeVente
  delai: string
  stock: string
  /** En centimètres, une décimale au plus (la base garde des millimètres). */
  longueur: string
  largeur: string
  hauteur: string
  /** En grammes. */
  poids: string
  matieres: Matiere[]
  fragile: boolean
  contact_alimentaire: boolean
  /**
   * Accord de l'atelier sur le prix et la fiche (R1) : comment et avec qui il a
   * été donné. Vide à chaque ouverture : chaque accord est noté et daté à part.
   */
  accord: string
}

export type ChampSaisie = keyof Saisie
export type ErreursSaisie = Partial<Record<ChampSaisie, string>>

export interface CategorieListe {
  id: string
  code: string
  noms: Partial<Record<string, string>>
  ouverte_particuliers: boolean
  interdite: boolean
}

/** Les catégories où un atelier de ce type peut publier (R6, comme categorie_permise côté serveur). */
export function categoriesPermises(categories: CategorieListe[], type: TypeVendeur | undefined): CategorieListe[] {
  return categories.filter((c) => !c.interdite && (type !== 'particulier' || c.ouverte_particuliers))
}

/** Bornes du serveur (migration BM-04 : piece_depuis_saisie). */
export const BORNES = {
  titre: { min: 3, max: 120 },
  prix: { min: 100, max: 100_000_000 },
  delai: { min: 1, max: 365 },
  stock: { min: 0, max: 9999 },
  dimension_mm: { min: 1, max: 10_000 },
  poids_g: { min: 1, max: 500_000 },
  description: 2000,
  accord: { lettres: 5, max: 300 },
} as const

/** Les champs couverts par l'accord de l'atelier : tout ce que montre la fiche, sauf le stock. */
const CHAMPS_COUVERTS: readonly ChampSaisie[] = [
  'categorie', 'titre', 'description', 'langue_origine', 'origine_texte', 'prix', 'etat', 'mode_vente', 'delai',
  'longueur', 'largeur', 'hauteur', 'poids', 'matieres', 'fragile', 'contact_alimentaire',
]

/** Vrai si un champ couvert par l'accord de l'atelier a changé entre deux saisies. */
export function couvertsChanges(avant: Saisie, apres: Saisie): boolean {
  return CHAMPS_COUVERTS.some((c) => JSON.stringify(avant[c]) !== JSON.stringify(apres[c]))
}

export function saisieVide(vendeur?: { type: TypeVendeur; modes_vente: ModeVente[] }): Saisie {
  return {
    categorie: '',
    titre: '',
    description: '',
    langue_origine: 'fr',
    origine_texte: 'vendeur',
    prix: '',
    etat: vendeur?.type === 'particulier' ? 'occasion' : 'neuf',
    mode_vente: vendeur?.modes_vente.includes('en_stock') === false ? 'sur_commande' : 'en_stock',
    delai: '',
    stock: '1',
    longueur: '',
    largeur: '',
    hauteur: '',
    poids: '',
    matieres: [],
    fragile: false,
    contact_alimentaire: false,
    accord: '',
  }
}

/** Millimètres → centimètres tels qu'on les tape (« 60 », « 3,5 »). */
export function mmEnSaisie(mm: number | null, langue: string): string {
  if (mm === null) return ''
  const cm = mm % 10 === 0 ? String(mm / 10) : (mm / 10).toFixed(1)
  return ['fr', 'es', 'zgh', 'ar'].includes(langue) ? cm.replace('.', ',') : cm
}

export function saisieDepuisPiece(p: PieceConsole, langue: string): Saisie {
  return {
    categorie: p.categorie.code,
    titre: p.titre,
    description: p.description,
    langue_origine: p.langue_origine,
    origine_texte: p.origine_texte,
    prix: centimesEnSaisie(p.prix_centimes, langue),
    etat: p.etat,
    mode_vente: p.mode_vente,
    delai: p.delai_jours === null ? '' : String(p.delai_jours),
    stock: p.stock === null ? '1' : String(p.stock),
    longueur: mmEnSaisie(p.longueur_mm, langue),
    largeur: mmEnSaisie(p.largeur_mm, langue),
    hauteur: mmEnSaisie(p.hauteur_mm, langue),
    poids: p.poids_g === null ? '' : String(p.poids_g),
    matieres: [...p.matieres],
    fragile: p.fragile,
    contact_alimentaire: p.contact_alimentaire,
    accord: '',
  }
}

/** Entier positif tapé (chiffres arabes compris, espaces ignorés) ; null si ce n'en est pas un. */
export function lireEntier(saisie: string): number | null {
  const s = chiffresLatins(saisie).replace(/[\s\u00a0\u202f]/g, '')
  if (!/^\d{1,9}$/.test(s)) return null
  return Number(s)
}

/** Centimètres tapés (« 60 », « 3,5 », « ٣٫٥ ») → millimètres entiers ; null si illisible. */
export function cmEnMm(saisie: string): number | null {
  const s = chiffresLatins(saisie).replace(/[\s\u00a0\u202f]/g, '').replace(/[,\u066B]/, '.')
  if (!/^\d{1,6}(\.\d)?$/.test(s)) return null
  const [e, d = '0'] = s.split('.')
  return Number(e) * 10 + Number(d)
}

/** Les matières dans l'ordre du vocabulaire (la fiche les montre dans cet ordre). */
export function rangerMatieres(m: readonly Matiere[]): Matiere[] {
  return MATIERES.filter((c) => m.includes(c))
}

/**
 * Contrôle la saisie et construit l'objet pour le serveur. Les champs
 * facultatifs vides partent à null (le serveur efface la valeur).
 * `accordRequis` : la pièce est en vitrine ou à relire et son prix ou sa fiche
 * changent ; l'accord de l'atelier doit être noté dans le même geste.
 */
export function lireSaisie(s: Saisie, accordRequis = false): { piece: Record<string, unknown>; erreurs: ErreursSaisie } {
  const erreurs: ErreursSaisie = {}
  const titre = s.titre.trim().replace(/\s+/g, ' ')
  if (titre.length < BORNES.titre.min || titre.length > BORNES.titre.max || lettresEtChiffres(titre) < 3) {
    erreurs.titre = 'titre_piece_invalide'
  }
  if (!s.categorie) erreurs.categorie = 'categorie_inconnue'
  if (s.description.length > BORNES.description) erreurs.description = 'texte_trop_long'
  const prix = dhEnCentimes(s.prix)
  if (prix === null || prix < BORNES.prix.min || prix > BORNES.prix.max) erreurs.prix = 'prix_invalide'

  const piece: Record<string, unknown> = {
    categorie: s.categorie,
    titre,
    description: s.description,
    langue_origine: s.langue_origine,
    origine_texte: s.origine_texte,
    prix_centimes: prix,
    etat: s.etat,
    mode_vente: s.mode_vente,
    matieres: rangerMatieres(s.matieres),
    fragile: s.fragile,
    contact_alimentaire: s.contact_alimentaire,
  }

  if (s.mode_vente === 'sur_commande') {
    const d = lireEntier(s.delai)
    if (d === null || d < BORNES.delai.min || d > BORNES.delai.max) erreurs.delai = 'delai_invalide'
    piece.delai_jours = d
  } else {
    const n = lireEntier(s.stock)
    if (n === null || n < BORNES.stock.min || n > BORNES.stock.max) erreurs.stock = 'stock_invalide'
    piece.stock = n
  }

  for (const champ of ['longueur', 'largeur', 'hauteur'] as const) {
    if (!s[champ].trim()) {
      piece[`${champ}_mm`] = null
      continue
    }
    const mm = cmEnMm(s[champ])
    if (mm === null || mm < BORNES.dimension_mm.min || mm > BORNES.dimension_mm.max) erreurs[champ] = 'dimension_invalide'
    piece[`${champ}_mm`] = mm
  }
  // Longueur et largeur vont ensemble, la hauteur seulement avec elles
  // (la vitrine n'affiche jamais une dimension isolée ; même règle côté serveur).
  const [lo, la, ha] = [piece.longueur_mm, piece.largeur_mm, piece.hauteur_mm].map((v) => v !== null)
  if ((lo !== la || (ha && !lo)) && !erreurs.longueur && !erreurs.largeur && !erreurs.hauteur) {
    erreurs.longueur = 'dimensions_incompletes'
  }
  if (!s.poids.trim()) {
    piece.poids_g = null
  } else {
    const g = lireEntier(s.poids)
    if (g === null || g < BORNES.poids_g.min || g > BORNES.poids_g.max) erreurs.poids = 'poids_invalide'
    piece.poids_g = g
  }
  const accord = s.accord.trim().replace(/\s+/g, ' ')
  if (accord) {
    if (lettresEtChiffres(accord) < BORNES.accord.lettres) erreurs.accord = 'accord_atelier_requis'
    else if (accord.length > BORNES.accord.max) erreurs.accord = 'texte_trop_long'
    piece.accord_atelier = accord
  } else if (accordRequis) {
    erreurs.accord = 'accord_atelier_requis'
  }
  return { piece, erreurs }
}

/** Le champ du formulaire que vise une erreur du serveur (pour la montrer sous ce champ). */
export const CHAMP_DE_L_ERREUR: Record<string, ChampSaisie> = {
  titre_piece_invalide: 'titre',
  prix_invalide: 'prix',
  etat_invalide: 'etat',
  particulier_occasion_seulement: 'etat',
  mode_vente_piece_invalide: 'mode_vente',
  mode_vente_non_propose: 'mode_vente',
  delai_invalide: 'delai',
  stock_invalide: 'stock',
  dimension_invalide: 'longueur',
  dimensions_incompletes: 'longueur',
  poids_invalide: 'poids',
  accord_atelier_requis: 'accord',
  matiere_inconnue: 'matieres',
  matiere_en_double: 'matieres',
  categorie_inconnue: 'categorie',
  categorie_interdite: 'categorie',
  categorie_non_permise: 'categorie',
  traduction_langue_origine: 'langue_origine',
}
