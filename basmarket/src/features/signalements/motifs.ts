/**
 * Ce que l'on peut signaler, et pour quels motifs. Reflet de la fonction SQL
 * `motifs_signalement` (migration BM-03), qui fait foi : BM-04 (pièces) et
 * BM-12 (avis, réponses) l'enrichissent, et ajoutent ici leurs motifs.
 */
export const CIBLES_SIGNALEMENT = ['vendeur', 'piece', 'avis', 'reponse'] as const
export type CibleSignalement = (typeof CIBLES_SIGNALEMENT)[number]

export const MOTIFS_PAR_CIBLE = {
  vendeur: ['arnaque', 'faux_atelier', 'contrefacon', 'contenu_offensant', 'autre'],
  piece: ['contrefacon', 'produit_interdit', 'description_trompeuse', 'contenu_offensant', 'autre'],
  avis: ['faux_avis', 'contenu_offensant', 'donnees_personnelles', 'autre'],
  reponse: ['contenu_offensant', 'donnees_personnelles', 'autre'],
} as const satisfies Record<CibleSignalement, readonly string[]>

export type MotifSignalement = (typeof MOTIFS_PAR_CIBLE)[CibleSignalement][number]

export type StatutSignalement = 'ouvert' | 'retenu' | 'rejete'

/** « autre » demande une précision (details_requis côté serveur). */
export function detailsObligatoires(motif: MotifSignalement | null): boolean {
  return motif === 'autre'
}

/**
 * Une précision compte : au moins une lettre ou un chiffre, comme le serveur
 * (public.lettres_et_chiffres). « ... » ou des espaces seules ne disent rien.
 */
export function precisionSuffisante(details: string): boolean {
  // L'allongement arabe (tatweel, U+0640) n'est pas une lettre pour le serveur.
  return /[\p{L}\p{Nd}]/u.test(details.replace(/\u0640/g, ''))
}

/** Longueur maximale des précisions (contrainte SQL signalements.details). */
export const DETAILS_MAX = 500
