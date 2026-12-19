import { describe, expect, it } from 'vitest'
import { ErreurMetier } from '../../src/data/types'
import {
  nettoyerJpeg,
  nettoyerPng,
  nettoyerWebp,
  orientationExif,
  sansMetadonnees,
} from '../../src/features/pieces/console/metadonnees'

// Relecture de BM-04 : la photo « d'origine » montrée à l'acheteur (R2) gardait l'EXIF du
// téléphone, GPS compris (loi 09-08). Ces essais prennent de vraies petites images (faites par
// Chromium : JPEG avec JFIF et profil ICC, PNG, WebP étendu avec ICC), y ajoutent ce qu'un
// téléphone y met, et vérifient que la copie publique n'en garde rien, sans toucher à l'image.
const JPEG = '/9j/4AAQSkZJRgABAQAAAQABAAD/4gHYSUNDX1BST0ZJTEUAAQEAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADb/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/2wBDAQMEBAUEBQkFBQkUDQsNFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBT/wAARCAADAAQDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAb/xAAbEAABBQEBAAAAAAAAAAAAAAADAAECBBFBEv/EABUBAQEAAAAAAAAAAAAAAAAAAAcI/8QAGxEBAAIDAQEAAAAAAAAAAAAAAQIDABEhMUH/2gAMAwEAAhEDEQA/AJ2tWHTBEIY+Bx3I6793qIin+c5WSZzdr1X1cd664VQK6wIhoDgB4B8DP//Z'
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAQAAAADCAYAAAC09K7GAAAAMElEQVR4AVzIMQ0AMAhEUXI+mqrr3BUlOEAC1lghN7Dwk7d83K9F8U4RZAVLF5rfAAAA//88ssITAAAABklEQVQDAJy6DN8z5M79AAAAAElFTkSuQmCC'
const WEBP = 'UklGRkYCAABXRUJQVlA4WAoAAAAgAAAAAwAAAgAASUNDUMgBAAAAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADZWUDggWAAAAHACAJ0BKgQAAwAAwBIlsAJ0ugH4AIAA8oAJUAAA/uv1558MFM5kf/nD784jRvf/elq9jqsffXKwLffgzvwZ3/dH/7oIy09Kef/vzrp65mfvQD3oB/ggAAA='

const octets = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
const ascii = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0))
const joindre = (...m: Uint8Array[]) => {
  const r = new Uint8Array(m.reduce((n, x) => n + x.length, 0))
  let i = 0
  for (const x of m) {
    r.set(x, i)
    i += x.length
  }
  return r
}
function contient(o: Uint8Array, s: string): boolean {
  const a = ascii(s)
  outer: for (let i = 0; i + a.length <= o.length; i++) {
    for (let k = 0; k < a.length; k++) if (o[i + k] !== a[k]) continue outer
    return true
  }
  return false
}
const be16 = (n: number) => [(n >> 8) & 0xff, n & 0xff]
const be32 = (n: number) => [(n >>> 24) & 0xff, (n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff]
const le32 = (n: number) => [n & 0xff, (n >> 8) & 0xff, (n >> 16) & 0xff, (n >>> 24) & 0xff]
const segment = (marqueur: number, donnees: Uint8Array) =>
  joindre(new Uint8Array([0xff, marqueur, ...be16(donnees.length + 2)]), donnees)

/** Un EXIF de téléphone (TIFF gros-boutiste) : orientation, marque de l'appareil, position GPS. */
function exifTelephone(orientation: number): Uint8Array {
  const texte = ascii('TelephoneFictif GPS 34.0625N 4.9750W\0')
  const ifd = [
    ...be16(2),
    ...[0x01, 0x12, 0x00, 0x03, ...be32(1), ...be16(orientation), 0, 0], // Orientation
    ...[0x01, 0x0f, 0x00, 0x02, ...be32(texte.length), ...be32(8 + 2 + 24 + 4)], // Make -> texte
    ...be32(0),
  ]
  return joindre(ascii('Exif\0\0'), new Uint8Array([0x4d, 0x4d, 0x00, 0x2a, ...be32(8), ...ifd]), texte)
}
const XMP = joindre(ascii('http://ns.adobe.com/xap/1.0/\0'), ascii('<x:xmpmeta><exif:GPSLatitude>34,3.75N</exif:GPSLatitude></x:xmpmeta>'))

/** Le JPEG avec, juste après JFIF (APP0), ce qu'un téléphone ajoute : EXIF, XMP, commentaire. */
function jpegDeTelephone(orientation: number): { original: Uint8Array; telephone: Uint8Array } {
  const original = octets(JPEG)
  const finApp0 = 4 + ((original[4] << 8) | original[5])
  const telephone = joindre(
    original.subarray(0, finApp0),
    segment(0xe1, exifTelephone(orientation)),
    segment(0xe1, XMP),
    segment(0xed, ascii('Photoshop 3.0\0IPTC Fes medina')),
    segment(0xfe, ascii('Prise rue Talaa Kebira')),
    original.subarray(finApp0),
  )
  return { original, telephone }
}

function illisible(f: () => unknown) {
  try {
    f()
  } catch (e) {
    expect(e).toBeInstanceOf(ErreurMetier)
    expect((e as ErreurMetier).code).toBe('photo_illisible')
    return
  }
  throw new Error('aurait dû refuser le fichier')
}

describe('BM-04 relecture · photo publique sans métadonnées (R2, loi 09-08)', () => {
  it('JPEG : EXIF (GPS, appareil), XMP, IPTC et commentaire retirés ; profil ICC et image intacts', () => {
    const { original, telephone } = jpegDeTelephone(1)
    expect(contient(telephone, 'GPS 34.0625N')).toBe(true)
    const propre = nettoyerJpeg(telephone)
    for (const trace of ['TelephoneFictif', 'GPS', 'xmpmeta', 'IPTC', 'Talaa']) expect(contient(propre, trace), trace).toBe(false)
    // Orientation 1 : rien à remettre, on retrouve exactement le fichier de départ (ICC compris).
    expect(contient(propre, 'ICC_PROFILE')).toBe(true)
    expect(propre).toEqual(original)
    // Un fichier déjà propre ressort tel quel.
    expect(nettoyerJpeg(original)).toEqual(original)
  })

  it('JPEG : l’orientation du téléphone est gardée, seule, dans un petit EXIF', () => {
    const { original, telephone } = jpegDeTelephone(6)
    const propre = nettoyerJpeg(telephone)
    expect(contient(propre, 'GPS')).toBe(false)
    expect(contient(propre, 'TelephoneFictif')).toBe(false)
    const finApp0 = 4 + ((original[4] << 8) | original[5])
    // Juste après JFIF : un APP1 « Exif » qui ne dit que l'orientation.
    expect([propre[finApp0], propre[finApp0 + 1]]).toEqual([0xff, 0xe1])
    const longueur = (propre[finApp0 + 2] << 8) | propre[finApp0 + 3]
    expect(longueur).toBeLessThan(40)
    expect(orientationExif(propre.subarray(finApp0 + 4, finApp0 + 2 + longueur))).toBe(6)
    // Sans ce petit segment, c'est l'image de départ, octet pour octet.
    expect(joindre(propre.subarray(0, finApp0), propre.subarray(finApp0 + 2 + longueur))).toEqual(original)
  })

  it('JPEG : ce qui suit la fin de l’image (vidéo d’une photo animée, image MPF) est retiré ; un JPEG progressif garde tous ses balayages', () => {
    const { original, telephone } = jpegDeTelephone(1)
    expect([original[original.length - 2], original[original.length - 1]]).toEqual([0xff, 0xd9])
    // Une « photo animée » : une vidéo MP4 collée après l'image, avec sa position GPS (©xyz).
    const video = joindre(new Uint8Array(be32(32)), ascii('ftypmp42'), ascii('udta©xyz+34.0625-004.9750/'))
    const anime = joindre(telephone, video)
    const propre = nettoyerJpeg(anime)
    for (const trace of ['ftyp', '©xyz', '34.0625', 'TelephoneFictif']) expect(contient(propre, trace), trace).toBe(false)
    expect(propre).toEqual(original)

    // Progressif (fabriqué) : deux balayages séparés par une table et un commentaire, des octets
    // 0xFF 0x00 et un RST dans les données, des octets de remplissage avant EOI, puis une image ajoutée.
    const sos = segment(0xda, new Uint8Array([1, 1, 0, 0, 63, 0]))
    const dht = segment(0xc4, new Uint8Array([0x00, ...new Array(16).fill(0)]))
    // L'en-tête du vrai JPEG, segment par segment, jusqu'à son premier SOS.
    let k = 2
    while (original[k + 1] !== 0xda) k += 2 + ((original[k + 2] << 8) | original[k + 3])
    const tete = original.subarray(0, k)
    const progressif = (avecMeta: boolean) =>
      joindre(
        tete,
        sos,
        new Uint8Array([0x12, 0xff, 0x00, 0x34, 0xff, 0xd0, 0x56]),
        dht,
        ...(avecMeta ? [segment(0xfe, ascii('GPS 34.0625N entre deux balayages'))] : []),
        sos,
        new Uint8Array([0x78, 0xff, 0x00, 0x9a]),
        // Un octet de remplissage (0xFF) avant EOI : permis, il ne fait pas partie de l'image et n'est pas gardé.
        new Uint8Array(avecMeta ? [0xff, 0xff, 0xd9] : [0xff, 0xd9]),
        ...(avecMeta ? [new Uint8Array([0xff, 0xd8]), segment(0xe1, exifTelephone(1)), new Uint8Array([0xff, 0xd9])] : []),
      )
    const nettoye = nettoyerJpeg(progressif(true))
    expect(contient(nettoye, 'GPS')).toBe(false)
    expect(contient(nettoye, 'TelephoneFictif')).toBe(false)
    expect(nettoye).toEqual(progressif(false))
    // Coupé avant sa fin (pas d'EOI) : l'image lue est gardée, rien n'est ajouté.
    const coupe = progressif(false).subarray(0, progressif(false).length - 3)
    expect(nettoyerJpeg(coupe)).toEqual(coupe)
  })

  it('JPEG abîmé ou qui n’en est pas un : refusé plutôt que publié avec ses métadonnées', () => {
    const { telephone } = jpegDeTelephone(6)
    illisible(() => nettoyerJpeg(telephone.subarray(0, 60))) // coupé au milieu de l'EXIF
    illisible(() => nettoyerJpeg(octets(PNG)))
    illisible(() => nettoyerJpeg(new Uint8Array([0xff, 0xd8, 0xff, 0xe1, 0xff, 0xff, 0x00])))
    illisible(() => nettoyerJpeg(new Uint8Array([0xff, 0xd8, 0x12, 0x34])))
  })

  it('PNG : tEXt, iTXt, zTXt, eXIf et tIME retirés ; le reste identique', () => {
    const original = octets(PNG)
    const morceau = (type: string, donnees: Uint8Array) =>
      joindre(new Uint8Array(be32(donnees.length)), ascii(type), donnees, new Uint8Array(4)) // CRC non relu
    const finIhdr = 8 + 12 + 13
    const telephone = joindre(
      original.subarray(0, finIhdr),
      morceau('tEXt', ascii('Comment\0GPS 34.0625N')),
      morceau('eXIf', exifTelephone(6).subarray(6)),
      morceau('tIME', new Uint8Array([0x07, 0xea, 12, 18, 10, 0, 0])),
      morceau('zTXt', ascii('Author\0\0xx')),
      original.subarray(finIhdr, original.length - 12),
      morceau('iTXt', ascii('XML:com.adobe.xmp\0\0\0\0\0<x:xmpmeta/>')),
      original.subarray(original.length - 12),
    )
    const propre = nettoyerPng(telephone)
    for (const trace of ['GPS', 'TelephoneFictif', 'xmpmeta', 'Author', 'tIME']) expect(contient(propre, trace), trace).toBe(false)
    expect(propre).toEqual(original)
    illisible(() => nettoyerPng(telephone.subarray(0, 50)))
    illisible(() => nettoyerPng(octets(JPEG)))
  })

  it('WebP : morceaux EXIF et XMP retirés, leurs drapeaux effacés, taille RIFF recalculée', () => {
    const original = octets(WEBP)
    expect(String.fromCharCode(...original.subarray(12, 16))).toBe('VP8X')
    const morceau = (type: string, donnees: Uint8Array) =>
      joindre(ascii(type), new Uint8Array(le32(donnees.length)), donnees, new Uint8Array(donnees.length % 2))
    const corps = joindre(original.subarray(12), morceau('EXIF', exifTelephone(6).subarray(6)), morceau('XMP ', ascii('<x:xmpmeta>GPS</x:xmpmeta>')))
    const telephone = joindre(ascii('RIFF'), new Uint8Array(le32(corps.length + 4)), ascii('WEBP'), corps)
    telephone[12 + 8] |= 0x08 | 0x04 // VP8X annonce EXIF et XMP
    const propre = nettoyerWebp(telephone)
    for (const trace of ['GPS', 'TelephoneFictif', 'xmpmeta', 'EXIF', 'XMP ']) expect(contient(propre, trace), trace).toBe(false)
    expect(propre[12 + 8] & 0x0c).toBe(0)
    expect(propre).toEqual(original)
    illisible(() => nettoyerWebp(ascii('RIFF\x10\0\0\0WEBPVP8X\xff\0\0\0')))
    illisible(() => nettoyerWebp(octets(PNG)))
  })

  it('sansMetadonnees rend un nouveau fichier du même type, sans toucher à l’original', async () => {
    const { original, telephone } = jpegDeTelephone(1)
    const fichier = new Blob([telephone.slice().buffer], { type: 'image/jpeg' })
    const copie = await sansMetadonnees(fichier, 'image/jpeg')
    expect(copie.type).toBe('image/jpeg')
    expect(new Uint8Array(await copie.arrayBuffer())).toEqual(original)
    expect(new Uint8Array(await fichier.arrayBuffer())).toEqual(telephone)
  })
})
