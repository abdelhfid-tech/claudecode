import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useBackend, useSession } from '../../data/backend'
import { estDemo, listerComptesFictifs, type CompteFictif } from './comptes-fictifs'
import { initiale } from './useCompte'

const GROUPES = ['equipe', 'vendeurs', 'acheteurs'] as const
const ROLES_EQUIPE = ['administrateur', 'moderateur', 'coursier']

/**
 * Sélecteur « Comptes fictifs » : en démonstration seulement, pour tester
 * chaque rôle en un geste. Aucun numéro de téléphone n'y est affiché.
 */
export function ComptesFictifs({ ouvert = false, onIncarne }: { ouvert?: boolean; onIncarne?: () => void }) {
  const { t } = useTranslation()
  const backend = useBackend()
  const session = useSession()
  const [comptes, setComptes] = useState<CompteFictif[]>([])

  useEffect(() => {
    let actif = true
    void listerComptesFictifs(backend).then((c) => actif && setComptes(c))
    return () => {
      actif = false
    }
  }, [backend, session?.userId])

  if (!estDemo(backend) || comptes.length === 0) return null

  async function incarner(id: string) {
    if (!estDemo(backend)) return
    await backend.auth.incarner(id)
    onIncarne?.()
  }

  function sousTitre(c: CompteFictif): string {
    if (c.groupe === 'equipe') {
      const r = c.roles.find((x) => ROLES_EQUIPE.includes(x))!
      return t(`comptes.roles.${r}`)
    }
    if (c.groupe === 'vendeurs') return `${c.nom_atelier} · ${t(`comptes.statuts.${c.statut}`)}`
    return t('comptes.roles.acheteur')
  }

  return (
    <details open={ouvert} className="carte border-2 border-dashed border-safran/70 bg-safran/10" data-testid="comptes-fictifs">
      <summary className="flex min-h-[44px] cursor-pointer items-center gap-2 font-medium">
        <span aria-hidden="true">🎭</span>
        {t('comptes.fictifs.titre')}
      </summary>
      <p className="mt-1 text-sm text-bois/70">{t('comptes.fictifs.explication')}</p>
      {GROUPES.map((g) => {
        const liste = comptes.filter((c) => c.groupe === g)
        if (liste.length === 0) return null
        return (
          <div key={g} className="mt-4">
            <h3 className="text-lg">{t(`comptes.fictifs.${g}`)}</h3>
            <ul className="mt-2 grid gap-2">
              {liste.map((c) => {
                const actuel = session?.userId === c.id
                return (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => void incarner(c.id)}
                      aria-current={actuel ? 'true' : undefined}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-start ring-1 transition ${
                        actuel ? 'bg-zellige text-chaux ring-zellige' : 'bg-white/80 ring-bois/10 hover:bg-white'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-titre text-lg ${
                          actuel ? 'bg-chaux text-zellige' : 'bg-chaux-fonce text-bois'
                        }`}
                      >
                        {initiale(c.nom_affiche)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{c.nom_affiche}</span>
                        <span className={`block truncate text-xs ${actuel ? 'text-chaux/80' : 'text-bois/75'}`}>{sousTitre(c)}</span>
                      </span>
                      {actuel ? <span className="text-xs">{t('comptes.fictifs.actuel')}</span> : null}
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })}
    </details>
  )
}
