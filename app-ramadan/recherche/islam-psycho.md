# Ancrage islamique authentique, psychologie islamique et sensibilités du public

Rapport de recherche pour le cahier des charges. Rédigé le 4 décembre 2026.

**Conventions de ce rapport**
- **[lu]** : vérifié pendant cette recherche, dans une page web consultée ou dans un résumé de recherche qui cite la source.
- **[mémoire]** : je le sais de mémoire mais ne l'ai pas revérifié ici. Ces éléments portent la mention **NON VÉRIFIÉ** quand une erreur aurait des conséquences (numéro de hadith, degré d'authenticité, date).
- Numérotation des hadiths : celle de sunnah.com (édition Darussalam pour Bukhari ; numérotation « Abd al-Baqi » pour Muslim). Les numéros varient selon les éditions. Il faut toujours afficher le recueil, le numéro et l'édition.
- Le site sunnah.com a refusé l'accès direct (HTTP 403). Les textes de hadith ont donc été vérifiés par recherches croisées : sunnah.com via les moteurs de recherche, hadeethenc.com, islamqa, tohed.com, abuaminaelias.com.
- Je ne suis ni mufti ni savant. Ce rapport recense des sources et des positions. Il ne rend aucun avis juridique (fatwa). Tout contenu religieux de l'application devra être relu par des référents qualifiés.

---

## Résumé exécutif

1. Le concept « 5 nouveaux départs par jour » repose sur des hadiths authentiques et explicites : Muslim 233, qui fait des cinq prières une expiation de ce qui les sépare, et Bukhari 528, l'image du fleuve où l'on se lave cinq fois par jour. C'est l'ancrage le plus solide du projet. Mais l'expiation y est conditionnée à l'évitement des grands péchés : l'application ne doit pas promettre que « la prière efface tout ».
2. Les « trois degrés du jeûne » d'al-Ghazali (jeûne du ventre, jeûne des sens, jeûne du cœur) donnent une justification classique au « jeûne du regard et du téléphone ». En revanche, l'Ihya' contient des hadiths faibles : on cite Ghazali pour ses idées, pas pour les hadiths qu'il rapporte.
3. Plusieurs hadiths très populaires sont faibles ou contestés : la colère éteinte par les ablutions, les « trois décades » du Ramadan, l'invocation de Rajab, le « grand jihad », « l'intelligent est celui qui se juge », « le début du temps est l'agrément d'Allah », « jeûnez, vous serez en bonne santé ». Il faut les bannir ou les signaler, sinon l'application s'expose à la critique.
4. Le fiqh ne rend pas la prière due à la minute de l'adhan : elle est valide tant que sa fenêtre n'est pas close. Un verrouillage rigide n'a donc aucune justification religieuse. Les règles acceptables : délai de grâce paramétrable, report borné à la fin de la fenêtre, choix entre 'Asr majoritaire et 'Asr hanafite, mode voyage avec regroupement, option ja'fari (chiite).
5. En France, le choix de l'angle de calcul (12°, 15° ou 18°) décale l'heure du Fajr, et donc de l'imsak, d'environ 35 à 40 minutes. En 2026, la Grande Mosquée de Paris et le CFCM ont annoncé des débuts du Ramadan différents (18 et 19 février). L'application doit laisser l'utilisateur choisir sa référence et l'afficher à côté des horaires.
6. Dates 1448 attendues, sous réserve d'observation : 1er Rajab le 10 décembre 2026 (Umm al-Qura ; 11 ou 12 décembre en observation locale) ; 1er Sha'ban le 9 janvier 2027 ; 1er Ramadan le **lundi 8 février 2027** (peut-être le 9) ; 27e nuit le soir du vendredi 5 mars ; Aïd al-Fitr le **mardi 9 ou le mercredi 10 mars 2027**.
7. Risques religieux propres à l'application : l'ostentation (riya'), les classements d'actes d'adoration, les badges de prière, le déverrouillage conditionné à la lecture du Coran, et la divulgation des péchés, que le hadith de Bukhari 6069 condamne. On peut « gamifier » la lutte contre l'habitude, qui relève des affaires du monde. On ne doit pas gamifier le culte.
8. La psychologie : la religiosité protège en moyenne, mais l'incongruence morale (Grubbs et al., 2019 : r = 0,65 et 0,67) fait que des croyants se perçoivent comme « accros à la pornographie ». La honte, à distinguer de la culpabilité, prédit la rechute (Randles et Tracy, 2013). La tawba doit être présentée comme un retour, pas comme une humiliation.
9. Ce public garde le souvenir de deux affaires : Muslim Pro et X-Mode (2020), puis Salaat First et Predicio (2021). L'application traiterait trois catégories de données sensibles au sens de l'article 9 du RGPD (religion, vie sexuelle, santé). La confidentialité est à la fois une valeur religieuse (sitr) et un argument de différenciation.
10. Licences : le texte coranique de Tanzil est réutilisable sans modification et avec mention de la source. La traduction de Hamidullah (mort en 2002) n'est pas dans le domaine public. QuranEnc et la Quran Foundation imposent des conditions, et l'API de Mawaqit est privée.

---

## Constats détaillés

### A. Textes fondateurs authentiques utilisables

#### C1. « Le jeûne est un bouclier (junna) », avec la formule « Je jeûne » à répéter deux fois
- **Énoncé** : selon le hadith, le jeûne est un bouclier (junna). Le jeûneur doit éviter les propos obscènes et l'emportement. Si quelqu'un l'insulte ou le provoque, il dit deux fois « Je jeûne » (inni sa'im).
- **Preuve** : Sahih al-Bukhari 1894 (Abu Hurayra, livre du jeûne) ; Sahih Muslim 1151, avec l'arabe « الصِّيَامُ جُنَّةٌ » [lu]. Le hadith est sahih, rapporté par Bukhari et Muslim (muttafaq 'alayh).
- **Source** : https://sunnah.com/bukhari:1894 ; https://sunnah.com/muslim:1151c ; https://islamqa.info/en/articles/40
- **Confiance** : élevée.
- **Implication** : c'est l'ancrage prophétique du bouton STOP. La formule toute faite « Je jeûne » fonctionne comme une réponse préparée à l'avance face à une tentation ou une provocation, un peu comme une intention d'implémentation. On peut proposer à l'utilisateur de dire ou de taper « Inni sa'im » quand il appuie sur STOP pendant le Ramadan. Hors Ramadan, il faut trouver une autre formule (voir C9), car « je jeûne » serait faux.

#### C2. Les cinq prières expient ce qui les sépare : le fondement du concept « fenêtre entre deux prières »
- **Énoncé** : les cinq prières, d'un vendredi au suivant et d'un Ramadan au suivant, expient les péchés commis entre elles, à condition d'éviter les grands péchés (kaba'ir). Le hadith du fleuve compare les cinq prières à un bain pris cinq fois par jour dans un fleuve qui coule devant la porte : il ne reste aucune saleté.
- **Preuve** : Sahih Muslim 233 (Abu Hurayra), variantes 233a, b et c. La version 233c contient la triade complète et la condition « tant que les grands péchés sont évités » [lu]. Bukhari 528 et Muslim 667 pour le fleuve [lu]. Ces deux hadiths sont sahih.
- **Source** : https://sunnah.com/muslim:233c ; https://hadeethenc.com/en/browse/hadith/3591 ; https://sunnah.com/bukhari:528 ; https://hadeethenc.com/en/browse/hadith/4968
- **Confiance** : élevée pour les textes. Moyenne pour l'interprétation : selon la lecture classique résumée par HadeethEnc et IslamQA, ces textes concernent les petits péchés, et les grands péchés exigent la tawba.
- **Implication** :
  - L'unité de progrès « fenêtre entre deux prières » n'est pas une invention marketing. Elle reprend une image prophétique (« 5 bains par jour »). On peut parler des « 5 rivières » et citer le hadith.
  - L'application ne doit pas affirmer « ta prière a effacé ta rechute ». Le statut d'un acte (petit ou grand péché) relève des savants. Selon plusieurs avis, la pornographie et l'alcool touchent à des interdits majeurs (avis à faire confirmer par les référents). La bonne formulation est motivationnelle : « chaque prière est un nouveau départ ». Elle ne doit pas être juridique.
  - Les fenêtres ne sont pas égales. Celle qui va de 'Isha à Fajr, la nuit, est de loin la plus longue, et c'est souvent la plus à risque pour le défilement compulsif et la pornographie (point à recouper avec le rapport consacré à la pornographie). Pendant le Ramadan, la nuit compte des repères supplémentaires (tarawih, suhur) qui peuvent servir de sous-fenêtres.
  - Pour les utilisateurs qui ne prient pas, ou pas encore les cinq prières, le « nouveau départ » peut être l'heure de l'appel elle-même, présentée comme une invitation. Il ne faut jamais l'associer à une expiation qui n'aurait pas eu lieu.

#### C3. Les trois degrés du jeûne selon al-Ghazali
- **Énoncé** : dans l'Ihya' 'ulum al-din (livre des secrets du jeûne, Asrar al-sawm), Ghazali distingue trois degrés :
  1. le jeûne du commun : s'abstenir de nourriture, de boisson et de relations sexuelles ;
  2. le jeûne de l'élite : préserver les yeux, la langue, les oreilles, les mains, les pieds et les autres membres du péché ;
  3. le jeûne de l'élite de l'élite : le cœur qui jeûne de toute préoccupation autre qu'Allah.

  Le deuxième degré repose sur six conditions. Les cinq premières sont confirmées : ne pas regarder ce qui déplaît à Allah, ne pas le dire, ne pas l'écouter, préserver les autres membres, ne pas se gaver à l'iftar. La sixième, « le cœur suspendu entre crainte et espoir après l'iftar », est [mémoire] et NON VÉRIFIÉE.
- **Preuve** : Islamweb cite l'Ihya' (« ordinary, extraordinary, perfect ») ; SeekersGuidance donne une traduction de Faraz Rabbani [lu]. Les étiquettes varient selon les traducteurs, mais la structure en trois niveaux est constante.
- **Source** : https://www.islamweb.net/en/print.php?id=238213 ; https://seekersguidance.org/articles/ramadan/three-degrees-fasting-imam-al-ghazali/ ; https://islamqa.info/en/answers/311409
- **Confiance** : élevée pour la structure ; moyenne pour le détail des six conditions.
- **Implication** :
  - C'est une justification classique, et respectée dans la plupart des courants, du « jeûne des yeux et du téléphone ». Le programme de 30 jours peut suivre ces trois degrés : 1) le ventre, 2) les sens et l'écran, 3) le cœur. C'est un excellent fil narratif, et il ne vient pas de l'application.
  - Garde-fou : l'Ihya' contient des hadiths faibles, voire forgés. Al-'Iraqi les a recensés dans *al-Mughni 'an haml al-asfar* (voir C17). On cite donc Ghazali pour ses idées, en le nommant (« selon l'imam al-Ghazali »), et on ne reprend jamais un hadith tiré de l'Ihya' sans en vérifier le degré.
  - Certains publics salafis se méfient de Ghazali, auteur soufi. Le risque reste modéré si l'on s'en tient à ce passage, largement cité.

#### C4. Abandonner le faux et le mal en jeûnant
- **Énoncé** : celui qui n'abandonne pas la parole mensongère et le fait d'agir selon elle, Allah n'a que faire de son abandon de la nourriture et de la boisson.
- **Preuve** : Bukhari 1903, avec le même texte arabe sous le numéro 6057 [lu].
- **Source** : https://www.sunnah.com/bukhari:1903 ; https://sunnah.com/bukhari:6057
- **Confiance** : élevée.
- **Implication** : c'est le pendant prophétique du deuxième degré de Ghazali. Il permet de dire : « le Ramadan n'est pas qu'un jeûne du ventre ». Il faut l'employer sans culpabiliser : il exhorte, il ne disqualifie pas le jeûne de l'utilisateur qui rechute.

#### C5. Baisser le regard (ghadd al-basar), Coran 24:30-31, et le verset qui se termine par un appel collectif au repentir
- **Énoncé** : le verset 24:30 ordonne aux croyants de baisser leurs regards et de garder leur chasteté, « c'est plus pur pour eux ». Le verset 24:31 adresse le même ordre aux croyantes. Il **se termine** par : « Et repentez-vous tous devant Allah, ô croyants, afin que vous récoltiez le succès » (traduction Hamidullah).
- **Preuve** : Quran.com (traduction française de Hamidullah) et Quranpedia [lu].
- **Source** : https://quran.com/fr/24/30 ; https://quranpedia.net/ayahs/24/31/14?language=3 ; https://old.quranenc.com/en/browse/french_hameedullah/24/31
- **Confiance** : élevée.
- **Implication** :
  - Le verset même qui ordonne de baisser le regard s'achève sur un appel au repentir adressé à **tous** les croyants. Le message implicite est que tout le monde glisse et que tout le monde revient. C'est un ancrage idéal contre la honte (voir C26) : la rechute est normalisée, sans être banalisée.
  - Psychologiquement, baisser le regard correspond au contrôle du stimulus et au déplacement de l'attention (choix et modification de la situation). L'analogie est solide (voir la table L).

#### C6. Le « premier regard » : hadith utile, mais au degré contesté
- **Énoncé** : « Ne fais pas suivre un regard d'un autre regard : le premier est pour toi, le second ne l'est pas. »
- **Preuve** : Abu Dawud 2149, jugé hasan par al-Albani et da'if par Zubair Ali Za'i ; Tirmidhi 2777, que Tirmidhi qualifie de hasan gharib, jugé da'if par Darussalam et hasan par al-Albani selon d'autres sources [lu].
- **Source** : https://en.tohed.com/hadith/abu-dawud/2149 ; https://beta.sunnah.com/tirmidhi:2777 ; https://www.abuaminaelias.com/dailyhadithonline/2022/11/30/second-stares-sinful/
- **Confiance** : moyenne, faute d'accord sur le degré.
- **Implication** : l'idée est très utile pour un bouton STOP. Le premier stimulus (une image qui surgit, une notification) n'est pas une faute. Le moment du choix est le second regard. Si on l'utilise, il faut citer le hadith en indiquant le désaccord (« jugé hasan par al-Albani »). Une autre solution est de n'exprimer l'idée qu'à travers le verset 24:30, dont l'authenticité ne se discute pas.

#### C7. Le jeûne comme frein au désir (wija')
- **Énoncé** : « Ô jeunes gens ! Que celui d'entre vous qui en a les moyens se marie, car cela aide davantage à baisser le regard et à préserver la chasteté. Celui qui ne le peut pas, qu'il jeûne, car ce sera pour lui un frein (wija'). »
- **Preuve** : Bukhari 5066 et Muslim 1400 (Ibn Mas'ud) [lu].
- **Source** : https://sunnah.com/bukhari:5066 ; https://sunnah.com/muslim:1400
- **Confiance** : élevée.
- **Implication** : c'est le seul texte prophétique authentique qui lie directement le jeûne à la gestion du désir sexuel. Il est pertinent pour le module pornographie. Hors Ramadan, il peut justifier de proposer des jeûnes surérogatoires, comme les lundis et jeudis ou les six jours de Shawwal (voir C13), en tant qu'outil volontaire. Le ton doit rester sobre, car le public est en partie mineur (voir C15).

#### C8. Le repentir (tawba) : espoir, joie divine, nouveau départ
- **Énoncé et preuves** :
  - Coran 39:53, « Ne désespérez pas de la miséricorde d'Allah » [mémoire, texte bien connu].
  - Coran 24:31, fin du verset (voir C5) [lu].
  - Bukhari 6309 (Anas) : Allah se réjouit davantage du repentir de Son serviteur que celui qui retrouve sa chamelle perdue dans le désert. Sahih [lu].
  - Tirmidhi 2499, « Tout fils d'Adam pèche, et les meilleurs des pécheurs sont ceux qui se repentent » : **degré contesté**. Da'if selon Darussalam ; Tirmidhi le dit gharib ; hasan selon al-Albani d'après tohed.com [lu].
  - Tirmidhi 1987, « Fais suivre la mauvaise action d'une bonne, elle l'effacera » : hasan [mémoire, NON VÉRIFIÉ].
- **Source** : https://www.sunnah.com/bukhari:6309 ; https://sunnah.com/tirmidhi:2499 ; https://en.tohed.com/hadith/tirmidhi/2499
- **Confiance** : élevée pour le principe et pour Bukhari 6309 ; moyenne pour Tirmidhi 2499.
- **Implication** :
  - L'écran qui suit une rechute doit s'appuyer sur la tawba (regret, arrêt, résolution) et sur l'image de la joie divine. Il ne doit jamais s'appuyer sur la menace.
  - « Fais suivre la mauvaise action d'une bonne » peut fonder un geste réparateur immédiat après une chute : deux unités de prière, une aumône, une invocation. Cela correspond à ce que la psychologie appelle la gestion de l'écart, ou réduction de l'« effet de violation de l'abstinence » (voir C26). À citer seulement après vérification du degré.

#### C9. Mujahadat an-nafs : le hadith authentique et la formule faible
- **Énoncé** : « Le combattant (mujahid) est celui qui lutte contre son âme (nafs) » est authentique. « Nous sommes revenus du petit jihad au grand jihad » est faible.
- **Preuve** : Tirmidhi 1621 (Fadala ibn 'Ubayd). Tirmidhi le juge hasan sahih ; Darussalam et Ahmad Shakir, sahih ; il existe une version longue chez Ahmad 23958 [lu]. Pour le « grand jihad », al-Bayhaqi signale une faiblesse ; al-'Iraqi et Ibn Rajab jugent la chaîne faible ; Ibn Taymiyya dit qu'il n'a pas d'origine ; Ibn Hajar l'attribue à Ibrahim ibn Abi 'Abla, un successeur des Compagnons, et non au Prophète [lu].
- **Source** : https://islamqa.info/en/answers/202449 ; https://abuaminaelias.com/dailyhadithonline/2012/10/13/mujahid-jihad-against-his-soul/ ; https://muftiwp.gov.my/en/artikel/irsyad-al-hadith/1505-irsyad-al-hadith-series-20-the-hadith-on-jihad-against-our-nafs-desire ; https://fiqh.islamonline.net/en/hadith-of-returning-from-the-minor-to-the-major-jihad/
- **Confiance** : élevée.
- **Implication** :
  - Il faut utiliser Tirmidhi 1621 et jamais la formule du « grand jihad ».
  - Dans un contexte français, le mot « jihad » dans une interface ou une publicité risque d'être sorti de son contexte. On préférera « effort » ou « lutte contre soi » (mujahada).
  - Il faut aussi éviter de présenter la mujahada comme un « muscle de la volonté » qui s'épuise : le modèle de l'épuisement de l'ego ne s'est pas répliqué (voir la partie Pièges).

#### C10. Muhasaba (s'examiner), muraqaba (se savoir vu) et niyya (l'intention)
- **Muhasaba** : la parole « Faites vos comptes avant qu'on vous les demande » est rapportée de 'Umar. Tirmidhi la mentionne avec la formule « ويروى عن عمر » (« il est rapporté de 'Umar »). C'est une parole de Compagnon (athar), **pas un hadith prophétique**, et sa chaîne n'a pas été vérifiée ici [lu]. Le hadith prophétique « L'intelligent est celui qui se juge lui-même (man dana nafsahu)… » (Tirmidhi 2459) est **faible** : da'if selon al-Albani et Darussalam, à cause d'Abu Bakr ibn Abi Maryam [lu]. Source : https://sunnah.com/tirmidhi:2459 ; https://hadithanswers.com/the-intelligent-one-is-he-who-subjugates-his-nafs-and-carries-out-deeds-which-will-benefit-him-after-death/
- **Muraqaba / ihsan** : le hadith de Jibril dit : « l'ihsan, c'est adorer Allah comme si tu Le voyais ; si tu ne Le vois pas, Lui te voit » (Muslim 8 ; Bukhari 50) [mémoire, NON VÉRIFIÉ pour les numéros ; le texte est très connu].
- **Niyya** : « Les actes ne valent que par les intentions » (Bukhari 1 ; Muslim 1907) [mémoire, NON VÉRIFIÉ pour les numéros].
- **Confiance** : élevée pour les concepts ; moyenne pour les références de mémoire.
- **Implication** :
  - Le bilan du soir (muhasaba) peut s'appuyer sur la parole de 'Umar, en indiquant qu'il s'agit de 'Umar. Il ne faut pas citer Tirmidhi 2459 comme un hadith authentique.
  - La niyya justifie une « intention du matin » renouvelée à chaque fenêtre de prière.
  - Pour la muraqaba, la prudence s'impose (voir la table L). « Allah te voit » peut nourrir la honte et l'anxiété scrupuleuse si on l'utilise comme une surveillance menaçante. Il faut le présenter du côté de la présence et de la miséricorde (ihsan), pas de la caméra.

#### C11. Colère et urgence : les gestes prophétiques authentiques qui remplacent le hadith faible des ablutions
- **Énoncé** :
  - Le hadith « la colère vient de Satan, Satan est créé du feu, le feu s'éteint avec l'eau, donc faites vos ablutions » (Abu Dawud 4784) est **da'if** selon al-Albani, car le rapporteur 'Urwa ibn Muhammad est faible. Ibn Hajar l'aurait jugé hasan, et Zubair Ali Za'i dit que sa chaîne est bonne. Il est donc **contesté**, avec une majorité d'avis contemporains pour la faiblesse [lu].
  - Le hadith authentique sur la colère dit : « Si l'un de vous se met en colère debout, qu'il s'assoie ; si la colère ne le quitte pas, qu'il s'allonge. » Abu Dawud 4782, sahih selon al-Albani et Zubair Ali Za'i [lu].
  - Dire « je cherche refuge auprès d'Allah contre Satan le lapidé » (Bukhari 3282 et 6115 ; Muslim 2610) est authentique [mémoire, NON VÉRIFIÉ pour les numéros].
- **Source** : https://sunnah.com/abudawud:4784 ; https://www.abuaminaelias.com/dailyhadithonline/2012/04/03/anger-satan-wudu/ ; https://sunnah.com/abudawud:4782 ; https://en.tohed.com/hadith/abu-dawud/4782/
- **Confiance** : élevée.
- **Implication** :
  - Le protocole STOP peut inclure : 1) l'isti'adha (formule de refuge) ; 2) **un changement de posture**, ancré dans Abu Dawud 4782 ; 3) éventuellement les ablutions, présentées comme une préparation à la prière ou un geste de pureté, **pas** comme une prescription prophétique contre la colère ou le désir.
  - Attention : Abu Dawud 4782 parle de la colère. L'appliquer aux envies compulsives est une **analogie** qu'il faut présenter comme telle (« inspiré de… »).
  - Coran 7:201 [mémoire] : « Ceux qui craignent Allah, quand une suggestion de Satan les touche, se rappellent, et les voilà clairvoyants. » Ce verset décrit presque littéralement un mécanisme de prise de conscience (rappel, puis clairvoyance). C'est un bon ancrage pour l'écran STOP.

#### C12. Constance plutôt qu'intensité, et refus de l'excès
- **Énoncé** : « L'acte le plus aimé d'Allah est le plus régulier, même s'il est petit. »
- **Preuve** : Bukhari 6464 (rapporté par 'Aïcha), au chapitre « Le juste milieu et la régularité des actes » [lu]. « Cette religion est facile… suivez le juste milieu » (Bukhari 39) [mémoire, NON VÉRIFIÉ pour le numéro].
- **Source** : https://sunnah.com/bukhari:6464
- **Confiance** : élevée.
- **Implication** : c'est une justification religieuse d'objectifs petits et réguliers, des micro-habitudes, plutôt que de défis héroïques. C'est aussi un argument contre les verrouillages punitifs et les programmes trop ambitieux, qui mènent à l'abandon.

### B. Structure du Ramadan et calendrier 1448

#### C13. Les éléments du Ramadan à intégrer, avec leurs références
| Élément | Référence | Statut |
|---|---|---|
| Obligation du jeûne, « afin d'atteindre la piété (taqwa) » | Coran 2:183-185 | [mémoire], texte coranique |
| Jeûner avec foi et espérance de la récompense : péchés passés pardonnés | Bukhari 38 ; Muslim 760 | [mémoire] NON VÉRIFIÉ pour les numéros |
| Portes du Paradis ouvertes, démons enchaînés | Bukhari 1899 ; Muslim 1079 | [mémoire] NON VÉRIFIÉ pour les numéros |
| Suhur : « il y a de la bénédiction dans le suhur » | Bukhari 1923 | [mémoire] NON VÉRIFIÉ |
| Hâter l'iftar | Bukhari 1957 | [mémoire] NON VÉRIFIÉ |
| Prière de nuit du Ramadan (tarawih / qiyam) | Bukhari 2009 | [mémoire] NON VÉRIFIÉ |
| Laylat al-Qadr, « meilleure que mille mois » | Coran 97 | [mémoire], texte coranique |
| La chercher dans les nuits impaires des dix dernières | Bukhari 2017 ('Aïcha) | [lu] https://sunnah.com/bukhari:2017 |
| Ubayy ibn Ka'b jure que c'est la 27e nuit | Muslim 762 | [lu] https://sunnah.com/muslim:762d (avis d'un Compagnon : la nuit n'est pas fixée avec certitude) |
| I'tikaf (retraite) pendant les dix derniers jours | Bukhari 2026 | [mémoire] NON VÉRIFIÉ |
| Zakat al-fitr, avant la prière de l'Aïd | Bukhari 1503 ; « purification du jeûneur de ses propos futiles et obscènes » : Abu Dawud 1609 (hasan selon al-Albani) | [mémoire] NON VÉRIFIÉ |
| Six jours de Shawwal : « comme le jeûne de toute l'année » | Muslim 1164 (Abu Ayyub) | [lu] https://sunnah.com/muslim:1164a. Des savants (rapporté de Malik et d'Abu Hanifa) jugent ce jeûne déconseillé (makruh) : une divergence existe |

- **Confiance** : élevée pour la structure ; les numéros de mémoire sont à vérifier.
- **Implication** :
  - Le programme de 30 jours colle naturellement à la structure du mois : phase 1, entrée et sevrage ; phase 2, consolidation ; phase 3, les dix dernières nuits, avec un **i'tikaf numérique** facultatif (une retraite loin des écrans pendant les nuits impaires). Il ne faut **pas** reprendre le découpage « miséricorde, pardon, libération » (voir C17).
  - Pour la 27e nuit, il faut dire « chercher Laylat al-Qadr dans les nuits impaires ; la 27e est souvent privilégiée », et non « Laylat al-Qadr est le 5 mars ».
  - La zakat al-fitr est une obligation financière dont le montant est fixé chaque année par les instances (Grande Mosquée de Paris, CFCM…). L'application peut **rappeler** l'échéance. Elle ne doit pas fixer de montant sans source.
  - Après l'Aïd, les six jours de Shawwal offrent un relais naturel pour la rétention après le Ramadan, à condition de signaler la divergence et de proposer, sans imposer.

#### C14. Calendrier hégirien 1448 : dates attendues et incertitudes
Sources : calendrier Umm al-Qura via Aladhan [lu] ; prévisions du Conseil théologique musulman de France (CTMF), communiqué du 10 novembre 2026 [lu] ; Emirates Astronomical Society [lu] ; Moonsighting Committee (Royaume-Uni) [lu] ; dates de conjonction d'après van Gent (Utrecht) [lu].

| Événement | Date attendue | Incertitude et commentaire |
|---|---|---|
| Conjonction (Rajab) | 9 déc. 2026, 00:52 TU | [lu] moonsighting.org.uk |
| **1er Rajab 1448** | **jeudi 10 déc. 2026** (Umm al-Qura) | Observation locale : 11 déc. au Maroc, 12 déc. au Royaume-Uni (prévision) [lu]. Dans 6 jours à la date de ce rapport |
| Conjonction (Sha'ban) | 7 janv. 2027 | [lu] van Gent |
| **1er Sha'ban 1448** | **samedi 9 janv. 2027** (Umm al-Qura) | ±1 jour selon l'observation locale (déduction personnelle) |
| 15 Sha'ban (« nuit du milieu de Sha'ban ») | nuit du vendredi 22 au samedi 23 janv. 2027 (Umm al-Qura) | Pratiques **controversées** (voir C18). Déduit du calendrier, NON VÉRIFIÉ par une annonce |
| Conjonction (Ramadan) | samedi 6 févr. 2027, 16:56 heure de Paris (15:56 TU) | [lu] CTMF, Wego |
| Nuit du doute (Grande Mosquée de Paris) | soir du dimanche 7 févr. 2027 | Selon Wego, le croissant ne sera visible nulle part le 6, peut-être visible d'Afrique du Nord et d'Europe le 7, facilement partout le 8 [lu] |
| Première prière de tarawih | soir du dimanche 7 févr. 2027 | si le 1er Ramadan tombe le 8 |
| **1er Ramadan 1448** | **lundi 8 févr. 2027** | CTMF, Umm al-Qura et astronomes émiratis concordent. Le mardi 9 est possible (Pakistan, Inde, Bangladesh selon Wego ; observation locale) [lu] |
| Début des dix dernières nuits (nuit du 21) | soir du samedi 27 févr. 2027 | calcul personnel à partir du 8 févr. |
| Nuits impaires | soirs des 27 févr., 1er, 3, 5 et 7 mars 2027 | décalage de +1 jour si le Ramadan commence le 9 |
| **27e nuit** | **soir du vendredi 5 mars 2027** (27 Ramadan = samedi 6 mars) | Aladhan marque le 6 mars comme « Lailat-ul-Qadr ». En usage, la nuit **précède** le jour : il faut afficher « nuit du 5 au 6 mars » |
| Conjonction (Shawwal) | lundi 8 mars 2027, 10:30 heure de Paris | [lu] CTMF |
| **Aïd al-Fitr 1448** | **mardi 9 mars 2027** (CTMF, Umm al-Qura) **ou mercredi 10 mars** | Le CTMF retient le 9 parce que les conditions de visibilité sont réunies quelque part dans le monde le 9 mars dès 01:49, heure de Paris [lu]. Une observation locale en Europe le soir du 8 est improbable (déduction personnelle), d'où la possibilité du 10 |
| Six jours de Shawwal | à partir du 10 ou 11 mars 2027 | |
| Passage à l'heure d'été (France) | dimanche 28 mars 2027 | **après** l'Aïd : aucun changement d'heure pendant le Ramadan 2027 (calcul personnel : dernier dimanche de mars) |

- **Précédent qui doit inquiéter** : en 2026, la Grande Mosquée de Paris a annoncé un début du Ramadan le mercredi 18 février, et le CFCM le jeudi 19 février. Le CFCM avait d'abord annoncé le 18 en novembre 2025, avant de changer d'avis le 2 février 2026 [lu]. Source : https://www.tunisienumerique.com/france-ramadan-la-mosquee-de-paris-et-le-cfcm-sentredechirent-autour-du-1er-jour-leffet-est-desastreux/
- **Incohérence à noter** : Wego présente le 7 février 2027 comme le 29 Sha'ban, alors qu'avec un 1er Sha'ban au 9 janvier (Aladhan, Umm al-Qura) le 7 février serait le 30. La différence vient des conventions locales. Elle ne change rien au 8 février, qui reste la date la plus probable.
- **Sources** : https://aladhan.com/gregorian-hijri-calendar/12/2026 ; https://aladhan.com/gregorian-hijri-calendar/1/2027 ; https://aladhan.com/gregorian-hijri-calendar/3/2027 ; https://moonsighting.org.uk/moon/sighting-reports/report-1448-07.html ; https://webspace.science.uu.nl/~gent0113/islam/islam_lunvis_next_year.htm ; https://observalgerie.com/2026/11/11/societe/ramadan-et-aid-el-fitr-2027-en-france-les-dates-deja-connues ; https://www.algerie360.com/ramadan-2027-france-date-debut-jeune/ ; https://gulfnews.com/uae/when-will-ramadan-2027-begin-uae-astronomers-share-latest-moon-sighting-forecasts-1.500705567 ; https://blog.wego.com/ramadan-2027/
- **Confiance** : élevée pour le 8 février (à ±1 jour) ; moyenne pour l'Aïd (9 ou 10 mars) ; élevée pour les dates Umm al-Qura de Rajab et Sha'ban, qui sont des calculs et non des annonces.
- **Implication** :
  - **Le moteur de calendrier doit pouvoir décaler les dates d'un jour** jusqu'à la nuit du doute. Le contenu des jours 1 à 30 doit être indexé sur le « jour de Ramadan n » et non sur des dates grégoriennes fixes.
  - Il faut un réglage « Mon autorité de référence » : Grande Mosquée de Paris, CFCM/CTMF, ma mosquée, Umm al-Qura, ou manuel.
  - Les notifications des dix dernières nuits doivent se recaler automatiquement.
  - Pour la campagne de lancement : Rajab commence le 10 décembre 2026 et Sha'ban le 9 janvier 2027. Ce sont des périodes traditionnelles de préparation au Ramadan (voir C18 pour les précautions sur Rajab et le milieu de Sha'ban).

### C. Horaires de prière et fiqh du verrouillage

#### C15. La prière est due pendant une fenêtre, pas à la minute de l'adhan
- **Énoncé** : chaque prière a un début et une fin. Il est méritoire de prier au début, mais retarder la prière **à l'intérieur de sa fenêtre** est permis. La retarder au-delà sans excuse est une faute. Le hadith de 'Abdallah ibn 'Amr donne les bornes : Zuhr commence au déclin du soleil, et 'Isha court jusqu'au milieu de la nuit (nisf al-layl). L'heure de 'Asr devient « détestable » (makruh) quand le soleil jaunit [mémoire, NON VÉRIFIÉ pour ce détail].
- **Preuves** :
  - Muslim 612 [lu] : https://sunnah.com/muslim:612e
  - Retarder Zuhr par forte chaleur (ibrad), « priez Zuhr quand il fait plus frais » : Bukhari 533-536 [lu] : https://sunnah.com/bukhari:533
  - Le hadith « le début du temps est l'agrément d'Allah, la fin est Son pardon » (Tirmidhi 172) est **faible** (Darussalam), voire **forgé** selon al-Albani : la chaîne comprend Ya'qub ibn al-Walid, qualifié de menteur [lu] : https://sunnah.com/tirmidhi:172
  - « La prière à son heure » est l'acte le plus aimé d'Allah (Bukhari 527) [mémoire, NON VÉRIFIÉ pour le numéro].
  - L'école hanafite recommande de retarder le Fajr jusqu'à la clarté (isfar) [mémoire, NON VÉRIFIÉ].
- **Confiance** : élevée.
- **Implication** : le verrouillage à la minute de l'adhan est un **choix de discipline personnelle**, pas une exigence religieuse. Règles recommandées :
  1. **Début paramétrable** : heure de l'adhan, adhan plus un délai de grâce (par exemple 5, 10, 15 ou 30 minutes), ou heure de l'iqama de sa mosquée.
  2. **Report possible** (« je prierai plus tard dans la fenêtre »), borné par la fin de la fenêtre. Pour 'Asr, il faut un rappel avant le jaunissement ; pour 'Isha, avant le milieu de la nuit.
  3. **Pas de verrouillage au-delà de la fin de la fenêtre** : la prière devient alors un rattrapage (qada'). On peut proposer un rappel bienveillant de rattrapage, sans punition.
  4. **Déverrouillage déclaratif** (« J'ai prié »), sans vérification par caméra, micro ou capteurs. Ce choix protège la vie privée, évite d'inciter à l'ostentation et repose sur la confiance (voir C20).
  5. **Ne jamais citer Tirmidhi 172** pour justifier le verrouillage immédiat.
  6. Prévoir des **exceptions** sans justification : conduite, travail, examen, urgence médicale. Rien ne doit gêner les appels d'urgence. Le système ne permet probablement pas de les bloquer de toute façon (à vérifier dans le rapport technique).

#### C16. 'Asr hanafite ou majoritaire, regroupement des prières, pratique chiite
- **'Asr** : selon les écoles malikite, chaféite et hanbalite, ainsi que les deux disciples d'Abu Hanifa, 'Asr commence quand l'ombre d'un objet égale sa longueur, plus l'ombre de midi. Pour l'avis principal de l'école hanafite, il faut que l'ombre atteigne deux fois la longueur de l'objet. À Paris, l'écart était d'**environ 33 minutes** le jour de la consultation [lu]. Sources : https://seekersguidance.org/answers/hanafi-fiqh/why-does-the-hanafi-school-differ-regarding-the-prayer-times/ ; https://calendriersolaire.com/pourquoi-les-horaires-de-priere-different
- **Regroupement (jam')** :
  - Les écoles non hanafites permettent de regrouper Zuhr avec 'Asr et Maghrib avec 'Isha, surtout en voyage, et sous conditions pour la pluie, la peur ou d'autres besoins.
  - L'école hanafite n'admet pas ce regroupement réel en dehors des cas particuliers du pèlerinage [mémoire]. Elle admet le regroupement « apparent » (jam' suri) : prier la première prière à la fin de son temps et la seconde au début du sien [lu].
  - Muslim 705 (Ibn 'Abbas) : le Prophète a regroupé les prières à Médine « sans peur ni voyage », « pour ne pas mettre sa communauté dans la gêne ». Certaines versions ajoutent « ni pluie » [lu]. Sources : https://seekersguidance.org/answers/hanafi-fiqh/combining-prayers-hanafi-school-possible/ ; https://sunnah.com/muslim:705d
- **Pratique chiite (ja'farite)** :
  - Le regroupement de Zuhr avec 'Asr et de Maghrib avec 'Isha est permis **en toutes circonstances** [lu] : https://al-islam.org/articles/laws-and-practices-why-do-shiah-combine-prayers ; https://en.wikishia.net/view/Combining_Prayers
  - Le Maghrib chiite est plus tardif. La méthode « Tehran » de la bibliothèque adhan-js fixe Maghrib à 4,5° sous l'horizon, Fajr à 17,7° et 'Isha à 14° [lu] : https://raw.githubusercontent.com/batoulapps/adhan-js/master/METHODS.md
  - Le début du Ramadan suit le marja' (autorité religieuse de référence) de chacun [mémoire].
- **Vendredi** : pour les hommes, la prière du vendredi (Jumu'a) remplace Zuhr [mémoire].
- **Confiance** : élevée.
- **Implication** : les réglages minimaux sont :
  - école pour 'Asr (majorité ou hanafite) ;
  - mode voyage (regroupement et raccourcissement, avec un choix « Je suis hanafite » qui désactive le regroupement réel) ;
  - option « Ja'fari » : trois moments de verrouillage par jour, Maghrib à 4,5° ;
  - créneau du vendredi.

  Par défaut en France, on peut retenir le 'Asr majoritaire, car l'école malikite domine chez les musulmans d'origine maghrébine [mémoire]. L'option hanafite doit être proposée dès l'accueil pour les publics turcs, d'Asie du Sud, des Balkans et d'Asie centrale [mémoire]. Les musulmans d'Afrique de l'Ouest sont surtout malikites [mémoire]. Il ne faut jamais présenter une école comme « la bonne ».

#### C17. Méthodes de calcul en France : 12°, 15° ou 18°, Mosquée de Paris, Musulmans de France, Mawaqit
- **Énoncé** :
  - L'UOIF, devenue Musulmans de France, utilise **12°** pour Fajr et 'Isha. La Ligue islamique mondiale utilise 18° et 17°, l'ISNA 15° [lu].
  - En France, un degré représente environ 5 à 7 minutes. Le jour de la consultation à Paris : Fajr à 06:32 avec 18°, contre 07:10 avec 12°, soit **38 minutes d'écart** [lu].
  - Le site Al-Kanz calcule avec 18° et 15° et refuse 12°, qu'il juge inadapté à la réalité du Fajr en France et problématique pour le jeûne du Ramadan [lu].
  - Un document de 2025 indique que la Mosquée de Paris utilisait l'angle de 18° « jusqu'il y a peu » : sa méthode actuelle est **NON VÉRIFIÉE** [lu, source indirecte].
  - Au-delà de 48° de latitude, autour du solstice d'été, Fajr et 'Isha se rejoignent. On applique alors une règle de correction, souvent celle du septième de la nuit. Cette règle **n'intervient pas en février et mars**, donc pas pendant le Ramadan 2027 [lu ; déduction pour les dates].
- **Mawaqit** :
  - C'est une structure à but non lucratif, qui se présente comme un waqf (fondation pieuse). Elle est financée par des dons, sans abonnement ni publicité.
  - Ses chiffres déclarés : plus de 38 000 installations dans des mosquées, plus de 5 millions de personnes qui suivent leur mosquée dans l'application, plus de 50 millions d'utilisateurs uniques par mois sur l'ensemble de ses services, plus de 160 pays [lu].
  - **Son API est privée** : « Our API is currently private and not publicly available ». Mawaqit propose à la place, sur demande au support, une URL directe vers les horaires d'une mosquée ou un widget intégrable (iframe) [lu].
  - Les horaires y sont fixés par les responsables de chaque mosquée.
- **Sources** : https://www.al-kanz.org/horaire-de-priere/we/08110/annuel ; https://calendriersolaire.com/pourquoi-les-horaires-de-priere-different ; https://www.bladi.net/horaires-priere/france/paris.html ; https://help.mawaqit.net/en/articles/11991838-can-i-use-your-api ; https://mawaqit.net/ ; https://praytimes.org/calculation
- **Confiance** : élevée pour les angles et pour Mawaqit ; faible pour la méthode actuelle de la Grande Mosquée de Paris.
- **Implication** :
  1. **Afficher la méthode à côté de chaque horaire** (par exemple « Fajr 06:32, 18° »), et proposer à l'accueil : « Quelle mosquée ou méthode suivez-vous ? »
  2. **L'imsak et le Fajr pendant le Ramadan sont un enjeu de validité du jeûne.** Si l'application affiche un Fajr calculé à 12° à un utilisateur qui suit 18°, il risque de manger après l'aube selon sa propre référence. Une erreur ici détruit la confiance.
  3. **Calcul local** avec une bibliothèque ouverte, adhan-js, sous licence MIT [lu], qui propose les méthodes MWL, ISNA, Égypte, Umm al-Qura, Tehran, Moonsighting Committee et « Other » avec angles personnalisés. Le préréglage UOIF à 12° **n'existe pas dans adhan-js** : il faut le configurer avec « Other ».
  4. Mawaqit sert de référence de fait pour les mosquées françaises. Les utilisateurs compareront avec. L'intégration suppose un **partenariat demandé par écrit**. En attendant, on peut proposer un lien d'ouverture vers Mawaqit, ou une saisie manuelle des décalages d'iqama.

### D. Dispenses et inclusion

#### C18. Menstrues, lochies, voyage, maladie, enfants : intégrer les dispenses sans stigmatiser
- **Énoncé** :
  - La femme en période de menstrues ne prie pas et ne jeûne pas. Elle **rattrape les jeûnes, pas les prières** (hadith de 'Aïcha, Muslim 335 ; Tirmidhi 787, qui dit ne connaître aucune divergence) [lu].
  - Les lochies (nifas) suivent le même régime [mémoire].
  - Le voyageur et le malade peuvent rompre le jeûne et le rattraper (Coran 2:184-185) [mémoire].
  - Les enfants ne sont pas tenus aux obligations avant la puberté. « Ordonnez à vos enfants la prière à sept ans… » : Abu Dawud 495, hasan sahih selon al-Albani [lu].
  - Côté vécu : des musulmanes rapportent une honte liée aux règles pendant le Ramadan et une pression pour manger en cachette [lu, presse]. Des applications de suivi du cycle « pour musulmanes » existent déjà, avec un mode Ramadan et le décompte des jeûnes à rattraper (flowdays, Malikaat, Afifa…) [lu, fiches App Store, non auditées].
- **Sources** : https://sunnah.com/muslim:335 ; https://sunnah.com/tirmidhi:787 ; https://sunnah.com/abudawud:495 ; https://www.refinery29.com/en-gb/2018/05/200467/muslim-women-periods-ramadan ; https://globalcitizen.org/en/content/period-shame-ramadan-twitter-menstruation ; https://apps.apple.com/it/app/flowdays/id6756862056
- **Confiance** : élevée pour le fiqh (consensus rapporté).
- **Implication** :
  1. Prévoir un **« Mode pause » neutre**, qui ne demande pas la raison et n'affiche rien à personne. Il suspend les verrouillages de prière et compte les jours de jeûne à rattraper si l'utilisatrice le souhaite.
  2. **Le programme contre les addictions continue pendant la pause** : c'est le point crucial. Une utilisatrice en période de règles perd son repère de prière alors que ses envies demeurent. Il faut garder les **cinq moments** comme repères horaires (invocations et rappel d'Allah restent permis) [mémoire : avis majoritaire, à confirmer avec les référents].
  3. La pause ne doit casser aucune série ni aucun compteur, et ne laisser aucune trace visible dans les statistiques partagées.
  4. Mêmes principes pour le voyage (mode regroupement), la maladie (« jours d'exemption ») et les mineurs : pour un public de moins de 18 ans, contenu sexuel sobre, et conformité aux règles des plateformes et du RGPD sur le consentement des mineurs, à traiter dans le rapport juridique.
  5. Ne pas genrer par défaut : l'option doit être proposée à tous, avec une formulation neutre.

### E. Hadiths faibles, pratiques controversées et risques religieux

#### C19. Liste des textes à ne pas citer comme authentiques
| Texte populaire | Référence | Degré | Source consultée [lu] |
|---|---|---|---|
| « La colère vient de Satan… éteignez-la par les ablutions » | Abu Dawud 4784 | da'if (al-Albani) ; hasan selon Ibn Hajar et Zubair Ali Za'i : **contesté** | https://sunnah.com/abudawud:4784 |
| Ramadan en trois décades : « début miséricorde, milieu pardon, fin libération du Feu » (Salman al-Farisi) | Ibn Khuzayma (numéro NON VÉRIFIÉ) | **faible** ; munkar selon Abu Hatim ; Ibn Khuzayma l'a introduit par « si le hadith est authentique » ; chaîne rompue ; 'Ali ibn Zayd ibn Jud'an est faible | https://islamqa.info/en/answers/21364 |
| « Les bonnes actions multipliées par 70 au Ramadan » (même hadith) | idem | faible, « mais pas sans fondement » selon SeekersGuidance | https://seekersguidance.org/answers/hadith/is-the-hadith-of-good-deeds-being-multiplied-70-times-in-ramadan-authentic/ |
| « Allahumma barik lana fi Rajab wa Sha'ban wa ballighna Ramadan » | Zawa'id al-Musnad 2346 | **faible** : Za'ida ibn Abi al-Ruqad et Ziyad al-Numayri ; jugé faible par al-Nawawi, Ibn Rajab, al-Dhahabi, Ibn Hajar et al-Albani | https://islamqa.info/en/answers/202017 ; https://islamweb.net/en/printfatwa.php?id=252046 |
| « Nous sommes revenus du petit jihad au grand jihad » | al-Bayhaqi, *al-Zuhd* | **faible**, sans origine pour Ibn Taymiyya | https://fiqh.islamonline.net/en/hadith-of-returning-from-the-minor-to-the-major-jihad/ |
| « L'intelligent est celui qui se juge lui-même (dana nafsahu)… » | Tirmidhi 2459 | **da'if** (al-Albani, Darussalam) | https://sunnah.com/tirmidhi:2459 |
| « Le début du temps de la prière est l'agrément d'Allah… » | Tirmidhi 172 | **da'if**, voire **mawdu'** (forgé) selon al-Albani | https://sunnah.com/tirmidhi:172 |
| « Jeûnez, vous serez en bonne santé » (sumu tasihhu) | al-Tabarani, *al-Mu'jam al-Awsat* 8312 | **très faible** ; classé parmi les forgés par al-Saghani et al-Shawkani ; al-Albani : attribution au Prophète incorrecte, sens acceptable | https://muftiwp.gov.my/en/artikel/irsyad-fatwa/irsyad-fatwa-khas-ramadhan-cat/2042-the-status-of-the-hadith-fast-surely-you-will-be-healthy ; https://thealbaani.site/2017/06/01/on-the-hadith-fast-and-you-will-be-healthy/ |
| « Les meilleurs des pécheurs sont ceux qui se repentent » | Tirmidhi 2499 | **contesté** (da'if pour Darussalam, hasan pour al-Albani) | https://sunnah.com/tirmidhi:2499 |
| « Le premier regard est pour toi… » | Abu Dawud 2149 ; Tirmidhi 2777 | **contesté** (hasan pour al-Albani, da'if pour Zubair Ali Za'i) | https://en.tohed.com/hadith/abu-dawud/2149 |

- **Pratiques controversées du 15 Sha'ban** : le mérite de cette nuit est discuté. Ibn Hibban a authentifié un hadith ; Ibn Rajab et al-Albani émettent des réserves ; Ibn al-'Arabi dit qu'il n'existe rien d'authentique. La prière « des mille » (salat al-alfiyya) et le jeûne spécifique du 15 reposent sur des textes faibles ou forgés. Des savants comme Ibn Taymiyya et Ibn Rajab admettent l'adoration individuelle cette nuit-là, quand d'autres voient toute célébration comme une innovation (bid'a) [lu]. Sources : https://islamqa.info/en/answers/154850 ; https://seekersguidance.org/answers/adab/is-the-hadith-of-virtues-of-15th-shaban-weak/ ; https://muslimmatters.org/2013/06/21/fussing-over-the-15-shaban/
- **Confiance** : élevée.
- **Implication** :
  - Il faut une **base de contenus religieux fermée** : chaque citation porte sa référence, son degré et le nom du relecteur. On n'y met aucun hadith faible, sauf avec l'étiquette « faible » dans un contenu explicatif.
  - Il faut **interdire la génération automatique de citations religieuses** par une IA (risque d'hallucination de hadiths).
  - Pour Rajab, Sha'ban et le 15 Sha'ban, mieux vaut parler de « préparation au Ramadan » avec des textes authentiques (le Prophète jeûnait beaucoup en Sha'ban, Bukhari 1969-1970 [mémoire, NON VÉRIFIÉ]) et éviter toute pratique spécifique au 15.

#### C20. Ostentation (riya'), classements, « gamification du culte », innovation : comment les éviter
- **Énoncé et preuves** :
  - « Celui qui veut faire entendre ses actes, Allah fera entendre (sa vraie intention) ; celui qui veut les faire voir, Allah les fera voir » : Bukhari 6499 ; Muslim 2987 [lu].
  - Le « shirk caché » (associationnisme caché) : un homme se lève pour prier et embellit sa prière parce qu'il voit quelqu'un le regarder (Ibn Majah 4204, hasan selon al-Albani et Darussalam) [lu].
  - Divulguer ses péchés : « Toute ma communauté sera épargnée, sauf ceux qui s'exhibent (al-mujahirun) », c'est-à-dire celui qui pèche la nuit, qu'Allah couvre, et qui le raconte le matin (Bukhari 6069 ; Muslim 2990) [lu].
  - La littérature sur les applications pieuses indonésiennes note que les applications rendent visibles des actes de piété auprès d'un réseau social, ce qui nourrit l'inquiétude liée au riya' (Slama 2018) [lu].
  - Je n'ai trouvé **aucune fatwa ni étude** portant spécifiquement sur les séries de jours, les classements ou les applications de verrouillage pendant la prière [lu : recherche infructueuse].
  - Certaines applications concurrentes conditionnent le déverrouillage à la lecture d'un verset ou d'un hadith (Pray Screen Time, Deen Guard) ou à un « acte d'adoration dans l'application » (DeenUnlock) [lu, fiches App Store].
- **Sources** : https://sunnah.com/bukhari:6499 ; https://sunnah.com/muslim:2987a ; https://sunnah.com/ibnmajah:4204 ; https://sunnah.com/bukhari:6069 ; https://hadeethenc.com/en/browse/hadith/3756 ; https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6044233/ ; https://apps.apple.com/app/id6754165838 ; https://apps.apple.com/app/id6758766559
- **Confiance** : élevée pour les textes ; faible pour leur application précise aux mécaniques numériques, faute d'avis savant publié.
- **Implication** : règles de conception proposées.
  1. **Aucun classement, compteur public ou badge partageable d'actes d'adoration** : ni prières, ni Coran lu, ni jeûnes. Les statistiques de culte, si elles existent, restent privées, facultatives et masquables.
  2. **On gamifie l'effort contre l'habitude, pas le culte.** Le temps d'écran évité ou le nombre de STOP réussis relèvent des affaires du monde ('adat). Les ajouter aux points ne pose pas de problème doctrinal, selon le principe « les coutumes sont permises par défaut, les actes d'adoration exigent un texte » (al-asl fi al-'adat al-ibaha / al-asl fi al-'ibadat al-tawqif) [mémoire : maxime juridique classique].
  3. **Ne pas inventer de rituels** : aucun « dis X 33 fois pour déverrouiller » sans texte, aucune « invocation de l'application », aucune prière « spéciale STOP ». On n'utilise que des invocations (adhkar) authentiques, référencées.
  4. **Le Coran n'est pas un mot de passe.** Conditionner le déverrouillage à la lecture d'un verset transforme la Parole en obstacle à franchir. C'est un risque de critique (aucun avis savant trouvé, NON VÉRIFIÉ) et un risque de rejet affectif : le Coran deviendrait associé à la frustration.
  5. **Viralité compatible avec le sitr** : on partage une **invitation** (« rejoins-moi pour le défi du Ramadan »), jamais une confession (« j'ai rechuté 3 fois ») ni un score de piété. Le hadith « celui qui guide vers un bien a la récompense de celui qui le fait » (Muslim 1893) [mémoire, NON VÉRIFIÉ] fournit un ancrage religieux au parrainage.
  6. **Les groupes de soutien entre pairs**, s'il y en a, se font sans révéler les fautes : on partage des intentions et des encouragements, pas un journal de rechutes.
  7. **Querelles d'écoles** : une position neutre (« selon la majorité… ; selon l'école hanafite… »), aucun contenu propre à un courant (pratiques soufies particulières, positions théologiques ash'arites ou salafies), et un comité de relecture pluriel (voir les questions ouvertes).

#### C21. Le tabac : positions contemporaines
- **Énoncé** :
  - Les grandes institutions sunnites contemporaines considèrent majoritairement le tabac comme **interdit (haram)** en raison de sa nocivité. C'est le cas du Comité permanent saoudien présidé par Ibn Baz (culture, commerce et consommation), de l'essentiel des fatwas d'al-Azhar (huit déclarent le tabac interdit, deux « proche de l'interdit », sur la base de rapports de l'OMS, selon une synthèse secondaire), du Conseil national de la fatwa de Malaisie, du mufti d'Oman et de la Muhammadiyah indonésienne (2010).
  - En Asie du Sud, il est souvent tenu pour **déconseillé (makruh)** plutôt qu'interdit.
  - Selon une étude égyptienne citée dans une synthèse, connaître une fatwa contre le tabac **ne réduisait pas** la consommation [lu, sources secondaires].
  - Fumer rompt le jeûne [mémoire : consensus, NON VÉRIFIÉ ici].
- **Données sur le Ramadan comme occasion d'arrêter** [lu] :
  - Enquête transversale turque : les envies sont moins difficiles à contrôler pendant le Ramadan, et les sentiments religieux sont la première raison citée pour faire face au manque (53,7 %).
  - Étude quasi expérimentale en Malaisie (2015) : 7,9 % d'arrêt dans le groupe intervention contre 6,6 % dans le groupe témoin, **une différence négligeable**.
  - Essai pilote randomisé en Nouvelle-Zélande, avec SMS religieux co-construits avec des savants : enregistré, **résultats non trouvés**.
  - Étude qualitative au Royaume-Uni : un soutien léger **avant ou après** le Ramadan paraît plus prometteur que de commencer le sevrage pendant le mois.
- **Sources** : https://en.wikipedia.org/wiki/Islamic_views_on_smoking ; https://joomla.emro.who.int/images/stories/tfi/documents/loc_islamic_ruling_on_smoking.pdf ; https://dar-alifta.org/en/fatwa/details/5969/the-ruling-of-smoking ; https://pmc.ncbi.nlm.nih.gov/articles/PMC5344073 ; https://pubmed.ncbi.nlm.nih.gov/34593700/ ; https://www.cebm.ox.ac.uk/about-us/team/rachna-begh-1/publication_modal/2284822 ; https://anzctr.org.au/ACTRN12624000132549.aspx
- **Confiance** : moyenne. Les sources sont souvent secondaires, et le contenu exact de la page de Dar al-Ifta égyptienne n'a pas été lu.
- **Implication** :
  - On peut dire « la majorité des instances contemporaines considèrent le tabac comme interdit en raison de sa nocivité ; certains savants le jugent déconseillé ». Il ne faut **pas** fonder le module sur la culpabilité religieuse, dont l'efficacité n'est pas démontrée et qui risque de produire de la honte.
  - L'atout du Ramadan est structurel : l'abstinence est imposée de jour, pendant environ 12 à 13 heures en France en février et mars (ordre de grandeur, calcul non vérifié).
  - Le moment critique est l'**iftar** (première cigarette), puis la nuit.
  - Il faut renvoyer vers l'aide professionnelle (Tabac Info Service, substituts nicotiniques) et préparer le maintien de l'arrêt après le Ramadan.

### F. Psychologie islamique et données sur la religiosité

#### C22. Rothman et Coyle (2018) : un modèle islamique de l'âme
- **Énoncé** : Rothman, A. et Coyle, A. (2018), « Toward a Framework for Islamic Psychology and Psychotherapy: An Islamic Model of the Soul », *Journal of Religion and Health*, 57(5), 1731-1744, DOI 10.1007/s10943-018-0651-x.
  - Méthode : théorie ancrée (grounded theory) à partir de **18 entretiens avec des informateurs** ayant une expertise académique ou religieuse.
  - Résultat : un modèle du développement de l'âme qui reprend les états de la nafs (ammara, lawwama, mutma'inna) et les facultés (qalb, 'aql, ruh).
  - Suite : Rothman et Coyle (2020), « Conceptualizing an Islamic Psychotherapy », *Spirituality in Clinical Practice* [lu].
- **Source** : https://pmc.ncbi.nlm.nih.gov/articles/PMC6132620 ; https://link.springer.com/article/10.1007/s10943-018-0651-x
- **Confiance** : élevée pour la référence.
- **Limite** : c'est un **modèle conceptuel qualitatif**, pas une étude d'efficacité.
- **Implication** : on peut utiliser le vocabulaire de la nafs (ammara, l'âme qui incite au mal ; lawwama, l'âme qui se reproche ; mutma'inna, l'âme apaisée) comme **carte de progression** du programme de 30 jours. Il ne faut pas le présenter comme validé scientifiquement, ni assimiler la nafs ammara au « cerveau reptilien », qui est un mythe (voir les Pièges).

#### C23. Keshavarzi et Haque (2013), puis la TIIP (Keshavarzi, Khan, Ali, Awaad)
- **Énoncé** :
  - Le modèle a d'abord été esquissé par Keshavarzi et Haque (2013), à partir des contributions des savants musulmans classiques. La revue serait l'*International Journal for the Psychology of Religion* [mémoire, NON VÉRIFIÉ ; titre exact non retrouvé].
  - Il a été développé sous le nom de **Traditional Islamically Integrated Psychotherapy (TIIP)** dans *Applying Islamic Principles to Clinical Mental Health Care* (Routledge, 2020/2021, 326 pages, sous la direction de Keshavarzi, Khan, Ali et Awaad). Le mot « traditionnel » renvoie à son ancrage dans la théologie sunnite traditionnelle [lu].
  - **Données de résultats** : Khan, Keshavarzi, Ahmad, Ashai et Sanders (2025), *Spirituality in Clinical Practice*, 12(2), 147-160, DOI 10.1037/scp0000350, mis en ligne en 2023. L'étude porte sur 107 patients, 420 séances et 5 cliniciens dans un centre ambulatoire américain. Elle observe une baisse de la détresse (mesures CAMOS et CORE). Les thérapeutes ont combiné des interventions spirituelles islamiques avec des interventions cognitives et centrées sur les émotions [lu].
- **Source** : https://www.routledge.com/Applying-Islamic-Principles-to-Clinical-Mental-Health-Care-Introducing/Keshavarzi-Khan-Ali-Awaad/p/book/9780367488864 ; https://khalilcenter.com/articles/spirituality-in-clinical-practice-application-of-traditional-islamically-integrated-psychotherapy-tiip-and-its-clinical-outcome-on-psychological-distress-among-american-muslims-in-outpatient-therapy ; https://www.psychologytoday.com/us/blog/dissent-from-freud/202602/the-benefits-of-religiously-integrated-psychotherapy
- **Confiance** : élevée pour les références ; **faible pour l'efficacité**. L'étude de 2025 se fonde sur la pratique, sans groupe témoin apparent (non vérifié), et les auteurs reconnaissent qu'il existe « très peu d'études de résultats » sur les modèles islamiques.
- **Implication** :
  - La TIIP montre qu'on peut **intégrer** des techniques validées (cognitives, émotionnelles) dans un cadre islamique. C'est exactement la stratégie à suivre : un **mécanisme validé à l'intérieur, un langage islamique à l'extérieur**.
  - Je n'ai trouvé **aucun essai contrôlé** d'une intervention numérique islamique contre les addictions. Le marketing ne doit pas prétendre que « la méthode est prouvée ». On peut dire « fondée sur des techniques validées, adaptées au cadre islamique ».
  - Une revue intégrative (McLaren et al., 2024) trouve de meilleurs résultats sanitaires et sociaux quand les interventions sont adaptées à l'enseignement islamique, chez les minorités musulmanes d'Australie, du Canada, du Royaume-Uni et des États-Unis. Elle ne porte pas spécifiquement sur l'addiction [lu] : https://acuresearchbank.acu.edu.au/download/7273928ec869ea15a04447d18fab1911a1181e98052521183759038dd7010d11/762016/OA_McLaren_2024_Health_and_social_care_outcomes_in.pdf

#### C24. La religiosité, facteur protecteur… surtout dans des études transversales
- **Énoncé** :
  - Une revue systématique de 20 études observationnelles sur la cocaïne suggère un rôle protecteur de la religiosité, mais la plupart des études sont transversales et ne permettent pas de conclure à une causalité.
  - Une revue sur les adolescents musulmans (15 articles) trouve moins de délinquance, et souligne que la religiosité musulmane est mal mesurée.
  - Une étude transversale malaisienne auprès d'élèves majoritairement malais musulmans ne trouve **aucune association** entre religiosité et consommation de substances (rs = -0,01 ; p = 0,83). Seule la satisfaction familiale y est protectrice [lu].
- **Sources** : https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11502553/ ; https://link.springer.com/article/10.1007/s40894-023-00206-y ; https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12244715/
- **Confiance** : moyenne.
- **Implication** : il ne faut pas supposer que « plus de religion » donne mécaniquement « moins d'addiction ». Le contexte familial et social compte. L'application doit renforcer la **motivation intrinsèque** et le **soutien**, pas seulement la ferveur.

#### C25. L'incongruence morale : le risque d'une application religieuse contre la pornographie
- **Énoncé** : Grubbs, Perry, Wilt et Reid (2019), « Pornography Problems Due to Moral Incongruence: An Integrative Model with a Systematic Review and Meta-Analysis », *Archives of Sexual Behavior*, 48(2), 397-415.
  - La religiosité prédit les problèmes que les personnes **perçoivent** dans leur rapport à la pornographie (r agrégé = 0,31).
  - La religiosité prédit l'incongruence morale (r = 0,65), qui prédit à son tour ces problèmes perçus (r = 0,67).
  - L'incongruence morale prédit mieux le sentiment d'être « accro » que la consommation elle-même [lu].
- **Source** : https://pubmed.ncbi.nlm.nih.gov/30076491/ ; https://link.springer.com/article/10.1007/s10508-018-1248-x
- **Confiance** : élevée pour la méta-analyse. Ses limites : études surtout occidentales et chrétiennes (à vérifier dans le rapport consacré à la pornographie), données transversales.
- **Implication** :
  - Les utilisateurs de l'application auront souvent une forte incongruence morale. Les étiqueter d'emblée comme « addicts » peut **aggraver leur détresse**.
  - Il faut un vocabulaire non pathologisant (« habitude », « lutte », « tunnel »), plutôt que « addiction ».
  - Un auto-test doit distinguer une consommation compulsive, qui relève du trouble du comportement sexuel compulsif de la CIM-11 et peut justifier une orientation vers un professionnel, d'une détresse surtout morale, qui appelle à travailler la culpabilité saine et la tawba plutôt qu'à se croire malade.
  - Ce point est à recouper avec le rapport consacré à la pornographie.

#### C26. La honte prédit la rechute ; la culpabilité orientée vers l'acte est plus saine
- **Énoncé** : Randles et Tracy (2013), *Clinical Psychological Science*. 105 personnes récemment abstinentes, recrutées aux Alcooliques Anonymes, dont 46 revues au second temps. Les **manifestations non verbales de honte**, observées dans les 10 premières secondes du récit d'un épisode d'alcoolisation, prédisaient la rechute, sa gravité et la dégradation de la santé sur 3 à 11 mois. Les mesures déclaratives de honte, elles, ne prédisaient rien. Les auteurs **émettent l'hypothèse**, sans l'avoir testée, que la culpabilité liée à l'acte vaut mieux que la honte de soi [lu].
- **Source** : https://www.psychologicalscience.org/news/releases/shame-about-past-alcoholism-predicts-relapse-and-declining-health-in-recovering-alcoholics.html
- **Confiance** : moyenne (petit échantillon, étude corrélationnelle).
- **Compléments** :
  - L'« effet de violation de l'abstinence » (Marlatt et Gordon, 1985) décrit comment la culpabilité et le sentiment d'échec après un écart augmentent le risque de rechute [lu].
  - Les données sur l'auto-compassion sont prometteuses mais hétérogènes [lu] : https://pmc.ncbi.nlm.nih.gov/articles/PMC7047423 ; https://pmc.ncbi.nlm.nih.gov/articles/PMC6760427
  - Chez des musulmans, la réévaluation religieuse négative du type « Allah me punit » (Psychological Measure of Islamic Religiousness, Abu Raiya, Pargament et al., 2008) est associée à plus de troubles psychiques dans plusieurs études, mais pas dans toutes [lu] : https://cris.tau.ac.il/en/publications/a-psychological-measure-of-islamic-religiousness-development-and- ; https://journals.publishing.umich.edu/jmmh/article/id/7783/
- **Implication** : c'est le principe de conception le plus important de ce domaine.
  - **La tawba porte sur l'acte, jamais sur l'identité.** Formules interdites : « tu es un hypocrite », « Allah est dégoûté », « tu as tout gâché ». Formules recommandées : « Allah se réjouit de ton retour » (Bukhari 6309), « repentez-vous tous » (24:31), « nouvelle fenêtre ».
  - L'application ne doit **jamais** suggérer que la souffrance de l'utilisateur est une punition divine.

#### C27. Le scrupule religieux (waswas, TOC religieux)
- **Énoncé** : le trouble obsessionnel compulsif à thème religieux (scrupulosité) se manifeste notamment par la répétition des ablutions ou de la prière jusqu'à ce qu'elle « semble juste ». La Yaqeen Institute le présente comme une forme religieuse du TOC, et non comme une maladie propre aux musulmans. Le traitement de référence est l'exposition avec prévention de la réponse, et toute vérification renforce le cycle [lu].
- **Source** : https://yaqeeninstitute.org/en/najwa-awad/clinicians-imams-and-the-whisperings-of-satan/ ; https://iocdf.org/faith-ocd/living-with-ocd-religious-traditions/islam-and-ocd/ ; https://pubmed.ncbi.nlm.nih.gov/22395755/
- **Confiance** : élevée.
- **Implication** :
  - **Aucune fonction ne doit noter la qualité de la prière** (« as-tu eu du recueillement ? » sur une échelle de 1 à 5).
  - Aucune demande répétée de confirmation, ni aucun « refais-la si tu doutes ».
  - Un seul « J'ai prié » suffit. Si l'utilisateur semble le chercher, l'application peut rappeler que le doute après la prière n'oblige à rien [mémoire, maxime juridique, NON VÉRIFIÉ].
  - L'écran d'aide doit orienter vers des ressources consacrées au TOC.

#### C28. La stigmatisation de l'addiction dans les communautés musulmanes
- **Énoncé** :
  - Des études qualitatives britanniques (familles sud-asiatiques et musulmanes, n = 11 ; aidants, n = 12) et américaines (Minneapolis, n = 10) décrivent un tabou fort, la dissimulation, la honte familiale, une consommation en secret et un faible recours aux services.
  - Une étude à Liverpool (2026) décrit la combinaison de rencontres « culturellement peu sûres », d'une faible connaissance des services et de la stigmatisation [lu].
  - Une synthèse sur le cannabis indique que les jeunes musulmans se sentent incapables de demander de l'aide [lu].
- **Sources** : https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11506936/ ; https://researchportal.northumbria.ac.uk/en/publications/navigating-between-spaces-faith-based-stigma-among-south-asian-an/ ; https://sswr.confex.com/sswr/2022/webprogram/Paper44584.html ; https://researchonline.ljmu.ac.uk/id/eprint/28375/ ; https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8275182/
- **Confiance** : moyenne (petits échantillons qualitatifs, contexte anglo-saxon ; **aucune donnée française trouvée**).
- **Implication** :
  - **Discrétion** : icône et nom neutres en option, notifications génériques sur l'écran verrouillé (jamais « envie de porno ? »), verrouillage de l'application par code ou biométrie, aucun compte obligatoire.
  - **Orientation** : un annuaire de ressources compatibles avec les valeurs de l'utilisateur et un message clair : « demander de l'aide n'est pas un manque de foi ».
  - La confidentialité peut s'appuyer sur le **sitr** : Allah couvre, donc on ne s'expose pas.

### G. Vie privée et confiance

#### C29. Les affaires Muslim Pro / X-Mode (2020) et Salaat First / Predicio (2021)
- **Énoncé** :
  - **Muslim Pro** (plus de 98 millions de téléchargements) transmettait des données de localisation précises au courtier X-Mode, qui les revendait à des sous-traitants de la défense américaine. Révélation de Motherboard (Vice) en novembre 2020 ; l'armée américaine a confirmé. Muslim Pro a affirmé que les données étaient anonymisées et a mis fin au partenariat. X-Mode n'était pas mentionné dans sa politique de confidentialité. Apple et Google ont banni X-Mode en décembre 2020. Au moins cinq autres applications musulmanes travaillaient avec X-Mode [lu].
  - **Salaat First** (plus de 10 millions de téléchargements sur Android) envoyait la latitude, la longitude, le modèle de téléphone et l'horodatage au courtier français **Predicio**, pour les utilisateurs de France, du Royaume-Uni, d'Allemagne et d'Italie. L'application ne montrait pas sa politique de confidentialité au moment de demander le consentement. Predicio était lié à la chaîne d'approvisionnement de Venntel, sous-traitant du gouvernement américain. Google a exigé le retrait du SDK de Predicio sous 7 jours. Révélation de Motherboard en janvier 2021 [lu].
- **Sources** : https://www.vice.com/en/article/muslim-pro-location-data-military-xmode ; https://www.aljazeera.com/news/2020/11/17/report-us-military-buying-location-data-on-popular-muslim-apps ; https://www.vice.com/en/article/muslim-app-location-data-salaat-first/ ; https://www.vice.com/en/article/google-predicio-ban-muslim-prayer-app/ ; https://www.infosecurity-magazine.com/news/location-data-muslim-prayer-app/
- **Confiance** : élevée (le reportage d'origine est relayé et confirmé par plusieurs médias ; le texte complet de Vice n'a pas été lu).
- **Implication** :
  - **Aucun SDK publicitaire ni courtier de données.** La localisation est calculée **sur l'appareil** : on n'a besoin que de la ville et des coordonnées approximatives pour les horaires, ou d'une saisie manuelle de la ville.
  - Aucune donnée de culte ni d'addiction n'est envoyée au serveur par défaut. Si une synchronisation existe, elle est facultative et chiffrée.
  - Une **page « Ce que nous ne faisons pas »** cite explicitement ces affaires. C'est un argument de différenciation fort auprès de ce public, à vérifier par un audit.

#### C30. Le RGPD et les trois catégories de données sensibles
- **Énoncé** : l'article 9 du RGPD interdit en principe le traitement des données qui révèlent les **convictions religieuses**, la **vie sexuelle** et la **santé**, sauf exception, la principale étant le **consentement explicite** (art. 9(2)(a)). La CNIL décrit ce consentement comme une démarche active, explicite, de préférence écrite, libre, spécifique et éclairée. Il faut en plus une base légale au titre de l'article 6 [lu].
- **Sources** : https://www.cnil.fr/en/node/84950 ; https://gdpr-text.com/fr/read/article-9 ; https://www.edpb.europa.eu/sme/be-compliant/process-personal-data-lawfully_fr
- **Confiance** : élevée pour le principe ; il faut l'analyse d'un juriste.
- **Implication** :
  - Le simple fait d'utiliser l'application révèle une appartenance religieuse. Les journaux de rechute révèlent la vie sexuelle ou la santé.
  - L'architecture doit être **locale d'abord** : minimisation, consentement explicite par fonctionnalité, suppression facile.
  - L'analyse d'impact relative à la protection des données (AIPD) est probablement obligatoire, à confirmer dans le rapport juridique.
  - La Quran Foundation interdit en outre d'utiliser ses contenus ou les données des utilisateurs pour construire des profils publicitaires ou entraîner une IA (voir C31).

### H. Licences des textes

#### C31. Coran, traductions françaises et hadiths : ce qu'on peut faire
| Ressource | Conditions | Usage commercial | Source [lu] |
|---|---|---|---|
| Texte coranique de **Tanzil** | Copie et distribution **verbatim** permises ; **aucune modification** ; utilisable « dans tout site web ou application » ; source citée clairement ; **lien vers tanzil.net** | Ni explicitement autorisé ni interdit (plusieurs sources tierces évoquent la licence CC BY 3.0, NON VÉRIFIÉ sur la page officielle) | https://tanzil.net/download/ |
| **Traductions** proposées par Tanzil (dont Hamidullah, seule traduction française listée) | « for non-commercial purposes only » ; sinon autorisation du traducteur ou de l'éditeur | **Non** | https://tanzil.net/trans/ |
| **Hamidullah** (*Le Saint Coran*, 1959, avec M. Léturmy) | Auteur mort le **17 décembre 2002** ; en droit français, protection jusqu'à 70 ans après la mort, soit jusqu'à fin 2072 (déduction) : **pas dans le domaine public**. Version révisée par le Complexe du Roi Fahd, puis corrigée sous la supervision du Centre Rowwad | Autorisation nécessaire | https://en.wikipedia.org/wiki/Muhammad_Hamidullah ; https://quranenc.com/fr/home/about |
| **QuranEnc** (Hamidullah révisé, Rachid Maach…) | Republication permise avec 7 conditions : aucune modification ; citer l'éditeur et la source ; mentionner la version ; conserver les notes ; signaler les remarques ; mettre à jour ; aucune publicité inappropriée | **Non précisé** : demander par écrit | https://quranenc.com/fr/home/about |
| **API de la Quran Foundation** | Applications payantes, abonnements et publicité autorisés ; **interdit de vendre ou redistribuer** les contenus ; cache limité à 1 semaine, sauf via « Content Sync » ; crédit obligatoire ; texte coranique **non modifié** ; interdit de créer des profils publicitaires ou d'entraîner une IA ; les droits des traductions varient selon l'édition | Oui, sous conditions | https://api-docs.quran.foundation/legal/developer-terms/ |
| **sunnah.com** | API sur clé, demandée par un ticket GitHub ; plateforme « ouverte » ; conditions de reproduction sur la page About (section non lue, **NON VÉRIFIÉ**) | À demander | https://sunnah.com/developers ; https://github.com/sunnah-com/api |
| **adhan-js** (calcul des horaires) | Licence MIT | Oui | https://github.com/batoulapps/adhan-js |
| **Mawaqit** | API privée ; URL ou widget sur demande | À négocier | https://help.mawaqit.net/en/articles/11991838-can-i-use-your-api |

- **Confiance** : élevée pour Tanzil, QuranEnc, la Quran Foundation et Mawaqit ; moyenne pour sunnah.com.
- **Implication** :
  - **Stratégie la moins risquée** : un **corpus fermé et restreint**, d'environ 30 versets et 40 à 60 hadiths.
  - Le texte **arabe** classique vient de Tanzil, avec attribution et lien.
  - Les **traductions françaises sont réalisées en interne**, ou obtenues par une **autorisation écrite** (QuranEnc, Complexe du Roi Fahd), puis relues par un référent.
  - Pour les versets, il faut écrire « traduction du sens », jamais « le Coran dit en français ».
  - Pour les hadiths, les références (recueil et numéro) ne sont pas protégées, mais les traductions anglaises publiées (Darussalam…) le sont [mémoire] : il ne faut pas les copier.

---

## L. Table de correspondance : concept islamique et mécanisme psychologique

Légende de la solidité de l'analogie : **Solide** (même mécanisme, transposition honnête) ; **Partielle** (recouvrement réel mais différences importantes) ; **Forcée** (à éviter ou à formuler avec précaution).

Les références psychologiques marquées [mémoire] sont à recouper avec les rapports scientifiques du projet.

| Concept islamique | Source religieuse | Mécanisme psychologique validé | Solidité | Commentaire pour la conception |
|---|---|---|---|---|
| **Les cinq prières comme réinitialisations** (le fleuve, l'expiation entre les prières) | Muslim 233 ; Bukhari 528 [lu] | « Effet nouveau départ » : les repères temporels favorisent les comportements souhaités (Dai, Milkman et Riis, 2014, *Management Science*) [mémoire] ; casser l'effet de violation de l'abstinence | **Partielle à solide** | L'effet nouveau départ est démontré pour des repères larges (semaine, mois, anniversaire), pas pour cinq micro-repères par jour, ce qui reste **à tester**. Le cadrage « une fenêtre ratée n'annule pas la journée » est en revanche bien aligné avec la prévention de la rechute |
| **Niyya** (intention) | Bukhari 1 [mémoire] | Intention de but et intention d'implémentation « si… alors… » (Gollwitzer et Sheeran, 2006, d ≈ 0,65) [mémoire] | **Partielle** | La niyya porte sur le *pourquoi* et la sincérité, pas sur le plan « si X, alors Y ». Il faut **ajouter** le « si… alors… » à la niyya, sans prétendre qu'elle l'est déjà |
| **Muhasaba** (bilan de soi) | Athar de 'Umar [lu] (pas Tirmidhi 2459, faible) | Auto-observation et suivi des progrès (Harkin et al., 2016, *Psychological Bulletin*, d ≈ 0,40) [mémoire] | **Solide** | Un bilan court, orienté vers l'action (« demain, à quelle fenêtre suis-je vulnérable ? »). Risque : rumination et scrupule (C27). Il faut le limiter à environ une minute |
| **Muraqaba / ihsan** (se savoir vu par Allah) | Hadith de Jibril [mémoire] | « Effet des yeux qui observent » (Bateson et al., 2006) ; pleine conscience | **Forcée** | L'effet des yeux qui observent **ne se réplique pas bien** (méta-analyses de Northover et al., 2017 : pas d'effet sur la générosité) [mémoire]. La muraqaba n'est pas la pleine conscience laïque : c'est une conscience relationnelle de Dieu. À ne pas vendre comme « mindfulness islamique prouvée ». Risque de honte s'il est présenté comme une surveillance |
| **Tawba** (regret, arrêt, résolution) | Coran 39:53 ; 24:31 ; Bukhari 6309 | Culpabilité orientée vers l'acte plutôt que honte de soi (Tangney) [mémoire] ; réduction de l'effet de violation de l'abstinence (Marlatt) [lu] ; Randles et Tracy (2013) [lu] | **Solide** | Le cœur de l'écran qui suit une rechute. Structure : reconnaître, regretter, repartir maintenant, avec un geste réparateur |
| **Fais suivre la mauvaise action d'une bonne** | Tirmidhi 1987 [mémoire, NON VÉRIFIÉ] | Comportement de substitution ; réparation ; « pas de deuxième écart » | **Solide** si le hadith est confirmé | Proposer un micro-acte positif immédiat après un STOP raté |
| **Sabr** (patience, notamment dans le renoncement au péché) | Coran 2:153 ; 39:10 [mémoire] | Tolérance à la détresse ; « surfer sur l'envie » (Bowen et Marlatt, 2009) [mémoire] : l'envie monte puis redescend | **Partielle** | Le sabr est plus large (patience dans l'obéissance et dans l'épreuve), mais le volet « patience face au péché » correspond bien à la tolérance de l'envie. Un minuteur de 3 à 10 minutes, avec le verset, est cohérent |
| **Mujahadat an-nafs** (lutte contre soi) | Tirmidhi 1621 [lu] | Maîtrise de soi par des **stratégies de situation** (Duckworth et al., 2016) plutôt que par la volonté brute [mémoire] | **Partielle** ; **forcée** si on la présente comme un « muscle de la volonté » | Le modèle de l'épuisement de l'ego ne s'est pas répliqué (Hagger et al., 2016, d ≈ 0,04) [mémoire]. Il faut présenter la mujahada comme l'art de **se préparer et d'aménager son environnement**, pas de serrer les dents |
| **Ghadd al-basar** (baisser le regard) | Coran 24:30-31 [lu] | Contrôle du stimulus ; choix et modification de la situation ; déplacement de l'attention (modèle de Gross) [mémoire] | **Solide** | Base théologique directe pour les filtres, la suppression des déclencheurs et le « détourne les yeux, change d'écran » |
| **Le premier regard est pardonné** | Abu Dawud 2149 (contesté) [lu] | Distinguer le déclencheur, involontaire, de la réponse, choisie ; défusion | **Solide** (pour l'idée) | Une excellente pédagogie du bouton STOP, à citer avec le degré du hadith |
| **Junna et « je jeûne »** | Bukhari 1894 [lu] | Réponse préparée d'avance (intention d'implémentation) ; affirmation identitaire (« je suis quelqu'un qui… ») | **Solide** | Phrase d'ancrage du STOP pendant le Ramadan |
| **Isti'adha et rappel** (« ils se rappellent et voient clair ») | Coran 7:200-201 [mémoire] | Prise de conscience métacognitive, mise à distance de la pensée | **Partielle à solide** | Formule de refuge, puis étiquetage (« c'est une envie, pas un ordre »), puis choix |
| **S'asseoir ou s'allonger quand la colère monte** | Abu Dawud 4782 [lu] | Interruption physiologique ; changement d'état ou de lieu | **Partielle** (le hadith parle de la colère, pas de l'envie) | À formuler « inspiré du conseil prophétique contre la colère » |
| **Wudu' (ablutions)** | Purification rituelle (Coran 5:6) [mémoire] ; **pas** Abu Dawud 4784 (faible) | Interruption sensorielle (eau froide) ; rituel de transition | **Partielle** | On peut le proposer comme préparation à la prière, **sans** l'attribuer à une prescription contre la colère ou le désir |
| **I'tikaf** (retraite) | Bukhari 2026 [mémoire] | Restructuration de l'environnement ; « détox numérique » | **Partielle** | Les résultats de la détox numérique sont mitigés (à voir dans le rapport sur le numérique). Proposer un « i'tikaf numérique » limité dans le temps, les nuits impaires |
| **Le jeûne comme frein (wija')** | Bukhari 5066 [lu] | Réduction de l'excitation et des déclencheurs ? | **Faible à partielle** | Aucune donnée physiologique solide trouvée. Rester sur le registre religieux, sans affirmer d'effet hormonal (**NON VÉRIFIÉ**) |
| **Nafs ammara, lawwama, mutma'inna** | Coran 12:53 ; 75:2 ; 89:27 [mémoire] ; Rothman et Coyle (2018) [lu] | Modèle des stades du changement (Prochaska) ? « Système 1 et système 2 » ? | **Forcée** | Ne pas assimiler la nafs ammara au « cerveau reptilien » ni au « système 1 ». On peut s'en servir comme **carte spirituelle** de progression, sans équivalence scientifique |
| **Suhba / jama'a** (bonne compagnie) | [mémoire] | Soutien social ; responsabilisation entre pairs | **Solide**, avec la contrainte du **sitr** | Binômes ou petits cercles où l'on partage des intentions et des encouragements, pas les péchés (Bukhari 6069) |
| **Régularité des petites actions** | Bukhari 6464 [lu] | Formation des habitudes par la répétition dans un contexte stable (Lally et al., 2010 : médiane de 66 jours, avec une grande variance) [mémoire] | **Solide** | Contredit le mythe des « 21 jours » (voir les Pièges). Trente jours ne suffisent pas pour qu'une habitude soit « formée » : il faut prévoir un relais après le Ramadan (Shawwal) |

---

## Pièges et idées reçues

1. **Citer un hadith faible comme authentique.** Les exemples les plus probables dans une application sur le Ramadan sont les trois décades, la colère et les ablutions, l'invocation de Rajab, « jeûnez, vous serez en bonne santé », le « grand jihad », le « début du temps est l'agrément d'Allah » et « l'intelligent se juge lui-même ». Ce sont précisément ceux que les critiques sur les réseaux sociaux repèrent (voir C19).
2. **Laisser une IA générer des citations religieuses.** Le risque de hadiths inventés est élevé. Il faut un corpus fermé et relu.
3. **Faire du jeûne une « détox dopamine ».** Le « dopamine fasting » est un concept populaire sans validation scientifique (à confirmer dans le rapport sur le numérique). L'associer au siyam mélange une pratique religieuse et une pseudo-science.
4. **Les miracles neuroscientifiques de la prière** (« la prière libère de la sérotonine », « le sujud décharge l'électricité statique »). Ces affirmations circulent dans les contenus islamo-scientifiques, mais aucune n'a été vérifiée ici. Il faut les **éviter**, car elles exposent l'application à la moquerie et affaiblissent la crédibilité scientifique recherchée.
5. **« La volonté est un muscle qui s'épuise »** (épuisement de l'ego) : non répliqué. Il ne faut pas en faire la base de la mujahada.
6. **« Une habitude se forme en 21 jours »** : mythe ; la médiane observée est d'environ 66 jours, avec une forte variance [mémoire]. Le programme de 30 jours doit prévoir une suite.
7. **« Laylat al-Qadr, c'est le 27 »** : c'est l'avis le plus répandu, pas une certitude (Bukhari 2017 : les nuits impaires).
8. **« Les démons sont enchaînés, donc si tu pèches, c'est entièrement ta faute »** : le hadith est authentique (Bukhari 1899 [mémoire]), mais son interprétation varie selon les savants. L'utiliser pour culpabiliser alimente la honte (C26).
9. **« La prière a effacé ta rechute »** : ce n'est pas démontrable, et c'est théologiquement discutable pour les grands péchés (C2).
10. **Muraqaba = pleine conscience** et « effet des yeux qui observent » : analogie forcée, et preuves psychologiques fragiles.
11. **Considérer l'adhan comme l'heure limite** : la prière est valable jusqu'à la fin de sa fenêtre (C15).
12. **Afficher des horaires sans indiquer la méthode** : en France, l'écart atteint 35 à 40 minutes au Fajr (C17).
13. **Supposer un public homogène** : malikites majoritaires, hanafites (Turquie, Asie du Sud), chafiites (Afrique de l'Est, Asie du Sud-Est), chiites, convertis, pratiquants partiels, femmes en période d'exemption, mineurs.
14. **Croire que la ferveur suffit** : la religiosité ne protège pas mécaniquement (C24) et peut amplifier la détresse morale (C25).

---

## Questions ouvertes

1. **Autorité par défaut en France** : Grande Mosquée de Paris (observation) ou CFCM/CTMF (calcul) pour le début du Ramadan et l'Aïd ? Il faut une stratégie de communication si, comme en 2026, les annonces divergent d'un jour.
2. **Comité de référents religieux** : qui (malikite, hanafite, chafiite, éventuellement ja'farite ; au moins une femme savante pour les questions d'exemption), selon quel processus de validation, et peut-on citer leurs noms ? Sans ce comité, l'application reste exposée.
3. **Mécaniques sans avis publié** : séries de jours privées pour la prière, déverrouillage par la lecture du Coran, badges de jeûne, mode « je ne prie pas encore ». Il faut une consultation formelle (fatwa ou avis écrit) avant le lancement.
4. **Partenariat avec Mawaqit** (horaires d'iqama des mosquées) et **autorisations écrites** pour les traductions françaises (QuranEnc, Complexe du Roi Fahd) et les hadiths (sunnah.com) : réponses à obtenir avant le gel des contenus, idéalement d'ici mi-janvier 2027.
5. **Efficacité** : aucun essai contrôlé n'existe pour une intervention numérique islamique contre les addictions, et aucune donnée française n'a été trouvée sur la stigmatisation. Faut-il prévoir une évaluation intégrée à l'application (questionnaires avant et après, avec consentement explicite) ? Faut-il prendre position sur les points de fiqh divergents, comme la masturbation, plutôt que de les éviter ?

---

## Liste des sources consultées (URL)

**Hadiths et textes**
- https://sunnah.com/bukhari:1894 ; https://sunnah.com/muslim:1151c ; https://islamqa.info/en/articles/40
- https://sunnah.com/muslim:233c ; https://sunnah.com/muslim:233a ; https://hadeethenc.com/en/browse/hadith/3591
- https://sunnah.com/bukhari:528 ; https://hadeethenc.com/en/browse/hadith/4968
- https://www.sunnah.com/bukhari:1903 ; https://sunnah.com/bukhari:6057
- https://sunnah.com/bukhari:5066 ; https://sunnah.com/muslim:1400
- https://www.sunnah.com/bukhari:6309 ; https://sunnah.com/tirmidhi:2499 ; https://en.tohed.com/hadith/tirmidhi/2499
- https://islamqa.info/en/answers/202449 ; https://abuaminaelias.com/dailyhadithonline/2012/10/13/mujahid-jihad-against-his-soul/
- https://muftiwp.gov.my/en/artikel/irsyad-al-hadith/1505-irsyad-al-hadith-series-20-the-hadith-on-jihad-against-our-nafs-desire ; https://fiqh.islamonline.net/en/hadith-of-returning-from-the-minor-to-the-major-jihad/
- https://sunnah.com/tirmidhi:2459 ; https://hadithanswers.com/the-intelligent-one-is-he-who-subjugates-his-nafs-and-carries-out-deeds-which-will-benefit-him-after-death/
- https://sunnah.com/abudawud:4784 ; https://www.abuaminaelias.com/dailyhadithonline/2012/04/03/anger-satan-wudu/ ; https://sunnah.com/abudawud:4782 ; https://en.tohed.com/hadith/abu-dawud/4782/
- https://en.tohed.com/hadith/abu-dawud/2149 ; https://beta.sunnah.com/tirmidhi:2777 ; https://www.abuaminaelias.com/dailyhadithonline/2022/11/30/second-stares-sinful/
- https://sunnah.com/bukhari:6464
- https://islamqa.info/en/answers/21364 ; https://seekersguidance.org/answers/hadith/is-the-hadith-of-good-deeds-being-multiplied-70-times-in-ramadan-authentic/
- https://islamqa.info/en/answers/202017 ; https://islamweb.net/en/printfatwa.php?id=252046 ; https://islamqa.org/hanafi/askimam/103292/rajab-dua/
- https://sunnah.com/tirmidhi:172 ; https://islamqa.org/hanafi/muftionline/130200/hadith-regarding-the-times-of-salaah/
- https://muftiwp.gov.my/en/artikel/irsyad-fatwa/irsyad-fatwa-khas-ramadhan-cat/2042-the-status-of-the-hadith-fast-surely-you-will-be-healthy ; https://thealbaani.site/2017/06/01/on-the-hadith-fast-and-you-will-be-healthy/
- https://islamqa.info/en/answers/154850 ; https://seekersguidance.org/answers/adab/is-the-hadith-of-virtues-of-15th-shaban-weak/ ; https://muslimmatters.org/2013/06/21/fussing-over-the-15-shaban/
- https://sunnah.com/bukhari:6499 ; https://sunnah.com/muslim:2987a ; https://sunnah.com/ibnmajah:4204 ; https://islamqa.org/hanafi/hadithanswers/120608/the-danger-of-hidden-shirk-is-worse-than-dajjal/
- https://sunnah.com/bukhari:6069 ; https://hadeethenc.com/en/browse/hadith/3756
- https://sunnah.com/muslim:612e ; https://sunnah.com/bukhari:533 ; https://sunnah.com/muslim:705d
- https://sunnah.com/muslim:335 ; https://sunnah.com/tirmidhi:787 ; https://sunnah.com/abudawud:495
- https://sunnah.com/bukhari:2017 ; https://sunnah.com/muslim:762d ; https://sunnah.com/muslim:1164a
- https://quran.com/fr/24/30 ; https://quranpedia.net/ayahs/24/31/14?language=3 ; https://old.quranenc.com/en/browse/french_hameedullah/24/31

**Al-Ghazali**
- https://www.islamweb.net/en/print.php?id=238213 ; https://seekersguidance.org/articles/ramadan/three-degrees-fasting-imam-al-ghazali/ ; https://islamqa.info/en/answers/311409
- https://islam.wiki/books/al-mugni-an-haml-al-asfar ; https://blog.ghazali.org/archives/80

**Calendrier**
- https://aladhan.com/gregorian-hijri-calendar/12/2026 ; https://aladhan.com/gregorian-hijri-calendar/1/2027 ; https://aladhan.com/gregorian-hijri-calendar/3/2027
- https://moonsighting.org.uk/moon/sighting-reports/report-1448-07.html ; https://webspace.science.uu.nl/~gent0113/islam/islam_lunvis_next_year.htm
- https://gulfnews.com/uae/when-will-ramadan-2027-begin-uae-astronomers-share-latest-moon-sighting-forecasts-1.500705567 ; https://blog.wego.com/ramadan-2027/
- https://observalgerie.com/2026/11/11/societe/ramadan-et-aid-el-fitr-2027-en-france-les-dates-deja-connues ; https://www.algerie360.com/ramadan-2027-france-date-debut-jeune/
- https://www.tunisienumerique.com/france-ramadan-la-mosquee-de-paris-et-le-cfcm-sentredechirent-autour-du-1er-jour-leffet-est-desastreux/ ; https://time.now/islamic-calendar/monthly/1448/rajab/

**Horaires et fiqh des prières**
- https://calendriersolaire.com/pourquoi-les-horaires-de-priere-different ; https://www.al-kanz.org/horaire-de-priere/we/08110/annuel ; https://www.bladi.net/horaires-priere/france/paris.html ; https://islamweb.net/fr/fatwa/256291/
- https://raw.githubusercontent.com/batoulapps/adhan-js/master/METHODS.md ; https://github.com/batoulapps/adhan-js ; https://praytimes.org/calculation
- https://seekersguidance.org/answers/hanafi-fiqh/why-does-the-hanafi-school-differ-regarding-the-prayer-times/ ; https://seekersguidance.org/answers/hanafi-fiqh/combining-prayers-hanafi-school-possible/
- https://al-islam.org/articles/laws-and-practices-why-do-shiah-combine-prayers ; https://en.wikishia.net/view/Combining_Prayers
- https://help.mawaqit.net/en/articles/11991838-can-i-use-your-api ; https://mawaqit.net/

**Tabac**
- https://en.wikipedia.org/wiki/Islamic_views_on_smoking ; https://joomla.emro.who.int/images/stories/tfi/documents/loc_islamic_ruling_on_smoking.pdf ; https://dar-alifta.org/en/fatwa/details/5969/the-ruling-of-smoking ; https://muis.gov.sg/resources/khutbah-and-religious-advice/fatwa/fatwa-on-smoking
- https://pmc.ncbi.nlm.nih.gov/articles/PMC5344073 ; https://pubmed.ncbi.nlm.nih.gov/34593700/ ; https://www.cebm.ox.ac.uk/about-us/team/rachna-begh-1/publication_modal/2284822 ; https://anzctr.org.au/ACTRN12624000132549.aspx ; https://clinicaltrials.gov/study/NCT03379142

**Psychologie islamique et religiosité**
- https://pmc.ncbi.nlm.nih.gov/articles/PMC6132620 ; https://link.springer.com/article/10.1007/s10943-018-0651-x
- https://www.routledge.com/Applying-Islamic-Principles-to-Clinical-Mental-Health-Care-Introducing/Keshavarzi-Khan-Ali-Awaad/p/book/9780367488864
- https://khalilcenter.com/articles/spirituality-in-clinical-practice-application-of-traditional-islamically-integrated-psychotherapy-tiip-and-its-clinical-outcome-on-psychological-distress-among-american-muslims-in-outpatient-therapy ; https://www.psychologytoday.com/us/blog/dissent-from-freud/202602/the-benefits-of-religiously-integrated-psychotherapy
- https://acuresearchbank.acu.edu.au/download/7273928ec869ea15a04447d18fab1911a1181e98052521183759038dd7010d11/762016/OA_McLaren_2024_Health_and_social_care_outcomes_in.pdf
- https://pubmed.ncbi.nlm.nih.gov/30076491/ ; https://link.springer.com/article/10.1007/s10508-018-1248-x
- https://www.psychologicalscience.org/news/releases/shame-about-past-alcoholism-predicts-relapse-and-declining-health-in-recovering-alcoholics.html
- https://pmc.ncbi.nlm.nih.gov/articles/PMC7047423 ; https://pmc.ncbi.nlm.nih.gov/articles/PMC6760427
- https://cris.tau.ac.il/en/publications/a-psychological-measure-of-islamic-religiousness-development-and- ; https://journals.publishing.umich.edu/jmmh/article/id/7783/
- https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11502553/ ; https://link.springer.com/article/10.1007/s40894-023-00206-y ; https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12244715/ ; https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8275182/
- https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11506936/ ; https://researchportal.northumbria.ac.uk/en/publications/navigating-between-spaces-faith-based-stigma-among-south-asian-an/ ; https://sswr.confex.com/sswr/2022/webprogram/Paper44584.html ; https://researchonline.ljmu.ac.uk/id/eprint/28375/
- https://yaqeeninstitute.org/en/najwa-awad/clinicians-imams-and-the-whisperings-of-satan/ ; https://iocdf.org/faith-ocd/living-with-ocd-religious-traditions/islam-and-ocd/ ; https://pubmed.ncbi.nlm.nih.gov/22395755/
- https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6044233/

**Inclusion et dispenses**
- https://www.refinery29.com/en-gb/2018/05/200467/muslim-women-periods-ramadan ; https://globalcitizen.org/en/content/period-shame-ramadan-twitter-menstruation ; https://apps.apple.com/it/app/flowdays/id6756862056

**Concurrence (mécaniques de déverrouillage)**
- https://apps.apple.com/app/id6754165838 ; https://apps.apple.com/app/id6758766559 ; https://apps.apple.com/app/id6761636845 ; https://apps.apple.com/app/id6753090394 ; https://apps.apple.com/app/id6762054218

**Vie privée**
- https://www.vice.com/en/article/muslim-pro-location-data-military-xmode ; https://www.vice.com/en/article/muslim-apps-location-data-military-xmode ; https://www.aljazeera.com/news/2020/11/17/report-us-military-buying-location-data-on-popular-muslim-apps ; https://www.christiancentury.org/article/news/popular-muslim-prayer-app-ends-relationship-firm-selling-data-us-military
- https://www.vice.com/en/article/muslim-app-location-data-salaat-first/ ; https://www.vice.com/en/article/google-predicio-ban-muslim-prayer-app/ ; https://www.infosecurity-magazine.com/news/location-data-muslim-prayer-app/
- https://www.cnil.fr/en/node/84950 ; https://gdpr-text.com/fr/read/article-9 ; https://www.edpb.europa.eu/sme/be-compliant/process-personal-data-lawfully_fr

**Licences**
- https://tanzil.net/download/ ; https://tanzil.net/trans/ ; https://quranenc.com/fr/home/about ; https://api-docs.quran.foundation/legal/developer-terms/ ; https://sunnah.com/developers ; https://github.com/sunnah-com/api ; https://alquran.cloud/terms-and-conditions
- https://en.wikipedia.org/wiki/Muhammad_Hamidullah ; https://www.dawn.com/news/73736
