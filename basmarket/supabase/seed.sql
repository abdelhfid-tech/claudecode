-- Données de préproduction et de démonstration : FICTIVES uniquement.
-- Jamais exécuté en production. Idempotent.
-- Chaque brique ajoute sa section, dans l'ordre des briques.

-- BM-01 · En préproduction, toutes les fonctions sont allumées.
update public.interrupteurs set allume = true;

-- BM-02 · Comptes et rôles. Comptes FICTIFS : UUID fixes et lisibles,
-- numéros fictifs +2126000000xx (01-03 équipe, 11-20 vendeurs, 31-35 acheteurs).
-- auth.users.phone est écrit SANS « + », comme le fait Supabase Auth (GoTrue) :
-- sinon une connexion au 06 00 00 00 31 créerait un nouveau compte vide.
-- aud, role, instance_id, phone_confirmed_at et les jetons vides sont ceux que
-- GoTrue attend (à vérifier avec `supabase db push` avant de cocher le critère
-- sur la vraie préproduction ; d'ici là, l'aperçu est déployé en mode démo).
-- Le déclencheur creer_profil_apres_inscription crée les profils (avec « + »).
insert into auth.users (
  instance_id, id, aud, role, phone, phone_confirmed_at, raw_user_meta_data,
  confirmation_token, recovery_token, email_change_token_new, email_change, created_at, updated_at
) values
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-0000000000a1', 'authenticated', 'authenticated', '212600000001', now(), '{"nom_affiche": "Salma Alaoui", "langue": "fr"}', '', '', '', '', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-0000000000a2', 'authenticated', 'authenticated', '212600000002', now(), '{"nom_affiche": "Karim Saidi", "langue": "ar"}', '', '', '', '', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-0000000000a3', 'authenticated', 'authenticated', '212600000003', now(), '{"nom_affiche": "Hamza Ouazzani", "langue": "ar"}', '', '', '', '', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-000000000011', 'authenticated', 'authenticated', '212600000011', now(), '{"nom_affiche": "Maâlem Driss Benjelloun", "langue": "ar"}', '', '', '', '', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-000000000012', 'authenticated', 'authenticated', '212600000012', now(), '{"nom_affiche": "Fatima Zahra Tazi", "langue": "ar"}', '', '', '', '', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-000000000013', 'authenticated', 'authenticated', '212600000013', now(), '{"nom_affiche": "Youssef El Alami", "langue": "fr"}', '', '', '', '', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-000000000014', 'authenticated', 'authenticated', '212600000014', now(), '{"nom_affiche": "Hassan Berrada", "langue": "ar"}', '', '', '', '', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-000000000015', 'authenticated', 'authenticated', '212600000015', now(), '{"nom_affiche": "Khadija Idrissi", "langue": "ar"}', '', '', '', '', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-000000000016', 'authenticated', 'authenticated', '212600000016', now(), '{"nom_affiche": "Abdelkrim Fassi", "langue": "ar"}', '', '', '', '', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-000000000017', 'authenticated', 'authenticated', '212600000017', now(), '{"nom_affiche": "Rachid Chraïbi", "langue": "fr"}', '', '', '', '', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-000000000018', 'authenticated', 'authenticated', '212600000018', now(), '{"nom_affiche": "BASMA HOME", "langue": "fr"}', '', '', '', '', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-000000000019', 'authenticated', 'authenticated', '212600000019', now(), '{"nom_affiche": "Samira Lahlou", "langue": "fr"}', '', '', '', '', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-000000000020', 'authenticated', 'authenticated', '212600000020', now(), '{"nom_affiche": "Omar Kettani", "langue": "ar"}', '', '', '', '', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-000000000031', 'authenticated', 'authenticated', '212600000031', now(), '{"nom_affiche": "Leïla Benali", "langue": "fr"}', '', '', '', '', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-000000000032', 'authenticated', 'authenticated', '212600000032', now(), '{"nom_affiche": "Mehdi Amrani", "langue": "ar"}', '', '', '', '', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-000000000033', 'authenticated', 'authenticated', '212600000033', now(), '{"nom_affiche": "Sophie Martin", "langue": "fr"}', '', '', '', '', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-000000000034', 'authenticated', 'authenticated', '212600000034', now(), '{"nom_affiche": "Carlos Ruiz", "langue": "es"}', '', '', '', '', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-000000000035', 'authenticated', 'authenticated', '212600000035', now(), '{"nom_affiche": "Aïcha Bennani", "langue": "ar"}', '', '', '', '', now(), now())
on conflict (id) do nothing;

-- Rôles de l'équipe et des vendeurs vérifiés ou suspendus (le seed s'exécute
-- en propriétaire de la base : le garde-fou des rôles ne s'applique pas).
update public.profils set roles = array['acheteur', 'administrateur'] where id = '00000000-0000-4000-8000-0000000000a1';
update public.profils set roles = array['acheteur', 'moderateur'] where id = '00000000-0000-4000-8000-0000000000a2';
update public.profils set roles = array['acheteur', 'coursier'] where id = '00000000-0000-4000-8000-0000000000a3';

insert into public.vendeurs (id, profil_id, type, nom_atelier, metier, souk, statut, motif_statut, modes_vente, verifie_le) values
  ('00000000-0000-4000-8000-000000001011', '00000000-0000-4000-8000-000000000011', 'artisan', 'Dinanderie Benjelloun', 'Dinandier (cuivre et laiton)', 'Seffarine', 'verifie', null, array['en_stock', 'sur_commande'], now()),
  ('00000000-0000-4000-8000-000000001012', '00000000-0000-4000-8000-000000000012', 'artisan', 'Maroquinerie Tazi', 'Maroquinière (cuir tanné)', 'Chouara', 'verifie', null, array['en_stock', 'sur_commande'], now()),
  ('00000000-0000-4000-8000-000000001013', '00000000-0000-4000-8000-000000000013', 'artisan', 'Atelier du cèdre', 'Ébéniste (bois de cèdre)', 'Nejjarine', 'verifie', null, array['sur_commande'], now()),
  ('00000000-0000-4000-8000-000000001014', '00000000-0000-4000-8000-000000000014', 'artisan', 'Poterie Berrada', 'Potier (céramique bleue de Fès)', 'Aïn Nokbi', 'verifie', null, array['en_stock'], now()),
  ('00000000-0000-4000-8000-000000001015', '00000000-0000-4000-8000-000000000015', 'artisan', 'Tissages Idrissi', 'Tisserande (brocart et sabra)', 'Kissariat Al Kifah', 'verifie', null, array['en_stock', 'sur_commande'], now()),
  ('00000000-0000-4000-8000-000000001016', '00000000-0000-4000-8000-000000000016', 'artisan', 'Babouches Fassi', 'Babouchier', 'Aïn Allou', 'en_attente', null, array['en_stock'], null),
  ('00000000-0000-4000-8000-000000001017', '00000000-0000-4000-8000-000000000017', 'commercant', 'Bazar Attarine', 'Objets d''art et décoration', 'Attarine', 'verifie', null, array['en_stock'], now()),
  ('00000000-0000-4000-8000-000000001018', '00000000-0000-4000-8000-000000000018', 'commercant', 'BASMA HOME', 'Boutique de décoration et d''artisanat', 'Fès', 'verifie', null, array['en_stock', 'sur_commande'], now()),
  ('00000000-0000-4000-8000-000000001019', '00000000-0000-4000-8000-000000000019', 'particulier', 'Le grenier de Samira', '', '', 'verifie', null, array['en_stock'], now()),
  ('00000000-0000-4000-8000-000000001020', '00000000-0000-4000-8000-000000000020', 'commercant', 'Lanternes Kettani', 'Lanternes et luminaires', 'Seffarine', 'suspendu', 'Pièces non conformes à leur description (motif fictif)', array['en_stock'], now())
on conflict (profil_id) do nothing;

-- Le rôle vendeur suit le statut (voir definir_statut_vendeur) : vérifié ou suspendu.
update public.profils set roles = array['acheteur', 'vendeur']
 where id in (select profil_id from public.vendeurs where statut in ('verifie', 'suspendu'));

update public.interrupteurs set allume = true where nom in ('connexion', 'connexion_courriel', 'devenir_vendeur');

-- BM-03 · Console. Signalements et historique du journal FICTIFS.
-- Les signalements visent des ateliers du seed BM-02 (les pièces et les avis
-- arrivent avec BM-04 et BM-12). Écrits en propriétaire de la base, sans
-- personne de connectée : le déclencheur les prend tels quels.
insert into public.signalements (id, cible_type, cible_id, motif, details, auteur_id, statut, cible_retiree, decision, decide_par, decide_le, cree_le) values
  ('00000000-0000-4000-8000-000000003001', 'vendeur', '00000000-0000-4000-8000-000000001017', 'contrefacon',
   'Des lanternes présentées comme signées par un maâlem connu, à un prix très bas (signalement fictif).',
   '00000000-0000-4000-8000-000000000031', 'ouvert', false, null, null, null, now() - interval '2 days'),
  ('00000000-0000-4000-8000-000000003002', 'vendeur', '00000000-0000-4000-8000-000000001019', 'autre',
   'Un plateau en cuivre annoncé « ancien » semble neuf : une particulière peut-elle le vendre ? (signalement fictif)',
   '00000000-0000-4000-8000-000000000033', 'ouvert', false, null, null, null, now() - interval '5 hours'),
  ('00000000-0000-4000-8000-000000003003', 'vendeur', '00000000-0000-4000-8000-000000001017', 'arnaque',
   'Le vendeur m''a proposé de payer par virement, hors de Basmarket (signalement fictif).',
   '00000000-0000-4000-8000-000000000034', 'ouvert', false, null, null, null, now() - interval '1 day'),
  ('00000000-0000-4000-8000-000000003004', 'vendeur', '00000000-0000-4000-8000-000000001011', 'faux_atelier',
   'Je n''ai pas trouvé l''atelier dans le souk (signalement fictif).',
   '00000000-0000-4000-8000-000000000032', 'rejete', false,
   'Atelier bien présent au souk Seffarine, vérifié sur place (note fictive).',
   '00000000-0000-4000-8000-0000000000a2', now() - interval '3 days', now() - interval '4 days'),
  ('00000000-0000-4000-8000-000000003005', 'vendeur', '00000000-0000-4000-8000-000000001020', 'autre',
   'Lanterne reçue en tôle peinte, annoncée en laiton (signalement fictif).',
   '00000000-0000-4000-8000-000000000035', 'retenu', true,
   'Pièces non conformes à leur description (motif fictif)',
   '00000000-0000-4000-8000-0000000000a1', now() - interval '6 days', now() - interval '7 days')
on conflict (id) do nothing;

-- Historique fictif du journal, une seule fois (repéré par details.seed) :
-- les mêmes lignes que celles qu'écrivent la console et ses déclencheurs.
insert into public.journal (cree_le, auteur_id, auteur_nom, auteur_roles, action, cible_type, cible_id, cible_libelle, details)
select x.cree_le, x.auteur_id::uuid, x.auteur_nom, x.auteur_roles, x.action, x.cible_type, x.cible_id, x.cible_libelle, x.details::jsonb
  from (values
    (now() - interval '8 days', '00000000-0000-4000-8000-0000000000a1', 'Salma Alaoui', array['acheteur', 'administrateur'],
     'vendeur.verifie', 'vendeur', '00000000-0000-4000-8000-000000001011', 'Dinanderie Benjelloun',
     '{"avant": "en_attente", "apres": "verifie", "motif": null, "seed": "bm03-1"}'),
    (now() - interval '7 days 2 hours', '00000000-0000-4000-8000-0000000000a2', 'Karim Saidi', array['acheteur', 'moderateur'],
     'vendeur.verifie', 'vendeur', '00000000-0000-4000-8000-000000001012', 'Maroquinerie Tazi',
     '{"avant": "en_attente", "apres": "verifie", "motif": null, "seed": "bm03-2"}'),
    (now() - interval '6 days 1 minute', '00000000-0000-4000-8000-0000000000a1', 'Salma Alaoui', array['acheteur', 'administrateur'],
     'vendeur.suspendu', 'vendeur', '00000000-0000-4000-8000-000000001020', 'Lanternes Kettani',
     '{"avant": "verifie", "apres": "suspendu", "motif": "Pièces non conformes à leur description (motif fictif)", "seed": "bm03-3"}'),
    (now() - interval '6 days', '00000000-0000-4000-8000-0000000000a1', 'Salma Alaoui', array['acheteur', 'administrateur'],
     'signalement.retenu', 'signalement', '00000000-0000-4000-8000-000000003005', 'Lanternes Kettani',
     '{"cible_type": "vendeur", "cible_id": "00000000-0000-4000-8000-000000001020", "motif": "autre", "decision": "Pièces non conformes à leur description (motif fictif)", "cible_retiree": true, "seed": "bm03-4"}'),
    (now() - interval '3 days', '00000000-0000-4000-8000-0000000000a2', 'Karim Saidi', array['acheteur', 'moderateur'],
     'signalement.rejete', 'signalement', '00000000-0000-4000-8000-000000003004', 'Dinanderie Benjelloun',
     '{"cible_type": "vendeur", "cible_id": "00000000-0000-4000-8000-000000001011", "motif": "faux_atelier", "decision": "Atelier bien présent au souk Seffarine, vérifié sur place (note fictive).", "cible_retiree": false, "seed": "bm03-5"}')
  ) as x(cree_le, auteur_id, auteur_nom, auteur_roles, action, cible_type, cible_id, cible_libelle, details)
 where not exists (select 1 from public.journal j where j.details ->> 'seed' = x.details::jsonb ->> 'seed')
 order by x.cree_le;

update public.interrupteurs set allume = true where nom = 'signaler' and not allume;

-- BM-04 · Pièces et vitrine. Pièces, photos et traductions FICTIVES.
-- 30 pièces (00000000-0000-4000-8000-0000000040NN) des ateliers du seed BM-02 :
-- 22 en vitrine ; 2 « à relire » (première pièce du Bazar Attarine, dont une
-- photo principale de 480 × 480 px) ; 1 retirée ; des brouillons ; 1 pièce
-- publiée d'un atelier suspendu (cachée). Les photos sont des illustrations
-- SVG dessinées par src/features/pieces/fictives.ts (mêmes identifiants et
-- mêmes chemins) : la démo les dépose dans sa doublure du stockage ;
-- `node scripts/pieces-fictives.mjs <dossier>` les écrit pour le bucket
-- « pieces » de la préproduction. Écrit en propriétaire de la base : les
-- déclencheurs tiennent quand même les règles R6 (catégorie, particulier).
insert into public.pieces (
  id, vendeur_id, categorie_id, titre, description, langue_origine, origine_texte, prix_centimes, etat, mode_vente,
  delai_jours, stock, statut, motif_statut, longueur_mm, largeur_mm, hauteur_mm, poids_g, matieres, fragile,
  contact_alimentaire, cree_le, cree_par, modifie_le, soumise_le, soumise_par, relue_le, relue_par, publiee_le, retiree_le,
  contenu_modifie_le, accord_atelier_le, accord_atelier_note, accord_atelier_par
)
select ('00000000-0000-4000-8000-0000000040' || lpad(x.n::text, 2, '0'))::uuid,
       ('00000000-0000-4000-8000-0000000010' || x.vendeur)::uuid,
       c.id, x.titre, x.description, x.langue, x.origine, x.prix_dh::bigint * 100, x.etat, x.mode,
       x.delai::integer, x.stock::integer, x.statut, x.motif,
       x.longueur::integer, x.largeur::integer, x.hauteur::integer, x.poids::integer, x.matieres::text[], x.fragile,
       x.contact,
       now() - x.cree::interval, '00000000-0000-4000-8000-0000000000a1'::uuid,
       coalesce(now() - x.retiree::interval, now() - x.publiee::interval, now() - x.soumise::interval, now() - x.cree::interval),
       -- Envoyée : une première pièce attend la relecture quelques heures.
       case when x.publiee is not null then now() - x.publiee::interval - case when x.premiere then interval '3 hours' else interval '0' end
            else now() - x.soumise::interval end,
       case when x.publiee is not null or x.soumise is not null then '00000000-0000-4000-8000-0000000000a1'::uuid end,
       case when x.premiere then now() - x.publiee::interval end,
       case when x.premiere then '00000000-0000-4000-8000-0000000000a2'::uuid end,
       now() - x.publiee::interval, now() - x.retiree::interval,
       -- Accord de l'atelier sur le prix et la fiche (R1), noté à l'envoi ;
       -- les brouillons n'en ont pas encore (fictif).
       now() - x.cree::interval,
       case when x.statut <> 'brouillon' then
         case when x.publiee is not null then now() - x.publiee::interval - case when x.premiere then interval '3 hours' else interval '0' end
              else now() - x.soumise::interval end end,
       case when x.statut <> 'brouillon' then 'Prix et fiche relus avec l''atelier, sur place, en darija (accord fictif).' else '' end,
       case when x.statut <> 'brouillon' then '00000000-0000-4000-8000-0000000000a1'::uuid end
  from (values
    -- Dinanderie Benjelloun (artisan, Seffarine)
    (1, '11', 'cuivre_laiton', 'صينية نحاسية منقوشة باليد، 60 سم',
     'صينية من النحاس الأحمر، مطروقة ومنقوشة باليد في ورشتنا بسوق الصفارين. في وسطها نجمة ثمانية تحيط بها زخارف نباتية. تصلح للتقديم أو للزينة فوق حامل من الخشب. تُنظَّف بقطعة قماش ناعمة وقليل من الليمون.',
     'ar', 'vendeur', 1450, 'neuf', 'en_stock', null, 2, 'publiee', null, 600, 600, 30, 2400, '{cuivre}', false, false,
     '30 days', '20 days', true, null, null),
    (2, '11', 'cuivre_laiton', 'فانوس نحاسي مخرّم بزجاج ملوّن',
     'فانوس من النحاس الأصفر، مخرّم يدويًا بنقوش نجمية، بزجاج ملوّن. يُصنع حسب الطلب في 21 يومًا تقريبًا، ويمكن اختيار ألوان الزجاج. يُسلَّم مجهّزًا بسلك كهربائي وقاعدة مصباح.',
     'ar', 'vendeur', 2800, 'neuf', 'sur_commande', 21, null, 'publiee', null, 250, 250, 650, 3200, '{laiton,verre}', true, false,
     '14 days', '10 hours', false, null, null),
    (3, '11', 'cuivre_laiton', 'برّاد شاي تقليدي من المايشور',
     'برّاد لإعداد الشاي، مصنوع يدويًا من المايشور ومنقوش بزخارف دقيقة. يسع لترًا واحدًا تقريبًا، ومقبضه معزول حتى لا يسخن. يُغسل باليد بالماء الدافئ.',
     'ar', 'vendeur', 650, 'neuf', 'en_stock', null, 4, 'publiee', null, 180, 120, 220, 650, '{maillechort}', false, true,
     '9 days', '2 days', false, null, null),
    (4, '11', 'cuivre_laiton', 'Seau de hammam en cuivre martelé',
     'Petit seau de hammam en cuivre martelé, anse en laiton. Il sert aussi de cache-pot ou de seau à glace. Fait main au souk Seffarine.',
     'fr', 'vendeur', 520, 'neuf', 'en_stock', null, 3, 'publiee', null, 220, 220, 200, 1100, '{cuivre,laiton}', false, false,
     '8 days', '4 days 4 hours', false, null, null),
    -- Maroquinerie Tazi (artisane, Chouara)
    (5, '12', 'cuir', 'بوف جلدي مطرّز من جلد الماعز',
     'بوف من جلد الماعز المدبوغ في دار الدباغة شوارة، مطرّز يدويًا بخيوط ملوّنة. يُرسَل فارغًا ليسهل شحنه، ويُحشى بالقماش أو القطن عند الوصول. قطره 50 سم.',
     'ar', 'vendeur', 900, 'neuf', 'en_stock', null, 5, 'publiee', null, 500, 500, 300, 1800, '{cuir_chevre}', false, false,
     '25 days', '8 hours', true, null, null),
    (6, '12', 'cuir', 'حقيبة يد من الجلد البني',
     'حقيبة يد من جلد البقر المدبوغ بالطريقة التقليدية، مخيطة باليد، بإبزيم من النحاس الأصفر. تُصنع حسب الطلب في عشرة أيام، ويمكن اختيار لون الجلد.',
     'ar', 'vendeur', 1200, 'neuf', 'sur_commande', 10, null, 'publiee', null, 320, 100, 260, 900, '{cuir_vache,laiton}', false, false,
     '12 days', '2 days 5 hours', false, null, null),
    (7, '12', 'cuir', 'Porte-documents en cuir',
     'Porte-documents en cuir de vache, deux sangles, doublure en coton. Pour un ordinateur de 14 pouces.',
     'fr', 'vendeur', 1500, 'neuf', 'en_stock', null, 2, 'publiee', null, null, null, null, null, '{}', false, false,
     '7 days', '5 days', false, null, null),
    (8, '12', 'cuir', 'Ceinture en cuir tressé',
     'Ceinture en cuir de vache tressé, boucle en laiton. Longueur : 110 cm.',
     'fr', 'vendeur', 280, 'neuf', 'en_stock', null, 6, 'retiree', 'Photo floue : à reprendre avant de la remettre en vitrine (motif fictif).',
     1100, 35, null, 180, '{cuir_vache,laiton}', false, false,
     '15 days', '9 days', false, null, '2 days'),
    -- Atelier du cèdre (artisan, Nejjarine) : sur commande seulement
    (9, '13', 'cedre', 'Coffret en cèdre sculpté',
     'Coffret en bois de cèdre de l''Atlas, sculpté à la main d''étoiles à huit branches, charnières et fermoir en laiton. Le cèdre garde son parfum des années. Fait sur commande en deux semaines environ.',
     'fr', 'vendeur', 750, 'neuf', 'sur_commande', 15, null, 'publiee', null, 300, 200, 120, 1400, '{bois_cedre,laiton}', false, false,
     '20 days', '1 day', true, null, null),
    (10, '13', 'cedre', 'Miroir en arc, cadre en cèdre peint',
     'Miroir en forme d''arc, cadre en cèdre peint à la main de motifs floraux, comme les portes des maisons de la médina. Fait sur commande ; comptez trois semaines.',
     'fr', 'vendeur', 1900, 'neuf', 'sur_commande', 20, null, 'publiee', null, 600, 40, 900, 6500, '{bois_cedre,verre}', true, false,
     '10 days', '3 days 4 hours', false, null, null),
    (11, '13', 'cedre', 'Table basse octogonale en cèdre',
     'Table basse à huit côtés en cèdre sculpté, plateau incrusté. Brouillon : prix et délai à confirmer avec l''atelier.',
     'fr', 'vendeur', 3500, 'neuf', 'sur_commande', 30, null, 'brouillon', null, 700, 700, 450, 14000, '{bois_cedre}', false, false,
     '1 day', null, false, null, null),
    -- Poterie Berrada (artisan, Aïn Nokbi) : en stock seulement
    (12, '14', 'ceramique', 'طبق من الخزف الفاسي الأزرق، 35 سم',
     'طبق من الخزف المزجّج، مرسوم باليد بالأزرق الفاسي في فخّارتنا بعين النقبي. للزينة فقط، فطلاؤه غير مخصّص للطعام. يُعلَّق على الحائط أو يوضع على طاولة.',
     'ar', 'vendeur', 380, 'neuf', 'en_stock', null, 6, 'publiee', null, 350, 350, 50, 1300, '{faience_emaillee}', true, false,
     '22 days', '1 hour', true, null, null),
    (13, '14', 'ceramique', 'طاجين للطهي من الطين، 30 سم',
     'طاجين من الطين الأحمر غير المزجّج، للطهي على نار هادئة. يُنقع في الماء ليلة كاملة قبل أول استعمال. قطره 30 سم، ويكفي أربعة أشخاص.',
     'ar', 'vendeur', 220, 'neuf', 'en_stock', null, 8, 'publiee', null, 300, 300, 280, 2600, '{argile}', true, true,
     '11 days', '1 day 5 hours', false, null, null),
    (14, '14', 'ceramique', 'طاجين للزينة، خزف أبيض وأزرق',
     'طاجين للزينة من الخزف المزجّج، بزخارف زرقاء مرسومة باليد. لا يصلح للطهي.',
     'ar', 'vendeur', 450, 'neuf', 'en_stock', null, 3, 'publiee', null, 250, 250, 320, 1500, '{faience_emaillee}', true, false,
     '9 days', '5 days 3 hours', false, null, null),
    (15, '14', 'ceramique', 'خابية من الخزف المزجّج بزخارف زرقاء',
     'خابية تقليدية بغطائها، من الخزف المزجّج، مرسومة باليد بنقوش زرقاء. كانت تُستعمل لحفظ الزيت والزيتون، وهي اليوم قطعة للزينة.',
     'ar', 'vendeur', 680, 'neuf', 'en_stock', null, 2, 'publiee', null, 300, 300, 400, 4200, '{faience_emaillee}', true, false,
     '8 days', '3 days', false, null, null),
    -- Tissages Idrissi (artisane, Kissariat Al Kifah)
    (16, '15', 'tissage', 'زربية صوفية بيضاء بمعيّنات بنية',
     'زربية من الصوف الطبيعي، منسوجة يدويًا على المنسج، بيضاء بمعيّنات بنية. مقاسها 3 × 2 متر. تطلّب نسجها ثلاثة أشهر من العمل.',
     'ar', 'vendeur', 9500, 'neuf', 'en_stock', null, 1, 'publiee', null, 3000, 2000, null, 12000, '{laine}', false, false,
     '28 days', '5 hours', true, null, null),
    (17, '15', 'tissage', 'غطاء وسادة من الصبرة',
     'غطاء وسادة منسوج من ألياف الصبرة النباتية والقطن، بلون أخضر لامع ونجمة في الوسط. مقاسه 45 × 45 سم، بسحّاب. يُغسل باليد بالماء البارد.',
     'ar', 'vendeur', 420, 'neuf', 'en_stock', null, 4, 'publiee', null, 450, 450, null, 300, '{soie_vegetale,coton}', false, false,
     '9 days', '2 days 2 hours', false, null, null),
    (18, '15', 'tissage', 'وشاح من الحرير الفاسي المنسوج',
     'وشاح من الحرير منسوج على المنسج اليدوي بزخارف الديباج، بالأحمر والذهبي. يُصنع حسب الطلب في أسبوعين. مقاسه 180 × 50 سم.',
     'ar', 'vendeur', 650, 'neuf', 'sur_commande', 14, null, 'publiee', null, 1800, 500, null, 150, '{soie}', false, false,
     '9 days', '4 days', false, null, null),
    -- Babouches Fassi (artisan en attente de vérification) : brouillons
    (19, '16', 'babouches', 'بلغة فاسية صفراء من الجلد',
     'بلغة تقليدية من جلد الماعز الأصفر، مخيطة باليد. المقاس 42.',
     'ar', 'vendeur', 250, 'neuf', 'en_stock', null, 10, 'brouillon', null, 290, 100, 60, 350, '{cuir_chevre}', false, false,
     '2 days', null, false, null, null),
    (20, '16', 'babouches', 'بلغة نسائية مطرّزة',
     'بلغة نسائية من الجلد، مطرّزة بخيط ذهبي.',
     'ar', 'vendeur', 280, 'neuf', 'en_stock', null, 5, 'brouillon', null, null, null, null, null, '{}', false, false,
     '2 days', null, false, null, null),
    -- Bazar Attarine (commerçant) : sa première pièce attend la relecture
    (21, '17', 'cuivre_laiton', 'Lanterne en laiton et verres de couleur',
     'Lanterne en laiton ajouré, verres de couleur, à poser ou à suspendre. Livrée avec sa bougie.',
     'fr', 'vendeur', 390, 'neuf', 'en_stock', null, 6, 'a_relire', null, 200, 200, 450, 1600, '{laiton,verre}', true, false,
     '2 days', null, false, '20 hours', null),
    (22, '17', 'cuivre_laiton', 'Plateau en laiton gravé, 45 cm',
     'Plateau rond en laiton, gravé à la main d''une rosace. Sélectionné dans un atelier du souk Seffarine.',
     'fr', 'vendeur', 690, 'neuf', 'en_stock', null, 4, 'a_relire', null, 450, 450, 25, 1500, '{laiton}', false, false,
     '2 days', null, false, '19 hours', null),
    (23, '17', 'babouches', 'Babouches en cuir, plusieurs couleurs',
     'Babouches en cuir de chèvre, du 36 au 45. Photos à faire.',
     'fr', 'vendeur', 180, 'neuf', 'en_stock', null, 20, 'brouillon', null, null, null, null, null, '{cuir_chevre}', false, false,
     '1 day', null, false, null, null),
    -- BASMA HOME (commerçant, Fès)
    (24, '18', 'tissage', 'Coussin en brocart de Fès, rouge et or',
     'Housse de coussin en brocart tissé à Fès, rouge grenat et fils d''or, étoiles à huit branches. 50 × 50 cm. Sélectionnée par BASMA HOME auprès d''un atelier de tissage de la médina.',
     'fr', 'vendeur', 480, 'neuf', 'en_stock', null, 6, 'publiee', null, 500, 500, null, 350, '{soie,coton}', false, false,
     '26 days', '1 day 3 hours', true, null, null),
    (25, '18', 'cuivre_laiton', 'Plateau à thé en laiton et six verres peints',
     'Plateau en laiton ciselé avec six verres à thé peints à la main. Les verres sont faits pour le thé chaud ; lavage à la main.',
     'fr', 'vendeur', 1150, 'neuf', 'en_stock', null, 3, 'publiee', null, 400, 400, 120, 2100, '{laiton,verre}', true, true,
     '10 days', '3 days 6 hours', false, null, null),
    (26, '18', 'babouches', 'Babouches brodées, cuir vert',
     'Babouches en cuir de chèvre vert, brodées de fil doré. Faites sur commande à votre pointure, en une semaine.',
     'fr', 'ia', 390, 'neuf', 'sur_commande', 7, null, 'publiee', null, 280, 100, 60, 400, '{cuir_chevre}', false, false,
     '6 days', '1 day 8 hours', false, null, null),
    (27, '18', 'ceramique', 'Bol à harira en céramique de Fès',
     'Bol en faïence émaillée, peint à la main au bleu de Fès. Pour la harira, la soupe ou les olives. Lavage à la main.',
     'fr', 'vendeur', 120, 'neuf', 'en_stock', null, 12, 'publiee', null, 160, 160, 80, 420, '{faience_emaillee}', true, true,
     '9 days', '6 days', false, null, null),
    -- Le grenier de Samira (particulière) : occasion seulement
    (28, '19', 'occasion', 'Ancien plateau en cuivre, années 1970',
     'Le plateau de ma grand-mère, en cuivre, des années 1970 environ. Quelques rayures et une petite bosse sur le bord, visibles sur la photo.',
     'fr', 'vendeur', 600, 'occasion', 'en_stock', null, 1, 'publiee', null, 550, 550, 30, 2000, '{cuivre}', false, false,
     '16 days', '6 days 4 hours', true, null, null),
    (29, '19', 'occasion', 'Tapis ancien en laine, 2 × 1,2 m',
     'Tapis en laine tissé main, acheté à Fès il y a une trentaine d''années. Couleurs passées, franges un peu usées, propre.',
     'fr', 'vendeur', 1800, 'occasion', 'en_stock', null, 1, 'publiee', null, 2000, 1200, null, 6500, '{laine}', false, false,
     '8 days', '7 days', false, null, null),
    -- Lanternes Kettani (commerçant suspendu) : publiée, mais cachée de la vitrine
    (30, '20', 'cuivre_laiton', 'فانوس نحاسي صغير',
     'فانوس صغير من النحاس، مخرّم بنقوش نجمية.',
     'ar', 'vendeur', 350, 'neuf', 'en_stock', null, 5, 'publiee', null, 150, 150, 350, 900, '{laiton}', false, false,
     '18 days', '10 days', true, null, null)
  ) as x(n, vendeur, categorie, titre, description, langue, origine, prix_dh, etat, mode, delai, stock, statut, motif,
         longueur, largeur, hauteur, poids, matieres, fragile, contact, cree, publiee, premiere, soumise, retiree)
  join public.categories c on c.code = x.categorie
 order by x.n
on conflict (id) do nothing;

-- Photos : l'original (1600 × 1200, lumière de l'atelier) et la copie
-- optimisée (3:4, éclaircie). Mêmes pièces, rangs et vues que PHOTOS_FICTIVES.
insert into public.photos (id, piece_id, ordre, vue, chemin_origine, chemin_optimisee, type_mime, largeur_px, hauteur_px, cree_le, cree_par)
select ('00000000-0000-4000-8000-00000005' || lpad(x.n::text, 2, '0') || x.rang || '0')::uuid,
       p.id, x.rang, x.vue,
       p.id || '/00000000-0000-4000-8000-00000005' || lpad(x.n::text, 2, '0') || x.rang || '0/origine.svg',
       p.id || '/00000000-0000-4000-8000-00000005' || lpad(x.n::text, 2, '0') || x.rang || '0/optimisee.svg',
       'image/svg+xml', coalesce(x.carre, 1600), coalesce(x.carre, 1200),
       p.cree_le + x.rang * interval '10 minutes', '00000000-0000-4000-8000-0000000000a1'::uuid
  from (values
    (1, 1, 'face', null), (1, 2, 'detail', null), (1, 3, 'atelier', null),
    (2, 1, 'face', null), (2, 2, 'detail', null),
    (3, 1, 'face', null), (3, 2, 'dos', null),
    (4, 1, 'face', null),
    (5, 1, 'face', null), (5, 2, 'detail', null), (5, 3, 'atelier', null),
    (6, 1, 'face', null), (7, 1, 'face', null), (8, 1, 'face', null),
    (9, 1, 'face', null), (9, 2, 'detail', null),
    (10, 1, 'face', null), (10, 2, 'atelier', null),
    (11, 1, 'face', null),
    (12, 1, 'face', null), (12, 2, 'detail', null), (12, 3, 'atelier', null),
    (13, 1, 'face', null),
    (14, 1, 'face', null), (14, 2, 'detail', null),
    (15, 1, 'face', null),
    (16, 1, 'face', null), (16, 2, 'detail', null), (16, 3, 'atelier', null),
    (17, 1, 'face', null), (18, 1, 'face', null), (19, 1, 'face', null),
    (21, 1, 'face', 480),
    (22, 1, 'face', null),
    (24, 1, 'face', null), (24, 2, 'detail', null),
    (25, 1, 'face', null), (26, 1, 'face', null), (27, 1, 'face', null),
    (28, 1, 'face', null), (29, 1, 'face', null), (30, 1, 'face', null)
  ) as x(n, rang, vue, carre)
  join public.pieces p on p.id = ('00000000-0000-4000-8000-0000000040' || lpad(x.n::text, 2, '0'))::uuid
on conflict (id) do nothing;

-- Traductions : validées par l'atelier (montrées), ou en attente (cachées).
insert into public.traductions (piece_id, langue, titre, description, origine, validee, validee_le, validee_par)
select ('00000000-0000-4000-8000-0000000040' || lpad(x.n::text, 2, '0'))::uuid, x.langue, x.titre, x.description, x.origine,
       x.validee, case when x.validee then now() - interval '1 day' end,
       case when x.validee then '00000000-0000-4000-8000-0000000000a1'::uuid end
  from (values
    (1, 'fr', 'Plateau en cuivre ciselé à la main, 60 cm',
     'Plateau en cuivre rouge, martelé et ciselé à la main dans notre atelier du souk Seffarine. Au centre, une étoile à huit branches entourée de motifs floraux. Pour servir ou pour décorer, posé sur un pied en bois. S''entretient avec un chiffon doux et un peu de citron.',
     'equipe', true),
    (1, 'en', 'Hand-chased copper tray, 60 cm',
     'Red copper tray, hammered and chased by hand in our workshop in the Seffarine souk. An eight-pointed star at its centre, framed by floral motifs. For serving, or as decoration on a wooden stand. Clean with a soft cloth and a little lemon.',
     'equipe', true),
    (2, 'en', 'Pierced brass lantern with coloured glass',
     'Brass lantern, pierced by hand with star patterns, with coloured glass. Made to order in about 21 days; you can choose the glass colours. Delivered wired, with a lamp holder.',
     'equipe', true),
    (2, 'fr', 'Lanterne en laiton ajouré, verres de couleur',
     'Lanterne en laiton ajouré à la main de motifs d''étoiles, verres de couleur. Faite sur commande en 21 jours environ.',
     'ia', false),
    (3, 'fr', 'Théière traditionnelle en maillechort',
     'Théière pour le thé à la menthe, faite main en maillechort et finement ciselée. Elle contient un litre environ ; sa poignée isolée reste froide. Lavage à la main, à l''eau tiède.',
     'equipe', true),
    (3, 'en', 'Traditional nickel-silver teapot',
     'Teapot for Moroccan tea, handmade in nickel silver and finely engraved. Holds about one litre; the handle is insulated so it stays cool. Hand-wash in warm water.',
     'equipe', true),
    (4, 'ar', 'سطل حمّام من النحاس المطروق',
     'سطل صغير للحمّام من النحاس المطروق، بمقبض من النحاس الأصفر. يصلح أيضًا أصيصًا للنباتات أو دلوًا للثلج. مصنوع يدويًا في سوق الصفارين.',
     'equipe', true),
    (5, 'fr', 'Pouf en cuir de chèvre brodé',
     'Pouf en cuir de chèvre tanné à la tannerie Chouara, brodé à la main de fils de couleur. Il est envoyé vide pour voyager léger : on le garnit de tissus ou de coton à l''arrivée. 50 cm de diamètre.',
     'equipe', true),
    (5, 'en', 'Embroidered goat-leather pouf',
     'Goat-leather pouf tanned at the Chouara tannery and hand-embroidered with coloured thread. Shipped unstuffed to travel light: fill it with fabric or cotton on arrival. 50 cm across.',
     'equipe', true),
    (6, 'fr', 'Sacoche en cuir fauve',
     'Sacoche en cuir de vache tanné à l''ancienne, cousue main, fermoir en laiton. Faite sur commande en dix jours ; la couleur du cuir est au choix.',
     'equipe', true),
    (7, 'en', 'Leather document case',
     'Cowhide document case with two straps and a cotton lining. Fits a 14-inch laptop.',
     'ia', false),
    (9, 'ar', 'صندوق من خشب الأرز المنحوت',
     'صندوق من خشب أرز الأطلس، منحوت يدويًا بنجوم ثمانية، بمفصّلات وقفل من النحاس الأصفر. يحتفظ الأرز برائحته سنوات طويلة. يُصنع حسب الطلب في أسبوعين تقريبًا.',
     'equipe', true),
    (9, 'en', 'Carved cedar box',
     'Atlas cedar box, hand-carved with eight-pointed stars, with brass hinges and clasp. Cedar keeps its scent for years. Made to order in about two weeks.',
     'equipe', true),
    (9, 'es', 'Cofre de cedro tallado',
     'Cofre de madera de cedro del Atlas, tallado a mano con estrellas de ocho puntas, con bisagras y cierre de latón. El cedro conserva su aroma durante años. Hecho por encargo en unas dos semanas.',
     'equipe', true),
    (12, 'fr', 'Plat en céramique bleue de Fès, 35 cm',
     'Plat en faïence émaillée, peint à la main au bleu de Fès dans notre poterie d''Aïn Nokbi. Décoratif seulement : l''émail n''est pas prévu pour les aliments. À accrocher au mur ou à poser sur une table.',
     'equipe', true),
    (12, 'en', 'Fez blue ceramic platter, 35 cm',
     'Glazed earthenware platter, hand-painted in Fez blue at our pottery in Aïn Nokbi. Decorative only: the glaze is not intended for food. Hang it on a wall or set it on a table.',
     'equipe', true),
    (13, 'fr', 'Tajine de cuisson en terre, 30 cm',
     'Tajine en terre rouge non émaillée, pour cuire à feu doux. À tremper une nuit dans l''eau avant la première utilisation. 30 cm de diamètre, pour quatre personnes.',
     'equipe', true),
    (14, 'en', 'Decorative tajine, white and blue ceramic',
     'Decorative tajine in glazed earthenware with hand-painted blue patterns. Not for cooking.',
     'ia', false),
    (15, 'fr', 'Jarre khabia en céramique bleue',
     'Jarre traditionnelle avec son couvercle, en faïence émaillée, peinte à la main de motifs bleus. Autrefois pour l''huile et les olives ; aujourd''hui, une pièce de décoration.',
     'equipe', true),
    (16, 'fr', 'Tapis en laine écrue à losanges bruns',
     'Tapis en laine naturelle, tissé à la main sur le métier, écru à losanges bruns. 3 × 2 m. Trois mois de travail.',
     'equipe', true),
    (16, 'en', 'Undyed wool rug with brown diamonds',
     'Natural wool rug, hand-woven on the loom, undyed with brown diamond patterns. 3 × 2 m. Three months of work.',
     'equipe', true),
    (16, 'es', 'Alfombra de lana cruda con rombos marrones',
     'Alfombra de lana natural, tejida a mano en el telar, cruda con rombos marrones. 3 × 2 m. Tres meses de trabajo.',
     'ia', true),
    (17, 'fr', 'Housse de coussin en sabra',
     'Housse de coussin tissée en sabra (fibre végétale) et coton, vert brillant, étoile au centre. 45 × 45 cm, fermeture éclair. Lavage à la main, à l''eau froide.',
     'equipe', true),
    (18, 'en', 'Woven Fez silk scarf',
     'Silk scarf woven on a hand loom with brocade patterns, in red and gold. Made to order in two weeks. 180 × 50 cm.',
     'equipe', true),
    (24, 'ar', 'غطاء وسادة من الديباج الفاسي، أحمر وذهبي',
     'غطاء وسادة من الديباج المنسوج في فاس، أحمر قانٍ بخيوط ذهبية ونجوم ثمانية. مقاسه 50 × 50 سم. اختارته BASMA HOME من ورشة نسيج في المدينة القديمة.',
     'equipe', true),
    (24, 'en', 'Fez brocade cushion, red and gold',
     'Cushion cover in brocade woven in Fez, garnet red with gold thread and eight-pointed stars. 50 × 50 cm. Selected by BASMA HOME from a weaving workshop in the medina.',
     'equipe', true),
    (25, 'ar', 'صينية شاي نحاسية مع ست كؤوس مزخرفة',
     'صينية من النحاس الأصفر المنقوش مع ست كؤوس شاي مرسومة باليد. الكؤوس مخصّصة للشاي الساخن، وتُغسل باليد.',
     'equipe', true),
    (26, 'en', 'Embroidered babouches, green leather',
     'Green goat-leather babouches embroidered with gold thread. Made to order in your size, in one week.',
     'equipe', true),
    (27, 'ar', 'زلّافة الحريرة من الخزف الفاسي',
     'زلّافة من الخزف المزجّج، مرسومة باليد بالأزرق الفاسي. للحريرة أو الشوربة أو الزيتون. تُغسل باليد.',
     'equipe', true)
  ) as x(n, langue, titre, description, origine, validee)
on conflict (piece_id, langue) do nothing;

-- Présentation des ateliers : le nom de la personne avec son accord (fictif).
insert into public.presentations_ateliers (vendeur_id, nom_maalem, accord_nom_le, accord_nom_note, appellation, modifie_par)
select ('00000000-0000-4000-8000-0000000010' || x.vendeur)::uuid, x.nom, case when x.nom is not null then now() - interval '20 days' end,
       x.note, x.appellation, '00000000-0000-4000-8000-0000000000a1'::uuid
  from (values
    ('11', 'Driss Benjelloun', 'Accord donné à l''atelier, en darija, à Salma Alaoui (fictif).', 'maalem'),
    ('12', 'Fatima Zahra Tazi', 'Accord donné à l''atelier, en darija, à Salma Alaoui (fictif).', 'maalma'),
    ('13', 'Youssef El Alami', 'Accord donné par téléphone, puis confirmé à l''atelier (fictif).', 'atelier'),
    ('15', null, '', 'cooperative')
  ) as x(vendeur, nom, note, appellation)
on conflict (vendeur_id) do nothing;

-- Un signalement fictif sur une pièce en vitrine (crochet BM-03 complété).
insert into public.signalements (id, cible_type, cible_id, motif, details, auteur_id, statut, cible_retiree, cree_le) values
  ('00000000-0000-4000-8000-000000003006', 'piece', '00000000-0000-4000-8000-000000004016', 'description_trompeuse',
   'Le tapis est annoncé tissé à la main : la régularité des motifs sur la photo fait penser à un tissage mécanique (signalement fictif).',
   '00000000-0000-4000-8000-000000000034', 'ouvert', false, now() - interval '3 hours')
on conflict (id) do nothing;

-- Historique fictif du journal (repéré par details.seed).
insert into public.journal (cree_le, auteur_id, auteur_nom, auteur_roles, action, cible_type, cible_id, cible_libelle, details)
select now() - x.il_y_a::interval, x.auteur_id::uuid, x.auteur_nom, x.auteur_roles, x.action, 'piece',
       '00000000-0000-4000-8000-0000000040' || x.n, x.libelle, x.details::jsonb
  from (values
    ('20 days 3 hours', '00000000-0000-4000-8000-0000000000a1', 'Salma Alaoui', array['acheteur', 'administrateur'],
     'piece.envoyee_relecture', '01', 'صينية نحاسية منقوشة باليد، 60 سم',
     '{"avant": "brouillon", "apres": "a_relire", "vendeur_id": "00000000-0000-4000-8000-000000001011", "seed": "bm04-1"}'),
    ('20 days', '00000000-0000-4000-8000-0000000000a2', 'Karim Saidi', array['acheteur', 'moderateur'],
     'piece.relue_publiee', '01', 'صينية نحاسية منقوشة باليد، 60 سم',
     '{"avant": "a_relire", "apres": "publiee", "vendeur_id": "00000000-0000-4000-8000-000000001011", "seed": "bm04-2"}'),
    ('2 days', '00000000-0000-4000-8000-0000000000a2', 'Karim Saidi', array['acheteur', 'moderateur'],
     'piece.retiree', '08', 'Ceinture en cuir tressé',
     '{"avant": "publiee", "apres": "retiree", "motif": "Photo floue : à reprendre avant de la remettre en vitrine (motif fictif).", "source": "console", "vendeur_id": "00000000-0000-4000-8000-000000001012", "seed": "bm04-3"}'),
    ('20 hours', '00000000-0000-4000-8000-0000000000a1', 'Salma Alaoui', array['acheteur', 'administrateur'],
     'piece.envoyee_relecture', '21', 'Lanterne en laiton et verres de couleur',
     '{"avant": "brouillon", "apres": "a_relire", "vendeur_id": "00000000-0000-4000-8000-000000001017", "seed": "bm04-4"}')
  ) as x(il_y_a, auteur_id, auteur_nom, auteur_roles, action, n, libelle, details)
 where not exists (select 1 from public.journal j where j.details ->> 'seed' = x.details::jsonb ->> 'seed')
 order by now() - x.il_y_a::interval;

update public.interrupteurs set allume = true where nom = 'vitrine' and not allume;

-- Préproduction : le bucket « pieces » accepte aussi le SVG, pour les seules
-- illustrations fictives (la production ne le reçoit pas : migration 000410).
do $$
begin
  if to_regclass('storage.buckets') is not null then
    execute $q$
      update storage.buckets set allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']
       where id = 'pieces'
    $q$;
  end if;
end $$;
