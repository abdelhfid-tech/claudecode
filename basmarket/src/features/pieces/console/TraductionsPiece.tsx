import { useId, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useBackend } from '../../../data/backend'
import { direction, ressources } from '../../../i18n'
import { formaterDate, lettresEtChiffres } from '../../console/format'
import { LANGUES_TEXTE, type LangueTexte, type OrigineTexte, type PieceConsole, type TraductionConsole } from '../types'
import { ErreurChamp, ErreurPiece } from './commun'
import { CHAMP_INACTIF, useGeste } from './outils'
import { BORNES } from './saisie'

/**
 * Les traductions d'une pièce. Le vendeur valide ce qui est montré (R1) :
 * l'équipe saisit la traduction et coche « validée » quand l'atelier l'a
 * relue. Seule une traduction validée apparaît dans la vitrine ; sinon le
 * texte d'origine est montré avec la mention de sa langue.
 */
export function TraductionsPiece({ piece, onPiece, onRecharger }: {
  piece: PieceConsole
  onPiece: (p: PieceConsole) => void
  onRecharger: () => void
}) {
  const { t } = useTranslation()
  const idTitre = useId()
  const [edition, setEdition] = useState<LangueTexte | null>(null)
  const langues = LANGUES_TEXTE.filter((l) => l !== piece.langue_origine)

  return (
    <section aria-labelledby={idTitre} className="carte">
      <h2 id={idTitre} className="text-2xl">
        {t('pieces.console.traductions.titre')}
      </h2>
      <p className="mb-3 max-w-prose text-sm text-bois/75">{t('pieces.console.traductions.aide')}</p>
      <ul className="divide-y divide-bois/10" data-testid="traductions-piece">
        {langues.map((l) => {
          const tr = piece.traductions.find((x) => x.langue === l)
          return (
            <li key={l} className="py-3" data-testid={`traduction-${l}`}>
              {edition === l ? (
                <FormulaireTraduction
                  piece={piece}
                  langue={l}
                  traduction={tr}
                  onPiece={(p) => {
                    onPiece(p)
                    setEdition(null)
                  }}
                  onAnnuler={() => setEdition(null)}
                  onRecharger={onRecharger}
                />
              ) : (
                <LigneTraduction
                  piece={piece}
                  langue={l}
                  traduction={tr}
                  occupe={edition !== null}
                  onEditer={() => setEdition(l)}
                  onPiece={onPiece}
                  onRecharger={onRecharger}
                />
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function EtatTraduction({ traduction }: { traduction?: TraductionConsole }) {
  const { t } = useTranslation()
  if (!traduction) return <span className="etiquette bg-chaux-fonce text-bois/75">{t('pieces.console.traductions.absente')}</span>
  return traduction.validee ? (
    <span className="etiquette bg-zellige text-chaux" data-testid="traduction-validee">
      <span aria-hidden="true">✓</span>
      {t('pieces.console.traductions.validee')}
    </span>
  ) : (
    <span className="etiquette bg-safran/30 text-bois" data-testid="traduction-a-valider">
      <span aria-hidden="true">⏳</span>
      {t('pieces.console.traductions.a_valider')}
    </span>
  )
}

function LigneTraduction({ piece, langue, traduction: tr, occupe, onEditer, onPiece, onRecharger }: {
  piece: PieceConsole
  langue: LangueTexte
  traduction?: TraductionConsole
  occupe: boolean
  onEditer: () => void
  onPiece: (p: PieceConsole) => void
  onRecharger: () => void
}) {
  const { t, i18n } = useTranslation()
  const backend = useBackend()
  const [confirmer, setConfirmer] = useState(false)
  const supprimer = useGeste(() =>
    backend.rpc<PieceConsole>('console_supprimer_traduction', {
      p_piece_id: piece.id,
      p_langue: langue,
      p_modifiee_le: piece.modifie_le,
    }),
  )
  const nom = ressources[langue]._meta.nom
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-texte text-lg font-semibold">{nom}</h3>
        <EtatTraduction traduction={tr} />
      </div>
      {tr ? (
        <div className="mt-1">
          <p lang={langue} dir={direction(langue)} className="font-medium break-words">
            {tr.titre}
          </p>
          {tr.description ? (
            <p lang={langue} dir={direction(langue)} className="line-clamp-2 text-sm break-words text-bois/75">
              {tr.description}
            </p>
          ) : null}
          <p className="mt-1 text-xs text-bois/75">
            {t(`pieces.console.traductions.origines.${tr.origine}`)}
            {tr.validee && tr.validee_le
              ? ` · ${t('pieces.console.traductions.validee_le', { quand: formaterDate(tr.validee_le, i18n.language) })}`
              : ''}
          </p>
        </div>
      ) : null}
      {confirmer ? (
        <div className="mt-2 rounded-lg bg-brique/10 p-3">
          <p className="text-sm">{t('pieces.console.traductions.supprimer_confirmation', { langue: nom })}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              className="btn-danger min-h-11 px-3 py-1 text-sm"
              disabled={supprimer.enCours}
              onClick={async () => {
                const r = await supprimer.lancer()
                if (r) {
                  setConfirmer(false)
                  onPiece(r)
                }
              }}
            >
              {t('pieces.console.traductions.supprimer_confirmer')}
            </button>
            <button type="button" className="btn-secondaire min-h-11 px-3 py-1 text-sm" onClick={() => setConfirmer(false)}>
              {t('actions.annuler')}
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" className="btn-secondaire min-h-11 px-3 py-1 text-sm" disabled={occupe} onClick={onEditer}>
            {tr ? t('pieces.console.traductions.corriger', { langue: nom }) : t('pieces.console.traductions.ajouter', { langue: nom })}
          </button>
          {tr ? (
            <button
              type="button"
              className="min-h-11 px-2 text-sm text-brique underline underline-offset-4"
              disabled={occupe}
              onClick={() => setConfirmer(true)}
            >
              {t('pieces.console.traductions.supprimer', { langue: nom })}
            </button>
          ) : null}
        </div>
      )}
      <div className="mt-2">
        <ErreurPiece erreur={supprimer.erreur} onRecharger={onRecharger} />
      </div>
    </div>
  )
}

function FormulaireTraduction({ piece, langue, traduction: tr, onPiece, onAnnuler, onRecharger }: {
  piece: PieceConsole
  langue: LangueTexte
  traduction?: TraductionConsole
  onPiece: (p: PieceConsole) => void
  onAnnuler: () => void
  onRecharger: () => void
}) {
  const { t } = useTranslation()
  const backend = useBackend()
  const id = useId()
  const [titre, setTitre] = useState(tr?.titre ?? '')
  const [description, setDescription] = useState(tr?.description ?? '')
  const [origine, setOrigine] = useState<OrigineTexte>(tr?.origine ?? 'equipe')
  const [validee, setValidee] = useState(tr?.validee ?? false)
  const [tente, setTente] = useState(false)
  const propre = titre.trim().replace(/\s+/g, ' ')
  const titreInvalide = propre.length < BORNES.titre.min || propre.length > BORNES.titre.max || lettresEtChiffres(propre) < 3
  const nom = ressources[langue]._meta.nom
  const enregistrer = useGeste(() =>
    backend.rpc<PieceConsole>('console_enregistrer_traduction', {
      p_piece_id: piece.id,
      p_traduction: { langue, titre: propre, description, origine, validee },
      p_modifiee_le: piece.modifie_le,
    }),
  )

  async function envoyer(e: FormEvent) {
    e.preventDefault()
    setTente(true)
    if (titreInvalide) return
    const r = await enregistrer.lancer()
    if (r) onPiece(r)
  }

  return (
    <form onSubmit={envoyer} noValidate className="grid gap-3" aria-label={t('pieces.console.traductions.formulaire', { langue: nom })}>
      <h3 className="font-texte text-lg font-semibold">{nom}</h3>
      <div>
        <label htmlFor={`${id}-titre`} className="mb-1 block text-sm font-medium">
          {t('pieces.console.champs.titre')}
        </label>
        <input
          id={`${id}-titre`}
          className={`champ ${CHAMP_INACTIF}`}
          lang={langue}
          dir={direction(langue)}
          maxLength={BORNES.titre.max}
          autoComplete="off"
          value={titre}
          aria-invalid={tente && titreInvalide}
          aria-describedby={tente && titreInvalide ? `${id}-titre-erreur` : undefined}
          onChange={(e) => {
            enregistrer.effacerErreur()
            setTitre(e.target.value)
          }}
        />
        <ErreurChamp id={`${id}-titre-erreur`} code={tente && titreInvalide ? 'titre_piece_invalide' : undefined} />
      </div>
      <div>
        <label htmlFor={`${id}-description`} className="mb-1 block text-sm font-medium">
          {t('pieces.console.champs.description')}
        </label>
        <textarea
          id={`${id}-description`}
          className={`champ min-h-28 ${CHAMP_INACTIF}`}
          lang={langue}
          dir={direction(langue)}
          maxLength={BORNES.description}
          value={description}
          onChange={(e) => {
            enregistrer.effacerErreur()
            setDescription(e.target.value)
          }}
        />
      </div>
      <div>
        <label htmlFor={`${id}-origine`} className="mb-1 block text-sm font-medium">
          {t('pieces.console.traductions.qui')}
        </label>
        <select
          id={`${id}-origine`}
          className="champ"
          value={origine}
          onChange={(e) => setOrigine(e.target.value as OrigineTexte)}
        >
          {(['vendeur', 'equipe', 'ia'] as const).map((o) => (
            <option key={o} value={o}>
              {t(`pieces.console.traductions.origines.${o}`)}
            </option>
          ))}
        </select>
      </div>
      <label className="flex min-h-11 cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          className="mt-1 h-5 w-5 shrink-0 accent-zellige"
          checked={validee}
          onChange={(e) => setValidee(e.target.checked)}
        />
        <span>
          <span className="block font-medium">{t('pieces.console.traductions.valider')}</span>
          <span className="block text-sm text-bois/75">{t('pieces.console.traductions.valider_aide')}</span>
        </span>
      </label>
      <ErreurPiece erreur={enregistrer.erreur} onRecharger={onRecharger} />
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="btn-principal" disabled={enregistrer.enCours}>
          {t('actions.enregistrer')}
        </button>
        <button type="button" className="btn-secondaire" onClick={onAnnuler}>
          {t('actions.annuler')}
        </button>
      </div>
    </form>
  )
}
