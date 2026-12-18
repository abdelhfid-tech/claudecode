import { useId, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Chargement } from '../../../components/Chargement'
import { Erreur } from '../../../components/Erreur'
import { useBackend } from '../../../data/backend'
import { ErreurMetier } from '../../../data/types'
import { useRpc } from '../../../lib/useRpc'
import { BadgeStatut } from '../../comptes/BadgeStatut'
import { EnTetePage, Succes } from '../../console/commun'
import { formaterDate, lettresEtChiffres } from '../../console/format'
import { libelleCommander, nomPersonne } from '../libelles'
import type { Appellation, AtelierConsole, PresentationAtelier as Presentation } from '../types'
import { ErreurChamp, ErreurPiece } from './commun'
import { useGeste } from './outils'

const APPELLATIONS: Appellation[] = ['atelier', 'maalem', 'maalma', 'cooperative']

/** /console/pieces/ateliers/:id : le nom du maâlem (avec son accord) et le libellé « Commander à… ». */
export default function PresentationAtelier() {
  const { id = '' } = useParams()
  const { t } = useTranslation()
  const liste = useRpc<AtelierConsole[]>('console_ateliers_pieces', {}, { cache: false })
  const [version, setVersion] = useState(0)
  const retour = { vers: '/console/pieces/ateliers', texte: t('pieces.console.ateliers.titre') }
  if (!liste.donnees && liste.erreur) return <Erreur erreur={liste.erreur} onReessayer={() => void liste.recharger()} />
  if (!liste.donnees) return <Chargement />
  const a = liste.donnees.find((x) => x.id === id)
  if (!a) {
    return (
      <section>
        <EnTetePage retour={retour} titre={t('pieces.atelier.introuvable')} />
        <Erreur erreur={new ErreurMetier('vendeur_inconnu')} />
      </section>
    )
  }
  return (
    <Formulaire
      key={`${a.id}:${version}`}
      atelier={a}
      onRecharger={async () => {
        await liste.recharger()
        setVersion((v) => v + 1)
      }}
    />
  )
}

function Formulaire({ atelier: a, onRecharger }: { atelier: AtelierConsole; onRecharger: () => Promise<void> }) {
  const { t, i18n } = useTranslation()
  const backend = useBackend()
  const id = useId()
  const [presentation, setPresentation] = useState<Presentation | null>(a.presentation)
  const [nom, setNom] = useState(a.presentation?.nom_maalem ?? '')
  const [note, setNote] = useState(a.presentation?.accord_nom_note ?? '')
  const [appellation, setAppellation] = useState<Appellation>(a.presentation?.appellation ?? 'atelier')
  const [tente, setTente] = useState(false)
  const [enregistree, setEnregistree] = useState(false)
  const nomPropre = nom.trim().replace(/\s+/g, ' ')
  const avecNom = nomPropre !== ''
  const artisan = a.type === 'artisan'
  const erreurs: Record<string, string> = {}
  if (avecNom && (nomPropre.length < 2 || nomPropre.length > 60 || lettresEtChiffres(nomPropre) < 2)) erreurs.nom = 'nom_maalem_invalide'
  if (avecNom && lettresEtChiffres(note) < 5) erreurs.note = 'accord_nom_requis'
  if ((appellation === 'maalem' || appellation === 'maalma') && !avecNom) erreurs.appellation = 'appellation_invalide'
  const geste = useGeste(() =>
    backend.rpc<Presentation>('console_modifier_presentation', {
      p_vendeur_id: a.id,
      p_presentation: { nom_maalem: avecNom ? nomPropre : null, accord_nom_note: avecNom ? note.trim() : '', appellation },
      p_modifiee_le: presentation?.modifie_le ?? null,
    }),
  )
  const apercu = { type: a.type, appellation, nom_maalem: avecNom && !erreurs.nom ? nomPropre : null }
  const commander = libelleCommander(apercu, t)
  const personne = nomPersonne(apercu, t)

  async function envoyer(e: FormEvent) {
    e.preventDefault()
    setTente(true)
    setEnregistree(false)
    if (Object.keys(erreurs).length > 0) return
    const r = await geste.lancer()
    if (!r) return
    setPresentation(r)
    setNom(r.nom_maalem ?? '')
    setNote(r.accord_nom_note)
    setAppellation(r.appellation)
    setTente(false)
    setEnregistree(true)
  }

  const montre = (champ: string) => (tente ? erreurs[champ] : undefined)
  return (
    <section>
      <EnTetePage
        retour={{ vers: '/console/pieces/ateliers', texte: t('pieces.console.ateliers.titre') }}
        titre={<bdi>{a.nom_atelier}</bdi>}
        sousTitre={[t(`comptes.types.${a.type}.titre`), a.metier, a.souk].filter(Boolean).join(' · ')}
        action={<BadgeStatut statut={a.statut} />}
      />
      <div className="mb-4 flex flex-wrap gap-2">
        <Link to={`/console/pieces?atelier=${a.id}`} className="btn-secondaire">
          {t('pieces.console.ateliers.ses_pieces')}
        </Link>
        <Link to={`/console/pieces/nouvelle?atelier=${a.id}`} className="btn-secondaire">
          {t('pieces.console.ateliers.nouvelle_piece')}
        </Link>
        <Link to={`/console/vendeurs/${a.id}`} className="btn-secondaire">
          {t('pieces.console.ateliers.fiche_vendeur')}
        </Link>
        {a.statut === 'verifie' ? (
          <Link to={`/atelier/${a.id}`} target="_blank" rel="noopener" className="btn-secondaire">
            {t('pieces.console.ateliers.voir_vitrine')}
            <span aria-hidden="true">↗</span>
          </Link>
        ) : null}
      </div>

      <form onSubmit={envoyer} noValidate className="grid gap-4 md:grid-cols-2">
        <fieldset className="carte grid content-start gap-4">
          <legend className="float-start mb-1 w-full font-titre text-2xl font-semibold">{t('pieces.console.ateliers.personne')}</legend>
          <p className="text-sm text-bois/75">{t('pieces.console.ateliers.personne_aide')}</p>
          <div>
            <label htmlFor={`${id}-nom`} className="mb-1 block font-medium">
              {t('pieces.console.ateliers.nom')}
            </label>
            <input
              id={`${id}-nom`}
              className="champ"
              dir="auto"
              maxLength={60}
              autoComplete="off"
              value={nom}
              aria-invalid={Boolean(montre('nom'))}
              aria-describedby={montre('nom') ? `${id}-nom-erreur` : undefined}
              onChange={(e) => {
                geste.effacerErreur()
                setEnregistree(false)
                setNom(e.target.value)
              }}
            />
            <ErreurChamp id={`${id}-nom-erreur`} code={montre('nom')} />
          </div>
          <div>
            <label htmlFor={`${id}-note`} className="mb-1 block font-medium">
              {t('pieces.console.ateliers.accord')}
            </label>
            <textarea
              id={`${id}-note`}
              className="champ min-h-24 disabled:cursor-not-allowed disabled:bg-chaux-fonce"
              dir="auto"
              maxLength={300}
              value={avecNom ? note : ''}
              disabled={!avecNom}
              placeholder={t('pieces.console.ateliers.accord_exemple')}
              aria-invalid={Boolean(montre('note'))}
              aria-describedby={`${id}-note-aide${montre('note') ? ` ${id}-note-erreur` : ''}`}
              onChange={(e) => {
                geste.effacerErreur()
                setEnregistree(false)
                setNote(e.target.value)
              }}
            />
            <p id={`${id}-note-aide`} className="mt-1 text-sm text-bois/75">
              {avecNom ? t('pieces.console.ateliers.accord_aide') : t('pieces.console.ateliers.accord_sans_nom')}
            </p>
            <ErreurChamp id={`${id}-note-erreur`} code={montre('note')} />
            {presentation?.accord_nom_le ? (
              <p className="mt-1 text-sm text-bois/75" data-testid="accord-le">
                {t('pieces.console.ateliers.accord_le', { quand: formaterDate(presentation.accord_nom_le, i18n.language) })}
              </p>
            ) : null}
          </div>
        </fieldset>

        <fieldset className="carte grid content-start gap-3" aria-describedby={montre('appellation') ? `${id}-app-erreur` : undefined}>
          <legend className="float-start mb-1 w-full font-titre text-2xl font-semibold">{t('pieces.console.ateliers.appellation')}</legend>
          <p className="text-sm text-bois/75">
            {artisan ? t('pieces.console.ateliers.appellation_aide') : t('pieces.console.ateliers.appellation_non_artisan')}
          </p>
          {APPELLATIONS.map((x) => {
            const permise = x === 'atelier' || artisan
            return (
              <label key={x} className={`flex min-h-11 items-center gap-3 ${permise ? 'cursor-pointer' : 'text-bois/75'}`}>
                <input
                  type="radio"
                  className="h-5 w-5 accent-zellige"
                  name={`${id}-appellation`}
                  checked={appellation === x}
                  disabled={!permise}
                  onChange={() => {
                    geste.effacerErreur()
                    setEnregistree(false)
                    setAppellation(x)
                  }}
                />
                {t(`pieces.console.ateliers.appellations.${x}`)}
              </label>
            )
          })}
          <ErreurChamp id={`${id}-app-erreur`} code={montre('appellation')} />
          <div className="mt-2 rounded-xl bg-chaux p-3 ring-1 ring-bois/10" data-testid="apercu-presentation">
            <p className="mb-1 text-xs font-semibold tracking-wide text-bois/75 uppercase">{t('pieces.console.ateliers.apercu')}</p>
            {personne ? <p className="font-medium"><bdi>{personne}</bdi></p> : null}
            <p className="text-sm">{commander ?? t('pieces.atelier.ses_pieces')}</p>
          </div>
        </fieldset>

        <div className="grid gap-3 md:col-span-2">
          <ErreurPiece erreur={geste.erreur} onRecharger={() => void onRecharger()} />
          {enregistree ? <Succes>{t('pieces.console.ateliers.enregistree')}</Succes> : null}
          <button type="submit" className="btn-principal md:justify-self-end" disabled={geste.enCours}>
            {t('actions.enregistrer')}
          </button>
        </div>
      </form>
    </section>
  )
}
