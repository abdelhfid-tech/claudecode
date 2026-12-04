local Outils = require("./outils")
local Combat = require("../src/shared/Combat")

local test, egal, vrai, faux = Outils.test, Outils.egal, Outils.vrai, Outils.faux

Outils.section("Combat au tour par tour")

-- Les deux parties de référence ont été jouées par la copie du moteur qui tourne dans la démo
-- web (demo/index.html). Si l'une diffère, la démo et le jeu ne racontent plus le même combat.
local PARTIE_A = table.concat({
	"tour:h1 niyya:h1 frappe:h1>murmure1 coup:h1>murmure1=24/devoile",
	"tour:h2 niyya:h2 frappe:h2>murmure2 coup:h2>murmure2=25/devoile",
	"tour:h1 niyya:h1 frappe:h1>murmure1 coup:h1>murmure1=37 dissipee:murmure1",
	"tour:h2 niyya:h2 frappe:h2>murmure2 coup:h2>murmure2=38 dissipee:murmure2 vague:",
	"tour:mirage1 competence:mirage1>h1=17",
	"tour:h1 niyya:h1 frappe:h1>mirage1 coup:h1>mirage1=18",
	"tour:h2 niyya:h2 frappe:h2>mirage1 coup:h2>mirage1=21/ote",
	"tour:mirage1 competence:mirage1>h1=17",
	"tour:h1 niyya:h1 frappe:h1>mirage1 coup:h1>mirage1=20/devoile",
	"tour:h2 niyya:h2 frappe:h2>mirage1 coup:h2>mirage1=31 coup:h2>mirage1=33 coup:h2>mirage1=30",
	"tour:h1 niyya:h1 frappe:h1>mirage1 coup:h1>mirage1=30 coup:h1>mirage1=31 dissipee:mirage1 fin:",
}, " ")

local PARTIE_B = table.concat({
	"tour:h1 niyya:h1 frappe:h1>murmure1 coup:h1>murmure1=23/devoile",
	"tour:h1 niyya:h1 frappe:h1>murmure1 coup:h1>murmure1=36 dissipee:murmure1 vague:",
	"tour:mirage1 competence:mirage1>h1=16",
	"tour:h1 niyya:h1 frappe:h1>mirage1 coup:h1>mirage1=18",
	"tour:mirage1 competence:mirage1>h1=15",
	"tour:h1 niyya:h1 frappe:h1>mirage1 coup:h1>mirage1=18",
	"tour:mirage1 competence:mirage1>h1=14",
	"tour:h1 niyya:h1 frappe:h1>mirage1 coup:h1>mirage1=19",
	"tour:mirage1 competence:mirage1>h1=15",
	"tour:h1 niyya:h1 frappe:h1>mirage1 coup:h1>mirage1=20",
	"tour:mirage1 competence:mirage1>h1=15",
	"tour:h1 niyya:h1 frappe:h1>mirage1 coup:h1>mirage1=19",
	"tour:mirage1 competence:mirage1>h1=9 recul:h1",
	"tour:mirage1 competence:mirage1>h1=9 recul:h1",
	"tour:h1 niyya:h1 frappe:h1>mirage1 coup:h1>mirage1=19",
	"tour:mirage1 competence:mirage1>h1=9 assis:h1",
	"tour:h1 releve:h1",
	"tour:mirage1 competence:mirage1>h1=9 recul:h1",
	"tour:h1 niyya:h1 frappe:h1>mirage1 coup:h1>mirage1=19 dissipee:mirage1 fin:",
}, " ")

local function trace(ev: Combat.Evenement): string
	local s = ev.type .. ":" .. (ev.acteur or "")
	if ev.cible then
		s ..= ">" .. ev.cible
	end
	if ev.degats ~= nil then
		s ..= "=" .. tostring(ev.degats)
	end
	if ev.voile then
		s ..= "/" .. ev.voile
	end
	return s
end

-- Une façon de jouer qui ne dépend que de l'état : le fer d'abord, puis la lumière des vertus si
-- le fer ne suffit pas ; reprendre ce qui a trouvé la faille, et tout donner (Élan 3) sur une
-- chimère dévoilée.
local function malin(etat: Combat.Etat, id: string): Combat.Commande?
	local c = Combat.cibleParDefaut(etat, id)
	assert(c, "une cible")
	local h
	for _, x in etat.heros do
		if x.id == id then
			h = x
		end
	end
	local vertuConnue = false
	for _, v in Combat.VERTUS do
		if c.connues[v] then
			vertuConnue = true
		end
	end
	local action = if c.connues.fer then "fer" elseif vertuConnue then "vertu" else nil
	if c.devoilee then
		return Combat.commande(etat, id, action or "fer", c.id, 3)
	elseif action then
		return Combat.commande(etat, id, action, c.id, if h.niyya >= 4 then 1 else 0)
	end
	return Combat.commande(etat, id, if c.essayees.fer then "vertu" else "fer", c.id, 0)
end

local function ferSeul(etat: Combat.Etat, id: string): Combat.Commande?
	return Combat.commande(etat, id, "fer", nil, 0)
end

local function jouer(heros: { string }, graine: number, strategie): (string, Combat.Etat)
	local vague1 = {}
	for _ in heros do
		table.insert(vague1, "murmure")
	end
	local etat = Combat.nouveau(heros, { vague1, { "mirage" } }, graine)
	local lignes = {}
	local n = 0
	while not etat.fini and n < 200 do
		n += 1
		local tour = Combat.debutTour(etat)
		assert(tour)
		for _, ev in tour.evenements do
			table.insert(lignes, trace(ev))
		end
		if tour.choix then
			local cmd = strategie(etat, tour.acteur)
			assert(cmd, "commande refusée")
			for _, ev in Combat.agir(etat, tour.acteur, cmd) do
				table.insert(lignes, trace(ev))
			end
		end
	end
	return table.concat(lignes, " "), etat
end

test("le Murmure de soif et le Mirage reprennent les données du jeu web", function()
	local m = Combat.DEFINITIONS.murmure
	egal(m.voiles, 1, "voiles du murmure")
	egal(m.teinte, 30, "teinte du murmure")
	vrai(table.find(m.failles, "shajaa") and table.find(m.failles, "fer"), "failles du murmure")
	local g = Combat.DEFINITIONS.mirage
	egal(g.voiles, 2, "voiles du Mirage")
	egal(g.teinte, 190, "teinte du Mirage")
	egal(#g.failles, 3, "failles du Mirage")
	vrai(table.find(g.failles, "sabr") and table.find(g.failles, "shajaa") and table.find(g.failles, "ilm"))
	faux(table.find(g.failles, "fer"), "le fer ne suffit pas contre le Mirage")
end)

test("le hasard est celui de la démo, au chiffre près", function()
	local alea = Combat.alea(1)
	for _, attendu in { 48271, 182605794, 1291394886 } do
		egal(math.floor(alea() * 2147483647 + 0.5), attendu)
	end
end)

test("partie de référence à deux témoins : la même que dans la démo", function()
	local obtenu = jouer({ "h1", "h2" }, 2026, malin)
	egal(obtenu, PARTIE_A)
end)

test("partie de référence au fer seul : le témoin s'assied puis se relève", function()
	local obtenu = jouer({ "h1" }, 2, ferSeul)
	egal(obtenu, PARTIE_B)
end)

test("les témoins ont l'initiative : le premier tour est au premier arrivé", function()
	local etat = Combat.nouveau({ "h1", "h2" }, { { "murmure", "murmure" } }, 3)
	egal(table.concat(Combat.frise(etat, 6), " "), "h1 h2 murmure1 murmure2 h1 h2")
	local tour = Combat.debutTour(etat)
	assert(tour)
	egal(tour.acteur, "h1")
	vrai(tour.choix, "h1 choisit")
	egal(etat.heros[1].niyya, 1, "Niyya au premier tour")
end)

test("Frapper dévoile un murmure du premier coup (premier DÉVOILÉ avant 60 s)", function()
	local etat = Combat.nouveau({ "h1" }, { { "murmure" } }, 9)
	Combat.debutTour(etat)
	local cmd = Combat.commande(etat, "h1", "fer", nil, 0)
	assert(cmd)
	local ev = Combat.agir(etat, "h1", cmd)
	egal(ev[2].type, "coup")
	vrai(ev[2].faille, "faille")
	egal(ev[2].voile, "devoile")
	vrai(etat.chimeres[1].devoilee, "dévoilée")
end)

test("un coup hors faille ne retire aucun voile et se voit sur la chimère", function()
	local etat = Combat.nouveau({ "h1" }, { { "mirage" } }, 4)
	Combat.debutTour(etat) -- le Mirage a l'initiative
	Combat.debutTour(etat)
	local ev = Combat.agir(etat, "h1", Combat.commande(etat, "h1", "fer", nil, 0) :: any)
	egal(ev[1].element, "fer")
	faux(ev[2].faille, "le fer ne suffit pas contre le Mirage")
	egal(ev[2].voile, nil)
	egal(etat.chimeres[1].voiles, 2, "les voiles tiennent")
	local vue = Combat.vue(etat)
	egal(table.concat(vue.chimeres[1].essayees, ","), "fer")
	egal(table.concat(vue.chimeres[1].failles, ","), "?,?,?", "les failles restent cachées")
end)

test("une faille trouvée se montre, les autres restent cachées", function()
	local etat = Combat.nouveau({ "h1" }, { { "mirage" } }, 4)
	-- Le Mirage a l'initiative : il frappe d'abord.
	local t1 = Combat.debutTour(etat)
	assert(t1)
	egal(t1.acteur, "mirage1")
	egal(t1.evenements[2].type, "competence")
	Combat.debutTour(etat)
	local ev = Combat.agir(etat, "h1", Combat.commande(etat, "h1", "vertu", nil, 0) :: any)
	egal(ev[1].action, "vertu")
	vrai(table.find(Combat.VERTUS, ev[1].element), "la lumière a choisi une vertu")
	local montrees = 0
	for _, el in Combat.vue(etat).chimeres[1].failles do
		if el ~= "?" then
			montrees += 1
			egal(el, ev[1].element, "la faille montrée est la vertu invoquée")
		end
	end
	egal(montrees, 1, "une seule faille montrée")
	egal(etat.chimeres[1].voiles, 1, "un voile de moins")
end)

test("la lumière des vertus cherche la faille sans répéter ce qui a manqué", function()
	-- Une faille connue revient d'elle-même, sans tirage.
	local etat = Combat.nouveau({ "h1" }, { { "murmure" } }, 9)
	local c = etat.chimeres[1]
	c.connues.shajaa = true
	egal(Combat.choisirVertu(etat, c), "shajaa")
	-- Deux vertus déjà essayées en vain : il ne reste que la troisième.
	etat = Combat.nouveau({ "h1" }, { { "murmure" } }, 9)
	c = etat.chimeres[1]
	c.essayees.sabr = true
	c.essayees.ilm = true
	egal(Combat.choisirVertu(etat, c), "shajaa")
	-- Toutes essayées en vain (une chimère sans faille de vertu) : le hasard reprend les trois.
	c.essayees.shajaa = true
	vrai(table.find(Combat.VERTUS, Combat.choisirVertu(etat, c)), "une des trois")
	-- Sur un murmure (faille : Courage), la lumière trouve en trois essais au plus, quelle que soit
	-- la graine, et ne répète jamais une vertu qui a manqué.
	for graine = 1, 30 do
		local e = Combat.nouveau({ "h1" }, { { "murmure" } }, graine)
		local m = e.chimeres[1]
		local vues = {}
		local trouve = false
		for _ = 1, 3 do
			local v = Combat.choisirVertu(e, m)
			faux(vues[v], "graine " .. graine .. " : " .. v .. " répétée")
			vues[v] = true
			if v == "shajaa" then
				trouve = true
				break
			end
			m.essayees[v] = true
		end
		vrai(trouve, "graine " .. graine .. " : Courage trouvé")
	end
end)

test("Fuite : le témoin quitte le combat ; le dernier qui fuit l'arrête sans vainqueur", function()
	local etat = Combat.nouveau({ "h1", "h2" }, { { "murmure", "murmure" } }, 5)
	Combat.debutTour(etat)
	local cmd = Combat.commande(etat, "h1", "fuite", nil, 3)
	assert(cmd)
	egal(cmd.elan, 0, "pas d'Élan sur une Fuite")
	local ev = Combat.agir(etat, "h1", cmd)
	egal(#ev, 1)
	egal(ev[1].type, "fuite")
	egal(#etat.heros, 1)
	egal(etat.chimeres[1].vise, nil, "sa chimère reste aux autres")
	faux(etat.fini)
	local tour
	repeat
		tour = Combat.debutTour(etat)
		assert(tour)
	until tour.choix
	egal(tour.acteur, "h2")
	ev = Combat.agir(etat, "h2", Combat.commande(etat, "h2", "fuite", nil, 0) :: any)
	vrai(etat.fini, "plus personne : le combat s'arrête")
	egal(#etat.heros, 0)
	for _, e in ev do
		vrai(e.type ~= "fin", "pas de fin victorieuse")
	end
	egal(Combat.debutTour(etat), nil)
end)

test("la Garde divise les coups reçus par deux et donne de la Niyya", function()
	local sansGarde, avecGarde
	for _, garder in { false, true } do
		local etat = Combat.nouveau({ "h1" }, { { "murmure" } }, 11)
		Combat.debutTour(etat)
		-- Sans Garde, le témoin laisse passer son tour : le murmure le frappe avant qu'il rejoue.
		if garder then
			local ev = Combat.agir(etat, "h1", Combat.commande(etat, "h1", "garde", nil, 0) :: any)
			egal(ev[1].type, "garde")
			egal(etat.heros[1].niyya, 2, "Niyya +1 en Garde")
		end
		local recu
		repeat
			local tour = Combat.debutTour(etat)
			assert(tour)
			if tour.choix then
				Combat.agir(etat, "h1", Combat.commande(etat, "h1", "garde", nil, 0) :: any)
			end
			for _, e in tour.evenements do
				if e.type == "competence" then
					recu = e
				end
			end
		until recu
		if garder then
			avecGarde = recu.degats
			vrai(recu.garde, "coup reçu en Garde")
		else
			sansGarde = recu.degats
		end
	end
	vrai(avecGarde <= math.ceil(sansGarde * 0.5 * 1.2), "en Garde : " .. avecGarde .. " contre " .. sansGarde)
end)

test("l'Élan dépense la Niyya et frappe autant de fois en plus", function()
	local etat = Combat.nouveau({ "h1" }, { { "mirage" } }, 8)
	etat.heros[1].niyya = 4
	etat.chimeres[1].ct = 1000 -- le Mirage attendra
	Combat.debutTour(etat)
	egal(etat.heros[1].niyya, 5)
	local cmd = Combat.commande(etat, "h1", "vertu", nil, 9)
	assert(cmd)
	egal(cmd.elan, 3, "trois au plus")
	local ev = Combat.agir(etat, "h1", cmd)
	egal(ev[1].coups, 4)
	egal(etat.heros[1].niyya, 2)
	-- Toutes les vertus sont des failles du Mirage. Deux voiles, deux coups sur la faille :
	-- DÉVOILÉ au second, puis deux coups à 150 %, tous de la même vertu.
	egal(ev[2].voile, "ote")
	egal(ev[3].voile, "devoile")
	vrai(ev[4].degats > ev[2].degats, "plus fort sur une chimère dévoilée")
	egal(ev[4].element, ev[1].element, "la même vertu à chaque coup")
end)

test("une commande hors de son tour ou mal formée est refusée", function()
	local etat = Combat.nouveau({ "h1", "h2" }, { { "murmure", "murmure" } }, 5)
	Combat.debutTour(etat)
	egal(Combat.commande(etat, "h2", "fer", nil, 0), nil, "pas son tour")
	egal(Combat.commande(etat, "h1", "frapper", nil, 0), nil, "action inconnue")
	egal(Combat.commande(etat, "h1", "shajaa", nil, 0), nil, "une vertu passe par la lumière, pas par son nom")
	egal(Combat.commande(etat, "h1", "fer", "murmure9", 0), nil, "cible absente")
	egal(Combat.commande(etat, "h1", 42, nil, 0), nil, "action qui n'est pas un texte")
	local cmd = Combat.commande(etat, "h1", "fer", "murmure2", 0 / 0)
	assert(cmd)
	egal(cmd.cible, "murmure2", "on peut aider un compagnon")
	egal(cmd.elan, 0, "Élan invalide ramené à 0")
	local garde = Combat.commande(etat, "h1", "garde", nil, 1)
	assert(garde)
	egal(garde.elan, 0, "pas d'Élan sur une Garde")
end)

test("dévoilée, la chimère perd du temps puis remet ses voiles", function()
	local etat = Combat.nouveau({ "h1" }, { { "mirage" } }, 6)
	etat.chimeres[1].ct = 50
	Combat.debutTour(etat)
	Combat.agir(etat, "h1", Combat.commande(etat, "h1", "vertu", nil, 1) :: any)
	vrai(etat.chimeres[1].devoilee, "dévoilée")
	-- Le témoin rejoue avant elle.
	egal(Combat.frise(etat, 1)[1], "h1")
	local tour
	repeat
		tour = Combat.debutTour(etat)
		assert(tour)
		if tour.choix then
			Combat.agir(etat, "h1", Combat.commande(etat, "h1", "garde", nil, 0) :: any)
		end
	until tour.acteur == "mirage1"
	egal(tour.evenements[2].type, "revoile")
	egal(etat.chimeres[1].voiles, 2)
	faux(etat.chimeres[1].devoilee)
end)

test("la frise annonce les tours tels qu'ils viennent", function()
	local etat = Combat.nouveau({ "h1", "h2", "h3" }, { { "murmure", "murmure", "murmure" } }, 12)
	local annonce = Combat.frise(etat, 6)
	for i = 1, 6 do
		local tour = Combat.debutTour(etat)
		assert(tour)
		egal(tour.acteur, annonce[i], "tour " .. i)
		if tour.choix then
			Combat.agir(etat, tour.acteur, Combat.commande(etat, tour.acteur, "garde", nil, 0) :: any)
		end
	end
end)

test("la Constance du Mirage suit le nombre de témoins", function()
	for n, attendu in { 126, 192, 300, 390 } do
		local heros = {}
		for i = 1, n do
			table.insert(heros, "h" .. i)
		end
		egal(Combat.nouveau(heros, { { "mirage" } }, 1).chimeres[1].constance, attendu, n .. " témoin(s)")
	end
end)

test("un témoin qui part laisse sa chimère aux autres", function()
	local etat = Combat.nouveau({ "h1", "h2" }, { { "murmure", "murmure" } }, 7)
	Combat.retirerHeros(etat, "h1")
	egal(etat.chimeres[1].vise, nil)
	local c = Combat.cibleParDefaut(etat, "h2")
	egal(c and c.id, "murmure2", "h2 garde la sienne d'abord")
	faux(etat.fini)
	Combat.retirerHeros(etat, "h2")
	vrai(etat.fini, "plus personne : le combat s'arrête")
end)

test("le temps d'un DÉVOILÉ s'ajoute à celui du coup", function()
	local durees = { tour = 0.3, coup = 0.5, devoile = 1 }
	egal(Combat.duree({ { type = "tour" }, { type = "coup", voile = "devoile" }, { type = "inconnu" } }, durees), 1.8)
	egal(Combat.duree({}, durees), 0)
end)

test("chaque combat se termine, personne ne tombe, quelle que soit la façon de jouer", function()
	for n = 1, 4 do
		for graine = 1, 40 do
			local hasard = Combat.alea(graine + 1000)
			local heros = {}
			for i = 1, n do
				table.insert(heros, "h" .. i)
			end
			local _, etat = jouer(heros, graine, function(e, id)
				-- Sans la Fuite : on veut voir chaque combat aller à son terme.
				local action = Combat.ACTIONS[math.floor(hasard() * 3) + 1]
				return Combat.commande(e, id, action, nil, math.floor(hasard() * 4))
			end)
			vrai(etat.fini, n .. " témoin(s), graine " .. graine .. " : combat sans fin")
			for _, h in etat.heros do
				vrai(h.constance >= 0, "Constance négative")
			end
		end
	end
end)

return true
