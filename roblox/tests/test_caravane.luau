local Outils = require("./outils")
local Caravane = require("../src/shared/Caravane")

local test, egal, vrai, faux = Outils.test, Outils.egal, Outils.vrai, Outils.faux

Outils.section("Caravane")

test("un code encodé se relit à l'identique", function()
	local code = "a1B2-c3_d4"
	egal(Caravane.decoder(Caravane.encoder(code)), code)
end)

test("l'invitation porte le préfixe isnad1:", function()
	egal(Caravane.encoder("abc"), "isnad1:abc")
end)

test("des données étrangères ou abîmées sont ignorées", function()
	egal(Caravane.decoder(nil), nil, "nil")
	egal(Caravane.decoder(42), nil, "nombre")
	egal(Caravane.decoder(""), nil, "vide")
	egal(Caravane.decoder("autrejeu:abc"), nil, "autre préfixe")
	egal(Caravane.decoder("isnad1:"), nil, "code vide")
	egal(Caravane.decoder("isnad1:abc def"), nil, "espace")
	egal(Caravane.decoder("isnad1:" .. string.rep("a", 191)), nil, "trop long")
end)

test("on refuse d'encoder un code invalide", function()
	local ok = pcall(Caravane.encoder, "pas valide")
	faux(ok, "encoder un code avec espace")
end)

test("dans Studio, on joue sur place", function()
	local d = Caravane.decider({ enStudio = true, serveurReserve = false, donneesLancement = "isnad1:abc" })
	egal(d.action, "jouer")
end)

test("dans un serveur réservé, on joue, même avec une invitation", function()
	local d = Caravane.decider({ enStudio = false, serveurReserve = true, donneesLancement = "isnad1:abc" })
	egal(d.action, "jouer")
end)

test("sur un serveur public, une invitation mène à la caravane de l'ami", function()
	local d = Caravane.decider({ enStudio = false, serveurReserve = false, donneesLancement = "isnad1:abc" })
	egal(d.action, "rejoindre")
	egal(d.code, "abc")
end)

test("sur un serveur public, sans invitation, on crée sa caravane", function()
	egal(Caravane.decider({ enStudio = false, serveurReserve = false, donneesLancement = nil }).action, "creer")
	egal(Caravane.decider({ enStudio = false, serveurReserve = false, donneesLancement = "" }).action, "creer")
	egal(Caravane.decider({ enStudio = false, serveurReserve = false, donneesLancement = "n'importe quoi" }).action, "creer")
end)

test("une caravane compte quatre places", function()
	egal(Caravane.PLACES, 4)
	vrai(Caravane.peutEntrer(3), "3 présents")
	faux(Caravane.peutEntrer(4), "4 présents")
end)

return true
