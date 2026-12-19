import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Chargement } from '../../components/Chargement'
import { Erreur } from '../../components/Erreur'
import { EnTetePage, LigneJournalVue } from './commun'
import { useConsole } from './contexte'
import { depuis, formaterNombre } from './format'

/** Ce qui attend l'équipe : un grand chiffre, une phrase, un lien vers la file. */
function ATraiter({ vers, n, titre, detail, icone, idTest }: {
  vers: string
  n: number
  titre: string
  detail: string
  icone: string
  idTest: string
}) {
  const { i18n } = useTranslation()
  const calme = n === 0
  return (
    <Link
      to={vers}
      data-testid={idTest}
      className={`group flex items-center gap-4 rounded-2xl p-4 ring-1 transition hover:shadow-md md:p-5 ${
        calme ? 'bg-white/70 ring-bois/10' : 'bg-safran/20 ring-safran/50'
      }`}
    >
      <span aria-hidden="true" className="arche flex h-16 w-12 shrink-0 items-center justify-center bg-chaux text-2xl">
        {calme ? '✓' : icone}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{titre}</span>
        <span className="block font-titre text-4xl leading-tight font-semibold">{formaterNombre(n, i18n.language)}</span>
        <span className="block text-sm text-bois/75">{detail}</span>
      </span>
      <span aria-hidden="true" className="text-xl text-bois/50 transition group-hover:translate-x-0.5 rtl:rotate-180">
        →
      </span>
    </Link>
  )
}

function Chiffre({ vers, n, libelle }: { vers: string; n: ReactNode; libelle: string }) {
  return (
    <Link to={vers} className="carte flex flex-col gap-1 transition hover:shadow-md">
      <span className="font-titre text-3xl leading-none font-semibold">{n}</span>
      <span className="text-sm text-bois/75">{libelle}</span>
    </Link>
  )
}

/** Accueil de la console : ce qui attend l'équipe, l'état de la place, les dernières actions. */
export default function TableauDeBord() {
  const { t, i18n } = useTranslation()
  const { compte, tableau: d, erreurTableau, rafraichirTableau } = useConsole()
  const L = i18n.language
  if (!d && erreurTableau) return <Erreur erreur={erreurTableau} onReessayer={rafraichirTableau} />
  if (!d) return <Chargement />
  const prenom = (compte?.profil.nom_affiche ?? '').trim().split(/\s+/)[0]

  return (
    <section>
      <EnTetePage
        titre={prenom ? t('console.tableau.titre', { prenom }) : t('console.tableau.titre_sans_nom')}
        sousTitre={t('console.tableau.sous_titre')}
      />

      <h2 className="sr-only">{t('console.tableau.a_traiter')}</h2>
      <div className="grid gap-3 md:grid-cols-2">
        <ATraiter
          idTest="a-traiter-vendeurs"
          vers="/console/vendeurs?statut=en_attente"
          n={d.vendeurs.en_attente}
          icone="⏳"
          titre={t('console.tableau.vendeurs_a_verifier')}
          detail={
            d.vendeurs.attente_depuis
              ? t('console.tableau.plus_ancienne_demande', { quand: depuis(d.vendeurs.attente_depuis, L) })
              : t('console.tableau.aucune_demande')
          }
        />
        <ATraiter
          idTest="a-traiter-signalements"
          vers="/console/signalements"
          n={d.signalements.ouverts}
          icone="🚩"
          titre={t('console.tableau.signalements_ouverts')}
          detail={
            d.signalements.ouvert_depuis
              ? t('console.tableau.plus_ancien_signalement', { quand: depuis(d.signalements.ouvert_depuis, L) })
              : t('console.tableau.aucun_signalement')
          }
        />
        {d.pieces ? (
          <ATraiter
            idTest="a-traiter-pieces"
            vers="/console/pieces?statut=a_relire"
            n={d.pieces.a_relire}
            icone="🏺"
            titre={t('pieces.console.tableau.a_relire')}
            detail={
              d.pieces.a_relire_depuis
                ? t('pieces.console.tableau.plus_ancienne', { quand: depuis(d.pieces.a_relire_depuis, L) })
                : t('pieces.console.tableau.aucune')
            }
          />
        ) : null}
      </div>

      <h2 className="mt-8 mb-3 text-2xl">{t('console.tableau.la_place')}</h2>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Chiffre vers="/console/vendeurs?statut=verifie" n={formaterNombre(d.vendeurs.verifie, L)} libelle={t('console.tableau.ateliers_verifies')} />
        <Chiffre vers="/console/vendeurs?statut=suspendu" n={formaterNombre(d.vendeurs.suspendu, L)} libelle={t('console.tableau.ateliers_suspendus')} />
        <Chiffre
          vers="/console/categories"
          n={formaterNombre(d.categories.ouvertes, L)}
          libelle={t('console.tableau.categories_ouvertes', { interdites: d.categories.interdites })}
        />
        <Chiffre
          vers="/console/interrupteurs"
          n={`${formaterNombre(d.interrupteurs.allumes, L)}/${formaterNombre(d.interrupteurs.total, L)}`}
          libelle={t('console.tableau.interrupteurs_allumes')}
        />
      </div>

      <div className="carte mt-8">
        <div className="flex flex-wrap items-center justify-between gap-x-3">
          <h2 className="text-2xl">{t('console.tableau.dernieres_actions')}</h2>
          <Link to="/console/journal" className="inline-flex min-h-11 items-center text-sm font-medium text-zellige-fonce underline-offset-4 hover:underline">
            {t('console.tableau.tout_le_journal')}
          </Link>
        </div>
        {d.journal.length === 0 ? (
          <p className="py-3 text-bois/75">{t('console.tableau.journal_vide')}</p>
        ) : (
          <ul className="divide-y divide-bois/10">
            {d.journal.map((l) => (
              <LigneJournalVue key={l.id} ligne={l} compacte />
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
