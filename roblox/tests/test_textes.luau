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

-- 150 mots pour la première minute ; 200 depuis que l'auteur a voulu plus de contexte à l'écran
-- (5 décembre 2026). Les répliques du chapitre sont comptées à part (Recit.luau).
test("l'interface reste courte : moins de 200 mots à lire en français", function()
	local mots = 0
	for _, cle in Textes.cles("fr") do
		if not Textes.estInterface(cle) then
			mots += Textes.mots(Textes.get("fr", cle))
		end
	end
	vrai(mots < 200, mots .. " mots")
end)

test("un mot d'interface tient en 4 mots", function()
	for _, langue in Textes.LANGUES do
		for _, cle in Textes.cles(langue) do
			if Textes.estInterface(cle) then
				local mots = Textes.mots(Textes.get(langue, cle))
				vrai(mots <= 4, langue .. ":" .. cle .. " fait " .. mots .. " mots")
			end
		end
	end
end)

test("chaque action et chaque chimère du combat a son texte", function()
	local Combat = require("../src/shared/Combat")
	for _, langue in Textes.LANGUES do
		for _, action in Combat.ACTIONS do
			vrai(Textes.get(langue, "bouton_" .. action) ~= "bouton_" .. action, langue .. ": bouton_" .. action)
		end
		for _, d in Combat.DEFINITIONS do
			for _, cle in { d.nom, d.replique } do
				vrai(Textes.get(langue, cle) ~= cle, langue .. ":" .. cle)
			end
			for _, k in d.competences do
				vrai(Textes.get(langue, k.nom) ~= k.nom, langue .. ":" .. k.nom)
			end
		end
	end
end)

return true
