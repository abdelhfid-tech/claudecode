/**
 * BM-04 · ce que seul un vrai PostgreSQL montre : des gestes simultanés de
 * plusieurs membres de l'équipe sur la même pièce ou le même atelier. PGlite n'a
 * qu'une connexion : les appels en parallèle y passent l'un après l'autre.
 *
 * Même banc que tests/db/bm03-concurrence.test.ts : un PostgreSQL jetable
 * (initdb, socket dans un dossier temporaire, aucun port réseau), le shim, les
 * migrations et les données fictives, plusieurs psql en même temps, puis tout
 * est effacé. Sauté si aucun PostgreSQL n'est installé (BASMARKET_PG_BIN, sinon
 * /usr/lib/postgresql/<version>/bin).
 */
import { execFileSync, spawn } from 'node:child_process'
import { chownSync, existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir, userInfo } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { lireSources } from '../aide/base'

function trouverPg(): string | null {
  const candidats = process.env.BASMARKET_PG_BIN
    ? [process.env.BASMARKET_PG_BIN]
    : existsSync('/usr/lib/postgresql')
      ? readdirSync('/usr/lib/postgresql')
          .sort((a, b) => Number(b) - Number(a))
          .map((v) => `/usr/lib/postgresql/${v}/bin`)
      : []
  return candidats.find((d) => ['initdb', 'pg_ctl', 'psql'].every((p) => existsSync(join(d, p)))) ?? null
}

const BIN = trouverPg()
const ROOT = process.getuid?.() === 0
const COMPTE_PG = ROOT ? 'postgres' : userInfo().username
const peutTourner = BIN !== null && (!ROOT || existsSync('/usr/sbin/runuser') || existsSync('/sbin/runuser'))

const ADMIN = '00000000-0000-4000-8000-0000000000a1'
const MODERATEUR = '00000000-0000-4000-8000-0000000000a2'
const piece = (n: number) => `00000000-0000-4000-8000-0000000040${String(n).padStart(2, '0')}`
const POTERIE = '00000000-0000-4000-8000-000000001014'

describe.skipIf(!peutTourner)('BM-04 · gestes simultanés (vrai PostgreSQL)', () => {
  let dossier = ''
  let socket = ''
  const port = String(5950 + Math.floor(Math.random() * 40))

  function commande(programme: string, args: string[]): [string, string[]] {
    const chemin = join(BIN!, programme)
    return ROOT ? ['runuser', ['-u', 'postgres', '--', chemin, ...args]] : [chemin, args]
  }

  function executer(programme: string, args: string[], entree?: string): string {
    const [c, a] = commande(programme, args)
    return execFileSync(c, a, { input: entree, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] })
  }

  const psqlArgs = () => ['-h', socket, '-p', port, '-U', 'postgres', '-d', 'postgres', '-X', '-q', '-At', '-v', 'ON_ERROR_STOP=1']
  const psql = (requete: string) => executer('psql', psqlArgs(), requete).trim()

  function lancer(script: string): Promise<{ ok: boolean; sortie: string }> {
    const [c, a] = commande('psql', psqlArgs())
    return new Promise((resolve) => {
      const p = spawn(c, a, { stdio: ['pipe', 'pipe', 'pipe'] })
      let sortie = ''
      p.stdout.on('data', (d: Buffer) => (sortie += d.toString()))
      p.stderr.on('data', (d: Buffer) => (sortie += d.toString()))
      p.on('close', (code) => resolve({ ok: code === 0, sortie }))
      p.stdin.end(script)
    })
  }

  /** Une session comme celles de PostgREST : une transaction, l'identité posée en local. */
  const session = (qui: string, requetes: string) =>
    lancer(`begin;
select set_config('request.jwt.claims', '${JSON.stringify({ sub: qui, role: 'authenticated' })}', true) \\g /dev/null
set local role authenticated;
${requetes}
commit;
`)

  const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms))
  const modifieLe = (id: string) => psql(`select modifie_le from public.pieces where id = '${id}'`)

  beforeAll(() => {
    dossier = mkdtempSync(join(ROOT ? '/tmp' : tmpdir(), 'basmarket-pg-'))
    if (ROOT) {
      const uid = Number(execFileSync('id', ['-u', COMPTE_PG], { encoding: 'utf8' }).trim())
      const gid = Number(execFileSync('id', ['-g', COMPTE_PG], { encoding: 'utf8' }).trim())
      chownSync(dossier, uid, gid)
    }
    socket = dossier
    const donnees = join(dossier, 'donnees')
    executer('initdb', ['-D', donnees, '-A', 'trust', '-U', 'postgres', '-E', 'UTF8', '--locale=C.UTF-8'])
    executer('pg_ctl', ['-D', donnees, '-l', join(dossier, 'journal.log'), '-w', '-o', `-k ${socket} -p ${port} -c listen_addresses=''`, 'start'])
    const sources = lireSources(true)
    const fichier = join(dossier, 'base.sql')
    writeFileSync(fichier, [sources.shim, ...sources.migrations.map((m) => m.sql), sources.seed ?? ''].join('\n;\n'))
    if (ROOT) execFileSync('chown', [COMPTE_PG, fichier])
    executer('psql', [...psqlArgs(), '-f', fichier])
  }, 120_000)

  afterAll(() => {
    if (!dossier) return
    try {
      executer('pg_ctl', ['-D', join(dossier, 'donnees'), '-m', 'immediate', '-w', 'stop'])
    } finally {
      rmSync(dossier, { recursive: true, force: true })
    }
  })

  // Depuis la relecture de BM-04 (migration 000410), publier demande l'accord de l'atelier (R1) :
  // les brouillons du seed n'en ont pas encore.
  const noterAccord = (id: string) =>
    psql(`update public.pieces set accord_atelier_le = now(), accord_atelier_par = '${ADMIN}',
            accord_atelier_note = 'Prix et fiche relus avec l''atelier (accord fictif de test).' where id = '${id}'`)

  it('une pièce envoyée pendant que la première de son atelier est publiée se décide après elle (pas de relecture en trop)', async () => {
    // Le Bazar Attarine n'a encore aucune pièce en vitrine (ce test passe en premier) : n° 21 attend la relecture ;
    // n° 23 (brouillon) reçoit une photo et sera envoyée au même moment par Salma.
    psql(`insert into public.photos (piece_id, ordre, vue, chemin_origine, chemin_optimisee, type_mime, largeur_px, hauteur_px)
          values ('${piece(23)}', 1, 'face', '${piece(23)}/essai/origine.svg', '${piece(23)}/essai/optimisee.svg', 'image/svg+xml', 1600, 1200)`)
    noterAccord(piece(23))
    const premiere = session(
      MODERATEUR,
      `select public.console_relire_piece('${piece(21)}', 'publier', null, '${modifieLe(piece(21))}') \\g /dev/null
select pg_sleep(0.6) \\g /dev/null`,
    )
    await attendre(200)
    const envoi = session(ADMIN, `select public.console_publier_piece('${piece(23)}', '${modifieLe(piece(23))}') ->> 'statut';`)
    const [a, b] = await Promise.all([premiere, envoi])
    expect(a.ok).toBe(true)
    expect(b.ok).toBe(true)
    // Elle a attendu la décision sur la première : l'atelier a désormais une pièce en vitrine.
    expect(b.sortie.trim()).toBe('publiee')
    expect(psql(`select statut from public.pieces where id = '${piece(23)}'`)).toBe('publiee')
  })

  it('deux relectures simultanées de la même pièce (deux onglets) : une seule décision, une seule ligne au journal', async () => {
    const id = piece(22)
    const lu = modifieLe(id)
    // Une troisième session tient la pièce : les deux relectures l'attendent ensemble.
    const tenue = lancer(`begin;
select 1 from public.pieces where id = '${id}' for update \\g /dev/null
select pg_sleep(0.8) \\g /dev/null
commit;
`)
    await attendre(250)
    const relire = (decision: string) =>
      session(MODERATEUR, `select public.console_relire_piece('${id}', '${decision}', 'Prix à confirmer avec le bazar (motif fictif).', '${lu}') \\g /dev/null`)
    const resultats = await Promise.all([relire('publier'), relire('renvoyer')])
    expect((await tenue).ok).toBe(true)
    expect(resultats.filter((r) => r.ok)).toHaveLength(1)
    expect(resultats.find((r) => !r.ok)?.sortie).toMatch(/piece_pas_a_relire|piece_modifiee/)
    expect(psql(`select count(*) from public.journal where cible_id = '${id}' and action like 'piece.relue%'`)).toBe('1')
  })

  it('deux clics simultanés sur « Publier » : une publication, une ligne au journal', async () => {
    const id = piece(20) // brouillon de Babouches Fassi, atelier vérifié pour l'essai
    psql(`update public.vendeurs set statut = 'verifie' where id = '00000000-0000-4000-8000-000000001016'`)
    psql(`update public.profils set roles = array_append(roles, 'vendeur') where id = '00000000-0000-4000-8000-000000000016' and not 'vendeur' = any (roles)`)
    psql(`insert into public.photos (piece_id, ordre, vue, chemin_origine, chemin_optimisee, type_mime, largeur_px, hauteur_px)
          values ('${id}', 1, 'face', '${id}/essai/origine.svg', '${id}/essai/optimisee.svg', 'image/svg+xml', 1600, 1200)`)
    noterAccord(id)
    const lu = modifieLe(id)
    const publier = () => session(ADMIN, `select public.console_publier_piece('${id}', '${lu}') \\g /dev/null
select pg_sleep(0.3) \\g /dev/null`)
    const resultats = await Promise.all([publier(), publier()])
    expect(resultats.filter((r) => r.ok)).toHaveLength(1)
    expect(resultats.find((r) => !r.ok)?.sortie).toMatch(/piece_modifiee/)
    expect(psql(`select count(*) from public.journal where cible_id = '${id}' and action in ('piece.publiee', 'piece.envoyee_relecture')`)).toBe('1')
  })

  it('deux premières présentations simultanées du même atelier : une enregistrée, l’autre doit recharger', async () => {
    expect(psql(`select count(*) from public.presentations_ateliers where vendeur_id = '${POTERIE}'`)).toBe('0')
    const presenter = (qui: string, nom: string) =>
      session(
        qui,
        `select public.console_modifier_presentation('${POTERIE}', '{"nom_maalem": "${nom}", "accord_nom_note": "Accord oral à l''atelier (fictif)"}', null) \\g /dev/null
select pg_sleep(0.4) \\g /dev/null`,
      )
    const resultats = await Promise.all([presenter(ADMIN, 'Hassan Berrada'), presenter(MODERATEUR, 'Ahmed Berrada')])
    expect(resultats.filter((r) => r.ok)).toHaveLength(1)
    expect(resultats.find((r) => !r.ok)?.sortie).toMatch(/presentation_modifiee/)
    expect(psql(`select count(*) from public.journal where cible_id = '${POTERIE}' and action = 'atelier.presentation_modifiee'`)).toBe('1')
  })
})
