import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Arche } from '../../components/Arche'
import { Chargement } from '../../components/Chargement'
import { Erreur } from '../../components/Erreur'
import { EtatVide } from '../../components/EtatVide'
import { Frise } from '../../components/Frise'
import { formaterDh } from '../../lib/argent'
import { useRpc } from '../../lib/useRpc'
import { direction, ressources } from '../../i18n'
import { formaterJours, nomCategorie } from '../console/format'
import { Interrupteur } from '../interrupteurs/Interrupteurs'
import { BoutonSignaler } from '../signalements/BoutonSignaler'
import { BlocAtelier, RetourMedina } from './atelier'
import { contexteVendeur } from './libelles'
import { useTitreOnglet } from './useTitreOnglet'
import { formaterDimensions, formaterPoids, listeLisible, nomsMatieres } from './format'
import { useAdressesPhotos } from './usePhotos'
import type { FichePiece as Fiche, LangueTexte, PhotoPublique } from './types'

/** Fiche d'une pièce (/piece/:id) : derrière l'interrupteur « vitrine ». */
export default function PageFichePiece() {
  const { t } = useTranslation()
  return (
    <Interrupteur nom="vitrine" sinon={<EtatVide icone="🕌" titre={t('pages.medina.vide')} titrePage />}>
      <FichePiece />
    </Interrupteur>
  )
}

function FichePiece() {
  const { id = '' } = useParams()
  const { t, i18n } = useTranslation()
  const L = i18n.language
  // Langue du texte : celle de l'application, ou une autre choisie sur la fiche (« Lire en »).
  const [langueLue, setLangueLue] = useState<string | null>(null)
  const langue = langueLue ?? L
  const { donnees: f, erreur, recharger } = useRpc<Fiche>('vitrine_piece', { p_piece_id: id, p_langue: langue })
  useTitreOnglet(f?.titre ?? (erreur?.code === 'piece_introuvable' ? t('pieces.fiche.introuvable') : null))

  // Une pièce retirée entre deux visites : « introuvable », même si une réponse précédente est encore là.
  if (erreur && (!f || erreur.code === 'piece_introuvable')) {
    if (erreur.code === 'piece_introuvable') {
      return (
        <section className="px-4 pt-4">
          <RetourMedina />
          <EtatVide icone="🏺" titre={t('pieces.fiche.introuvable')} titrePage>
            <p className="max-w-xs text-bois/80">{t('pieces.fiche.introuvable_aide')}</p>
            <Link to="/" className="btn-principal">
              {t('pieces.fiche.voir_vitrine')}
            </Link>
          </EtatVide>
        </section>
      )
    }
    return (
      <section className="px-4 pt-4">
        <RetourMedina />
        <Erreur erreur={erreur} onReessayer={() => void recharger()} />
      </section>
    )
  }
  if (!f) return <Chargement />
  return <Contenu fiche={f} langueTexte={langue} onLangueTexte={(l) => setLangueLue(l === L ? null : l)} />
}

function Caracteristique({ terme, children }: { terme: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(7rem,auto)_minmax(0,1fr)] gap-x-4 py-2">
      <dt className="text-bois/75">{terme}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  )
}

function Contenu({ fiche: f, langueTexte, onLangueTexte }: {
  fiche: Fiche
  langueTexte: string
  onLangueTexte: (l: LangueTexte) => void
}) {
  const { t, i18n } = useTranslation()
  const L = i18n.language
  const [choisie, setChoisie] = useState(0)
  const [origineOuverte, setOrigineOuverte] = useState(false)
  const boutonOrigine = useRef<HTMLButtonElement>(null)
  const photo: PhotoPublique | undefined = f.photos[Math.min(choisie, f.photos.length - 1)]
  const adresses = useAdressesPhotos([...f.photos.map((p) => p.optimisee), photo?.origine])
  const dimensions = formaterDimensions(f, L)
  const poids = formaterPoids(f.poids_g, L)
  const matieres = listeLisible(nomsMatieres(f.matieres, t), L)

  // R3 : d'où vient le texte montré, et qui l'a validé (l'atelier, la boutique ou la personne qui vend).
  const nomLangue = (l: string) => t(`pieces.langues.${l}`)
  const vendeur = contexteVendeur(f.atelier.type)
  const mentions: string[] = []
  if (f.traduction) {
    mentions.push(
      t(`pieces.fiche.traduit.${f.origine_texte}`, { depuis: t(`pieces.langues_depuis.${f.langue_origine}`), context: vendeur }),
    )
  } else {
    if (f.langue !== langueTexte) mentions.push(t('pieces.fiche.texte_original', { langue: nomLangue(f.langue) }))
    if (f.origine_texte === 'ia') mentions.push(t('pieces.fiche.redige_ia', { context: vendeur }))
  }
  const enAttente = f.mode_vente === 'en_stock' && !f.disponible

  return (
    <article className="px-4 pt-3 pb-6" data-testid="fiche-piece" data-piece={f.id}>
      <RetourMedina />

      <div className="mt-2 grid gap-6 md:grid-cols-2 md:items-start">
        <div className="grid gap-3">
          <Arche cadre className="mx-auto w-full max-w-sm">
            {photo && adresses[photo.optimisee] ? (
              <img
                src={adresses[photo.optimisee]}
                alt={t('pieces.fiche.photo_alt', { titre: f.titre, vue: t(`pieces.vues.${photo.vue}`) })}
                width={600}
                height={800}
                fetchPriority="high"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : null}
          </Arche>
          {f.photos.length > 1 ? (
            <div role="group" aria-label={t('pieces.fiche.photos')} className="flex justify-center gap-2">
              {f.photos.map((p, i) => (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={i === choisie}
                  aria-label={t('pieces.fiche.photo_n', { n: i + 1, total: f.photos.length, vue: t(`pieces.vues.${p.vue}`) })}
                  onClick={() => setChoisie(i)}
                  className={`arche relative h-[4.5rem] w-14 shrink-0 bg-chaux-fonce ring-2 transition ${
                    i === choisie ? 'ring-safran' : 'ring-transparent opacity-80 hover:opacity-100'
                  }`}
                >
                  {adresses[p.optimisee] ? (
                    <img src={adresses[p.optimisee]} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
                  ) : null}
                </button>
              ))}
            </div>
          ) : null}
          {photo ? (
            <button
              ref={boutonOrigine}
              type="button"
              aria-haspopup="dialog"
              data-testid="voir-photo-origine"
              onClick={() => setOrigineOuverte(true)}
              className="mx-auto inline-flex items-center gap-1.5 rounded-lg px-2 text-sm text-fes underline underline-offset-4"
            >
              <span aria-hidden="true">📷</span>
              {t('pieces.fiche.voir_origine')}
            </button>
          ) : null}
        </div>

        <div className="grid gap-4">
          <div>
            <h1 lang={f.langue} dir={direction(f.langue)} className="text-3xl break-words md:text-4xl" data-testid="titre-piece">
              {f.titre}
            </h1>
            {mentions.length > 0 ? (
              <p data-testid="mention-texte" className="mt-1 text-sm text-bois/75 italic">
                {mentions.join(' · ')}
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <p className="prix text-3xl" data-testid="prix-piece">
              {formaterDh(f.prix_centimes, L)}
            </p>
            <span className={`etiquette ${f.etat === 'occasion' ? 'bg-bois text-chaux' : 'bg-bois/10 text-bois'}`}>
              {t(`pieces.etats.${f.etat}`)}
            </span>
          </div>

          <p
            data-testid="mode-vente"
            data-disponible={f.disponible}
            className={`flex items-start gap-2 rounded-xl px-4 py-3 ${
              f.mode_vente === 'sur_commande' ? 'bg-fes/10 text-fes' : enAttente ? 'bg-bois/10 text-bois/80' : 'bg-zellige/10 text-zellige-fonce'
            }`}
          >
            <span aria-hidden="true">{f.mode_vente === 'sur_commande' ? '🛠️' : enAttente ? '⏳' : '📦'}</span>
            <span>
              {f.mode_vente === 'sur_commande'
                ? t('pieces.fiche.sur_commande', { delai: formaterJours(f.delai_jours ?? 0, L) })
                : f.disponible
                  ? t('pieces.fiche.en_stock')
                  : t('pieces.fiche.epuisee')}
            </span>
          </p>

          {f.langues.length > 1 ? (
            <div role="group" aria-label={t('pieces.fiche.lire_en')} className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-bois/75" aria-hidden="true">
                {t('pieces.fiche.lire_en')}
              </span>
              {f.langues.map((l) => (
                <button
                  key={l}
                  type="button"
                  lang={l}
                  aria-pressed={l === f.langue}
                  onClick={() => onLangueTexte(l)}
                  className={`rounded-full px-3 ring-1 ${l === f.langue ? 'bg-bois text-chaux ring-bois' : 'bg-white/70 ring-bois/15 hover:bg-white'}`}
                >
                  {ressources[l]._meta.nom}
                </button>
              ))}
            </div>
          ) : null}

          {f.description ? (
            <div lang={f.langue} dir={direction(f.langue)} className="text-lg leading-relaxed whitespace-pre-line" data-testid="description-piece">
              {f.description}
            </div>
          ) : null}

          <section aria-labelledby="caracteristiques" className="carte">
            <h2 id="caracteristiques" className="text-2xl">
              {t('pieces.fiche.caracteristiques')}
            </h2>
            <dl className="mt-1 divide-y divide-bois/10 text-sm" data-testid="caracteristiques">
              <Caracteristique terme={t('pieces.fiche.categorie')}>{nomCategorie(f.categorie, L) || f.categorie.code}</Caracteristique>
              {dimensions ? (
                <Caracteristique terme={t('pieces.fiche.dimensions')}>
                  <span data-testid="dimensions">{dimensions}</span>
                </Caracteristique>
              ) : null}
              {poids ? (
                <Caracteristique terme={t('pieces.fiche.poids')}>
                  <span data-testid="poids">{poids}</span>
                </Caracteristique>
              ) : null}
              {matieres ? (
                <Caracteristique terme={t('pieces.fiche.matieres')}>
                  <span data-testid="matieres">{matieres}</span>
                </Caracteristique>
              ) : null}
              {f.fragile ? <Caracteristique terme={t('pieces.fiche.fragile')}>{t('pieces.fiche.fragile_oui')}</Caracteristique> : null}
              {f.contact_alimentaire ? (
                <Caracteristique terme={t('pieces.fiche.usage')}>{t('pieces.fiche.contact_alimentaire', { context: vendeur })}</Caracteristique>
              ) : null}
            </dl>
          </section>

          <BlocAtelier atelier={f.atelier} />

          <div className="flex justify-center">
            <BoutonSignaler cibleType="piece" cibleId={f.id} libelle={f.titre} discret />
          </div>
        </div>
      </div>

      {origineOuverte && photo ? (
        <PhotoOrigine
          photo={photo}
          adresse={adresses[photo.origine] ?? ''}
          titre={f.titre}
          vendeur={vendeur}
          onFermer={() => {
            setOrigineOuverte(false)
            boutonOrigine.current?.focus()
          }}
        />
      ) : null}
    </article>
  )
}

/**
 * La photo d'origine (R2), telle que l'atelier l'a prise, sans recadrage ni retouche, dans
 * une fenêtre de la page : une data URL (démo) ne s'ouvre pas dans un nouvel onglet. Elle
 * se télécharge aussi.
 */
function PhotoOrigine({ photo, adresse, titre, vendeur, onFermer }: {
  photo: PhotoPublique
  adresse: string
  titre: string
  vendeur: ReturnType<typeof contexteVendeur>
  onFermer: () => void
}) {
  const { t, i18n } = useTranslation()
  const idTitre = useId()
  const dialogue = useRef<HTMLDialogElement>(null)
  const fermerBtn = useRef<HTMLButtonElement>(null)
  const natif = (d: HTMLDialogElement | null) => typeof d?.showModal === 'function'

  useEffect(() => {
    const d = dialogue.current
    if (!d) return
    if (natif(d)) {
      if (!d.open) d.showModal()
    } else {
      d.setAttribute('open', '')
    }
    fermerBtn.current?.focus()
  }, [])

  function fermer() {
    const d = dialogue.current
    if (d && natif(d) && d.open) d.close()
    else onFermer()
  }

  const extension = photo.type_mime.split('/')[1]?.replace('svg+xml', 'svg').replace('jpeg', 'jpg') ?? 'jpg'
  const nombre = (n: number) => new Intl.NumberFormat(i18n.language === 'ar' ? 'ar-MA' : 'fr-MA').format(n)
  return (
    <dialog
      ref={dialogue}
      aria-labelledby={idTitre}
      data-testid="fenetre-photo-origine"
      onClose={onFermer}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && !natif(dialogue.current)) onFermer()
      }}
      onClick={(e) => {
        if (e.target === dialogue.current) fermer()
      }}
      className="m-auto max-h-[94dvh] w-[min(100%-1rem,56rem)] overflow-y-auto rounded-3xl bg-chaux p-0 text-bois shadow-xl backdrop:bg-bois/80"
    >
      <Frise motif="chevrons" />
      <div className="grid gap-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <h2 id={idTitre} className="text-2xl">
            {t('pieces.fiche.origine_titre')}
          </h2>
          <button
            ref={fermerBtn}
            type="button"
            onClick={fermer}
            aria-label={t('actions.fermer')}
            className="-me-2 flex w-11 shrink-0 items-center justify-center rounded-lg text-2xl text-bois/75 hover:bg-bois/5"
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>
        <p className="text-sm text-bois/80">{t('pieces.fiche.origine_aide', { context: vendeur })}</p>
        <div className="overflow-hidden rounded-xl bg-bois/10">
          {adresse ? (
            <img
              src={adresse}
              alt={t('pieces.fiche.origine_alt', { titre })}
              width={photo.largeur_px}
              height={photo.hauteur_px}
              data-testid="photo-origine"
              className="h-auto max-h-[70dvh] w-full object-contain"
            />
          ) : (
            <p className="p-6 text-center text-bois/75">{t('pieces.fiche.origine_indisponible')}</p>
          )}
        </div>
        <p className="text-xs text-bois/75" dir="auto">
          {t('pieces.fiche.origine_taille', { largeur: nombre(photo.largeur_px), hauteur: nombre(photo.hauteur_px) })}
        </p>
        {adresse ? (
          <a href={adresse} download={`basmarket-${photo.id}.${extension}`} className="btn-secondaire">
            <span aria-hidden="true">⤓</span>
            {t('pieces.fiche.origine_telecharger')}
          </a>
        ) : null}
      </div>
    </dialog>
  )
}
