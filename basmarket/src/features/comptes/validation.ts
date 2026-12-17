import { TYPES_VENDEUR } from './reperes'
import type { DemandeVendeur } from './useCompte'

/** Contrôles du formulaire, identiques à ceux de la fonction SQL verifier_demande_vendeur. */
export function erreurDemande(d: DemandeVendeur, etape: 1 | 2 | 3): string | null {
  if (!TYPES_VENDEUR.includes(d.type)) return 'type_vendeur_invalide'
  if (etape === 1) return null
  const nom = d.nom_atelier.trim()
  if (nom.length < 2 || nom.length > 60) return 'nom_atelier_invalide'
  if (d.type !== 'particulier' && !d.metier.trim()) return 'metier_requis'
  if (d.type !== 'particulier' && !d.souk.trim()) return 'souk_requis'
  if (d.modes_vente.length === 0) return 'mode_vente_invalide'
  return null
}

