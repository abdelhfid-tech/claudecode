/**
 * BM-03 · relecture : ce que seul un vrai PostgreSQL montre, des sessions
 * simultanées. PGlite n'a qu'une connexion : les envois en parallèle y passent
 * l'un après l'autre, et le défaut ne s'y voit pas.
 *
 * Le test crée un PostgreSQL jetable (initdb, socket dans un dossier
 * temporaire, aucun port réseau), y charge le shim, les migrations et les
 * données fictives, lance plusieurs psql en même temps, puis efface tout.
 * Il est sauté si aucun PostgreSQL n'est installé : BASMARKET_PG_BIN désigne
 * le dossier de ses programmes (initdb, pg_ctl, psql), sinon on cherche
 * /usr/lib/postgresql/<version>/bin.
 */
import { execFileSync, spawn } from 'node:child_process'
import { chownSync, existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { userInfo, tmpdir } from 'node:os'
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
// PostgreSQL refuse de tourner en root : on passe alors par le compte postgres.
const ROOT = process.getuid?.() === 0
const COMPTE_PG = ROOT ? 'postgres' : userInfo().username
const peutTourner = BIN !== null && (!ROOT || existsSync('/usr/sbin/runuser') || existsSync('/sbin/runuser'))

const ADMIN = '00000000-0000-4000-8000-0000000000a1'
const MODERATEUR = '00000000-0000-4000-8000-0000000000a2'
const atelier = (n: string) => `00000000-0000-4000-8000-00000000${n}`

describe.skipIf(!peutTourner)('BM-03 · concurrence (vrai PostgreSQL)', () => {
  let dossier = ''
  let socket = ''
  const port = String(5800 + Math.floor(Math.random() * 150))

  function commande(programme: string, args: string[]): [string, string[]] {
    const chemin = join(BIN!, programme)
    return ROOT ? ['runuser', ['-u', 'postgres', '--', chemin, ...args]] : [chemin, args]
  }

  function executer(programme: string, args: string[], entree?: string): string {
    const [c, a] = commande(programme, args)
    return execFileSync(c, a, { input: entree, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] })
  }

  const psqlArgs = () => ['-h', socket, '-p', port, '-U', 'postgres', '-d', 'postgres', '-X', '-q', '-At', '-v', 'ON_ERROR_STOP=1']

  function psql(requete: string): string {
    return executer('psql', psqlArgs(), requete)
  }

  /** Une session comme celles de PostgREST : une transaction, l'identité posée en local. */
  function session(qui: string, requetes: string): Promise<{ ok: boolean; sortie: string }> {
    const claims = JSON.stringify({ sub: qui, role: 'authenticated' })
    const script = `begin;
select set_config('request.jwt.claims', '${claims}', true) \\g /dev/null
set local role authenticated;
${requetes}
commit;
`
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
    executer('pg_ctl', [
      '-D', donnees, '-l', join(dossier, 'journal.log'), '-w',
      '-o', `-k ${socket} -p ${port} -c listen_addresses=''`, 'start',
    ])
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

  it('la limite de signalements par jour tient sous des envois simultanés (verrou par auteur)', async () => {
    psql(`update public.reglages set valeur = '1' where cle = 'signalements_par_jour_max'`)
    // Une acheteuse neuve (aucun signalement dans les dernières 24 heures).
    const acheteuse = psql(`insert into auth.users (phone) values ('212600009871') returning id`).trim()
    const cibles = ['1011', '1012', '1013', '1014', '1015', '1017'].map(atelier)
    // Chaque session garde sa transaction ouverte un moment : sans verrou, toutes
    // comptaient zéro signalement et passaient ensemble (5 sur 5 à la relecture).
    const resultats = await Promise.all(
      cibles.map((c) =>
        session(
          acheteuse,
          `select public.signaler('vendeur', '${c}', 'arnaque', 'Envoi simultané (fictif)') \\g /dev/null
select pg_sleep(0.4);`,
        ),
      ),
    )
    const acceptes = resultats.filter((r) => r.ok)
    expect(acceptes).toHaveLength(1)
    for (const r of resultats.filter((x) => !x.ok)) expect(r.sortie).toMatch(/trop_de_signalements/)
    expect(psql(`select count(*) from public.signalements where auteur_id = '${acheteuse}'`).trim()).toBe('1')
  })

  it('deux créations simultanées du même nom : une catégorie, et categorie_existe pour l’autre', async () => {
    const creer = (nom: string) =>
      session(ADMIN, `select public.creer_categorie('{"noms": {"fr": "${nom}"}}'::jsonb) \\g /dev/null
select pg_sleep(0.4);`)
    const resultats = await Promise.all([creer('Zellige'), creer('zellige !'), creer('ZELLIGE')])
    expect(resultats.filter((r) => r.ok)).toHaveLength(1)
    for (const r of resultats.filter((x) => !x.ok)) {
      expect(r.sortie).toMatch(/categorie_existe/)
      expect(r.sortie).not.toMatch(/duplicate key/)
    }
    expect(psql(`select count(*) from public.categories where public.cle_nom_categorie(noms ->> 'fr') = 'zellige'`).trim()).toBe('1')
  })

  it('deux renommages simultanés vers le même nom : un seul passe', async () => {
    const ids = psql(`select id from public.categories where code in ('cuir', 'cedre') order by code`).trim().split('\n')
    expect(ids).toHaveLength(2)
    const renommer = (id: string) =>
      session(ADMIN, `select public.modifier_categorie('${id}', '{"noms": {"fr": "Bois et cuir"}}'::jsonb) \\g /dev/null
select pg_sleep(0.4);`)
    const resultats = await Promise.all(ids.map(renommer))
    expect(resultats.filter((r) => r.ok)).toHaveLength(1)
    expect(resultats.find((r) => !r.ok)?.sortie).toMatch(/categorie_existe/)
    expect(psql(`select count(*) from public.categories where noms ->> 'fr' = 'Bois et cuir'`).trim()).toBe('1')
  })

  it('le modérateur ne décide plus en direct dans la table, même avec une connexion à lui', async () => {
    const id = psql(`select id from public.signalements where statut = 'ouvert' order by cree_le limit 1`).trim()
    const r = await session(MODERATEUR, `update public.signalements set statut = 'retenu', cible_retiree = true where id = '${id}';`)
    expect(r.ok).toBe(false)
    expect(r.sortie).toMatch(/permission denied/)
  })
})
