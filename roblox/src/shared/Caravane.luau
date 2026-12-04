--!strict
-- Caravane fermée : chaque groupe d'amis joue dans un serveur réservé, jamais avec des inconnus.
-- Module pur : il n'appelle aucune API Roblox, on peut donc le tester hors de Studio (tests/caravane.luau).
--
-- Le parcours :
--   1. Un joueur arrive sur un serveur public : c'est un serveur d'aiguillage, personne n'y apparaît.
--   2. S'il vient d'une invitation, ses données de lancement portent le code de la caravane de son ami :
--      on l'y envoie. Sinon, on réserve un serveur neuf pour lui.
--   3. Dans le serveur réservé, on joue. Les invitations portent le code de ce serveur.

local Caravane = {}

Caravane.PLACES = 4
Caravane.PREFIXE = "isnad1:"

-- Une invitation emporte au plus 200 signes ; on garde de la marge pour le préfixe.
local LONGUEUR_MAX_CODE = 190

export type Contexte = {
	enStudio: boolean,
	serveurReserve: boolean,
	donneesLancement: string?,
}

-- action vaut "jouer", "rejoindre" ou "creer" ; code n'est rempli que pour "rejoindre".
export type Decision = {
	action: string,
	code: string?,
}

-- Un code d'accès de serveur réservé : lettres, chiffres et ponctuation ASCII, sans espace.
-- On reste large exprès : le format exact des codes Roblox n'est pas documenté.
function Caravane.codeValide(code: any): boolean
	if type(code) ~= "string" then
		return false
	end
	if #code == 0 or #code > LONGUEUR_MAX_CODE then
		return false
	end
	return string.match(code, "^[%w%p]+$") ~= nil
end

-- Ce que l'invitation emporte avec elle : le préfixe et le code.
function Caravane.encoder(code: string): string
	assert(Caravane.codeValide(code), "code de caravane invalide")
	return Caravane.PREFIXE .. code
end

-- Relit les données d'une invitation ; nil si elles ne viennent pas d'ISNAD ou sont abîmées.
function Caravane.decoder(donnees: any): string?
	if type(donnees) ~= "string" then
		return nil
	end
	local prefixe = Caravane.PREFIXE
	if string.sub(donnees, 1, #prefixe) ~= prefixe then
		return nil
	end
	local code = string.sub(donnees, #prefixe + 1)
	if Caravane.codeValide(code) then
		return code
	end
	return nil
end

-- Que faire d'un joueur qui arrive sur ce serveur ?
function Caravane.decider(contexte: Contexte): Decision
	-- Dans Studio, les téléportations ne marchent pas : on joue sur place.
	if contexte.enStudio or contexte.serveurReserve then
		return { action = "jouer" }
	end
	local code = Caravane.decoder(contexte.donneesLancement)
	if code then
		return { action = "rejoindre", code = code }
	end
	return { action = "creer" }
end

-- Reste-t-il une place dans une caravane qui compte déjà ce nombre de joueurs ?
function Caravane.peutEntrer(nombreDeJoueurs: number): boolean
	return nombreDeJoueurs < Caravane.PLACES
end

return Caravane
