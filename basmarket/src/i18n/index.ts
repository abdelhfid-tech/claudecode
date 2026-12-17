import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import fr from './locales/fr.json'
import ar from './locales/ar.json'
import en from './locales/en.json'
import es from './locales/es.json'
import zgh from './locales/zgh.json'

export const LANGUES = ['fr', 'ar', 'en', 'es', 'zgh'] as const
export type Langue = (typeof LANGUES)[number]

export const ressources = { fr, ar, en, es, zgh } as const

export function direction(langue: string): 'rtl' | 'ltr' {
  return langue === 'ar' ? 'rtl' : 'ltr'
}

export function aRelire(langue: string): boolean {
  return Boolean((ressources as Record<string, { _meta: { a_relire: boolean } }>)[langue]?._meta.a_relire)
}

const CLE = 'basmarket.langue'

function langueInitiale(): Langue {
  const memo = typeof localStorage !== 'undefined' ? localStorage.getItem(CLE) : null
  if (memo && (LANGUES as readonly string[]).includes(memo)) return memo as Langue
  return 'fr' // le français est la langue par défaut (brief)
}

/** Applique la langue au document : `lang` et `dir` (l'arabe passe tout l'écran de droite à gauche). */
export function appliquerAuDocument(langue: string) {
  if (typeof document === 'undefined') return
  document.documentElement.lang = langue
  document.documentElement.dir = direction(langue)
}

void i18n.use(initReactI18next).init({
  resources: Object.fromEntries(Object.entries(ressources).map(([k, v]) => [k, { translation: v }])),
  lng: langueInitiale(),
  fallbackLng: 'fr',
  interpolation: { escapeValue: false },
  returnNull: false,
})

appliquerAuDocument(i18n.language)
i18n.on('languageChanged', (l) => {
  appliquerAuDocument(l)
  try {
    localStorage.setItem(CLE, l)
  } catch {
    /* navigation privée */
  }
})

export default i18n
