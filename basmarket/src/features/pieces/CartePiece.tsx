import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Arche } from '../../components/Arche'
import { formaterDh } from '../../lib/argent'
import { formaterJours } from '../console/format'
import { direction } from '../../i18n'
import { nomSouk } from './format'
import type { CartePiece as Carte } from './types'

/**
 * Une pièce dans la vitrine : sa photo dans une arche, son titre (dans la langue de
 * l'acheteur quand une traduction validée existe), son prix, son atelier et son souk.
 * Toute la carte se touche, mais le lien ne porte que le titre (lecteurs d'écran).
 */
export function CartePiece({ piece: p, adresse, prioritaire = false }: { piece: Carte; adresse?: string; prioritaire?: boolean }) {
  const { t, i18n } = useTranslation()
  const L = i18n.language
  const souk = p.vendeur.souk ? nomSouk(p.vendeur.souk, L) : ''
  return (
    <li data-testid="carte-piece" data-piece={p.id} className="group relative flex flex-col">
      <Arche className="shadow-sm ring-1 ring-bois/10 transition group-hover:shadow-md">
        {adresse ? (
          <img
            src={adresse}
            alt=""
            width={300}
            height={400}
            loading={prioritaire ? 'eager' : 'lazy'}
            fetchPriority={prioritaire ? 'high' : 'auto'}
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-[1.02] motion-reduce:transition-none"
          />
        ) : null}
        {p.mode_vente === 'sur_commande' ? (
          <span className="etiquette absolute start-2 bottom-2 bg-fes text-chaux shadow-sm">{t('pieces.carte.sur_commande')}</span>
        ) : p.etat === 'occasion' ? (
          <span className="etiquette absolute start-2 bottom-2 bg-bois text-chaux shadow-sm">{t('pieces.etats.occasion')}</span>
        ) : null}
      </Arche>
      <div className="mt-2 flex flex-1 flex-col gap-0.5 px-0.5">
        <h2 lang={p.langue} dir={direction(p.langue)} className="line-clamp-2 font-texte text-[0.95rem] leading-snug font-medium text-bois">
          <Link
            to={`/piece/${p.id}`}
            className="after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-offset-2 focus-visible:after:outline-safran"
          >
            {p.titre}
          </Link>
        </h2>
        <p className="prix text-lg leading-tight">{formaterDh(p.prix_centimes, L)}</p>
        {/* L'atelier puis le souk, chacun sur sa ligne : le souk ne disparaît plus derrière « … ». */}
        <p className="line-clamp-2 text-xs break-words text-bois/75" data-testid="carte-atelier">
          <bdi>{p.vendeur.nom_atelier}</bdi>
        </p>
        {souk ? (
          <p className="text-xs text-bois/75" data-testid="carte-souk">
            <bdi>{souk}</bdi>
          </p>
        ) : null}
        {p.mode_vente === 'sur_commande' && p.delai_jours ? (
          <p className="text-xs text-fes">{t('pieces.carte.delai', { delai: formaterJours(p.delai_jours, L) })}</p>
        ) : null}
      </div>
    </li>
  )
}

/** Place d'une carte pendant le premier chargement (réseau lent) : l'arche vide, sans texte. */
export function CarteFantome() {
  return (
    <li aria-hidden="true" className="flex flex-col">
      <div className="arche aspect-[3/4] bg-chaux-fonce motion-safe:animate-pulse" />
      <div className="mt-2 h-4 w-4/5 rounded bg-chaux-fonce motion-safe:animate-pulse" />
      <div className="mt-1.5 h-4 w-2/5 rounded bg-chaux-fonce motion-safe:animate-pulse" />
    </li>
  )
}
