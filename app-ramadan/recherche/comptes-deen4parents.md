# Comptes de Deen4parents : un compte pour tous, des données chiffrées, rien de visible

- **Date** : 14 décembre 2026.
- **Statut** : décision prise sur le principe (D-20, comptes obligatoires et données sur un serveur), détails à trancher. Ce document propose ; le porteur décide. Il ne modifie aucun autre fichier du dépôt, ni Deen4kids, ni son canevas.
- **Nom** : ce document écrit « Deen4parents », le nom unique choisi le 14 décembre ([D-4, ajustement 7](../decisions.md#L124)). Les citations gardent « Deen4grands » ; le reste du dépôt et le nom de ce fichier ont été renommés le 14 décembre.
- **Méthode** : un inventaire des textes touchés ; deux recherches du 14 décembre (cadre légal et stores ; chiffrement et discrétion) ; deux architectures écrites sous deux angles (« un seul compte » avec Deen4kids ; « comptes séparés »), notées par un jury sur sept critères, puis fondues en une seule.
- **Conventions** : « à vérifier » = pas de source lue, ou source ambiguë. « À trancher » = proposition qui attend le porteur. « (calcul) » = calculé ici. Les liens vers le dépôt donnent la ligne citée telle qu'elle était au commit `f441f4c`, avant le report de D-20 dans les autres fichiers le 14 décembre. Ces lignes ont bougé depuis : chercher l'identifiant (EX-, D-, R) ou le texte cité plutôt que le numéro.

## En bref

1. **Le nom.** « Deen4grands » ne marche pas en anglais : « grands » y veut dire grands-parents, ou des milliers de dollars. Le porteur a tranché le 14 décembre : « Deen4parents » partout. Seul risque : « parents » fait attendre un contrôle parental ; la première ligne des fiches dit que l'app sert à ses propres habitudes.
2. **Le compte.** Un compte pour tous, par adresse e-mail et code à 6 chiffres, propre à Deen4parents et séparé de Deen4kids. Le forfait « all » passera en 2.0 par un bon signé, d'une app à l'autre.
3. **Le chiffrement.** Tout ce qui décrit la personne est chiffré sur son téléphone avant de partir. Le serveur ne lit que l'adresse, l'état du Pass et des blocs illisibles de taille fixe. La clé suit par le trousseau iCloud ou Block Store, plus une clé de secours.
4. **Rien de visible.** Aucun texte public ne nomme le porno ni l'alcool : nom, fiches, captures, courriels, achats, notifications, tables du serveur. Restent seulement les mentions génériques de la classification (« alcool, tabac ou drogues »), que l'honnêteté impose.
5. **Le prix.** L'étiquette « Données non collectées » et la promesse « rien ne quitte le téléphone » tombent. Il faut une AIPD de toute l'app avant P4, une déclaration à l'ANSSI cette semaine, 2 à 3 semaines de travail en plus (à vérifier) et environ 35 à 45 USD par mois.
6. **Le Ramadan 2027.** Faisable en version minimale (un seul téléphone actif, sans forfait « all » ni passkey), si le porteur tranche les dix premières questions avant le 18 décembre (P2).

## La décision

**Le choix du porteur, le 14 décembre 2026.** À la question « Qu'est-ce que ce compte garde sur le serveur ? », il a retenu l'option « Tout, compte obligatoire », dont le texte était :

> « Tout le monde crée un compte et les données vont sur le serveur. Plus simple à coder, mais fin de la promesse rien ne quitte le téléphone »

Options écartées : « Le forfait seulement » (recommandée par l'agent) et « Forfait + sauvegarde chiffrée ». Raison : un forfait « all » couvrira Deen4parents et Deen4kids, et un achat fait dans une app ne peut être reconnu dans l'autre que par un compte (règles 3.1.1 et 3.1.3(b), [Apple](https://developer.apple.com/app-store/review/guidelines/)).

**La précision du porteur, le même jour, mot pour mot :**

> « On n'est pas obligé de parler de porno ou d'alcool »
>
> « Ou alors c'est chiffré trouve le bon moyen »

**Et sa question sur le nom :** « Pourquoi deen4grands? Le nom ? Ça marche pour le marché anglophone? »

- **Pourquoi « Deen4grands ».** Le matin du 14 décembre, le porteur l'avait choisi comme « l'app des grands », en complément de Deen4kids, au lieu de « Cinq départs » proposé par le jury ([decisions.md, l. 287](../decisions.md#L287)).
- **Pourquoi il ne marche pas en anglais.** « Grands » veut dire grands-parents, ou des milliers de dollars en argot ([Lingoland](https://lingolandedu.com/en/english-english-dictionary/grands)).
- **Ce qui est tranché.** Le même jour, le porteur a choisi « Deen4parents » partout, en français comme en anglais, contre « garder les deux noms » et « chercher un autre nom » ([D-4, ajustement 7](../decisions.md#L124)). « Parents » s'écrit pareil dans les deux langues. La paire Deen4kids et Deen4parents se lit d'un coup. Les domaines deen4parents.app, .com et .fr étaient libres ([decisions.md, l. 109](../decisions.md#L109)).
- **Ce qui reste fragile.** « Parents » fait attendre un contrôle parental, que l'app n'a pas. Un jeune de 16 à 25 ans sans enfant peut ne pas s'y reconnaître. Parade : la première ligne des fiches dit « pour tes propres habitudes » (EN : « for your own habits »).
- **Un avantage pour la discrétion.** Le nom ne nomme aucune habitude.

**Comment ce document lit la précision.** Deux règles, appliquées ensemble, sans toucher à D-20 (le compte reste obligatoire, les données vont bien sur le serveur) :

1. **Chiffré de bout en bout.** Tout ce que la personne note est chiffré sur son téléphone, avec une clé que l'éditeur n'a pas. Même l'éditeur ne peut pas savoir quelles habitudes une personne suit.
2. **Rien de visible.** Aucun texte public, aucun courriel, aucun achat, aucune métadonnée en clair ne parle de porno ni d'alcool. Dans l'app, ces modules restent derrière l'espace discret, avec des noms neutres. Les retirer de l'app serait une décision produit qui n'a pas été prise : ce document ne la prend pas.

**Une remarque honnête.** Avec le chiffrement de bout en bout, « Tout » se rapproche de l'option écartée « Forfait + sauvegarde chiffrée ». Il reste deux différences : le compte est obligatoire pour tous, et toutes les données partent, sauf quelques exceptions écrites plus bas.

### Ce que la décision coûte, et comment le limiter

| Ce qu'elle coûte | Ampleur | Comment le limiter sans revenir sur D-20 |
|---|---|---|
| La promesse « rien ne quitte le téléphone » | Elle est dans le pitch, la vidéo, la page publique, la politique de confidentialité, la planche 14. | Nouvelle promesse, vraie : « Ce que tu notes est chiffré sur ton téléphone avant de partir. Nous ne pouvons pas le lire. » Dire franchement ce qui a changé, et pourquoi. |
| L'étiquette « Données non collectées » (EX-MES-01) | Perdue sur l'App Store et Google Play : l'adresse, l'identifiant et les achats sont collectés. | Ne collecter en clair que ce minimum. Google n'oblige pas à déclarer des données chiffrées de bout en bout ([Google](https://support.google.com/googleplay/android-developer/answer/10787469)). Chez Apple, « collect » vise des données gardées « in a readable form » ([Apple](https://developer.apple.com/app-store/app-privacy-details/)) : à confirmer auprès d'Apple. |
| Le RGPD s'applique en plein | L'exception domestique tombe. Le compte lui-même révèle une pratique religieuse (art. 9). AIPD, registre, consentement explicite, procédure de violation. | Le chiffrement réduit le risque et dispense en principe d'informer chaque personne si le coffre fuit (art. 34.3.a). Il ne supprime aucune obligation. |
| Le consentement peut ne pas être « libre » (art. 7.4) | Refuser l'envoi au serveur veut dire ne pas avoir l'app. | Un consentement explicite, séparé des CGU, avant tout envoi. L'aide immédiate reste ouverte sans compte. Avis écrit du juriste avant le premier compte réel. |
| Le repli de D-10 | La cordée ne peut plus « sortir plus tard » pour attendre l'AIPD : c'est toute l'app qui l'attend. | Commencer l'AIPD de toute l'app cette semaine. |
| Le risque de refus par Apple (5.1.1(v)) | Le verrou et Stop marchent sans compte. | Notes de revue qui expliquent ce que le compte apporte ; compte de revue ; variante « compte sans adresse » en repli (à trancher). |
| La déclaration à l'ANSSI | Fournir en France un moyen de cryptologie demande une déclaration un mois avant. Elle était déjà due pour la cordée et SQLCipher, et rien n'est déposé. | La déposer cette semaine, avec une demande d'attestation anticipée. |
| Du travail et du calendrier | 2 à 3 semaines d'agent en plus, sur environ 5 (à vérifier). | Version minimale : un seul téléphone actif, transfert par QR code si le temps le permet, forfait « all » en 2.0, passkey en V2. |
| Un coût récurrent | Environ 35 à 45 USD par mois jusqu'à 10 000 utilisateurs (calcul). | Offre Pro de Supabase, sans restauration à la minute ; courriel à bas prix. |
| La perte des données si tout est perdu | Téléphone, trousseau ou sauvegarde Google, et clé de secours perdus : personne ne peut rouvrir le coffre. | Le dire avant la création du compte. Le compte, le Pass, le verrou et Stop restent. |

## Ce qui change pour l'utilisateur

| Moment | Avant D-20 | Avec la proposition |
|---|---|---|
| Première ouverture | Âge, puis l'accueil. Rien ne part. | Âge, puis adresse e-mail et code à 6 chiffres, puis « Ce que ton compte garde » (consentement), puis la clé de secours, puis l'accueil habituel. Avant 16 ans, rien n'est demandé ni envoyé. |
| Ce que l'éditeur peut lire | Rien. | L'adresse, la date de création, l'état du Pass. Pas les habitudes, ni les écarts, ni l'espace discret. |
| Nouveau téléphone | Restaurer un fichier exporté. | Code reçu par courriel, puis la clé arrive seule par le trousseau iCloud ou Block Store. Sinon : ancien téléphone (QR code) ou clé de secours. Il faut rechoisir les apps à mettre en pause. |
| Sans réseau | Tout marche. | Tout marche, sauf la création du compte et la sauvegarde. Le verrou, Stop et l'aide ne dépendent jamais du compte. |
| Effacer | « Tout effacer », sur le téléphone. | « Effacer ce téléphone » ou « Supprimer mon compte » (serveur et téléphone), dans l'app et sur une page web. |
| Ce qui se voit dehors | Déjà discret. | Encore plus : aucun mot sur les habitudes dans les courriels, les achats, la fiche, les notifications. |

## Le compte

**Qui.** Toute personne de 16 ans et plus (D-3). Le compte se crée juste après la question d'âge, jamais avant. Avant 16 ans, aucune adresse n'est demandée, rien n'est envoyé ni gardé ([cahier, l. 855](../cahier-des-charges.md#L855)).

**Comment, en V1.**
- Adresse e-mail, puis un **code à 6 chiffres** reçu par courriel (envoi de code de Supabase Auth). Pas de mot de passe, pas de lien.
- Pourquoi un code plutôt qu'un lien : il marche quand le courriel est lu sur un autre appareil, il n'y a pas de lien à intercepter, et pas de lien universel à régler pour la connexion.
- Le code sert une seule fois, pendant 15 minutes, avec un nombre de demandes limité par adresse (valeurs proposées, à inscrire au registre : RM-CPT).
- Pas de « Se connecter avec Apple » ni avec Google en V1. Un compte propre à l'app ne déclenche pas la règle 4.8 ; ajouter Google l'imposerait ([Apple](https://developer.apple.com/app-store/review/guidelines/)).

**La session.**
- Le jeton de rafraîchissement va dans le trousseau `ThisDeviceOnly` (iOS) ou le Keystore (Android). Il n'est jamais synchronisé, jamais dans la table partagée (App Group, SharedPreferences), jamais dans un journal.
- Aucune déconnexion automatique pendant l'usage. Une session expirée ne pose et ne retient aucun bouclier.
- « Se déconnecter » ne touche pas au verrou. Les données locales restent, chiffrées ; pour tout retirer du téléphone, « Effacer ce téléphone » (à trancher).

**Ce que le serveur sait du compte, en clair.** Un identifiant aléatoire (UUID), l'adresse, la date de création au jour près, la version et la date du texte accepté, les droits du Pass. Rien d'autre.

**Un compte propre à Deen4parents (proposition, à trancher en premier).** Un parent qui utilise aussi Deen4kids a deux comptes, même avec la même adresse. Pas d'identifiant commun, pas de session commune, pas de table croisée. Deen4parents ne cherche pas si Deen4kids est installée. Raisons : voir « Deen4kids et le forfait all ».

**Variante à trancher : un compte sans adresse.** Le rapport sur les forfaits proposait un compte créé en silence au premier lancement, sans aucune donnée personnelle ([forfaits, l. 196](forfaits-parents-enfants-all.md#L196)).
- Pour : aucune liste d'adresses (le plus gros risque qui reste), aucun fournisseur de courriel, aucun écran de connexion face à la règle 5.1.1(v), aucun compte de revue.
- Contre : pas de reconnexion par courriel ; la page web de suppression doit identifier le compte autrement (clé de secours ou code affiché dans l'app) ; un compte commun avec Deen4kids devient hors de portée.
- Ce document garde l'adresse par défaut, parce que D-20 dit « Tout le monde crée un compte ». La variante reste le repli si Apple refuse au titre de 5.1.1(v).

**La règle 5.1.1(v) d'Apple.** « If your app doesn't include significant account-based features, let people use it without a login » ([Apple](https://developer.apple.com/app-store/review/guidelines/)). Les notes de revue disent ce que le compte apporte : sauvegarde chiffrée, changement de téléphone, Pass valable sur iPhone et Android, cordée gardée au changement de téléphone, puis le forfait commun en 2.0. « Besoin d'aide maintenant » et « Mes apps restent bloquées » restent ouverts sans compte. L'adresse ne sert qu'à se connecter : pas de lettre d'information.

**Compte de revue.** Apple (« Sign-in information ») et Google (« App access ») demandent un accès de démonstration. Un code envoyé par courriel ne leur arrive pas. Proposition : un code fixe accepté pour une seule adresse de revue, actif seulement pendant les revues, décrit dans les notes (à trancher).

**Vocabulaire.** Dans le cahier, « compte » veut déjà dire le décompte (« suspension du verrou et du compte », [l. 72](../cahier-des-charges.md#L72) ; aussi l. 595, 858 et 1044). Proposition : « Mon compte » pour le compte ; « décompte » pour Stop et le téléphone posé ; « compteur » pour un module.

## Le serveur et l'hébergement

**Où.** Supabase, région Paris (`eu-west-3`), offre Pro, dans **une organisation Supabase propre à Deen4parents**. Sur l'offre Pro, un membre d'une organisation voit tous ses projets ; des rôles par projet demandent l'offre Team, à 599 USD par mois ([Supabase](https://supabase.com/pricing)). Une organisation à part coûte environ 25 USD par mois.

**Trois environnements**, comme Deen4kids : local (Docker, données fictives), préproduction, production. L'agent n'a jamais accès à la production, à ses sauvegardes ni à ses journaux (AGENTS, section 2).

**Ce que contient la production** (noms neutres, aucun ne nomme une habitude) :

| Schéma et table | Contenu | Lisible par le serveur |
|---|---|---|
| `auth.users`, `auth.sessions` (Supabase Auth) | adresse, dates ; adresse IP et type d'appareil des sessions | oui |
| `compte.consentements` | version du texte accepté, date | oui |
| `droits.pass` | produit au nom neutre (`pass_60j`), date de fin, plateforme, empreinte de la transaction, `appAccountToken` aléatoire | oui |
| `coffre.blocs` | 3 blocs par compte, toujours présents : version, palier de taille, contenu chiffré, date de dernière écriture arrondie à la semaine | contenu : non |
| `coffre.enveloppes` | la clé de compte chiffrée par la clé de secours | non |
| `coffre.transferts` | clé de compte chiffrée pour un nouveau téléphone ; effacée après lecture ou au bout de 10 minutes | non |
| `cordee.*` | inchangé ([architecture, section 6](../architecture.md#L226)) : aucun identifiant de compte | messages : non |

- **Pseudonyme.** Les tables `coffre` et `droits` ne portent pas l'identifiant du compte, mais `compte_ref = HMAC-SHA256(k_pseudo, identifiant)`. Le secret `k_pseudo` n'existe que dans les secrets des fonctions. Une copie volée de la base ne relie donc pas un coffre ni un Pass à une adresse. L'éditeur, qui détient le secret, le peut encore.
- **Aucune table exposée.** L'API REST n'expose aucune table. Les règles d'accès (RLS) sont actives, sans aucune politique. Seules les fonctions lisent et écrivent. Des tests pgTAP vérifient en CI qu'aucun rôle `anon` ou `authenticated` ne lit une table, comme dans le canevas Deen4kids.
- **Fonctions (Edge Functions).** `coffre-lire` ; `coffre-ecrire` (refusée si la version a changé entre-temps ; taille imposée au palier) ; `enveloppe` ; `transfert` ; `droit-enregistrer` (vérifie la transaction signée par le store) ; `supprimer-compte` ; les fonctions de la cordée, inchangées. Plus tard : notifications serveur d'Apple et de Google.
- **La cordée garde son canal à part.** Ses requêtes ne portent ni jeton de session ni identifiant de compte (EX-CER-02). Un test réseau le vérifie.
- **Courriel.** Un SMTP à soi : l'envoi intégré de Supabase plafonne à 2 courriels par heure ([Supabase](https://supabase.com/docs/guides/auth/rate-limits)). Proposition : Scaleway Transactional Email, opéré depuis la France (lieu des données et prix à vérifier) ; Resend garde métadonnées et journaux aux États-Unis, quelle que soit la région d'envoi ([Resend](https://resend.com/docs/dashboard/domains/regions)). Domaine d'envoi propre (deen4parents.app), suivi des ouvertures et des clics coupé.
- **Sauvegardes et journaux.** Sauvegardes quotidiennes gardées 7 jours, sans restauration à la minute (PITR) : le téléphone fait foi, le coffre n'est qu'une copie. Journaux de la plateforme gardés 7 jours sur l'offre Pro ([Supabase](https://supabase.com/docs/guides/platform/logs)). Écriture du journal d'audit de l'authentification dans la base coupée ([Supabase](https://supabase.com/docs/guides/auth/audit-logs)). Sessions expirées purgées. Aucune adresse IP dans nos tables. Les fonctions journalisent le statut et la durée, jamais le corps des requêtes.
- **Aucun kit tiers ajouté.** Ni Firebase, ni Sentry, ni analyse (AGENTS, section 4.2). Les appels se font en HTTP simple, sans bibliothèque cliente qui ajouterait ses propres en-têtes (à vérifier au moment du choix).
- **Remplaçable.** Postgres standard et fonctions simples : on peut déménager. La sortie est plus lourde qu'avant : comptes et coffres à migrer, plus seulement des cordées ([architecture, l. 271](../architecture.md#L271)).

**Ce que voient Supabase, AWS ou une réquisition.** Les adresses, les identifiants, les dates, les droits du Pass, les tailles et versions des blocs, les adresses IP des sessions et des journaux (7 jours). Jamais le contenu. Supabase Inc. est une société américaine ; son équipe de support peut accéder aux données si on lui demande de l'aide ([Supabase](https://supabase.com/legal/privacy-resources/data-residency-and-transfers-faq)) : ne jamais ouvrir de ticket avec des données réelles.

**HDS.** Le chiffrement ne fait pas sortir de l'obligation : seul compte le champ de l'article L.1111-8 du code de la santé publique (données recueillies lors d'activités de prévention, de diagnostic, de soins ou de suivi social et médico-social, pour le compte de ceux qui les produisent ou du patient lui-même) ([ANS, FAQ HDS](https://esante.gouv.fr/faq/resultats?field_faq_cible=3121), réponse du 25 novembre 2026 citée par la recherche, à vérifier : le site de l'ANS bloque la lecture automatique, à relire à la main). Deen4parents note des habitudes pour soi, sans professionnel ni parcours de soins : probablement hors champ. Le mot « prévention » peut prêter à débat pour l'alcool et le tabac : une page de l'ANS précise son étendue ([ANS, prévention](https://esante.gouv.fr/faq/larticle-l-1111-8-du-csp-vise-les-activites-de-prevention-pourriez-vous-preciser-quelle-est-letendue-des-activites-visees-par-cette-disposition), à lire). À faire confirmer par le juriste ou l'ANS. Si l'HDS s'appliquait, Supabase ne conviendrait plus (aucune certification HDS trouvée sur ses pages, à vérifier sur la [liste de l'ANS](https://esante.gouv.fr/offres-services/hds/liste-des-hebergeurs-certifies)).

## Ce qui monte, ce qui reste sur le téléphone

### Ce qui monte au serveur

| Donnée | Lisible par le serveur | Pourquoi |
|---|---|---|
| Adresse e-mail, identifiant aléatoire, date de création (au jour) | oui | se connecter, recevoir le code |
| Version et date du texte accepté | oui | preuve du consentement ([RGPD, art. 7.1](https://eur-lex.europa.eu/eli/reg/2016/679/oj)) ; un consentement général au coffre, jamais un détail par module |
| Droits du Pass | oui | retrouver le Pass sur un autre appareil ; plus tard, le bon Famille+ |
| Adresse IP et type d'appareil des sessions | oui | inévitable avec Supabase Auth ; journaux 7 jours |
| Version, palier de taille, date de dernière écriture (semaine) de chaque bloc | oui | synchroniser ; purger les comptes abandonnés |
| **Bloc 0** : habitudes choisies et leurs noms, modules actifs, réglages du verrou, de Stop, de la friction, limites du budget (jamais l'usage), mode Confiance activé ou non, langue, méthode de calcul, nom de la ville, tranche d'âge, jours de jeûne à rattraper si l'option est active, clés des cordées rejointes | **non** | retrouver ses réglages et ses cordées sur un nouveau téléphone |
| **Bloc 1** : fenêtres tenues, écarts et leurs dates, compteur, « Mon mois », mois clos, plans, phrases, scènes futures en texte, leçons vues | **non** | retrouver son histoire |
| **Bloc 2** : espace discret (habitudes discrètes, leur journal) | **non**, avec une sous-clé en plus | rempli d'octets aléatoires s'il ne sert pas |
| Enveloppe de secours, transfert par QR code | **non** | retrouver la clé |

**Ce qui cache l'usage.**
- Toujours 3 blocs, présents dès la création du compte, au même palier de taille (64 Ko, puis 128 Ko…), même vides. Le serveur ne peut pas savoir si l'espace discret sert.
- Un envoi groupé, à l'ouverture ou au passage en arrière-plan, après un délai tiré au hasard. Jamais juste après un écart.
- Volume : environ 200 Ko par compte, soit environ 2 Go pour 10 000 comptes (calcul sur l'estimation des architectures, à vérifier).

**Ce que le serveur voit malgré tout.** Le rythme d'usage de l'app : les heures de connexion et d'envoi, à la semaine près pour ce qui est gardé en base, à l'heure près dans les journaux de 7 jours.

### Ce qui reste sur le téléphone

| Donnée | Pourquoi elle reste |
|---|---|
| Données de Temps d'écran : minutes, apps utilisées, « budget utilisé », fausses alertes | Contrat d'Apple, DPLA 3.3.3(P) ([Apple](https://developer.apple.com/support/terms/apple-developer-program-license-agreement/)) ; l'extension DeviceActivityReport n'a pas de réseau ([Apple](https://developer.apple.com/documentation/deviceactivity/deviceactivityreport)). EX-BUD-04 tient. |
| Jetons d'apps et autorisation Family Controls | Opaques et annulés si l'autorisation est retirée ([Apple](https://developer.apple.com/documentation/familycontrols/familyactivityselection)). Sur un nouveau téléphone, on rechoisit ses apps. |
| Table partagée (30 jours d'horaires, fins de boucliers) | Les extensions et le service ne lisent qu'elle (AGENTS, section 4.1). |
| État du verrou du jour | Aucun historique de prière (AGENTS, section 4.3 ; EX-REL-03). Les sauvegardes du serveur garderaient des jours passés, même chiffrés. |
| Coordonnées, même arrondies | [Cahier, l. 301](../cahier-des-charges.md#L301). Seul le nom de la ville part, chiffré (à trancher). |
| Minutes d'usage Android (40 jours) | Même règle que sur iPhone ; le texte de l'écran « Mon temps d'écran » reste vrai ([cahier, l. 648](../cahier-des-charges.md#L648)). |
| Signal du flou de la nudité (après l'Aïd, D-18) | DPLA 3.3.3(N). |
| Case « Orienter vite » | Jamais conservée ([cahier, l. 981](../cahier-des-charges.md#L981)). |
| Résultat du repérage alcool (positif ou non, et la date) | Sur un nouveau téléphone, refaire les questions de sécurité protège. |
| Notes vocales de 60 secondes (V1) | Lourdes, et c'est une voix (à trancher). |
| Base SQLCipher et sa clé, jeton de session, verrou local de l'espace discret | `ThisDeviceOnly`, exclus des sauvegardes. |

## Chiffrement de bout en bout : la clé

**Le schéma.** Une clé de données chiffre le coffre ; chaque moyen d'y accéder garde sa propre copie enveloppée ([Yubico](https://developers.yubico.com/WebAuthn/Concepts/PRF_Extension/Developers_Guide_to_PRF.html)).
- **Clé de compte** : 256 bits aléatoires, créés sur le premier téléphone, après le premier code. Jamais envoyée en clair.
- **Sous-clés** tirées par HKDF-SHA256 : coffre (blocs 0 et 1), discret (bloc 2, en plus), transfert.
- **Chiffrement** : AES-256-GCM, nonce aléatoire de 96 bits. Données associées : identifiant du compte, numéro du bloc, version, format. Un bloc ne peut ni être rejoué ni être échangé avec un autre.
- **Bibliothèques** : CryptoKit sur iOS, Tink (ou `javax.crypto`) sur Android. Aucune primitive écrite à la main.
- **Le code reçu par courriel ouvre le compte, jamais le coffre.** Une boîte e-mail volée ne donne que des blocs illisibles. Cela règle le risque relevé pour l'espace discret ([cahier, l. 554](../cahier-des-charges.md#L554)).

**Où vit la clé, sans mot de passe en plus.**
1. **iPhone : trousseau iCloud.** Un élément synchronisé (`kSecAttrSynchronizable`, `kSecAttrAccessibleAfterFirstUnlock`), au nom de service neutre. Le trousseau iCloud est chiffré de bout en bout, même sans la protection avancée des données ([Apple](https://support.apple.com/en-us/102651)). Si le trousseau iCloud est coupé, la clé reste sur ce téléphone ; l'app ne peut sans doute pas le savoir (à vérifier), d'où la clé de secours. Seule la clé va dans iCloud, jamais le coffre : la règle 5.1.3(ii) sur les données de santé dans iCloud ne semble pas touchée (à vérifier).
2. **Android : Block Store.** Une entrée de 32 octets. La sauvegarde dans le nuage s'active seulement si `isEndToEndEncryptionAvailable()` répond oui (Android 9 et plus, avec verrouillage d'écran). Restauration depuis le nuage : Android 12 et plus, Pixel dès Android 9 ([Android](https://developer.android.com/identity/block-store)). Sinon, Block Store ne sert qu'au transfert direct entre deux téléphones.
3. **Clé de secours.** 128 bits aléatoires, montrés une fois : 26 caractères en groupes, et un QR code à imprimer. Titre neutre : « Clé de secours Deen4parents » (EN : « Deen4parents recovery key »). On peut l'enregistrer dans l'app Mots de passe ou le gestionnaire de Google (domaine associé deen4parents.app), ou l'écrire. Elle n'est jamais envoyée par courriel. Le serveur garde la clé de compte enveloppée par elle. Pour retrouver le coffre, il faut **le code reçu par courriel et la clé de secours** : l'un sans l'autre ne suffit pas. Aléatoire, elle n'a rien à deviner : pas de dérivation lente nécessaire ([1Password](https://support.1password.com/secret-key-security/)).
4. **Depuis l'ancien téléphone (QR code).** L'ancien téléphone affiche un QR code qui porte un secret aléatoire de 256 bits. Il chiffre la clé de compte avec ce secret et dépose le bloc sur le serveur. Le nouveau téléphone, connecté au même compte, scanne, télécharge, déchiffre ; le serveur efface. Le secret ne passe jamais par le serveur. Tout est symétrique : cela tient mieux dans le temps qu'un échange par clé publique ([CEPD, recommandations 01/2020, note 81](https://www.edpb.europa.eu/system/files/2021-06/edpb_recommendations_202001vo.2.0_supplementarymeasurestransferstools_en.pdf)). C'est la voie d'iPhone vers Android, et l'inverse.
5. **V2 : passkey avec l'extension PRF.** Possible sur iOS 18 ([Apple](https://developer.apple.com/documentation/authenticationservices/asauthorizationpublickeycredentialprfassertioninput-swift.struct)), pas documentée pour les apps Android natives ([Android](https://developer.android.com/identity/passkeys/create-passkeys)). Après le Ramadan.

**Sur un nouveau téléphone.** Après le code, l'app cherche la clé dans le trousseau ou Block Store. Si elle la trouve, le coffre s'ouvre sans rien demander. Sinon, trois choix : « Depuis mon ancien téléphone », « Avec ma clé de secours », « Repartir de zéro ». Puis la personne redonne l'autorisation Temps d'écran et rechoisit ses apps. Le verrou ne marche pas tant que ces autorisations manquent ; l'écran le dit.

**L'espace discret : un second verrou, local.** Une copie de la sous-clé discrète est gardée sous contrôle biométrique (`SecAccessControl` en `ThisDeviceOnly` ; Keystore avec `setUserAuthenticationRequired`). Limite : Face ID retombe sur le code du téléphone. Si un proche connaît ce code, il ouvre l'espace discret. Un code propre à l'espace discret est une option (à trancher).

**Si tout est perdu** (téléphone, trousseau ou sauvegarde Google, clé de secours) :
- Le coffre est perdu pour toujours. Personne ne peut le rouvrir, pas même l'éditeur ([WP250](https://ec.europa.eu/newsroom/article29/items/612052)).
- Le compte, l'adresse et le Pass restent. « Repartir de zéro » crée une nouvelle clé et efface l'ancien coffre.
- Le verrou, Stop et l'aide marchent sans coffre. Pour une cordée, on redemande un lien d'invitation.
- Texte proposé, montré avant la création du compte et dans les CGU : « Si tu perds ce téléphone et ta clé de secours, personne ne peut rouvrir tes données, pas même nous. Ton compte et ton Pass restent. »
- Cette perte est-elle une violation au sens de l'article 33 ? À vérifier avec le juriste.

**Qui lit quoi.** La personne lit tout, sur ses appareils. L'éditeur et Supabase lisent l'adresse, les dates et le Pass, par la console (deux personnes au plus, double authentification). Personne d'autre ne lit le contenu. L'agent ne voit que la préproduction.

## Rien de visible sur le porno ni l'alcool

### Ce qui est public

| Endroit | Proposition |
|---|---|
| Nom | « Deen4parents » : il ne nomme aucune habitude. |
| Sous-titre (App Store) | « Ramadan, prière et écrans », déjà prévu ([lancement, l. 35](../lancement.md#L35)). Anglais à trancher : « Ramadan, prayer and screens » ou « Five fresh starts a day ». |
| Mots-clés | prière, temps d'écran, bloquer des apps, ramadan, habitudes, tabac, concentration. Aucun mot sur le porno ni l'alcool. Coût : l'app ne sortira pas sur une recherche « bloqueur porno ». |
| Description | Première ligne : « Pour tes propres habitudes, jamais pour surveiller quelqu'un. » Le compte n'ouvre rien à un parent. En bas, une phrase neutre : « Un espace discret, protégé par Face ID et réservé aux 18 ans et plus, pour les habitudes que tu gardes pour toi. » (EN : « A private space, locked with Face ID and for 18+ only, for the habits you keep to yourself. ») |
| Captures | Planches 01, 02, 05, 09, 10, 11. Jamais la 14 dans sa forme actuelle, ni la 16, ni l'espace discret ouvert. |
| Achats | « Pass 60 jours » / « 60-day Pass » ; identifiant `pass_60j` ; plus tard « Accès complet ». Descriptions sans habitude. |
| Courriels | Expéditeur « Deen4parents ». Objet « Code de connexion ». Corps impersonnel, sans « tu » ni « vous », car il peut s'afficher dans une boîte partagée : « Code de connexion : 482 913. Valable une fois, pendant 15 minutes. Demande inattendue ? Ce message peut être ignoré. » Pas d'image chargée à distance, pas de texte d'aperçu caché, pas de suivi. Aucun courriel ne parle de la clé de secours. |
| Classification | Réponses honnêtes (voir « Âge »). La fiche affichera une mention générique « alcool, tabac ou drogues » : le module Tabac, visible, suffit à l'imposer. Elle ne nomme ni le porno ni un module. |
| Page web de suppression, politique de confidentialité | Textes neutres ; la politique dit qu'un espace discret existe, sans nommer ses habitudes (à faire relire par le juriste). |

**Les notes de revue disent tout.** Apple (règle 2.3.1) et Google (« Deceptive Behavior ») interdisent les fonctions cachées ([Google](https://support.google.com/googleplay/android-developer/answer/9888077)). Les notes, que seuls les examinateurs lisent, décrivent en clair les modules Alcool et Regard, le seuil de 18 ans et l'espace discret. Taire ces modules aux examinateurs serait tromper ; ne pas les montrer en vitrine ne l'est pas, tant que rien n'est faux.

### Ce qui est sur le serveur

- Aucun des mots alcool, alcohol, porno, porn, regard, gaze, nudité, nudity, sexe (liste à valider) dans : tables, colonnes, valeurs d'énumération, chemins d'API, fonctions, identifiants de produits, chemins des liens profonds, identifiants d'extensions et de groupes d'apps, catégories de notifications, modèles de courriels, fichiers des fiches des stores.
- Un test en CI cherche ces mots et fait échouer le build.
- Dans le code, les deux modules portent des noms internes neutres : `discret_a` (Regard) et `discret_b` (Alcool).
- Aucune preuve de consentement par module en clair : elle dirait au serveur qui suit le module Regard.

### Ce qui se voit sur le téléphone

- **Écran 14 (choix des habitudes).** Les lignes « L'alcool » et « Garder mon regard » ([screens4.js, l. 42 et 43](../design/source/screens4.js#L42)) deviennent une seule ligne : « Une habitude discrète », avec « 18 ans et plus, derrière Face ID » (EN : « A private habit », « 18+, behind Face ID »). Elle n'apparaît que pour la tranche 18 ans et plus. La toucher demande Face ID, puis ouvre le choix dans l'espace discret.
- **Dans l'espace discret**, chaque module est décrit en clair : la personne doit savoir ce qu'elle choisit. Noms par défaut, que l'on peut changer ([cahier, l. 571](../cahier-des-charges.md#L571)) : « Mon cap » (Regard) et « Mon choix » (Alcool) ; EN « My course », « My choice ». Icônes géométriques, sans verre ni œil.
- **Notifications** locales et neutres (« Ta fenêtre commence. »). Rien pour l'espace discret par défaut (EX-NOT-02, EX-NOT-03).
- **Widgets, Spotlight, Siri, Centre de contrôle** : jamais un nom de module (à vérifier pour Spotlight et Siri).
- **Sélecteur d'apps** : l'espace discret est masqué avant la capture d'iOS ([Apple](https://developer.apple.com/documentation/uikit/preparing-your-ui-to-run-in-the-background)) ; `FLAG_SECURE` sur ses écrans Android ([Android](https://developer.android.com/security/fraud-prevention/activities)).
- **Écran de bouclier** pour un site choisi dans un module discret : « En pause pour l'instant. » (EN : « Paused for now. ») (à trancher).
- **EX-HAB-04 à réécrire** ([cahier, l. 615](../cahier-des-charges.md#L615)) : ni « alcool » ni le vrai nom d'un module hors de l'espace discret et de la planche « Sécurité alcool ».

### La planche « Sécurité alcool » reste

Elle protège : l'avis médical avant un arrêt brutal. On l'atteint de deux façons, sans que le mot paraisse ailleurs :
1. **Dans l'espace discret**, automatiquement quand on active « Mon choix », après le repérage (EX-HAB-01).
2. **Depuis « Besoin d'aide maintenant »**, par une ligne neutre : « Arrêter d'un coup peut être risqué : lire avant » (EN : « Stopping all at once can be risky: read first »). Elle ouvre la planche sans compte, sans Face ID, sans réseau (EX-SEC-01). La sécurité passe d'abord.

Le mot n'apparaît qu'une fois que la personne a choisi d'ouvrir cette planche. Sur l'écran d'aide, le numéro peut s'afficher avec « Ligne d'aide gratuite et anonyme », sans le nom du service. Textes à faire relire par l'addictologue.

### Les limites, dites honnêtement

- **La classification** affiche une mention générique. On ne l'évite pas sans mentir.
- **Le binaire de l'app** contient les textes de l'espace discret : qui décompresse l'app peut les lire. Les cacher ferait une fonction cachée (règle 2.3.1) : on ne le fait pas.
- **Les reçus.** Si l'achat passe par le moyen de paiement de l'organisateur d'une famille Apple ou Google, celui-ci reçoit le reçu « Deen4parents, Pass 60 jours » ([Apple](https://support.apple.com/en-ie/108774)). Le nom reste neutre.
- **Google Play** demande que toutes les fonctions soient « clear and documented in your store listing » ([Google](https://support.google.com/googleplay/android-developer/answer/9888077)). Si la phrase neutre ne suffit pas, il faudra nommer ces habitudes une fois, en mots sobres, dans la description complète : décision du porteur.

## Sans réseau

- **Le compte ne garde jamais une porte.** Le verrou, Stop, « Besoin d'aide maintenant » et « Mes apps restent bloquées » marchent sans réseau, sans session, sans coffre, en moins de 2 secondes. Les extensions et le service Android n'appellent jamais le serveur.
- **À l'heure de la prière.** Horaires calculés sur l'appareil, boucliers posés par l'appareil. Une session expirée, un compte supprimé ailleurs ou un serveur en panne ne changent rien. « En cas de doute, le blocage s'ouvre » tient.
- **Jamais de code demandé pendant un verrou**, un Stop, après un écart ou dans l'espace discret : seulement depuis Moi, Mon compte.
- **Première ouverture sans réseau.** L'aide marche. La création du compte attend le réseau, et le reste de l'accueil aussi, puisque D-20 met le compte d'abord. Un « compte en attente » pendant 24 heures est possible (à trancher).
- **La sauvegarde.** Les changements attendent dans une file locale. Ils partent groupés quand le réseau revient (BGAppRefreshTask sur iOS, WorkManager sur Android), jamais depuis une extension.
- **Un seul téléphone actif en V1.** Chaque bloc a une version ; l'écriture est refusée si la version a changé. Un second téléphone affiche : « Ce compte est utilisé sur un autre téléphone. L'utiliser ici ? » L'ancien garde son verrou local, mais n'écrit plus.
- **Règles de fusion, écrites dès maintenant pour la 1.x** (plusieurs téléphones) : on réunit les fenêtres et les écarts, chacun repéré par un identifiant aléatoire ; le compteur prend le plus grand (EX-FEN-03) ; les réglages suivent le dernier écrit, champ par champ ; un assouplissement du verrou venu d'un autre téléphone attend le Fajr suivant, un durcissement s'applique tout de suite. La fusion se fait sur le téléphone : le serveur ne lit rien.
- **Le Pass sans réseau.** StoreKit 2 et Play Billing gardent l'état sur l'appareil. Si le serveur et l'appareil ne sont pas d'accord, l'appareil gagne jusqu'à la vérification suivante.
- **Le fichier de configuration public** se lit sans session, sans identifiant ([architecture, l. 282](../architecture.md#L282)).

## Deen4kids et le forfait all

### Deux comptes séparés (proposition)

- **Ce qui est séparé** : organisations et projets Supabase, clés, domaines et domaines d'envoi, App Groups et groupes de trousseau, noms de paquets, secrets de build. Aucun Sign in with Apple groupé : sous une même équipe, Apple donne le même identifiant aux apps groupées ([WWDC 2022](https://developer.apple.com/videos/play/wwdc2022/10122/)).
- **Aucun service tiers commun.** Deen4kids utilise Firebase Messaging et Sentry (canevas) ; Deen4parents n'en utilise aucun. Rien ne relie deux appareils par un tiers.
- **Ce que voit le foyer Deen4kids** (second parent, enfants, famille élargie, comité, console, Cowork) : rien de Deen4parents. Rien n'est dans leur base.
- **Si un côté fuit.** Une fuite de Deen4parents livre des adresses, des Pass et des blocs illisibles : aucun foyer, aucun enfant. Une fuite de Deen4kids ne livre rien de Deen4parents.

### Le forfait « all » : en 2.0, pas avant

- Famille+ n'existe pas avant la 2.0 de Deen4kids, vers le 15 octobre 2027 (canevas, feuille de route). Pour le Ramadan 2027, le compte sert à la sauvegarde, au changement de téléphone, au Pass sur plusieurs appareils et à la suppression.
- **Le bon Famille+** ([forfaits, l. 221](forfaits-parents-enfants-all.md#L221)) :
  1. Le parent achète le Pass foyer dans Deen4parents.
  2. Le serveur de Deen4parents crée un bon : un identifiant aléatoire, le produit, la date de fin, signé Ed25519 par une clé réservée aux bons.
  3. Le bon passe par le téléphone (lien universel avec le bon après `#`, ou QR code), jamais d'un serveur à l'autre.
  4. Deen4kids vérifie la signature hors ligne. Son serveur ne garde qu'une empreinte du bon, pour qu'il serve une fois, et la date de fin sur le foyer. Il ne connaît ni l'adresse ni le compte Deen4parents.
  5. En cas de remboursement, Deen4parents publie une liste statique signée des empreintes annulées.
- **Le compte est bien ce qui reconnaît l'achat** : le compte Deen4parents garde le Pass foyer et émet le bon ; le compte Deen4kids le reçoit. C'est la raison de D-20.
- **Préalables** : un même éditeur pour les deux apps sur chaque store ; l'accord écrit d'Apple et de Google. Le seul chemin écrit d'Apple pour plusieurs apps est un abonnement auto-renouvelable équivalent dans chaque app ([Apple](https://developer.apple.com/documentation/storekit/offering-a-subscription-across-multiple-apps)) ; tout achat reconnu doit aussi être en vente dans l'app qui le reconnaît (règle 3.1.3(b)). Une question écrite à App Review avant de construire.
- **Limite.** Qui lit les deux bases avec leurs secrets peut relier un payeur à un foyer, tant que Deen4parents garde le lien entre le bon et le compte. Ce lien est effacé après le délai de remboursement (durée à vérifier). À écrire dans l'AIPD.

### Pourquoi pas un seul compte (l'autre architecture)

Un seul compte, dans l'authentification de la production de Deen4kids, donnerait une seule adresse pour les deux apps et un courriel qui ne dit pas quelle app l'a demandé. Mais :
- les comptes des adultes vivraient dans la production d'un autre produit, gérée par une autre équipe et sa console ;
- il faudrait changer ses réglages (modèles de courriel, durée du lien, clés de signature, déclencheurs) avant son gel du 4 janvier (canevas, PR-11) ;
- une suppression dans Deen4kids effacerait le compte Deen4parents, et « se déconnecter partout » couperait les deux ;
- les deux éditeurs deviendraient sans doute responsables conjoints (RGPD, art. 26) ;
- le forfait « all » n'en a pas besoin avant la 2.0.

Le rapport sur les forfaits recommandait déjà deux comptes et un bon à sens unique ([forfaits, l. 235](forfaits-parents-enfants-all.md#L235)). Ce document va dans le même sens.

## Effacement, export, conservation

**Supprimer mon compte** (Moi, puis Mon compte), exigé dans l'app par Apple 5.1.1(v) ([Apple](https://developer.apple.com/support/offering-account-deletion-in-your-app/)) et par Google ([Google](https://support.google.com/googleplay/android-developer/answer/13327111)) :
1. Un écran dit ce qui sera effacé, puis une confirmation (code ou Face ID du téléphone). Ni courriel, ni support, ni désactivation à la place.
2. En ligne, le téléphone quitte d'abord ses cordées avec ses jetons de suppression. Puis `supprimer-compte` efface les blocs, enveloppes, droits, consentements et la ligne de `auth.users`.
3. Sur le téléphone : la clé est effacée du trousseau (ce qui l'efface sur tous les appareils), de Block Store (`deleteBytes`), puis la base locale et la table partagée. Les boucliers se lèvent (EX-DON-04).
4. Hors ligne : l'effacement local est immédiat ; celui du serveur part dès le retour du réseau. L'écran le dit.
5. Un Pass se gère chez Apple ou Google : l'écran le dit et ouvre la bonne page.
6. Un courriel neutre confirme : objet « Compte supprimé ».

**Page web** `deen4parents.app/supprimer` : adresse, code, confirmation. Texte neutre. Lien déclaré dans Data safety. À mettre en ligne avant P3 si Google l'exige dès le test fermé (à vérifier).

**Trois boutons distincts** dans Mon compte et Mes données : « Effacer ce téléphone » (local seulement) ; « Supprimer mon compte » (tout) ; « Effacer l'espace discret » (détruit la sous-clé discrète et remplit de nouveau le bloc 2 d'octets aléatoires, au même palier : le serveur ne voit pas la différence).

**Les sauvegardes.** Les lignes effacées restent jusqu'à 7 jours dans les sauvegardes quotidiennes ([Supabase](https://supabase.com/docs/guides/platform/backups)). Les blocs y sont illisibles et leur clé n'existe plus : c'est un effacement par la clé, dont la valeur juridique est à vérifier. L'adresse, elle, y reste 7 jours : la politique de confidentialité le dit.

**Export (RGPD, art. 15 et 20).** Le serveur ne peut rendre que du chiffré. L'export lisible se fait dans l'app : un fichier JSON, après Face ID ou le code, en plus de l'export chiffré par une phrase ([architecture, l. 308](../architecture.md#L308)). Une demande reçue par courriel obtient ce que le serveur garde en clair (adresse, dates, Pass, liste des blocs) et un renvoi vers l'export de l'app.

**Durées proposées** (nouvelles entrées RM-CPT du registre, toutes « Proposé », à trancher) :

| Donnée | Durée proposée |
|---|---|
| Code de connexion | 15 minutes, une seule fois |
| Demandes de code | 5 par heure et par adresse |
| Session | tant qu'elle sert ; reconnexion après 90 jours sans usage |
| Transfert par QR code | 10 minutes, effacé après lecture |
| Compte inactif | 24 mois sans connexion, puis un courriel neutre (« Ce compte Deen4parents sera supprimé faute d'usage. »), puis effacement 30 jours après. 12 mois ne suffiraient pas : une personne qui n'ouvre l'app qu'au Ramadan serait effacée juste avant le suivant (un an lunaire dure 354 ou 355 jours). |
| Journaux de la plateforme | 7 jours, sans corps de requête |
| Sauvegardes | 7 jours |
| Preuve du consentement | vie du compte, plus le délai de prescription (à vérifier avec le juriste) |
| Droits du Pass | vie du compte ; ensuite ce que la loi impose (à vérifier avec l'expert-comptable : Apple et Google sont les vendeurs) |
| Téléphones actifs | 1 en V1 |

## Âge

- **Seuils inchangés** (D-3) : 16 ans et plus pour l'app ; Regard et Alcool à 18 ans ; aucun mode parental.
- **La porte d'âge passe avant le courriel.** Trois tranches : moins de 16 ans, 16 ou 17 ans, 18 ans ou plus. Moins de 16 ans : aucune adresse demandée, rien envoyé, rien gardé ; l'app affiche les numéros d'aide et le message du cahier.
- **Ce qui est gardé** : la tranche seulement, jamais la date de naissance, dans le bloc 0 chiffré. Le serveur ne connaît pas l'âge.
- **Avant l'espace discret** : une seconde confirmation « J'ai 18 ans ou plus », puis Face ID. Sur un nouveau téléphone, on la redemande.
- **Si la personne passe de « 18 ans ou plus » à « 16 ou 17 ans »**, les modules 18+ disparaissent de l'écran. Garder ou effacer leurs données : à trancher (proposition : proposer de les effacer).
- **Signaux du système, en plus seulement.** Apple Declared Age Range ([Apple](https://developer.apple.com/documentation/declaredagerange/requesting-people-share-their-age-range-with-your-app)) n'est pas disponible sur toutes les versions qu'accepte l'app (iOS 18, D-13 ; version exacte à vérifier). Google Play Age Signals ne cite pas la France ([Android](https://developer.android.com/google/play/age-signals/overview), à vérifier). Le signal reste sur l'appareil.
- **Consentement des 16 et 17 ans.** En France, un mineur consent seul dès 15 ans pour un service en ligne (loi Informatique et Libertés, art. 45). Ils restent des personnes vulnérables pour l'AIPD : textes écrits pour eux.
- **Pas de vérification de type Arcom** : l'app ne montre aucun contenu pornographique ([Arcom](https://www.arcom.fr/se-documenter/espace-juridique/textes-juridiques/referentiel-technique-sur-la-verification-de-lage-pour-la-protection-des-mineurs-contre-la-pornographie-en-ligne)). Pas de document d'identité, pas de reconnaissance faciale ([CNIL, recommandation 7](https://www.cnil.fr/fr/recommandation-7-verifier-lage-de-lenfant-et-laccord-des-parents-dans-le-respect-de-sa-vie-privee)).
- **Classification, en répondant honnêtement** ([Apple](https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions)) :
  - Apple : alcool, tabac ou drogues « occasionnel » ; thèmes adultes ou suggestifs « occasionnel » (module Regard, sans image) ; contenu sexuel ou nudité « aucun » ; information médicale « occasionnel » (écran de sécurité) ; santé et bien-être « oui ». Note calculée probablement 13+, relevée à 16+ pour suivre les CGU (règle 2.3.6). Un module 18+ derrière une porte d'âge impose-t-il 18+ à toute l'app ? À vérifier.
  - Google : questionnaire IARC ; en France, PEGI. Résultat possible : PEGI 16 avec le descripteur « Drogues » ([PEGI](https://pegi.info/what-do-the-labels-mean)). Remplir le questionnaire tôt pour voir le résultat réel.

## Ce que les stores et la loi imposent

| Règle | Ce qu'elle impose à Deen4parents | Certitude |
|---|---|---|
| RGPD, art. 9 ; CJUE [C-184/20](https://curia.europa.eu/jcms/upload/docs/application/pdf/2022-08/cp220133fr.pdf) et [C-252/21](https://curia.europa.eu/jcms/upload/docs/application/pdf/2023-07/cp230113fr.pdf) | Tout le compte compte comme une donnée de l'article 9 : être inscrit révèle une pratique religieuse. | probable |
| RGPD, art. 9.2.a ; [CEPD 05/2020](https://www.edpb.europa.eu/system/files/documents/files/file1/edpb_guidelines_202005_consent_en.pdf) | Consentement explicite, séparé des CGU, avant tout envoi ; preuve gardée ; retrait aussi simple que l'accord. | confirmé |
| RGPD, art. 7.4 | Un consentement exigé pour utiliser l'app risque de ne pas être libre. Avis écrit du juriste avant le premier compte réel. | probable |
| RGPD, art. 35 ; [CNIL, AIPD](https://www.cnil.fr/fr/ce-quil-faut-savoir-sur-lanalyse-dimpact-relative-la-protection-des-donnees-aipd) | AIPD obligatoire (données sensibles, mineurs de 16 et 17 ans), avant le premier compte en production, pour toute l'app. | confirmé |
| RGPD, art. 30.5 | Registre obligatoire malgré la petite taille. | confirmé |
| RGPD, art. 37.1.c | DPO probablement nécessaire quand l'app grandit ; seuil de « grande échelle » à fixer avec le juriste. | à vérifier |
| RGPD, art. 33 et 34 ; [WP250](https://ec.europa.eu/newsroom/article29/items/612052) | Fuite du coffre : en principe pas d'information des personnes (art. 34.3.a), notification à la CNIL possible. Fuite des adresses : CNIL sous 72 heures et information des personnes. Procédure écrite avant le lancement. | confirmé |
| RGPD, art. 28 et chapitre V ; [CEPD 01/2020, cas 1](https://www.edpb.europa.eu/system/files/2021-06/edpb_recommendations_202001vo.2.0_supplementarymeasurestransferstools_en.pdf) | Contrats de sous-traitance (Supabase, fournisseur de courriel). Le chiffrement avant l'envoi protège le coffre face à une société américaine ; il ne couvre pas l'adresse ni les journaux. Le Data Privacy Framework a été validé le 3 septembre 2025, un pourvoi est pendant ([IAPP](https://iapp.org/news/a/european-general-court-dismisses-latombe-challenge-upholds-eu-us-data-privacy-framework)). | confirmé |
| [CEPD 01/2025](https://www.edpb.europa.eu/system/files/2025-01/edpb_guidelines_202501_pseudonymisation_en.pdf) ; CJUE C-413/23 P | Des données pseudonymisées ou chiffrées restent, chez l'éditeur, des données personnelles. Aucune obligation n'est levée. | probable |
| HDS, art. L.1111-8 CSP ; [ANS](https://esante.gouv.fr/faq/quel-est-le-champ-dapplication-de-la-legislation-relative-lhebergement-de-donnees-de-sante-caractere-personnel) | Probablement hors champ (habitudes notées pour soi). Le chiffrement ne change rien à la question. Confirmation à demander. | probable |
| LCEN, art. 30 ; décret 2007-663 ([démarche](https://demarche.numerique.gouv.fr/commencer/declaration-relative-a-un-moyen-de-cryptologie)) | Déclaration à l'ANSSI un mois avant la fourniture en France, par le fournisseur (aujourd'hui le porteur en personne, D-2). Elle couvre aussi Apple et Google, qui diffusent. L'ANSSI peut demander le code source. Elle était déjà due pour la cordée et SQLCipher. | probable |
| Apple, conformité à l'export ([Apple](https://developer.apple.com/help/app-store-connect/reference/app-information/export-compliance-documentation-for-encryption)) | Chiffrement du système seul : aucun document. Algorithme standard hors du système (libsodium ; SQLCipher selon sa source de cryptographie, à vérifier) : joindre la déclaration française. Fixer `ITSAppUsesNonExemptEncryption`. | confirmé |
| Google Play, export ([Google](https://support.google.com/googleplay/android-developer/answer/113770)) | Aucun formulaire. La loi française vaut quand même. | confirmé |
| Apple 5.1.1(i), (ii), (v), (ix) | Politique de confidentialité réécrite ; consentement et retrait ; compte justifié et supprimable dans l'app ; app aux données sensibles publiée par une personne morale, alors que Deen4parents est sur le compte individuel du porteur (D-2, D-14). | confirmé pour (i) et (v) ; probable pour (ii) et (ix) |
| Apple 4.8 | Pas de Sign in with Apple exigé tant que l'app n'utilise que son propre compte. | confirmé |
| Apple 5.1.3(ii) | Aucune donnée de santé dans iCloud : seule la clé y va, jamais le coffre. | confirmé (application à la clé : à vérifier) |
| Apple DPLA 3.3.3(P), (N), (O) ([Apple](https://developer.apple.com/support/terms/apple-developer-program-license-agreement/)) | (N) : le signal du flou ne sort jamais du téléphone, le texte l'interdit. (P) : les données de Temps d'écran ne servent qu'au contrôle de ses propres apps et ne se partagent pas au-delà de la personne et de son appareil ; (O) : la tranche d'âge ne sert qu'à adapter l'app. Pour (P) et (O), le texte n'interdit pas en toutes lettres l'envoi : les garder sur le téléphone est notre lecture prudente. L'extension DeviceActivityReport, elle, n'a pas de réseau ([Apple](https://developer.apple.com/documentation/deviceactivity/deviceactivityreport)). | confirmé pour (N) et l'extension ; lecture prudente pour (P) et (O) |
| Apple, App Privacy ([Apple](https://developer.apple.com/app-store/app-privacy-details/)) | Déclarer adresse, identifiant, achats. Le coffre, gardé illisible, ne devrait pas compter (« readable form »), mais Apple ne parle pas du chiffrement : lui demander. | probable |
| Apple 3.1.3(b) | Tout achat reconnu dans une app doit aussi y être en vente. | confirmé |
| Apple 2.3, 2.3.1, 2.3.7 | Fiche fidèle sans tout montrer ; aucune fonction cachée aux examinateurs ; nom de 30 caractères au plus. | confirmé |
| Google Play, suppression de compte ([Google](https://support.google.com/googleplay/android-developer/answer/13327111) ; [politique Données utilisateur](https://support.google.com/googleplay/android-developer/answer/10144311)) | Chemin dans l'app et page web, déclarés dans Data safety. Une désactivation ou un « gel » ne compte pas (politique Données utilisateur). | confirmé |
| Google Play, Data safety ([Google](https://support.google.com/googleplay/android-developer/answer/10787469)) | Le coffre chiffré de bout en bout n'est pas à déclarer ; adresse, identifiant, achats le sont. | confirmé |
| Google Play, « Stalkerware » ([Google](https://support.google.com/googleplay/android-developer/answer/9888380)) | La cordée ne donne jamais accès à l'usage ou aux écarts d'un autre adulte. | probable |
| Google Play, déclaration « Health apps » ([Google](https://support.google.com/googleplay/android-developer/answer/16679511)) | Catégorie bien-être. Si la mention « not a medical device » est exigée, sa traduction heurte la grille de vocabulaire : exception pour la fiche à trancher. | probable |
| Google Play, API d'accessibilité | Ne s'applique pas en V1 : AGENTS (section 4.1) exclut le service d'accessibilité. | confirmé |

## Écrans à créer ou à changer

| Écran | Contenu proposé | Statut |
|---|---|---|
| Planche 13, Accueil 1/7 | `etapes(1, 7)` au lieu de `etapes(1, 6)` ([screens4.js, l. 17](../design/source/screens4.js#L17)). | à changer |
| Âge | Inchangé, mais avant toute demande d'adresse. | ordre à confirmer |
| **Accueil 2/7 : Ton compte** | Titre « Crée ton compte. » ; « Il garde tes réglages et tes mois, chiffrés. » ; champ « Adresse e-mail » ; « Choisis une adresse que toi seul lis. » ; bouton « Recevoir un code » ; « J'ai déjà un compte » ; lien vers la politique. | à créer |
| **Code reçu** | 6 cases avec collage automatique ; « Renvoyer le code » après 60 s ; « Changer d'adresse » ; états : code expiré, pas de réseau. | à créer |
| **Ce que ton compte garde** (consentement) | « En clair, pour te connecter et reconnaître ton Pass : ton adresse et ton Pass. » ; « Chiffré sur ce téléphone avant de partir : tout le reste. Personne d'autre ne peut le lire, pas même nous. » ; « Jamais envoyé : Temps d'écran, verrou du jour, position exacte. » ; case non cochée « J'accepte que mes données, chiffrées, soient gardées avec mon compte. » [Relecture : juriste] | à créer |
| **Ta clé de secours** | La clé, « Enregistrer dans Mots de passe », « Copier », « Je l'ai notée » ; la phrase sur la perte totale. Obligatoire si aucune copie chiffrée du système n'est active ; sinon « Plus tard », avec un rappel hors Stop, hors écart, hors espace discret. | à créer |
| Planche 14, Accueil 4/7 | `etapes(4, 7)` ([l. 57](../design/source/screens4.js#L57)) ; une seule ligne « Une habitude discrète » à la place des lignes 42 et 43 ; texte de la ligne 66 changé (voir plus bas). | à changer |
| Accueil 5/7, 6/7, 7/7 | Temps d'écran, verrou, Stop : renumérotés ([cahier, l. 840 à 854](../cahier-des-charges.md#L840)). | à changer |
| **Retrouver tes données** (nouveau téléphone) | « C'est fait. » si la clé arrive seule ; sinon « Depuis mon ancien téléphone », « Avec ma clé de secours », « Repartir de zéro » ; puis « Choisis à nouveau les apps à mettre en pause ». | à créer |
| **Ajouter ce téléphone** (QR code) | Sur l'ancien téléphone : le QR code et un compte à rebours de 10 minutes. | à créer, ou 1.1 |
| **Moi** (onglet 4) | Mon compte, Mes données, Gérer mes achats, Besoin d'aide maintenant, Réglages, mention « ne remplace pas un avis médical ». | à créer |
| **Mon compte** | Adresse masquée (a•••@exemple.fr), Pass, « Restaurer mes achats », « Ajouter un téléphone », « Changer ma clé de secours », « Se déconnecter » (« Ton verrou continue de marcher. »), « Supprimer mon compte ». | à créer |
| **Mes données** | Trois listes : chiffré sur notre serveur ; lisible sur notre serveur (adresse, Pass) ; jamais envoyé. Exporter (JSON lisible, ou fichier chiffré). « Effacer ce téléphone », « Effacer l'espace discret ». | à refaire ([cahier, l. 870](../cahier-des-charges.md#L870)) |
| **Supprimer mon compte** | Ce qui est effacé, le délai des sauvegardes (7 jours), le Pass géré chez Apple ou Google, une confirmation. | à créer |
| Planche 06 (téléphone posé) | « Le compte avance… » devient « Le décompte avance… » ([screens2.js, l. 62](../design/source/screens2.js#L62)). | à changer |
| Besoin d'aide maintenant | Ligne neutre vers la planche 16. | à changer |
| Espace discret | Noms « Mon cap », « Mon choix » ; icônes géométriques ; masqué dans le sélecteur d'apps. | à changer |
| Courriels | Code de connexion ; compte supprimé ; compte inactif. En français et en anglais. | à créer |
| Page web | `deen4parents.app/supprimer`. | à créer |

Après chaque planche : reconstruire en français et en anglais, copier les PNG dans `design/`, republier les deux canevas. Les planches 01, 02, 03, 04, 05, 07, 08, 09, 10, 12, 15 et 16 ne changent pas.

## Textes publics à corriger

Avec le chiffrement de bout en bout, plusieurs textes redeviennent vrais : l'éditeur ne peut pas lire les habitudes. Les corrections ci-dessous en tiennent compte. Toutes sont à trancher ; celles qui parlent de données passent par le juriste.

| Fichier, ligne | Aujourd'hui | Correction proposée |
|---|---|---|
| [design/video/render.js, l. 71](../design/video/render.js#L71) | « Nothing leaves your phone. » / « Rien ne quitte ton téléphone. » (affichée, pas dite par la voix) | « Encrypted, even from us. » / « Chiffré, même pour nous. » Ou « No ads. No data sold. » Ou la retirer, et retirer 34.71 de `endCues` ([short-en.json, l. 8](../design/video/voix/short-en.json#L8)). Aucune nouvelle prise de voix. Vérifier si la vidéo est déjà en ligne. |
| [design/video/README.md, l. 5](../design/video/README.md#L5) | « rien ne quitte le téléphone » | Retirer, ou mettre la ligne retenue. |
| [design/video/render.js, l. 47 et 70](../design/video/render.js#L47) | « Never who. » ; « Free for all of Ramadan. » | Inchangées : elles restent vraies. |
| [screens4.js, l. 66](../design/source/screens4.js#L66) | « Tes choix restent sur ton téléphone. Personne, pas même ta cordée, ne les voit. » | « Tes choix sont chiffrés avant de quitter ton téléphone. Personne d'autre ne peut les lire, pas même nous. » / « Your choices are encrypted before they leave your phone. No one else can read them, not even us. » |
| [screens4.js, l. 42 et 43](../design/source/screens4.js#L42) | « L'alcool » ; « Garder mon regard » ; « Espace discret, verrouillé, jamais partagé » | Une ligne : « Une habitude discrète » / « 18 ans et plus, derrière Face ID ». |
| [screens4.js, l. 17 et 57](../design/source/screens4.js#L17) | `etapes(1, 6)`, `etapes(3, 6)` | `etapes(1, 7)`, `etapes(4, 7)`. |
| [screens3.js, l. 116](../design/source/screens3.js#L116) | « … Ce que chacun combat reste privé. » | Inchangée si le chiffrement de bout en bout est retenu : elle redevient vraie envers l'éditeur. |
| [screens2.js, l. 63](../design/source/screens2.js#L63) et [screens4.js, l. 166](../design/source/screens4.js#L166) | « ta prière reste entre toi et Allah » | Inchangées, si l'état du verrou du jour reste sur le téléphone. |
| [screens2.js, l. 62](../design/source/screens2.js#L62) | « Le compte avance… » | « Le décompte avance… ». |
| [lancement.md, l. 19](../lancement.md#L19) | « … sans qu'aucune donnée ne quitte le téléphone. » | « … au rythme des cinq prières. Ce que tu y notes est chiffré sur ton téléphone : nous ne pouvons pas le lire. » |
| [lancement.md, l. 30](../lancement.md#L30) | « La confidentialité vérifiable » : l'étiquette « Données non collectées » | « Chiffré de bout en bout » : l'éditeur ne peut pas lire les habitudes ; pas de pistage ; page « Ce que nous ne faisons pas » réécrite. |
| [lancement.md, l. 34](../lancement.md#L34) | Première ligne des fiches | Ajouter : un compte est demandé ; il ne donne aucun accès à un parent. |
| [lancement.md, l. 47 et 48](../lancement.md#L47) | P3 et P4 | Ajouter : page de suppression, Data safety refait, compte de revue, AIPD de toute l'app, tests pgTAP verts, suppression testée de bout en bout. |
| [lancement.md, l. 64 et 71](../lancement.md#L64) | AIPD de la cordée ; étiquette « Données non collectées » ; repli de D-10 | AIPD de toute l'app ; étiquette qui déclare adresse, identifiant, achats, comparée à la capture réseau (EX-CNF-03). |
| [lancement.md, l. 74](../lancement.md#L74) | Carte d'invitation de la cordée | Le parcours d'arrivée gagne l'âge et le compte : à dessiner. |
| [lancement.md, l. 98](../lancement.md#L98) | « L'app n'envoie aucun indicateur (D-12). » | Ajouter : aucun indicateur n'est calculé à partir des comptes (à trancher avec D-12). |
| [lancement.md, l. 132](../lancement.md#L132) | « … sans collecter de données. » | « … avec des données chiffrées que l'éditeur ne peut pas lire. » |
| [lancement.md, l. 142](../lancement.md#L142) | « Et les enfants ? » | Ajouter : « Ton compte Deen4parents est séparé de Deen4kids : rien n'en est visible depuis Deen4kids. » |
| [lancement.md, l. 143](../lancement.md#L143) | « Rien : elles restent sur le téléphone… » | « Ton compte garde ton adresse et ton Pass. Le reste est chiffré sur ton téléphone avant de partir : nous ne pouvons pas le lire. Pas de publicité, aucune revente. Tu peux supprimer ton compte depuis l'app. Au départ, rien ne quittait le téléphone ; nous avons ajouté un compte pour changer de téléphone et pour un Pass commun avec Deen4kids. » |
| [lancement.md, l. 144](../lancement.md#L144) | « Vous faites payer la religion ? » | Inchangée tant que le forfait « all » ne touche ni au Ramadan gratuit ni à « Je ne peux pas payer ». |
| [cahier, l. 506](../cahier-des-charges.md#L506) | « … stockés sur l'appareil. Personne ne les voit, pas même la cordée. » | « Les choix sont chiffrés sur l'appareil avant de partir. Personne d'autre ne peut les lire, ni l'éditeur ni la cordée. » |
| [cahier, l. 648](../cahier-des-charges.md#L648) | Pied de « Mon temps d'écran » | Inchangé : ces données restent sur le téléphone. |
| [cahier, l. 871](../cahier-des-charges.md#L871) | « Ce que nous ne faisons pas » : « pas de compte obligatoire… pas de localisation envoyée… » | « Pas de publicité. Pas de traceur. Pas de vente de données. Pas de vérification de la prière. Nous ne pouvons pas lire ce que tu notes : c'est chiffré sur ton téléphone avant de partir. Ta position exacte et tes données de Temps d'écran ne quittent jamais ton téléphone. Nous t'écrivons seulement pour te donner ton code de connexion. » |
| [cahier, l. 1181](../cahier-des-charges.md#L1181) | Politique : « Tes prières et tes combats restent sur ton téléphone » | « Ce que ton compte garde, et ce que nous ne pouvons pas lire », avec le tableau exact. |
| [cahier, l. 1166](../cahier-des-charges.md#L1166) | « Données non collectées » visé | Déclaration exacte (adresse, identifiant, achats) ; demander à Apple pour le coffre. |
| [charte.md, l. 165](../charte.md#L165) | Tableau « On dit / On évite » | Ajouter : « Recevoir un code », « Mon compte », « Supprimer mon compte », « Clé de secours » ; éviter « authentification », « token », « OTP », « magic link ». |

### Documents de travail à mettre à jour (après validation)

L'inventaire du 14 décembre en relève environ 180. Les plus urgents, parce qu'un agent les suivrait à la lettre :

| Fichier, ligne | Pourquoi |
|---|---|
| [AGENTS.md, l. 54](../AGENTS.md#L54) | « Aucune donnée … ne quitte l'appareil » : contraire à D-20. Réécrire : ce qui part, vers quel domaine, chiffré comment ; ce qui ne part jamais. |
| [AGENTS.md, l. 30, 57, 93](../AGENTS.md#L30) | Serveur élargi aux comptes ; aucun jeton de session dans la table partagée ; revue humaine pour l'authentification, la synchronisation, la suppression, les règles d'accès, les courriels. |
| [architecture.md, sections 1, 6, 9, 10.2, 13, 14](../architecture.md#L9) | « Tout sur l'appareil », « pour la cordée seulement », « ni serveur » pour les achats, coûts, cases cochées. Ajouter une section « Serveur de comptes et coffre chiffré ». |
| [cahier, l. 959 à 967, 999 à 1004, 1232](../cahier-des-charges.md#L959) | Principes de la section 16, EX-DON-01 à 06, exclusion « Comptes et synchronisation ». Ajouter des sections « Compte » (EX-CPT) et « Synchronisation » (EX-SYN). |
| [cahier, l. 615](../cahier-des-charges.md#L615) | EX-HAB-04 réécrite (voir plus haut). |
| [decisions.md](../decisions.md#L30) | Écrire D-20 (tableau, détail, journal) et les questions nées de D-20 ; revoir D-10, D-12, D-9. |
| [risques.md, l. 22, 120, 126, 151, 153](../risques.md#L22) | R9 revu ; le compte dans l'ordre de coupe R7 ; parades fausses depuis D-20 ; nouveaux risques (liste plus bas). |
| [registre-des-modeles.md](../registre-des-modeles.md#L131) | Entrées RM-CPT ; interrupteur « synchronisation suspendue ». |
| [recherche/conformite-securite.md](conformite-securite.md#L6) et [recherche/flou-nudite.md](flou-nudite.md#L463) | Une note D-20 en tête, sans réécrire ces archives. |

## Coûts et calendrier

### Coûts (prix publics vus le 14 décembre 2026)

| Poste | Montant | Note |
|---|---|---|
| Supabase Pro, organisation Deen4parents, production | 25 USD par mois | 100 000 utilisateurs actifs par mois et sauvegardes de 7 jours inclus ; porte aussi la cordée ([Supabase](https://supabase.com/pricing)) |
| Préproduction | environ 10 USD par mois | instance Micro (à vérifier) |
| Instance plus grande pour le pic | environ +15 USD par mois, si besoin | à vérifier |
| Courriel (Scaleway TEM) | 0 à 5 € par mois pour 10 000 utilisateurs | 300 courriels gratuits par mois, puis 0,25 € les 1 000 (à vérifier) |
| Domaines deen4parents.app, .com, .fr | quelques dizaines d'euros par an | à vérifier |
| Restauration à la minute (PITR) | 100 USD par mois | non recommandée |
| Offre Team de Supabase | 599 USD par mois | évitée par l'organisation à part |
| Relecture extérieure du schéma de clés | quelques milliers d'euros, une fois | sur devis (à vérifier) |
| Juriste : AIPD, CGU, politique, base légale, ANSSI | une fois | sur devis |

**Total récurrent : environ 35 à 45 USD par mois jusqu'à 10 000 utilisateurs ; 60 à 110 USD vers 100 000** (calcul). L'architecture comptait 0 à 110 USD par mois selon la phase, pour la cordée seule ([architecture, l. 397](../architecture.md#L397)).

### Calendrier (Ramadan vers le 8 février 2027)

| Quand | Quoi |
|---|---|
| **15 au 18 décembre (P2)** | Le porteur tranche les dix premières questions. Déclaration à l'ANSSI déposée, avec une demande d'attestation anticipée. Organisation Supabase et domaines créés. D-20 écrite dans decisions.md. Juriste saisi : AIPD de toute l'app, base légale, 5.1.1(ix). Question écrite à Apple sur App Privacy et le coffre chiffré. |
| **16 au 26 décembre** | Agent : schéma, fonctions, tests pgTAP, écrans du compte, clé dans le trousseau et Block Store, bloc 0. Le test fermé Android (P3, 26 décembre) peut partir sans compte ; le compte arrive dans une version suivante du test. |
| **28 décembre au 8 janvier** | Clé de secours, nouveau téléphone, suppression dans l'app et page web, blocs 1 et 2, test des mots en CI. Politique de confidentialité, étiquettes, notes de revue, compte de revue. Relecture du schéma de clés. |
| **4 au 8 janvier (P4)** | Soumission iOS du « socle » (rangs 1 à 5 de R7) avec le compte minimal. |
| **Vers le 15 au 18 janvier** | Fin du délai d'un mois de l'ANSSI, si le dépôt part cette semaine. Mise à disposition en France libre à partir de là (à vérifier : une version de test compte-t-elle ?). |
| **20 janvier (P5)** | Espace discret et cordée (rangs 6 et 7) ; transfert par QR code s'il est prêt. |
| **1er février (P7)** | Gel. |
| **Après l'Aïd** | Plusieurs téléphones actifs et fusion ; code propre à l'espace discret ; réglage pour téléphone partagé ; passkey PRF (V2). |
| **2.0 de Deen4kids, vers le 15 octobre 2027** | Pass d'un an lié au compte, Pass foyer et bon Famille+. |

**Charge** : environ 2 à 3 semaines d'agent en plus pour les deux plateformes, sur environ 5 (à vérifier). Le compte prend du temps aux rangs 6 et 7 de R7.

**Si ça ne tient pas, ordre de coupe proposé** : le transfert par QR code passe en 1.1 ; sur un Android sans chiffrement de bout en bout disponible, seule la clé de secours sert. On ne coupe jamais la clé de secours, la suppression du compte ni le test des mots.

## Risques

1. **Refus d'Apple au titre de 5.1.1(v).** Le verrou marche sans compte. Parade : notes de revue, compte de revue ; repli « compte sans adresse ».
2. **Refus d'Apple au titre de 5.1.1(ix).** Données sensibles, app publiée depuis un compte individuel (D-2). Parade : demander à Apple maintenant ; transfert vers la SARL (D-14), qui touche à Family Controls.
3. **Calendrier.** 2 à 3 semaines de plus sur 5 ; ANSSI, AIPD et juriste dans le même temps. L'espace discret et la cordée risquent de glisser.
4. **ANSSI.** Aucune déclaration déposée, alors que la cordée et SQLCipher la demandaient déjà. Délai d'un mois ; sanctions pénales prévues (montant à vérifier).
5. **Perte totale de la clé.** Données perdues pour toujours ; demandes au support sans réponse possible ; avis en colère si ce n'est pas dit avant.
6. **Liste des adresses en clair.** Elle révèle l'usage d'une app religieuse (art. 9). Sa fuite impose d'informer chaque personne. Le chiffrement ne couvre pas ce cas.
7. **Boîte e-mail partagée ou volée.** Elle donne le compte et le Pass, pas le coffre (il faut aussi la clé de secours ou un ancien téléphone). Les courriels restent impersonnels.
8. **Consentement non libre (art. 7.4).** À trancher par le juriste avant le premier compte réel.
9. **Erreur dans le code de chiffrement** : données associées oubliées, clé dans un journal, format différent entre iOS et Android. Parade : relecture extérieure, tests croisés entre plateformes, aucune clé journalisée.
10. **Métadonnées.** Adresse IP et type d'appareil dans les sessions et journaux (7 jours). Tailles et heures d'envoi, si les paliers et l'envoi groupé sont oubliés.
11. **Transferts hors de l'Union.** Supabase Inc. est américaine ; le Data Privacy Framework peut tomber. Garder les clauses types.
12. **Classification.** La fiche affichera « alcool, tabac ou drogues ». Imposé, pas choisi.
13. **Google « Deceptive Behavior ».** La phrase neutre sur l'espace discret peut ne pas suffire.
14. **Proche qui connaît le code du téléphone.** Face ID retombe sur ce code et ouvre l'espace discret.
15. **Identifiant Apple partagé en famille.** La clé synchronisée peut arriver sur l'iPad d'un enfant. Parade : session `ThisDeviceOnly`, code reçu par courriel, Face ID et nouvelle confirmation d'âge sur chaque appareil.
16. **Abandon à l'accueil.** Deux écrans de plus avant toute protection ; effet non mesuré ([fondements, l. 47](../fondements-scientifiques.md#L47)).
17. **Panne du courriel pendant le pic de J1 à J3** : l'accueil se bloque. Parade : surveiller l'envoi ; limite d'envoi vérifiée ; interrupteur à trancher.
18. **Documents contradictoires.** Tant que AGENTS, l'architecture et le cahier disent « rien ne quitte l'appareil », un agent suivra l'ancienne règle.
19. **Block Store** : Google oriente la reconnexion vers Restore Credentials ; le stockage d'octets peut changer.
20. **Forfait « all » (2.0)** : Apple peut refuser un Pass vendu dans une seule app et reconnu par un bon.

## À trancher par le porteur

| # | Question | Recommandation | Avant le |
|---|---|---|---|
| 1 | Un seul compte pour Deen4parents et Deen4kids, ou deux comptes séparés ? | Deux comptes séparés, deux organisations Supabase ; le forfait « all » en 2.0 par un bon signé. | tranchée le 14 déc. : deux comptes séparés (D-20) |
| 2 | Compte par adresse e-mail et code, ou compte sans adresse créé en silence ? | Adresse et code, lecture littérale de D-20. Le compte sans adresse en repli si Apple refuse (5.1.1(v)) ou si la liste des adresses paraît trop exposée. | tranchée le 14 déc. : adresse et code (D-20) |
| 3 | Fournisseur de courriel ? | Scaleway Transactional Email (France), après vérification du lieu des données ; sinon Brevo ; Resend seulement si l'on accepte des métadonnées aux États-Unis. | tranchée le 14 déc. : Scaleway (D-20) |
| 4 | Organisation Supabase propre à Deen4parents ? | Oui, avec la cordée dedans. | découle de la question 1 (14 déc.) |
| 5 | Liste de ce qui reste sur le téléphone ? | Temps d'écran, jetons d'apps, verrou du jour, coordonnées, minutes Android, flou, « Orienter vite », repérage alcool, notes vocales (V1). | tranchée le 14 déc. : la liste proposée (D-20) |
| 6 | Le nom de la ville dans le coffre chiffré ? | Oui ; les coordonnées jamais. | tranchée le 14 déc. : oui, ville chiffrée (D-20) |
| 7 | Clé de secours obligatoire ? | Obligatoire si aucune copie chiffrée du système n'est active ; sinon « Plus tard », avec rappel. | tranchée le 14 déc. : selon le cas (D-20) |
| 8 | Chiffrement sur iOS : CryptoKit seul, ou libsodium aussi (cordée, export) ? | CryptoKit pour le coffre et le transfert. Pour la cordée et l'export, passer aussi au système si l'architecture de la cordée le permet (à vérifier) : un document de moins chez Apple. Vérifier SQLCipher. | tranchée le 14 déc. : CryptoKit seul (D-20) |
| 9 | Qui dépose la déclaration ANSSI, et quand ? | Le porteur, éditeur actuel sur les deux stores (D-2), cette semaine, avec une demande d'attestation anticipée. | tranchée le 14 déc. : le porteur, d'ici le 16 déc. (D-20) |
| 10 | Le compte dans l'ordre de coupe R7, et si le compte n'est pas prêt à P4 ? | Compte minimal dans le socle, jamais coupé. S'il n'est pas prêt le 8 janvier : soumettre le socle sans compte et ajouter le compte avant P5, exception temporaire à D-20 que seul le porteur peut accepter. | tranchée le 14 déc. : socle sans compte puis compte avant P5, accepté (D-20) |
| 11 | D-10 : AIPD de toute l'app avant P4 ? | Oui. Le repli « la cordée sort plus tard » ne protège plus le lancement. | tranchée le 14 déc. : oui, toute l'app (D-20) |
| 12 | D-12 : calculer des indicateurs à partir des comptes ? | Non. Seulement des totaux techniques (nombre de comptes, volume) pour dimensionner, jamais par personne. Le dire en public. | tranchée le 14 déc. : non, totaux techniques (D-20) |
| 13 | Noms neutres des modules discrets et ligne « Une habitude discrète » ? | « Mon cap » et « Mon choix », renommables ; EX-HAB-04 réécrite. | avant les captures (P4) |
| 14 | Phrase neutre en fin de fiche et mots-clés sans terme sensible ? | Oui, en acceptant moins de visibilité dans les recherches. | P3 |
| 15 | Accepter les mentions génériques de classification ? | Oui : on ne les évite pas sans mentir. | P3 |
| 16 | Déclaration App Privacy pour le coffre chiffré ? | Demander à Apple ; sans réponse avant P4, ne pas déclarer le coffre, avec l'avis du juriste. | P4 |
| 17 | Synchronisation : un seul téléphone actif en V1 ? | Oui ; plusieurs téléphones après l'Aïd, avec les règles de fusion écrites ici. | 18 déc. |
| 18 | Compte de revue ? | Code fixe pour une seule adresse, actif seulement pendant les revues. | P3 |
| 19 | Que fait « Se déconnecter » ? | Le verrou continue ; les données locales restent chiffrées ; « Effacer ce téléphone » pour tout retirer. | 18 déc. |
| 20 | Compte en attente si le réseau manque au premier lancement ? | Non : l'aide marche, le reste attend le réseau. | P4 |
| 21 | Comptes inactifs ? | 24 mois, puis un courriel neutre, puis effacement 30 jours après. | P4 |
| 22 | Code propre à l'espace discret, en plus de Face ID ? | Après l'Aïd, en option. | après l'Aïd |
| 23 | Réglage « Des enfants utilisent parfois ce téléphone » (espace discret masqué, Face ID à chaque ouverture) ? | Après l'Aïd. | après l'Aïd |
| 24 | Restauration à la minute (PITR) ? | Non. | P4 |
| 25 | Relecture extérieure du chiffrement ? | Légère, sur le schéma de clés, avant P5 ; complète avant la 2.0. | 18 déc. (devis) |
| 26 | Mot pour le décompte ? | « Décompte » pour Stop et le téléphone posé ; « compteur » pour un module. | P4 |
| 27 | Sous-titre anglais ? | « Ramadan, prayer and screens », par symétrie avec le français. | P4 |
| 28 | Retirer les modules discrets de l'app ? | Non. Le chiffrement et la discrétion suffisent. L'option ne redevient utile que si Apple refuse au titre de 5.1.1(ix) ou de la classification. | — |
| 29 | Qui met à jour AGENTS, l'architecture, le cahier, decisions.md, et quand ? | Première mise à jour faite le 14 décembre, en « proposé » (liste dans `decisions.md`, D-20, « Fichiers »). L'agent principal la reprend dès que le porteur a tranché les questions 1 à 12, avant tout code du compte. | 18 déc. |

## Notes du jury

**Les deux architectures.** A, « un seul compte » : authentification commune dans la production de Deen4kids, coffre dans un projet Supabase à part, dans une autre organisation. B, « comptes séparés » : une organisation Supabase propre à Deen4parents, aucun lien avec Deen4kids avant un bon signé en 2.0.

| Critère (sur 10) | A, un seul compte | B, comptes séparés |
|---|---|---|
| Protection des données sensibles | **8.** Vrai chiffrement de bout en bout, enveloppes, et coffre séparé des adresses sous pseudonyme ; l'éditeur garde le secret du pseudonyme. | **7.** Vrai chiffrement de bout en bout et emplacements de taille fixe, mais adresses et coffres dans la même base, reliés en clair par l'identifiant. |
| Discrétion | **9.** Un courriel impersonnel qui ne dit pas quelle app l'a demandé, et des noms neutres partout ; l'adresse du projet Deen4kids reste lisible dans l'app. | **8.** Noms neutres, test des mots en CI, idée du téléphone partagé ; mais le courriel vient de deen4parents.app. |
| Cloisonnement avec le foyer Deen4kids | **4.** Les comptes des adultes vivent dans la production de Deen4kids, et une suppression dans Deen4kids efface le compte Deen4parents. | **9.** Deux organisations, aucun identifiant commun ; seul un bon signé passe, par le téléphone, en 2.0. |
| Conformité (RGPD, HDS, Apple, Google) | **6.** Chiffrement solide, mais responsabilité conjointe probable (art. 26) et libsodium qui demande un document chez Apple. | **7.** Courriel hébergé en France, CryptoKit sans document chez Apple, suppression complète ; restent 5.1.1(v), l'art. 7.4 et l'ANSSI. |
| Faisabilité pour le Ramadan 2027 | **4.** Dépend de réglages à faire dans la production d'un autre produit avant son gel du 4 janvier, et ajoute la fusion entre plusieurs téléphones. | **6.** Ne dépend que de Deen4parents et limite la V1 à un téléphone actif ; le calendrier reste serré. |
| Simplicité pour l'utilisateur | **8.** Une seule adresse pour les deux apps, plusieurs téléphones à la fois. | **6.** Deux comptes pour qui utilise les deux apps, un seul téléphone actif, et une clé de 12 mots à vérifier. |
| Coût | **7.** 25 à 60 USD par mois, mais du travail caché du côté de Deen4kids. | **8.** 35 à 40 USD par mois jusqu'à 10 000 utilisateurs, sans travail chez Deen4kids. |
| **Total** | **46** | **51** |

**Synthèse.** B sert de base : le cloisonnement et la faisabilité comptent le plus, à cinq semaines du Ramadan. On y greffe :
- **de A** : le pseudonyme HMAC et les tables non exposées (fonctions seules) ; le courriel impersonnel, sans « tu » ni « vous » ; les règles de fusion écrites dès maintenant ; trois blocs plutôt que six ; la limite du code du téléphone pour l'espace discret ; P3 qui peut partir sans compte ; les noms d'achat neutres face aux reçus de la famille ;
- **des recherches** : le transfert par QR code tout symétrique ; la place de la clé de secours avant toute donnée sensible ; la preuve de consentement générale, jamais par module ;
- **de B, gardé** : l'organisation à part, le courriel en France, CryptoKit, l'export lisible dans l'app, « Effacer l'espace discret » qui remplit de nouveau le bloc, l'enregistrement de la clé dans Mots de passe.

Note estimée de la synthèse : protection 8, discrétion 9, cloisonnement 9, conformité 7, faisabilité 6, simplicité 7, coût 8, soit **54**.

**Erreurs relevées.**
- A dit que Deen4kids reste une app web jusqu'à l'Aïd (« son D-32 ») ; le canevas décrit une app mobile Flutter. À vérifier ; le verdict ne change pas.
- A réduit la durée du code à 15 minutes dans Deen4kids, ce qui réduit aussi la durée de son lien de connexion.
- B vouvoie dans ses textes d'interface (« Votre courriel », « Connectez-vous ») : AGENTS (section 4.4) demande le tutoiement neutre. Corrigé ici.
- B nomme l'achat « Pass parents 60 jours » ; le rapport sur les forfaits garde « Pass » comme nom affiché. Corrigé ici.
- B écrit « Apple : 16+ (D-3) » ; la note calculée par Apple dépend des réponses (probablement 13+, relevée à 16+).
- Le contexte de la tâche parle d'un service d'accessibilité Android ; AGENTS (section 4.1) l'exclut en V1.
- Ni A ni B ne relèvent que SQLCipher, déjà prévu, pose la même question que libsodium pour la conformité à l'export d'Apple.

## Sources

- Apple : [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) ; [App privacy details](https://developer.apple.com/app-store/app-privacy-details/) ; [Offering account deletion in your app](https://developer.apple.com/support/offering-account-deletion-in-your-app/) ; [Developer Program License Agreement](https://developer.apple.com/support/terms/apple-developer-program-license-agreement/) ; [Export compliance documentation for encryption](https://developer.apple.com/help/app-store-connect/reference/app-information/export-compliance-documentation-for-encryption) ; [Age ratings values and definitions](https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions) ; [Declared Age Range](https://developer.apple.com/documentation/declaredagerange/requesting-people-share-their-age-range-with-your-app) ; [iCloud data security overview](https://support.apple.com/en-us/102651) ; [kSecAttrSynchronizable](https://developer.apple.com/documentation/security/ksecattrsynchronizable) ; [PRF assertion input](https://developer.apple.com/documentation/authenticationservices/asauthorizationpublickeycredentialprfassertioninput-swift.struct) ; [FamilyActivitySelection](https://developer.apple.com/documentation/familycontrols/familyactivityselection) ; [DeviceActivityReport](https://developer.apple.com/documentation/deviceactivity/deviceactivityreport) ; [Preparing your UI to run in the background](https://developer.apple.com/documentation/uikit/preparing-your-ui-to-run-in-the-background) ; [Offering a subscription across multiple apps](https://developer.apple.com/documentation/storekit/offering-a-subscription-across-multiple-apps) ; [Partage des achats](https://support.apple.com/en-ie/108774) ; [WWDC 2022, Sign in with Apple](https://developer.apple.com/videos/play/wwdc2022/10122/).
- Google et Android : [Data safety](https://support.google.com/googleplay/android-developer/answer/10787469) ; [Suppression de compte](https://support.google.com/googleplay/android-developer/answer/13327111) ; [Deceptive Behavior](https://support.google.com/googleplay/android-developer/answer/9888077) ; [Stalkerware](https://support.google.com/googleplay/android-developer/answer/9888380) ; [Health Content and Services](https://support.google.com/googleplay/android-developer/answer/16679511) ; [Export compliance](https://support.google.com/googleplay/android-developer/answer/113770) ; [Block Store](https://developer.android.com/identity/block-store) ; [Create passkeys](https://developer.android.com/identity/passkeys/create-passkeys) ; [Play Age Signals](https://developer.android.com/google/play/age-signals/overview) ; [FLAG_SECURE](https://developer.android.com/security/fraud-prevention/activities).
- Supabase : [Tarifs](https://supabase.com/pricing) ; [Rate limits](https://supabase.com/docs/guides/auth/rate-limits) ; [Auth audit logs](https://supabase.com/docs/guides/auth/audit-logs) ; [Logs](https://supabase.com/docs/guides/platform/logs) ; [Backups](https://supabase.com/docs/guides/platform/backups) ; [Data residency and transfers FAQ](https://supabase.com/legal/privacy-resources/data-residency-and-transfers-faq).
- Courriel : [Resend, Regions](https://resend.com/docs/dashboard/domains/regions) ; [Scaleway Transactional Email](https://www.scaleway.com/fr/transactional-email-tem/) (page non lue depuis cet environnement : à vérifier).
- Droit : [RGPD](https://eur-lex.europa.eu/eli/reg/2016/679/oj) ; [CEPD, lignes directrices 05/2020 sur le consentement](https://www.edpb.europa.eu/system/files/documents/files/file1/edpb_guidelines_202005_consent_en.pdf) ; [CEPD, recommandations 01/2020](https://www.edpb.europa.eu/system/files/2021-06/edpb_recommendations_202001vo.2.0_supplementarymeasurestransferstools_en.pdf) ; [CEPD, lignes directrices 01/2025 sur la pseudonymisation](https://www.edpb.europa.eu/system/files/2025-01/edpb_guidelines_202501_pseudonymisation_en.pdf) ; [WP250](https://ec.europa.eu/newsroom/article29/items/612052) ; [CJUE C-184/20](https://curia.europa.eu/jcms/upload/docs/application/pdf/2022-08/cp220133fr.pdf) ; [CJUE C-252/21](https://curia.europa.eu/jcms/upload/docs/application/pdf/2023-07/cp230113fr.pdf) ; [IAPP, Data Privacy Framework](https://iapp.org/news/a/european-general-court-dismisses-latombe-challenge-upholds-eu-us-data-privacy-framework) ; [CNIL, AIPD](https://www.cnil.fr/fr/ce-quil-faut-savoir-sur-lanalyse-dimpact-relative-la-protection-des-donnees-aipd) ; [CNIL, recommandation 7](https://www.cnil.fr/fr/recommandation-7-verifier-lage-de-lenfant-et-laccord-des-parents-dans-le-respect-de-sa-vie-privee) ; [ANS, champ de l'HDS](https://esante.gouv.fr/faq/quel-est-le-champ-dapplication-de-la-legislation-relative-lhebergement-de-donnees-de-sante-caractere-personnel) ; [ANS, FAQ HDS](https://esante.gouv.fr/faq/resultats?field_faq_cible=3121) ; [ANS, hébergeurs certifiés](https://esante.gouv.fr/offres-services/hds/liste-des-hebergeurs-certifies) ; [Déclaration d'un moyen de cryptologie](https://demarche.numerique.gouv.fr/commencer/declaration-relative-a-un-moyen-de-cryptologie) ; [Arcom, référentiel](https://www.arcom.fr/se-documenter/espace-juridique/textes-juridiques/referentiel-technique-sur-la-verification-de-lage-pour-la-protection-des-mineurs-contre-la-pornographie-en-ligne) ; [PEGI](https://pegi.info/what-do-the-labels-mean).
- Exemples : [Yubico, PRF](https://developers.yubico.com/WebAuthn/Concepts/PRF_Extension/Developers_Guide_to_PRF.html) ; [1Password, Secret Key](https://support.1password.com/secret-key-security/) ; [Signal, Secure Backups](https://signal.org/blog/introducing-secure-backups/).
- Nom : [Lingoland, « grands »](https://lingolandedu.com/en/english-english-dictionary/grands).
- Dépôt : [decisions.md](../decisions.md), [AGENTS.md](../AGENTS.md), [cahier-des-charges.md](../cahier-des-charges.md), [architecture.md](../architecture.md), [lancement.md](../lancement.md), [risques.md](../risques.md), [recherche/forfaits-parents-enfants-all.md](forfaits-parents-enfants-all.md), `design/source/`, `design/video/` ; canevas Deen4kids partagé par le porteur le 14 décembre 2026 (lu, non modifié).
