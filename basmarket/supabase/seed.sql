-- Données de préproduction et de démonstration : FICTIVES uniquement.
-- Jamais exécuté en production. Idempotent.
-- Chaque brique ajoute sa section, dans l'ordre des briques.

-- BM-01 · En préproduction, toutes les fonctions sont allumées.
update public.interrupteurs set allume = true;
