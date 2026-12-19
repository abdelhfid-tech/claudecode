import { describe, expect, it } from 'vitest'
import { controlerFichier, POIDS_MAX_OCTETS } from '../../src/features/pieces/console/photo'
import { BORNES, cmEnMm, lireEntier, lireSaisie, mmEnSaisie, rangerMatieres, saisieVide, type Saisie } from '../../src/features/pieces/console/saisie'
import { formaterDimensions, formaterPoids, listeLisible, nomSouk } from '../../src/features/pieces/format'

// Saisie d'une pièce dans la console : ce que l'équipe tape (virgules, chiffres
// arabes, espaces) doit être compris, et les mêmes bornes que le serveur sont
// dites sous le champ avant l'envoi. Le serveur refait chaque contrôle
// (tests/db/bm04-pieces.test.ts).

const sansEspaces = (s: string | null) => (s ?? '').replace(/[\u00a0\u202f]/g, ' ')

function saisie(patch: Partial<Saisie> = {}): Saisie {
  return { ...saisieVide(), categorie: 'cuivre_laiton', titre: 'Plateau en cuivre', prix: '450', ...patch }
}

describe('BM-04 · saisie des dimensions et du poids', () => {
  it.each([
    ['60', 600],
    ['22,5', 225],
    ['22.5', 225],
    ['٣٫٥', 35],
    ['٢٢,٥', 225],
    [' 1 000 ', 10000],
    ['0,1', 1],
  ])('« %s » cm donne %i mm', (tape, mm) => {
    expect(cmEnMm(tape)).toBe(mm)
  })

  it.each(['0,05', '-5', '2,5,0', '1e3', 'abc', '', '22,55', '1234567'])('« %s » cm est illisible', (tape) => {
    expect(cmEnMm(tape)).toBeNull()
  })

  it.each([
    ['123', 123],
    ['١٢٣', 123],
    ['1 250', 1250],
    ['1\u00a0250', 1250],
    ['0', 0],
  ])('« %s » se lit %i', (tape, n) => {
    expect(lireEntier(tape)).toBe(n)
  })

  it.each(['-5', '2.5', '2,5', '1e3', '', '1234567890'])('« %s » n’est pas un entier positif', (tape) => {
    expect(lireEntier(tape)).toBeNull()
  })

  it('millimètres → centimètres tels qu’on les tape, virgule selon la langue', () => {
    expect(mmEnSaisie(600, 'fr')).toBe('60')
    expect(mmEnSaisie(225, 'fr')).toBe('22,5')
    expect(mmEnSaisie(225, 'ar')).toBe('22,5')
    expect(mmEnSaisie(225, 'en')).toBe('22.5')
    expect(mmEnSaisie(null, 'fr')).toBe('')
    // Aller-retour sans perte.
    for (const mm of [1, 35, 225, 600, 10_000]) expect(cmEnMm(mmEnSaisie(mm, 'fr'))).toBe(mm)
  })

  it('les bornes de l’écran sont celles du serveur', () => {
    expect(BORNES.dimension_mm).toEqual({ min: 1, max: 10_000 })
    expect(BORNES.poids_g).toEqual({ min: 1, max: 500_000 })
  })

  it('valeurs extrêmes : plafonds acceptés, au-delà refusés, zéro refusé', () => {
    const ok = lireSaisie(saisie({ longueur: '1000', largeur: '0,1', poids: '500000' }))
    expect(ok.erreurs).toEqual({})
    expect(ok.piece).toMatchObject({ longueur_mm: 10_000, largeur_mm: 1, hauteur_mm: null, poids_g: 500_000 })

    const ko = lireSaisie(saisie({ longueur: '1000,1', largeur: '0', hauteur: '-3', poids: '500001' }))
    expect(ko.erreurs).toEqual({
      longueur: 'dimension_invalide',
      largeur: 'dimension_invalide',
      hauteur: 'dimension_invalide',
      poids: 'poids_invalide',
    })
    expect(lireSaisie(saisie({ poids: '0' })).erreurs).toEqual({ poids: 'poids_invalide' })
  })

  it('champs facultatifs vides : envoyés à null (la pièce se publie quand même)', () => {
    const { piece, erreurs } = lireSaisie(saisie({ longueur: '  ', poids: '' }))
    expect(erreurs).toEqual({})
    expect(piece).toMatchObject({ longueur_mm: null, largeur_mm: null, hauteur_mm: null, poids_g: null, matieres: [] })
  })

  it('les matières partent dans l’ordre du vocabulaire', () => {
    expect(rangerMatieres(['verre', 'laiton', 'cuivre'])).toEqual(['cuivre', 'laiton', 'verre'])
    expect(lireSaisie(saisie({ matieres: ['verre', 'laiton'] })).piece.matieres).toEqual(['laiton', 'verre'])
  })

  it('un stock ou un délai hors bornes est dit sous le champ', () => {
    expect(lireSaisie(saisie({ stock: '10000' })).erreurs).toEqual({ stock: 'stock_invalide' })
    expect(lireSaisie(saisie({ mode_vente: 'sur_commande', delai: '0' })).erreurs).toEqual({ delai: 'delai_invalide' })
    expect(lireSaisie(saisie({ mode_vente: 'sur_commande', delai: '366' })).erreurs).toEqual({ delai: 'delai_invalide' })
    expect(lireSaisie(saisie({ prix: '0,99' })).erreurs).toEqual({ prix: 'prix_invalide' })
    expect(lireSaisie(saisie({ titre: ' . . ' })).erreurs).toEqual({ titre: 'titre_piece_invalide' })
  })
})

describe('BM-04 · photos choisies dans la console', () => {
  const f = (name: string, type: string, size = 1000) => ({ name, type, size })

  it('accepte JPEG, PNG et WebP', () => {
    expect(controlerFichier(f('a.jpg', 'image/jpeg'))).toBeNull()
    expect(controlerFichier(f('a.png', 'image/png'))).toBeNull()
    expect(controlerFichier(f('a.webp', 'image/webp'))).toBeNull()
  })

  it('refuse le HEIC d’un iPhone, par son type ou par son extension, avec un message qui dit quoi faire', () => {
    expect(controlerFichier(f('IMG_0001.HEIC', 'image/heic'))).toBe('photo_heic')
    expect(controlerFichier(f('IMG_0001.heif', ''))).toBe('photo_heic')
    expect(controlerFichier(f('photo', 'image/heif'))).toBe('photo_heic')
  })

  it('refuse un autre format, un fichier vide ou trop lourd', () => {
    expect(controlerFichier(f('a.gif', 'image/gif'))).toBe('photo_format_invalide')
    expect(controlerFichier(f('a.svg', 'image/svg+xml'))).toBe('photo_format_invalide')
    expect(controlerFichier(f('a.jpg', 'image/jpeg', 0))).toBe('photo_illisible')
    expect(controlerFichier(f('a.jpg', 'image/jpeg', POIDS_MAX_OCTETS))).toBeNull()
    expect(controlerFichier(f('a.jpg', 'image/jpeg', POIDS_MAX_OCTETS + 1))).toBe('photo_trop_lourde')
  })
})

describe('BM-04 · mise en forme sur la fiche', () => {
  it('dimensions en centimètres, sans couper la mesure', () => {
    const d = formaterDimensions({ longueur_mm: 3000, largeur_mm: 2000, hauteur_mm: null }, 'fr')
    expect(sansEspaces(d)).toBe('300 × 200 cm')
    expect(d).not.toMatch(/ /) // espaces insécables seulement
    expect(sansEspaces(formaterDimensions({ longueur_mm: 225, largeur_mm: 150, hauteur_mm: 35 }, 'fr'))).toBe('22,5 × 15 × 3,5 cm')
    expect(sansEspaces(formaterDimensions({ longueur_mm: 225, largeur_mm: null, hauteur_mm: null }, 'en'))).toBe('22.5 cm')
    expect(formaterDimensions({ longueur_mm: null, largeur_mm: null, hauteur_mm: null }, 'fr')).toBeNull()
  })

  it('poids en grammes sous le kilo, en kilos au-delà', () => {
    expect(sansEspaces(formaterPoids(650, 'fr'))).toBe('650 g')
    expect(sansEspaces(formaterPoids(2400, 'fr'))).toBe('2,4 kg')
    expect(sansEspaces(formaterPoids(12_000, 'fr'))).toBe('12 kg')
    expect(sansEspaces(formaterPoids(500_000, 'fr'))).toBe('500 kg')
    expect(formaterPoids(null, 'fr')).toBeNull()
    expect(formaterPoids(0, 'fr')).toBeNull()
  })

  it('les matières se lisent comme une phrase de la langue (seul le premier mot garde sa majuscule)', () => {
    expect(listeLisible(['Cuivre', 'Laiton', 'Verre'], 'fr')).toBe('Cuivre, laiton et verre')
    expect(listeLisible(['Bois de cèdre', 'Laiton'], 'fr')).toBe('Bois de cèdre et laiton')
    expect(listeLisible(['Copper', 'Brass'], 'en')).toBe('Copper and brass')
    expect(listeLisible(['Cobre', 'Latón', 'Vidrio'], 'es')).toBe('Cobre, latón y vidrio')
    expect(listeLisible(['ⵏⵏⵃⴰⵙ', 'ⵍⵊⴰⵊ'], 'zgh')).toBe('ⵏⵏⵃⴰⵙ, ⵍⵊⴰⵊ')
    expect(listeLisible(['نحاس أحمر', 'نحاس أصفر'], 'ar')).toBe('نحاس أحمر ونحاس أصفر')
    expect(listeLisible([], 'fr')).toBe('')
  })

  it('les souks ont leur nom arabe en arabe, leur nom propre ailleurs', () => {
    expect(nomSouk('Seffarine', 'ar')).toBe('الصفارين')
    expect(nomSouk('Aïn Allou', 'ar')).toBe('عين علو')
    expect(nomSouk('Seffarine', 'fr')).toBe('Seffarine')
    expect(nomSouk('Souk inconnu', 'ar')).toBe('Souk inconnu')
  })
})
