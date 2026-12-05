--!strict
-- Le récit du chapitre « La Traversée », repris du jeu ISNAD 2.50 (saga de Khâlid, chapitre k1),
-- pour le camp de Qurâqir, le départ, la marche et le Mirage. Module pur, partagé par le serveur
-- (personnages, phases) et le client (fenêtre de dialogue, codex), et copié tel quel dans la démo.
--
-- Règles (tests/test_recit.luau) :
--   - chaque réplique, narration, question et citation en français est celle du jeu, mot pour mot :
--     on choisit et on coupe des répliques entières, on n'en réécrit aucune, on n'en invente aucune ;
--   - une citation sourcée est donnée entière, avec sa source, et la musique se tait pendant qu'on
--     la lit ; les citations « Romains… diable » et celles des sabres restent hors de l'épisode Roblox ;
--   - les Compagnons n'ont pas de visage : leur visage est une lumière (voile = "lumiere") ; Râfi'
--     reste sans visage, sous son litham (voile = "litham") ; les autres ont un visage simple ;
--   - pas d'écriture arabe avant l'essai de rendu et la relecture ;
--   - l'anglais est une traduction provisoire de l'agent, faite sur le français du jeu : à remplacer
--     par la table anglaise du jeu complet, puis à relire.
--
-- Le joueur est un témoin de la colonne : il entend ce qui se dit autour de lui. Une réplique
-- adressée à Khâlid porte "khalid" en quatrième place, et la fenêtre l'indique (« à Khâlid »).

local Recit = {}

export type Texte = { fr: string, en: string }
export type Etape = { [string]: any }

-- Les personnages du camp. Couleurs du jeu web (saga_khalid.js) ; sceau : la couleur de la vertu
-- du Compagnon, ou celle du type de personnage pour les autres.
Recit.PERSONNAGES = {
	khalid = {
		nom = { fr = "Khâlid", en = "Khalid" },
		titre = { fr = "Ibn al-Walîd", en = "Ibn al-Walid" },
		voile = "lumiere",
		sceau = "#ff7a5c",
		aura = "#ff9a70",
		robe = "#7a2f2a",
		tete = "#e9dcc0",
		manteau = "#8e2f2a",
		coiffe = "casque_turban",
		cuirasse = true,
		objet = "fourreau",
	},
	qaqa = {
		nom = { fr = "Al-Qa'qâ'", en = "Al-Qa'qa'" },
		titre = { fr = "Ibn 'Amr at-Tamîmî", en = "Ibn 'Amr al-Tamimi" },
		voile = "lumiere",
		sceau = "#7fd69a",
		aura = "#8fe0a8",
		robe = "#3f5a4a",
		tete = "#e6dcc4",
		manteau = "#2b3a30",
		coiffe = "casque",
		court = true,
		jambes = "#3a3a30",
		objet = "bouclier",
	},
	dirar = {
		nom = { fr = "Dirâr", en = "Dirar" },
		titre = { fr = "Ibn al-Azwar", en = "Ibn al-Azwar" },
		voile = "lumiere",
		sceau = "#ff7a5c",
		aura = "#ffb080",
		robe = "#c9a25a",
		tete = "#f0e8d8",
		manteau = "#5a3a22",
		bordure = "#b5462f",
		coiffe = "imama_queue",
		court = true,
		jambes = "#6b4a32",
		objet = "lance",
	},
	rafi = {
		nom = { fr = "Râfi' ibn 'Umayra", en = "Rafi' ibn 'Umayra" },
		titre = { fr = "le guide", en = "the guide" },
		voile = "litham",
		sceau = "#e6dcc4",
		robe = "#8a6a3f",
		tete = "#e8dcc2",
		coiffe = "imama_queue",
		chale = true,
		objet = "baton",
	},
	messager = {
		nom = { fr = "Courrier de Médine", en = "Courier from Medina" },
		voile = "visage",
		sceau = "#c8b48a",
		robe = "#5d6b58",
		tete = "#d9cfb8",
		coiffe = "imama",
	},
	chamelier = {
		nom = { fr = "Chamelier", en = "Camel driver" },
		voile = "visage",
		sceau = "#c8b48a",
		robe = "#7d6a50",
		tete = "#cfc3a8",
		coiffe = "keffieh",
	},
	bedouin = {
		nom = { fr = "Ancien des Kalb", en = "Elder of the Kalb" },
		voile = "visage",
		sceau = "#e6dcc4",
		robe = "#4f4a44",
		tete = "#e2d8c4",
		bordure = "#4a6f9a",
		coiffe = "keffieh",
		barbe = true,
		objet = "baton",
	},
} :: { [string]: { [string]: any } }

-- Où se tiennent les personnages : au camp (x, z, et le point qu'ils regardent), à la lisière
-- (après le conseil), puis le chemin de la tête de colonne vers la nuit. Mêmes coordonnées que le
-- monde (src/server/Monde.luau) : le feu est en (9, 8), la lumière en (0, -88).
Recit.CAMP = {
	khalid = { x = 4, z = 2, vers = { x = 9, z = 8 } },
	rafi = { x = 13, z = 2, vers = { x = 4, z = 2 } },
	qaqa = { x = 2, z = 8, vers = { x = 9, z = 8 } },
	dirar = { x = 15, z = 9, vers = { x = 9, z = 8 } },
	messager = { x = -5, z = 3, vers = { x = 4, z = 2 } },
	chamelier = { x = -25, z = -2, vers = { x = -30, z = -6 } },
	bedouin = { x = -10, z = -3, vers = { x = 0, z = 14 } },
} :: { [string]: { x: number, z: number, vers: { x: number, z: number } } }

Recit.LISIERE = {
	centre = { x = 0, z = -10 },
	rayon = 8, -- un témoin dans ce cercle, et le départ se joue
	places = {
		khalid = { x = 0, z = -14 },
		rafi = { x = 3.5, z = -15 },
		dirar = { x = -3.5, z = -15 },
		qaqa = { x = 7, z = -13 },
	},
} :: { [string]: any }

-- La tête de la colonne part devant, par la gauche de la ligne, et attend au-delà de la lumière,
-- tournée vers la colonne : pendant le combat, on la voit au loin, derrière les chimères.
Recit.CHEMIN_TETE = { { x = -22, z = -40 }, { x = -22, z = -84 } }
Recit.HALTE = {
	khalid = { x = -4, z = -97 },
	rafi = { x = -1, z = -99.5 },
	dirar = { x = -8, z = -99.5 },
	qaqa = { x = -11, z = -96 },
} :: { [string]: { x: number, z: number } }
-- Le Mirage dissipé, elle revient au-devant des témoins, là où il se tenait, et les regarde.
Recit.RETOUR = {
	khalid = { x = 0, z = -66 },
	rafi = { x = 3.5, z = -67.5 },
	dirar = { x = -3.5, z = -67.5 },
	qaqa = { x = 7, z = -65 },
} :: { [string]: { x: number, z: number } }
Recit.VITESSE_TETE = 9 -- au pas, studs par seconde
-- Le moment de la marche où l'on entend Dirâr parler de l'eau des rochers.
Recit.DUNES_Z = -18

-- Les objectifs du chapitre, tels que le jeu les écrit.
Recit.OBJECTIFS = {
	conseil = { fr = "Consulter Râfi' ibn 'Umayra, le guide", en = "Consult Rafi' ibn 'Umayra, the guide" },
	lisiere = { fr = "Mener l'armée à la lisière du désert", en = "Lead the army to the edge of the desert" },
	dunes = { fr = "S'enfoncer dans les dunes", en = "Go deep into the dunes" },
	mirage = { fr = "Dissiper le Mirage qui miroite aux rochers", en = "Dispel the Mirage shimmering by the rocks" },
} :: { [string]: Texte }

-- Où mène chaque quête, pour la mini-carte et la boussole : un personnage (qui), ou un point du sol.
Recit.CIBLES = {
	conseil = { qui = "rafi" },
	lisiere = { x = 0, z = -10 },
	dunes = { x = 0, z = -88 }, -- la lumière
	mirage = { x = 0, z = -60 }, -- les rochers, où surgissent les chimères
} :: { [string]: { qui: string?, x: number?, z: number? } }

-- La boussole des étoiles du jeu (D.STARS) : huit caps, chacun nommé par l'étoile qui s'y lève ou
-- s'y couche, de l'est dans le sens des aiguilles d'une montre. L'étoile vers laquelle mène la
-- quête s'allume. Noms en lettres latines seulement : pas d'écriture arabe avant l'essai de rendu.
-- Dans l'essai, -Z (la lumière, et au-delà le Shâm) est le nord-ouest : on marche vers le coucher
-- d'al-'Ayyûq.
Recit.ETOILES = {
	{ dir = { fr = "est", en = "east" }, nom = { fr = "Lever d'an-Nasr at-Tâ'ir", en = "Rising of an-Nasr at-Ta'ir" } },
	{ dir = { fr = "sud-est", en = "south-east" }, nom = { fr = "Lever d'al-'Aqrab", en = "Rising of al-'Aqrab" } },
	{ dir = { fr = "sud", en = "south" }, nom = { fr = "Suhayl", en = "Suhayl" } },
	{ dir = { fr = "sud-ouest", en = "south-west" }, nom = { fr = "Coucher d'al-'Aqrab", en = "Setting of al-'Aqrab" } },
	{ dir = { fr = "ouest", en = "west" }, nom = { fr = "Coucher d'an-Nasr at-Tâ'ir", en = "Setting of an-Nasr at-Ta'ir" } },
	{ dir = { fr = "nord-ouest", en = "north-west" }, nom = { fr = "Coucher d'al-'Ayyûq", en = "Setting of al-'Ayyuq" } },
	{ dir = { fr = "nord", en = "north" }, nom = { fr = "al-Jady", en = "al-Jady" } },
	{ dir = { fr = "nord-est", en = "north-east" }, nom = { fr = "Lever d'al-'Ayyûq", en = "Rising of al-'Ayyuq" } },
} :: { { dir: Texte, nom: Texte } }
-- Sans quête, la boussole dit ce que dit le jeu.
Recit.ETOILES_REPERE = { fr = "al-Jady au nord, Suhayl au sud", en = "al-Jady to the north, Suhayl to the south" } :: Texte
Recit.CAP_DEVANT = 315 -- le cap de -Z, en degrés (0 : nord, 90 : est)

-- Le codex : les feuillets du jeu que le chapitre donne à lire.
Recit.CODEX = {
	qaqa_bio = {
		categorie = { fr = "Biographie", en = "Biography" },
		titre = { fr = "Al-Qa'qâ' ibn 'Amr", en = "Al-Qa'qa' ibn 'Amr" },
		texte = {
			fr = "Al-Qa'qâ' ibn 'Amr at-Tamîmî (qu'Allah l'agrée), cavalier des Banû Tamîm. Abû Bakr l'envoie en renfort à Khâlid en Irak ; on rapporte qu'il dit de lui : « La voix d'al-Qa'qâ' dans l'armée vaut mieux que mille hommes. » Il suit Khâlid au Shâm, puis s'illustre à al-Qâdisiyya. L'essentiel de ce que l'on sait de lui vient des récits de Sayf ibn 'Umar, repris par at-Tabarî.",
			en = "Al-Qa'qa' ibn 'Amr al-Tamimi (may Allah be pleased with him), a horseman of the Banu Tamim. Abu Bakr sends him to reinforce Khalid in Iraq; it is reported that he said of him: “The voice of al-Qa'qa' in the army is better than a thousand men.” He follows Khalid to Sham, then distinguishes himself at al-Qadisiyya. Most of what is known about him comes from the accounts of Sayf ibn 'Umar, taken up by al-Tabari.",
		},
		source = { fr = "at-Tabarî, Târîkh (d'après Sayf ibn 'Umar) ; Ibn Hajar, al-Isâba", en = "al-Tabari, Tarikh (after Sayf ibn 'Umar); Ibn Hajar, al-Isaba" },
	},
	dirar_bio = {
		categorie = { fr = "Biographie", en = "Biography" },
		titre = { fr = "Dirâr ibn al-Azwar", en = "Dirar ibn al-Azwar" },
		texte = {
			fr = "Dirâr ibn al-Azwar al-Asadî (qu'Allah l'agrée), Compagnon, cavalier et poète des Banû Asad. Les récits de la conquête du Shâm en font l'un des plus hardis cavaliers de Khâlid. Beaucoup de ses exploits viennent du Futûh ash-Shâm attribué à al-Wâqidî, dont les historiens discutent la fiabilité ; les sources divergent aussi sur le lieu et la date de sa mort.",
			en = "Dirar ibn al-Azwar al-Asadi (may Allah be pleased with him), Companion, horseman and poet of the Banu Asad. The accounts of the conquest of Sham make him one of Khalid's boldest horsemen. Many of his exploits come from the Futuh al-Sham attributed to al-Waqidi, whose reliability historians debate; the sources also differ on the place and date of his death.",
		},
		source = { fr = "Ibn 'Abd al-Barr, al-Istî'âb ; Ibn Hajar, al-Isâba ; Futûh ash-Shâm (attribué à al-Wâqidî)", en = "Ibn 'Abd al-Barr, al-Isti'ab; Ibn Hajar, al-Isaba; Futuh al-Sham (attributed to al-Waqidi)" },
	},
	routes_desert = {
		categorie = { fr = "Lieu", en = "Place" },
		titre = { fr = "Les signes de l'eau", en = "The signs of water" },
		texte = {
			fr = "Ce que savent les gens du désert et qu'aucune carte ne dit. On marche de nuit et l'on se tait le jour. On abreuve les chameaux deux fois pour en faire des outres vivantes. L'eau cachée se trahit par un épineux ; mais les caravaniers coupent ces arbres pour leurs feux : c'est la souche qu'il faut chercher, et creuser à sa racine. À Suwâ, c'est ainsi que l'eau fut retrouvée.",
			en = "What the people of the desert know and no map says. One walks by night and keeps silent by day. The camels are watered twice to make living waterskins. Hidden water gives itself away by a thorn tree; but caravan men cut these trees for their fires: it is the stump one must look for, and dig at its root. At Suwa, this is how the water was found.",
		},
		source = { fr = "at-Tabarî, Târîkh (récit de la traversée) ; le feuillet lui-même est de fiction", en = "al-Tabari, Tarikh (account of the crossing); the page itself is fiction" },
	},
	idole_soif = {
		categorie = { fr = "Noosphère", en = "Noosphere" },
		titre = { fr = "Le Mirage et la Soif", en = "The Mirage and the Thirst" },
		texte = {
			fr = "Chimères du désespoir. Le Mirage naît quand toute une armée regarde la même eau qui n'existe pas ; la Soif, quand chacun compte en silence les gorgées qui restent. Ils ne tuent pas : ils persuadent de s'asseoir. On les brise par la patience et le courage, en continuant de marcher vers une source qu'on ne voit pas encore.",
			en = "Chimeras of despair. The Mirage is born when a whole army looks at the same water that does not exist; the Thirst, when each one silently counts the sips that remain. They do not kill: they persuade you to sit down. They are broken by patience and courage, by walking on toward a spring one cannot yet see.",
		},
	},
} :: { [string]: { [string]: Texte } }

-- Les scènes. Étapes :
--   { "titre", titre, sous }               la carte du chapitre, sous un arc
--   { "nar", texte }                        la voix du récit
--   { "dit", qui, texte, a? }               une réplique ; a : à qui elle s'adresse ("khalid")
--   { "citation", texte, source }           une citation sourcée, entière, sans musique
--   { "choix", question, options }          options : { texte = …, juste = true?, suite = { étapes } }
--   { "demander", question, options }       questions libres ; on revient jusqu'à prendre congé
--   { "codex", id }   { "son", nom }   { "objectif", id }
Recit.SCENES = {
	ouverture = {
		{ "titre", { fr = "La Traversée", en = "The Crossing" }, { fr = "An 13 de l'Hégire · Désert de la Samâwa", en = "Year 13 of the Hijra · The Samawa desert" } },
		{ "nar", { fr = "Al-Hîra est en paix, l'Euphrate est tenu. C'est alors qu'arrive une lettre de Médine : au Shâm, les armées musulmanes font face à la plus grande levée que Rome ait rassemblée.", en = "Al-Hira is at peace, the Euphrates is held. Then a letter arrives from Medina: in Sham, the Muslim armies face the greatest levy Rome has ever raised." } },
		{ "nar", { fr = "L'ordre est bref : laisser la moitié de l'armée en Irak, prendre l'autre, et rejoindre le Shâm au plus vite. Au puits de Qurâqir, Khâlid cherche un guide.", en = "The order is brief: leave half the army in Iraq, take the other half, and reach Sham as fast as possible. At the well of Quraqir, Khalid looks for a guide." } },
		{ "objectif", "conseil" },
	},

	-- Ce que disent les gens du camp quand on s'approche d'eux.
	rafi = {
		{ "dit", "rafi", { fr = "Cinq nuits, émir. Compte-les avec moi, et ne laisse personne compter l'eau à voix haute.", en = "Five nights, emir. Count them with me, and let no one count the water out loud." }, "khalid" },
	},
	qaqa = {
		{ "dit", "qaqa", { fr = "Les hommes sont prêts. Ils ne demandent pas où est l'eau : ils demandent où tu vas.", en = "The men are ready. They do not ask where the water is: they ask where you are going." }, "khalid" },
	},
	dirar = {
		{ "dit", "dirar", { fr = "Donne-moi l'avant-garde. Si le désert veut quelqu'un, qu'il commence par moi.", en = "Give me the vanguard. If the desert wants someone, let it start with me." }, "khalid" },
	},
	messager = {
		{ "dit", "messager", { fr = "Le Calife a écrit : la moitié des hommes reste avec al-Muthannâ ibn Hâritha pour tenir l'Irak. L'autre moitié est attendue au Shâm comme on attend la pluie.", en = "The Caliph has written: half the men stay with al-Muthanna ibn Haritha to hold Iraq. The other half is awaited in Sham the way one awaits rain." }, "khalid" },
	},
	chamelier = {
		{ "dit", "chamelier", { fr = "On les prive d'eau, puis on les abreuve deux fois, jusqu'à satiété. Ensuite on leur lie le museau. Leur ventre sera notre outre.", en = "We keep them from water, then we water them twice, until they are full. Then we tie their muzzles. Their bellies will be our waterskins." } },
	},
	bedouin = {
		{ "dit", "bedouin", { fr = "Qurâqir est la dernière eau de mon peuple. Au-delà, le vent efface les traces avant le matin.", en = "Quraqir is the last water of my people. Beyond it, the wind erases the tracks before morning." } },
		{ "demander", { fr = "Interroger l'ancien", en = "Question the elder" }, {
			{ texte = { fr = "Qui est Râfi' ?", en = "Who is Rafi'?" }, suite = {
				{ "dit", "bedouin", { fr = "Un homme des Tayy. Il a fait cette route une fois, enfant, avec son père. Une fois suffit à qui sait regarder.", en = "A man of the Tayy. He made this journey once, as a child, with his father. Once is enough for one who knows how to look." } },
			} },
			{ texte = { fr = "Qu'y a-t-il à Suwâ ?", en = "What is there at Suwa?" }, suite = {
				{ "dit", "bedouin", { fr = "Une eau des Bahrâ'. Et derrière elle, le Shâm, par une porte que les Romains ne gardent pas.", en = "A water of the Bahra'. And behind it, Sham, through a door the Romans do not guard." } },
			} },
			{ texte = { fr = "Comment reconnaît-on une eau cachée ?", en = "How do you recognise hidden water?" }, suite = {
				{ "dit", "bedouin", { fr = "À l'épineux qui boit dessus. Mais retiens ceci, que les guides oublient : les caravaniers coupent ces arbres pour leurs feux. Ne cherche pas l'arbre. Cherche la souche.", en = "By the thorn tree that drinks above it. But remember this, which guides forget: caravan men cut those trees for their fires. Do not look for the tree. Look for the stump." } },
				{ "codex", "routes_desert" },
			} },
		} },
	},

	-- Le conseil, auprès de Râfi' : l'objectif du camp.
	conseil = {
		{ "dit", "khalid", { fr = "On dit que tu connais un chemin vers le Shâm qui passe derrière les garnisons romaines.", en = "They say you know a road to Sham that passes behind the Roman garrisons." }, "rafi" },
		{ "dit", "rafi", { fr = "Je le connais. Mais tu ne le feras pas avec des chevaux et des bagages. Par Allah, le cavalier seul y craint pour sa vie. Cinq nuits pleines, sans une goutte d'eau.", en = "I know it. But you will not take it with horses and baggage. By Allah, even a lone rider fears for his life there. Five full nights, without a drop of water." }, "khalid" },
		{ "dit", "qaqa", { fr = "La route du nord est sûre, mais longue, et les forts romains la surveillent. Chaque jour perdu, nos frères du Shâm le paient.", en = "The northern road is safe, but long, and the Roman forts watch over it. Every day lost, our brothers in Sham pay for it." }, "khalid" },
		{ "choix", { fr = "Quelle route Khâlid ordonne-t-il ?", en = "Which road does Khalid order?" }, {
			{ texte = { fr = "La route des caravanes, par le nord : plus longue, mais l'eau y est certaine.", en = "The caravan road, through the north: longer, but water is certain there." }, suite = {
				{ "nar", { fr = "La chaîne vacille. Les transmetteurs rapportent que Khâlid voulut déboucher derrière les lignes romaines sans être retenu en chemin. La route sûre l'aurait fait arriver trop tard.", en = "The chain wavers. The transmitters report that Khalid wanted to come out behind the Roman lines without being held up on the way. The safe road would have brought him too late." } },
			} },
			{ texte = { fr = "Attendre à Qurâqir des outres et des renforts de Médine.", en = "Wait at Quraqir for waterskins and reinforcements from Medina." }, suite = {
				{ "nar", { fr = "La chaîne vacille. L'ordre d'Abû Bakr disait : au plus vite. Khâlid ne fit pas attendre ceux qui l'attendaient.", en = "The chain wavers. Abu Bakr's order said: as fast as possible. Khalid did not keep waiting those who were waiting for him." } },
			} },
			{ texte = { fr = "Couper droit par le désert : cinq nuits, et les chameaux pour outres.", en = "Cut straight through the desert: five nights, with the camels as waterskins." }, juste = true, suite = {
				{ "dit", "khalid", { fr = "Il le faut, Râfi'. J'ai reçu du Calife un ordre ferme. Dis ce qu'il faut faire, et ce sera fait.", en = "It must be done, Rafi'. I have received a firm order from the Caliph. Say what must be done, and it will be done." }, "rafi" },
			} },
		} },
		{ "dit", "rafi", { fr = "Alors que chacun emporte toute l'eau qu'il peut. Assoiffez vingt chameaux robustes, puis abreuvez-les deux fois. Chaque soir nous en sacrifierons : les hommes boiront aux outres, les chevaux boiront ce que les bêtes ont gardé.", en = "Then let each man carry all the water he can. Make twenty strong camels thirsty, then water them twice. Each evening we will slaughter some: the men will drink from the waterskins, the horses will drink what the beasts have kept." } },
		{ "dit", "dirar", { fr = "Je prends la tête, avec le guide.", en = "I will take the lead, with the guide." } },
		{ "codex", "qaqa_bio" },
		{ "codex", "dirar_bio" },
		{ "son", "duff" },
		{ "objectif", "lisiere" },
	},

	-- À la lisière : Khâlid parle à ses hommes, et la colonne part.
	depart = {
		{ "nar", { fr = "Les bêtes ont bu, les outres sont pleines. Devant les rangs, le sable n'a plus ni piste ni borne. Khâlid se retourne vers ses hommes.", en = "The beasts have drunk, the waterskins are full. Before the ranks, the sand has neither track nor marker. Khalid turns to his men." } },
		{ "citation", { fr = "Que votre voie ne se divise pas et que votre certitude ne faiblisse pas. Sachez que le secours vient à la mesure de l'intention, et la récompense à la mesure de ce que l'on espère d'Allah.", en = "Let your way not divide, and let your certainty not weaken. Know that help comes in the measure of intention, and reward in the measure of what one hopes from Allah." }, { fr = "Khâlid, au départ de Qurâqir — at-Tabarî, Târîkh", en = "Khalid, leaving Quraqir — al-Tabari, Tarikh" } },
		{ "dit", "rafi", { fr = "Nous marcherons de nuit. Le jour, on se tait et on garde sa salive.", en = "We will march by night. By day, we keep silent and save our breath." } },
		{ "objectif", "dunes" },
	},

	-- En marche, avant le Mirage.
	dunes = {
		{ "nar", { fr = "Deuxième nuit. Le sable boit les pas. Au bivouac, on sacrifie les premières bêtes ; les chevaux boivent, les hommes se partagent l'outre gorgée par gorgée.", en = "Second night. The sand drinks the footsteps. At the bivouac, the first beasts are slaughtered; the horses drink, the men share the waterskin sip by sip." } },
		{ "dit", "dirar", { fr = "Émir, l'arrière-garde voit de l'eau du côté des rochers. Un lac entier, disent-ils.", en = "Emir, the rearguard sees water over by the rocks. A whole lake, they say." }, "khalid" },
		{ "dit", "rafi", { fr = "Il n'y a pas d'eau avant Suwâ. Ce qu'ils voient, c'est le désert qui leur parle. Ne le laissez pas finir sa phrase.", en = "There is no water before Suwa. What they see is the desert speaking to them. Do not let it finish its sentence." } },
		{ "nar", { fr = "Dans la noosphère, la soif de toute une armée a pris forme : un lac qui n'existe pas, et qui appelle.", en = "In the noosphere, the thirst of a whole army has taken shape: a lake that does not exist, and that calls." } },
		{ "objectif", "mirage" },
	},

	-- Le Mirage dissipé.
	apres_mirage = {
		{ "nar", { fr = "L'eau se défait comme une étoffe qu'on déchire. Derrière, il n'y a que la pierre chaude — et la piste, de nouveau visible.", en = "The water comes apart like a cloth being torn. Behind it there is only hot stone — and the track, visible again." } },
		{ "dit", "qaqa", { fr = "Troisième nuit. Les hommes ne parlent plus. C'est bon signe : ils marchent.", en = "Third night. The men no longer speak. That is a good sign: they are walking." } },
		{ "codex", "idole_soif" },
	},
} :: { [string]: { Etape } }

-- Les personnages à qui l'on peut parler au camp (Khâlid écoute ; on l'entend au conseil).
Recit.PARLER = { "rafi", "qaqa", "dirar", "messager", "chamelier", "bedouin" }
Recit.RAYON_PAROLE = 8 -- en studs, comme la distance d'une invite Roblox

-- La scène que joue un personnage, selon la phase : au camp, Râfi' tient le conseil.
function Recit.sceneDe(id: string, phase: string?): string?
	if id == "rafi" and phase == "camp" then
		return "conseil"
	end
	if table.find(Recit.PARLER, id) then
		return id
	end
	return nil
end

-- Un texte dans la langue voulue, le français à défaut.
function Recit.texte(t: Texte?, langue: string): string
	if not t then
		return ""
	end
	return (t :: any)[langue] or t.fr
end

-- Le cap (rotation autour de Y, -Z vers l'avant comme CFrame.lookAt) pour regarder de (x, z) vers v.
function Recit.cap(x: number, z: number, v: { x: number, z: number }): number
	return math.atan2(-(v.x - x), -(v.z - z))
end

-- Le cap, en degrés (0 : nord, 90 : est), d'un pas (dx, dz) sur le sol de l'essai.
function Recit.capVers(dx: number, dz: number): number
	return (Recit.CAP_DEVANT + math.deg(math.atan2(dx, -dz))) % 360
end

-- Le rang (1 à 8) de l'étoile de la boussole vers laquelle va un pas (dx, dz).
function Recit.etoileVers(dx: number, dz: number): number
	return math.floor((Recit.capVers(dx, dz) - 90) / 45 + 0.5) % 8 + 1
end

-- Où se tient l'étoile de rang i sur le bord de la mini-carte, qui a -Z en haut : un angle en
-- radians, compté depuis le haut dans le sens des aiguilles d'une montre.
function Recit.angleEtoile(i: number): number
	return math.rad((90 + 45 * (i - 1) - Recit.CAP_DEVANT) % 360)
end

-- Toutes les étapes d'une scène, suites des choix comprises (pour les tests).
function Recit.toutesLesEtapes(scene: { Etape }): { Etape }
	local liste = {}
	local function parcourir(etapes: { Etape })
		for _, e in etapes do
			table.insert(liste, e)
			if e[1] == "choix" or e[1] == "demander" then
				for _, o in e[3] do
					parcourir(o.suite or {})
				end
			end
		end
	end
	parcourir(scene)
	return liste
end

return Recit
