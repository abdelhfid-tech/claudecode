import { Suspense, useEffect, useRef, type ReactNode } from 'react'
import { Link, Navigate, NavLink, Route, Routes, matchPath, useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useBackend } from '../../data/backend'
import { Frise } from '../../components/Frise'
import { SelecteurLangue } from '../../components/SelecteurLangue'
import { BandeauDemo } from '../../components/BandeauDemo'
import { Chargement } from '../../components/Chargement'
import { Erreur } from '../../components/Erreur'
import { useEnLigne } from '../../lib/useEnLigne'
import { useRpc } from '../../lib/useRpc'
import { useCompte, type Compte } from '../comptes/useCompte'
import { useInterrupteurs } from '../interrupteurs/Interrupteurs'
import { ConsoleContext } from './contexte'
import { PAGES_CONSOLE } from './pages'
import type { TableauDeBord } from './types'

/**
 * Console de l'équipe (/console) : administrateur et modérateur seulement.
 * L'écran refuse les autres comptes ; chaque fonction SQL de la console le
 * vérifie aussi côté serveur (acces_refuse), l'écran n'est qu'une politesse.
 * Pas d'interrupteur ici : la console doit rester joignable pour allumer et
 * éteindre les autres fonctions.
 */
export default function Console() {
  const { session, compte, chargement, erreur, recharger } = useCompte()
  const interrupteurs = useInterrupteurs()
  const { pathname, search } = useLocation()
  if (!session) {
    // La connexion (BM-02) a son interrupteur : éteint, l'écran de connexion
    // ne s'affiche pas. On le dit ici plutôt que d'envoyer l'équipe vers un
    // écran « fonction éteinte » sans explication.
    if (!interrupteurs.pret) {
      return (
        <CadreSimple>
          <Chargement />
        </CadreSimple>
      )
    }
    if (interrupteurs.etat.connexion !== true) {
      return (
        <CadreSimple>
          <ConnexionEteinte />
        </CadreSimple>
      )
    }
    return <Navigate to={`/connexion?retour=${encodeURIComponent(pathname + search)}`} replace />
  }
  if (!compte) {
    return (
      <CadreSimple>
        {chargement ? (
          <Chargement />
        ) : erreur ? (
          <div className="mx-auto max-w-md p-4">
            <Erreur erreur={erreur} onReessayer={() => void recharger()} />
          </div>
        ) : (
          <AccesRefuse />
        )}
      </CadreSimple>
    )
  }
  if (!compte.est_equipe) {
    return (
      <CadreSimple>
        <AccesRefuse />
      </CadreSimple>
    )
  }
  return <CoquilleConsole compte={compte} />
}

/** Refus affiché à un acheteur, un vendeur ou un coursier qui tape l'adresse. */
function AccesRefuse() {
  const { t } = useTranslation()
  return (
    <section data-testid="console-refusee" className="mx-auto flex max-w-md flex-col items-center gap-4 px-6 py-16 text-center">
      <div aria-hidden="true" className="arche flex h-28 w-20 items-center justify-center bg-brique/15 text-4xl">
        🔒
      </div>
      <h1 className="text-3xl">{t('console.refus.titre')}</h1>
      <p className="text-bois/80">{t('console.refus.texte')}</p>
      <Link to="/" className="btn-principal">
        {t('console.retour_medina')}
      </Link>
    </section>
  )
}

/** Personne de connecté et connexion éteinte : comment rouvrir la console. */
function ConnexionEteinte() {
  const { t } = useTranslation()
  return (
    <section data-testid="console-connexion-eteinte" className="mx-auto flex max-w-md flex-col items-center gap-4 px-6 py-16 text-center">
      <div aria-hidden="true" className="arche flex h-28 w-20 items-center justify-center bg-safran/25 text-4xl">
        🔌
      </div>
      <h1 className="text-3xl">{t('console.connexion_eteinte.titre')}</h1>
      <p className="text-bois/80">{t('console.connexion_eteinte.texte')}</p>
      <button type="button" className="btn-principal" onClick={() => window.location.reload()}>
        {t('console.connexion_eteinte.recharger')}
      </button>
      <Link to="/" className="inline-flex min-h-11 items-center text-bois/80 underline underline-offset-4">
        {t('console.retour_medina')}
      </Link>
    </section>
  )
}

function Marque({ petite = false }: { petite?: boolean }) {
  const { t } = useTranslation()
  return (
    <span className="flex items-baseline gap-1.5">
      <span className={`font-titre font-semibold ${petite ? 'text-xl' : 'text-3xl'}`}>{t('app.nom')}</span>
      <span className={`font-calli text-safran ${petite ? 'text-base' : 'text-xl'}`}>{t('console.titre')}</span>
    </span>
  )
}

/** Cadre minimal (refus, chargement) : en-tête de la console sans menu. */
function CadreSimple({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-chaux">
      <header className="bg-bois text-chaux">
        <div className="flex items-center justify-between gap-3 px-3 py-2 md:px-6">
          <Link to="/" className="flex min-h-11 items-center">
            <Marque petite />
          </Link>
          <SelecteurLangue />
        </div>
        <Frise motif="chevrons" />
      </header>
      <BandeauDemo />
      <main>{children}</main>
    </div>
  )
}

function libelleRole(compte: Compte): 'administrateur' | 'moderateur' {
  return compte.profil.roles.includes('administrateur') ? 'administrateur' : 'moderateur'
}

/** Mise en page de la console : colonne latérale sur ordinateur, menu défilant sur téléphone. */
function CoquilleConsole({ compte }: { compte: Compte }) {
  const { t } = useTranslation()
  const backend = useBackend()
  const navigate = useNavigate()
  const enLigne = useEnLigne()
  const { pathname } = useLocation()
  const role = libelleRole(compte)
  const administrateur = role === 'administrateur'
  const tableau = useRpc<TableauDeBord>('console_tableau_de_bord', {}, { cache: false })
  const { recharger } = tableau
  const nomAffiche = compte.profil.nom_affiche || t('console.sans_nom')

  // Les pastilles restent à jour quand la console reste ouverte.
  useEffect(() => {
    const id = setInterval(() => void recharger(), 60_000)
    const auFocus = () => void recharger()
    window.addEventListener('focus', auFocus)
    return () => {
      clearInterval(id)
      window.removeEventListener('focus', auFocus)
    }
  }, [recharger])

  // Titre de l'onglet : « Vendeurs · Console · Basmarket » (une fiche prend le nom de sa rubrique).
  const pageCourante = PAGES_CONSOLE.find((p) => matchPath({ path: `/console/${p.chemin}`, end: true }, pathname))
  const pageMenu = pageCourante?.menu
    ? pageCourante
    : PAGES_CONSOLE.find((p) => p.menu && p.chemin !== '' && pathname.startsWith(`/console/${p.chemin}/`))
  const libellePage = pageMenu?.menu ? t(pageMenu.menu.libelle) : null
  useEffect(() => {
    const avant = document.title
    document.title = [libellePage, t('console.titre'), t('app.nom')].filter(Boolean).join(' · ')
    return () => {
      document.title = avant
    }
  }, [libellePage, t])

  // Nouvelle page : on repart du haut (utile sur téléphone, après une longue liste).
  useEffect(() => {
    const main = document.getElementById('contenu-console')
    if (main && typeof main.scrollIntoView === 'function' && window.scrollY > 0) window.scrollTo({ top: 0 })
  }, [pathname])

  function deconnecter() {
    void backend.auth.deconnecter().then(() => navigate('/', { replace: true }))
  }

  return (
    <ConsoleContext.Provider
      value={{
        compte,
        administrateur,
        tableau: tableau.donnees,
        erreurTableau: tableau.erreur,
        rafraichirTableau: () => void recharger(),
      }}
    >
      <a
        href="#contenu-console"
        className="sr-only z-50 rounded-lg bg-safran px-4 py-3 font-medium text-bois focus:not-sr-only focus:fixed focus:start-3 focus:top-3"
      >
        {t('console.aller_au_contenu')}
      </a>
      <div className="min-h-dvh bg-chaux md:grid md:grid-cols-[16rem_minmax(0,1fr)]">
        <aside className="hidden bg-bois text-chaux md:sticky md:top-0 md:flex md:h-dvh md:flex-col">
          <Link to="/console" className="px-5 pt-5 pb-4">
            <Marque />
          </Link>
          <Frise motif="chevrons" />
          <Menu vertical tableau={tableau.donnees} />
          <div className="grid gap-2 border-t border-white/10 px-4 py-4 text-sm">
            <div className="min-w-0 px-1">
              <p className="truncate font-medium">{nomAffiche}</p>
              <p className="text-safran" data-testid="role-console">
                {t(`comptes.roles.${role}`)}
              </p>
            </div>
            <SelecteurLangue />
            <div className="flex flex-wrap gap-x-3">
              <Link to="/" className="inline-flex min-h-11 items-center px-1 text-chaux/85 underline-offset-4 hover:underline">
                {t('console.retour_medina')}
              </Link>
              <button type="button" onClick={deconnecter} className="px-1 text-chaux/85 underline-offset-4 hover:underline">
                {t('console.deconnexion')}
              </button>
            </div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-col">
          <header className="sticky top-0 z-20 bg-bois text-chaux md:hidden">
            <div className="flex items-center justify-between gap-2 px-3 pt-1">
              <Link to="/console" className="flex min-h-11 min-w-0 items-center">
                <Marque petite />
              </Link>
              <SelecteurLangue />
            </div>
            <Menu tableau={tableau.donnees} />
            <Frise motif="chevrons" />
          </header>
          <BandeauDemo />
          {!enLigne ? (
            <p role="status" className="bg-fes px-4 py-2 text-center text-sm text-chaux">
              {t('console.hors_ligne')}
            </p>
          ) : null}
          <main id="contenu-console" tabIndex={-1} className="mx-auto w-full max-w-5xl flex-1 px-4 pt-5 pb-10 outline-none md:px-8 md:pt-8">
            <Suspense fallback={<Chargement />}>
              <Routes>
                {PAGES_CONSOLE.map(({ chemin, composant: Page }) =>
                  chemin === '' ? (
                    <Route key="accueil" index element={<Page />} />
                  ) : (
                    <Route key={chemin} path={chemin} element={<Page />} />
                  ),
                )}
                <Route path="*" element={<Navigate to="/console" replace />} />
              </Routes>
            </Suspense>
          </main>
          <footer className="border-t border-bois/10 px-4 py-4 text-sm md:hidden">
            <p className="text-bois/75">
              <span className="font-medium text-bois">{nomAffiche}</span> · {t(`comptes.roles.${role}`)}
            </p>
            <div className="flex flex-wrap gap-x-4">
              <Link to="/" className="inline-flex min-h-11 items-center text-bois/80 underline underline-offset-4">
                {t('console.retour_medina')}
              </Link>
              <button type="button" onClick={deconnecter} className="text-bois/80 underline underline-offset-4">
                {t('console.deconnexion')}
              </button>
            </div>
          </footer>
        </div>
      </div>
    </ConsoleContext.Provider>
  )
}

/** Menu de la console, avec ce qui attend l'équipe en pastille. */
function Menu({ vertical = false, tableau }: { vertical?: boolean; tableau: TableauDeBord | undefined }) {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const actif = useRef<HTMLAnchorElement | null>(null)

  // Sur téléphone, l'onglet actif reste visible dans le menu défilant.
  useEffect(() => {
    if (!vertical) actif.current?.scrollIntoView?.({ block: 'nearest', inline: 'center' })
  }, [pathname, vertical])

  const entrees = PAGES_CONSOLE.filter((p) => p.menu)
  return (
    // relative : le texte « à traiter » réservé aux lecteurs d'écran (sr-only, en
    // position absolue) reste dans le menu défilant ; sinon un onglet hors de
    // l'écran (Pièces) élargissait toute la page sur téléphone.
    <nav
      aria-label={t('console.nav.titre')}
      className={vertical ? 'relative flex-1 overflow-y-auto px-3 py-4' : 'relative overflow-x-auto px-3 pt-1 pb-2 [scrollbar-width:none]'}
    >
      <ul className={vertical ? 'grid gap-1' : 'flex gap-2'}>
        {entrees.map((p) => {
          const vers = p.chemin ? `/console/${p.chemin}` : '/console'
          const n = tableau && p.menu?.compteur ? p.menu.compteur(tableau) : 0
          const estActif = p.chemin ? pathname === vers || pathname.startsWith(`${vers}/`) : pathname === '/console' || pathname === '/console/'
          return (
            <li key={vers} className={vertical ? '' : 'shrink-0'}>
              <NavLink
                to={vers}
                end={!p.chemin}
                ref={estActif ? actif : undefined}
                className={({ isActive }) =>
                  vertical
                    ? `flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm transition ${
                        isActive ? 'bg-safran font-semibold text-bois' : 'text-chaux/90 hover:bg-white/10'
                      }`
                    : `flex min-h-11 items-center gap-1.5 rounded-full px-3.5 text-sm whitespace-nowrap transition ${
                        isActive ? 'bg-safran font-semibold text-bois' : 'bg-white/10 text-chaux'
                      }`
                }
              >
                <span aria-hidden="true" className={vertical ? 'text-lg' : ''}>
                  {p.menu?.icone}
                </span>
                <span className={vertical ? 'flex-1' : ''}>{t(p.menu?.libelle ?? '')}</span>
                {n > 0 ? (
                  <>
                    <span
                      aria-hidden="true"
                      data-testid={`pastille-${p.chemin}`}
                      className="min-w-6 rounded-full bg-brique px-1.5 text-center text-xs leading-6 font-semibold text-chaux"
                    >
                      {n}
                    </span>
                    <span className="sr-only">{t('console.nav.a_traiter', { n })}</span>
                  </>
                ) : null}
              </NavLink>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
