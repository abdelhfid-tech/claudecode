--!strict
-- Les chimères : on ne combat jamais des personnes, seulement ce que les cœurs fabriquent ensemble.
-- Module pur, testable hors de Studio (tests/chimere.luau).
--
-- Données reprises du jeu web, saga Khâlid : le Murmure de soif a 1 voile et cède au Courage (shajaa)
-- et au fer. Dans l'essai, le témoin n'a qu'un geste, « Éclairer », qui retire un voile.
-- Personne ne tombe, il n'y a pas de minuteur.

local Chimere = {}

-- Une chimère par témoin présent, quatre au plus (la caravane a quatre places).
Chimere.MAX = 4

export type Definition = {
	id: string,
	voiles: number,
	failles: { string },
	teinte: number, -- de 0 à 360, comme dans le jeu web
}

export type Etat = {
	id: string,
	definition: string,
	voiles: number,
	devoilee: boolean,
	temoin: number?, -- UserId du témoin à qui elle revient
}

-- effet vaut "voile_retire", "devoile" ou "deja".
export type Resultat = {
	effet: string,
	restants: number,
}

local MURMURE_DE_SOIF: Definition = {
	id = "murmure_de_soif",
	voiles = 1,
	failles = { "shajaa", "fer" },
	teinte = 30,
}
Chimere.MURMURE_DE_SOIF = MURMURE_DE_SOIF

function Chimere.nouvelle(definition: Definition, id: string): Etat
	return {
		id = id,
		definition = definition.id,
		voiles = definition.voiles,
		devoilee = false,
		temoin = nil,
	}
end

-- Le geste du témoin : un voile de moins ; à zéro, la chimère est dévoilée.
function Chimere.eclairer(etat: Etat): Resultat
	if etat.devoilee then
		return { effet = "deja", restants = 0 }
	end
	etat.voiles = math.max(etat.voiles - 1, 0)
	if etat.voiles == 0 then
		etat.devoilee = true
		return { effet = "devoile", restants = 0 }
	end
	return { effet = "voile_retire", restants = etat.voiles }
end

-- La chimère que vise ce témoin : d'abord la sienne, puis une libre, puis celle d'un compagnon de route.
function Chimere.attribuer(etats: { Etat }, temoin: number): Etat?
	for _, etat in etats do
		if etat.temoin == temoin and not etat.devoilee then
			return etat
		end
	end
	for _, etat in etats do
		if etat.temoin == nil and not etat.devoilee then
			etat.temoin = temoin
			return etat
		end
	end
	for _, etat in etats do
		if not etat.devoilee then
			return etat
		end
	end
	return nil
end

function Chimere.toutesDevoilees(etats: { Etat }): boolean
	if #etats == 0 then
		return false
	end
	for _, etat in etats do
		if not etat.devoilee then
			return false
		end
	end
	return true
end

-- Combien de chimères pour ce nombre de témoins : au moins une, au plus quatre.
function Chimere.nombrePour(temoins: number): number
	return math.clamp(temoins, 1, Chimere.MAX)
end

return Chimere
