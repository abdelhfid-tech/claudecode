import { NavLink, Outlet } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Frise } from './Frise'
import { SelecteurLangue } from './SelecteurLangue'
import { BandeauDemo } from './BandeauDemo'
import { useEnLigne } from '../lib/useEnLigne'

export interface OngletNav {
  vers: string
  cle: string
  icone: string
}

export const NAV_ACHETEUR: OngletNav[] = [
  { vers: '/', cle: 'nav.medina', icone: '🕌' },
  { vers: '/couffin', cle: 'nav.couffin', icone: '🧺' },
  { vers: '/commandes', cle: 'nav.commandes', icone: '📦' },
  { vers: '/vendre', cle: 'nav.vendre', icone: '🏺' },
]

/** Coquille de l'application : en-tête, frise, contenu, navigation basse. */
export function Coquille({ onglets = NAV_ACHETEUR, enteteDroite }: { onglets?: OngletNav[]; enteteDroite?: React.ReactNode }) {
  const { t } = useTranslation()
  const enLigne = useEnLigne()
  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col bg-chaux">
      <header className="sticky top-0 z-20 bg-bois text-chaux">
        <div className="flex items-center justify-between gap-3 px-4 py-2">
          <NavLink to="/" className="flex min-h-[44px] items-center gap-2">
            <span className="font-titre text-2xl font-semibold">{t('app.nom')}</span>
            <span className="hidden font-calli text-sm text-safran sm:inline">{t('app.slogan')}</span>
          </NavLink>
          <div className="flex items-center gap-2">
            {enteteDroite}
            <SelecteurLangue />
          </div>
        </div>
        <Frise />
      </header>
      <BandeauDemo />
      {!enLigne ? (
        <p role="status" className="bg-fes px-4 py-2 text-center text-sm text-chaux">
          {t('app.hors_ligne')}
        </p>
      ) : null}
      <main className="flex-1 pb-24">
        <Outlet />
      </main>
      <nav aria-label={t('nav.principale')} className="fixed inset-x-0 bottom-0 z-20 mx-auto max-w-3xl bg-bois text-chaux">
        <Frise />
        <ul className="grid" style={{ gridTemplateColumns: `repeat(${onglets.length}, minmax(0, 1fr))` }}>
          {onglets.map((o) => (
            <li key={o.vers}>
              <NavLink
                to={o.vers}
                end={o.vers === '/'}
                className={({ isActive }) =>
                  `flex min-h-[60px] flex-col items-center justify-center gap-0.5 text-xs ${
                    isActive ? 'font-semibold text-safran' : 'text-chaux/80'
                  }`
                }
              >
                <span aria-hidden="true" className="text-xl">
                  {o.icone}
                </span>
                {t(o.cle)}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
