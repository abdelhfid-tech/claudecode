import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Frise } from './Frise'
import { SelecteurLangue } from './SelecteurLangue'
import { BandeauDemo } from './BandeauDemo'
import { useEnLigne } from '../lib/useEnLigne'

export interface OngletNav {
  vers: string
  cle: string
  icone: string
  /** Autres débuts d'adresse où l'onglet reste allumé (BM-04 : la fiche d'une pièce et la page d'un atelier sont dans la Médina). */
  actifSur?: string[]
}

export const NAV_ACHETEUR: OngletNav[] = [
  { vers: '/', cle: 'nav.medina', icone: '🕌', actifSur: ['/piece/', '/atelier/'] },
  { vers: '/couffin', cle: 'nav.couffin', icone: '🧺' },
  { vers: '/commandes', cle: 'nav.commandes', icone: '📦' },
  { vers: '/vendre', cle: 'nav.vendre', icone: '🏺' },
]

/**
 * Coquille de l'application : en-tête de bois, frise de rosaces, contenu sur la chaux,
 * navigation du bas bordée d'une tresse. Sur grand écran, la colonne est posée dans un
 * mur de zellige (khatam), comme un panneau de chaux dans un riad.
 */
export function Coquille({ onglets = NAV_ACHETEUR, enteteDroite }: { onglets?: OngletNav[]; enteteDroite?: React.ReactNode }) {
  const { t } = useTranslation()
  const enLigne = useEnLigne()
  const { pathname } = useLocation()
  return (
    <div className="min-h-dvh md:marge-zellige">
      <div className="mx-auto flex min-h-dvh max-w-3xl flex-col bg-chaux md:shadow-[0_0_0_3px_var(--color-chaux),0_0_0_7px_var(--color-bois)]">
        <header className="sticky top-0 z-20 bg-bois text-chaux">
          <div className="flex items-center justify-between gap-2 px-4 py-2">
            <NavLink to="/" className="flex min-h-[44px] min-w-0 items-center gap-2">
              <span className="truncate font-titre text-2xl font-semibold">{t('app.nom')}</span>
              <span className="hidden font-calli text-sm text-safran sm:inline">{t('app.slogan')}</span>
            </NavLink>
            {/* À 320-360 px, les cinq langues tiennent sur une ligne : le sélecteur et le lien se resserrent. */}
            <div className="flex min-w-0 shrink-0 items-center gap-1 sm:gap-2">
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
          <Frise motif="tresse" />
          <ul className="grid" style={{ gridTemplateColumns: `repeat(${onglets.length}, minmax(0, 1fr))` }}>
            {onglets.map((o) => (
              <li key={o.vers}>
                <NavLink
                  to={o.vers}
                  end={o.vers === '/'}
                  className={({ isActive }) =>
                    `flex min-h-[60px] flex-col items-center justify-center gap-0.5 text-xs ${
                      isActive || o.actifSur?.some((d) => pathname.startsWith(d)) ? 'font-semibold text-safran' : 'text-chaux/80'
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
    </div>
  )
}
