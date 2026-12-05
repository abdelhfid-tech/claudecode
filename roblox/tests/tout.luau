-- Lance tous les tests des modules partagés, hors de Studio :
--   lune run tests/tout
-- (depuis le dossier roblox/). Code de sortie 1 si un test échoue.

local process = require("@lune/process")
local Outils = require("./outils")

require("./test_caravane")
require("./test_combat")
require("./test_camp")
require("./test_textes")
require("./test_recit")

local echecs = Outils.bilan()
process.exit(if echecs > 0 then 1 else 0)
