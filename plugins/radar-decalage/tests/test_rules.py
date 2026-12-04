from datetime import date

from radar import rules


def test_shipped_rules_are_valid():
    loaded = rules.load_rules()
    assert loaded["payments"] and loaded["platforms"] and loaded["regulatory"]
    assert rules.check(loaded, date(2026, 11, 28)) == []


def test_key_rules_from_the_study():
    r = rules.load_rules()
    assert rules.status(r, "payments", "stripe", "MA") == "non"
    assert rules.status(r, "payments", "stripe", "FR") == "oui"
    assert rules.status(r, "payments", "paddle", "CD") == "non"
    assert rules.status(r, "platforms", "tiktok_shop", "MA") == "non"
    assert rules.status(r, "platforms", "youtube_partner", "SN") == "oui"
    assert rules.status(r, "platforms", "youtube_partner", "CI") == "non"
    assert rules.status(r, "platforms", "whatsapp_generalist_ai", "MA") == "interdit"
    assert rules.status(r, "platforms", "youtube_inauthentic_content", "FR") == "interdit"  # valeur « ALL »
    # La loi française sur les moins de 15 ans a été censurée : rien n'est interdit.
    assert rules.status(r, "regulatory", "mineurs_reseaux_sociaux", "FR") == "autorise"


def test_unknown_is_never_a_silent_yes():
    r = rules.load_rules()
    assert rules.status(r, "payments", "stripe", "XX") == "non_verifie"
    assert rules.status(r, "regulatory", "inexistante", "FR") == "inconnu"
    assert rules.gate(r, "payments", "stripe", "XX") == 0.3
    assert rules.gate(r, "payments", "lemon_squeezy", "FR") == 0.0


def test_check_flags_bad_and_stale_rules():
    bad = {"payments": [{"id": "x", "as_of": date(2026, 1, 1), "source": "s", "evidence": "Z",
                         "status": {"FR": "peut-être"}}], "platforms": [], "regulatory": []}
    problems = rules.check(bad, date(2026, 11, 28))
    assert any("niveau de preuve" in p for p in problems)
    assert any("invalide" in p for p in problems)
    assert any("à relire" in p for p in problems)


def test_fiscal_values():
    f = rules.load_fiscal()
    ma = [x for x in f["exchange"] if x["id"] == "ma_igoc_2026"][0]
    assert ma["ecommerce_allowance_mad"]["particulier"] == 20_000
    fr = [x for x in f["regime"] if x["id"] == "fr_micro"][0]
    assert fr["vat_franchise_eur"]["services"] == 37_500


def _rail(rid, as_of, evidence="F", **extra):
    return {"id": rid, "label": f"Rail {rid}", "as_of": as_of, "source": "s", "evidence": evidence,
            "status": {"FR": "oui"}, **extra}


def test_weak_evidence_is_reread_sooner():
    r = {"payments": [_rail("fort", date(2026, 11, 28)), _rail("faible", date(2026, 11, 28), "F2")],
         "platforms": [], "regulatory": []}
    found = rules.constats(r, date(2027, 2, 1))   # 65 jours
    assert [c["ou"] for c in found if c["niveau"] == "a_relire"] == ["payments:faible"]
    assert len([c for c in rules.constats(r, date(2027, 3, 29)) if c["niveau"] == "a_relire"]) == 2


def test_deadline_warns_two_weeks_before_and_after():
    r = {"payments": [_rail("loi", date(2026, 11, 28), revoir_le=date(2027, 1, 5))], "platforms": [], "regulatory": []}
    assert rules.constats(r, date(2026, 12, 20)) == []
    soon = rules.constats(r, date(2026, 12, 25))
    assert soon[0]["niveau"] == "echeance" and "dans 11 jours" in soon[0]["texte"]
    late = rules.check(r, date(2027, 1, 10))
    assert late == ["payments:loi : à revoir depuis le 05/01/2027"]
    bad = {"payments": [_rail("x", date(2026, 11, 28), revoir_le="bientôt")], "platforms": [], "regulatory": []}
    assert rules.constats(bad, date(2026, 12, 1))[0]["niveau"] == "erreur"


def test_known_deadlines_are_written_in_the_files(workspace):
    """Échéances connues (loi de finances 2027, publicité de la mode ultra-express) : prévenues à temps."""
    today = date(2026, 12, 25)
    found = rules.all_constats(today)
    due = {c["ou"] for c in found if c["niveau"] == "echeance"}
    assert {"fiscal:fr_micro", "fiscal:ma_auto_entrepreneur", "regulatory:ultra_fast_fashion",
            "incitations:ma_ae_regime", "incitations:eu_tva_services_numeriques"} <= due
    assert not [c for c in found if c["niveau"] == "erreur"]


def test_fiscal_file_is_checked():
    assert [c for c in rules.constats_fiscal(rules.load_fiscal(), date(2026, 11, 28)) if c["niveau"] == "erreur"] == []
    bad = {"regime": [{"id": "x", "country": "MA", "as_of": date(2026, 1, 1), "source": "s", "evidence": "Z",
                       "tax_au_dela": {"taux": 2, "preuve": "F"}}]}
    text = "\n".join(c["texte"] for c in rules.constats_fiscal(bad, date(2026, 11, 28)))
    assert "« label » manquant" in text and "niveau de preuve" in text and "entre 0 et 1" in text and "à relire" in text


def test_archetypes_carry_the_reading_fields(workspace):
    """Contrat « Archétypes » : libelle, usage et test sur chaque modèle livré."""
    from radar import settings

    cfg = settings.load("archetypes")
    assert rules.constats_archetypes(cfg, date(2026, 11, 28)) == []
    late = rules.constats_archetypes(cfg, date(2027, 4, 1))
    assert [c["niveau"] for c in late] == ["a_relire"]
    broken = {"archetype": {"x": {"usage": "inconnu"}}}
    assert {c["niveau"] for c in rules.constats_archetypes(broken, date(2026, 11, 28))} == {"avertissement", "erreur"}


def test_output_is_grouped_and_short():
    r = {"payments": [_rail(f"r{i}", date(2026, 11, 28)) for i in range(89)], "platforms": [], "regulatory": []}
    found = rules.constats(r, date(2027, 3, 29))
    lines = rules.regrouper(found, date(2027, 3, 29))
    assert lines == ["89 fiches vérifiées le 28/11/2026 : à relire.", "Liste : python -m radar rules --detail"]
    assert len(rules.regrouper(found, date(2027, 3, 29), detail=True)) == 90
    assert rules.regrouper([], date(2027, 3, 29)) == ["Règles valides et à jour."]


def test_rules_command_fails_only_on_errors(workspace, monkeypatch, capsys):
    from radar import cli

    stale = [rules.constat("a_relire", "payments:x", "Rail x", "payments:x : à relire", as_of=date(2026, 11, 28))]
    monkeypatch.setattr(rules, "all_constats", lambda today: stale)
    assert cli.main(["rules"]) == 0
    assert "1 fiche vérifiée le 28/11/2026 : à relire." in capsys.readouterr().out
    assert cli.main(["rules", "--detail"]) == 0
    assert "Rail x" in capsys.readouterr().out
    monkeypatch.setattr(rules, "all_constats", lambda today: stale + [rules.constat("erreur", "payments:y", "y", "payments:y : statut invalide")])
    assert cli.main(["rules"]) == 1


def test_summary_for_the_weekly_plan(workspace):
    plan = rules.pour_le_plan(date(2027, 3, 29))
    assert plan["a_relire"] > 50 and plan["phrase"].startswith("Règles à relire : ")
    assert rules.pour_le_plan(date(2026, 12, 25))["echeances"]
