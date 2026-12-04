-- Un petit banc d'essai, sans dépendance : test, egal, vrai, bilan.

local Outils = {}

local total = 0
local echecs = 0

function Outils.test(nom: string, corps: () -> ())
	total += 1
	local ok, erreur = pcall(corps)
	if ok then
		print("  ok     " .. nom)
	else
		echecs += 1
		print("  ÉCHEC  " .. nom)
		print("         " .. tostring(erreur))
	end
end

function Outils.egal(obtenu: any, attendu: any, quoi: string?)
	if obtenu ~= attendu then
		error(string.format("%s : attendu %s, obtenu %s", quoi or "valeur", tostring(attendu), tostring(obtenu)), 2)
	end
end

function Outils.vrai(valeur: any, quoi: string?)
	if not valeur then
		error((quoi or "condition") .. " : attendu vrai", 2)
	end
end

function Outils.faux(valeur: any, quoi: string?)
	if valeur then
		error((quoi or "condition") .. " : attendu faux", 2)
	end
end

function Outils.section(nom: string)
	print("\n" .. nom)
end

function Outils.bilan(): number
	print(string.format("\n%d tests, %d échec(s)", total, echecs))
	return echecs
end

return Outils
