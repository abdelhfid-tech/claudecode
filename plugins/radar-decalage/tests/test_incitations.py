"""Aides et freins : contrôle des fiches, sélection par pays et par usage."""

from datetime import date

from radar import incitations

ITEMS = [
    {"id": "ma_douane_chine", "pays": "MA", "sens": "freine", "categorie": "douane", "s_applique_a": ["produit_importe"],
     "titre": "Droits sur les biens de Chine", "resume": "…", "as_of": date(2026, 11, 28), "source": "https://x", "preuve": "F"},
    {"id": "ma_ae", "pays": "MA", "sens": "facilite", "categorie": "statut", "s_applique_a": ["service_numerique"],
     "titre": "Auto-entrepreneur", "resume": "…", "as_of": date(2026, 11, 28), "source": "https://y", "preuve": "F2"},
    {"id": "eu_colis", "pays": "UE", "sens": "freine", "categorie": "douane", "s_applique_a": ["colis_ecommerce"],
     "titre": "Petits colis", "resume": "…", "as_of": date(2026, 11, 28), "source": "https://z", "preuve": "F"},
]


def test_check_flags_missing_fields_unknown_values_and_staleness():
    bad = [{"id": "x", "pays": "ES", "sens": "aide", "categorie": "autre", "s_applique_a": ["voyage"],
            "titre": "t", "resume": "r", "as_of": date(2026, 1, 1), "source": "s", "preuve": "Z"},
           {"id": "x"}]
    problems = incitations.check(bad, date(2026, 11, 28))
    text = "\n".join(problems)
    for expected in ("pays « ES »", "sens « aide »", "catégorie « autre »", "usages inconnus", "preuve inconnu",
                     "à relire", "identifiant en double", "champ « source » manquant"):
        assert expected in text
    assert incitations.check(ITEMS, date(2026, 11, 28)) == []


def test_select_puts_brakes_first_and_counts_eu_for_france():
    ma = incitations.select(ITEMS, pays=["MA"])
    assert [i["id"] for i in ma] == ["ma_douane_chine", "ma_ae"]
    fr = incitations.select(ITEMS, pays=["FR"], usages=["colis_ecommerce"])
    assert [i["id"] for i in fr] == ["eu_colis"]


CFG = {"archetype": {
    "boutique": {"usage": "local", "regime": "bic_vente"},
    "service": {"usage": "digital", "regime": "bnc"},
    "artisan": {"usage": "export", "regime": "bic_vente"},
    "sans_usage": {"regime": "bic_vente"},
}}


def test_initiative_usages_follow_the_archetype_usage_field():
    assert incitations.usages_for("boutique", cfg=CFG) == ["commerce_local", "produit_importe", "colis_ecommerce"]
    assert incitations.usages_for("service", cfg=CFG) == ["service_numerique"]
    assert incitations.usages_for("artisan", cfg=CFG) == ["export_depuis_maroc", "artisanat", "produit_importe"]
    assert incitations.usages_for("sans_usage", cfg=CFG) == ["produit_importe", "colis_ecommerce"]
    chosen = incitations.for_initiative(ITEMS, "service", "MA", "MA", "bnc", CFG)
    assert [i["id"] for i in chosen] == ["ma_ae"]
    # Fichier livré : chaque modèle a un usage connu (plus de dictionnaire dans le code).
    assert incitations.usages_for("agence_export") == ["service_numerique"]
    assert "commerce_local" in incitations.usages_for("ecommerce_local_cod")


def test_seller_side_fiches_only_count_in_the_seller_country():
    items = ITEMS + [
        {"id": "fr_statut", "pays": "FR", "sens": "facilite", "categorie": "statut", "s_applique_a": ["service_numerique"],
         "titre": "Statut français", "resume": "…"},
        {"id": "fr_facture", "pays": "FR", "sens": "freine", "categorie": "fiscalite", "cote": "vendeur",
         "s_applique_a": ["service_numerique"], "titre": "Facture française", "resume": "…"},
        {"id": "eu_conso", "pays": "UE", "sens": "freine", "categorie": "reglementation",
         "s_applique_a": ["service_numerique"], "titre": "Droit des consommateurs", "resume": "…"},
    ]
    from_morocco = [i["id"] for i in incitations.for_initiative(items, "service", "FR", "MA", cfg=CFG)]
    assert "eu_conso" in from_morocco and "ma_ae" in from_morocco
    assert "fr_statut" not in from_morocco and "fr_facture" not in from_morocco
    from_france = [i["id"] for i in incitations.for_initiative(items, "service", "FR", "FR", cfg=CFG)]
    assert {"fr_statut", "fr_facture", "eu_conso"} <= set(from_france)


def test_render_is_short_shows_the_fes_sentence_and_puts_closed_aids_apart():
    items = [
        {"id": "ouverte", "pays": "MA", "sens": "facilite", "categorie": "aide", "titre": "Aide ouverte",
         "resume": "Long résumé. Suite.", "pour_fes": "Utile pour un projet à Fès.", "preuve": "F", "source": "https://a"},
        {"id": "close", "pays": "MA", "sens": "facilite", "categorie": "aide", "titre": "Aide close", "ouvert": False,
         "resume": "…", "pour_fes": "Ne pas compter dessus.", "preuve": "F", "source": "https://b"},
        {"id": "loin", "pays": "FR", "sens": "facilite", "categorie": "aide", "titre": "Grosse aide", "a_portee": False,
         "resume": "…", "pour_projet": "Hors de portée.", "preuve": "F2", "source": "https://c"},
    ]
    text = incitations.render(items)
    assert "Utile pour un projet à Fès." in text and "Long résumé" not in text and "https://a" not in text
    assert text.index("Clos ou hors de portée") < text.index("Aide close (clos)")
    assert text.index("Aide ouverte") < text.index("Clos ou hors de portée")
    assert "Grosse aide (hors de portée)" in text
    assert all(len(line) <= 60 for line in text.splitlines())
    detailed = incitations.render(items, detail=True)
    assert "Long résumé" in detailed and "Source : https://a" in detailed
    assert "bail commercial" in incitations.render([], a_rechercher=incitations.a_rechercher(["commerce_local"]))


def test_brakes_for_the_weekly_plan():
    items = incitations.load()
    brakes = incitations.freins(items, "ia_verticale_tpe", "MA", "MA")
    assert 0 < len(brakes) <= 3 and all(b["phrase"] for b in brakes)
    shipped = {i["id"]: i for i in items}
    assert all(shipped[b["id"]]["sens"] == "freine" for b in brakes)
    goods = incitations.freins_usages(items, ["produit_importe", "commerce_local"])
    assert 0 < len(goods) <= 3 and all(shipped[b["id"]]["pays"] == "MA" for b in goods)


def test_deadlines_and_flags_are_checked():
    item = {**ITEMS[0], "id": "bientot", "revoir_le": date(2026, 12, 10)}
    found = incitations.constats([item, {**ITEMS[1], "ouvert": "non"}], date(2026, 12, 1))
    assert [c["niveau"] for c in found] == ["echeance", "erreur"]
    assert "dans 9 jours" in found[0]["texte"] and "true ou false" in found[1]["texte"]
    assert "depuis le 10/12/2026" in incitations.check([item], date(2026, 12, 20))[0]


def test_shipped_file_is_valid():
    found = incitations.constats(incitations.load(), date(2026, 11, 28))
    assert [c for c in found if c["niveau"] == "erreur"] == []
    # Échéance déjà connue : la période de l'accord Maroc–Turquie est échue.
    assert any(c["niveau"] == "echeance" and "ma_ale_turquie" in c["ou"] for c in found)
    closed = {i["id"] for i in incitations.load() if not incitations.disponible(i)}
    assert {"ma_forsa", "ma_cri_fes_meknes", "ma_charte_tpme", "fr_bourse_french_tech"} <= closed
