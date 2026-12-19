import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Chargement } from '../../components/Chargement'
import { Erreur } from '../../components/Erreur'
import { EtatVide } from '../../components/EtatVide'
import { Zellige } from '../../components/Zellige'
import { useRpc } from '../../lib/useRpc'
import { initiale } from '../console/format'
import { Interrupteur } from '../interrupteurs/Interrupteurs'
import { BoutonSignaler } from '../signalements/BoutonSignaler'
import { BadgeVerifie, MetierSouk, RetourMedina } from './atelier'
import { contexteVendeur, libelleCommander, nomPersonne } from './libelles'
import { CartePiece } from './CartePiece'
import { useTitreOnglet } from './useTitreOnglet'
import { moisAnnee } from './format'
import { useAdressesPhotos } from './usePhotos'
import type { PageAtelierVitrine } from './types'

/** Page d'un atelier (/atelier/:id) : derrière l'interrupteur « vitrine ». */
export default function PageAtelier() {
  const { t } = useTranslation()
  return (
    <Interrupteur nom="vitrine" sinon={<EtatVide icone="🕌" titre={t('pages.medina.vide')} titrePage />}>
      <Atelier />
    </Interrupteur>
  )
}

/**
 * L'atelier d'abord (le maâlem s'il accepte d'être nommé, son métier, son souk), puis
 * « Commander à cet atelier » : ses pièces, celles « sur commande » en tête.
 */
function Atelier() {
  const { id = '' } = useParams()
  const { t, i18n } = useTranslation()
  const L = i18n.language
  const { donnees: d, erreur, recharger } = useRpc<PageAtelierVitrine>('vitrine_atelier', { p_vendeur_id: id, p_langue: L })
  const adresses = useAdressesPhotos(d?.pieces.map((p) => p.photo?.optimisee) ?? [])
  useTitreOnglet(d?.atelier.nom_atelier ?? (erreur?.code === 'atelier_introuvable' ? t('pieces.atelier.introuvable') : null))

  // Un atelier qui n'est plus visible : « introuvable », même si une réponse précédente est encore là.
  if (erreur && (!d || erreur.code === 'atelier_introuvable')) {
    return (
      <section className="px-4 pt-4">
        <RetourMedina />
        {erreur.code === 'atelier_introuvable' ? (
          <EtatVide icone="🏺" titre={t('pieces.atelier.introuvable')} titrePage>
            <Link to="/" className="btn-principal">
              {t('pieces.fiche.voir_vitrine')}
            </Link>
          </EtatVide>
        ) : (
          <Erreur erreur={erreur} onReessayer={() => void recharger()} />
        )}
      </section>
    )
  }
  if (!d) return <Chargement />
  const a = d.atelier
  const personne = nomPersonne(a, t)
  const commander = libelleCommander(a, t)
  const surCommande = d.pieces.some((p) => p.mode_vente === 'sur_commande')

  return (
    <article className="px-4 pt-3 pb-6" data-testid="page-atelier" data-atelier={a.id}>
      <RetourMedina />
      <header className="carte mt-2 flex flex-col items-center gap-2 text-center">
        <div className="relative grid h-28 w-28 place-items-center">
          <Zellige motif="medaillon-table" className="absolute inset-0" />
          <span aria-hidden="true" className="relative font-titre text-4xl text-bois">
            {initiale(a.nom_atelier)}
          </span>
        </div>
        <BadgeVerifie type={a.type} />
        <h1 className="text-3xl break-words md:text-4xl">
          <bdi>{a.nom_atelier}</bdi>
        </h1>
        {personne ? (
          <p data-testid="nom-maalem" className="font-calli text-xl text-zellige-fonce">
            <bdi>{personne}</bdi>
          </p>
        ) : null}
        <MetierSouk atelier={a} className="text-bois/80" />
        {a.depuis ? <p className="text-sm text-bois/75">{t('pieces.atelier.depuis', { quand: moisAnnee(a.depuis, L) })}</p> : null}
        {commander && d.pieces.length > 0 ? (
          <a href="#pieces-atelier" className="btn-principal mt-2 w-full max-w-xs" data-testid="commander-atelier">
            {commander}
          </a>
        ) : null}
      </header>

      <section id="pieces-atelier" aria-labelledby="titre-pieces-atelier" className="mt-6 scroll-mt-20">
        <h2 id="titre-pieces-atelier" className="text-2xl">
          {commander && d.pieces.length > 0 ? commander : t('pieces.atelier.ses_pieces')}
        </h2>
        {commander && surCommande ? (
          <p className="mt-1 mb-3 text-bois/80">{t('pieces.atelier.sur_commande_d_abord', { context: contexteVendeur(a.type) })}</p>
        ) : null}
        {d.pieces.length === 0 ? (
          <EtatVide icone="🏺" titre={t('pieces.atelier.aucune_piece')} />
        ) : (
          <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3" data-testid="pieces-atelier">
            {d.pieces.map((p, i) => (
              <CartePiece key={p.id} piece={p} adresse={p.photo ? adresses[p.photo.optimisee] : undefined} prioritaire={i < 2} />
            ))}
          </ul>
        )}
      </section>

      <div className="mt-6 flex justify-center">
        <BoutonSignaler cibleType="vendeur" cibleId={a.id} libelle={a.nom_atelier} discret />
      </div>
    </article>
  )
}
