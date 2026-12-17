# Journal

Une ligne par brique terminée ou par événement notable : date, brique, résultat.

| Date | Brique | Résultat |
|---|---|---|
| 2026-12-18 | BM-01 Socle | Construite : PWA React/TS/Vite/Tailwind, charte, 5 langues (arabe RTL), interrupteurs + RLS, doublure PGlite, CI. Tests verts. À fusionner par le porteur après vérification en préproduction. |
| 2026-12-18 | BM-02 Comptes et rôles | Construite, en attente de relecture : tables profils et vendeurs (RLS fermée, rôles protégés), connexion par téléphone (+212, code affiché par la doublure) et courriel en secours, « Mon compte », parcours « Devenir vendeur » (statut en attente), comptes fictifs en démo, 3 interrupteurs éteints. Tests verts. |
| 2026-12-18 | BM-02 Comptes et rôles | Relue par deux relecteurs, corrigée, prête à fusionner : un membre de l'équipe ne change plus le statut de son propre atelier ; le rôle vendeur suit le seul statut ; modes de vente scalaires refusés proprement ; seed auth.users au format de Supabase Auth ; textes du secours par courriel ; contrastes et cible « Modifier » (44 px) ; comptes fictifs lus par la doublure. Tests verts. |
| 2026-12-18 | BM-01 Socle (complément) | Interrupteurs contrôlés aussi côté serveur (`exiger_interrupteur`, erreur `fonction_eteinte`) ; lectures gardées sur le téléphone (affichage instantané, hors connexion, vidées à la déconnexion) ; build de production sans la doublure PGlite (1,4 Mo au lieu de 18 Mo ; 965 Ko en cache hors connexion) ; polices limitées aux sous-ensembles latin, arabe et tifinagh ; cibles tactiles du bandeau démo et du logo portées à 44 px. 104 tests verts. |
