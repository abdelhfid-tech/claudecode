"""Veille des pages de verrous : extraction du texte, mots sentinelles, comparaison des relevés."""

import tomllib
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

from conftest import FakeClient
from radar import cli, rules, verrous
from radar.collectors import BY_NAME
from radar.collectors import verrous as veille
from radar.collectors.base import Context
from radar.settings import Zones
from radar.storage import RawStore
from radar.watchlist import Watchlist

FIX = Path(__file__).parent / "fixtures" / "veille"
V1 = (FIX / "liste_v1.html").read_text(encoding="utf-8")
V2 = (FIX / "liste_v2.html").read_text(encoding="utf-8")
EXCL = (FIX / "exclusion.html").read_text(encoding="utf-8")
CONTROL = (FIX / "controle.html").read_text(encoding="utf-8")

PAGE = {"id": "exemple", "label": "Exemple Paiements", "url": "https://pay.example.com/global", "liste": "inclusion",
        "regles": ["payments:exemple"], "debut": "currently supported in the following countries",
        "fin": "is your business outside",
        "sentinelles": {"FR": ["France"], "MA": ["Morocco", "Maroc"], "SN": ["Senegal", "Sénégal"],
                        "CI": ["Côte d'Ivoire"], "CZ": ["Czech Republic"], "ML": ["Mali"]}}
EXCL_PAGE = {"id": "refus", "label": "Refus", "url": "https://help.example.com/countries", "liste": "exclusion",
             "regles": ["payments:refus"], "debut": "Unsupported Countries", "fin": "This list is subject to change",
             "sentinelles": {"MA": ["Morocco"], "ML": ["Mali"], "CD": ["Democratic Republic of Congo"]}}
RULES = {"payments": [
    {"id": "exemple", "status": {"FR": "oui", "MA": "non", "SN": "oui", "CI": "partiel", "ML": "non"}},
    {"id": "refus", "status": {"MA": "non_verifie", "ML": "non", "CD": "non"}},
]}
NOW = datetime(2026, 12, 7, 5, 0, tzinfo=timezone.utc)


def ctx(client, cfg, now=NOW, zone_filter=None, tmp_path=None):
    return Context(client=client, zones=Zones({"zone": []}), watchlist=Watchlist(tmp_path / "w.json"), terms=[],
                   source_config={"config": cfg}, now=now, state={}, zone_filter=zone_filter)


# ---------------------------------------------------------------- texte et mots

def test_visible_text_skips_scripts_styles_and_hidden_blocks():
    text = veille.visible_text(V1)
    assert "window.__data" not in text and "color: #333" not in text
    assert "Please enable JavaScript" not in text      # noscript
    assert "Côte d’Ivoire" in text                     # entités décodées
    assert "Morocco (English)" in text                 # le pied de page reste du texte visible


def test_normalize_removes_accents_soft_hyphens_and_unifies_apostrophes():
    assert veille.normalize("Côte d’Ivoire") == veille.normalize("cote d'ivoire") == "cote d'ivoire"
    assert veille.normalize("Czech Repub­lic") == "czech republic"
    assert veille.normalize("Maroc‎  ") == "maroc"


def test_words_are_matched_whole():
    t = veille.normalize("Afghanistan Somalia Yemen")
    assert veille.find_word(t, "Mali") == -1                  # « Mali » n'est pas dans « Somalia »
    assert veille.find_word(t, "somalia") >= 0
    assert veille.find_word(veille.normalize("Niger Nigeria"), "Nigeria") == 6


def test_markers_cut_the_list_and_report_a_missing_one():
    t = veille.normalize(veille.visible_text(V1))
    part, missing = veille.cut(t, PAGE["debut"], PAGE["fin"])
    assert missing is None and part.startswith("currently supported") and "morocco" not in part
    whole, missing = veille.cut(t, "texte absent de la page", PAGE["fin"])
    assert whole == t and missing == "texte absent de la page"
    _, missing = veille.cut(t, PAGE["debut"], ["fin absente", "autre fin absente"])
    assert missing == "fin absente"
    part, missing = veille.cut(t, ["absent", "with more to come"], None)  # une des alternatives suffit
    assert missing is None and part.startswith("with more to come")


def test_analyse_finds_sentinels_only_inside_the_list():
    out = veille.analyse(V1, PAGE)
    assert out["missing_marker"] is None
    assert out["presences"] == {"CI": ["Côte d'Ivoire"], "CZ": ["Czech Republic"], "FR": ["France"], "MA": [],
                                "ML": [], "SN": ["Senegal"]}
    # Sans repères, le sélecteur de pays du pied de page ferait croire au Maroc.
    loose = veille.analyse(V1, {**PAGE, "debut": None, "fin": None})
    assert loose["presences"]["MA"] == ["Morocco"]
    assert "cote d'ivoire" in out["snippets"]["Côte d'Ivoire"]


def test_fingerprint_depends_only_on_the_list():
    a = veille.analyse(V1, PAGE)["fingerprint"]
    footer_changed = V1.replace("&copy; 2026", "&copy; 2027")
    assert veille.analyse(footer_changed, PAGE)["fingerprint"] == a
    assert veille.analyse(V2, PAGE)["fingerprint"] != a


def test_control_page_is_detected():
    assert veille.is_control_page(veille.visible_text(CONTROL))
    assert not veille.is_control_page(veille.visible_text(V1))


# ---------------------------------------------------------------- collecteur

def test_collector_records_each_page_and_never_forces_a_refusal(tmp_path):
    cfg = {"page": [PAGE, EXCL_PAGE,
                    {**PAGE, "id": "bloquee", "url": "https://blocked.example.com/"},
                    {**PAGE, "id": "controle", "url": "https://shield.example.com/"},
                    {**PAGE, "id": "vide", "url": "https://empty.example.com/"},
                    {**PAGE, "id": "coupee", "url": "https://off.example.com/", "enabled": False}]}
    client = FakeClient({"pay.example.com": (200, V1), "help.example.com": (200, EXCL), "blocked.example.com": (403, ""),
                         "shield.example.com": (200, CONTROL), "empty.example.com": (200, "<html><body>ok</body></html>")})
    res = veille.VeilleVerrous().collect(ctx(client, cfg, tmp_path=tmp_path))
    assert res.units_total == 5 and res.units_ok == 2
    assert any("403" in e for e in res.errors)
    assert any("anti-robot" in e and "sans contournement" in e for e in res.errors)
    assert any("presque vide" in e for e in res.errors)
    assert not any("off.example.com" in c for c in client.calls)
    assert len([c for c in client.calls if "shield" in c]) == 1      # une seule requête, pas de nouvel essai
    recs = {r["key"]: r for r in res.records}
    ex = recs["page:exemple"]
    assert ex["source"] == "veille_verrous" and ex["kind"] == "veille_page" and ex["zone"] == "ALL"
    assert ex["meta"]["presences"]["MA"] == [] and ex["meta"]["liste"] == "inclusion"
    assert recs["page:refus"]["meta"]["presences"] == {"CD": ["Democratic Republic of Congo"], "MA": [], "ML": ["Mali"]}


def test_collector_sends_the_requested_language_and_respects_the_zone_filter(tmp_path):
    seen = []

    class Client(FakeClient):
        def request(self, url, data=None, headers=None, method=None):
            seen.append(headers)
            return super().request(url, data, headers, method)

    res = veille.VeilleVerrous().collect(ctx(Client({"pay.example.com": (200, V1)}), {"page": [{**PAGE, "langue": "en"}]},
                                             zone_filter={"MA"}, tmp_path=tmp_path))
    assert seen == [{"Accept-Language": "en"}]
    assert res.records[0]["meta"]["presences"] == {"MA": []}


def test_collector_is_registered_weekly_and_off_by_default():
    assert BY_NAME["veille_verrous"].cadence == "weekly"
    shipped = tomllib.loads((Path(__file__).parent.parent / "config" / "sources.toml").read_text(encoding="utf-8"))
    assert shipped["source"]["veille_verrous"]["enabled"] is False


def test_shipped_watch_list_is_the_seven_country_pages_and_points_to_real_rules(workspace):
    cfg = veille.load_config()
    ids = [p["id"] for p in cfg["page"]]
    assert ids == ["stripe", "shopify_payments", "paddle", "polar", "youtube_partner", "tiktok_ccapi", "office_des_changes"]
    known = {f"{kind}:{item['id']}" for kind, items in rules.load_rules().items() for item in items}
    known |= {f"fiscal:{x['id']}" for x in tomllib.loads((Path(__file__).parent.parent / "config" / "rules" / "fiscal.toml")
                                                          .read_text(encoding="utf-8")).get("exchange", [])}
    for p in cfg["page"]:
        assert p["liste"] in ("inclusion", "exclusion", "annonces"), p["id"]
        assert p["url"].startswith("https://") and p["sentinelles"], p["id"]
        assert set(p["regles"]) <= known, p["id"]
        assert "developers.facebook.com" not in p["url"]        # Meta interdit la collecte automatique
    assert {p["id"]: p["liste"] for p in cfg["page"]}["paddle"] == "exclusion"
    for item in cfg["a_la_main"]:
        assert set(item["regles"]) <= known, item["id"]


# ---------------------------------------------------------------- comparaison

def rec(page, html, ts):
    out = veille.analyse(html, page)
    return {"ts": ts, "source": "veille_verrous", "zone": "ALL", "kind": "veille_page", "key": f"page:{page['id']}",
            "value": out["fingerprint"],
            "meta": {"url": page["url"], "label": page["label"], "liste": page["liste"], "regles": page["regles"],
                     "presences": out["presences"], "extraits": out["snippets"], "repere_manquant": out["missing_marker"],
                     "taille": out["size"]}}


def test_inclusion_list_changes_are_openings_and_closings():
    alerts = verrous.changes(rec(PAGE, V1, "2026-11-30T05:00:00Z"), rec(PAGE, V2, "2026-12-07T05:00:00Z"), RULES)
    by_zone = {a["zone"]: a for a in alerts}
    assert by_zone["MA"]["type"] == "ouverture" and "« Morocco » est apparu" in by_zone["MA"]["texte"]
    assert "payments:exemple, MA = non" in by_zone["MA"]["texte"] and PAGE["url"] in by_zone["MA"]["texte"]
    assert by_zone["SN"]["type"] == "fermeture" and "a disparu" in by_zone["SN"]["texte"]
    assert set(by_zone) == {"MA", "SN"}


def test_exclusion_list_reverses_the_meaning():
    worse = EXCL.replace("Mali<br/>", "Mali<br/>Morocco<br/>").replace("Democratic Republic of Congo<br/>", "")
    alerts = {a["zone"]: a for a in verrous.changes(rec(EXCL_PAGE, EXCL, "2026-11-30T05:00:00Z"),
                                                    rec(EXCL_PAGE, worse, "2026-12-07T05:00:00Z"), RULES)}
    assert alerts["MA"]["type"] == "fermeture" and "liste des pays refusés" in alerts["MA"]["texte"]
    assert alerts["CD"]["type"] == "ouverture"


def test_unchanged_list_gives_no_alert_and_a_changed_list_a_soft_one():
    same = verrous.changes(rec(PAGE, V1, "2026-11-30T05:00:00Z"), rec(PAGE, V1, "2026-12-07T05:00:00Z"), RULES)
    assert same == []
    other = V1.replace("<li>Belgium</li>", "<li>Belgium</li><li>Brazil</li>")
    soft = verrous.changes(rec(PAGE, V1, "2026-11-30T05:00:00Z"), rec(PAGE, other, "2026-12-07T05:00:00Z"), RULES)
    assert [a["type"] for a in soft] == ["liste_modifiee"]


def test_announcements_page_reports_new_words_only():
    page = {"id": "oc", "label": "Office", "url": "https://office.example.ma/fr", "liste": "annonces",
            "regles": ["fiscal:ma_igoc_2026"], "sentinelles": {"MA": ["IGOC 2027", "commerce électronique"]}}
    before = "<html><body><p>" + "Actualités de l'office. " * 20 + "Instruction IGOC 2026</p></body></html>"
    after = before.replace("IGOC 2026", "IGOC 2027 et commerce électronique")
    alerts = verrous.changes(rec(page, before, "2026-11-30T05:00:00Z"), rec(page, after, "2026-12-07T05:00:00Z"), RULES)
    assert [a["type"] for a in alerts] == ["annonce"]
    assert alerts[0]["mots"] == ["IGOC 2027", "commerce électronique"]
    assert "« IGOC 2027 », « commerce électronique » sont apparus sur la page Office" in alerts[0]["texte"]
    assert verrous.changes(rec(page, after, "2026-12-07T05:00:00Z"), rec(page, before, "2026-12-14T05:00:00Z"), RULES) == []


def test_contradictions_with_the_rule():
    latest = rec(PAGE, V2, "2026-12-07T05:00:00Z")    # Maroc cité, Sénégal retiré
    found = {a["zone"]: a["texte"] for a in verrous.contradictions(latest, RULES)}
    assert "cite MA" in found["MA"] and "dit « non »" in found["MA"]
    assert "ne cite pas SN" in found["SN"]
    assert "CI" not in found                            # « partiel » n'est pas contredit
    excl = {a["zone"]: a["texte"] for a in verrous.contradictions(rec(EXCL_PAGE, EXCL, "2026-12-07T05:00:00Z"), RULES)}
    assert excl == {}                                    # Mali et RDC refusés, règles à « non »
    rules_ma_open = {"payments": [{"id": "refus", "status": {"MA": "non_verifie", "ML": "oui", "CD": "non"}}]}
    excl = {a["zone"]: a["texte"] for a in verrous.contradictions(rec(EXCL_PAGE, EXCL, "2026-12-07T05:00:00Z"), rules_ma_open)}
    assert set(excl) == {"ML"} and "refuse ML" in excl["ML"]


def write(store, recs):
    by_day = {}
    for r in recs:
        by_day.setdefault(date.fromisoformat(r["ts"][:10]), []).append(r)
    for d, rs in by_day.items():
        store.append("veille_verrous", rs, d)


def test_state_reports_alerts_unchanged_pages_and_late_pages(workspace, tmp_path):
    store = RawStore(tmp_path)
    excl = {**EXCL_PAGE}
    write(store, [rec(PAGE, V1, "2026-11-23T05:00:00Z"), rec(PAGE, V1, "2026-11-30T05:00:00Z"),
                  rec(PAGE, V2, "2026-12-07T05:00:00Z"),
                  rec(excl, EXCL, "2026-11-09T05:00:00Z"), rec(excl, EXCL, "2026-11-16T05:00:00Z")])
    cfg = {"page": [PAGE, excl, {**PAGE, "id": "neuve", "label": "Neuve"}],
           "a_la_main": [{"id": "wa", "regles": ["platforms:wa"], "raison": "à relire vous-même"}]}
    st = verrous.state(store, date(2026, 12, 7), cfg, RULES)
    pages = {p["id"]: p for p in st["pages"]}
    assert pages["exemple"]["statut"] == "modifiée le 2026-12-07" and pages["exemple"]["releves"] == 3
    assert pages["refus"]["statut"].startswith("inchangée depuis le 2026-11-09 (2 relevés)")
    assert "pas de relevé réussi depuis 21 jours" in pages["refus"]["statut"]
    assert pages["neuve"]["statut"] == "jamais relevée"
    types = [a["type"] for a in st["alertes"]]
    # La règle dit « non » au Maroc et « oui » au Sénégal : l'ouverture et la fermeture la citent déjà,
    # sans second message « à vérifier » pour la même zone.
    assert types == ["fermeture", "ouverture"]
    assert "MA = non" in st["alertes"][1]["texte"] and "SN = oui" in st["alertes"][0]["texte"]
    assert st["dernier_releve"] == "2026-12-07" and st["a_la_main"] == ["platforms:wa : à relire vous-même"]
    # Le jour d'avant, seule la page inchangée existait : pas d'alerte de changement.
    before = verrous.state(store, date(2026, 12, 6), cfg, RULES)
    assert not [a for a in before["alertes"] if a["type"] in ("ouverture", "fermeture")]
    text = verrous.render(st)
    assert "Ouverture possible (MA)" in text and "À relire à la main" in text and "cités : CI, CZ, FR, MA" in text


def test_missing_marker_raises_a_form_alert(workspace, tmp_path):
    store = RawStore(tmp_path)
    moved = V1.replace("currently supported in the following countries", "available in these markets")
    write(store, [rec(PAGE, V1, "2026-11-30T05:00:00Z"), rec(PAGE, moved, "2026-12-07T05:00:00Z")])
    st = verrous.state(store, date(2026, 12, 7), {"page": [PAGE]}, RULES)
    forms = [a for a in st["alertes"] if a["type"] == "forme"]
    assert forms and "changé de forme" in forms[0]["texte"] and "currently supported" in forms[0]["texte"]


def test_plan_and_rule_views(workspace, tmp_path):
    store = RawStore(tmp_path)
    write(store, [rec(PAGE, V1, "2026-11-30T05:00:00Z"), rec(PAGE, V1, "2026-12-07T05:00:00Z")])
    cfg = {"page": [PAGE, {**EXCL_PAGE}], "a_la_main": []}
    plan = verrous.pour_le_plan(store, date(2026, 12, 7), cfg)
    assert plan["dernier_releve"] == "2026-12-07" and plan["pages_suivies"] == 2
    assert plan["pages_sans_releve_recent"] == ["Refus"]
    assert all(isinstance(a, str) for a in plan["alertes"])
    by_rule = verrous.par_regle(store, date(2026, 12, 7), cfg)
    assert by_rule["payments:exemple"]["inchangee_depuis"] == "2026-11-30"
    assert by_rule["payments:exemple"]["releves_identiques"] == 2
    assert by_rule["payments:refus"]["dernier_releve"] is None


def test_shipped_pages_agree_with_shipped_rules_on_a_clean_copy(workspace):
    """Avec les règles du dépôt, une liste conforme ne déclenche aucune contradiction."""
    page = next(p for p in veille.load_config()["page"] if p["id"] == "paddle")
    html = ("<html><body><p>" + "Help. " * 40 + "</p><h2>Unsupported Countries</h2><p>Afghanistan Cuba "
            "Democratic Republic of Congo Mali Somalia</p><p>This list is subject to change.</p></body></html>")
    found = verrous.contradictions(rec(page, html, "2026-12-07T05:00:00Z"), rules.load_rules())
    assert found == []


def test_cli_verrous_command(workspace, capsys):
    assert cli.main(["verrous"]) == 0
    out = capsys.readouterr().out
    assert "Aucun relevé de la veille" in out and "WhatsApp" in out
    store = RawStore(workspace / "data")
    now = datetime.now(timezone.utc)
    page = next(p for p in veille.load_config()["page"] if p["id"] == "paddle")
    html = ("<html><body><p>" + "Help. " * 40 + "</p><h2>Unsupported Countries</h2><p>Mali Morocco</p>"
            "<p>This list is subject to change.</p></body></html>")
    store.append("veille_verrous", [{**rec(page, html, (now - timedelta(minutes=1)).strftime("%Y-%m-%dT%H:%M:%SZ"))}],
                 now.date())
    assert cli.main(["verrous", "--json"]) == 0
    import json
    st = json.loads(capsys.readouterr().out)
    assert any(a["type"] == "a_verifier" and a["zone"] == "MA" for a in st["alertes"])


def test_cli_collect_then_read_the_watch(workspace, monkeypatch, capsys):
    # Une liste [[page]] de l'espace de travail remplace celle du dépôt (les tableaux ne se fusionnent pas).
    (workspace / "config").mkdir()
    (workspace / "config" / "veille.toml").write_text(
        '[[page]]\nid = "exemple"\nlabel = "Exemple Paiements"\nurl = "https://pay.example.com/global"\n'
        'liste = "inclusion"\nregles = ["payments:stripe"]\ndebut = "currently supported in the following countries"\n'
        'fin = "is your business outside"\nsentinelles = { MA = ["Morocco"], FR = ["France"] }\n', encoding="utf-8")
    fake = FakeClient({"pay.example.com": (200, V2)})
    monkeypatch.setattr(cli, "HttpClient", lambda **kw: fake)
    assert cli.main(["collect", "--only", "veille_verrous"]) == 0
    assert "[veille_verrous] unités réussies 1/1, 1 enregistrements" in capsys.readouterr().out
    assert fake.calls == ["https://pay.example.com/global"]
    assert cli.main(["verrous"]) == 0
    out = capsys.readouterr().out
    assert "un seul relevé" in out and "À vérifier : la page Exemple Paiements cite MA" in out
