/**
 * BM-03 · relecture, tour 2 (20261218000340_bm03_relecture2.sql). Chaque test
 * échouait avant la migration : il rejoue une attaque ou un défaut trouvé à la
 * contre-relecture. L'interblocage et la locale « C » sont dans
 * bm03-concurrence.test.ts (vrai PostgreSQL).
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { lettresEtChiffres } from '../../src/features/console/format'
import { champTexteInvalide } from '../../src/features/comptes/validation'
import { precisionSuffisante } from '../../src/features/signalements/motifs'
import { admin, creerUtilisateur, nouvelleBase, rpc, type Base } from '../aide/base'

const ADMIN = '00000000-0000-4000-8000-0000000000a1'
const MODERATEUR = '00000000-0000-4000-8000-0000000000a2'
const LEILA = '00000000-0000-4000-8000-000000000031'
const ATELIER_SEFFARINE = '00000000-0000-4000-8000-000000001011'
const ATELIER_TAZI = '00000000-0000-4000-8000-000000001012'
const ATELIER_TISSAGES = '00000000-0000-4000-8000-000000001015'
const ATELIER_ATTARINE = '00000000-0000-4000-8000-000000001017'
const SIGNALEMENT_ATTARINE_CONTREFACON = '00000000-0000-4000-8000-000000003001'
const SIGNALEMENT_ATTARINE_ARNAQUE = '00000000-0000-4000-8000-000000003003'

/** Les caractères invisibles que texte_propre laissait passer (contre-relecture, point 3). */
const INVISIBLES: Record<string, string> = {
  'U+2060 gluon': '\u2060',
  'U+3164 bouche-trou hangul': '\u3164',
  'U+00AD trait d’union conditionnel': '\u00ad',
  'U+180E séparateur mongol': '\u180e',
  'U+2061 application de fonction': '\u2061',
  'U+2062 multiplication invisible': '\u2062',
  'U+2063 séparateur invisible': '\u2063',
  'U+2064 plus invisible': '\u2064',
  'U+115F bouche-trou hangul initial': '\u115f',
  'U+1160 bouche-trou hangul médian': '\u1160',
  'U+FFA0 bouche-trou hangul demi-chasse': '\uffa0',
  'U+034F liant de graphèmes': '\u034f',
}

interface Categorie {
  id: string
  code: string
  noms: Record<string, string>
  interdite: boolean
  interdite_r6: boolean
}
interface Signalement {
  id: string
  statut: string
  par_moi: boolean
  cible_signalee_par_moi: boolean
}

const categorie = async (db: Base, code: string) =>
  (await admin<Categorie>(db, 'select * from public.categories where code = $1', [code]))[0]
const statutVendeur = async (db: Base, id: string) =>
  (await admin<{ statut: string }>(db, 'select statut from public.vendeurs where id = $1', [id]))[0].statut
const creer = (db: Base, p_categorie: Record<string, unknown>) => rpc<Categorie>(db, ADMIN, 'creer_categorie', { p_categorie })

describe('BM-03 relecture 2 · catégories interdites (R6)', () => {
  let db: Base
  beforeAll(async () => {
    db = await nouvelleBase(true)
  })

  it('renommer « Alimentaire » puis recréer « Alimentaire » ouverte aux particuliers est refusé', async () => {
    const alim = await categorie(db, 'alimentaire')
    expect(alim.interdite_r6).toBe(true)
    // Attaque : « Alimentaire » devient « Épices », le nom se libère, une
    // catégorie « Alimentaire » ouverte aux particuliers se crée à côté.
    for (const noms of [{ fr: 'Épices' }, { ar: 'التوابل' }, { en: 'Spices' }, { es: 'Especias' }, { fr: 'Alimentaire bio' }, { en: '' }]) {
      await expect(rpc(db, ADMIN, 'modifier_categorie', { p_categorie_id: alim.id, p_modifs: { noms } }), JSON.stringify(noms)).rejects.toMatchObject({
        code: 'categorie_interdite_r6',
      })
    }
    expect((await categorie(db, 'alimentaire')).noms).toEqual(alim.noms)
    for (const noms of [{ fr: 'Alimentaire' }, { fr: 'Nourriture', en: 'Food' }, { fr: 'Nourriture', es: 'ALIMENTACIÓN' }, { fr: 'الأسلحة' }]) {
      await expect(creer(db, { noms, ouverte_particuliers: true }), JSON.stringify(noms)).rejects.toMatchObject({ code: 'categorie_existe' })
    }
    // Une correction de majuscules ou d'accents passe, une langue qui manque s'ajoute.
    const c = await rpc<Categorie>(db, ADMIN, 'modifier_categorie', {
      p_categorie_id: alim.id,
      p_modifs: { noms: { fr: 'ALIMENTAIRE', es: 'Alimentacion', zgh: 'ⵜⵉⵖⵔⵉⵡⵉⵏ' } },
    })
    expect(c.noms).toMatchObject({ fr: 'ALIMENTAIRE', ar: 'المواد الغذائية', en: 'Food', es: 'Alimentacion', zgh: 'ⵜⵉⵖⵔⵉⵡⵉⵏ' })
    // Une fois ajouté, ce nom est figé lui aussi.
    await expect(
      rpc(db, ADMIN, 'modifier_categorie', { p_categorie_id: alim.id, p_modifs: { noms: { zgh: 'ⴰⵎⵙⵙⵓ' } } }),
    ).rejects.toMatchObject({ code: 'categorie_interdite_r6' })
  })

  it('categorie_permise n’est jamais vraie pour une catégorie qui porte un nom d’une catégorie R6', async () => {
    // Quelques essais de plus, dans toutes les langues.
    for (const noms of [{ fr: 'Médicaments' }, { fr: 'Armes', ar: 'Armes' }, { fr: 'Weapons' }, { fr: 'ⵜⵉⵖⵔⵉⵡⵉⵏ' }]) {
      await expect(creer(db, { noms, ouverte_particuliers: true }), JSON.stringify(noms)).rejects.toMatchObject({ code: 'categorie_existe' })
    }
    const permises = await admin<{ code: string }>(
      db,
      `select distinct c.code
         from public.categories c
         cross join lateral jsonb_each_text(c.noms) n
         join public.categories r on r.interdite_r6
         cross join lateral jsonb_each_text(r.noms) rn
        where public.cle_nom_categorie(n.value) = public.cle_nom_categorie(rn.value)
          and (public.categorie_permise(c.id, 'particulier') or public.categorie_permise(c.id, 'artisan')
               or public.categorie_permise(c.id, 'commercant'))`,
    )
    expect(permises).toEqual([])
  })

  it('la base elle-même (une migration validée par le porteur) peut encore corriger un nom R6', async () => {
    await admin(db, `update public.categories set noms = noms || '{"en": "Food products"}' where code = 'alimentaire'`)
    expect((await categorie(db, 'alimentaire')).noms.en).toBe('Food products')
  })
})

describe('BM-03 relecture 2 · noms uniques toutes langues confondues', () => {
  let db: Base
  beforeAll(async () => {
    db = await nouvelleBase(true)
  })

  it('un nom porté par une autre catégorie dans n’importe quelle langue est un doublon', async () => {
    for (const noms of [
      { fr: 'خزف' }, // nom arabe de Céramique, en français
      { fr: 'Ceramics' }, // nom anglais de Céramique, en français
      { fr: 'Poterie', ar: 'Cerámica' },
      { fr: 'Ce\u0301ramique' }, // accent détaché (NFD)
      { fr: 'Ｃéramique' }, // pleine chasse
      { fr: 'Poterie', zgh: 'Weaving' },
      { fr: 'Food' },
    ]) {
      await expect(creer(db, { noms }), JSON.stringify(noms)).rejects.toMatchObject({ code: 'categorie_existe' })
    }
    // Une même catégorie peut porter le même nom dans plusieurs langues.
    const z = await creer(db, { noms: { fr: 'Zellige', en: 'Zellige', es: 'Zellige', zgh: 'ⵣⵍⵍⵉⵊ' } })
    expect(z.noms).toMatchObject({ fr: 'Zellige', en: 'Zellige', zgh: 'ⵣⵍⵍⵉⵊ' })
    // Son nom tifinagh est pris, dans toutes les langues.
    await expect(creer(db, { noms: { fr: 'Mosaïque', en: 'ⵣⵍⵍⵉⵊ' } })).rejects.toMatchObject({ code: 'categorie_existe' })
  })

  it('un caractère invisible ou une lettre d’une autre écriture (homoglyphe) est refusé ; le nom est rangé en NFKC', async () => {
    for (const [noms, code] of [
      [{ fr: 'Céra\u00admique' }, 'texte_invalide'], // trait d'union conditionnel
      [{ fr: 'Cera\u2060mique' }, 'texte_invalide'],
      [{ fr: 'C\u0435ramique' }, 'nom_categorie_ecriture'], // « е » cyrillique
      [{ fr: 'Poterie', en: '\u0421eramics' }, 'nom_categorie_ecriture'], // « С » cyrillique
      [{ fr: 'Poterie \u{1f3fa}' }, 'nom_categorie_ecriture'], // emoji
      [{ fr: 'Vannerie \u2605' }, 'nom_categorie_ecriture'], // symbole
    ] as const) {
      await expect(creer(db, { noms }), JSON.stringify(noms)).rejects.toMatchObject({ code })
    }
    const v = await creer(db, { noms: { fr: 'Ｖａｎｎｅｒｉｅ', ar: 'ﺳﻼﻝ' } })
    expect(v.noms).toEqual({ fr: 'Vannerie', ar: 'سلال' })
    expect(v.code).toBe('vannerie')
    // Lettres amazighes latines et ponctuation simple : permises.
    const t = await creer(db, { noms: { fr: 'Tissage d’Aït Ḥdiddu', zgh: 'ⴰⵥⵟⵟⴰ' } })
    expect(t.noms.fr).toBe('Tissage d’Aït Ḥdiddu')
  })

  it('la clé de comparaison couvre l’arabe et le tifinagh (formes de présentation, tachkil, tatweel, article)', async () => {
    const cles = await admin<{ x: string; k: string | null }>(db, 'select x, public.cle_nom_categorie(x) k from unnest($1::text[]) x', [
      ['الخزف', 'ﺍﻟﺨﺰﻑ', 'الْخَزَف', 'الخـــزف', 'إبريق', 'ⵣⵍⵍⵉⵊ', 'ⵜⴰⵙⵓⵜ ⵏ ⵓⵥⵟⵟⴰ', 'Œuvre ÉTÉ', 'Straße', '٣ أواني', '« ! »'],
    ])
    expect(Object.fromEntries(cles.map((r) => [r.x, r.k]))).toEqual({
      'الخزف': 'خزف',
      'ﺍﻟﺨﺰﻑ': 'خزف',
      'الْخَزَف': 'خزف',
      'الخـــزف': 'خزف',
      'إبريق': 'ابريق',
      'ⵣⵍⵍⵉⵊ': 'ⵣⵍⵍⵉⵊ',
      'ⵜⴰⵙⵓⵜ ⵏ ⵓⵥⵟⵟⴰ': 'ⵜⴰⵙⵓⵜ ⵏ ⵓⵥⵟⵟⴰ',
      'Œuvre ÉTÉ': 'oeuvre ete',
      'Straße': 'strasse',
      '٣ أواني': '3 اواني',
      '« ! »': null,
    })
  })
})

describe('BM-03 relecture 2 · textes saisis', () => {
  let db: Base
  beforeAll(async () => {
    db = await nouvelleBase(true)
    await rpc(db, ADMIN, 'modifier_reglage', { p_cle: 'signalements_par_jour_max', p_valeur: 50 })
  })

  it('texte_propre et texte_propre_multiligne refusent tous les caractères invisibles relevés', async () => {
    for (const [nom, c] of Object.entries(INVISIBLES)) {
      for (const f of ['texte_propre', 'texte_propre_multiligne']) {
        await expect(admin(db, `select public.${f}($1)`, [`Atelier${c}Fès`]), `${f} ${nom}`).rejects.toThrow(/texte_invalide/)
        await expect(admin(db, `select public.${f}($1)`, [c]), `${f} ${nom} seul`).rejects.toThrow(/texte_invalide/)
      }
      // Le miroir du navigateur (formulaire vendeur, BM-02) les signale aussi.
      expect(champTexteInvalide({ type: 'artisan', nom_atelier: `Atelier${c}Fès`, metier: 'dinandier', souk: 'Seffarine', modes_vente: [] }), nom).toBe(
        'nom_atelier',
      )
    }
    // Le motif braille vide (U+2800) est un blanc ; les jointures de l'arabe restent permises.
    expect((await admin<{ t: string }>(db, `select public.texte_propre($1) t`, ['Atelier\u2800\u2800Fès']))[0].t).toBe('Atelier Fès')
    expect((await admin<{ t: string }>(db, `select public.texte_propre($1) t`, ['می\u200cخواهم']))[0].t).toBe('می\u200cخواهم')
  })

  it('le miroir du navigateur et la base sont d’accord sur chaque caractère de contrôle, de format ou blanc d’Unicode', async () => {
    await admin(
      db,
      `create or replace function pg_temp.essai_propre(t text) returns text language plpgsql as $$
         begin return public.texte_propre(t); exception when others then return '!' || sqlerrm; end $$`,
    )
    const candidats: string[] = []
    for (let cp = 1; cp < 0x110000; cp++) {
      if (cp >= 0xd800 && cp <= 0xdfff) continue
      const c = String.fromCodePoint(cp)
      if (/[\p{Cc}\p{Cf}\p{Zs}\p{Zl}\p{Zp}\p{Default_Ignorable_Code_Point}\p{White_Space}]/u.test(c)) candidats.push(c)
    }
    const lignes = await admin<{ x: string; r: string }>(db, `select x, pg_temp.essai_propre('a' || x || 'b') r from unnest($1::text[]) x`, [candidats])
    const ecarts = lignes
      .filter(({ x, r }) => {
        const client = champTexteInvalide({ type: 'artisan', nom_atelier: `a${x}b`, metier: 'dinandier', souk: 'Seffarine', modes_vente: [] }) !== null
        return client !== r.startsWith('!texte_invalide')
      })
      .map(({ x }) => `U+${x.codePointAt(0)!.toString(16).padStart(4, '0')}`)
    // Avant : U+0085, U+2028 et U+2029 étaient des blancs pour la base (locale C.UTF-8) et refusés par le navigateur.
    expect(ecarts).toEqual([])
    expect(candidats.length).toBeGreaterThan(1000)
  })

  it('un motif montré au vendeur compte au moins 5 lettres ou chiffres visibles', async () => {
    for (const [p_motif, code] of [
      ['.....', 'motif_trop_court'],
      ['ok ! ok', 'motif_trop_court'],
      ['—————', 'motif_trop_court'],
      ['مزيّف', 'motif_trop_court'], // 4 lettres et une chadda
      ['الـــغـــش', 'motif_trop_court'], // le tatweel n'est pas une lettre
      ['\u2060'.repeat(5), 'texte_invalide'],
      ['\u3164'.repeat(5), 'texte_invalide'],
    ] as const) {
      await expect(
        rpc(db, ADMIN, 'definir_statut_vendeur', { p_vendeur_id: ATELIER_SEFFARINE, p_statut: 'suspendu', p_motif }),
        JSON.stringify(p_motif),
      ).rejects.toMatchObject({ code })
      // Le navigateur bloque les mêmes (les invisibles, la base les refuse à part).
      if (code === 'motif_trop_court') expect(lettresEtChiffres(p_motif), p_motif).toBeLessThan(5)
    }
    expect(await statutVendeur(db, ATELIER_SEFFARINE)).toBe('verifie')
    for (const p_motif of ['غش واضح', '12345', 'ⵜⴰⵎⵙⵍⴰⵢⵜ']) {
      expect(lettresEtChiffres(p_motif), p_motif).toBeGreaterThanOrEqual(5)
      const v = await rpc<{ motif_statut: string }>(db, ADMIN, 'definir_statut_vendeur', { p_vendeur_id: ATELIER_SEFFARINE, p_statut: 'suspendu', p_motif })
      expect(v.motif_statut).toBe(p_motif)
      await rpc(db, ADMIN, 'definir_statut_vendeur', { p_vendeur_id: ATELIER_SEFFARINE, p_statut: 'verifie' })
    }
  })

  it('« autre » exige une précision avec au moins une lettre ou un chiffre', async () => {
    const u = await creerUtilisateur(db)
    const signaler = (p_details: string) =>
      rpc(db, u, 'signaler', { p_cible_type: 'vendeur', p_cible_id: ATELIER_TAZI, p_motif: 'autre', p_details })
    for (const p_details of ['...', '؟!', '— — —', 'ـــ']) {
      await expect(signaler(p_details), p_details).rejects.toMatchObject({ code: 'details_requis' })
      expect(precisionSuffisante(p_details), p_details).toBe(false)
    }
    for (const p_details of ['\u3164', '\u2060\u2060', '\u00ad']) {
      await expect(signaler(p_details), JSON.stringify(p_details)).rejects.toMatchObject({ code: 'texte_invalide' })
    }
    expect(precisionSuffisante('ⵣ')).toBe(true)
    const s = await rpc<{ id: string }>(db, u, 'signaler', { p_cible_type: 'vendeur', p_cible_id: ATELIER_TAZI, p_motif: 'autre', p_details: 'ⵣ' })
    expect(s.id).toBeTruthy()
  })
})

describe('BM-03 relecture 2 · décisions sur une cible qu’on a soi-même signalée', () => {
  let db: Base
  beforeAll(async () => {
    db = await nouvelleBase(true)
  })

  it('qui a signalé une cible ne la retire pas et ne décide d’aucun de ses signalements ; le balayage ne ferme jamais le signalement du décideur', async () => {
    const sien = await rpc<Signalement>(db, MODERATEUR, 'signaler', {
      p_cible_type: 'vendeur',
      p_cible_id: ATELIER_ATTARINE,
      p_motif: 'contrefacon',
      p_details: 'Vu au souk (fictif)',
    })
    // Avant : le retrait passait par 3003 et le balayage fermait aussi son propre signalement.
    await expect(
      rpc(db, MODERATEUR, 'retirer_cible_signalee', { p_signalement_id: SIGNALEMENT_ATTARINE_ARNAQUE, p_motif: 'Paiement hors Basmarket (fictif)' }),
    ).rejects.toMatchObject({ code: 'decision_sur_son_signalement_interdite' })
    await expect(
      rpc(db, MODERATEUR, 'decider_signalement', { p_signalement_id: SIGNALEMENT_ATTARINE_CONTREFACON, p_decision: 'rejete' }),
    ).rejects.toMatchObject({ code: 'decision_sur_son_signalement_interdite' })
    expect(await statutVendeur(db, ATELIER_ATTARINE)).toBe('verifie')
    // La console le lui dit sur chaque signalement de la cible.
    const pourLui = await rpc<Signalement[]>(db, MODERATEUR, 'console_lister_signalements')
    expect(pourLui.find((x) => x.id === SIGNALEMENT_ATTARINE_CONTREFACON)).toMatchObject({ par_moi: false, cible_signalee_par_moi: true })
    expect(pourLui.find((x) => x.id === sien.id)).toMatchObject({ par_moi: true, cible_signalee_par_moi: true })
    const pourAdmin = await rpc<Signalement[]>(db, ADMIN, 'console_lister_signalements')
    expect(pourAdmin.find((x) => x.id === SIGNALEMENT_ATTARINE_CONTREFACON)).toMatchObject({ cible_signalee_par_moi: false })
    // Un autre membre retire : les trois signalements sont retenus, aucun décidé par son auteur.
    await rpc(db, ADMIN, 'retirer_cible_signalee', { p_signalement_id: SIGNALEMENT_ATTARINE_ARNAQUE, p_motif: 'Paiement hors Basmarket (fictif)' })
    expect(await statutVendeur(db, ATELIER_ATTARINE)).toBe('suspendu')
    const lignes = await admin<{ id: string; statut: string; auteur_id: string; decide_par: string }>(
      db,
      `select id, statut, auteur_id, decide_par from public.signalements where cible_id = $1 order by cree_le`,
      [ATELIER_ATTARINE],
    )
    expect(lignes).toHaveLength(3)
    for (const l of lignes) {
      expect(l.statut).toBe('retenu')
      expect(l.decide_par).toBe(ADMIN)
      expect(l.decide_par).not.toBe(l.auteur_id)
    }
  })

  it('le déclencheur refuse toute décision prise par l’auteur du signalement, quel que soit le chemin', async () => {
    const s = await rpc<Signalement>(db, MODERATEUR, 'signaler', {
      p_cible_type: 'vendeur',
      p_cible_id: ATELIER_TISSAGES,
      p_motif: 'arnaque',
      p_details: 'Signalement fictif',
    })
    // Une future fonction security definer qui oublierait le contrôle : écriture en propriétaire, au nom du modérateur.
    await expect(
      db.transaction(async (tx) => {
        await tx.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ sub: MODERATEUR, role: 'authenticated' })])
        await tx.query(`update public.signalements set statut = 'rejete', decision = 'Classé (faux)' where id = $1`, [s.id])
      }),
    ).rejects.toThrow(/decision_sur_son_signalement_interdite/)
    expect(await admin(db, 'select statut, decide_par from public.signalements where id = $1', [s.id])).toEqual([
      { statut: 'ouvert', decide_par: null },
    ])
  })

  it('decider_signalement contrôle le rôle avant la note : un acheteur reçoit acces_refuse', async () => {
    for (const p_note of ['a\u202eb', 'x'.repeat(2001), '\u2060']) {
      await expect(
        rpc(db, LEILA, 'decider_signalement', { p_signalement_id: SIGNALEMENT_ATTARINE_CONTREFACON, p_decision: 'rejete', p_note }),
        p_note.slice(0, 10),
      ).rejects.toMatchObject({ code: 'acces_refuse' })
      await expect(
        rpc(db, LEILA, 'retirer_cible_signalee', { p_signalement_id: SIGNALEMENT_ATTARINE_CONTREFACON, p_motif: p_note }),
        p_note.slice(0, 10),
      ).rejects.toMatchObject({ code: 'acces_refuse' })
    }
  })

  it('les nouvelles aides internes ne sont pas appelables ; lettres_et_chiffres l’est (déclencheur des signalements)', async () => {
    const droits = await admin<{ fonction: string; anon: boolean; authenticated: boolean }>(
      db,
      `select p.oid::regprocedure::text as fonction,
              has_function_privilege('anon', p.oid, 'execute') as anon,
              has_function_privilege('authenticated', p.oid, 'execute') as authenticated
         from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'public' and p.proname in ('verrouiller_cible', 'cible_signalee_par_moi', 'nom_categorie_ecriture_permise', 'lettres_et_chiffres')`,
    )
    expect(droits).toHaveLength(4)
    for (const d of droits) {
      if (d.fonction.startsWith('lettres_et_chiffres(')) expect(d, d.fonction).toMatchObject({ authenticated: true })
      else expect(d, d.fonction).toMatchObject({ anon: false, authenticated: false })
    }
  })
})
