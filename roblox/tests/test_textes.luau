local Outils = require("./outils")
local Textes = require("../src/shared/Textes")

local test, egal, vrai = Outils.test, Outils.egal, Outils.vrai

Outils.section("Textes")

test("chaque clé existe en français et en anglais", function()
	local manque = Textes.manquantes()
	egal(#manque, 0, "clés manquantes : " .. table.concat(manque, ", "))
end)

test("la langue du joueur : français pour fr-*, anglais sinon", function()
	egal(Textes.langue("fr-fr"), "fr")
	egal(Textes.langue("fr-ca"), "fr")
	egal(Textes.langue("FR-BE"), "fr")
	egal(Textes.langue("en-us"), "en")
	egal(Textes.langue("ar-001"), "en", "l'arabe viendra après l'essai de rendu")
	egal(Textes.langue(nil), "en")
end)

test("une clé inconnue s'affiche telle quelle, pour repérer l'oubli", function()
	egal(Textes.get("fr", "cle_inconnue"), "cle_inconnue")
end)

test("une langue inconnue retombe sur l'anglais", function()
	egal(Textes.get("de", "devoile"), "UNVEILED")
end)

test("chaque légende tient en 90 signes", function()
	for _, langue in Textes.LANGUES do
		for _, cle in Textes.cles(langue) do
			if string.sub(cle, 1, 8) == "legende_" then
				local texte = Textes.get(langue, cle)
				local signes = utf8.len(texte) or #texte
				vrai(signes <= Textes.MAX_SIGNES_LEGENDE, langue .. ":" .. cle .. " fait " .. signes .. " signes")
			end
		end
	end
end)

-- Ligne rouge : aucune citation dans l'essai. Des guillemets trahiraient une citation glissée par erreur.
test("aucun texte ne contient de guillemets", function()
	for _, langue in Textes.LANGUES do
		for _, cle in Textes.cles(langue) do
			local texte = Textes.get(langue, cle)
			for _, signe in { "«", "»", "“", "”", '"' } do
				vrai(string.find(texte, signe, 1, true) == nil, langue .. ":" .. cle .. " contient " .. signe)
			end
		end
	end
end)

test("l'essai reste court : moins de 150 mots en français", function()
	local mots = 0
	for _, cle in Textes.cles("fr") do
		mots += Textes.mots(Textes.get("fr", cle))
	end
	vrai(mots < 150, mots .. " mots")
end)

return true
