/** Listes de référence du parcours « Devenir vendeur ». */

/** Souks et quartiers de Fès proposés (noms propres, non traduits). « Autre » reste possible. */
export const SOUKS_FES = [
  'Seffarine',
  'Chouara',
  'Attarine',
  'Nejjarine',
  'Aïn Allou',
  'Aïn Nokbi',
  'Kissariat Al Kifah',
  'Souk el Henna',
  'Souk Sagha',
  'Talaa Kebira',
  'Talaa Sghira',
  'Bab Boujloud',
  "R'cif",
  'Fès Jdid',
  'Fès',
] as const

/** Métiers suggérés (clés de traduction `comptes.metiers.<clé>`). Le vendeur peut écrire le sien. */
export const METIERS = [
  'dinandier',
  'maroquinier',
  'tanneur',
  'ebeniste',
  'potier',
  'zelligeur',
  'tisserand',
  'brodeur',
  'babouchier',
  'bijoutier',
  'decoration',
  'bazar',
] as const

export const TYPES_VENDEUR = ['artisan', 'commercant', 'particulier'] as const
export type TypeVendeur = (typeof TYPES_VENDEUR)[number]

export const MODES_VENTE = ['en_stock', 'sur_commande'] as const
export type ModeVente = (typeof MODES_VENTE)[number]

export const ICONES_TYPE: Record<TypeVendeur, string> = {
  artisan: '🔨',
  commercant: '🛍️',
  particulier: '🏠',
}
