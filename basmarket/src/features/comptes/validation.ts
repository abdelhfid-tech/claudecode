import { TYPES_VENDEUR } from './reperes'
import type { DemandeVendeur } from './useCompte'

// Miroir de public.texte_propre (migration 20261218000320, liste des invisibles
// complétée par 20261218000340) : les blancs sont ramenés à une espace, puis
// caractères de contrôle et invisibles sont refusés.
const BLANCS = /[\t\n\v\f\r \u0085\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u2800\u3000]+/g
// oxlint-disable-next-line no-control-regex, no-misleading-character-class -- voulu : miroir du refus SQL, points de code isolés (U+034F, U+180B…)
const INTERDITS = /[\u0001-\u001f\u007f-\u009f\u00ad\u034f\u115f\u1160\u17b4\u17b5\u180b-\u180f\u200b\u2028\u2029\u202a-\u202e\u2060-\u206f\u3164\ufeff\uffa0\ufff9-\ufffb\u{1d173}-\u{1d17a}\u{e0000}-\u{e007f}]/u

/** Le premier champ texte de la demande qui contient un caractère refusé par le serveur. */
export function champTexteInvalide(d: DemandeVendeur): 'nom_atelier' | 'metier' | 'souk' | null {
  for (const champ of ['nom_atelier', 'metier', 'souk'] as const) {
    if (INTERDITS.test(d[champ].replace(BLANCS, ' '))) return champ
  }
  return null
}

/** Contrôles du formulaire, identiques à ceux de la fonction SQL verifier_demande_vendeur. */
export function erreurDemande(d: DemandeVendeur, etape: 1 | 2 | 3): string | null {
  if (!TYPES_VENDEUR.includes(d.type)) return 'type_vendeur_invalide'
  if (etape === 1) return null
  if (champTexteInvalide(d)) return 'texte_invalide'
  const nom = d.nom_atelier.trim()
  if (nom.length < 2 || nom.length > 60) return 'nom_atelier_invalide'
  if (d.type !== 'particulier' && !d.metier.trim()) return 'metier_requis'
  if (d.type !== 'particulier' && !d.souk.trim()) return 'souk_requis'
  if (d.modes_vente.length === 0) return 'mode_vente_invalide'
  return null
}

