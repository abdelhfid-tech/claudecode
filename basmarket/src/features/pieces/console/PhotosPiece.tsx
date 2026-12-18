import { useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useBackend } from '../../../data/backend'
import { ErreurMetier } from '../../../data/types'
import { formaterNombre } from '../../console/format'
import { useAdressesPhotos } from '../usePhotos'
import { VUES, type PhotoConsole, type PieceConsole, type VuePhoto } from '../types'
import { ErreurPiece } from './commun'
import { useGeste } from './outils'
import { PHOTOS_MAX, TYPES_PHOTO, controlerFichier, deposerPhoto, preparerPhoto } from './photo'

type Etape = 'preparation' | 'envoi' | 'enregistrement'

/** Plus petit côté d'une photo, comparé au réglage photo_principale_min_px. */
function petite(ph: PhotoConsole, min: number): boolean {
  return Math.min(ph.largeur_px, ph.hauteur_px) < min
}

/**
 * Les photos d'une pièce dans la console : ajouter (l'original gardé tel
 * quel, R2), choisir ce que montre chacune, les ranger (la première est la
 * photo principale), en retirer une de la fiche (l'original reste gardé).
 * Une photo principale trop petite est signalée sans bloquer la publication.
 */
export function PhotosPiece({ piece, onPiece, onRecharger }: {
  piece: PieceConsole
  onPiece: (p: PieceConsole) => void
  onRecharger: () => void
}) {
  const { t, i18n } = useTranslation()
  const L = i18n.language
  const backend = useBackend()
  const idTitre = useId()
  const idAide = useId()
  const idVue = useId()
  const fichier = useRef<HTMLInputElement>(null)
  const montrees = piece.photos.filter((p) => !p.retiree_le).sort((a, b) => a.ordre - b.ordre)
  const retirees = piece.photos.filter((p) => p.retiree_le)
  const [vueNouvelle, setVueNouvelle] = useState<VuePhoto>(montrees.length === 0 ? 'face' : 'detail')
  const [etape, setEtape] = useState<Etape | null>(null)
  const [aRetirer, setARetirer] = useState<string | null>(null)
  const adresses = useAdressesPhotos(piece.photos.flatMap((p) => [p.chemin_vignette ?? p.chemin_optimisee]))
  const min = piece.photo_min_px
  const principale = montrees[0]

  const geste = useGeste(async (f: () => Promise<PieceConsole>) => {
    try {
      const r = await f()
      onPiece(r)
      return r
    } finally {
      setEtape(null)
    }
  })

  function ranger(liste: PhotoConsole[]) {
    void geste.lancer(() =>
      backend.rpc<PieceConsole>('console_ranger_photos', {
        p_piece_id: piece.id,
        p_photos: liste.map((p) => ({ id: p.id, vue: p.vue })),
        p_modifiee_le: piece.modifie_le,
      }),
    )
  }

  function deplacer(i: number, vers: number) {
    const liste = [...montrees]
    const [p] = liste.splice(i, 1)
    liste.splice(vers, 0, p)
    ranger(liste)
  }

  async function choisir(f: File | undefined) {
    if (fichier.current) fichier.current.value = ''
    if (!f) return
    const r = await geste.lancer(async () => {
      const code = controlerFichier(f)
      if (code) throw new ErreurMetier(code)
      setEtape('preparation')
      const prete = await preparerPhoto(f)
      return deposerPhoto(backend, piece, prete, vueNouvelle, setEtape)
    })
    if (r) setVueNouvelle('detail')
  }

  return (
    <section aria-labelledby={idTitre} className="carte">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id={idTitre} className="text-2xl">
          {t('pieces.console.photos.titre')}
        </h2>
        <p className="text-sm text-bois/75">{t('pieces.console.photos.compte', { n: montrees.length, max: PHOTOS_MAX })}</p>
      </div>

      {principale && petite(principale, min) ? (
        <p
          data-testid="avertissement-photo-petite"
          role="note"
          className="mb-3 flex items-start gap-2 rounded-xl bg-safran/20 px-4 py-3 text-sm text-bois"
        >
          <span aria-hidden="true">⚠️</span>
          <span>
            {t('pieces.console.photos.principale_petite', {
              largeur: formaterNombre(principale.largeur_px, L),
              hauteur: formaterNombre(principale.hauteur_px, L),
              min: formaterNombre(min, L),
            })}
          </span>
        </p>
      ) : null}

      {montrees.length === 0 ? (
        <p className="mb-3 rounded-xl bg-chaux-fonce px-4 py-3 text-sm">{t('pieces.console.photos.aucune')}</p>
      ) : (
        <ol className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" data-testid="photos-piece">
          {montrees.map((ph, i) => {
            const adresse = adresses[ph.chemin_vignette ?? ph.chemin_optimisee]
            return (
              <li key={ph.id} data-testid="photo-console" className="rounded-xl bg-chaux p-2 ring-1 ring-bois/10">
                <div className="relative aspect-square overflow-hidden rounded-lg bg-chaux-fonce">
                  {adresse ? (
                    <img
                      src={adresse}
                      alt={t('pieces.console.photos.alt', { n: i + 1, vue: t(`pieces.vues.${ph.vue}`) })}
                      className="h-full w-full object-cover"
                      loading="lazy"
                      decoding="async"
                    />
                  ) : null}
                  {i === 0 ? (
                    <span className="etiquette absolute start-2 top-2 bg-bois text-chaux">{t('pieces.console.photos.principale')}</span>
                  ) : null}
                </div>
                <p className="mt-2 text-sm">
                  <span className="font-medium">{t('pieces.console.photos.rang', { n: i + 1 })}</span>
                  {' · '}
                  <span dir="ltr" className="whitespace-nowrap">
                    {formaterNombre(ph.largeur_px, L)}&nbsp;×&nbsp;{formaterNombre(ph.hauteur_px, L)}&nbsp;px
                  </span>
                </p>
                {petite(ph, min) ? (
                  <p className="text-sm font-medium text-brique">{t('pieces.console.photos.petite', { min: formaterNombre(min, L) })}</p>
                ) : null}
                <label htmlFor={`${idVue}-${ph.id}`} className="mt-2 mb-1 block text-sm">
                  {t('pieces.console.photos.montre')}
                </label>
                <select
                  id={`${idVue}-${ph.id}`}
                  className="champ"
                  value={ph.vue}
                  disabled={geste.enCours}
                  onChange={(e) => ranger(montrees.map((p) => (p.id === ph.id ? { ...p, vue: e.target.value as VuePhoto } : p)))}
                >
                  {VUES.map((v) => (
                    <option key={v} value={v}>
                      {t(`pieces.vues.${v}`)}
                    </option>
                  ))}
                </select>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn-secondaire min-h-11 px-3 py-1 text-sm"
                    disabled={geste.enCours || i === 0}
                    onClick={() => deplacer(i, i - 1)}
                    aria-label={t('pieces.console.photos.avant_n', { n: i + 1 })}
                  >
                    <span aria-hidden="true" className="inline-block rtl:rotate-180">
                      ←
                    </span>
                    {t('pieces.console.photos.avant')}
                  </button>
                  <button
                    type="button"
                    className="btn-secondaire min-h-11 px-3 py-1 text-sm"
                    disabled={geste.enCours || i === montrees.length - 1}
                    onClick={() => deplacer(i, i + 1)}
                    aria-label={t('pieces.console.photos.apres_n', { n: i + 1 })}
                  >
                    {t('pieces.console.photos.apres')}
                    <span aria-hidden="true" className="inline-block rtl:rotate-180">
                      →
                    </span>
                  </button>
                </div>
                {aRetirer === ph.id ? (
                  <div className="mt-2 rounded-lg bg-brique/10 p-2" role="group" aria-label={t('pieces.console.photos.retirer_titre')}>
                    <p className="text-sm">{t('pieces.console.photos.retirer_confirmation')}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="btn-danger min-h-11 px-3 py-1 text-sm"
                        disabled={geste.enCours}
                        onClick={async () => {
                          const r = await geste.lancer(() =>
                            backend.rpc<PieceConsole>('console_retirer_photo', {
                              p_photo_id: ph.id,
                              p_modifiee_le: piece.modifie_le,
                            }),
                          )
                          if (r) setARetirer(null)
                        }}
                      >
                        {t('pieces.console.photos.retirer_confirmer')}
                      </button>
                      <button type="button" className="btn-secondaire min-h-11 px-3 py-1 text-sm" onClick={() => setARetirer(null)}>
                        {t('actions.annuler')}
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="mt-2 min-h-11 text-sm text-brique underline underline-offset-4"
                    disabled={geste.enCours}
                    onClick={() => setARetirer(ph.id)}
                    aria-label={t('pieces.console.photos.retirer_n', { n: i + 1 })}
                  >
                    {t('pieces.console.photos.retirer')}
                  </button>
                )}
              </li>
            )
          })}
        </ol>
      )}

      {montrees.length < PHOTOS_MAX ? (
        <div className="grid gap-3 rounded-xl border-2 border-dashed border-bois/20 p-3 sm:grid-cols-[minmax(0,14rem)_auto] sm:items-end">
          <div>
            <label htmlFor={`${idVue}-nouvelle`} className="mb-1 block text-sm font-medium">
              {t('pieces.console.photos.nouvelle_montre')}
            </label>
            <select
              id={`${idVue}-nouvelle`}
              className="champ"
              value={vueNouvelle}
              onChange={(e) => setVueNouvelle(e.target.value as VuePhoto)}
            >
              {VUES.map((v) => (
                <option key={v} value={v}>
                  {t(`pieces.vues.${v}`)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <input
              ref={fichier}
              type="file"
              accept={TYPES_PHOTO.join(',')}
              className="hidden"
              tabIndex={-1}
              aria-hidden="true"
              data-testid="choisir-photo"
              onChange={(e) => void choisir(e.target.files?.[0])}
            />
            <button
              type="button"
              className="btn-principal"
              disabled={geste.enCours}
              aria-describedby={idAide}
              onClick={() => fichier.current?.click()}
            >
              <span aria-hidden="true">📷</span>
              {t('pieces.console.photos.ajouter')}
            </button>
          </div>
          <p id={idAide} className="text-sm text-bois/75 sm:col-span-2">
            {t('pieces.console.photos.aide')}
          </p>
        </div>
      ) : (
        <p className="text-sm text-bois/75">{t('pieces.console.photos.maximum', { max: PHOTOS_MAX })}</p>
      )}

      <p aria-live="polite" className="mt-2 text-sm font-medium text-zellige-fonce">
        {etape ? t(`pieces.console.photos.etapes.${etape}`) : ''}
      </p>
      <div className="mt-2">
        <ErreurPiece erreur={geste.erreur} onRecharger={onRecharger} />
      </div>

      {retirees.length > 0 ? (
        <details className="mt-4 text-sm">
          <summary className="min-h-11 cursor-pointer py-2 font-medium">
            {t('pieces.console.photos.retirees', { n: retirees.length })}
          </summary>
          <p className="mb-2 text-bois/75">{t('pieces.console.photos.retirees_aide')}</p>
          <ul className="flex flex-wrap gap-2">
            {retirees.map((ph) => {
              const adresse = adresses[ph.chemin_vignette ?? ph.chemin_optimisee]
              return (
                <li key={ph.id} className="h-20 w-20 overflow-hidden rounded-lg bg-chaux-fonce opacity-70">
                  {adresse ? (
                    <img src={adresse} alt={t('pieces.console.photos.alt_retiree', { vue: t(`pieces.vues.${ph.vue}`) })} className="h-full w-full object-cover" loading="lazy" />
                  ) : null}
                </li>
              )
            })}
          </ul>
        </details>
      ) : null}
    </section>
  )
}
