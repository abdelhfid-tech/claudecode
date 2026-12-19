import type { ModeVente, TypeVendeur } from '../comptes/reperes'
import type { StatutVendeur } from '../comptes/useCompte'

/** Données renvoyées par les fonctions SQL de BM-04 (migration 20261218000400). */

export const LANGUES_TEXTE = ['fr', 'ar', 'en', 'es', 'zgh'] as const
export type LangueTexte = (typeof LANGUES_TEXTE)[number]
export type EtatPiece = 'neuf' | 'occasion'
export type StatutPiece = 'brouillon' | 'a_relire' | 'publiee' | 'retiree'
export const VUES = ['face', 'detail', 'dos', 'atelier'] as const
export type VuePhoto = (typeof VUES)[number]
export type Appellation = 'atelier' | 'maalem' | 'maalma' | 'cooperative'
/** Origine d'un texte : l'atelier (saisi par l'équipe en V1), l'équipe, ou l'IA (R3). */
export type OrigineTexte = 'vendeur' | 'equipe' | 'ia'
export type Noms = Partial<Record<string, string>>

/** Codes du vocabulaire fermé des matières (table matieres, textes pieces.matieres.<code>). */
export const MATIERES = [
  'laine', 'coton', 'soie', 'soie_vegetale', 'cuir_chevre', 'cuir_vache', 'cuivre', 'laiton', 'argent', 'maillechort',
  'fer', 'bois_cedre', 'bois_thuya', 'bois_noyer', 'bois_olivier', 'argile', 'faience_emaillee', 'verre', 'os', 'corne',
  'pierre', 'palmier_doum', 'platre', 'autre',
] as const
export type Matiere = (typeof MATIERES)[number]

/** Une pièce sur une carte de la vitrine. */
export interface CartePiece {
  id: string
  titre: string
  /** Langue du titre montré (traduction validée, sinon l'original). */
  langue: LangueTexte
  prix_centimes: number
  etat: EtatPiece
  mode_vente: ModeVente
  delai_jours: number | null
  disponible: boolean
  categorie: string
  vendeur: { id: string; nom_atelier: string; souk: string; type: TypeVendeur }
  photo: { vignette: string; optimisee: string; largeur_px: number; hauteur_px: number; vue: VuePhoto } | null
}

export interface ListeVitrine {
  pieces: CartePiece[]
  /** Curseur de la page suivante (null : fin). */
  suivant: string | null
  total: number
  categories: { code: string; noms: Noms; nombre: number }[]
  souks: { souk: string; nombre: number }[]
}

/** Ce que la vitrine dit d'un atelier vérifié (vendeur_public de BM-02, et sa présentation). */
export interface AtelierPublic {
  id: string
  type: TypeVendeur
  nom_atelier: string
  metier: string
  souk: string
  modes_vente: ModeVente[]
  verifie: boolean
  depuis: string | null
  /** Le nom de la personne, seulement avec son accord (loi 09-08). */
  nom_maalem: string | null
  appellation: Appellation
}

export interface PhotoPublique {
  id: string
  ordre: number
  vue: VuePhoto
  origine: string
  optimisee: string
  vignette: string
  type_mime: string
  largeur_px: number
  hauteur_px: number
  cree_le: string
}

/** Fiche d'une pièce publiée (vitrine_piece). */
export interface FichePiece {
  id: string
  titre: string
  description: string
  langue: LangueTexte
  origine_texte: OrigineTexte
  /** Vrai : le texte montré est une traduction validée ; faux : l'original. */
  traduction: boolean
  langue_origine: LangueTexte
  langues: LangueTexte[]
  prix_centimes: number
  etat: EtatPiece
  mode_vente: ModeVente
  delai_jours: number | null
  disponible: boolean
  categorie: { code: string; noms: Noms }
  atelier: AtelierPublic
  photos: PhotoPublique[]
  longueur_mm: number | null
  largeur_mm: number | null
  hauteur_mm: number | null
  poids_g: number | null
  matieres: Matiere[]
  fragile: boolean
  contact_alimentaire: boolean
  publiee_le: string
}

export interface PageAtelierVitrine {
  atelier: AtelierPublic
  pieces: CartePiece[]
}

// ---------------------------------------------------------------------------
// Console
// ---------------------------------------------------------------------------

export interface PhotoConsole {
  id: string
  piece_id: string
  ordre: number
  vue: VuePhoto
  chemin_origine: string
  /** Copie de l'original sans métadonnées (GPS, appareil), montrée à l'acheteur ; null pour les illustrations du seed. */
  chemin_origine_publique: string | null
  chemin_optimisee: string
  chemin_vignette: string | null
  type_mime: string
  largeur_px: number
  hauteur_px: number
  poids_octets: number | null
  retiree_le: string | null
  cree_le: string
  cree_par: string | null
}

export interface TraductionConsole {
  piece_id: string
  langue: LangueTexte
  titre: string
  description: string
  origine: OrigineTexte
  validee: boolean
  validee_le: string | null
  validee_par: string | null
  cree_le: string
  modifie_le: string
}

/** Une pièce dans la console (piece_console). */
export interface PieceConsole {
  id: string
  vendeur_id: string
  categorie_id: string
  titre: string
  description: string
  langue_origine: LangueTexte
  origine_texte: 'vendeur' | 'ia'
  prix_centimes: number
  etat: EtatPiece
  mode_vente: ModeVente
  delai_jours: number | null
  stock: number | null
  statut: StatutPiece
  motif_statut: string | null
  longueur_mm: number | null
  largeur_mm: number | null
  hauteur_mm: number | null
  poids_g: number | null
  matieres: Matiere[]
  fragile: boolean
  contact_alimentaire: boolean
  cree_le: string
  cree_par: string | null
  modifie_le: string
  soumise_le: string | null
  soumise_par: string | null
  relue_le: string | null
  relue_par: string | null
  publiee_le: string | null
  retiree_le: string | null
  /** Dernier changement d'un champ couvert par l'accord de l'atelier (tout sauf le stock). */
  contenu_modifie_le: string
  /** Membres de l'équipe qui ont changé la pièce depuis son envoi en relecture (quatre yeux). */
  modifiee_par_depuis_envoi: string[]
  /** Renvoyée par un relecteur ou retirée après un signalement : repasse par la relecture. */
  relecture_exigee: boolean
  /** Accord de l'atelier sur le prix et la fiche (R1) : quand, comment, par qui. */
  accord_atelier_le: string | null
  accord_atelier_note: string
  accord_atelier_par: string | null
  accord_atelier_par_nom: string | null
  /** L'accord noté vaut pour cette version (donné après la dernière correction). */
  accord_valide: boolean
  categorie: { id: string; code: string; noms: Noms; ouverte_particuliers: boolean; interdite: boolean }
  vendeur: {
    id: string
    nom_atelier: string
    type: TypeVendeur
    statut: StatutVendeur
    modes_vente: ModeVente[]
    metier: string
    souk: string
  }
  photos: PhotoConsole[]
  traductions: TraductionConsole[]
  cree_par_nom: string | null
  soumise_par_nom: string | null
  relue_par_nom: string | null
  /** Vrai si son atelier n'a encore aucune pièce publiée : elle passera par la relecture. */
  premiere_piece: boolean
  /** La publier l'envoie en relecture (première pièce, ou relecture exigée). */
  relecture_requise: boolean
  /** Faux pour qui l'a préparée, envoyée ou changée depuis son envoi en relecture (quatre yeux). */
  peut_relire: boolean
  /** Faux pour qui l'a préparée ou envoyée. */
  peut_renvoyer: boolean
  /** En vitrine en ce moment (publiée, atelier vérifié, façon de vendre proposée, catégorie permise). */
  visible: boolean
  /** En stock à 0 : hors des listes, sa fiche reste joignable par son adresse. */
  epuisee: boolean
  /** Publiée mais cachée : pourquoi. */
  raison_cachee: 'atelier' | 'categorie' | 'mode_vente' | null
  /** L'interrupteur « vitrine » est allumé pour le public. */
  vitrine_allumee: boolean
  photo_min_px: number
  photo_principale_petite: boolean
}

export interface LignePieceConsole {
  id: string
  titre: string
  langue_origine: LangueTexte
  statut: StatutPiece
  prix_centimes: number
  etat: EtatPiece
  mode_vente: ModeVente
  modifie_le: string
  soumise_le: string | null
  publiee_le: string | null
  motif_statut: string | null
  categorie: { code: string; noms: Noms }
  vendeur: { id: string; nom_atelier: string; type: TypeVendeur; statut: StatutVendeur }
  photo: { vignette: string; largeur_px: number; hauteur_px: number } | null
  photos: number
  cree_par_nom: string | null
  soumise_par_nom: string | null
  peut_relire: boolean
  epuisee: boolean
  signalements_ouverts: number
}

export interface ListePiecesConsole {
  pieces: LignePieceConsole[]
  compteurs: Record<StatutPiece, number>
}

export interface PresentationAtelier {
  nom_maalem: string | null
  accord_nom_le: string | null
  accord_nom_note: string
  appellation: Appellation
  modifie_le: string
}

export interface AtelierConsole {
  id: string
  nom_atelier: string
  type: TypeVendeur
  statut: StatutVendeur
  metier: string
  souk: string
  modes_vente: ModeVente[]
  presentation: PresentationAtelier | null
  pieces: Record<StatutPiece, number>
}
