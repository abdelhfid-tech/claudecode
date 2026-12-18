import { createContext, createElement, useContext, useEffect, type ReactNode } from 'react'
import { useSession } from '../../data/backend'
import type { ErreurMetier, Session } from '../../data/types'
import { useRpc } from '../../lib/useRpc'
import type { ModeVente, TypeVendeur } from './reperes'

export type Role = 'acheteur' | 'vendeur' | 'administrateur' | 'moderateur' | 'coursier'
export type StatutVendeur = 'en_attente' | 'verifie' | 'suspendu'

export interface Profil {
  id: string
  nom_affiche: string
  telephone: string | null
  email: string | null
  langue: string
  roles: Role[]
}

export interface Vendeur {
  id: string
  type: TypeVendeur
  nom_atelier: string
  metier: string
  souk: string
  statut: StatutVendeur
  motif_statut: string | null
  modes_vente: ModeVente[]
  cree_le: string
  verifie_le: string | null
}

export interface Compte {
  profil: Profil
  vendeur: Vendeur | null
  est_equipe: boolean
}

export interface DemandeVendeur {
  type: TypeVendeur
  nom_atelier: string
  metier: string
  souk: string
  modes_vente: ModeVente[]
}

const bus = new EventTarget()

/** Prévient tous les écrans que le compte a changé (profil modifié, demande envoyée…). */
export function signalerCompteModifie() {
  bus.dispatchEvent(new Event('compte'))
}

export interface EtatCompte {
  session: Session | null
  compte: Compte | null
  chargement: boolean
  erreur: ErreurMetier | null
  /** Le compte affiché vient du téléphone (réseau coupé) : il peut avoir changé depuis. */
  depuisCache: boolean
  recharger: () => Promise<void>
}

const CompteContext = createContext<EtatCompte | null>(null)

/**
 * Lecture de `mon_compte` par le cache des lectures (useRpc) : le compte déjà
 * vu se réaffiche tout de suite et hors connexion ; il est effacé du téléphone
 * à la déconnexion. `actif` faux : ne lit rien (un CompteProvider s'en charge).
 */
function useLectureCompte(actif: boolean): EtatCompte {
  const session = useSession()
  const lecture = useRpc<Compte | null>(actif && session ? 'mon_compte' : null)
  const { recharger } = lecture
  useEffect(() => {
    if (!actif) return
    const ecoute = () => void recharger()
    bus.addEventListener('compte', ecoute)
    return () => bus.removeEventListener('compte', ecoute)
  }, [actif, recharger])
  return {
    session,
    compte: session ? (lecture.donnees ?? null) : null,
    chargement: session ? lecture.chargement : false,
    erreur: session ? lecture.erreur : null,
    depuisCache: session ? lecture.depuisCache : false,
    recharger,
  }
}

/** Une seule lecture du compte pour toute l'application (en-tête, onglets, console). */
export function CompteProvider({ children }: { children: ReactNode }) {
  const etat = useLectureCompte(true)
  return createElement(CompteContext.Provider, { value: etat }, children)
}

/** Le compte de l'utilisateur connecté (fonction SQL `mon_compte`), relu à chaque changement de session. */
export function useCompte(): EtatCompte {
  const partage = useContext(CompteContext)
  const local = useLectureCompte(partage === null)
  return partage ?? local
}

export function initiale(nom: string | undefined | null): string {
  const n = (nom ?? '').trim()
  return n ? Array.from(n)[0].toUpperCase() : '☺'
}
