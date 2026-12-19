import { locale } from '../console/format'
import type { Matiere } from './types'

/** Mise en forme de la vitrine et des fiches : dimensions, poids, matières, souks. */

function nombre(n: number, langue: string, decimales = 1): string {
  return new Intl.NumberFormat(locale(langue), { maximumFractionDigits: decimales }).format(n)
}

/**
 * Dimensions en centimètres (la base les garde en millimètres) : « 60 × 60 × 3 cm »,
 * « 300 × 200 cm » pour un tapis (sans hauteur), « 3,5 cm » pour une seule mesure.
 * Les signes × sont collés aux nombres (espaces insécables) : la mesure ne se coupe pas.
 * null si aucune dimension n'est renseignée (elles sont facultatives en V1).
 */
export function formaterDimensions(
  d: { longueur_mm: number | null; largeur_mm: number | null; hauteur_mm: number | null },
  langue: string,
): string | null {
  const mesures = [d.longueur_mm, d.largeur_mm, d.hauteur_mm].filter((x): x is number => typeof x === 'number' && x > 0)
  if (mesures.length === 0) return null
  const cm = mesures.map((mm) => mm / 10)
  const derniere = new Intl.NumberFormat(locale(langue), { style: 'unit', unit: 'centimeter', maximumFractionDigits: 1 }).format(
    cm[cm.length - 1],
  )
  return [...cm.slice(0, -1).map((x) => nombre(x, langue)), derniere].join('\u00a0×\u00a0')
}

/** Poids : « 650 g » sous le kilo, sinon « 2,4 kg » ; null si non renseigné. */
export function formaterPoids(g: number | null, langue: string): string | null {
  if (typeof g !== 'number' || g <= 0) return null
  if (g < 1000) return new Intl.NumberFormat(locale(langue), { style: 'unit', unit: 'gram' }).format(g)
  return new Intl.NumberFormat(locale(langue), { style: 'unit', unit: 'kilogram', maximumFractionDigits: g < 10000 ? 1 : 0 }).format(
    g / 1000,
  )
}

/** « Cuivre, laiton et verre » (« et » de la langue) ; en amazigh, une simple liste. */
export function listeLisible(elements: string[], langue: string): string {
  if (elements.length === 0) return ''
  // En français, en anglais et en espagnol, seul le premier mot de la liste garde sa
  // majuscule (« Cuivre, laiton et verre », pas « Cuivre, Laiton et Verre ») ; l'arabe et
  // le tifinagh n'ont pas de majuscules.
  const morceaux = langue === 'fr' || langue === 'en' || langue === 'es' ? elements.map((e, i) => (i === 0 ? e : minusculeInitiale(e, langue))) : elements
  if (langue === 'zgh') return morceaux.join(', ')
  return new Intl.ListFormat(locale(langue), { type: 'conjunction' }).format(morceaux)
}

function minusculeInitiale(mot: string, langue: string): string {
  return mot.charAt(0).toLocaleLowerCase(locale(langue)) + mot.slice(1)
}

/** Les noms des matières dans la langue (textes pieces.matieres.<code>, identiques à la table matieres). */
export function nomsMatieres(codes: readonly Matiere[], t: (cle: string) => string): string[] {
  return codes.map((c) => t(`pieces.matieres.${c}`))
}

/**
 * Noms arabes des souks de Fès (les souks gardent leur nom propre en français, anglais,
 * espagnol et amazigh, où ils s'écrivent comme sur les plaques de la médina).
 */
const SOUKS_AR: Record<string, string> = {
  seffarine: 'الصفارين',
  chouara: 'الشوارة',
  attarine: 'العطارين',
  nejjarine: 'النجارين',
  'ain allou': 'عين علو',
  'ain nokbi': 'عين النقبي',
  'kissariat al kifah': 'قيسارية الكفاح',
  'souk el henna': 'سوق الحناء',
  'souk sagha': 'سوق الصاغة',
  'talaa kebira': 'الطالعة الكبيرة',
  'talaa sghira': 'الطالعة الصغيرة',
  'bab boujloud': 'باب بوجلود',
  rcif: 'الرصيف',
  'fes jdid': 'فاس الجديد',
  fes: 'فاس',
}

function cleSouk(souk: string): string {
  return souk
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Le nom d'un souk dans la langue : en arabe quand il est connu, sinon tel qu'il est écrit. */
export function nomSouk(souk: string, langue: string): string {
  if (langue === 'ar') return SOUKS_AR[cleSouk(souk)] ?? souk
  return souk
}

/** « décembre 2026 » : depuis quand l'atelier est vérifié. */
export function moisAnnee(iso: string, langue: string): string {
  return new Intl.DateTimeFormat(locale(langue), { month: 'long', year: 'numeric' }).format(new Date(iso))
}
