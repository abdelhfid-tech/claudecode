import { describe, expect, it } from 'vitest'
import { analyserTelephone, composerTelephone, retourSur } from '../../src/features/comptes/telephone'
import { dhEnCentimes } from '../../src/lib/argent'
import { chiffresLatins } from '../../src/lib/chiffres'
import { choisirModeDonnees } from '../../mode-donnees'

// Relecture BM-01/BM-02 (2026-12-18) : saisies courantes refusées à tort,
// retour par une adresse piégée, montants faux sans erreur, build mal configuré.

describe('Relecture · téléphone', () => {
  it.each([
    ['+212 06 12 34 56 78', '+212612345678'],
    ['+212 (0)6 12 34 56 78', '+212612345678'],
    ['00212 06 12 34 56 78', '+212612345678'],
    ['٠٦١٢٣٤٥٦٧٨', '+212612345678'],
    ['۰۷ ۱۲ ۳۴ ۵۶ ۷۸', '+212712345678'],
    ['+٢١٢٦١٢٣٤٥٦٧٨', '+212612345678'],
  ])('« %s » avec +212 donne %s', (saisie, attendu) => {
    expect(composerTelephone('+212', saisie)).toBe(attendu)
  })

  it('retire le 0 national après un indicatif européen', () => {
    expect(composerTelephone('+33', '+33 0 6 12 34 56 78')).toBe('+33612345678')
    expect(composerTelephone('+212', '0033 06 12 34 56 78')).toBe('+33612345678')
  })

  it('distingue un fixe marocain (05) d’un numéro impossible', () => {
    expect(analyserTelephone('+212', '05 35 12 34 56')).toEqual({ erreur: 'telephone_fixe' })
    expect(analyserTelephone('+212', '08 12 34 56 78')).toEqual({ erreur: 'telephone_invalide' })
    expect(analyserTelephone('+212', '')).toEqual({ erreur: 'telephone_invalide' })
  })

  it('convertit les chiffres arabes orientaux et persans', () => {
    expect(chiffresLatins('٠١٢٣٤٥٦٧٨٩ ۰۱۲۳۴۵۶۷۸۹')).toBe('0123456789 0123456789')
  })
})

describe('Relecture · adresse de retour', () => {
  it.each(['/\t/pirate.example', '/\n/pirate.example', '/%09/pirate.example', '/%0a/pirate.example', '%2F%2Fpirate.example', '/%5Cpirate.example'])(
    'refuse « %s »',
    (valeur) => {
      expect(retourSur(valeur)).toBe('/compte')
    },
  )

  it('garde un retour interne avec paramètres', () => {
    expect(retourSur('/console/vendeurs?statut=en_attente#liste')).toBe('/console/vendeurs?statut=en_attente#liste')
    expect(retourSur('/vendre?nom=Le%20grenier')).toBe('/vendre?nom=Le%20grenier')
  })
})

describe('Relecture · montants en centimes', () => {
  it('lit les chiffres arabes et la virgule arabe', () => {
    expect(dhEnCentimes('١٢٠٫٥')).toBe(12050)
    expect(dhEnCentimes('120,50')).toBe(12050)
    expect(dhEnCentimes('1 200')).toBe(120000)
  })

  it('refuse un montant qu’un nombre JavaScript ne représente pas exactement', () => {
    expect(dhEnCentimes('99999999999999999')).toBeNull()
    expect(dhEnCentimes('90071992547409.93')).toBeNull()
    expect(dhEnCentimes('90071992547409.91')).toBe(Number.MAX_SAFE_INTEGER)
  })

  it('refuse ce qui n’est pas un montant', () => {
    expect(dhEnCentimes('12,345')).toBeNull()
    expect(dhEnCentimes('-5')).toBeNull()
    expect(dhEnCentimes('')).toBeNull()
  })
})

describe('Relecture · mode des données au build', () => {
  it('refuse supabase sans adresse ou sans clé', () => {
    expect(() => choisirModeDonnees({ VITE_DATA_MODE: 'supabase' }, 'build')).toThrow(/VITE_SUPABASE_URL/)
    expect(() => choisirModeDonnees({ VITE_DATA_MODE: 'supabase', VITE_SUPABASE_URL: 'https://x.supabase.co' }, 'serve')).toThrow(/ANON_KEY/)
    // Adresse sans clé, sans mode explicite : même refus.
    expect(() => choisirModeDonnees({ VITE_SUPABASE_URL: 'https://x.supabase.co' }, 'build')).toThrow(/ANON_KEY/)
  })

  it('refuse une valeur inconnue', () => {
    expect(() => choisirModeDonnees({ VITE_DATA_MODE: 'prod' }, 'build')).toThrow(/inconnu/)
  })

  it('exige un mode explicite sur la branche de production de Cloudflare Pages', () => {
    expect(() => choisirModeDonnees({ CF_PAGES: '1', CF_PAGES_BRANCH: 'main' }, 'build')).toThrow(/explicitement/)
    expect(choisirModeDonnees({ CF_PAGES: '1', CF_PAGES_BRANCH: 'main', VITE_DATA_MODE: 'demo' }, 'build')).toBe('demo')
    // Aperçu de branche : la règle par défaut s'applique.
    expect(choisirModeDonnees({ CF_PAGES: '1', CF_PAGES_BRANCH: 'claude/essai' }, 'build')).toBe('demo')
  })

  it('garde la règle par défaut en local', () => {
    expect(choisirModeDonnees({}, 'serve')).toBe('demo')
    expect(choisirModeDonnees({ VITE_SUPABASE_URL: 'https://x.supabase.co', VITE_SUPABASE_ANON_KEY: 'cle-publique' }, 'build')).toBe('supabase')
    expect(choisirModeDonnees({ VITE_DATA_MODE: 'demo', VITE_SUPABASE_URL: 'https://x.supabase.co' }, 'build')).toBe('demo')
  })
})
