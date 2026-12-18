import { useEffect, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useBackend } from '../../data/backend'
import { Chargement } from '../../components/Chargement'
import { Erreur } from '../../components/Erreur'
import { useAction, useRpc } from '../../lib/useRpc'
import { useInterrupteurs } from '../interrupteurs/Interrupteurs'
import { Bascule, EnTetePage, Succes } from './commun'
import { useConsole } from './contexte'
import { depuis, formaterDate } from './format'
import type { InterrupteurConsole, ProfilCourt } from './types'
import { useValeurDifferee } from './useValeurDifferee'

/** Allumer, éteindre une fonction (R10), ou l'allumer pour quelques personnes d'abord. Tout est journalisé. */
export default function InterrupteursConsole() {
  const { t } = useTranslation()
  const { rafraichir } = useInterrupteurs()
  const { rafraichirTableau } = useConsole()
  const { donnees, erreur, recharger } = useRpc<InterrupteurConsole[]>('console_lister_interrupteurs', {}, { cache: false })

  if (!donnees && erreur) return <Erreur erreur={erreur} onReessayer={() => void recharger()} />
  if (!donnees) return <Chargement />
  return (
    <section>
      <EnTetePage titre={t('console.interrupteurs.titre')} sousTitre={t('console.interrupteurs.sous_titre')} />
      <ul className="grid gap-4 lg:grid-cols-2">
        {donnees.map((i) => (
          <CarteInterrupteur
            key={i.nom}
            interrupteur={i}
            onChange={() => {
              void recharger()
              void rafraichir()
              rafraichirTableau()
            }}
          />
        ))}
      </ul>
    </section>
  )
}

function CarteInterrupteur({ interrupteur: i, onChange }: { interrupteur: InterrupteurConsole; onChange: () => void }) {
  const { t, i18n } = useTranslation()
  const backend = useBackend()
  const [demande, setDemande] = useState<boolean | null>(null)
  const [fait, setFait] = useState<string | null>(null)
  const confirmer = useRef<HTMLButtonElement>(null)
  const basculer = useAction((allume: boolean) => backend.rpc('basculer_interrupteur', { p_nom: i.nom, p_allume: allume }))
  const nom = t(`console.interrupteurs.noms.${i.nom}`, { defaultValue: i.nom })
  const essai = i.pour_profils.length
  const etat = i.allume ? 'allume' : essai > 0 ? 'essai' : 'eteint'

  useEffect(() => {
    if (demande !== null) confirmer.current?.focus()
  }, [demande])

  async function valider() {
    if (demande === null) return
    const r = await basculer.lancer(demande)
    if (r === undefined) return
    setFait(demande ? t('console.interrupteurs.allume_pour_tous', { nom }) : t('console.interrupteurs.eteint_pour_tous', { nom }))
    setDemande(null)
    onChange()
  }

  const bordure = { allume: 'border-zellige', essai: 'border-safran', eteint: 'border-bois/20' }[etat]

  return (
    <li data-testid={`interrupteur-${i.nom}`} data-allume={i.allume} className={`carte grid content-start gap-3 border-s-4 ${bordure}`}>
      <div>
        <h2 className="text-2xl break-words">{nom}</h2>
        <p className="text-sm text-bois/75">
          <code dir="ltr" className="rounded bg-bois/5 px-1">
            {i.nom}
          </code>
        </p>
        {/* La description, écrite par l'équipe (souvent en français), a sa propre ligne et est
            isolée (<bdi>) : en arabe, elle ne se mélange plus au nom de code (relecture). */}
        {i.commentaire ? (
          <p data-testid="interrupteur-description" className="text-sm text-bois/75">
            <bdi dir="auto">{i.commentaire}</bdi>
          </p>
        ) : null}
      </div>
      <p className="text-sm">
        <span
          className={`etiquette me-2 ${
            etat === 'allume' ? 'bg-zellige text-chaux' : etat === 'essai' ? 'bg-safran/30 text-bois' : 'bg-bois/10 text-bois'
          }`}
        >
          {t(`console.interrupteurs.etats.${etat}`, { n: essai })}
        </span>
        <span className="text-bois/75">
          <time dateTime={i.modifie_le} title={formaterDate(i.modifie_le, i18n.language)}>
            {t('console.interrupteurs.modifie', { quand: depuis(i.modifie_le, i18n.language) })}
          </time>
        </span>
      </p>

      <Bascule
        id={`interrupteur-${i.nom}-bascule`}
        libelle={t('console.interrupteurs.pour_tous')}
        valeur={i.allume}
        disabled={basculer.enCours}
        onChange={(v) => {
          setFait(null)
          basculer.effacerErreur()
          setDemande(v)
        }}
      />

      {demande !== null ? (
        <div role="group" aria-label={t('console.interrupteurs.confirmation')} className="grid gap-2 rounded-xl bg-chaux/70 p-3 ring-1 ring-bois/10">
          <p className="font-medium">
            {demande ? t('console.interrupteurs.confirmer_allumer', { nom }) : t('console.interrupteurs.confirmer_eteindre', { nom })}
          </p>
          <p className={`text-sm ${!demande && i.nom === 'connexion' ? 'font-medium text-brique' : 'text-bois/75'}`}>
            {!demande && i.nom === 'connexion'
              ? t('console.interrupteurs.attention_connexion')
              : demande
                ? t('console.interrupteurs.effet_allumer')
                : t('console.interrupteurs.effet_eteindre')}
          </p>
          <Erreur erreur={basculer.erreur} />
          <div className="flex flex-wrap gap-2">
            <button
              ref={confirmer}
              type="button"
              className={demande ? 'btn-principal' : 'btn-danger'}
              disabled={basculer.enCours}
              onClick={() => void valider()}
            >
              {demande ? t('console.interrupteurs.allumer') : t('console.interrupteurs.eteindre')}
            </button>
            <button type="button" className="btn-secondaire" onClick={() => setDemande(null)}>
              {t('actions.annuler')}
            </button>
          </div>
        </div>
      ) : null}
      {fait ? <Succes>{fait}</Succes> : null}

      <Essai interrupteur={i} nom={nom} onChange={onChange} />
    </li>
  )
}

/** Allumage progressif : la fonction est allumée pour ces personnes même quand elle est éteinte pour tous. */
function Essai({ interrupteur: i, nom, onChange }: { interrupteur: InterrupteurConsole; nom: string; onChange: () => void }) {
  const { t } = useTranslation()
  const backend = useBackend()
  const idRecherche = useId()
  const [ouvert, setOuvert] = useState(false)
  const [recherche, setRecherche] = useState('')
  const q = useValeurDifferee(recherche.trim(), 250)
  const champ = useRef<HTMLInputElement>(null)
  const resultats = useRpc<ProfilCourt[]>(ouvert && q.length >= 2 ? 'console_chercher_profils' : null, { p_recherche: q }, { cache: false })
  const ajouter = useAction((profil: string) => backend.rpc('ajouter_profil_interrupteur', { p_nom: i.nom, p_profil_id: profil }))
  const retirer = useAction((profil: string) => backend.rpc('retirer_profil_interrupteur', { p_nom: i.nom, p_profil_id: profil }))
  const dejaLa = new Set(i.pour_profils.map((p) => p.id))

  useEffect(() => {
    if (ouvert) champ.current?.focus()
  }, [ouvert])

  const nomDe = (p: ProfilCourt) => p.nom_affiche || t('console.sans_nom')

  return (
    <div className="grid gap-2 border-t border-bois/10 pt-3">
      <h3 className="font-texte text-base font-semibold">{t('console.interrupteurs.essai_titre')}</h3>
      {i.pour_profils.length === 0 ? (
        <p className="text-sm text-bois/75">{t('console.interrupteurs.essai_vide')}</p>
      ) : (
        <ul className="flex flex-wrap gap-2" aria-label={t('console.interrupteurs.essai_liste', { nom })}>
          {i.pour_profils.map((p) => (
            <li key={p.id} className="flex items-center gap-1 rounded-full bg-safran/20 ps-3 text-sm ring-1 ring-safran/40">
              <span>
                {nomDe(p)}
                {p.nom_atelier ? <span className="text-bois/75"> · {p.nom_atelier}</span> : null}
              </span>
              <button
                type="button"
                className="flex w-11 items-center justify-center rounded-full text-lg text-bois/75 hover:bg-bois/10"
                aria-label={t('console.interrupteurs.retirer_essai', { nom: nomDe(p) })}
                disabled={retirer.enCours}
                onClick={() => void retirer.lancer(p.id).then((r) => r !== undefined && onChange())}
              >
                <span aria-hidden="true">×</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {i.allume && i.pour_profils.length > 0 ? <p className="text-sm text-bois/75">{t('console.interrupteurs.essai_inutile')}</p> : null}
      <Erreur erreur={retirer.erreur ?? ajouter.erreur} />
      {!ouvert ? (
        <button type="button" className="btn-secondaire justify-self-start px-4 py-2 text-sm" onClick={() => setOuvert(true)}>
          <span aria-hidden="true">+</span>
          {t('console.interrupteurs.ajouter_personne')}
        </button>
      ) : (
        <div className="grid gap-2">
          <label htmlFor={idRecherche} className="text-sm font-medium">
            {t('console.interrupteurs.chercher')}
          </label>
          <div className="flex gap-2">
            <input
              ref={champ}
              id={idRecherche}
              type="search"
              autoComplete="off"
              maxLength={60}
              className="champ"
              value={recherche}
              placeholder={t('console.interrupteurs.chercher_exemple')}
              onChange={(e) => setRecherche(e.target.value)}
            />
            <button
              type="button"
              className="btn-secondaire shrink-0 px-4"
              onClick={() => {
                setOuvert(false)
                setRecherche('')
              }}
            >
              {t('actions.fermer')}
            </button>
          </div>
          {q.length >= 2 && resultats.donnees ? (
            resultats.donnees.length === 0 ? (
              <p className="text-sm text-bois/75">{t('console.interrupteurs.personne_introuvable')}</p>
            ) : (
              <ul className="grid gap-1" aria-live="polite">
                {resultats.donnees.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-2 rounded-xl bg-white/70 ps-3 ring-1 ring-bois/10">
                    <span className="min-w-0 py-1 text-sm">
                      <span className="block font-medium break-words">{nomDe(p)}</span>
                      <span className="block text-bois/75">
                        {[p.nom_atelier, p.roles.map((r) => t(`comptes.roles.${r}`)).join(t('console.separateur_liste'))].filter(Boolean).join(' · ')}
                        {p.telephone_fin ? (
                          <>
                            {' · '}
                            <span className="whitespace-nowrap">
                              {t('console.interrupteurs.telephone_fin', { fin: p.telephone_fin })}
                            </span>
                          </>
                        ) : null}
                      </span>
                    </span>
                    {dejaLa.has(p.id) ? (
                      <span className="shrink-0 px-3 text-sm text-zellige-fonce">{t('console.interrupteurs.deja_en_essai')}</span>
                    ) : (
                      <button
                        type="button"
                        className="btn-principal shrink-0 px-4 py-2 text-sm"
                        disabled={ajouter.enCours}
                        aria-label={t('console.interrupteurs.ajouter_a_essai', { nom: nomDe(p) })}
                        onClick={() => void ajouter.lancer(p.id).then((r) => r !== undefined && onChange())}
                      >
                        {t('console.interrupteurs.ajouter')}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )
          ) : null}
          <Erreur erreur={resultats.erreur} />
        </div>
      )}
    </div>
  )
}
