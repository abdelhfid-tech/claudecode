import { useId, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { LANGUES, direction, ressources } from '../../../i18n'
import { dhEnCentimes, formaterDh } from '../../../lib/argent'
import type { ModeVente, TypeVendeur } from '../../comptes/reperes'
import { formaterDate, nomCategorie } from '../../console/format'
import { formaterDimensions, formaterPoids } from '../format'
import { MATIERES, type LangueTexte } from '../types'
import { ErreurChamp } from './commun'
import { CHAMP_INACTIF } from './outils'
import { BORNES, categoriesPermises, cmEnMm, lireEntier, type CategorieListe, type ChampSaisie, type ErreursSaisie, type Saisie } from './saisie'

function Legende({ children, aide }: { children: ReactNode; aide?: ReactNode }) {
  return (
    <legend className="float-start mb-1 w-full">
      <span className="block font-titre text-2xl font-semibold">{children}</span>
      {aide ? <span className="mt-0.5 block text-sm font-normal text-bois/75">{aide}</span> : null}
    </legend>
  )
}

/**
 * Les champs d'une pièce (création et correction) : la pièce, son prix et sa
 * façon d'être vendue, puis les compléments pour l'expédition (export).
 */
export interface AccordActuel {
  le: string | null
  parNom: string | null
  note: string
  /** L'accord noté vaut pour la version enregistrée. */
  valide: boolean
  /** La correction en cours le demande (pièce en vitrine ou à relire, prix ou fiche changés). */
  requis: boolean
}

export function ChampsPiece({ saisie: s, onChange, erreurs, vendeur, categories, lecture = false, accord }: {
  saisie: Saisie
  onChange: (s: Saisie) => void
  /** Erreurs à montrer sous les champs (après une première tentative d'envoi). */
  erreurs: ErreursSaisie
  vendeur: { type: TypeVendeur; modes_vente: ModeVente[] } | null
  categories: CategorieListe[]
  lecture?: boolean
  /** L'accord déjà noté pour cette pièce (absent à la création). */
  accord?: AccordActuel
}) {
  const { t, i18n } = useTranslation()
  const L = i18n.language
  const id = useId()
  const ids = (champ: ChampSaisie) => ({ champ: `${id}-${champ}`, erreur: `${id}-${champ}-erreur`, aide: `${id}-${champ}-aide` })
  const maj = (patch: Partial<Saisie>) => onChange({ ...s, ...patch })
  const particulier = vendeur?.type === 'particulier'
  const permises = categoriesPermises(categories, vendeur?.type)
  // Une catégorie fermée depuis (R6) reste lisible dans la liste, pour comprendre le refus.
  const actuelle = categories.find((c) => c.code === s.categorie)
  const options = actuelle && !permises.includes(actuelle) ? [...permises, actuelle] : permises
  const prix = dhEnCentimes(s.prix)
  const dims = formaterDimensions(
    { longueur_mm: cmEnMm(s.longueur), largeur_mm: cmEnMm(s.largeur), hauteur_mm: cmEnMm(s.hauteur) },
    L,
  )
  const poids = formaterPoids(lireEntier(s.poids), L)
  const invalide = (champ: ChampSaisie) => (erreurs[champ] ? { 'aria-invalid': true, 'aria-describedby': ids(champ).erreur } : {})

  return (
    <>
      <fieldset disabled={lecture} className="carte grid content-start gap-4">
        <Legende>{t('pieces.console.champs.la_piece')}</Legende>
        <div>
          <label htmlFor={ids('categorie').champ} className="mb-1 block font-medium">
            {t('pieces.console.champs.categorie')}
          </label>
          <select
            id={ids('categorie').champ}
            className={`champ ${CHAMP_INACTIF}`}
            value={s.categorie}
            onChange={(e) => maj({ categorie: e.target.value })}
            {...invalide('categorie')}
          >
            <option value="">{t('pieces.console.champs.choisir_categorie')}</option>
            {options.map((c) => (
              <option key={c.code} value={c.code}>
                {nomCategorie(c, L)}
              </option>
            ))}
          </select>
          {particulier ? <p className="mt-1 text-sm text-bois/75">{t('pieces.console.champs.categories_particulier')}</p> : null}
          <ErreurChamp id={ids('categorie').erreur} code={erreurs.categorie} />
        </div>

        <div>
          <label htmlFor={ids('langue_origine').champ} className="mb-1 block font-medium">
            {t('pieces.console.champs.langue_origine')}
          </label>
          <select
            id={ids('langue_origine').champ}
            className={`champ ${CHAMP_INACTIF}`}
            value={s.langue_origine}
            aria-describedby={ids('langue_origine').aide}
            onChange={(e) => maj({ langue_origine: e.target.value as LangueTexte })}
          >
            {LANGUES.map((l) => (
              <option key={l} value={l}>
                {ressources[l]._meta.nom}
              </option>
            ))}
          </select>
          <p id={ids('langue_origine').aide} className="mt-1 text-sm text-bois/75">
            {t('pieces.console.champs.langue_origine_aide')}
          </p>
          <ErreurChamp id={ids('langue_origine').erreur} code={erreurs.langue_origine} />
        </div>

        <div>
          <label htmlFor={ids('titre').champ} className="mb-1 block font-medium">
            {t('pieces.console.champs.titre')}
          </label>
          <input
            id={ids('titre').champ}
            className={`champ ${CHAMP_INACTIF}`}
            dir={direction(s.langue_origine)}
            lang={s.langue_origine}
            maxLength={BORNES.titre.max}
            autoComplete="off"
            placeholder={t('pieces.console.champs.titre_exemple')}
            value={s.titre}
            onChange={(e) => maj({ titre: e.target.value })}
            {...invalide('titre')}
          />
          <ErreurChamp id={ids('titre').erreur} code={erreurs.titre} />
        </div>

        <div>
          <label htmlFor={ids('description').champ} className="mb-1 block font-medium">
            {t('pieces.console.champs.description')}
          </label>
          <textarea
            id={ids('description').champ}
            className={`champ min-h-36 ${CHAMP_INACTIF}`}
            dir={direction(s.langue_origine)}
            lang={s.langue_origine}
            maxLength={BORNES.description}
            value={s.description}
            aria-describedby={ids('description').aide}
            placeholder={t('pieces.console.champs.description_aide')}
            onChange={(e) => maj({ description: e.target.value })}
          />
          <p id={ids('description').aide} className="mt-1 text-end text-xs text-bois/75">
            {t('pieces.console.champs.caracteres', { n: s.description.length, max: BORNES.description })}
          </p>
          <ErreurChamp id={ids('description').erreur} code={erreurs.description} />
        </div>

        <fieldset>
          <legend className="mb-1 font-medium">{t('pieces.console.champs.redige')}</legend>
          <div className="grid gap-1">
            {(['vendeur', 'ia'] as const).map((o) => (
              <label key={o} className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg py-2">
                <input
                  type="radio"
                  className="mt-1 h-5 w-5 shrink-0 accent-zellige"
                  name={`${id}-redige`}
                  checked={s.origine_texte === o}
                  onChange={() => maj({ origine_texte: o })}
                />
                <span>{t(`pieces.console.champs.redige_${o}`)}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </fieldset>

      <fieldset disabled={lecture} className="carte grid content-start gap-4">
        <Legende>{t('pieces.console.champs.prix_et_vente')}</Legende>
        <div>
          <label htmlFor={ids('prix').champ} className="mb-1 block font-medium">
            {t('pieces.console.champs.prix')}
          </label>
          <div className="flex items-center gap-2">
            <input
              id={ids('prix').champ}
              inputMode="decimal"
              autoComplete="off"
              className={`champ max-w-[12rem] text-end font-titre text-2xl ${CHAMP_INACTIF}`}
              value={s.prix}
              onChange={(e) => maj({ prix: e.target.value })}
              aria-describedby={erreurs.prix ? ids('prix').erreur : ids('prix').aide}
              aria-invalid={Boolean(erreurs.prix)}
            />
            <span aria-hidden="true" className="font-titre text-2xl">
              {L === 'ar' ? 'د.م.' : 'DH'}
            </span>
          </div>
          <p id={ids('prix').aide} className="mt-1 text-sm text-bois/75">
            {prix !== null && prix >= BORNES.prix.min
              ? t('pieces.console.champs.prix_lu', { prix: formaterDh(prix, L) })
              : t('pieces.console.champs.prix_aide')}
          </p>
          <ErreurChamp id={ids('prix').erreur} code={erreurs.prix} />
        </div>

        <fieldset aria-describedby={particulier ? ids('etat').aide : undefined}>
          <legend className="mb-1 font-medium">{t('pieces.console.champs.etat')}</legend>
          <div className="flex flex-wrap gap-x-6">
            {(['neuf', 'occasion'] as const).map((e) => (
              <label key={e} className={`flex min-h-11 items-center gap-3 ${particulier && e === 'neuf' ? 'text-bois/75' : 'cursor-pointer'}`}>
                <input
                  type="radio"
                  className="h-5 w-5 accent-zellige"
                  name={`${id}-etat`}
                  checked={s.etat === e}
                  disabled={lecture || (particulier && e === 'neuf')}
                  onChange={() => maj({ etat: e })}
                />
                {t(`pieces.etats.${e}`)}
              </label>
            ))}
          </div>
          {particulier ? (
            <p id={ids('etat').aide} className="text-sm text-bois/75">
              {t('pieces.console.champs.particulier_occasion')}
            </p>
          ) : null}
          <ErreurChamp id={ids('etat').erreur} code={erreurs.etat} />
        </fieldset>

        <fieldset>
          <legend className="mb-1 font-medium">{t('pieces.console.champs.mode_vente')}</legend>
          <div className="grid gap-1">
            {(['en_stock', 'sur_commande'] as const).map((m) => {
              const propose = !vendeur || vendeur.modes_vente.includes(m)
              return (
                <label key={m} className={`flex min-h-11 items-start gap-3 py-2 ${propose ? 'cursor-pointer' : 'text-bois/75'}`}>
                  <input
                    type="radio"
                    className="mt-1 h-5 w-5 shrink-0 accent-zellige"
                    name={`${id}-mode`}
                    checked={s.mode_vente === m}
                    disabled={lecture || !propose}
                    onChange={() => maj({ mode_vente: m })}
                  />
                  <span>
                    <span className="block">{t(`comptes.modes.${m}.titre`)}</span>
                    {!propose ? <span className="block text-sm">{t('pieces.console.champs.mode_non_propose')}</span> : null}
                  </span>
                </label>
              )
            })}
          </div>
          <ErreurChamp id={ids('mode_vente').erreur} code={erreurs.mode_vente} />
        </fieldset>

        {s.mode_vente === 'sur_commande' ? (
          <div>
            <label htmlFor={ids('delai').champ} className="mb-1 block font-medium">
              {t('pieces.console.champs.delai')}
            </label>
            <input
              id={ids('delai').champ}
              inputMode="numeric"
              autoComplete="off"
              className={`champ max-w-[8rem] text-end ${CHAMP_INACTIF}`}
              value={s.delai}
              onChange={(e) => maj({ delai: e.target.value })}
              aria-describedby={erreurs.delai ? ids('delai').erreur : ids('delai').aide}
              aria-invalid={Boolean(erreurs.delai)}
            />
            <p id={ids('delai').aide} className="mt-1 text-sm text-bois/75">
              {t('pieces.console.champs.delai_aide')}
            </p>
            <ErreurChamp id={ids('delai').erreur} code={erreurs.delai} />
          </div>
        ) : (
          <div>
            <label htmlFor={ids('stock').champ} className="mb-1 block font-medium">
              {t('pieces.console.champs.stock')}
            </label>
            <input
              id={ids('stock').champ}
              inputMode="numeric"
              autoComplete="off"
              className={`champ max-w-[8rem] text-end ${CHAMP_INACTIF}`}
              value={s.stock}
              onChange={(e) => maj({ stock: e.target.value })}
              aria-describedby={erreurs.stock ? ids('stock').erreur : ids('stock').aide}
              aria-invalid={Boolean(erreurs.stock)}
            />
            <p id={ids('stock').aide} className="mt-1 text-sm text-bois/75">
              {t('pieces.console.champs.stock_aide')}
            </p>
            <ErreurChamp id={ids('stock').erreur} code={erreurs.stock} />
          </div>
        )}
      </fieldset>

      <fieldset disabled={lecture} className="carte grid content-start gap-4 md:col-span-2">
        <Legende aide={t('pieces.console.champs.export_aide')}>{t('pieces.console.champs.export')}</Legende>
        <fieldset>
          <legend className="mb-1 font-medium">{t('pieces.console.champs.dimensions')}</legend>
          <div className="flex flex-wrap items-end gap-3">
            {(['longueur', 'largeur', 'hauteur'] as const).map((d) => (
              <div key={d}>
                <label htmlFor={ids(d).champ} className="mb-1 block text-sm">
                  {t(`pieces.console.champs.${d}`)}
                </label>
                <input
                  id={ids(d).champ}
                  inputMode="decimal"
                  autoComplete="off"
                  className={`champ w-28 text-end ${CHAMP_INACTIF}`}
                  value={s[d]}
                  onChange={(e) => onChange({ ...s, [d]: e.target.value })}
                  aria-invalid={Boolean(erreurs[d])}
                  aria-describedby={erreurs[d] ? `${ids(d).erreur} ${id}-cm` : `${id}-cm`}
                />
              </div>
            ))}
            <span id={`${id}-cm`} className="pb-3 text-sm text-bois/75">
              {t('pieces.console.champs.en_cm')}
            </span>
          </div>
          <p className="mt-1 text-sm text-bois/75" data-testid="apercu-dimensions">
            {dims ? t('pieces.console.champs.dimensions_lues', { dimensions: dims }) : t('pieces.console.champs.dimensions_aide')}
          </p>
          {(['longueur', 'largeur', 'hauteur'] as const).map((d) => (
            <ErreurChamp key={d} id={ids(d).erreur} code={erreurs[d]} />
          ))}
        </fieldset>

        <div>
          <label htmlFor={ids('poids').champ} className="mb-1 block font-medium">
            {t('pieces.console.champs.poids')}
          </label>
          <div className="flex items-center gap-2">
            <input
              id={ids('poids').champ}
              inputMode="numeric"
              autoComplete="off"
              className={`champ w-36 text-end ${CHAMP_INACTIF}`}
              value={s.poids}
              onChange={(e) => maj({ poids: e.target.value })}
              aria-describedby={`${erreurs.poids ? ids('poids').erreur : ids('poids').aide} ${id}-g`}
              aria-invalid={Boolean(erreurs.poids)}
            />
            <span id={`${id}-g`} className="text-sm text-bois/75">
              {t('pieces.console.champs.en_g')}
            </span>
          </div>
          {/* « La pièce seule, sans emballage » reste sous les yeux, même une fois le poids tapé. */}
          <p id={ids('poids').aide} className="mt-1 text-sm text-bois/75">
            {t('pieces.console.champs.poids_aide')}
          </p>
          {poids ? (
            <p className="text-sm text-bois/75" data-testid="apercu-poids">
              {t('pieces.console.champs.poids_lu', { poids })}
            </p>
          ) : null}
          <ErreurChamp id={ids('poids').erreur} code={erreurs.poids} />
        </div>

        <fieldset aria-describedby={erreurs.matieres ? ids('matieres').erreur : undefined}>
          <legend className="mb-1 font-medium">{t('pieces.console.champs.matieres')}</legend>
          <div className="grid grid-cols-2 gap-x-4 sm:grid-cols-3 lg:grid-cols-4" data-testid="choix-matieres">
            {MATIERES.map((m) => (
              <label key={m} className="flex min-h-11 cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  className="h-5 w-5 shrink-0 accent-zellige"
                  value={m}
                  checked={s.matieres.includes(m)}
                  onChange={(e) =>
                    maj({ matieres: e.target.checked ? [...s.matieres, m] : s.matieres.filter((x) => x !== m) })
                  }
                />
                <span>{t(`pieces.matieres.${m}`)}</span>
              </label>
            ))}
          </div>
          <ErreurChamp id={ids('matieres').erreur} code={erreurs.matieres} />
        </fieldset>

        <div className="grid gap-2 sm:grid-cols-2">
          <label className="flex min-h-11 cursor-pointer items-start gap-3 py-1">
            <input
              type="checkbox"
              className="mt-1 h-5 w-5 shrink-0 accent-zellige"
              checked={s.fragile}
              onChange={(e) => maj({ fragile: e.target.checked })}
            />
            <span>
              <span className="block font-medium">{t('pieces.console.champs.fragile')}</span>
              <span className="block text-sm text-bois/75">{t('pieces.console.champs.fragile_aide')}</span>
            </span>
          </label>
          <label className="flex min-h-11 cursor-pointer items-start gap-3 py-1">
            <input
              type="checkbox"
              className="mt-1 h-5 w-5 shrink-0 accent-zellige"
              checked={s.contact_alimentaire}
              onChange={(e) => maj({ contact_alimentaire: e.target.checked })}
            />
            <span>
              <span className="block font-medium">{t('pieces.console.champs.contact_alimentaire')}</span>
              <span className="block text-sm text-bois/75">{t('pieces.console.champs.contact_alimentaire_aide')}</span>
            </span>
          </label>
        </div>
      </fieldset>

      <fieldset disabled={lecture} className="carte grid content-start gap-3 md:col-span-2" data-testid="accord-atelier">
        <Legende aide={t('pieces.console.accord.aide')}>{t('pieces.console.accord.titre')}</Legende>
        {accord ? (
          <p
            data-testid="accord-actuel"
            className={`rounded-xl px-4 py-3 text-sm ${accord.le && accord.valide ? 'bg-zellige/10 text-zellige-fonce' : 'bg-safran/20'}`}
          >
            {accord.le ? (
              <>
                {t('pieces.console.accord.actuel', { quand: formaterDate(accord.le, L), qui: accord.parNom ?? t('console.sans_nom') })}{' '}
                <bdi className="font-medium">« {accord.note} »</bdi>
                {accord.valide ? null : <span className="block font-medium">{t('pieces.console.accord.perime')}</span>}
              </>
            ) : (
              t('pieces.console.accord.aucun')
            )}
          </p>
        ) : null}
        <div>
          <label htmlFor={ids('accord').champ} className="mb-1 block font-medium">
            {accord?.requis ? t('pieces.console.accord.label_requis') : t('pieces.console.accord.label')}
          </label>
          <textarea
            id={ids('accord').champ}
            className={`champ min-h-20 ${CHAMP_INACTIF}`}
            dir="auto"
            maxLength={BORNES.accord.max}
            value={s.accord}
            placeholder={t('pieces.console.accord.exemple')}
            aria-describedby={erreurs.accord ? ids('accord').erreur : ids('accord').aide}
            aria-invalid={erreurs.accord ? true : undefined}
            onChange={(e) => maj({ accord: e.target.value })}
          />
          <p id={ids('accord').aide} className="mt-1 text-sm text-bois/75">
            {t('pieces.console.accord.quand_requis')}
          </p>
          <ErreurChamp id={ids('accord').erreur} code={erreurs.accord} />
        </div>
      </fieldset>
    </>
  )
}
