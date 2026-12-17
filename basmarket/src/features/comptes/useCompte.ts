import { useCallback, useEffect, useRef, useState } from 'react'
import { useBackend, useSession } from '../../data/backend'
import { ErreurMetier } from '../../data/types'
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

/** Le compte de l'utilisateur connecté (fonction SQL `mon_compte`), relu à chaque changement de session. */
export function useCompte() {
  const backend = useBackend()
  const session = useSession()
  const userId = session?.userId ?? null
  const [compte, setCompte] = useState<Compte | null>(null)
  const [chargement, setChargement] = useState(userId !== null)
  const [erreur, setErreur] = useState<ErreurMetier | null>(null)
  const derniere = useRef(0)

  const recharger = useCallback(async () => {
    const id = ++derniere.current
    if (!userId) {
      setCompte(null)
      setChargement(false)
      return
    }
    setChargement(true)
    try {
      const r = await backend.rpc<Compte | null>('mon_compte')
      if (id === derniere.current) {
        setCompte(r ?? null)
        setErreur(null)
      }
    } catch (e) {
      if (id === derniere.current) setErreur(e instanceof ErreurMetier ? e : new ErreurMetier('erreur_inconnue'))
    } finally {
      if (id === derniere.current) setChargement(false)
    }
  }, [backend, userId])

  useEffect(() => {
    void recharger()
    const ecoute = () => void recharger()
    bus.addEventListener('compte', ecoute)
    return () => bus.removeEventListener('compte', ecoute)
  }, [recharger])

  return { session, compte, chargement, erreur, recharger }
}

export function initiale(nom: string | undefined | null): string {
  const n = (nom ?? '').trim()
  return n ? Array.from(n)[0].toUpperCase() : '☺'
}
