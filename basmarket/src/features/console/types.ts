import type { Role, StatutVendeur } from '../comptes/useCompte'
import type { ModeVente, TypeVendeur } from '../comptes/reperes'
import type { CibleSignalement, MotifSignalement, StatutSignalement } from '../signalements/motifs'

/** Données renvoyées par les fonctions SQL de la console (migration BM-03). */

export interface LigneJournal {
  id: number
  cree_le: string
  auteur_id: string | null
  auteur_nom: string
  auteur_roles: string[]
  /** « objet.verbe » : vendeur.verifie, categorie.modifiee, interrupteur.allume… */
  action: string
  cible_type: string
  cible_id: string | null
  cible_libelle: string
  /** Pour une catégorie : ses noms actuels dans les 5 langues (le libellé garde le nom français du moment). */
  cible_noms?: Partial<Record<string, string>> | null
  details: Record<string, unknown>
}

export interface PageJournal {
  lignes: LigneJournal[]
  /** id à passer en p_avant pour la page suivante ; null : fin du journal. */
  suivant: number | null
}

export interface VendeurConsole {
  id: string
  type: TypeVendeur
  nom_atelier: string
  metier: string
  souk: string
  statut: StatutVendeur
  motif_statut: string | null
  cree_le: string
  statut_modifie_le: string
  nom_affiche: string
  signalements_ouverts: number
}

export interface SignalementConsole {
  id: string
  cible_type: CibleSignalement
  cible_id: string
  /** Nom lisible de la cible (null si elle n'existe plus). */
  cible_libelle: string | null
  motif: MotifSignalement
  details: string
  auteur_id: string | null
  auteur_nom: string | null
  statut: StatutSignalement
  cible_retiree: boolean
  /** Motif du retrait, ou note interne de l'équipe. Jamais montrée à l'auteur du signalement. */
  decision: string | null
  decide_par: string | null
  decide_par_nom: string | null
  decide_le: string | null
  cree_le: string
  autres_ouverts: number
  /** La cible est à la personne connectée (son atelier) : elle ne décide pas, un autre membre de l'équipe le fera. */
  sur_moi: boolean
  /** La personne connectée a envoyé ce signalement : elle ne le décide pas non plus. */
  par_moi?: boolean
  /**
   * La personne connectée a elle-même un signalement ouvert sur la même cible :
   * elle ne décide d'aucun signalement sur cette cible (relecture, tour 2).
   */
  cible_signalee_par_moi?: boolean
}

export interface FicheVendeurConsole {
  vendeur: {
    id: string
    profil_id: string
    type: TypeVendeur
    nom_atelier: string
    metier: string
    souk: string
    statut: StatutVendeur
    motif_statut: string | null
    modes_vente: ModeVente[]
    cree_le: string
    verifie_le: string | null
    statut_modifie_le: string
    /** Version lue, renvoyée à definir_statut_vendeur (relecture BM-02). */
    modifie_le: string
  }
  profil: {
    id: string
    nom_affiche: string
    telephone: string | null
    email: string | null
    langue: string
    roles: Role[]
    cree_le: string
  }
  est_moi: boolean
  journal: LigneJournal[]
  signalements: SignalementConsole[]
}

export type LangueNom = 'fr' | 'ar' | 'en' | 'es' | 'zgh'

export interface Categorie {
  id: string
  code: string
  noms: Partial<Record<LangueNom, string>>
  /** Points de base : 1000 = 10 %. */
  taux_commission_pb: number
  ouverte_particuliers: boolean
  interdite: boolean
  /** Interdite par la règle R6 : ne peut jamais être rouverte. */
  interdite_r6: boolean
  ordre: number
  cree_le: string
  modifie_le: string
}

export interface ProfilCourt {
  id: string
  nom_affiche: string
  roles: Role[]
  nom_atelier: string | null
  /** Les 4 derniers chiffres du téléphone, pour distinguer deux homonymes (R8 : jamais le numéro complet ici). */
  telephone_fin?: string | null
}

export interface InterrupteurConsole {
  nom: string
  allume: boolean
  commentaire: string
  modifie_le: string
  /** Allumage progressif : profils pour qui la fonction est allumée même si elle est éteinte pour tous. */
  pour_profils: ProfilCourt[]
}

export interface Reglage {
  cle: string
  valeur: unknown
  /** entier, booleen (d'autres types pourront s'ajouter). */
  type: string
  minimum: number | null
  maximum: number | null
  /** points_base, centimes, jours, par_jour… */
  unite: string
  brique: string
  en_service: boolean
  description: string
  modifie_le: string
  modifie_par: string | null
  modifie_par_nom: string | null
}

export interface TableauDeBord {
  vendeurs: { en_attente: number; verifie: number; suspendu: number; attente_depuis: string | null }
  signalements: { ouverts: number; ouvert_depuis: string | null }
  /** BM-04 : les pièces qui attendent une relecture (quatre yeux). */
  pieces: { a_relire: number; a_relire_depuis: string | null }
  categories: { ouvertes: number; interdites: number }
  interrupteurs: { allumes: number; total: number }
  journal: LigneJournal[]
  administrateur: boolean
}
