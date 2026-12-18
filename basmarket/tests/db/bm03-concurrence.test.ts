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

  const psqlArgs = (base = 'postgres') => ['-h', socket, '-p', port, '-U', 'postgres', '-d', base, '-X', '-q', '-At', '-v', 'ON_ERROR_STOP=1']

  function psql(requete: string, base = 'postgres'): string {
    return executer('psql', psqlArgs(base), requete)
  }

  /** Un script psql lancé en arrière-plan (superutilisateur), pour tenir un verrou pendant que d'autres sessions attendent. */
  function brut(script: string): Promise<{ ok: boolean; sortie: string }> {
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

  const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms))

  /** Fichier SQL lisible par le compte postgres (dans le dossier jetable). */
  function fichierSql(nom: string, contenu: string): string {
    const fichier = join(dossier, nom)
    writeFileSync(fichier, contenu)
    if (ROOT) execFileSync('chown', [COMPTE_PG, fichier])
    return fichier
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
    const fichier = fichierSql('base.sql', [sources.shim, ...sources.migrations.map((m) => m.sql), sources.seed ?? ''].join('\n;\n'))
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

  it('deux créations simultanées du même nom dans deux langues : une catégorie, et categorie_existe pour l’autre', async () => {
    const creer = (noms: Record<string, string>) =>
      session(ADMIN, `select public.creer_categorie('${JSON.stringify({ noms })}'::jsonb) \\g /dev/null
select pg_sleep(0.4);`)
    const resultats = await Promise.all([
      creer({ fr: 'Tadelakt' }),
      creer({ fr: 'Enduit de chaux', en: 'TADELAKT' }),
      creer({ fr: 'Chaux', es: 'Tadélakt' }),
    ])
    expect(resultats.filter((r) => r.ok)).toHaveLength(1)
    for (const r of resultats.filter((x) => !x.ok)) expect(r.sortie).toMatch(/categorie_existe/)
    expect(
      psql(`select count(distinct c.id) from public.categories c, jsonb_each_text(c.noms) n where public.cle_nom_categorie(n.value) = 'tadelakt'`).trim(),
    ).toBe('1')
  })

  it('deux retraits simultanés de la même cible depuis deux signalements : ni interblocage, ni double retrait', async () => {
    const bazar = atelier('1017')
    const signalements = psql(
      `select id from public.signalements where cible_id = '${bazar}' and statut = 'ouvert' and auteur_id not in ('${ADMIN}', '${MODERATEUR}') order by cree_le`,
    )
      .trim()
      .split('\n')
    expect(signalements.length).toBeGreaterThanOrEqual(2)
    // Une troisième session tient la ligne de l'atelier : les deux retraits
    // ont chacun verrouillé leur signalement quand ils l'attendent. Avant, le
    // premier qui la recevait balayait l'autre signalement, verrouillé par le
    // second, qui attendait l'atelier : « deadlock detected » (40P01).
    const tenue = brut(`begin;
select 1 from public.vendeurs where id = '${bazar}' for update \\g /dev/null
select pg_sleep(1.2) \\g /dev/null
commit;
`)
    await attendre(300)
    const retirer = (qui: string, id: string) =>
      session(qui, `select public.retirer_cible_signalee('${id}', 'Retrait simultané (fictif)') \\g /dev/null`)
    const a = retirer(ADMIN, signalements[0])
    await attendre(150)
    const b = retirer(MODERATEUR, signalements[1])
    const resultats = await Promise.all([a, b])
    expect((await tenue).ok).toBe(true)
    for (const r of resultats) expect(r.sortie).not.toMatch(/deadlock|40P01/)
    expect(resultats.filter((r) => r.ok)).toHaveLength(1)
    expect(resultats.find((r) => !r.ok)?.sortie).toMatch(/signalement_deja_traite/)
    expect(psql(`select statut from public.vendeurs where id = '${bazar}'`).trim()).toBe('suspendu')
    expect(psql(`select count(*) from public.signalements where cible_id = '${bazar}' and statut = 'ouvert'`).trim()).toBe('0')
    expect(psql(`select count(*) from public.journal where action = 'vendeur.suspendu' and cible_id = '${bazar}'`).trim()).toBe('1')
  })

  it('dans une base en locale « C », les clés des noms arabes et tifinaghes et le compte des lettres restent justes', () => {
    psql(`create database basmarket_c template template0 encoding 'UTF8' lc_collate 'C' lc_ctype 'C'`)
    expect(psql(`select datctype from pg_database where datname = 'basmarket_c'`).trim()).toBe('C')
    const sources = lireSources(false)
    const fichier = fichierSql('base_c.sql', [sources.shim, ...sources.migrations.map((m) => m.sql)].join('\n;\n'))
    executer('psql', [...psqlArgs('basmarket_c'), '-f', fichier])
    const lire = (requete: string) => psql(requete, 'basmarket_c').trim()
    // Avant : [[:alnum:]] ne voyait que l'ASCII, et « الخزف » n'avait pas de clé.
    expect(lire(`select public.cle_nom_categorie('الخزف')`)).toBe('خزف')
    expect(lire(`select public.cle_nom_categorie('ﺍﻟﺨﺰﻑ')`)).toBe('خزف')
    expect(lire(`select public.cle_nom_categorie('ⵜⴰⵙⵓⵜ ⵏ ⵓⵥⵟⵟⴰ')`)).toBe('ⵜⴰⵙⵓⵜ ⵏ ⵓⵥⵟⵟⴰ')
    expect(lire(`select public.cle_nom_categorie('Céramique')`)).toBe('ceramique')
    expect(lire(`select public.cle_nom_categorie('ÉTÉ')`)).toBe('ete')
    expect(lire(`select public.lettres_et_chiffres('غش واضح')`)).toBe('6')
    expect(lire(`select public.lettres_et_chiffres('ⵜⴰⵎⵙⵍⴰⵢⵜ')`)).toBe('8')
    expect(lire(`select public.lettres_et_chiffres('Pièce abîmée')`)).toBe('11')
    // Les blancs ne dépendent plus de la locale non plus.
    expect(lire(`select public.texte_propre('a' || chr(8232) || 'b' || chr(160) || 'c')`)).toBe('a b c')
    // Les noms arabes et tifinaghes se distinguent : deux catégories, pas une.
    expect(lire(`select count(distinct public.cle_nom_categorie(x)) from unnest(array['الخزف', 'الجلد', 'ⵣⵍⵍⵉⵊ', 'ⴰⵥⵟⵟⴰ']) x`)).toBe('4')
  })

  it('le modérateur ne décide plus en direct dans la table, même avec une connexion à lui', async () => {
    const id = psql(`select id from public.signalements where statut = 'ouvert' order by cree_le limit 1`).trim()
    const r = await session(MODERATEUR, `update public.signalements set statut = 'retenu', cible_retiree = true where id = '${id}';`)
    expect(r.ok).toBe(false)
    expect(r.sortie).toMatch(/permission denied/)
  })
})
