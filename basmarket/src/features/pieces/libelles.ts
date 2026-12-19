import type { TFunction } from 'i18next'
import type { AtelierPublic } from './types'

/**
 * Libellé de « Commander à… » (contrat de BM-04, repris par BM-18) : « à cet atelier » par
 * défaut, « à ce maâlem » ou « à cette maâlma » si la personne l'a choisi, « à cette
 * coopérative » ; « à cette boutique » pour un commerçant. null pour un particulier, qui
 * vend ses objets et ne prend pas de commande.
 */
export function libelleCommander(a: Pick<AtelierPublic, 'type' | 'appellation'>, t: TFunction): string | null {
  if (a.type === 'particulier') return null
  if (a.type === 'commercant') return t('pieces.atelier.commander.boutique')
  return t(`pieces.atelier.commander.${a.appellation}`)
}

/** « Maâlem Driss Benjelloun », « Maâlma Fatima Zahra Tazi », ou le nom seul (avec son accord). */
export function nomPersonne(a: Pick<AtelierPublic, 'nom_maalem' | 'appellation'>, t: TFunction): string | null {
  if (!a.nom_maalem) return null
  if (a.appellation === 'maalem' || a.appellation === 'maalma') return t(`pieces.atelier.titre.${a.appellation}`, { nom: a.nom_maalem })
  return a.nom_maalem
}

/**
 * Variante d'un texte selon qui vend (option « context » d'i18next) : l'atelier par
 * défaut, « boutique » pour un commerçant, « particulier » pour une personne qui vend
 * ses objets. Les clés <cle>_boutique et <cle>_particulier existent dans les 5 langues.
 */
export function contexteVendeur(type: AtelierPublic['type']): 'boutique' | 'particulier' | undefined {
  if (type === 'commercant') return 'boutique'
  if (type === 'particulier') return 'particulier'
  return undefined
}
