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
