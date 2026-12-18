import { useId, useState, type FormEvent } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useBackend } from '../../data/backend'
import { Chargement } from '../../components/Chargement'
import { Erreur } from '../../components/Erreur'
import { ErreurMetier } from '../../data/types'
import { LANGUES, direction, ressources } from '../../i18n'
import { formaterDh } from '../../lib/argent'
import { useAction, useRpc } from '../../lib/useRpc'
import { Bascule, EnTetePage, LectureSeule, LigneJournalVue, Succes } from './commun'
import { useConsole } from './contexte'
import { formaterTaux, nomCategorie, pointsBaseEnSaisie, tauxEnPointsBase } from './format'
import type { Categorie, LangueNom, PageJournal } from './types'

/** Prix d'exemple pour montrer ce que la commission représente : 1 000 DH. */
const PRIX_EXEMPLE = 100_000

/**
 * Champ désactivé (modérateur, lecture seule) : il doit se voir inactif, pas
 * seulement l'être. La classe « champ » (BM-01) n'a pas d'état désactivé.
 */
const CHAMP_INACTIF = 'disabled:cursor-not-allowed disabled:bg-chaux-fonce disabled:text-bois/75 disabled:shadow-none'

/** Créer (/console/categories/nouvelle) ou modifier une catégorie. */
export default function FicheCategorie() {
  const { id = '' } = useParams()
  const { t } = useTranslation()
  const { state } = useLocation()
  const nouvelle = id === 'nouvelle'
  const liste = useRpc<Categorie[]>(nouvelle ? null : 'console_lister_categories', {}, { cache: false })
  const defaut = useRpc<number>(nouvelle ? 'lire_reglage' : null, { p_cle: 'commission_par_defaut_pb' }, { cache: false })
  const retour = { vers: '/console/categories', texte: t('console.categories.titre') }

  if (nouvelle) {
    if (defaut.donnees === undefined && !defaut.erreur) return <Chargement />
    return <Formulaire key="nouvelle" tauxDefaut={typeof defaut.donnees === 'number' ? defaut.donnees : 1000} />
  }
  if (!liste.donnees && liste.erreur) return <Erreur erreur={liste.erreur} onReessayer={() => void liste.recharger()} />
  if (!liste.donnees) return <Chargement />
  const c = liste.donnees.find((x) => x.id === id)
  if (!c) {
    return (
      <section>
        <EnTetePage retour={retour} titre={t('console.categories.introuvable')} />
        <Erreur erreur={new ErreurMetier('categorie_inconnue')} />
      </section>
    )
  }
  return (
    <Formulaire
      key={c.id}
      categorie={c}
      creee={(state as { creee?: boolean } | null)?.creee === true}
      onEnregistre={() => void liste.recharger()}
    />
  )
}

type Noms = Record<LangueNom, string>

function nomsDe(c?: Categorie): Noms {
  return Object.fromEntries(LANGUES.map((l) => [l, c?.noms[l] ?? ''])) as Noms
}

function Formulaire({ categorie, tauxDefaut = 1000, creee = false, onEnregistre }: {
  categorie?: Categorie
  tauxDefaut?: number
  creee?: boolean
  onEnregistre?: () => void
}) {
  const { t, i18n } = useTranslation()
  const L = i18n.language
  const backend = useBackend()
  const navigate = useNavigate()
  const { administrateur } = useConsole()
  const idTaux = useId()
  const idAideTaux = useId()
  const [noms, setNoms] = useState<Noms>(() => nomsDe(categorie))
  const [taux, setTaux] = useState(() => pointsBaseEnSaisie(categorie?.taux_commission_pb ?? tauxDefaut, L))
  const [particuliers, setParticuliers] = useState(categorie?.ouverte_particuliers ?? false)
  const [interdite, setInterdite] = useState(categorie?.interdite ?? false)
  const [message, setMessage] = useState<'creee' | 'enregistree' | null>(creee ? 'creee' : null)
  const pb = tauxEnPointsBase(taux)
  const nomFr = noms.fr.trim()
  const nomFrValide = nomFr.length >= 2 && nomFr.length <= 60
  const verrouR6 = categorie?.interdite_r6 === true
  // R6 : les noms existants d'une catégorie interdite ne changent pas (sinon le
  // nom se libère et une catégorie ouverte le reprend) ; une langue qui manque s'ajoute.
  const nomFige = (l: LangueNom) => verrouR6 && Boolean(categorie?.noms[l])
  const idAideNoms = useId()
  const lecture = !administrateur
  const historique = useRpc<PageJournal>(
    categorie ? 'console_lister_journal' : null,
    { p_filtre: { cible_type: 'categorie', cible_id: categorie?.id ?? '' }, p_limite: 20 },
    { cache: false },
  )

  const action = useAction(async () => {
    const champs = {
      // Toutes les langues : une langue vidée est retirée par le serveur.
      noms: Object.fromEntries(LANGUES.map((l) => [l, noms[l].trim()])),
      taux_commission_pb: pb,
      ouverte_particuliers: interdite ? false : particuliers,
      interdite,
    }
    if (categorie) return backend.rpc<Categorie>('modifier_categorie', { p_categorie_id: categorie.id, p_modifs: champs })
    return backend.rpc<Categorie>('creer_categorie', { p_categorie: champs })
  })

  async function envoyer(e: FormEvent) {
    e.preventDefault()
    setMessage(null)
    if (pb === null || !nomFrValide) return
    const r = await action.lancer()
    if (!r) return
    if (!categorie) {
      navigate(`/console/categories/${r.id}`, { replace: true, state: { creee: true } })
      return
    }
    // L'écran reprend ce que le serveur a enregistré (noms nettoyés, particuliers fermés si interdite).
    setNoms(nomsDe(r))
    setTaux(pointsBaseEnSaisie(r.taux_commission_pb, L))
    setParticuliers(r.ouverte_particuliers)
    setInterdite(r.interdite)
    setMessage('enregistree')
    onEnregistre?.()
    void historique.recharger()
  }

  const titre = categorie ? nomCategorie(categorie, L) : t('console.categories.nouvelle')
  const commission = pb === null ? null : Math.round((PRIX_EXEMPLE * pb) / 10000)

  return (
    <section>
      <EnTetePage
        retour={{ vers: '/console/categories', texte: t('console.categories.titre') }}
        titre={titre}
        sousTitre={categorie ? t('console.categories.code', { code: categorie.code }) : t('console.categories.nouvelle_aide')}
      />
      {lecture ? <LectureSeule>{t('console.categories.lecture_seule')}</LectureSeule> : null}
      <form onSubmit={envoyer} className="grid gap-4 md:grid-cols-2" noValidate>
        <fieldset disabled={lecture} className="carte grid content-start gap-3">
          <legend className="float-start mb-1 w-full font-titre text-2xl font-semibold">{t('console.categories.noms')}</legend>
          {LANGUES.map((l) => (
            <div key={l}>
              <label htmlFor={`nom-${l}`} className="mb-1 block text-sm font-medium">
                {ressources[l]._meta.nom}
                {l === 'fr' ? ` · ${t('console.categories.obligatoire')}` : ''}
              </label>
              <input
                id={`nom-${l}`}
                dir={direction(l)}
                lang={l}
                className={`champ ${CHAMP_INACTIF}`}
                maxLength={60}
                disabled={nomFige(l)}
                aria-describedby={idAideNoms}
                aria-required={l === 'fr'}
                aria-invalid={l === 'fr' && noms.fr !== '' && !nomFrValide}
                placeholder={l === 'fr' ? '' : t('console.categories.a_traduire')}
                value={noms[l]}
                onChange={(e) => {
                  action.effacerErreur()
                  setNoms({ ...noms, [l]: e.target.value })
                }}
              />
            </div>
          ))}
          <p id={idAideNoms} className="text-sm text-bois/75">
            {verrouR6 ? (
              <span data-testid="noms-r6" className="mb-1 block font-medium text-bois">
                {t('console.categories.noms_r6_aide')}
              </span>
            ) : null}
            {t('console.categories.noms_aide')}
          </p>
        </fieldset>

        <fieldset disabled={lecture} className="carte grid content-start gap-5">
          <legend className="float-start mb-1 w-full font-titre text-2xl font-semibold">{t('console.categories.regles')}</legend>
          <div>
            <label htmlFor={idTaux} className="mb-1 block font-medium">
              {t('console.categories.taux')}
            </label>
            <div className="flex items-center gap-2">
              <input
                id={idTaux}
                inputMode="decimal"
                autoComplete="off"
                className={`champ max-w-[8rem] text-end font-titre text-2xl ${CHAMP_INACTIF}`}
                value={taux}
                aria-invalid={pb === null}
                aria-describedby={idAideTaux}
                onChange={(e) => {
                  action.effacerErreur()
                  setTaux(e.target.value)
                }}
              />
              <span aria-hidden="true" className="font-titre text-2xl">
                %
              </span>
            </div>
            <p id={idAideTaux} className={`mt-1 text-sm ${pb === null ? 'font-medium text-brique' : 'text-bois/75'}`}>
              {pb === null || commission === null
                ? t('erreurs.taux_commission_invalide')
                : t('console.categories.taux_exemple', {
                    prix: formaterDh(PRIX_EXEMPLE, L),
                    commission: formaterDh(commission, L),
                    artisan: formaterDh(PRIX_EXEMPLE - commission, L),
                    taux: formaterTaux(pb, L),
                  })}
            </p>
          </div>
          <Bascule
            id="categorie-particuliers"
            libelle={t('console.categories.ouverte_particuliers')}
            aide={interdite ? t('console.categories.particuliers_interdite') : t('console.categories.particuliers_aide')}
            valeur={!interdite && particuliers}
            disabled={lecture || interdite}
            onChange={(v) => {
              action.effacerErreur()
              setParticuliers(v)
            }}
          />
          <Bascule
            id="categorie-interdite"
            libelle={t('console.categories.interdire')}
            aide={verrouR6 ? t('console.categories.interdite_r6_aide') : t('console.categories.interdire_aide')}
            valeur={interdite}
            disabled={lecture || verrouR6}
            danger
            onChange={(v) => {
              action.effacerErreur()
              setInterdite(v)
              if (v) setParticuliers(false)
            }}
          />
        </fieldset>

        {!lecture ? (
          <div className="grid gap-3 md:col-span-2">
            <Erreur erreur={action.erreur} />
            {!nomFrValide && noms.fr !== '' ? (
              <p className="text-sm font-medium text-brique">{t('erreurs.nom_categorie_invalide')}</p>
            ) : null}
            {message ? (
              <Succes>{message === 'creee' ? t('console.categories.creee') : t('console.categories.enregistree')}</Succes>
            ) : null}
            <button
              type="submit"
              className="btn-principal md:justify-self-end"
              disabled={action.enCours || pb === null || !nomFrValide}
            >
              {categorie ? t('actions.enregistrer') : t('console.categories.creer')}
            </button>
          </div>
        ) : null}
      </form>

      {categorie ? (
        <div className="carte mt-8">
          <h2 className="text-2xl">{t('console.categories.historique')}</h2>
          {historique.donnees && historique.donnees.lignes.length > 0 ? (
            <ul className="divide-y divide-bois/10" data-testid="historique-categorie">
              {historique.donnees.lignes.map((l) => (
                <LigneJournalVue key={l.id} ligne={l} />
              ))}
            </ul>
          ) : historique.donnees ? (
            <p className="py-3 text-bois/75">{t('console.categories.historique_vide')}</p>
          ) : historique.erreur ? (
            <Erreur erreur={historique.erreur} onReessayer={() => void historique.recharger()} />
          ) : (
            <Chargement />
          )}
        </div>
      ) : null}
    </section>
  )
}
