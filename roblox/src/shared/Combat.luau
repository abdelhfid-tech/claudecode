--!strict
-- Le combat au tour par tour, repris du moteur de bataille du jeu web ISNAD 2.50 et ramené à
-- l'essai. Module pur, testable hors de Studio (tests/test_combat.luau). Le serveur le fait
-- tourner ; les clients ne reçoivent que les événements et une vue sans les failles cachées.
-- La démo web en garde une copie conforme (mêmes nombres, même hasard, mêmes événements).
--
-- Ce qui vient du jeu web :
--   - chaque chimère a des voiles et des failles cachées ; un coup sur une faille retire un voile
--     et frappe 30 % plus fort ; quand le dernier voile tombe : DÉVOILÉ. La chimère perd du temps,
--     prend 50 % de plus à chaque coup, puis passe son tour suivant à remettre ses voiles ;
--   - la Niyya : +1 au début de chaque tour, +1 en Garde, 5 au plus ; on en dépense jusqu'à 3
--     sur un coup pour frapper autant de fois en plus (l'Élan) ;
--   - la Garde : coups reçus divisés par deux jusqu'au tour suivant ;
--   - la frise : l'ordre des prochains tours, d'après la vitesse de chacun ;
--   - on ne frappe jamais un homme : les coups ne visent que des chimères.
-- Ce qui change pour l'essai : personne ne tombe. À zéro de Constance, le témoin s'assied, perd
-- son prochain tour et se relève avec 40 % de sa Constance. Il n'y a pas de défaite. Quatre
-- commandes seulement : Frapper, Vertus (une lumière qui choisit la vertu), Garde et Fuite.

local Combat = {}

-- Les quatre commandes du témoin : Frapper (le fer), Vertus, Garde, Fuite.
-- Vertus : le témoin invoque une lumière, et c'est elle qui choisit la vertu (Courage, Patience
-- ou Savoir ; voir Combat.choisirVertu). Le fer pèse sur la Force ; les vertus pèsent sur l'Esprit
-- et frappent un peu moins fort, comme Éclairer dans le jeu web.
Combat.VERTUS = { "shajaa", "sabr", "ilm" }
Combat.COUPS = { "fer", "shajaa", "sabr", "ilm" } -- tout ce qui peut toucher une chimère
Combat.PUISSANCE = { fer = 1.0, shajaa = 0.9, sabr = 0.9, ilm = 0.9 } :: { [string]: number }
Combat.ACTIONS = { "fer", "vertu", "garde", "fuite" }

Combat.HEROS = { constance = 100, force = 10, esprit = 10, garde = 10, vitesse = 10 }
Combat.NIYYA_MAX = 5
Combat.ELAN_MAX = 3
Combat.FAILLE = 1.3
Combat.DEVOILE = 1.5
Combat.GARDE = 0.5
Combat.RETARD_DEVOILE = 400
Combat.RECUL = 0.3
Combat.RELEVE = 0.4
Combat.FRISE = 6

export type Competence = {
	id: string,
	nom: string, -- clé de Textes
	puissance: number,
	poids: number,
	recul: boolean,
}

export type Definition = {
	id: string,
	nom: string,
	replique: string,
	voiles: number,
	failles: { string },
	constance: number,
	force: number,
	garde: number,
	vitesse: number,
	teinte: number, -- de 0 à 360, comme dans le jeu web
	sbire: boolean, -- une par témoin, qui vise ce témoin
	echelle: boolean, -- Constance et Force suivent le nombre de témoins
	initiative: boolean, -- agit dès son entrée, avant les témoins
	competences: { Competence },
}

-- Saga Khâlid, jeu web : Murmure de soif et Mirage. Le jeu web s'arrête à trois héros ; à quatre
-- témoins, la Constance du Mirage passe à 130 %.
Combat.DEFINITIONS = {
	murmure = {
		id = "murmure",
		nom = "nom_murmure",
		replique = "replique_murmure",
		voiles = 1,
		failles = { "shajaa", "fer" },
		constance = 44,
		force = 7,
		garde = 6,
		vitesse = 8,
		teinte = 30,
		sbire = true,
		echelle = false,
		initiative = false,
		competences = {
			{ id = "gorge", nom = "nom_gorge", puissance = 0.9, poids = 1, recul = false },
		},
	},
	mirage = {
		id = "mirage",
		nom = "nom_mirage",
		replique = "replique_mirage",
		voiles = 2,
		failles = { "sabr", "shajaa", "ilm" },
		constance = 300,
		force = 11,
		garde = 10,
		vitesse = 10,
		teinte = 190,
		sbire = false,
		echelle = true,
		initiative = true,
		competences = {
			{ id = "eau", nom = "nom_eau", puissance = 1.0, poids = 2, recul = false },
			{ id = "loin", nom = "nom_loin", puissance = 0.6, poids = 2, recul = true },
		},
	},
} :: { [string]: Definition }

export type Heros = {
	camp: string,
	id: string,
	constance: number,
	max: number,
	force: number,
	esprit: number,
	garde: number,
	vitesse: number,
	niyya: number,
	enGarde: boolean,
	assis: boolean,
	ct: number,
}

export type Chimere = {
	camp: string,
	id: string,
	def: string,
	constance: number,
	max: number,
	force: number,
	garde: number,
	vitesse: number,
	voiles: number,
	voilesMax: number,
	devoilee: boolean,
	dissipee: boolean,
	connues: { [string]: boolean },
	essayees: { [string]: boolean },
	vise: string?,
	ct: number,
}

-- Un acteur de la frise : témoin ou chimère (ils partagent camp, id, vitesse et ct).
type Acteur = { camp: string, id: string, vitesse: number, ct: number }

export type Etat = {
	heros: { Heros },
	chimeres: { Chimere },
	vagues: { { string } },
	vague: number, -- de 1 à #vagues
	alea: () -> number,
	tour: number,
	actif: string?,
	fini: boolean,
}

-- Un événement, pour les clients : type, puis les champs propres à ce type.
export type Evenement = { [string]: any }

export type Commande = { action: string, cible: string?, elan: number }

export type Tour = { acteur: string, evenements: { Evenement }, choix: boolean }

local function arrondi(x: number): number
	return math.floor(x + 0.5)
end

local function periode(a: { vitesse: number }): number
	return 1000 / a.vitesse
end

-- Le hasard du combat : générateur de Park et Miller. Le même dans la démo, au chiffre près.
function Combat.alea(graine: number): () -> number
	local s = math.floor(math.abs(graine)) % 2147483647
	if s == 0 then
		s = 1
	end
	return function(): number
		s = (s * 48271) % 2147483647
		return s / 2147483647
	end
end

local function entrerVague(etat: Etat, n: number)
	etat.vague = n
	etat.chimeres = {}
	local nb = #etat.heros
	for i, defId in etat.vagues[n] do
		local d = Combat.DEFINITIONS[defId]
		local kc, kf = 1, 1
		if d.echelle then
			kc = if nb >= 4 then 1.3 elseif nb == 3 then 1 elseif nb == 2 then 0.64 else 0.42
			kf = if nb >= 3 then 1 elseif nb == 2 then 0.84 else 0.72
		end
		local constance = arrondi(d.constance * kc)
		local vise: string? = nil
		if d.sbire and etat.heros[i] then
			vise = etat.heros[i].id
		end
		table.insert(etat.chimeres, {
			camp = "chimere",
			id = defId .. tostring(i),
			def = defId,
			constance = constance,
			max = constance,
			force = d.force * kf,
			garde = d.garde,
			vitesse = d.vitesse,
			voiles = d.voiles,
			voilesMax = d.voiles,
			devoilee = false,
			dissipee = false,
			connues = {},
			essayees = {},
			vise = vise,
			ct = if d.initiative then 0 else periode(d), -- le Mirage surgit et frappe aussitôt
		})
	end
end

-- heros : les identifiants des témoins, dans l'ordre d'arrivée. vagues : les chimères de chaque
-- vague, par identifiant de définition. graine : le hasard du combat.
function Combat.nouveau(heros: { string }, vagues: { { string } }, graine: number): Etat
	local etat: Etat = {
		heros = {},
		chimeres = {},
		vagues = vagues,
		vague = 1,
		alea = Combat.alea(graine),
		tour = 0,
		actif = nil,
		fini = false,
	}
	local b = Combat.HEROS
	for i, id in heros do
		table.insert(etat.heros, {
			camp = "heros",
			id = id,
			constance = b.constance,
			max = b.constance,
			force = b.force,
			esprit = b.esprit,
			garde = b.garde,
			vitesse = b.vitesse,
			niyya = 0,
			enGarde = false,
			assis = false,
			-- Les témoins ont l'initiative, dans l'ordre d'arrivée.
			ct = periode(b) * (0.5 + 0.1 * (i - 1)),
		})
	end
	entrerVague(etat, 1)
	return etat
end

function Combat.vivantes(etat: Etat): { Chimere }
	local liste = {}
	for _, c in etat.chimeres do
		if not c.dissipee then
			table.insert(liste, c)
		end
	end
	return liste
end

-- Tous ceux qui agissent encore ; à égalité de temps, les témoins d'abord.
local function acteurs(etat: Etat): { Acteur }
	local liste: { Acteur } = {}
	for _, h in etat.heros do
		table.insert(liste, h :: any)
	end
	for _, c in Combat.vivantes(etat) do
		table.insert(liste, c :: any)
	end
	return liste
end

local function trouverHeros(etat: Etat, id: string): Heros?
	for _, h in etat.heros do
		if h.id == id then
			return h
		end
	end
	return nil
end

local function trouverVivante(etat: Etat, id: string): Chimere?
	for _, c in etat.chimeres do
		if c.id == id and not c.dissipee then
			return c
		end
	end
	return nil
end

-- Le prochain à agir : celui dont le temps est le plus court.
local function suivant<T>(liste: { T }, temps: (T) -> number): T
	local a = liste[1]
	for _, x in liste do
		if temps(x) < temps(a) then
			a = x
		end
	end
	return a
end

-- Les prochains tours, pour la frise (sans toucher au combat).
function Combat.frise(etat: Etat, n: number): { string }
	type Marque = { id: string, ct: number, p: number }
	local liste: { Marque } = {}
	for _, a in acteurs(etat) do
		table.insert(liste, { id = a.id, ct = a.ct, p = periode(a) })
	end
	local ordre = {}
	while #ordre < n and #liste > 0 do
		local a = suivant(liste, function(m: Marque)
			return m.ct
		end)
		table.insert(ordre, a.id)
		a.ct += a.p
	end
	return ordre
end

-- La chimère que vise un témoin s'il n'a rien choisi : la sienne, sinon la plus avancée.
function Combat.cibleParDefaut(etat: Etat, herosId: string): Chimere?
	local vivantes = Combat.vivantes(etat)
	for _, c in vivantes do
		if c.vise == herosId then
			return c
		end
	end
	local meilleure: Chimere? = nil
	for _, c in vivantes do
		if
			meilleure == nil
			or c.voiles < meilleure.voiles
			or (c.voiles == meilleure.voiles and c.constance < meilleure.constance)
		then
			meilleure = c
		end
	end
	return meilleure
end

local function agirChimere(etat: Etat, c: Chimere, ev: { Evenement })
	local d = Combat.DEFINITIONS[c.def]
	local debout: { Heros } = {}
	for _, h in etat.heros do
		if not h.assis then
			table.insert(debout, h)
		end
	end
	if #debout == 0 then
		table.insert(ev, { type = "attend", acteur = c.id })
		return
	end

	local total = 0
	for _, k in d.competences do
		total += k.poids
	end
	local r = etat.alea() * total
	local sk = d.competences[1]
	for _, k in d.competences do
		r -= k.poids
		if r <= 0 then
			sk = k
			break
		end
	end

	local cible: Heros? = nil
	for _, h in debout do
		if h.id == c.vise then
			cible = h
			break
		end
	end
	if cible == nil then
		cible = debout[math.min(#debout, math.floor(etat.alea() * #debout) + 1)]
	end
	assert(cible)

	local degats = c.force * sk.puissance * 2.2 * (50 / (50 + cible.garde)) * (0.92 + etat.alea() * 0.16)
	if cible.enGarde then
		degats *= Combat.GARDE
	end
	degats = math.max(1, arrondi(degats))
	cible.constance = math.max(0, cible.constance - degats)
	table.insert(ev, {
		type = "competence",
		acteur = c.id,
		cible = cible.id,
		competence = sk.id,
		nom = sk.nom,
		degats = degats,
		constance = cible.constance,
		garde = cible.enGarde,
	})
	if cible.constance <= 0 then
		-- Personne ne tombe : le témoin s'assied et perd son prochain tour, puis se relève.
		cible.assis = true
		table.insert(ev, { type = "assis", acteur = cible.id })
	elseif sk.recul then
		cible.ct += Combat.RECUL * periode(cible) * (if cible.enGarde then Combat.GARDE else 1)
		table.insert(ev, { type = "recul", acteur = cible.id })
	end
end

-- Le début d'un tour. choix vaut vrai si un témoin doit choisir : on attend alors Combat.agir.
function Combat.debutTour(etat: Etat): Tour?
	if etat.fini then
		return nil
	end
	local liste = acteurs(etat)
	local a = suivant(liste, function(x: Acteur)
		return x.ct
	end)
	local dt = a.ct
	for _, x in liste do
		x.ct -= dt
	end
	etat.tour += 1
	etat.actif = a.id
	a.ct = periode(a)
	local ev: { Evenement } = { { type = "tour", acteur = a.id } }

	if a.camp == "chimere" then
		local c = (a :: any) :: Chimere
		if c.devoilee then
			-- Dévoilée, elle passe son tour à remettre ses voiles.
			c.devoilee = false
			c.voiles = c.voilesMax
			table.insert(ev, { type = "revoile", acteur = c.id, voiles = c.voiles })
		else
			agirChimere(etat, c, ev)
		end
		return { acteur = a.id, evenements = ev, choix = false }
	end

	local h = (a :: any) :: Heros
	h.enGarde = false -- la Garde tient jusqu'au tour suivant de celui qui l'a prise
	if h.assis then
		h.assis = false
		h.constance = arrondi(h.max * Combat.RELEVE)
		table.insert(ev, { type = "releve", acteur = h.id, constance = h.constance })
		return { acteur = h.id, evenements = ev, choix = false }
	end
	h.niyya = math.min(Combat.NIYYA_MAX, h.niyya + 1)
	table.insert(ev, { type = "niyya", acteur = h.id, niyya = h.niyya })
	return { acteur = h.id, evenements = ev, choix = true }
end

-- Ce que le témoin a choisi, nettoyé ; nil si le choix n'est pas recevable (ce n'est pas son
-- tour, action inconnue, cible absente…). Le serveur ne fait confiance qu'à ce qui sort d'ici.
function Combat.commande(etat: Etat, herosId: string, action: any, cible: any, elan: any): Commande?
	if etat.fini or etat.actif ~= herosId then
		return nil
	end
	local h = trouverHeros(etat, herosId)
	if h == nil or type(action) ~= "string" or table.find(Combat.ACTIONS, action) == nil then
		return nil
	end
	local idCible: string? = nil
	if type(cible) == "string" then
		local c = trouverVivante(etat, cible)
		if c == nil then
			return nil
		end
		idCible = c.id
	end
	local n = 0
	if type(elan) == "number" and elan == elan then
		n = math.floor(elan)
	end
	n = math.max(0, math.min(n, Combat.ELAN_MAX, h.niyya))
	if action == "garde" or action == "fuite" then
		n = 0
	end
	return { action = action, cible = idCible, elan = n }
end

local function verifier(etat: Etat, ev: { Evenement })
	if #Combat.vivantes(etat) > 0 then
		return
	end
	if etat.vague < #etat.vagues then
		entrerVague(etat, etat.vague + 1)
		local ids = {}
		for _, c in etat.chimeres do
			table.insert(ids, c.id)
		end
		table.insert(ev, { type = "vague", vague = etat.vague, chimeres = ids })
	else
		etat.fini = true
		table.insert(ev, { type = "fin" })
	end
end

local function coup(etat: Etat, a: Heros, t: Chimere, element: string, rang: number, ev: { Evenement })
	local d = Combat.DEFINITIONS[t.def]
	local stat = if element == "fer" then a.force else a.esprit
	local faille = table.find(d.failles, element) ~= nil
	local degats = stat * Combat.PUISSANCE[element] * 2.2 * (50 / (50 + t.garde)) * (0.92 + etat.alea() * 0.16)
	if faille then
		degats *= Combat.FAILLE
	end
	if t.devoilee then
		degats *= Combat.DEVOILE
	end
	degats = math.max(1, arrondi(degats))
	t.constance = math.max(0, t.constance - degats)

	local voile: string? = nil
	if faille then
		t.connues[element] = true
		if not t.devoilee then
			t.voiles -= 1
			if t.voiles <= 0 then
				t.voiles = 0
				t.devoilee = true
				t.ct += Combat.RETARD_DEVOILE
				voile = "devoile"
			else
				voile = "ote"
			end
		end
	else
		t.essayees[element] = true
	end
	table.insert(ev, {
		type = "coup",
		acteur = a.id,
		cible = t.id,
		element = element,
		rang = rang,
		degats = degats,
		faille = faille,
		voile = voile,
		constance = t.constance,
		voiles = t.voiles,
	})
	if t.constance <= 0 then
		t.dissipee = true
		table.insert(ev, { type = "dissipee", acteur = t.id, par = a.id })
	end
end

-- La lumière cherche la faille : une vertu déjà connue comme faille de la cible revient d'elle-même
-- (au hasard s'il y en a plusieurs) ; sinon le hasard choisit parmi les vertus pas encore
-- essayées sur elle ; si toutes l'ont été, parmi les trois. Un seul tirage, et seulement s'il
-- reste un choix : c'est le premier tirage du tour, avant ceux des dégâts.
function Combat.choisirVertu(etat: Etat, t: Chimere): string
	local choix = {}
	for _, v in Combat.VERTUS do
		if t.connues[v] then
			table.insert(choix, v)
		end
	end
	if #choix == 0 then
		for _, v in Combat.VERTUS do
			if not t.essayees[v] then
				table.insert(choix, v)
			end
		end
	end
	if #choix == 0 then
		choix = table.clone(Combat.VERTUS)
	end
	if #choix == 1 then
		return choix[1]
	end
	return choix[math.min(#choix, math.floor(etat.alea() * #choix) + 1)]
end

-- Le témoin agit, d'après une commande sortie de Combat.commande.
function Combat.agir(etat: Etat, herosId: string, cmd: Commande): { Evenement }
	local h = trouverHeros(etat, herosId)
	local ev: { Evenement } = {}
	if h == nil then
		return ev
	end
	if cmd.action == "garde" then
		h.enGarde = true
		h.niyya = math.min(Combat.NIYYA_MAX, h.niyya + 1)
		table.insert(ev, { type = "garde", acteur = h.id, niyya = h.niyya })
		return ev
	end
	if cmd.action == "fuite" then
		-- Le témoin quitte le combat. S'il était le dernier, le combat s'arrête sans vainqueur.
		table.insert(ev, { type = "fuite", acteur = h.id })
		Combat.retirerHeros(etat, h.id)
		return ev
	end

	local cible: Chimere? = nil
	if cmd.cible then
		cible = trouverVivante(etat, cmd.cible)
	end
	if cible == nil then
		cible = Combat.cibleParDefaut(etat, h.id)
	end
	if cible == nil then
		return ev
	end
	local element = if cmd.action == "vertu" then Combat.choisirVertu(etat, cible) else "fer"
	local elan = math.max(0, math.min(cmd.elan, Combat.ELAN_MAX, h.niyya))
	h.niyya -= elan
	table.insert(ev, {
		type = "frappe",
		acteur = h.id,
		cible = cible.id,
		action = cmd.action,
		element = element,
		coups = 1 + elan,
		niyya = h.niyya,
	})
	for rang = 1, 1 + elan do
		if cible.dissipee then
			break
		end
		coup(etat, h, cible, element, rang, ev)
	end
	verifier(etat, ev)
	return ev
end

-- Le temps de jouer ces événements à l'écran (Config.DUREES) : le serveur attend autant avant
-- la suite, le client prend autant pour les montrer.
function Combat.duree(evenements: { Evenement }, durees: { [string]: number }): number
	local total = 0
	for _, ev in evenements do
		total += durees[ev.type] or 0
		if ev.type == "coup" and ev.voile == "devoile" then
			total += durees.devoile or 0
		end
	end
	return total
end

-- Un témoin fuit ou quitte la caravane en plein combat : sa chimère reste, les autres s'en
-- chargent. Plus personne : le combat s'arrête (sans événement « fin » : personne n'a gagné).
function Combat.retirerHeros(etat: Etat, herosId: string)
	for i = #etat.heros, 1, -1 do
		if etat.heros[i].id == herosId then
			table.remove(etat.heros, i)
		end
	end
	for _, c in etat.chimeres do
		if c.vise == herosId then
			c.vise = nil
		end
	end
	if #etat.heros == 0 then
		etat.fini = true
	end
end

-- Ce que voient les joueurs : rien des failles qu'ils n'ont pas encore trouvées.
function Combat.vue(etat: Etat): { [string]: any }
	local heros = {}
	for _, h in etat.heros do
		table.insert(heros, {
			id = h.id,
			constance = h.constance,
			max = h.max,
			niyya = h.niyya,
			enGarde = h.enGarde,
			assis = h.assis,
		})
	end
	local chimeres = {}
	for _, c in etat.chimeres do
		local failles = {}
		for _, element in Combat.DEFINITIONS[c.def].failles do
			table.insert(failles, if c.connues[element] then element else "?")
		end
		local essayees = {}
		for _, element in Combat.COUPS do
			if c.essayees[element] then
				table.insert(essayees, element)
			end
		end
		table.insert(chimeres, {
			id = c.id,
			def = c.def,
			constance = c.constance,
			max = c.max,
			voiles = c.voiles,
			voilesMax = c.voilesMax,
			devoilee = c.devoilee,
			dissipee = c.dissipee,
			vise = c.vise, -- le témoin dont c'est la chimère (les murmures), sinon rien
			failles = failles,
			essayees = essayees,
		})
	end
	return {
		vague = etat.vague,
		tour = etat.tour,
		actif = etat.actif,
		fini = etat.fini,
		heros = heros,
		chimeres = chimeres,
		frise = Combat.frise(etat, Combat.FRISE),
	}
end

return Combat
