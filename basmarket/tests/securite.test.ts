import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

const RACINE = join(__dirname, '..')
const IGNORES = new Set(['node_modules', 'dist', 'dev-dist', '.git', 'coverage'])

function fichiers(dossier: string): string[] {
  return readdirSync(dossier).flatMap((n) => {
    if (IGNORES.has(n)) return []
    const p = join(dossier, n)
    return statSync(p).isDirectory() ? fichiers(p) : [p]
  })
}

describe('Sécurité du dépôt (R9)', () => {
  const tous = fichiers(RACINE).filter((f) => !/\.(png|jpg|jpeg|webp|woff2?|ico)$/.test(f))

  it('aucune mention de la clé secrète de Supabase', () => {
    const interdit = ['service', 'role'].join('_')
    const fautifs = tous.filter((f) => readFileSync(f, 'utf8').includes(interdit)).map((f) => relative(RACINE, f))
    expect(fautifs).toEqual([])
  })

  it("aucun jeton JWT ni clé d'API écrit en clair", () => {
    const motifs = [
      /eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\./,
      /sk-ant-[A-Za-z0-9-]{10,}/,
      /sk_live_[A-Za-z0-9]{10,}/,
      // Nouvelles clés secrètes de Supabase (« sb_secret_… »).
      /sb_secret_[A-Za-z0-9_-]{10,}/,
    ]
    const fautifs = tous
      .filter((f) => !f.endsWith('package-lock.json'))
      .filter((f) => motifs.some((m) => m.test(readFileSync(f, 'utf8'))))
      .map((f) => relative(RACINE, f))
    expect(fautifs).toEqual([])
  })

  it('aucun fichier .env réel dans le dépôt', () => {
    const envs = tous.map((f) => relative(RACINE, f)).filter((f) => /(^|\/)\.env(\.|$)/.test(f) && !f.endsWith('.env.example'))
    expect(envs).toEqual([])
  })
})
