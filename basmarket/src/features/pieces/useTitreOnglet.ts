import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'

/**
 * Titre de l'onglet du navigateur, dans la langue choisie : « Plateau en cuivre · Basmarket »,
 * ou le titre tel quel avec `entier` (« Basmarket · La médina dans votre poche »).
 */
export function useTitreOnglet(titre: string | null | undefined, entier = false) {
  const { t } = useTranslation()
  useEffect(() => {
    if (!titre) return
    const avant = document.title
    document.title = entier ? titre : `${titre} · ${t('app.nom')}`
    return () => {
      document.title = avant
    }
  }, [titre, entier, t])
}
