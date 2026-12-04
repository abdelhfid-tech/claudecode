local Outils = require("./outils")
local Chimere = require("../src/shared/Chimere")

local test, egal, vrai, faux = Outils.test, Outils.egal, Outils.vrai, Outils.faux

Outils.section("Chimère")

test("le Murmure de soif reprend les données du jeu web", function()
	local m = Chimere.MURMURE_DE_SOIF
	egal(m.voiles, 1, "voiles")
	egal(m.teinte, 30, "teinte")
	egal(table.find(m.failles, "shajaa") ~= nil, true, "faille courage")
	egal(table.find(m.failles, "fer") ~= nil, true, "faille fer")
end)

test("un seul geste dévoile un murmure", function()
	local e = Chimere.nouvelle(Chimere.MURMURE_DE_SOIF, "m1")
	local r = Chimere.eclairer(e)
	egal(r.effet, "devoile")
	vrai(e.devoilee, "devoilee")
	egal(Chimere.eclairer(e).effet, "deja", "second geste")
end)

test("une chimère à deux voiles en perd un puis se dévoile", function()
	local mirage = { id = "mirage", voiles = 2, failles = { "sabr" }, teinte = 200 }
	local e = Chimere.nouvelle(mirage, "x")
	local r1 = Chimere.eclairer(e)
	egal(r1.effet, "voile_retire")
	egal(r1.restants, 1)
	egal(Chimere.eclairer(e).effet, "devoile")
end)

test("chaque témoin reçoit sa chimère, puis aide les autres", function()
	local etats = {
		Chimere.nouvelle(Chimere.MURMURE_DE_SOIF, "a"),
		Chimere.nouvelle(Chimere.MURMURE_DE_SOIF, "b"),
	}
	-- Dans Studio, les joueurs d'essai ont des identifiants négatifs : -1, -2.
	local pourA = Chimere.attribuer(etats, -1)
	local pourB = Chimere.attribuer(etats, -2)
	egal(pourA and pourA.id, "a", "premier témoin")
	egal(pourB and pourB.id, "b", "second témoin")
	local encoreA = Chimere.attribuer(etats, -1)
	egal(encoreA and encoreA.id, "a", "le premier garde la sienne")

	Chimere.eclairer(etats[1])
	local aide = Chimere.attribuer(etats, -1)
	egal(aide and aide.id, "b", "le premier aide le second")

	Chimere.eclairer(etats[2])
	egal(Chimere.attribuer(etats, -1), nil, "plus rien à éclairer")
	vrai(Chimere.toutesDevoilees(etats), "toutes dévoilées")
end)

test("sans chimère, rien n'est dévoilé", function()
	faux(Chimere.toutesDevoilees({}))
end)

test("une chimère par témoin, quatre au plus", function()
	egal(Chimere.nombrePour(0), 1)
	egal(Chimere.nombrePour(1), 1)
	egal(Chimere.nombrePour(3), 3)
	egal(Chimere.nombrePour(9), 4)
end)

return true
