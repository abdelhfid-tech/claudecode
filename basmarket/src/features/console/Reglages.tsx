import { useId, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useBackend } from '../../data/backend'
import { Chargement } from '../../components/Chargement'
import { Erreur } from '../../components/Erreur'
import { dhEnCentimes } from '../../lib/argent'
import { useAction, useRpc } from '../../lib/useRpc'
import { Bascule, EnTetePage, LectureSeule, Succes } from './commun'
import { useConsole } from './contexte'
import { centimesEnSaisie, chiffresLatins, depuis, formaterDate, pointsBaseEnSaisie, tauxEnPointsBase } from './format'
import type { Reglage } from './types'
import { useValeurLisible } from './valeurs'

/** Paramètres métier réglables (administrateur). Chaque modification est journalisée. */
export default function Reglages() {
  const { t } = useTranslation()
  const { administrateur } = useConsole()
  const { donnees, erreur, recharger } = useRpc<Reglage[]>('console_lister_reglages', {}, { cache: false })
  if (!donnees && erreur) return <Erreur erreur={erreur} onReessayer={() => void recharger()} />
  if (!donnees) return <Chargement />
  const enService = donnees.filter((r) => r.en_service)
  const aVenir = donnees.filter((r) => !r.en_service)
  const liste = (rs: Reglage[]) => (
    <ul className="grid gap-3 md:grid-cols-2">
      {rs.map((r) => (
        <LigneReglage key={r.cle} reglage={r} modifiable={administrateur} onFait={() => void recharger()} />
      ))}
    </ul>
  )
  return (
    <section>
      <EnTetePage titre={t('console.reglages.titre')} sousTitre={t('console.reglages.sous_titre')} />
      {!administrateur ? <LectureSeule>{t('console.reglages.lecture_seule')}</LectureSeule> : null}
      {enService.length > 0 ? (
        <>
          <h2 className="mb-3 text-2xl">{t('console.reglages.en_service')}</h2>
          {liste(enService)}
        </>
      ) : null}
      {aVenir.length > 0 ? (
        <>
          <h2 className="mt-8 mb-1 text-2xl">{t('console.reglages.a_venir')}</h2>
          <p className="mb-3 max-w-prose text-sm text-bois/75">{t('console.reglages.a_venir_aide')}</p>
          {liste(aVenir)}
        </>
      ) : null}
    </section>
  )
}

/** Valeur du champ de saisie pour la valeur enregistrée (taux en %, montant en DH). */
function enSaisie(r: Reglage, langue: string): string {
  const n = Number(r.valeur)
  if (!Number.isFinite(n)) return String(r.valeur ?? '')
  if (r.unite === 'points_base') return pointsBaseEnSaisie(n, langue)
  if (r.unite === 'centimes') return centimesEnSaisie(n, langue)
  return String(n)
}

/** Saisie → valeur enregistrée (entier), ou null si la saisie n'est pas un nombre permis. */
function depuisSaisie(r: Reglage, saisie: string): number | null {
  const s = chiffresLatins(saisie).trim()
  let n: number | null
  if (r.unite === 'points_base') n = tauxEnPointsBase(s)
  else if (r.unite === 'centimes') n = dhEnCentimes(s)
  else n = /^\d{1,12}$/.test(s) ? Number(s) : null
  if (n === null) return null
  if (r.minimum !== null && n < r.minimum) return null
  if (r.maximum !== null && n > r.maximum) return null
  return n
}

function LigneReglage({ reglage: r, modifiable, onFait }: { reglage: Reglage; modifiable: boolean; onFait: () => void }) {
  const { t, i18n } = useTranslation()
  const L = i18n.language
  const backend = useBackend()
  const lisible = useValeurLisible()
  const idChamp = useId()
  const idAide = useId()
  const idTitre = useId()
  const idEtiquette = useId()
  const [saisie, setSaisie] = useState(() => enSaisie(r, L))
  const [fait, setFait] = useState(false)
  const action = useAction((valeur: number | boolean) => backend.rpc<Reglage>('modifier_reglage', { p_cle: r.cle, p_valeur: valeur }))
  const valeur = depuisSaisie(r, saisie)
  const inchangee = valeur !== null && valeur === Number(r.valeur)
  const titre = t(`console.reglages.cles.${r.cle}.titre`, { defaultValue: r.description || r.cle })
  const aide = t(`console.reglages.cles.${r.cle}.aide`, { defaultValue: '' })
  const bornes =
    r.minimum !== null && r.maximum !== null
      ? t('console.reglages.bornes', { min: lisible(r.minimum, r.unite, r.type), max: lisible(r.maximum, r.unite, r.type) })
      : ''
  const suffixe =
    r.unite === 'points_base' ? '%' : r.unite === 'centimes' ? (L === 'ar' ? 'د.م.' : 'DH') : t(`console.reglages.unites.${r.unite}`, { defaultValue: '' })

  async function enregistrer(v: number | boolean) {
    setFait(false)
    const res = await action.lancer(v)
    if (res === undefined) return
    setFait(true)
    onFait()
  }

  function envoyer(e: FormEvent) {
    e.preventDefault()
    if (valeur === null || inchangee) return
    void enregistrer(valeur)
  }

  return (
    <li data-testid={`reglage-${r.cle}`} className="carte grid content-start gap-2">
      <div className="flex items-start justify-between gap-2">
        <h3 id={idTitre} className="text-xl break-words">
          {titre}
        </h3>
        <span className="etiquette shrink-0 bg-bois/10 text-bois">{r.brique}</span>
      </div>
      {aide ? <p className="text-sm text-bois/80">{aide}</p> : null}
      <p className="font-titre text-3xl font-semibold text-brique" data-testid={`valeur-${r.cle}`}>
        {lisible(r.valeur, r.unite, r.type)}
      </p>
      <p className="text-xs text-bois/75">
        {bornes}
        {r.modifie_par_nom ? (
          <>
            {bornes ? ' · ' : ''}
            <time dateTime={r.modifie_le} title={formaterDate(r.modifie_le, L)}>
              {t('console.reglages.modifie_par', { nom: r.modifie_par_nom, quand: depuis(r.modifie_le, L) })}
            </time>
          </>
        ) : null}
      </p>

      {modifiable && r.type === 'booleen' ? (
        <Bascule
          id={`${idChamp}-bascule`}
          libelle={t('console.reglages.activer')}
          valeur={r.valeur === true}
          disabled={action.enCours}
          onChange={(v) => void enregistrer(v)}
        />
      ) : null}
      {modifiable && r.type !== 'booleen' ? (
        <form onSubmit={envoyer} className="grid gap-1" noValidate>
          <label id={idEtiquette} htmlFor={idChamp} className="text-sm font-medium">
            {t('console.reglages.nouvelle_valeur')}
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <input
                id={idChamp}
                // Nom complet pour un lecteur d'écran : « Commission par défaut, Nouvelle valeur ».
                aria-labelledby={`${idTitre} ${idEtiquette}`}
                className="champ min-w-0"
                inputMode={r.unite === 'points_base' || r.unite === 'centimes' ? 'decimal' : 'numeric'}
                autoComplete="off"
                value={saisie}
                aria-invalid={valeur === null}
                aria-describedby={idAide}
                onChange={(e) => {
                  setSaisie(e.target.value)
                  setFait(false)
                  action.effacerErreur()
                }}
              />
              {suffixe ? <span className="shrink-0 text-bois/80">{suffixe}</span> : null}
            </div>
            <button type="submit" className="btn-principal" disabled={action.enCours || valeur === null || inchangee}>
              {t('actions.enregistrer')}
            </button>
          </div>
          <p id={idAide} className={`text-sm ${valeur === null ? 'font-medium text-brique' : 'text-bois/75'}`}>
            {valeur === null ? t('console.reglages.invalide', { bornes }) : inchangee ? t('console.reglages.inchangee') : t('console.reglages.apres', { valeur: lisible(valeur, r.unite, r.type) })}
          </p>
        </form>
      ) : null}
      <Erreur erreur={action.erreur} />
      {fait ? <Succes>{t('console.reglages.enregistre')}</Succes> : null}
    </li>
  )
}
