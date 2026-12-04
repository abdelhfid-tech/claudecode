"""Textes des aides et freins : un modèle d'activité numérique (atelier, service, contenu) ne reçoit pas
une phrase écrite pour la vente de produits (dropshipping, boutique), dans le plan comme dans
« radar incitations --archetype »."""

from __future__ import annotations

import pytest

from radar import incitations, settings

MOTS_PRODUIT = ("dropshipping", "boutique en ligne basée")


def modeles_numeriques() -> list[str]:
    return sorted(aid for aid, a in settings.load("archetypes")["archetype"].items() if a.get("usage") == "digital")


@pytest.mark.parametrize("acheteur", ["FR", "MA"])
def test_un_modele_numerique_ne_recoit_pas_de_phrase_de_vente_de_produits(acheteur):
    items = incitations.load()
    modeles = modeles_numeriques()
    assert "atelier_n8n" in modeles
    fautes = [(aid, f["id"]) for aid in modeles for f in incitations.freins(items, aid, acheteur, "MA")
              if any(mot in f["phrase"].lower() for mot in MOTS_PRODUIT)]
    assert not fautes, f"phrases de vente de produits pour des modèles numériques : {fautes}"
