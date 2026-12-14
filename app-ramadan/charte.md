# Charte

Étape 3 du framework. Ce fichier suffit à un agent codeur pour reproduire les planches de `design/`. Les valeurs sont celles des planches ; si une planche et ce fichier divergent, c'est ce fichier qui est corrigé, après accord du décideur.

- **Nom** : Deen4parents, l'app des parents et des adultes, en complément de Deen4kids (D-4, tranchée le 14 décembre 2026). Le même nom en français et en anglais. Aucun nom arabe affiché tant qu'il n'est pas validé.
- **Signature** : « Cinq départs par jour » ; en anglais « Five fresh starts a day ». Gardée le 14 décembre 2026 (D-4) ; le référent relit le lien avec les cinq prières, car ce n'est pas un compteur de prières.
- **Planche de référence** : `design/00-charte.png`.

## 1. L'idée visuelle

**Le carreau de faïence.** Un jour est un carreau ; les cinq parts du carreau sont les cinq fenêtres entre deux prières. Les coins suivent la course du soleil, et la nuit occupe le cœur. Les carreaux d'un mois hégirien, 29 ou 30, posés côte à côte, forment le mois, et le dessin des carreaux apparaît à mesure que les fenêtres sont tenues. Le Ramadan est l'un de ces mois. Le soir où commence le mois suivant, les carreaux s'emboîtent : le mois clos forme un seul dessin (section 2.2).

C'est le seul élément fort de l'interface. Le reste est calme : fonds de chaux, encre profonde, aucune décoration qui ne porte une information.

## 2. Le carreau

| Part | Fenêtre | Couleur | Hex |
|---|---|---|---|
| coin haut gauche | Fajr à Dhuhr | turquoise | `#2FA7A0` |
| coin haut droit | Dhuhr à Asr | miel | `#E3A72F` |
| coin bas droit | Asr à Maghrib | émeraude | `#1F7A5A` |
| coin bas gauche | Maghrib à Isha | aubergine | `#6B2D5C` |
| part centrale | Isha à Fajr | cobalt | `#2743B8` |

**Géométrie.**
- La forme des parts vient de `design/motifs.json`, motif Grenade (section 2.1). Le centre est une étoile régulière à huit pointes, faite de deux carrés de côté 0,6 (en fraction du côté du carreau), l'un droit, l'autre tourné de 45° ; ses pointes d'axe s'arrêtent à 0,076 du bord. Chaque coin est une équerre dont les bras, larges de 0,2, longent les bords jusqu'au milieu du côté et finissent par un bout franc. Aires : 14,5 % par coin, 42,2 % pour le centre.
- Les parts sont séparées par un joint de 3,5 % du côté, au moins 1,2 point, multiplié par le facteur de joint du motif. Chaque part est décalée vers l'intérieur de la moitié du joint.
- Un léger émail s'ajoute aux parts tenues dès 24 points de côté : un dégradé blanc, d'opacité 0,30 au coin haut-gauche de la part, qui s'éteint avant son milieu. Il ne redessine jamais la forme de la part à l'intérieur d'elle-même.
- **Gouttière.** Pendant le mois, dans une vue du mois dont les carreaux font 30 points ou plus, les carreaux sont séparés d'un point de plus que le joint, pour que chaque jour se lise seul. Aucune gouttière sur un mois clos, sur la carte de l'Aïd ni sur un fond décoratif : le motif y forme un pavage continu (section 2.2).

**Les six états**, qui se distinguent aussi sans la couleur (EX-ACC-02) :

| État | Rendu | Sens |
|---|---|---|
| Tenue | pleine, à sa couleur, émaillée | la fenêtre s'est terminée sans écart |
| En terre | terre cuite `#C8A98C`, semis de points `#8F6F52` (opacité 0,8 sous 60 points de côté, 0,55 au-delà) | un écart a été déclaré ; jamais de rouge |
| Reprise | terre cuite avec un filet d'or `#D9A93A`, doublé à l'intérieur d'un trait d'or sombre `#7A5A16` (`#A07A1E` sur fond de nuit) | la fenêtre suivante a été tenue |
| En cours | couleur de la fenêtre à 30 % d'opacité, contour de la couleur pleine | la fenêtre ouverte maintenant |
| À venir | contour seul `#808B88` | pas encore commencée |
| Dispense | presque blanc `#FBFCFC`, hachures fines | journée en Pause, aucune raison demandée |

**Sur les images partagées**, seules deux apparences existent : tenue ou non tenue (EX-PAR-01).

### 2.1 Le motif Grenade

Le carreau a un seul dessin, le motif Grenade : une étoile à huit pointes, d'après les mosaïques de céramique nasrides de l'Alhambra, au XIVe siècle. Le décideur l'a choisi le 4 décembre 2026, sans choix laissé à l'utilisateur (D-16 ; cahier, section 4.10).

- **Pourquoi Grenade** (avis du jury des motifs) : l'étoile à huit pointes est un signe de l'art islamique que le public reconnaît comme le sien, quelle que soit son origine ; ses parts sont équilibrées, donc les fenêtres du jour se voient autant que la nuit ; elle reste nette à 24 points.
- **Partout le même dessin** : carreau du jour, carreaux du mois, mois clos, widget, bouclier, carte de l'Aïd, icône et logo (section 7). L'icône neutre et le bouton Stop restent un octogone.
- **Quand les carreaux se touchent sans gouttière** (mois clos, carte de l'Aïd), les équerres des coins voisins forment un réseau continu de cadres : chaque jour se lit comme une étoile dans son cadre.
- **En réserve**, hors de l'app, dans `design/source/motifs/reserve/` : Fès, Séville et Bursa, retenus par le jury mais écartés par le choix d'un seul motif ; Kairouan, Tolède et Cordoue, écartés par le jury. Un motif ne revient qu'après le contrôle de sa géométrie (`node motif-sheet.js --check`), sa feuille d'essai et l'accord du décideur.

### 2.2 Le mois et le mois clos

Le mois de l'app est le mois hégirien en cours, pas seulement le Ramadan (D-19, tranchée le 14 décembre 2026 ; cahier, section 4.11). Le Ramadan est l'un de ces mois ; il garde sa carte de l'Aïd.

- **La grille.** Un carreau par jour, du premier au dernier jour du mois : 29 ou 30 carreaux. Cinq colonnes sur six rangées, soit trente cases. Un jour va de Maghrib à Maghrib (`architecture.md`, section 9.1).
- **Pendant le mois**, la gouttière sépare les jours (section 2) : chaque jour se lit seul.
- **L'emboîtement.** Au Maghrib qui ouvre le mois suivant, toutes les gouttières de l'écran « Ton mois » se ferment ensemble, en une seule animation courte (section 6). Les carreaux du mois s'emboîtent : les équerres des coins voisins forment le réseau continu de cadres (section 2.1). Avec « Réduire les animations », le mois apparaît directement fermé.
- **Le mois clos** se dessine sans gouttière, en pavage continu. Il est rangé dans « Mes mois », sur l'appareil, et « Ton mois » repart sur une grille vide. Depuis D-20 (14 décembre 2026, tranchée), une copie part aussi sur le serveur avec le compte ; elle est chiffrée sur le téléphone avant de partir, et l'éditeur ne peut pas la lire (coffre proposé, `architecture.md`, section 15.4). Rien ne change à l'écran. En V1, seule la carte de l'Aïd se partage : aucun autre mois n'a de carte.
- **Mois de 29 jours.** La trentième case reçoit un carreau en contour seul, du trait de l'état « À venir » (`#808B88`), sans couleur et sans date. Le mois clos reste un rectangle, et le réseau de cadres continue jusqu'au bord. Aucun texte ne parle d'un manque : ce carreau n'a pas d'étiquette pour VoiceOver ni TalkBack.

## 3. Couleurs

| Nom | Hex | Usage |
|---|---|---|
| Chaux | `#F1F3F2` | fond clair |
| Chaux profonde | `#E3E8E6` | séparateurs, boutons discrets, fond de segment |
| Blanc | `#FFFFFF` | cartes |
| Encre | `#13203A` | texte, fonds sombres, bouton Stop |
| Encre douce | `#4D586B` | texte secondaire |
| Trait | `#CBD3D0` | contours, interrupteur éteint |
| Nuit | `#101C3D` | fond des écrans de nuit, bouclier, Stop |
| Texte de nuit | `#D7DCE8` | texte sur Nuit |
| Texte de nuit doux | `#9AA6BF` | texte secondaire sur Nuit |
| Turquoise, miel, émeraude, aubergine, cobalt | voir section 2 | fenêtres |
| Turquoise texte | `#1B6E7A` | texte de la couleur de Fajr sur fond clair |
| Miel texte | `#8A5A00` | texte de la couleur de Dhuhr sur fond clair |
| Terre | `#C8A98C` | fenêtre en terre ; ne porte jamais de texte |
| Or | `#D9A93A` | filet de reprise |

**Contrastes mesurés** (rapport WCAG) :

| Texte sur fond | Rapport | Usage permis |
|---|---|---|
| Encre sur Chaux | 14,55 | tout texte |
| Encre douce sur Chaux | 6,44 | tout texte |
| Blanc sur Encre | 16,21 | tout texte |
| Blanc sur Émeraude | 5,26 | tout texte |
| Blanc sur Cobalt | 8,14 | tout texte |
| Blanc sur Aubergine | 9,74 | tout texte |
| Encre sur Turquoise | 5,52 | tout texte |
| Encre sur Miel | 7,59 | tout texte |
| Texte de nuit doux sur Nuit | 6,83 | tout texte |
| Émeraude sur Chaux | 4,72 | tout texte |
| Turquoise texte sur Chaux | 5,30 | tout texte |
| Miel texte sur Chaux | 5,32 | tout texte |
| **Blanc sur Turquoise** | **2,93** | **interdit** |
| **Terre sur Chaux** | **1,98** | **interdit pour du texte** ; la fenêtre en terre se lit par sa forme et sa texture |

**Règles.**
- Aucun rouge dans l'app : une fenêtre manquée n'est pas une alerte.
- Les couleurs des fenêtres servent aux fenêtres, pas à la décoration.
- Le mode sombre reprend Nuit et ses textes.

## 4. Typographie

| Police | Rôle | Graisses | Licence |
|---|---|---|---|
| **Reem Kufi** | titres, chiffres mis en avant, bouton Stop, mots arabes en titre | 600, 700 | SIL Open Font License (Google Fonts) |
| **Readex Pro** | interface et lecture, en français comme en arabe | 400, 500, 600 | SIL Open Font License (Google Fonts) |

Une seule famille de lecture pour les deux écritures ; ses chiffres réguliers conviennent aux horaires (« 18 h 17 »).

**Échelle, en points** :

| Rôle | Taille | Interligne | Graisse |
|---|---|---|---|
| Titre d'écran | 30 | 1,15 | Reem Kufi 600 |
| Grand chiffre (compteur) | 26 à 48 | 1 | Reem Kufi 700 |
| Titre de section | 20 | 1,25 | Readex Pro 600 |
| Texte | 16 | 1,5 | Readex Pro 400 |
| Texte secondaire | 14 | 1,4 | Readex Pro 400, Encre douce |
| Légende, onglets | 12 | 1,3 | Readex Pro 400, 600 pour l'onglet actif |

- Toutes les tailles suivent le texte dynamique du système, jusqu'à AX3 (EX-ACC-04).
- L'arabe est toujours balisé `lang="ar"` et `dir="rtl"`, isolé du français, et affiché avec une police qui le prend en charge (EX-LNG-02).

## 5. Mise en page et composants

**Écran.** 390 × 844 points. Marges latérales de 24 points. Haut de contenu à 60 points.

| Composant | Mesures |
|---|---|
| Bouton principal | hauteur 52, rayon 14, Encre sur fond clair (Blanc sur Nuit), texte 16 en 600 |
| Bouton secondaire | même gabarit, fond transparent, bordure de 1,5 point |
| Bouton discret | même gabarit, fond Chaux profonde |
| Bouton texte | hauteur 44, souligné, décalage de 3 points |
| Carte | fond Blanc, rayon 24 pour les cartes principales (Stop de l'accueil), 18 à 20 pour les autres, ombre limitée à un filet de 1 point en Chaux profonde |
| Segment (niveaux du verrou) | hauteur 44, rayon 11, segment actif Blanc avec une ombre légère |
| Interrupteur | 50 × 30, rayon 15, Émeraude allumé, Trait éteint |
| Barre d'onglets | hauteur 84, quatre onglets : Aujourd'hui, Mon mois, Cordée, Moi ; icônes de 24 points |
| Bouton Stop | octogone Encre (104 points sur l'accueil) ; sur la Nuit, octogone blanc dans un cercle translucide de 54 points |
| Zone tactile | 44 × 44 points au minimum (EX-ACC-06) |

**Le bouton Stop** est le seul élément qui a toujours la même forme, l'octogone, partout où il apparaît. Le mot arabe « قف » (arrête-toi) peut y figurer en Reem Kufi 700.

**Le bouclier** (iOS) n'accepte que des champs fixes : icône, titre, sous-titre, deux boutons et un sous-menu. Fond Nuit, titre blanc, icône du carreau de la fenêtre.

## 6. Mouvement

- Un seul mouvement continu : la respiration du Stop, lente (une inspiration de 4 secondes, une expiration de 6).
- Le changement d'état d'une fenêtre s'anime une fois, en 300 millisecondes : la fenêtre se remplit, ou reçoit son filet d'or.
- L'emboîtement de fin de mois est une seule animation courte : au Maghrib qui ouvre le mois suivant, toutes les gouttières de « Ton mois » se ferment ensemble (section 2.2). Sa durée se fixe avec la planche du mois clos, à valider par le décideur.
- Aucune animation de rupture, de chute ou de secousse.
- Avec « Réduire les animations », la respiration devient un décompte en texte (EX-ACC-05), et le mois apparaît directement fermé, sans emboîtement animé.

## 7. Icône de l'app

- Le carreau entier, motif Grenade, les cinq fenêtres tenues, sur fond Chaux.
- **Icône neutre de remplacement** (option « Verrou de l'app ») : un simple octogone Encre, sans texte, pour qui ne veut pas qu'on devine l'usage de l'app.
- **Icônes des modules de l'espace discret** (D-20, proposé, à dessiner puis à valider) : formes géométriques simples, sans verre, sans bouteille, sans œil, sans silhouette. Elles ne disent pas l'habitude à qui regarde l'écran par-dessus l'épaule.
- **Hors de l'app, même discrétion** (D-20, règle du porteur du 14 décembre 2026 : « On n'est pas obligé de parler de porno ou d'alcool ») : aucune image des fiches, du site ou des courriels ne montre l'espace discret ouvert ni l'écran 16 ; les courriels n'ont ni logo chargé à distance ni image de suivi (cahier, EX-DIS-03).

## 8. Langage

| On dit | On évite |
|---|---|
| un écart | une rechute |
| tenir une fenêtre | être clean |
| une reprise | un reset, recommencer à zéro |
| une envie, une habitude | accro, addict (pour parler de la personne) |
| pause discrète | règles, maladie (à l'écran) |
| garder son regard (depuis D-20, proposé : dans l'espace discret seulement) | porno, NoFap, reboot |
| ta prière reste entre toi et Allah | prouve que tu as prié |
| reprendre la main sur une habitude | traiter, soigner, guérir |
| traverser une envie | sevrage, symptômes de manque |
| fondé sur des études publiées | cliniquement prouvé |
| un effort | un jihad |
| la sortie de secours | l'échec, l'abandon |
| une habitude discrète (hors de l'espace discret ; D-20, proposé) | le nom d'une habitude de l'espace discret, hors de cet espace et de l'écran 16 |
| « Mon cap », « Mon choix » : noms par défaut des modules de l'espace discret, que l'on peut changer (D-20, proposé) | un nom qui dit l'habitude dans une notification, un widget, un courriel ou un achat |
| Mon compte, Recevoir un code, Supprimer mon compte, Effacer ce téléphone, Ta clé de secours (D-20, proposé) | authentification, identifiants, login, token, OTP, magic link |
| chiffré sur ton téléphone ; nous ne pouvons pas le lire (D-20, proposé, vrai seulement si le coffre est construit comme prévu) | crypté ; 100 % sécurisé ; impossible à pirater ; rien ne quitte ton téléphone (faux depuis le 14 décembre 2026) |
| le décompte (Stop, téléphone posé) ; le compteur (un module) (D-20, question 26, proposé) | « le compte » dans ce sens : depuis D-20, le mot désigne le compte de la personne |

- Tutoiement neutre, sans genre ; pas de « frère ».
- Phrases courtes, verbes simples, à la voix active.
- Pas de point d'exclamation de victoire.
- Un bouton dit ce qu'il fait : « J'ai prié », « Rouvrir mes apps », « Préparer la fenêtre de Maghrib ».
- Jamais de honte, jamais de défi chiffré sur l'alcool, aucune citation religieuse hors du corpus relu.
- **Les mois** : « Ton mois », « Mes mois » (en anglais « My months »), « ton mois est complet », « le mois clos ». Aucun texte ne parle d'un manque, même pour un mois de 29 jours.
- **Le cadre de l'Aïd** (D-21, proposé) : « le cadre de l'Aïd » (en anglais « Eid frame ») désigne la page à imprimer (section 9.1). Le « réseau continu de cadres » du motif (section 2.1) est un mot de la charte, jamais un texte d'interface.
- **Rien de visible ne parle de porno ni d'alcool** (règle du porteur, 14 décembre 2026 ; cahier, section 7.9). Hors de l'espace discret et de l'écran 16, l'interface ne nomme pas ces habitudes. Dans l'espace discret, chaque module est décrit en clair : la personne doit savoir ce qu'elle choisit. Les textes publics suivent la même règle.
- **Courriels du compte** (D-20, proposé) : forme impersonnelle, sans « tu » ni « vous », car ils peuvent s'afficher dans une boîte partagée ou sur un écran verrouillé. C'est la seule exception au tutoiement. Expéditeur « Deen4parents », objet « Code de connexion ». Exemple : « Code de connexion : 482 913. Valable une fois, pendant 15 minutes. Demande inattendue ? Ce message peut être ignoré. » Aucune habitude, aucun module, aucune prière nommés (cahier, EX-DIS-03).

La grille complète des termes interdits, contrôlée en CI, est dans le cahier des charges, sections 15 et 20.

**Mots de Deen4kids, jamais dans Deen4parents.**

| On dit | On évite |
|---|---|
| la cordée | le cercle |
| mon mois, les trente carreaux | la mosaïque |
| Mes mois, le mois clos | le panneau |
| la fenêtre | la pièce (d'un carreau) |
| le carreau | le zellige |
| le proche de confiance | le gardien, le témoin |
| l'espace discret | l'espace parent |

Depuis D-20 (14 décembre 2026), le compte et le Pass commun prévu avec Deen4kids pourraient faire entrer d'autres mots de Deen4kids, comme « foyer » ou « Famille+ ». Proposé : aucun n'entre dans Deen4parents en V1. Le nom affiché du Pass commun de la 2.0 de Deen4kids est à trancher (`recherche/forfaits-parents-enfants-all.md`).

## 9. Les planches

| Fichier | Écran |
|---|---|
| `00-charte.png` | charte en une page |
| `01-accueil.png` | accueil, fenêtre en cours |
| `02-stop-respirer.png` | Stop, étape 1 |
| `03-stop-tracer.png` | Stop, étape 3 |
| `04-apres-ecart.png` | après un écart |
| `05-bouclier-priere.png` | bouclier de prière |
| `06-pose.png` | téléphone posé |
| `07-intention.png` | intention à l'ouverture |
| `08-ecran-verrouille.png` | écran verrouillé, widget et notification |
| `09-mosaique.png` | Ton mois |
| `10-carte-aid.png` | carte de l'Aïd, 9:16 |
| `11-cercle.png` | Cordée |
| `12-lecon.png` | leçon du jour |
| `13-accueil-fenetres.png` | accueil 1 sur 6 |
| `14-choix-habitudes.png` | accueil 3 sur 6, habitudes |
| `15-reglages-verrou.png` | réglages du verrou |
| `16-securite-alcool.png` | sécurité alcool |

Captures au double de la résolution : 780 × 1688 pixels pour les écrans, 780 × 1386 pour la carte de l'Aïd, 2560 × 2784 pour la charte. Toutes les planches sont dessinées dans le motif Grenade. Le dossier ne contient que des planches validées par le décideur ; une planche refusée en sort (les planches 17 et 18 du choix du motif en sont sorties le 4 décembre). Une seule exception, le temps de la validation : `19-cadre-aid.png`, proposée par D-21 (plus bas). Elle ne fait pas foi tant qu'elle n'est pas dans le tableau ci-dessus.

La planche 09 montre le Ramadan ; « Ton mois » garde cette mise en page pour chaque mois. Aucune planche ne montre encore l'emboîtement, un mois clos, la trentième case d'un mois de 29 jours, « Mes mois » ni le lien qui y mène (D-19) : elles sont à dessiner, puis à valider par le décideur.

Le jour va de Maghrib à Maghrib (D-19 ; cahier, sections 4.1 et 4.11) : la soirée ouvre le carreau du jour suivant. Les planches 01, 04 et 09 ont été corrigées le 14 décembre en ce sens, en français et en anglais. À Asr, le carreau de l'accueil porte déjà la soirée de la veille ; après un écart à Asr, l'écran 04 montre deux carreaux, celui qui se ferme et celui que le Maghrib ouvre.

**Planches touchées par D-20** (14 décembre 2026 ; proposé, à dessiner puis à valider par le décideur ; liste complète dans `recherche/comptes-deen4parents.md`, section « Écrans à créer ou à changer »). Le tableau ci-dessus garde l'état validé ; rien n'est redessiné tant que le décideur n'a pas tranché.

- **À changer.** Planche 13 : accueil 1 sur 7, car une étape de compte s'ajoute. Planche 14 : accueil 4 sur 7, une seule ligne « Une habitude discrète » à la place des deux habitudes nommées, et la phrase « Tes choix restent sur ton téléphone » devient fausse : proposé, « Tes choix sont chiffrés avant de quitter ton téléphone. Personne d'autre ne peut les lire, pas même nous. » Planche 06 : « Le compte avance… » devient « Le décompte avance… » (question 26).
- **À créer.** Ton compte, Code reçu, Ce que ton compte garde, Ta clé de secours, Retrouver tes données, Ajouter ce téléphone, Moi, Mon compte, Mes données, Supprimer mon compte, et le parcours d'arrivée d'une invitation de cordée, qui gagne l'âge et le compte. Mêmes règles que les autres planches : motif Grenade, tutoiement, aucun mot de la colonne « On évite ».
- **Captures des fiches** : planches 01, 02, 05, 09, 10 et 11. Jamais la 14 dans sa forme actuelle, jamais la 16, jamais l'espace discret ouvert.
- Après chaque planche validée : reconstruire en français et en anglais, puis copier les PNG dans `design/`.

**Planche proposée par D-21** (14 décembre 2026 ; à valider par le décideur avant le 1er février, P7). Le tableau ci-dessus garde l'état validé jusqu'à l'accord du décideur.

| Fichier | Écran |
|---|---|
| `19-cadre-aid.png` | carte de l'Aïd avec le bouton du cadre, et la page 1 du cadre à imprimer |

- **Numéro.** 17 et 18 ont déjà servi : planches du choix du motif, sorties de `design/` le 4 décembre. Les écrans de D-20 n'ont pas encore de numéro.
- **Taille.** 1600 × 940, au lieu de 390 × 844 ; capture au double, 3200 × 1880 (`node shots.js 2`). Source : un nouveau module `design/source/screens5.js`, ajouté au script `build` de `package.json`, avec une enveloppe propre, comme `00-charte`, qui commence par `<div style="width:1600px;height:940px">` (lu par `shots.js`).
- **Fond** : Chaux profonde.
- **À gauche (x 48, y 48)** : l'écran 10 entier, 390 × 844, fond Chaux, dans le motif Grenade.
  - y 60 : retour.
  - y 100 : titre « Carte de l'Aïd » (EN « Eid card »), Reem Kufi 600, 30.
  - y 148 : la carte de la planche 10 (`carteAid()`), réduite à 252 × 448, centrée, rayon 20.
  - y 620 : bouton principal « Partager ma carte » (EN « Share my card »), 342 × 52.
  - y 684 : bouton texte « Cadre de l'Aïd à imprimer » (EN « Printable Eid frame »), hauteur 44, souligné, centré.
  - y 730 : texte secondaire, centré, sur deux lignes (cahier, section 11.1).
  - y 773 : texte secondaire « deen4parents.app/cadre » (EN « deen4parents.app/frame »), centré.
- **À droite (x 502)** :
  - y 56 : légende, Readex Pro 500, 16, Encre douce : « Page 1 sur 3 · A4 paysage, 297 × 210 mm » (EN « Page 1 of 3 · US Letter landscape, 11 × 8.5 in »).
  - y 102 : la page 1 du cadre, à 3,5 pixels par mm : A4 en français (1040 × 735), Lettre US en anglais (978 × 756). Fond Blanc, ombre d'un filet de 1 point en Chaux profonde.
  - Dans la place A : un tirage 10 × 15 cm (EN 4 × 6 in) de la carte de la planche 10, image entière, avec ses bandes blanches et un filet Trait autour du tirage.
  - La place B reste vide. Les lignes restent sans prénom.
- **Interdit sur la planche** : aucune fausse carte de Deen4kids, aucun prénom, aucun nom de famille.
- **État au 14 décembre** : construite en français et en anglais ; le PNG français est déjà copié dans `design/`, hors du tableau ci-dessus.
- **Après validation** : l'ajouter au tableau ci-dessus et au canevas, en français et en anglais. Si le décideur la change : reconstruire en français et en anglais, puis recopier `19-cadre-aid.png` dans `design/`. Si elle est refusée, le PNG sort de `design/`.

### 9.1 Le cadre imprimé

D-21, tranchée le 14 décembre 2026 : un cadre à imprimer, sans version intégrée (cahier, section 11.1). Les mesures et le dessin ci-dessous sont proposés, à figer le 15 janvier. Le PDF n'est pas une planche : un script de `design/source/` le fabrique, et le site le sert. Les textes sont dans le cahier, section 11.1.

**Les trois pages**, en paysage. La zone utile est centrée sur la feuille. Le dessin est le même en A4 et en Lettre US : seules les marges changent.

| Page | Contenu | Zone utile (mm) | Usage |
|---|---|---|---|
| 1 | colonne du titre, places A et B | 264 × 190 | toujours imprimée, une fois |
| 2 | places C et D, sans texte | 232 × 190 | imprimée une fois par paire de cartes en plus |
| 3 | « Comment faire » | 264 × 190 | à lire, pas à afficher |

| Papier, paysage | Feuille (mm) | Pages 1 et 3 : marges gauche et droite / haut et bas | Page 2 : marges gauche et droite / haut et bas |
|---|---|---|---|
| A4 ([ISO 216](https://en.wikipedia.org/wiki/ISO_216)) | 297 × 210 | 16,5 / 10 | 32,5 / 10 |
| Lettre US ([Letter](https://en.wikipedia.org/wiki/Letter_(paper_size))) | 279,4 × 215,9 | 7,7 / 12,95 | 23,7 / 12,95 |

En points PDF : A4 841,89 × 595,28 ; Lettre US 792 × 612.

**Cotes**, en mm, depuis le coin haut gauche ; « zone » = coordonnées dans la zone utile.

Page 1 :

| Élément | Zone | A4 | Lettre US |
|---|---|---|---|
| Zone utile | 0 ; 0 ; 264 × 190 | x 16,5 ; y 10 | x 7,7 ; y 12,95 |
| Colonne du titre | x 0 à 30 ; textes centrés sur x 15 | x 16,5 à 46,5 | x 7,7 à 37,7 |
| Place A | x 35 à 145 ; y 6 à 166 | x 51,5 à 161,5 ; y 16 à 176 | x 42,7 à 152,7 ; y 18,95 à 178,95 |
| Place B | x 151 à 261 ; y 6 à 166 | x 167,5 à 277,5 ; y 16 à 176 | x 158,7 à 268,7 ; y 18,95 à 178,95 |
| Écart entre deux places | 6 | 6 | 6 |
| Ligne sous A | x 47 à 133 ; y 178 | x 63,5 à 149,5 ; y 188 | x 54,7 à 140,7 ; y 190,95 |
| Ligne sous B | x 163 à 249 ; y 178 | x 179,5 à 265,5 ; y 188 | x 170,7 à 256,7 ; y 190,95 |
| Repère de coupe | x 264 ; y 0 à 4 et 186 à 190 | x 280,5 | x 271,7 |

Page 2 :

| Élément | Zone | A4 | Lettre US |
|---|---|---|---|
| Zone utile | 0 ; 0 ; 232 × 190 | x 32,5 ; y 10 | x 23,7 ; y 12,95 |
| Place C | x 3 à 113 ; y 6 à 166 | x 35,5 à 145,5 ; y 16 à 176 | x 26,7 à 136,7 ; y 18,95 à 178,95 |
| Place D | x 119 à 229 ; y 6 à 166 | x 151,5 à 261,5 ; y 16 à 176 | x 142,7 à 252,7 ; y 18,95 à 178,95 |
| Ligne sous C | x 15 à 101 ; y 178 | x 47,5 à 133,5 ; y 188 | x 38,7 à 124,7 ; y 190,95 |
| Ligne sous D | x 131 à 217 ; y 178 | x 163,5 à 249,5 ; y 188 | x 154,7 à 240,7 ; y 190,95 |
| Repères de coupe | x 0 et x 232 ; y 0 à 4 et 186 à 190 | x 32,5 et 264,5 | x 23,7 et 255,7 |

Colonne du titre (page 1, dans la zone, centrée sur x 15) :

| Élément | Position | Dessin |
|---|---|---|
| Étoile à huit pointes du motif Grenade | y 60 à 74, inscrite dans 14 mm | Encre `#13203A`, pleine ; forme de l'étoile centrale de `design/motifs.json` (deux carrés, l'un tourné de 45° ; section 2) |
| « Notre » / « Ramadan » | lignes de base y 85 et 91,5 | Reem Kufi 600, 16 pt, Encre, interligne 1,15 |
| « 1448 » | ligne de base y 103 | Reem Kufi 700, 22 pt, Encre |
| « Aïd al-Fitr » | ligne de base y 111 | Readex Pro 400, 11 pt, Encre douce `#4D586B` |

Si un mot dépasse 28 mm de large, tout le bloc passe à 14 pt (et « 1448 » à 20 pt). Le bloc est centré en hauteur sur le milieu des places (y 86).

**La frise.** Une fois coupés aux repères, les bords blancs laissent 3 mm de chaque côté. Deux pages bord à bord donnent donc 3 + 3 = 6 mm entre deux places, comme dans une même page. On les assemble avec du ruban adhésif au dos. La page 1 n'a pas de repère à gauche : c'est le début de la frise. Une page 1 fait 26,4 cm, chaque page 2 en ajoute 23,2 : 72,8 cm pour six places.

**Le dessin.**
- **Fond** : le papier blanc, sans aplat. Le cadre use peu d'encre.
- **Places** : un filet Trait `#CBD3D0` de 0,3 mm sur le bord. Dans chaque coin, une équerre Encre douce `#4D586B`, à l'intérieur de la place, son bord extérieur sur le coin : bras de 10 mm, épaisseur 0,8 mm, bouts francs. Elle reprend la forme des équerres du motif Grenade, sans couleur de fenêtre.
- **Lignes pour écrire** : Encre douce, 0,3 mm, 86 mm de long, 12 mm sous la place.
- **Repères de coupe** : Encre douce, 0,3 mm, 4 mm de long.
- **Couleurs permises** : Blanc (le papier), Encre, Encre douce, Trait. Aucun rouge. Aucune couleur de fenêtre (section 3, règles). Pas d'Or : il est réservé au filet de reprise.
- **Ni carreau, ni compteur, ni case à cocher, ni classement.** La seule date est l'année hégirienne 1448.
- **Polices** : Reem Kufi et Readex Pro, incorporées au PDF. Leur licence OFL le permet ([FAQ OFL, 1.12](https://openfontlicense.org/ofl-faq/)).
- **Marque** : aucun nom ni logo sur les pages 1 et 2 (proposé). La page 3 porte « Deen4parents · deen4parents.app/cadre ».

**La page 3, « Comment faire ».**
- Même zone que la page 1 : 264 × 190 mm.
- Titre « Comment faire » : Reem Kufi 600, 20 pt, Encre, en haut à gauche.
- Deux colonnes de 124 mm, 16 mm d'écart.
  - Colonne de gauche : les étapes 1 à 6, Readex Pro 400, 11 pt, interligne 1,4, Encre ; numéros en Readex Pro 600.
  - Colonne de droite : « Bon à savoir » (Readex Pro 600, 11 pt), puis les cinq mentions, Readex Pro 400, 10 pt, Encre douce.
- Pied, en bas à gauche, ligne de base y 186 : Readex Pro 400, 9 pt, Encre douce.
- Aucun texte du PDF sous 9 pt.

**Fabrication** (proposé). Un script `design/source/cadre.js` écrit les trois pages en HTML, en mm (`@page { size: 297mm 210mm; margin: 0 }`, ou 279,4 × 215,9 mm). Il les exporte en PDF avec Playwright (`page.pdf({ preferCSSPageSize: true, printBackground: true, tagged: true })` ; option `tagged` à vérifier sur la version installée), puis réécrit les métadonnées (cahier, section 11.1). Sortie dans `out/cadre/` et `out-en/cadre/`, copiée dans `site/cadre/` et `site/frame/` après validation. `shots.js` ne fait que des PNG.
