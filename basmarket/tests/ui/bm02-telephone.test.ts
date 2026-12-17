import { describe, expect, it } from 'vitest'
import { composerTelephone, courrielValide, formaterTelephone, retourSur } from '../../src/features/comptes/telephone'
import { erreurDemande } from '../../src/features/comptes/validation'

describe('BM-02 · numéros de téléphone', () => {
  it.each([
    ['06 12 34 56 78', '+212612345678'],
    ['612345678', '+212612345678'],
    ['0712345678', '+212712345678'],
    ['+212 6 12 34 56 78', '+212612345678'],
    ['00212612345678', '+212612345678'],
    ['212612345678', '+212612345678'],
  ])('« %s » avec +212 donne %s', (saisie, attendu) => {
    expect(composerTelephone('+212', saisie)).toBe(attendu)
  })

  it('refuse les numéros marocains impossibles', () => {
    expect(composerTelephone('+212', '12')).toBeNull()
    expect(composerTelephone('+212', '0812345678')).toBeNull()
    expect(composerTelephone('+212', '06123')).toBeNull()
    expect(composerTelephone('+212', '')).toBeNull()
  })

  it('accepte les autres indicatifs', () => {
    expect(composerTelephone('+33', '06 12 34 56 78')).toBe('+33612345678')
  })

  it('formate pour l’affichage', () => {
    expect(formaterTelephone('+212600000011')).toBe('+212 6 00 00 00 11')
    expect(formaterTelephone(null)).toBe('')
  })

  it('valide un courriel et une adresse de retour interne', () => {
    expect(courrielValide('a@b.ma')).toBe(true)
    expect(courrielValide('a@b')).toBe(false)
    expect(retourSur('/vendre')).toBe('/vendre')
    expect(retourSur('//pirate.example')).toBe('/compte')
    expect(retourSur('https://pirate.example')).toBe('/compte')
    // Relecture : « /\\evil.com » est résolu par le navigateur en https://evil.com/.
    expect(retourSur('/\\evil.com')).toBe('/compte')
    expect(retourSur('/\\/evil.com')).toBe('/compte')
  })
})

describe('BM-02 · contrôles du formulaire vendeur (miroir du SQL)', () => {
  const base = { type: 'artisan' as const, nom_atelier: 'Atelier', metier: 'Potier', souk: 'Fès', modes_vente: ['en_stock' as const] }
  it('signale les champs manquants', () => {
    expect(erreurDemande(base, 2)).toBeNull()
    expect(erreurDemande({ ...base, metier: ' ' }, 2)).toBe('metier_requis')
    expect(erreurDemande({ ...base, souk: '' }, 2)).toBe('souk_requis')
    expect(erreurDemande({ ...base, nom_atelier: 'A' }, 2)).toBe('nom_atelier_invalide')
    expect(erreurDemande({ ...base, type: 'particulier', metier: '', souk: '' }, 2)).toBeNull()
  })
})
