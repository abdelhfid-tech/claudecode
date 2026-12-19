/**
 * Copie publique d'une photo d'origine (R2, loi 09-08) : les mêmes octets
 * d'image, sans réencodage (pixels identiques), mais sans les métadonnées qui
 * disent où et avec quoi la photo a été prise (EXIF avec GPS, XMP, IPTC,
 * commentaires, dates). L'original intact reste gardé pour l'équipe.
 *
 * - JPEG : les segments APP1 (EXIF, XMP), APP3 à APP13, APP15 et COM sont
 *   retirés ; JFIF (APP0), profil de couleur (APP2 « ICC_PROFILE »), Adobe
 *   (APP14) et tout ce qui décrit l'image sont gardés. L'orientation de
 *   l'appareil, seule donnée EXIF utile à l'affichage, est remise dans un
 *   petit EXIF qui ne contient qu'elle. Tout ce qui suit la fin de l'image
 *   (EOI) est aussi retiré : la vidéo d'une « photo animée » ou les images
 *   ajoutées par le téléphone (MPF), qui ont leurs propres métadonnées.
 * - PNG : les morceaux tEXt, zTXt, iTXt, eXIf et tIME sont retirés.
 * - WebP : les morceaux EXIF et XMP sont retirés, et leurs drapeaux effacés.
 * Un fichier qui ne se lit pas comme attendu est refusé (photo_illisible)
 * plutôt que publié avec ses métadonnées.
 */
import { ErreurMetier } from '../../../data/types'

export type TypeImage = 'image/jpeg' | 'image/png' | 'image/webp'

function illisible(): never {
  throw new ErreurMetier('photo_illisible')
}

function lire16(o: Uint8Array, i: number, petit: boolean): number {
  return petit ? o[i] | (o[i + 1] << 8) : (o[i] << 8) | o[i + 1]
}

function lire32(o: Uint8Array, i: number, petit: boolean): number {
  return petit
    ? (o[i] | (o[i + 1] << 8) | (o[i + 2] << 16) | (o[i + 3] << 24)) >>> 0
    : ((o[i] << 24) | (o[i + 1] << 16) | (o[i + 2] << 8) | o[i + 3]) >>> 0
}

function concatener(morceaux: Uint8Array[]): Uint8Array {
  const total = morceaux.reduce((n, m) => n + m.length, 0)
  const r = new Uint8Array(total)
  let i = 0
  for (const m of morceaux) {
    r.set(m, i)
    i += m.length
  }
  return r
}

const EXIF = [0x45, 0x78, 0x69, 0x66, 0x00, 0x00] // « Exif\0\0 »

/** L'orientation (1 à 8) d'un segment APP1 EXIF, ou null. */
export function orientationExif(segment: Uint8Array): number | null {
  if (segment.length < 14 || EXIF.some((b, i) => segment[i] !== b)) return null
  const t = 6 // début de l'en-tête TIFF
  const petit = segment[t] === 0x49 && segment[t + 1] === 0x49
  if (!petit && !(segment[t] === 0x4d && segment[t + 1] === 0x4d)) return null
  const ifd = t + lire32(segment, t + 4, petit)
  if (ifd + 2 > segment.length) return null
  const n = lire16(segment, ifd, petit)
  for (let k = 0; k < n; k++) {
    const e = ifd + 2 + k * 12
    if (e + 12 > segment.length) return null
    if (lire16(segment, e, petit) === 0x0112) {
      const v = lire16(segment, e + 8, petit)
      return v >= 1 && v <= 8 ? v : null
    }
  }
  return null
}

/** Un segment APP1 qui ne contient que l'orientation (TIFF petit-boutiste, une entrée). */
export function exifOrientation(orientation: number): Uint8Array {
  const corps = [
    ...EXIF,
    0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00, // en-tête TIFF, IFD0 à l'octet 8
    0x01, 0x00, // une entrée
    0x12, 0x01, 0x03, 0x00, 0x01, 0x00, 0x00, 0x00, orientation, 0x00, 0x00, 0x00, // Orientation, SHORT, 1
    0x00, 0x00, 0x00, 0x00, // pas d'IFD suivant
  ]
  const longueur = corps.length + 2
  return new Uint8Array([0xff, 0xe1, longueur >> 8, longueur & 0xff, ...corps])
}

const ICC = [0x49, 0x43, 0x43, 0x5f, 0x50, 0x52, 0x4f, 0x46, 0x49, 0x4c, 0x45, 0x00] // « ICC_PROFILE\0 »

export function nettoyerJpeg(o: Uint8Array): Uint8Array {
  if (o.length < 4 || o[0] !== 0xff || o[1] !== 0xd8) illisible()
  const garde: Uint8Array[] = [o.subarray(0, 2)]
  let orientation: number | null = null
  let i = 2
  let apresApp0 = 0 // où remettre l'orientation : après JFIF s'il est là
  for (;;) {
    if (i + 2 > o.length) illisible()
    if (o[i] !== 0xff) illisible()
    const marqueur = o[i + 1]
    if (marqueur === 0xff) {
      i += 1 // octet de remplissage
      continue
    }
    if (marqueur === 0xd9) {
      garde.push(o.subarray(i, i + 2))
      break
    }
    if ((marqueur >= 0xd0 && marqueur <= 0xd7) || marqueur === 0x01) {
      garde.push(o.subarray(i, i + 2))
      i += 2
      continue
    }
    if (i + 4 > o.length) illisible()
    const longueur = (o[i + 2] << 8) | o[i + 3]
    if (longueur < 2 || i + 2 + longueur > o.length) illisible()
    const segment = o.subarray(i, i + 2 + longueur)
    const donnees = segment.subarray(4)
    if (marqueur === 0xda) {
      // Un balayage (scan) : son en-tête, puis les données de l'image, gardées
      // telles quelles jusqu'au marqueur suivant (un JPEG progressif en a
      // plusieurs, séparés par des tables). Dans ces données, 0xFF n'est suivi
      // que de 0x00 (octet de bourrage) ou d'un marqueur de reprise RST0 à RST7.
      garde.push(segment)
      i += 2 + longueur
      const debut = i
      while (i < o.length && !(o[i] === 0xff && i + 1 < o.length && o[i + 1] !== 0x00 && !(o[i + 1] >= 0xd0 && o[i + 1] <= 0xd7))) i++
      garde.push(o.subarray(debut, i))
      // Fichier coupé avant sa fin (EOI) : l'image lue jusque-là est gardée.
      if (i >= o.length) break
      continue
    }
    const metadonnee =
      marqueur === 0xe1 ||
      (marqueur >= 0xe3 && marqueur <= 0xed) ||
      marqueur === 0xef ||
      marqueur === 0xfe ||
      (marqueur === 0xe2 && ICC.some((b, k) => donnees[k] !== b))
    if (marqueur === 0xe1 && orientation === null) orientation = orientationExif(donnees)
    if (!metadonnee) {
      garde.push(segment)
      if (marqueur === 0xe0 && garde.length === 2) apresApp0 = 1
    }
    i += 2 + longueur
  }
  if (orientation !== null && orientation !== 1) garde.splice(1 + apresApp0, 0, exifOrientation(orientation))
  return concatener(garde)
}

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
const MORCEAUX_PNG_RETIRES = new Set(['tEXt', 'zTXt', 'iTXt', 'eXIf', 'tIME'])

export function nettoyerPng(o: Uint8Array): Uint8Array {
  if (o.length < 8 || PNG.some((b, i) => o[i] !== b)) illisible()
  const garde: Uint8Array[] = [o.subarray(0, 8)]
  let i = 8
  for (;;) {
    if (i + 12 > o.length) illisible()
    const longueur = lire32(o, i, false)
    const type = String.fromCharCode(o[i + 4], o[i + 5], o[i + 6], o[i + 7])
    const fin = i + 12 + longueur
    if (fin > o.length) illisible()
    if (!MORCEAUX_PNG_RETIRES.has(type)) garde.push(o.subarray(i, fin))
    i = fin
    if (type === 'IEND') break
  }
  return concatener(garde)
}

export function nettoyerWebp(o: Uint8Array): Uint8Array {
  const texte = (i: number) => String.fromCharCode(o[i], o[i + 1], o[i + 2], o[i + 3])
  if (o.length < 12 || texte(0) !== 'RIFF' || texte(8) !== 'WEBP') illisible()
  const fin = Math.min(o.length, 8 + lire32(o, 4, true))
  const garde: Uint8Array[] = []
  let i = 12
  while (i + 8 <= fin) {
    const type = texte(i)
    const taille = lire32(o, i + 4, true)
    const suivant = i + 8 + taille + (taille % 2)
    if (i + 8 + taille > fin) illisible()
    if (type === 'VP8X') {
      const copie = o.slice(i, Math.min(suivant, fin))
      copie[8] &= ~(0x08 | 0x04) // drapeaux EXIF et XMP
      garde.push(copie)
    } else if (type !== 'EXIF' && type !== 'XMP ') {
      garde.push(o.subarray(i, Math.min(suivant, fin)))
    }
    i = suivant
  }
  const corps = concatener(garde)
  const entete = new Uint8Array(12)
  entete.set(o.subarray(0, 12))
  const taille = corps.length + 4
  entete[4] = taille & 0xff
  entete[5] = (taille >> 8) & 0xff
  entete[6] = (taille >> 16) & 0xff
  entete[7] = (taille >>> 24) & 0xff
  return concatener([entete, corps])
}

export function nettoyer(o: Uint8Array, type: TypeImage): Uint8Array {
  if (type === 'image/jpeg') return nettoyerJpeg(o)
  if (type === 'image/png') return nettoyerPng(o)
  return nettoyerWebp(o)
}

/** La copie sans métadonnées d'une photo d'origine (un nouveau fichier, l'original n'est pas touché). */
export async function sansMetadonnees(f: Blob, type: TypeImage): Promise<Blob> {
  const octets = new Uint8Array(await f.arrayBuffer())
  const propre = nettoyer(octets, type)
  return new Blob([propre.slice().buffer], { type })
}
