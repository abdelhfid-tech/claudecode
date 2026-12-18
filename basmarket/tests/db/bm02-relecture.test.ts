import { beforeAll, describe, expect, it } from 'vitest'
import { admin, backendDeTest, creerUtilisateur, nouvelleBase, rpc, sql, type Base } from '../aide/base'

// Relecture de sécurité de BM-01 et BM-02 (2026-12-18). Chaque test ci-dessous
// échouait avant les migrations 20261218000310 et 20261218000320.

const ADMIN = '00000000-0000-4000-8000-0000000000a1'
const MODERATEUR = '00000000-0000-4000-8000-0000000000a2'
const VENDEUR_EN_ATTENTE = '00000000-0000-4000-8000-000000000016'
const ATELIER_EN_ATTENTE = '00000000-0000-4000-8000-000000001016'
const ACHETEUR = '00000000-0000-4000-8000-000000000031'

const DEMANDE = { type: 'artisan', nom_atelier: 'Atelier fictif du Derb', metier: 'Potier', souk: 'Aïn Nokbi' }

const allumer = (db: Base, nom: string, allume: boolean) =>
  admin(db, 'update public.interrupteurs set allume = $2 where nom = $1', [nom, allume])

describe('BM-02 (relecture) · « devenir_vendeur » contrôlé côté serveur', () => {
  let db: Base
  beforeAll(async () => {
    db = await nouvelleBase(true)
  })

  it('éteint : une nouvelle demande est refusée (fonction_eteinte) ; une demande existante reste modifiable (suivi)', async () => {
    const id = await creerUtilisateur(db)
    await allumer(db, 'devenir_vendeur', false)
    try {
      await expect(rpc(db, id, 'demander_a_devenir_vendeur', { p_demande: DEMANDE })).rejects.toMatchObject({ code: 'fonction_eteinte' })
      await expect(rpc(db, null, 'demander_a_devenir_vendeur', { p_demande: DEMANDE })).rejects.toMatchObject({ code: 'fonction_eteinte' })
      expect(await admin(db, 'select 1 from public.vendeurs where profil_id = $1', [id])).toHaveLength(0)
      // Convention AGENTS.md : le suivi d'un objet existant ne dépend pas de l'interrupteur.
      await expect(
        rpc(db, VENDEUR_EN_ATTENTE, 'modifier_ma_demande_vendeur', { p_demande: { ...DEMANDE, nom_atelier: 'Babouches Fassi' } }),
      ).resolves.toMatchObject({ statut: 'en_attente' })
    } finally {
      await allumer(db, 'devenir_vendeur', true)
    }
  })

  it('éteint : la requête directe sur la table ne contourne pas l’interrupteur', async () => {
    const id = await creerUtilisateur(db)
    await allumer(db, 'devenir_vendeur', false)
    try {
      await expect(
        sql(db, id, `insert into public.vendeurs (profil_id, type, nom_atelier) values ($1, 'particulier', 'Grenier fictif')`, [id]),
      ).rejects.toThrow(/permission denied/)
      await expect(
        sql(db, VENDEUR_EN_ATTENTE, `update public.vendeurs set nom_atelier = 'Autre nom' where id = $1`, [ATELIER_EN_ATTENTE]),
      ).rejects.toThrow(/permission denied/)
    } finally {
      await allumer(db, 'devenir_vendeur', true)
    }
  })

  it('allumage progressif : la fonction répond aux seuls profils choisis', async () => {
    const choisi = await creerUtilisateur(db)
    const autre = await creerUtilisateur(db)
    await allumer(db, 'devenir_vendeur', false)
    await admin(db, `update public.interrupteurs set pour_profils = array[$1::uuid] where nom = 'devenir_vendeur'`, [choisi])
    try {
      await expect(rpc(db, choisi, 'demander_a_devenir_vendeur', { p_demande: DEMANDE })).resolves.toMatchObject({ statut: 'en_attente' })
      await expect(rpc(db, autre, 'demander_a_devenir_vendeur', { p_demande: DEMANDE })).rejects.toMatchObject({ code: 'fonction_eteinte' })
    } finally {
      await admin(db, `update public.interrupteurs set pour_profils = '{}', allume = true where nom = 'devenir_vendeur'`)
    }
  })

  it('un nom d’atelier de 50 000 espaces ne passe ni par la table ni par la fonction', async () => {
    const id = await creerUtilisateur(db)
    const espaces = ' '.repeat(50_000)
    await expect(
      sql(db, id, `insert into public.vendeurs (profil_id, type, nom_atelier) values ($1, 'particulier', $2)`, [id, `${espaces}ab`]),
    ).rejects.toThrow(/permission denied/)
    await expect(
      rpc(db, id, 'demander_a_devenir_vendeur', { p_demande: { type: 'particulier', nom_atelier: `a${espaces}b` } }),
    ).rejects.toMatchObject({ code: 'texte_trop_long' })
    await expect(
      rpc(db, id, 'demander_a_devenir_vendeur', { p_demande: { type: 'particulier', nom_atelier: `a${' '.repeat(1500)}b` } }),
    ).resolves.toMatchObject({ nom_atelier: 'a b' })
  })

  it('deux demandes simultanées : la seconde reçoit demande_deja_faite, pas une erreur technique', async () => {
    const id = await creerUtilisateur(db)
    // Simule l'autre transaction qui gagne la course : entre le contrôle
    // « déjà une demande ? » et l'insertion, une ligne apparaît pour ce profil.
    await admin(db, `create table public.course_fictive (fait boolean)`)
    await admin(
      db,
      `create function public.course_fictive() returns trigger language plpgsql as $$
       begin
         if not exists (select 1 from public.course_fictive) then
           insert into public.course_fictive values (true);
           insert into public.vendeurs (profil_id, type, nom_atelier) values (new.profil_id, 'particulier', 'Premier clic');
         end if;
         return new;
       end $$`,
    )
    await admin(db, `create trigger course_fictive before insert on public.vendeurs for each row execute function public.course_fictive()`)
    try {
      await expect(rpc(db, id, 'demander_a_devenir_vendeur', { p_demande: DEMANDE })).rejects.toMatchObject({ code: 'demande_deja_faite' })
    } finally {
      await admin(db, 'drop trigger course_fictive on public.vendeurs')
      await admin(db, 'drop function public.course_fictive()')
      await admin(db, 'drop table public.course_fictive')
    }
  })
})

describe('BM-02 (relecture) · textes propres', () => {
  let db: Base
  beforeAll(async () => {
    db = await nouvelleBase(true)
  })

  it.each([
    ['inversion du sens d’écriture (U+202E)', 'Atelier \u202Eeimaj'],
    ['isolat de sens (U+2066)', 'Atelier \u2066x\u2069'],
    ['espace invisible (U+200B)', 'Ate\u200Blier'],
    ['caractère de contrôle (U+0007)', 'Atelier\u0007'],
    ['marque d’ordre (U+FEFF)', '\uFEFFAtelier'],
  ])('refuse un nom d’atelier avec %s', async (_quoi, nom) => {
    const id = await creerUtilisateur(db)
    await expect(rpc(db, id, 'demander_a_devenir_vendeur', { p_demande: { ...DEMANDE, nom_atelier: nom } })).rejects.toMatchObject({
      code: 'texte_invalide',
    })
  })

  it('rogne et regroupe les blancs (tabulation, retour à la ligne, espace insécable) ; garde l’arabe et le tifinagh', async () => {
    const id = await creerUtilisateur(db)
    const v = await rpc<{ nom_atelier: string; metier: string; souk: string }>(db, id, 'demander_a_devenir_vendeur', {
      p_demande: { ...DEMANDE, nom_atelier: '  Atelier\t\tdu\nDerb\u00A0 ', metier: ' نجار ', souk: 'ⴼⴰⵙ\u200D' },
    })
    expect(v).toMatchObject({ nom_atelier: 'Atelier du Derb', metier: 'نجار', souk: 'ⴼⴰⵙ\u200D' })
    const m = await rpc<{ nom_atelier: string }>(db, id, 'modifier_ma_demande_vendeur', {
      p_demande: { ...DEMANDE, nom_atelier: 'Nom\r\nfictif' },
    })
    expect(m.nom_atelier).toBe('Nom fictif')
    await expect(
      rpc(db, id, 'modifier_ma_demande_vendeur', { p_demande: { ...DEMANDE, nom_atelier: 'Nom \u202Efictif' } }),
    ).rejects.toMatchObject({ code: 'texte_invalide' })
  })

  it('le nom affiché : nettoyé par modifier_mon_profil, refusé s’il retourne le sens d’écriture', async () => {
    const c = await rpc<{ profil: { nom_affiche: string } }>(db, ACHETEUR, 'modifier_mon_profil', { p_nom_affiche: ' Leïla\n Benali ' })
    expect(c.profil.nom_affiche).toBe('Leïla Benali')
    await expect(rpc(db, ACHETEUR, 'modifier_mon_profil', { p_nom_affiche: 'Leïla \u202Eilaneb' })).rejects.toMatchObject({
      code: 'texte_invalide',
    })
    await expect(rpc(db, ACHETEUR, 'modifier_mon_profil', { p_nom_affiche: 'x'.repeat(61) })).rejects.toMatchObject({
      code: 'nom_affiche_invalide',
    })
    await expect(rpc(db, null, 'modifier_mon_profil', { p_nom_affiche: 'Personne' })).rejects.toMatchObject({ code: 'connexion_requise' })
  })
})

describe('BM-02 (relecture) · l’équipe décide sur la version qu’elle a lue', () => {
  let db: Base
  beforeAll(async () => {
    db = await nouvelleBase(true)
  })

  it('si le vendeur a modifié sa demande entre-temps, la vérification est refusée (demande_modifiee)', async () => {
    const id = await creerUtilisateur(db)
    const v = await rpc<{ id: string; modifie_le: string }>(db, id, 'demander_a_devenir_vendeur', { p_demande: DEMANDE })
    const lue = (await rpc<{ vendeur: { modifie_le: string } }>(db, MODERATEUR, 'console_vendeur', { p_vendeur_id: v.id })).vendeur
    // Le vendeur change son nom pendant que l'équipe lit la fiche.
    await rpc(db, id, 'modifier_ma_demande_vendeur', { p_demande: { ...DEMANDE, nom_atelier: 'Nom changé en douce' } })
    await expect(
      rpc(db, MODERATEUR, 'definir_statut_vendeur', { p_vendeur_id: v.id, p_statut: 'verifie', p_motif: null, p_modifie_le: lue.modifie_le }),
    ).rejects.toMatchObject({ code: 'demande_modifiee' })
    const [x] = await admin<{ statut: string }>(db, 'select statut from public.vendeurs where id = $1', [v.id])
    expect(x.statut).toBe('en_attente')
    // Relue, la fiche se vérifie.
    const relue = (await rpc<{ vendeur: { modifie_le: string } }>(db, MODERATEUR, 'console_vendeur', { p_vendeur_id: v.id })).vendeur
    await expect(
      rpc(db, MODERATEUR, 'definir_statut_vendeur', { p_vendeur_id: v.id, p_statut: 'verifie', p_motif: null, p_modifie_le: relue.modifie_le }),
    ).resolves.toMatchObject({ statut: 'verifie' })
    // Une seconde décision sur la même version lue (deux membres de l'équipe en même temps) est refusée aussi.
    await expect(
      rpc(db, ADMIN, 'definir_statut_vendeur', { p_vendeur_id: v.id, p_statut: 'suspendu', p_motif: 'Motif fictif', p_modifie_le: relue.modifie_le }),
    ).rejects.toMatchObject({ code: 'demande_modifiee' })
    await expect(
      rpc(db, MODERATEUR, 'definir_statut_vendeur', { p_vendeur_id: v.id, p_statut: 'verifie', p_motif: null, p_modifie_le: null }),
    ).rejects.toMatchObject({ code: 'modification_invalide' })
  })

  it('hors équipe, la version à quatre paramètres refuse comme l’autre', async () => {
    await expect(
      rpc(db, VENDEUR_EN_ATTENTE, 'definir_statut_vendeur', {
        p_vendeur_id: ATELIER_EN_ATTENTE,
        p_statut: 'verifie',
        p_motif: null,
        p_modifie_le: new Date().toISOString(),
      }),
    ).rejects.toMatchObject({ code: 'acces_refuse' })
  })
})

describe('BM-02 (relecture) · rôles : paramètres absents ou inconnus', () => {
  let db: Base
  beforeAll(async () => {
    db = await nouvelleBase(true)
  })

  it('un rôle absent ou inconnu est refusé (role_invalide), un profil absent aussi (profil_inconnu)', async () => {
    await expect(rpc(db, ADMIN, 'attribuer_role', { p_profil_id: ACHETEUR, p_role: null })).rejects.toMatchObject({ code: 'role_invalide' })
    await expect(rpc(db, ADMIN, 'retirer_role', { p_profil_id: ACHETEUR, p_role: null })).rejects.toMatchObject({ code: 'role_invalide' })
    await expect(rpc(db, ADMIN, 'retirer_role', { p_profil_id: ACHETEUR, p_role: 'pirate' })).rejects.toMatchObject({ code: 'role_invalide' })
    await expect(rpc(db, ADMIN, 'attribuer_role', { p_profil_id: null, p_role: 'moderateur' })).rejects.toMatchObject({ code: 'profil_inconnu' })
    await expect(rpc(db, ADMIN, 'retirer_role', { p_profil_id: null, p_role: 'moderateur' })).rejects.toMatchObject({ code: 'profil_inconnu' })
  })

  it('sans connexion, les fonctions de l’équipe ne sont même pas appelables (acces_refuse)', async () => {
    for (const [fonction, args] of [
      ['attribuer_role', { p_profil_id: ACHETEUR, p_role: 'moderateur' }],
      ['retirer_role', { p_profil_id: ACHETEUR, p_role: 'moderateur' }],
      ['definir_statut_vendeur', { p_vendeur_id: ATELIER_EN_ATTENTE, p_statut: 'verifie' }],
      ['basculer_interrupteur', { p_nom: 'demo', p_allume: true }],
    ] as const) {
      await expect(rpc(db, null, fonction, args), fonction).rejects.toMatchObject({ code: 'acces_refuse' })
    }
  })
})

describe('BM-02 (relecture) · les déclencheurs gardent la table même si un droit est rouvert par erreur', () => {
  let db: Base
  beforeAll(async () => {
    db = await nouvelleBase(true)
    // On rouvre le droit update, comme une erreur de migration le ferait.
    await admin(db, 'grant update on public.profils, public.vendeurs to authenticated')
  })

  it('un utilisateur ne change ni ses rôles ni son identifiant', async () => {
    await expect(
      sql(db, ACHETEUR, `update public.profils set roles = array['acheteur','administrateur'] where id = $1`, [ACHETEUR]),
    ).rejects.toThrow(/acces_refuse/)
    await expect(sql(db, ACHETEUR, `update public.profils set id = gen_random_uuid() where id = $1`, [ACHETEUR])).rejects.toThrow(
      /acces_refuse/,
    )
  })

  it('un vendeur ne change ni son statut, ni son motif, ni sa date de vérification, ni le profil de l’atelier', async () => {
    for (const changement of [`statut = 'verifie'`, `motif_statut = 'x'`, 'verifie_le = now()', `profil_id = '${ACHETEUR}'`]) {
      await expect(
        sql(db, VENDEUR_EN_ATTENTE, `update public.vendeurs set ${changement} where id = $1`, [ATELIER_EN_ATTENTE]),
        changement,
      ).rejects.toThrow(/acces_refuse/)
    }
  })
})

describe('BM-02 (relecture) · téléphone', () => {
  let db: Base
  beforeAll(async () => {
    db = await nouvelleBase()
  })

  it.each([
    ['212612345678', '+212612345678'],
    ['+٢١٢ ٦١٢ ٣٤ ٥٦ ٧٨', '+212612345678'],
    ['۰۰۲۱۲۶۱۲۳۴۵۶۷۸', '+212612345678'],
    ['00212612345678', '+212612345678'],
    ['', null],
    ['  ', null],
    ['abc', null],
    [null, null],
  ])('normaliser_telephone(%j) = %j', async (entree, attendu) => {
    const [r] = await admin<{ t: string | null }>(db, 'select public.normaliser_telephone($1) as t', [entree])
    expect(r.t).toBe(attendu)
  })
})

describe('BM-02 (relecture) · inscription refusée quand la connexion est éteinte (crochet Supabase Auth)', () => {
  let db: Base
  beforeAll(async () => {
    db = await nouvelleBase(true)
  })

  const crochet = async (evenement: object) =>
    (await admin<{ r: { error?: { http_code: number; message: string } } }>(db, 'select public.avant_creation_compte($1::jsonb) as r', [
      JSON.stringify(evenement),
    ]))[0].r
  const parTelephone = { user: { phone: '212699001122', app_metadata: { provider: 'phone' } } }
  const parCourriel = { user: { email: 'fictif@exemple.invalid', app_metadata: { provider: 'email' } } }

  it('allumée : le téléphone et le courriel sont acceptés ; un autre fournisseur, jamais', async () => {
    expect(await crochet(parTelephone)).toEqual({})
    expect(await crochet(parCourriel)).toEqual({})
    expect(await crochet({ user: { email: 'x@exemple.invalid', app_metadata: { provider: 'google' } } })).toEqual({
      error: { http_code: 403, message: 'acces_refuse' },
    })
    expect(await crochet({ user: { app_metadata: { provider: 'anonymous' } } })).toMatchObject({ error: { message: 'acces_refuse' } })
  })

  it('« connexion » éteinte : aucun compte ne se crée ; « connexion_courriel » éteinte : pas par courriel', async () => {
    await allumer(db, 'connexion_courriel', false)
    expect(await crochet(parTelephone)).toEqual({})
    expect(await crochet(parCourriel)).toEqual({ error: { http_code: 403, message: 'fonction_eteinte' } })
    await allumer(db, 'connexion', false)
    expect(await crochet(parTelephone)).toEqual({ error: { http_code: 403, message: 'fonction_eteinte' } })
    await allumer(db, 'connexion', true)
    await allumer(db, 'connexion_courriel', true)
  })

  it('le crochet n’est pas appelable depuis l’application', async () => {
    await expect(rpc(db, null, 'avant_creation_compte', { event: parTelephone })).rejects.toMatchObject({ code: 'acces_refuse' })
    await expect(rpc(db, ACHETEUR, 'avant_creation_compte', { event: parTelephone })).rejects.toMatchObject({ code: 'acces_refuse' })
  })

  it('la doublure fait comme Supabase : connexion éteinte, un numéro inconnu ne reçoit pas de code ; un compte existant, si', async () => {
    const backend = backendDeTest(db)
    await allumer(db, 'connexion', false)
    try {
      await expect(backend.auth.envoyerCode('+212699887700')).rejects.toMatchObject({ code: 'fonction_eteinte' })
      await expect(backend.auth.envoyerLienCourriel('inconnu@exemple.invalid')).rejects.toMatchObject({ code: 'fonction_eteinte' })
      expect(await admin(db, `select 1 from auth.users where phone = '212699887700'`)).toHaveLength(0)
      // L'administratrice fictive du seed (Salma) peut toujours se connecter pour rallumer.
      const [salma] = await admin<{ phone: string }>(db, 'select phone from auth.users where id = $1', [ADMIN])
      const { codeAffiche } = await backend.auth.envoyerCode(`+${salma.phone}`)
      await expect(backend.auth.verifierCode(`+${salma.phone}`, codeAffiche!)).resolves.toMatchObject({ userId: ADMIN })
    } finally {
      await allumer(db, 'connexion', true)
    }
  })
})
