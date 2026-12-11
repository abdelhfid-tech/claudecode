# Le suivi dans Supabase

Le radar trouve des pistes. Le suivi garde ce que vous en faites : les pistes produits, de l'idée à la vente ; le palmarès Amazon.fr contre Jumia, relevé à la main ; les appels aux professionnels ; les ventes. Tout est dans une base Supabase à vous, et vous le tenez depuis votre téléphone.

| Élément | Où |
|---|---|
| La base | Un projet Supabase nommé `radar-decalage`, dans votre compte (offre gratuite, région Paris) |
| Le schéma | [suivi.sql](suivi.sql) : les tables, les fonctions d'écriture et de lecture, la sécurité |
| La page Suivi | [../suivi/index.html](../suivi/index.html), publiée sur claude.ai. Son adresse n'est pas dans le dépôt |

## La base

Le schéma `suivi` contient cinq tables :

| Table | Contenu |
|---|---|
| `pistes` | Un produit suivi : statut (à étudier, prix demandé, commandé, en vente, vendu, abandonné), fournisseur, ville, prix d'achat (DH ou €), prix de vente (DH), quantité, notes |
| `pistes_journal` | Chaque changement de statut, daté. Il se remplit tout seul et sert aux relances (« prix demandé il y a 9 jours ») |
| `palmares` | Les meilleures ventes d'Amazon.fr et de Jumia Maroc, par rayon (maison, beauté, cadeaux). La liste la plus récente de chaque site et rayon compte |
| `appels` | Les professionnels et fournisseurs à appeler : résultat, date de relance, notes |
| `ventes` | Des totaux par jour, canal (magasin, Jumia) et produit |

On n'écrit jamais dans les tables directement. On passe par quatre fonctions, qui reçoivent du JSON : aucune valeur saisie n'est collée dans une commande SQL.

```sql
select suivi.tout();                                     -- tout le suivi ; suivi.tout(true) : tout l'historique
select suivi.enregistrer('pistes', '{"produit": "Bougie parfumée", "statut": "prix_demande"}'::jsonb);
select suivi.enregistrer('pistes', '{"id": 3, "statut": "commande", "quantite": 20}'::jsonb);  -- avec id : modifie
select suivi.noter_palmares('amazon', 'maison', '["Plaid polaire", "Bougie parfumée"]'::jsonb);
select suivi.supprimer('appels', 4);
```

## La sécurité

- Le schéma `suivi` n'est pas ouvert à l'API publique de Supabase. Les rôles publics (`anon`, `authenticated`) n'y ont aucun droit, et la sécurité par ligne est activée sur chaque table, sans aucune règle d'accès public. Le conseiller de sécurité de Supabase le signale comme « RLS sans règle » : c'est voulu.
- La page Suivi et Claude passent par **votre connecteur Supabase**, avec votre compte. Une personne à qui vous partageriez la page ne verrait rien sans accès à votre compte Supabase.
- **Aucune donnée personnelle de client** : pas de nom, de numéro ni d'adresse dans les ventes ou les notes (loi 09-08). Les appels concernent des commerces et des fournisseurs.
- Rien de la base ne va dans ce dépôt. Le dépôt contient seulement le schéma et la page, sans donnée.

## La page Suivi

Quatre rubriques : Pistes, Palmarès, Appels, Ventes. Sur le téléphone, un formulaire par rubrique, et des listes qu'on modifie d'un toucher.

- **Pistes.** Le parcours en cinq étapes, en tête, filtre la liste. Le statut se change sur la fiche. Les prix demandés depuis 7 jours ou plus sont rappelés. Les produits retenus par le radar (page Achats du tableau de bord) s'ajoutent d'un toucher.
- **Palmarès.** On colle les 10 premiers d'un site, un par ligne. La page compare les deux sites et marque les produits en tête sur Amazon.fr et absents de Jumia. Un toucher en fait une piste.
- **Appels.** Ceux à faire d'abord, avec les relances en retard.
- **Ventes.** Le total du mois, le partage magasin et Jumia, les 8 dernières semaines.
- **Télécharger une copie.** Tout le suivi dans un fichier JSON. L'offre gratuite de Supabase ne donne pas de sauvegarde à télécharger : faites une copie de temps en temps.

À la publication, la page déclare le connecteur `Supabase` (outils `list_projects`, `execute_sql` et `restore_project`) et le téléchargement de fichiers. Elle trouve la base par son nom, `radar-decalage` : aucun identifiant de projet n'est écrit dans la page. Le fichier `suggestions.json`, publié à côté, contient les produits retenus de l'export du radar (`produit`, `rayon`, `pourquoi`).

Au premier usage, claude.ai demande d'autoriser le connecteur Supabase pour la page. Si la page dit « Hors connexion », ouvrez-la dans claude.ai, connecté à votre compte.

## Reprendre le palmarès dans le radar

Quand Claude met le radar à jour avec le connecteur Supabase : il lit `select suivi.tout()` dans le projet `radar-decalage`, enregistre la réponse dans un fichier, puis :

```
sh plugins/radar-decalage/scripts/radar.sh palmares --importer suivi.json
```

La copie téléchargée depuis la page passe aussi. Une liste déjà reprise ne l'est pas deux fois. Le plan du lundi et le tableau de bord montrent ensuite la comparaison.

## L'offre gratuite

- **Mise en pause.** Supabase met en pause une base trop peu utilisée pendant 7 jours. Un e-mail prévient une semaine avant. Les données sont gardées : la page propose « Relancer la base », ou bien, dans Supabase, *Resume project*. Une base en pause depuis plus de 90 jours ne se relance plus d'un clic.
- **Taille.** 500 Mo de données : des années de suivi.
- **Sauvegarde.** Pas de copie à télécharger dans l'offre gratuite : utilisez « Télécharger une copie ».

## Recréer la base

Dans un projet Supabase nommé `radar-decalage`, lancez [suivi.sql](suivi.sql) (éditeur SQL de Supabase, ou Claude avec le connecteur). Le fichier peut être rejoué : il ne supprime aucune donnée.

## Plus tard

Le serveur ou n8n pourront lire et écrire la même base avec un rôle Postgres à eux, limité au schéma `suivi`. Leur mot de passe restera dans le coffre de n8n ou dans le fichier d'environnement du serveur, jamais dans le dépôt ni dans une conversation.
