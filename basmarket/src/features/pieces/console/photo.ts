import { ErreurMetier, type Backend } from '../../../data/types'
import type { PieceConsole, VuePhoto } from '../types'
import { sansMetadonnees } from './metadonnees'

/**
 * Photos d'une pièce, depuis la console : l'original est déposé tel quel
 * (R2 : jamais retouché, jamais remplacé), avec sa copie publique sans
 * métadonnées (mêmes pixels, sans GPS ni appareil : c'est elle que voit
 * l'acheteur), une copie optimisée (1600 px au plus, WebP) et une vignette
 * (480 px, pour les listes), faites dans le navigateur, sans service
 * extérieur. Les quatre partent dans le bucket
 * « pieces » par l'adaptateur de stockage (BM-01), puis la base enregistre la
 * photo (console_ajouter_photo), qui vérifie chemins, format, poids et fichiers.
 */
export const TYPES_PHOTO = ['image/jpeg', 'image/png', 'image/webp'] as const
export type TypePhoto = (typeof TYPES_PHOTO)[number]
/** 20 Mo : la limite du bucket et de console_ajouter_photo. */
export const POIDS_MAX_OCTETS = 20_000_000
export const COTE_OPTIMISEE = 1600
export const COTE_VIGNETTE = 480
export const PHOTOS_MAX = 4

const EXTENSIONS: Record<TypePhoto, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }

/**
 * Premier contrôle d'un fichier choisi, avant tout travail : le code d'une
 * erreur métier (erreurs.<code>), ou null s'il peut être préparé.
 * HEIC (photos d'iPhone réglé en « haute efficacité ») : refusé avec un
 * message qui dit comment faire, plutôt qu'un échec obscur au décodage.
 */
export function controlerFichier(f: { name: string; type: string; size: number }): string | null {
  const nom = f.name.toLowerCase()
  if (/image\/hei[cf]/.test(f.type) || /\.hei[cf]$/.test(nom)) return 'photo_heic'
  if (!(TYPES_PHOTO as readonly string[]).includes(f.type)) return 'photo_format_invalide'
  if (f.size <= 0) return 'photo_illisible'
  if (f.size > POIDS_MAX_OCTETS) return 'photo_trop_lourde'
  return null
}

export interface Copie {
  blob: Blob
  extension: 'webp' | 'jpg'
}

export interface PhotoPreparee {
  type_mime: TypePhoto
  extension: string
  largeur_px: number
  hauteur_px: number
  poids_octets: number
  origine: Blob
  /** L'original sans ses métadonnées (GPS, appareil, dates) : les mêmes octets d'image. */
  originePublique: Blob
  optimisee: Copie
  vignette: Copie
}

function versBlob(canvas: HTMLCanvasElement, type: string, qualite: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, qualite))
}

/**
 * Réduit une image (jamais agrandie) en WebP ; si le navigateur ne sait pas
 * écrire du WebP (ancien Safari), en JPEG. Fond blanc sous la transparence.
 */
export async function reduire(image: ImageBitmap, cote: number, qualite: number): Promise<Copie> {
  const echelle = Math.min(1, cote / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(image.width * echelle))
  canvas.height = Math.max(1, Math.round(image.height * echelle))
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new ErreurMetier('photo_illisible')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
  const webp = await versBlob(canvas, 'image/webp', qualite)
  if (webp && webp.type === 'image/webp') return { blob: webp, extension: 'webp' }
  const jpeg = await versBlob(canvas, 'image/jpeg', qualite)
  if (!jpeg) throw new ErreurMetier('photo_illisible')
  return { blob: jpeg, extension: 'jpg' }
}

/** Lit la photo (orientation de l'appareil appliquée) et fait ses deux copies. */
export async function preparerPhoto(f: File): Promise<PhotoPreparee> {
  const code = controlerFichier(f)
  if (code) throw new ErreurMetier(code)
  let image: ImageBitmap
  try {
    image = await createImageBitmap(f, { imageOrientation: 'from-image' })
  } catch {
    throw new ErreurMetier('photo_illisible')
  }
  try {
    const type = f.type as TypePhoto
    return {
      type_mime: type,
      extension: EXTENSIONS[type],
      largeur_px: image.width,
      hauteur_px: image.height,
      poids_octets: f.size,
      origine: f,
      originePublique: await sansMetadonnees(f, type),
      optimisee: await reduire(image, COTE_OPTIMISEE, 0.82),
      vignette: await reduire(image, COTE_VIGNETTE, 0.78),
    }
  } finally {
    image.close()
  }
}

/** Identifiant d'une nouvelle photo (UUID v4), aussi hors contexte sécurisé. */
export function nouvelId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const o = crypto.getRandomValues(new Uint8Array(16))
  o[6] = (o[6] & 0x0f) | 0x40
  o[8] = (o[8] & 0x3f) | 0x80
  const h = Array.from(o, (x) => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

/**
 * Dépose les trois fichiers puis enregistre la photo. Si la pièce a changé
 * entre-temps (piece_modifiee : quelqu'un d'autre a rangé une photo), les
 * fichiers déjà déposés servent tels quels : on relit la pièce et on
 * réessaie une fois l'enregistrement (ajouter une photo ne contredit rien).
 */
export async function deposerPhoto(
  backend: Backend,
  piece: PieceConsole,
  p: PhotoPreparee,
  vue: VuePhoto,
  etape: (e: 'envoi' | 'enregistrement') => void = () => {},
): Promise<PieceConsole> {
  const id = nouvelId()
  const base = `${piece.id}/${id}/`
  const chemins = {
    origine: `${base}origine.${p.extension}`,
    originePublique: `${base}origine-publique.${p.extension}`,
    optimisee: `${base}optimisee.${p.optimisee.extension}`,
    vignette: `${base}vignette.${p.vignette.extension}`,
  }
  etape('envoi')
  await backend.stockage.deposer('pieces', chemins.origine, p.origine)
  await backend.stockage.deposer('pieces', chemins.originePublique, p.originePublique)
  await backend.stockage.deposer('pieces', chemins.optimisee, p.optimisee.blob)
  await backend.stockage.deposer('pieces', chemins.vignette, p.vignette.blob)
  etape('enregistrement')
  const photo = {
    id,
    vue,
    chemin_origine: chemins.origine,
    chemin_origine_publique: chemins.originePublique,
    chemin_optimisee: chemins.optimisee,
    chemin_vignette: chemins.vignette,
    type_mime: p.type_mime,
    largeur_px: p.largeur_px,
    hauteur_px: p.hauteur_px,
    poids_octets: p.poids_octets,
  }
  try {
    return await backend.rpc<PieceConsole>('console_ajouter_photo', {
      p_piece_id: piece.id,
      p_photo: photo,
      p_modifiee_le: piece.modifie_le,
    })
  } catch (e) {
    if (!(e instanceof ErreurMetier) || e.code !== 'piece_modifiee') throw e
    const fraiche = await backend.rpc<PieceConsole>('console_piece', { p_piece_id: piece.id })
    return backend.rpc<PieceConsole>('console_ajouter_photo', {
      p_piece_id: piece.id,
      p_photo: photo,
      p_modifiee_le: fraiche.modifie_le,
    })
  }
}
